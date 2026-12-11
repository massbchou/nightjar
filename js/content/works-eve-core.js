// The lantern works' evening round as plain functions of its state (design: docs/wiki/54-works-evening.md).
// No world, no G: the game (js/content/works-eve*.js) and the joint timing model (tools/works-eve-model.js) both run
// the round through these, so the model times exactly what the game does. Numbers: WORKS_EVE_TUNING
// (js/content/works-eve-tuning.js). Stage 1's rules are WORKS_CORE (js/content/works-core.js); this file reads and
// writes stage 1's state `w` (the furnace `w.done`, the grate `w.grate`, the shared shelves `w.store`) and keeps its
// own in `w.eve`.
//
// Load order: works-tuning.js, works-eve-tuning.js, works-eve-core.js, works-core.js (works-core's fresh() adds
// `eve` when this file is loaded). Everything in `w.eve` is plain JSON.
//
// Conventions:
// - `inv` is what the player pays with outside the works: {ff, iron} (the jar and satchel ironstone). Functions
//   take from it and the caller applies the difference; nothing in the round adds to it (the works never feeds the
//   RPG economy: the dawn refit pays in works-only goods). `jar` in the steps is {ff}.
// - `flags` is the story: {dawn, moleDead} (dawn is also kept in w.eve.dawnSeen once the dawn handler has run).
// - Actions return {ok: true} or {ok: false, why} with `why` a short reason id the game turns into a line.
// - Goods are fractional while they flow (as stage 1's are); the game rounds for display.
// - Ironstone: works jobs take the yard's iron first (the old stock, then Hester's lumps), then the satchel's. Yard
//   iron never goes to the satchel (spec 3.5).
(function (root) {
  const T = root.WORKS_EVE_TUNING, H = T.HEAT;
  const E = {};
  const KINDS = ['plain', 'clear', 'flint'];
  const SLEEP = T.VAULTS;   // vault -> sleeper kind
  const VAULTS = ['cold', 'damp', 'warm'];
  E.SLEEP = SLEEP;

  E.fresh = () => ({
    v: 2,
    hatch: false,
    dawnSeen: false, dawnTold: true, lateStart: false,
    found: { under: false, daybook: false, nightstore: false, coldvault: false, sandcut: false, silver: false, dredge: false, spar: false },
    stockTaken: false,
    carry: { sand: 0, silver: 0, spar: 0 },
    yard: { sand: 0, silver: 0, spar: 0, broken: 0, plain: 0, clear: 0, flint: 0, white: 0, blue: 0, gold: 0, iron: 0,
      frames: 0, panes: 0, oldJars: 0, lanterns: [], back: { plain: 0, clear: 0 } },
    returned: { dree: 0, hester: 0, wen: 0, mayor: 0 },   // loose lanterns that came back at dawn, by customer
    burn: 'candles',
    pots: Array.from({ length: T.POTS.start }, () => ({ kind: null, made: 0, warm: 0 })),
    lehr: { slots: T.LEHR.slots, busy: [] },
    dampers: { gal: 'open', sluice: null, back: null, cool: { gal: 0, drain: 0, back: 0 } },
    shelfFree: T.SHELVES.start - T.SHELVES.cold0,   // movable shelves not in a vault (stacked in the clerk's office)
    vaults: { cold: { shelves: T.SHELVES.cold0, jars: [] }, damp: { shelves: 0, jars: [] }, warm: { shelves: 0, jars: [] } },
    pudding: false, glazed: 0,
    pell: 'benches', cart: false, cartT: 0, dredge: false, dredge2: false, ironT: 0,
    hung: { dree: [], hester: [], wen: [], mayor: [] },
    orders: {},
    evening: false, plinth: { great: 0, clear: 0, iron: 0, white: 0, blue: 0, gold: 0 },
    great: { given: false, left: 0, ready: false },
    helpers: { ida: false, twins: false }, idaKeeps: { cold: true, damp: true, warm: true },   // which vaults Ida refills (the player's choice)
    book: {},
    told: {},                    // one-time lines the game has shown (js/content/works-eve.js), by key
    bound: null, heatRatio: 0,   // the last step: what limited heat ('cap', 'fuel' or null) and the share every machine got
    counts: { glass: 0, made: { plain: 0, clear: 0, flint: 0 }, settled: { cold: 0, damp: 0, warm: 0 },
      noCandleRun: 0, noCandleBest: 0, sleeperLanterns: 0, fullVaults: false, heatBurned: 0, heatRaw: 0, candlesBurned: 0, waxBurned: 0,
      boundCap: 0, boundFuel: 0, lit: 0, refitPaid: 0, refits: 0, cartCandles: 0 },
  });

  // Deep fill for saves: copies from `src` only the keys `dst` is missing; plain objects are filled recursively,
  // arrays and values already in `dst` are left alone (a saved jar list is never merged with fresh()'s empty one).
  E.fill = function fill(dst, src) {
    for (const k in src) {
      if (!(k in dst)) dst[k] = src[k];
      else if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k])) fill(dst[k], src[k]);
    }
    return dst;
  };
  E.ensure = (w) => { if (!w.eve) w.eve = E.fresh(); else E.fill(w.eve, E.fresh()); return w.eve; };

  // ---------------------------------------------------------------- heat
  const day = (e) => e.dawnSeen;
  // heat per candle and per wax, after the dampers
  E.mult = (w) => { const d = w.eve.dampers; return (d.gal === 'shut' ? H.GAL_SHUT : 1) * (w.eve.pudding && d.back === 'open' ? H.BACK_OPEN : 1); };
  E.sun = (w) => (day(w.eve) ? H.SUN * w.eve.glazed : 0);
  // what a plain/clear/flint pot would melt next: the first input in T.INPUT[kind] the yard has
  E.input = (w, kind) => {
    const y = w.eve.yard;
    for (const inp of T.INPUT[kind]) if (Object.keys(inp).every((g) => y[g] >= inp[g] - 1e-9)) return inp;
    return null;
  };
  const freeSlots = (e) => e.lehr.slots - e.lehr.busy.length;
  // a pot draws heat while warming up, or while it has a batch under way with input for the next glass; a pot holding a
  // finished batch with no free cooling-oven slot waits and draws nothing
  E.potDraw = (w, p) => {
    if (!p.kind) return 0;
    if (p.warm > 0) return H.DRAW[p.kind];
    if (p.made >= T.BATCH - 1e-9) return 0;
    const inp = E.input(w, p.kind);
    if (!inp) return 0;
    return inp.broken ? H.BROKEN_DRAW : H.DRAW[p.kind];
  };
  const unsettled = (v) => v.jars.some((s) => s < T.SETTLE);
  E.warmOn = (w) => !!(w.done && w.eve.pudding && w.eve.dampers.back === 'open');
  E.demand = (w) => {
    const e = w.eve;
    if (!w.done) return { pots: 0, lehr: 0, warm: 0, total: 0 };
    const pots = e.pots.reduce((a, p) => a + E.potDraw(w, p), 0);
    const lehr = e.lehr.busy.filter((b) => !b.held).length * H.LEHR;
    const warm = E.warmOn(w) && unsettled(e.vaults.warm) ? H.WARM : 0;
    return { pots, lehr, warm, total: pots + lehr + warm };
  };
  const order = (b) => (b === 'candles' ? ['candles', 'wax'] : b === 'wax' ? ['wax', 'candles'] : ['wax']);
  const per = (k) => (k === 'candles' ? H.CANDLE : H.WAX);   // read live, so the model can vary them
  // heat/s-seconds the shelves can give now, for the burn setting and the dampers
  E.fuel = (w) => order(w.eve.burn).reduce((a, k) => a + w.store[k] * per(k), 0) * E.mult(w);
  // burn `heat` (after the dampers) in the setting's order; returns what was used
  function burn(w, heat) {
    const st = w.store, m = E.mult(w), used = { candles: 0, wax: 0 };
    let left = heat / m;   // raw heat still to find
    for (const k of order(w.eve.burn)) { if (left <= 1e-12) break; const n = Math.min(st[k], left / per(k)); st[k] = Math.max(0, st[k] - n); left -= n * per(k); used[k] = n; }
    const raw = heat / m - Math.max(0, left);
    return { heat: raw * m, raw, candles: used.candles, wax: used.wax };
  }

  // ---------------------------------------------------------------- vault conditions
  // reason ids (the game words them, 1.1): null = settling
  E.why = (w, vault) => {
    const e = w.eve, d = e.dampers;
    if (e.vaults[vault].shelves === 0 && !e.vaults[vault].jars.length) return 'noShelves';
    if (vault === 'cold') {
      if (d.sluice === 'shut') return 'sluiceShut';
      if (w.done && d.gal === 'open') return 'galleryOpen';   // the same rule as the smoke (E.galleryClear): a lit furnace with the gallery open
      return null;
    }
    if (vault === 'damp') return d.sluice === 'shut' ? null : 'dry';
    if (vault === 'warm') {
      if (!e.pudding || d.back !== 'open') return 'backShut';
      if (!w.done || e.heatRatio <= 0) return 'noHeat';
      return null;
    }
    return 'unknown';
  };
  // can the player (or Ida) stand at this vault's door now (2.2 and 3.4 "Walking"): smoke in the gallery while the
  // furnace burns with the gallery damper open; water in the drain while the sluice is shut; heat behind the back flue
  E.galleryClear = (w) => !(w.done && w.eve.dampers.gal === 'open') && w.eve.dampers.cool.gal <= 0;
  E.reach = (w, vault) => {
    const e = w.eve, d = e.dampers;
    if (!e.hatch) return false;
    if (vault === 'cold') return E.galleryClear(w);
    if (vault === 'warm') return e.pudding && E.galleryClear(w) && d.back === 'shut' && d.cool.back <= 0;
    if (vault === 'damp') return d.sluice !== null && d.sluice !== 'shut' && d.cool.drain <= 0;
    return false;
  };
  // loading from outside the hazard (blind playtest U1; works-under.js): the damp vault's chute is at the drain head,
  // above the water; the warm vault's hatch is in the cold vault, beside the back flue, so it needs the gallery clear.
  // Through them you can put jars in, take sleepers out and place or lift shelves, but not walk in. The cold vault has none.
  E.hatchReach = (w, vault) => {
    const e = w.eve;
    if (!e.hatch) return false;
    if (vault === 'damp') return e.dampers.sluice !== null;
    if (vault === 'warm') return !!e.pudding && E.galleryClear(w);
    return false;
  };
  // can the vault's shelves be worked from where you are: `via` 'hatch' (the chute or hatch) or the door (default)
  E.canLoad = (w, vault, via) => (via === 'hatch' ? E.hatchReach(w, vault) : E.reach(w, vault));
  E.vaultOpen = (w, v) => (v === 'cold' ? w.eve.found.coldvault : v === 'damp' ? w.eve.dampers.sluice !== null : w.eve.pudding);

  // ---------------------------------------------------------------- the step
  const SUB = 5;   // seconds per internal step: a 12 h call gives the same result as many small ones
  E.step = (w, dt, jar) => {
    const e = w.eve;
    const out = { glass: 0, settled: 0, heat: 0, candles: 0, wax: 0, ff: 0 };
    if (!e) return out;
    for (let left = dt; left > 1e-9; left -= SUB) one(w, Math.min(SUB, left), jar, out);
    return out;
  };
  // stage 1 and the evening round together, interleaved, so candles and wax made in a moment are fuel in that moment
  // (the offline chunk loop, 8.2). C is stage 1's WORKS_CORE.
  E.advance = (w, dt, jar, C) => {
    const s1 = { caps: 0, wax: 0, candles: 0, ff: 0 }, s2 = { glass: 0, settled: 0, heat: 0, candles: 0, wax: 0, ff: 0 };
    for (let left = dt; left > 1e-9; left -= SUB) {
      const h = Math.min(SUB, left);
      const a = C.step(w, h, jar); for (const k in s1) s1[k] += a[k] || 0;
      if (w.eve) one(w, h, jar, s2);
    }
    return { s1, s2 };
  };

  function one(w, h, jar, out) {
    const e = w.eve, y = e.yard, d = e.dampers;
    // damper cool-downs (smoke thinning, the drain emptying)
    for (const k in d.cool) d.cool[k] = Math.max(0, d.cool[k] - h);
    // 1. deliveries: Pell's cart (dune sand, a load a trip, candles a trip), the dredge (while the water is up), Hester
    if (e.cart && e.pell === 'cart' && w.pell) {
      e.cartT = Math.min(T.CART.trip, e.cartT + h);
      if (e.cartT >= T.CART.trip - 1e-9 && w.store.candles >= T.CART.candles && y.sand < T.YARD.sand - 1e-9) {
        w.store.candles -= T.CART.candles; e.counts.cartCandles += T.CART.candles;
        y.sand = Math.min(T.YARD.sand, y.sand + T.CART.load); e.cartT = 0;
      }
    }
    if (e.dredge && d.sluice === 'shut') {
      const x = e.dredge2 ? T.DREDGE.x2 : 1;
      y.silver = Math.min(T.YARD.silver, y.silver + T.DREDGE.silver * x * h);
      y.sand = Math.min(T.YARD.sand, y.sand + T.DREDGE.sand * x * h);
    }
    if (e.orders.hester2) { e.ironT += h; while (e.ironT >= T.HESTER_IRON) { e.ironT -= T.HESTER_IRON; y.iron = Math.min(T.YARD.iron, y.iron + 1); } }
    // 2. heat: the furnace burns fuel to meet the demand beyond the sun, up to the grate's cap (CAP heat a second of
    //    fuel, before the dampers); the dampers set how much heat that fuel gives; every machine runs at r
    const dem = E.demand(w);
    const sun = E.sun(w), mult = E.mult(w);
    let r = 1;
    e.burning = false; e.bound = null;
    out.candlesNow = 0;
    if (w.done && dem.total > 0) {
      const want = Math.min(Math.max(0, dem.total - sun), H.CAP * mult);   // heat/s after the dampers
      const can = Math.min(want, E.fuel(w) / h);
      const b = burn(w, can * h);
      if (Math.abs(b.heat - can * h) > 1e-6 * Math.max(1, can * h)) throw new Error('works-eve: burned ' + b.heat + ' heat for ' + can * h + ' needed');
      e.burning = b.heat > 1e-9;
      out.heat += b.heat; out.candles += b.candles; out.wax += b.wax; out.candlesNow = b.candles;
      const c = e.counts;
      c.heatBurned += b.heat; c.heatRaw += b.raw; c.candlesBurned += b.candles; c.waxBurned += b.wax; c.lit += h;
      r = Math.min(1, (b.heat / h + sun) / dem.total);
      if (r < 1 - 1e-9) { e.bound = can < want - 1e-9 ? 'fuel' : 'cap'; if (e.bound === 'fuel') c.boundFuel += h; else c.boundCap += h; }
      if (b.candles > 1e-9) c.noCandleRun = 0;
    } else if (w.done) e.counts.lit += h;
    e.heatRatio = w.done ? (dem.total > 0 ? r : 1) : 0;
    // 3. pots melt; full batches go to the cooling oven; it cools and empties to the yard
    let melted = 0;
    if (w.done) {
      for (const p of e.pots) {
        if (!p.kind) continue;
        if (p.warm > 0) { p.warm = Math.max(0, p.warm - r * h); continue; }
        let t = r * h / T.MELT;   // glass this pot can make in h
        while (t > 1e-12 && p.made < T.BATCH - 1e-9) {
          const inp = E.input(w, p.kind);
          if (!inp) break;
          let n = Math.min(t, T.BATCH - p.made);
          for (const g in inp) n = Math.min(n, y[g] / inp[g]);
          if (n <= 1e-12) break;
          for (const g in inp) y[g] = Math.max(0, y[g] - n * inp[g]);
          p.made += n; t -= n; melted += n;
          e.counts.glass += n; e.counts.made[p.kind] += n; out.glass += n;
        }
        if (p.made >= T.BATCH - 1e-9 && freeSlots(e) > 0) { e.lehr.busy.push({ kind: p.kind, n: T.BATCH, t: T.LEHR.cool }); p.made = 0; }
      }
      for (const b of e.lehr.busy) {
        if (!b.held) b.t -= r * h;
        if (b.t <= 0) {
          const room = T.YARD[b.kind] - y[b.kind];
          if (room >= b.n - 1e-9) { y[b.kind] += b.n; b.done = true; } else b.held = true;   // a full shelf holds the slot
        }
      }
      e.lehr.busy = e.lehr.busy.filter((b) => !b.done);
      // a held slot frees as soon as the shelf has room again
      for (const b of e.lehr.busy) if (b.held && T.YARD[b.kind] - y[b.kind] >= b.n - 1e-9) { y[b.kind] += b.n; b.done = true; }
      e.lehr.busy = e.lehr.busy.filter((b) => !b.done);
      // pots that were waiting for a slot
      for (const p of e.pots) if (p.kind && p.made >= T.BATCH - 1e-9 && freeSlots(e) > 0) { e.lehr.busy.push({ kind: p.kind, n: T.BATCH, t: T.LEHR.cool }); p.made = 0; }
      if (melted > 1e-12 && !(out.candlesNow > 0)) e.counts.noCandleRun += h;   // melting with no candle burned (any burn setting)
      e.counts.noCandleBest = Math.max(e.counts.noCandleBest, e.counts.noCandleRun);
    }
    // 4. vaults
    for (const v of VAULTS) {
      const vt = e.vaults[v];
      if (!vt.jars.length || E.why(w, v)) continue;
      // a crowded vault settles slower: a full vault (perVault jars) takes SETTLE, a single jar about a sixth of that
      const crowd = T.SETTLE_FLOOR + (1 - T.SETTLE_FLOOR) * vt.jars.length / T.SHELVES.perVault;
      const rate = (v === 'warm' ? r : 1) / crowd;
      for (let i = 0; i < vt.jars.length; i++) {
        if (vt.jars[i] >= T.SETTLE) continue;
        vt.jars[i] = Math.min(T.SETTLE, vt.jars[i] + rate * h);
        if (vt.jars[i] >= T.SETTLE) { e.counts.settled[v]++; out.settled++; }
      }
    }
    // 5. Ida keeps the vaults by day: settled jars up to the yard, new jars on empty shelves. She walks as the player
    //    does (no smoke, no water, no heat: E.reach) and never turns a damper. She refills only the vaults the player
    //    asked her to keep (idaKeeps), and only while the yard has room for the sleeper a jar will become.
    if (e.helpers.ida && day(e)) {
      for (const v of VAULTS) {
        if (!E.vaultOpen(w, v) || !(E.reach(w, v) || E.hatchReach(w, v))) continue;   // the door or the chute/hatch
        E.takeSettled(w, v);
        const vt = e.vaults[v], kind = SLEEP[v];
        while (e.idaKeeps[v] && vt.jars.length < vt.shelves && y[kind] + vt.jars.length < T.YARD[kind] && jar.ff >= T.JAR.ff && (y.oldJars >= 1 || y.plain >= T.JAR.plain)) {
          if (y.oldJars >= 1) y.oldJars--; else y.plain -= T.JAR.plain;
          jar.ff -= T.JAR.ff; out.ff += T.JAR.ff; vt.jars.push(0);
        }
      }
    }
    // 6. the great glass: Wen grinds it (a countdown; it runs in the offline step too)
    if (e.great.given && !e.great.ready) { e.great.left -= h; if (e.great.left <= 0) { e.great.left = 0; e.great.ready = true; } }
    // mastery: every shelf in the undercroft placed and holding a jar, with shelves in all three vaults
    if (d.sluice !== null && e.pudding && e.shelfFree === 0 && VAULTS.every((v) => e.vaults[v].shelves > 0 && e.vaults[v].jars.length >= e.vaults[v].shelves)) e.counts.fullVaults = true;
  }

  // ---------------------------------------------------------------- actions (the game's buttons; the model calls them too)
  const ok = { ok: true };
  const no = (why) => ({ ok: false, why });
  const haveIron = (w, inv) => w.eve.yard.iron + (inv.iron || 0);
  const payIron = (w, inv, n) => { const y = w.eve.yard; const a = Math.min(y.iron, n); y.iron -= a; inv.iron = (inv.iron || 0) - (n - a); };

  E.meltSeal = (w) => {
    const e = w.eve;
    if (e.hatch) return no('done');
    if (w.rooms < 4) return no('hallDark');
    if (w.store.candles < T.HATCH_CANDLES - 1e-9) return no('candles');
    w.store.candles -= T.HATCH_CANDLES; e.hatch = true; return ok;
  };
  E.descend = (w) => { const e = w.eve; if (!e.hatch) return no('sealed'); e.found.under = true; return ok; };
  E.readBook = (w) => { if (!w.eve.found.under) return no('far'); w.eve.found.daybook = true; return ok; };
  E.seeNightStore = (w) => { if (!w.eve.found.under) return no('far'); w.eve.found.nightstore = true; return ok; };
  // the works' old stock, carried up to the yard once: broken glass, old lantern frames and salvage panes, old jars, old iron
  E.takeStock = (w) => {
    const e = w.eve, y = e.yard, S = T.STOCK;
    if (!e.found.under) return no('far');
    if (e.stockTaken) return no('done');
    y.broken = Math.min(T.YARD.broken, y.broken + S.broken); y.frames += S.frames; y.panes += S.panes; y.oldJars += S.jars;
    y.iron = Math.min(T.YARD.iron, y.iron + S.iron);
    e.stockTaken = true; return ok;
  };
  E.walkGallery = (w) => { if (!w.eve.found.under) return no('far'); if (!E.galleryClear(w)) return no('smoke'); w.eve.found.coldvault = true; return ok; };
  // the gallery wheel has a twin inside the cold vault (spec 2.2), so the player can always turn it from either end
  E.setDamper = (w, which, to) => {
    const d = w.eve.dampers;
    if (which === 'gal') { if (d.gal === to) return no('same'); d.gal = to; if (to === 'shut' && w.done) d.cool.gal = T.CLEAR_S; return ok; }
    if (which === 'sluice') { if (d.sluice === null) return no('noGate'); if (d.sluice === to) return no('same'); d.sluice = to; if (to === 'open') d.cool.drain = T.CLEAR_S; return ok; }
    if (which === 'back') { if (d.back === null) return no('soot'); if (d.back === to) return no('same'); d.back = to; if (to === 'shut') d.cool.back = T.CLEAR_S; return ok; }
    return no('unknown');
  };
  E.hangGate = (w, inv) => {
    const e = w.eve;
    if (e.dampers.sluice !== null) return no('done');
    if (!e.found.coldvault) return no('far');
    if (haveIron(w, inv) < T.SLUICE_IRON) return no('iron');
    payIron(w, inv, T.SLUICE_IRON); e.dampers.sluice = 'open'; return ok;
  };
  E.letPudding = (w) => {
    const e = w.eve;
    if (e.pudding) return no('done');
    if (!e.orders.hester1 || !e.found.under) return no('noGoat');
    e.pudding = true; e.dampers.back = 'shut'; return ok;
  };
  // stage 1's grate (item 10): by day, when the furnace still has no grate, the yard's old iron will do. Before dawn
  // the grate keeps stage 1's rule (the satchel's ironstone), so stage 1's finale isn't moved.
  E.fitGrateOld = (w, flags) => {
    const e = w.eve;
    if (w.grate) return no('done');
    if (!(flags.dawn || day(e))) return no('night');
    if (e.yard.iron < T.GRATE_IRON) return no('iron');
    e.yard.iron -= T.GRATE_IRON; w.grate = true; return ok;
  };
  // the same, mixed (blind playtest E2): the yard's old iron first, then the satchel's ironstone (inv.iron), like every
  // other works job (payIron), so the works takes as little as it can from the RPG side. By day only.
  E.fitGrateMix = (w, inv, flags) => {
    const e = w.eve;
    if (w.grate) return no('done');
    if (!(flags.dawn || day(e))) return no('night');
    if (haveIron(w, inv) < T.GRATE_IRON) return no('iron');
    payIron(w, inv, T.GRATE_IRON); w.grate = true; return ok;
  };
  // the sand cut and the mine
  E.visitCut = (w) => { w.eve.found.sandcut = true; return ok; };
  E.findDredge = (w) => { if (!w.eve.found.sandcut) return no('far'); w.eve.found.dredge = true; return ok; };
  E.dig = (w, kind) => {   // kind 'sand' (dune) or 'silver'; one dig
    const e = w.eve, c = e.carry;
    if (!e.found.sandcut) return no('far');
    const room = T.SACK - c.sand - c.silver;
    if (room <= 0) return no('full');
    c[kind] += Math.min(room, T.DIG[kind]);
    if (kind === 'silver') e.found.silver = true;
    return ok;
  };
  E.chipSpar = (w, flags) => {
    const e = w.eve;
    if (!(flags.moleDead || flags.dawn)) return no('far');
    if (e.carry.spar >= T.SPAR_CARRY) return no('full');
    e.carry.spar = Math.min(T.SPAR_CARRY, e.carry.spar + T.SPAR_SWING); e.found.spar = true; return ok;
  };
  E.unload = (w) => {   // at the yard: the sack and the spar onto the shelves (what doesn't fit stays carried)
    const e = w.eve, c = e.carry, y = e.yard;
    for (const g of ['sand', 'silver', 'spar']) { const n = Math.min(c[g], T.YARD[g] - y[g]); y[g] += n; c[g] -= n; }
    return ok;
  };
  // pots
  E.buyPot = (w, inv) => {
    const e = w.eve, c = T.POTS.buy;
    if (!w.done) return no('cold');
    if (e.pots.length >= T.POTS.max) return no('max');
    if (e.yard.plain < c.plain || inv.ff < c.ff) return no('cost');
    e.yard.plain -= c.plain; inv.ff -= c.ff; e.pots.push({ kind: null, made: 0, warm: 0 }); return ok;
  };
  E.setPot = (w, i, kind) => {
    const e = w.eve, p = e.pots[i];
    if (!w.done) return no('cold');
    if (!p) return no('noPot');
    if (kind === null) { if (!p.kind) return no('same'); p.kind = null; p.made = 0; p.warm = 0; return ok; }   // let the pot go cold (its batch is lost)
    if (KINDS.indexOf(kind) < 0) return no('unknown');
    if (kind === 'clear' && !(e.found.silver)) return no('noSilver');
    if (kind === 'flint' && !e.orders.wen1) return no('noFlint');
    if (p.kind === kind) return no('same');
    p.kind = kind; p.made = 0; p.warm = T.WARMUP;   // the batch in the pot is lost, finished or not (3.3)
    return ok;
  };
  E.setBurn = (w, b) => { if (T.BURN.indexOf(b) < 0) return no('unknown'); w.eve.burn = b; return ok; };
  E.slotCost = (w) => ({ plain: T.LEHR.glass, ff: Math.round(T.LEHR.ff * Math.pow(T.LEHR.grow, w.eve.lehr.slots - T.LEHR.slots)) });
  E.addSlot = (w, inv) => {
    const e = w.eve, c = E.slotCost(w);
    if (e.lehr.slots >= T.LEHR.max) return no('max');
    if (!e.book.firstmelt) return no('noLehr');
    if (e.yard.plain < c.plain || inv.ff < c.ff) return no('cost');
    e.yard.plain -= c.plain; inv.ff -= c.ff; e.lehr.slots++; return ok;
  };
  // vaults: one pool of movable shelves. Placing or lifting a shelf means standing in that vault (E.reach) or working it
  // through its chute or hatch (`via` 'hatch', E.hatchReach); only an empty shelf can be lifted.
  E.placeShelf = (w, v, via) => {
    const e = w.eve, vt = e.vaults[v];
    if (!E.vaultOpen(w, v) || !E.canLoad(w, v, via)) return no('reach');
    if (e.shelfFree < 1) return no('none');
    if (vt.shelves >= T.SHELVES.perVault) return no('max');
    e.shelfFree--; vt.shelves++; return ok;
  };
  E.liftShelf = (w, v, via) => {
    const e = w.eve, vt = e.vaults[v];
    if (!E.canLoad(w, v, via)) return no('reach');
    if (vt.jars.length >= vt.shelves) return no('notEmpty');
    vt.shelves--; e.shelfFree++; return ok;
  };
  E.shelvesAll = (e) => e.shelfFree + VAULTS.reduce((a, v) => a + e.vaults[v].shelves, 0);
  E.buyShelf = (w, inv) => {   // a new shelf for the pool (the carpenter's; it goes to the clerk's office)
    const e = w.eve, c = T.SHELVES.buy;
    if (!e.found.under) return no('far');
    if (E.shelvesAll(e) >= T.SHELVES.max) return no('max');
    if (e.yard.plain < c.plain || inv.ff < c.ff) return no('cost');
    e.yard.plain -= c.plain; inv.ff -= c.ff; e.shelfFree++; return ok;
  };
  E.putJars = (w, v, n, inv, via) => {
    const e = w.eve, vt = e.vaults[v], y = e.yard;
    if (!E.vaultOpen(w, v) || !E.canLoad(w, v, via)) return no('reach');
    let k = 0;
    while (k < n && vt.jars.length < vt.shelves && inv.ff >= T.JAR.ff && (y.oldJars >= 1 || y.plain >= T.JAR.plain)) {
      if (y.oldJars >= 1) y.oldJars--; else y.plain -= T.JAR.plain;
      inv.ff -= T.JAR.ff; vt.jars.push(0); k++;
    }
    return k ? { ok: true, n: k } : no('cost');
  };
  // settled jars to the yard as sleepers (what doesn't fit stays on the shelf). No reach check here: callers check
  // (E.canLoad for the player, the door or hatch for Ida)
  E.takeSettled = (w, v) => {
    const e = w.eve, vt = e.vaults[v], kind = SLEEP[v];
    let n = 0;
    vt.jars = vt.jars.filter((s) => { if (s >= T.SETTLE && e.yard[kind] < T.YARD[kind] - 1e-9) { e.yard[kind]++; n++; return false; } return true; });
    return { ok: n > 0, n };
  };
  // works jobs
  E.glaze = (w, inv) => {
    const e = w.eve, c = T.GLAZE[e.glazed];
    if (!c) return no('max');
    if (!e.book.firstmelt) return no('noGlass');
    if (e.yard.plain < c.plain || inv.ff < c.ff) return no('cost');
    e.yard.plain -= c.plain; inv.ff -= c.ff; e.glazed++; return ok;
  };
  E.fitCart = (w, inv) => {
    const e = w.eve;
    if (e.cart) return no('done');
    if (!e.found.sandcut || !e.book.firstmelt) return no('notYet');
    if (e.yard.plain < T.CART.plain || inv.ff < T.CART.ff) return no('cost');
    e.yard.plain -= T.CART.plain; inv.ff -= T.CART.ff; e.cart = true; return ok;
  };
  E.setPell = (w, where) => { if (where === 'cart' && !w.eve.cart) return no('noCart'); if (!w.pell) return no('noPell'); w.eve.pell = where; return ok; };
  E.raiseDredge = (w, inv) => {
    const e = w.eve;
    if (e.dredge) return no('done');
    if (!e.orders.dree1 || !e.found.dredge || e.dampers.sluice === null) return no('notYet');
    if (e.yard.plain < T.DREDGE.plain || haveIron(w, inv) < T.DREDGE.iron) return no('cost');
    e.yard.plain -= T.DREDGE.plain; payIron(w, inv, T.DREDGE.iron); e.dredge = true; return ok;
  };
  // lanterns: glass 'plain' or 'clear' (3 glass, or an empty one back from the round), or 'old' (an old frame + 3
  // salvage panes + candles from the shelf; it is a clear lantern). Fill: 'loose' (before dawn only) or a sleeper kind.
  E.makeLantern = (w, glass, fill, inv) => {
    const e = w.eve, y = e.yard;
    if (glass !== 'plain' && glass !== 'clear' && glass !== 'old') return no('glass');
    if (y.lanterns.length >= T.YARD.lanterns) return no('full');
    if (fill === 'loose') { if (day(e)) return no('dayLoose'); if (inv.ff < T.LANTERN.loose) return no('ff'); }
    else if (!(fill === 'white' || fill === 'blue' || fill === 'gold') || y[fill] < 1) return no('fill');
    if (glass === 'old') {
      if (y.frames < 1 || y.panes < T.OLD.panes) return no('noOld');
      if (w.store.candles < T.OLD.candles) return no('candles');
      y.frames--; y.panes -= T.OLD.panes; w.store.candles -= T.OLD.candles;
    } else {
      const reuse = y.back[glass] > 0;
      if (!reuse && y[glass] < T.LANTERN.glass) return no('glassShort');
      if (reuse) y.back[glass]--; else y[glass] -= T.LANTERN.glass;
    }
    if (fill === 'loose') inv.ff -= T.LANTERN.loose; else y[fill]--;
    y.lanterns.push({ glass: glass === 'old' ? 'clear' : glass, fill, old: glass === 'old' || undefined });
    return ok;
  };
  const metNeeds = (e, needs) => needs.every((n) => (Array.isArray(n) ? n.some((m) => e.book[m]) : e.book[n]));
  const BYID = {}; for (const g of T.BOOK) BYID[g.id] = g;
  E.storyOk = (g, flags) => !g.story || g.story.split('|').some((f) => flags[f]);
  // is this book entry offered now (its needs, gate and story hold)? Day forms add dayNeeds.
  E.open = (w, id, flags) => {
    const e = w.eve, g = BYID[id];
    if (g.gate === 'day' && !day(e)) return false;
    if (!E.storyOk(g, flags)) return false;
    return metNeeds(e, g.needs.concat(day(e) ? (g.dayNeeds || []) : []));
  };
  // which lanterns an order takes: clear glass for a clear order, any glass for a plain one (clear is better); before
  // dawn any fill, after dawn the order's sleeper kind
  const glassFits = (want, l) => want === 'plain' || l.glass === 'clear';
  E.fits = (w, id, l) => { const o = T.ORDERS[id]; return glassFits(o.glass, l) && (day(w.eve) ? l.fill === o.day : !!l.fill); };
  // hang an order's lanterns from the yard at its lamp-house
  E.deliver = (w, id, flags) => {
    const e = w.eve, o = T.ORDERS[id];
    if (!o) return no('unknown');
    if (e.orders[id]) return no('done');
    if (!E.open(w, id, flags)) return no('notOpen');
    // the worst lanterns that fit go first: plain before clear, new before the old stock (which is finite and
    // clear), so a plain order never uses up the clear lanterns a clear order needs (code review, 2026-12-08)
    const rank = (l) => (l.glass === 'clear' ? 2 : 0) + (l.old ? 1 : 0);
    const pick = e.yard.lanterns.filter((l) => E.fits(w, id, l)).sort((a, b) => rank(a) - rank(b)).slice(0, o.n);
    if (e.hung[o.site].length + e.returned[o.site] + o.n > T.SITES[o.site]) return no('full');
    if (pick.length < o.n) return no(o.glass === 'clear' && e.yard.lanterns.some((l) => l.glass === 'plain') ? 'plainInWind' : 'lanterns');
    for (const l of pick) { e.yard.lanterns.splice(e.yard.lanterns.indexOf(l), 1); hang(e, o.site, l); }
    e.orders[id] = true;
    if (id === 'dree2') e.dredge2 = true;
    if (id === 'hester2') e.yard.iron = Math.min(T.YARD.iron, e.yard.iron + 1);
    if (id === 'mayor') e.helpers.twins = true;
    return ok;
  };
  function hang(e, site, l) { e.hung[site].push(l); if (l.fill && l.fill !== 'loose') e.counts.sleeperLanterns++; }
  // the dawn refit (7.2): a lantern with this customer's sleeper kind (and clear glass for Hester and Wen), hung again
  // where a loose one came back from; each pays the customer's first daylight payment in works-only goods (T.REFIT:
  // silver sand or ironstone to the yard, candles to stage 1's shelf), clamped to the cap. Returns {ok, got: {good: n}}.
  E.refitPay = (w, site) => {
    const e = w.eve, y = e.yard, got = {};
    for (const g in T.REFIT[site].pay) {
      const n = T.REFIT[site].pay[g];
      if (g === 'candles') { const cap = root.WORKS_CORE ? root.WORKS_CORE.storeCap(w).candles : Infinity; const a = Math.max(0, Math.floor(Math.min(n, cap - w.store.candles))); w.store.candles += a; got[g] = a; }
      else { const a = Math.max(0, Math.floor(Math.min(n, T.YARD[g] - y[g]))); y[g] += a; got[g] = a; }   // whole lumps (the dredge leaves fractions)
    }
    return got;
  };
  E.refit = (w, site, inv) => {
    const e = w.eve, R = T.REFIT[site];
    if (!R || !day(e)) return no('notYet');
    if (e.returned[site] < 1) return no('none');
    if (e.hung[site].length >= T.SITES[site]) return no('full');
    const want = site === 'dree' ? 'plain' : 'clear';
    const l = e.yard.lanterns.find((x) => x.fill === R.kind && glassFits(want, x));
    if (!l) return no('lanterns');
    e.yard.lanterns.splice(e.yard.lanterns.indexOf(l), 1); hang(e, site, l);
    e.returned[site]--; e.counts.refits++;
    const got = E.refitPay(w, site);
    for (const g in got) e.counts.refitPaid += got[g];
    return { ok: true, got };
  };
  // room at a lamp-house beyond what its undelivered orders and the lanterns that came back at dawn will need; an
  // extra lantern may only use that, so a lamp-house can never be filled past an order or a refit (code review)
  E.spare = (w, site) => {
    const e = w.eve; let owed = e.returned[site] || 0;
    for (const id in T.ORDERS) if (T.ORDERS[id].site === site && !e.orders[id]) owed += T.ORDERS[id].n;
    return T.SITES[site] - e.hung[site].length - owed;
  };
  E.hangExtra = (w, site) => {   // a lantern beyond the orders, in the lamp-house's spare room (counts for m_tenstay)
    const e = w.eve;
    if (E.spare(w, site) < 1) return no('full');
    const l = e.yard.lanterns.find((x) => x.fill && x.fill !== 'loose' && (site === 'dree' || site === 'mayor' || x.glass === 'clear'));
    if (!l) return no('lanterns');
    e.yard.lanterns.splice(e.yard.lanterns.indexOf(l), 1); hang(e, site, l); return ok;
  };
  E.setIdaKeeps = (w, v, on) => { if (!(v in w.eve.idaKeeps)) return no('unknown'); w.eve.idaKeeps[v] = !!on; return ok; };
  E.giveIda = (w, flags) => {
    const e = w.eve;
    if (e.orders.ida) return no('done');
    if (!E.open(w, 'ida', flags) || !w.ida) return no('notOpen');
    if (e.yard[T.IDA_SLEEPER] < 1) return no('fill');
    e.yard[T.IDA_SLEEPER]--; e.orders.ida = true; e.helpers.ida = true; return ok;
  };
  E.giveGreat = (w, flags) => {
    const e = w.eve;
    if (e.great.given) return no('done');
    if (!E.open(w, 'greatglass', flags)) return no('notOpen');
    if (e.yard.flint < T.GREAT.flint || e.yard.spar < T.GREAT.spar) return no('cost');
    e.yard.flint -= T.GREAT.flint; e.yard.spar -= T.GREAT.spar; e.great.given = true; e.great.left = T.GREAT.grind; return ok;
  };
  // the evening lamp: parts go onto the plinth as the player has them; the lamp is lit when every part is on
  E.plinthWants = (w) => {
    const e = w.eve, c = T.EVENING, p = e.plinth;
    return { great: 1 - p.great, clear: c.clear - p.clear, iron: c.iron - p.iron, white: c.each - p.white, blue: c.each - p.blue, gold: c.each - p.gold };
  };
  E.fitEvening = (w, inv, flags) => {
    const e = w.eve, y = e.yard, p = e.plinth;
    if (e.evening) return no('done');
    if (!E.open(w, 'evening', flags)) return no('notOpen');
    const want = E.plinthWants(w);
    let put = 0;
    if (want.great > 0 && e.great.ready) { p.great = 1; put++; }
    for (const k of ['clear', 'white', 'blue', 'gold']) { const n = Math.min(want[k], Math.floor(y[k] + 1e-9)); if (n > 0) { y[k] -= n; p[k] += n; put += n; } }
    const ni = Math.min(want.iron, Math.floor(haveIron(w, inv) + 1e-9)); if (ni > 0) { payIron(w, inv, ni); p.iron += ni; put += ni; }
    if (Object.values(E.plinthWants(w)).every((n) => n <= 0)) { e.evening = true; e.orders.evening = true; }
    return put ? { ok: true, n: put } : no('parts');
  };

  // ---------------------------------------------------------------- dawn (7.1): idempotent
  E.dawn = (w) => {
    const e = w.eve;
    if (!e || e.dawnSeen) return null;
    let back = 0, stay = 0;
    for (const site in e.hung) e.hung[site] = e.hung[site].filter((l) => { if (l.fill === 'loose') { e.yard.back[l.glass]++; e.returned[site]++; back++; return false; } stay++; return true; });
    e.yard.lanterns = e.yard.lanterns.filter((l) => { if (l.fill === 'loose') { e.yard.back[l.glass]++; back++; return false; } return true; });
    e.dawnSeen = true; e.dawnTold = false; if (!w.done) e.lateStart = true;
    return { back, stay };
  };

  // ---------------------------------------------------------------- the round book's done-checks
  const DONE = {
    furnace: (w) => !!w.done,
    hatch: (w, e) => e.hatch && e.found.under,
    sand: (w, e) => e.found.sandcut, silver: (w, e) => e.found.silver, dredgefound: (w, e) => e.found.dredge,
    daybook: (w, e) => e.found.daybook, nightstore: (w, e) => e.found.nightstore, coldvault: (w, e) => e.found.coldvault,
    sluice: (w, e) => e.dampers.sluice !== null,
    firstmelt: (w, e) => e.counts.glass > 0, clear: (w, e) => e.counts.made.clear > 0, flint: (w, e) => e.counts.made.flint > 0,
    cart: (w, e) => e.cart, dredge: (w, e) => e.dredge,
    firstsleeper: (w, e) => e.counts.settled.cold > 0, firstblue: (w, e) => e.counts.settled.damp > 0, firstgold: (w, e) => e.counts.settled.warm > 0,
    spar: (w, e) => e.found.spar, pudding: (w, e) => e.pudding,
    glaze1: (w, e) => e.glazed >= 1, glaze2: (w, e) => e.glazed >= 2, glaze3: (w, e) => e.glazed >= 3, glaze4: (w, e) => e.glazed >= 4,
    dawn: (w, e) => e.dawnSeen,
    greatglass: (w, e) => e.great.ready, evening: (w, e) => e.evening,
    m_glass: (w, e) => e.counts.glass >= T.MASTERY.glass - 1e-9, m_nocandles: (w, e) => e.counts.noCandleBest >= T.MASTERY.noCandles,
    m_tenstay: (w, e) => e.counts.sleeperLanterns >= T.MASTERY.tenStay,
    m_level9: (w) => Object.values(w.st).some((s) => s.level >= T.MASTERY.level),
    m_fullvaults: (w, e) => e.counts.fullVaults,
    // every lantern that came back at dawn sent out again (a late arrival had none come back, so it is done at dawn)
    m_refit: (w, e) => e.dawnSeen && Object.values(e.returned).every((n) => n <= 0),
  };
  for (const id of ['dree1', 'hester1', 'wen1', 'dree2', 'hester2', 'wen2', 'mayor', 'ida']) DONE[id] = (w, e) => !!e.orders[id];
  for (const g of T.BOOK) if (!DONE[g.id]) throw new Error('works-eve-core: no done-check for book entry ' + g.id);
  E.isDone = (w, id) => DONE[id](w, w.eve);
  // tick every entry that is offered and done; returns the ids ticked now (in book order)
  E.updateBook = (w, flags) => {
    const e = w.eve, now = [];
    for (let grew = true; grew;) {
      grew = false;
      for (const g of T.BOOK) {
        if (e.book[g.id] || !E.open(w, g.id, flags) || !DONE[g.id](w, e)) continue;
        e.book[g.id] = true; now.push(g.id); grew = true;
      }
    }
    return now;
  };

  root.WORKS_EVE_CORE = E;
})(typeof window !== 'undefined' ? window : globalThis);
