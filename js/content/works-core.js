// The lantern works' economy as plain functions of its state (docs/wiki/53-works.md). No world, no G: the game
// (js/content/works.js) and the timing model (tools/works-model.js) both run the works through these, so the
// model times exactly what the game does. Numbers come from WORKS_TUNING (js/content/works-tuning.js).
//
// State `w` (G.state.works in the game):
//   rooms: how many rooms are lit (0 = the works isn't lit yet), st: {slotId: {type, level}} every station,
//   the front room's fixed bench included (slot 'bench0'), store: {caps, wax, candles} on the shelves,
//   queue: candles paid for and waiting at the benches (loading by hand), off: benches switched off,
//   pell / ida: helpers hired, grate / furnace / done: the end of tier 1, made: candles made in all, orders: done.
(function (root) {
  const T = root.WORKS_TUNING;
  const S = T.STATIONS;
  const C = {};
  C.count = (w, type) => { let n = 0; for (const k in w.st) if (w.st[k].type === type) n++; return n; };
  C.levels = (w, type) => { let n = 0; for (const k in w.st) if (w.st[k].type === type) n += w.st[k].level; return n; };
  // sync: every threshold of one kind reached multiplies that kind's output by SYNC.mult
  C.sync = (w, type) => { const n = C.count(w, type); let m = 1; for (const t of (T.SYNC[type] || [])) if (n >= t) m *= T.SYNC.mult; return m; };
  C.room = (w) => T.ROOMS[Math.max(0, w.rooms - 1)];
  C.storeCap = (w) => C.room(w).store;
  // the fixed bench is not built, so it doesn't count toward the price of the next one
  C.buildCost = (w, type) => Math.round(S[type].build * Math.pow(S[type].buildGrow, C.count(w, type) - (type === 'bench' ? 1 : 0)));
  // glazing a window in the evening round (w.eve.glazed, js/content/works-eve-core.js) raises the limit by one per room
  C.maxLevel = (w) => T.LEVEL_BASE + T.LEVEL_PER_ROOM * w.rooms + (w.eve ? w.eve.glazed : 0);
  C.levelCost = (type, L) => Math.round(S[type].level * Math.pow(S[type].levelGrow, L - 1));   // level L -> L + 1
  C.hiveWax = (w, levels) => levels * S.hive.wax * C.sync(w, 'hive') * (w.ida ? T.HELPERS.ida.mult : 1);   // wax/s of fed hives
  // neighbours: the squares either side in the same row (T.SLOT_ROWS)
  const NB = {};
  for (const row of T.SLOT_ROWS) row.forEach((id, i) => { NB[id] = [row[i - 1], row[i + 1]].filter(Boolean); });
  C.neighbours = (id) => NB[id] || [];
  C.hivesBeside = (w, id) => C.neighbours(id).filter((n) => w.st[n] && w.st[n].type === 'hive').length;
  // what one bed grows (caps/s), with its neighbouring hives and the beds' sync
  C.bedCaps = (w, id) => w.st[id].level * S.bed.caps * (1 + T.ADJ_BED * C.hivesBeside(w, id)) * C.sync(w, 'bed');
  C.rates = (w) => ({
    caps: Object.keys(w.st).filter((k) => w.st[k].type === 'bed').reduce((a, k) => a + C.bedCaps(w, k), 0),
    eat: C.levels(w, 'hive') * S.hive.eats,
    wax: C.hiveWax(w, C.levels(w, 'hive')),
    bench: w.off ? 0 : C.levels(w, 'bench') / S.bench.every,
  });

  // One step of dt seconds. `jar` is {ff}: the fireflies Pell may spend at the benches (she pays as she goes).
  // Returns what happened, so the caller can log and pay: {caps, wax, candles, ff, hungry}.
  C.step = (w, dt, jar) => {
    const out = { caps: 0, wax: 0, candles: 0, ff: 0, hungry: false };
    if (!w.rooms) return out;
    const r = C.rates(w), cap = C.storeCap(w), st = w.store;
    const c0 = st.caps; st.caps = Math.min(cap.caps, st.caps + r.caps * dt); out.caps = st.caps - c0;
    const fed = r.eat > 0 ? Math.min(1, st.caps / (r.eat * dt)) : 1;
    st.caps -= r.eat * dt * fed;
    out.hungry = r.eat > 0 && fed < 1;
    const w0 = st.wax; st.wax = Math.min(cap.wax, st.wax + r.wax * (T.HUNGRY + (1 - T.HUNGRY) * fed) * dt); out.wax = st.wax - w0;
    // benches: a hand-loaded queue is already paid for; Pell takes wax and fireflies for each candle as she goes
    let n = r.bench * dt;
    n = Math.min(n, cap.candles - st.candles);
    // a hand-loaded queue is used first (also after Pell is hired: it was paid for), then Pell pays for the rest
    const q = Math.min(n, w.queue); w.queue -= q;
    let p = 0;
    // Pell pays at the benches only while she is on them (in the evening round she may be out with the sand cart)
    if (w.pell && !(w.eve && w.eve.pell === 'cart')) {
      p = Math.max(0, Math.min(n - q, st.wax / S.bench.wax, jar.ff / S.bench.ff));
      st.wax -= p * S.bench.wax; jar.ff -= p * S.bench.ff; out.ff = p * S.bench.ff;
    }
    n = q + p;
    st.candles += n; out.candles = n; w.made = (w.made || 0) + n;
    return out;
  };

  // Loading the benches by hand: how many candles you can pay for now (room in the queue, wax, fireflies).
  C.canLoad = (w, ff) => Math.max(0, Math.floor(Math.min(T.BENCH_QUEUE * C.count(w, 'bench') - w.queue, w.store.wax / S.bench.wax, ff / S.bench.ff)));
  C.load = (w, n) => { w.queue += n; w.store.wax -= n * S.bench.wax; return n * S.bench.ff; };   // returns the fireflies to take

  C.fresh = () => Object.assign({ open: false, rooms: 0, st: { bench0: { type: 'bench', level: 1 } }, store: { caps: 0, wax: 0, candles: 0 }, queue: 0, off: false,
    pell: false, ida: false, grate: false, furnace: { candles: 0, wax: 0, ff: 0 }, done: false, made: 0, orders: {} },
    root.WORKS_EVE_CORE ? { eve: root.WORKS_EVE_CORE.fresh() } : {});   // the evening round's state, when its core is loaded
  root.WORKS_CORE = C;
})(typeof window !== 'undefined' ? window : globalThis);
