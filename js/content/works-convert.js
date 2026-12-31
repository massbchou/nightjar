// Old saves meet the new lantern works (docs/wiki/56-works-wax.md "old saves"). Until December 2026 the works was four rooms
// with a furnace, kept in G.state.works; now it is one hall, kept in G.state.hall. This turns one into the other, once, on
// load and before any zone is entered. G.state.works stays whole and is never written again: sections 2 and 3 hand its glass,
// iron and lanterns back. The rule part (WORKS_CONVERT) has no G. Logs: '[works] converted'.
(function (root) {
  const H = root.HALL_CORE, T = root.HALL_TUNING;
  const C = root.WORKS_CONVERT = {};
  C.OLD_BUILD = { bed: 400, hive: 800, bench: 6000 };   // what the old works charged for the first of each: half comes back for one that doesn't fit
  C.CANDLES_A_LEVEL = 20;
  C.FURNACE = { light: 300, brass: 150 };               // the furnace is gone: what a player who had lit it gets instead
  C.YARD_ROWS = [15000, 40000, 100000, 250000, 600000, 1500000];   // what the store yard's rows of floor cost. Half comes back, and half of what stood on them cost
  C.GONE = ['works_store', 'works_under', 'works_yard', 'sandcut'];
  // the best free square for machine t: what it makes there, and what it does for the ones beside it
  function spot(h, t) {
    let best = null;
    for (const i of H.ALL) {
      if (!H.usable(h, i) || h.tiles[i]) continue;
      h.tiles[i] = t; let v = H.fit(h, i, t).m; for (const j of H.nb(i)) if (h.tiles[j]) v += H.fit(h, j, h.tiles[j]).m; delete h.tiles[i];
      for (const j of H.nb(i)) if (h.tiles[j]) v -= H.fit(h, j, h.tiles[j]).m;
      if (!best || v > best.v + 1e-9) best = { i, v };
    }
    return best && best.i;
  }
  // old: G.state.works. Returns { h, ff, left: [machines that didn't fit] }
  C.convert = (old, seed) => {
    const h = H.fresh(seed), rooms = old.rooms || 0; let ff = 0; const left = [];
    if (rooms >= 3) h.bays.b = true; if (rooms >= 4) { h.bays.c = true; h.orders.mayor = 1; }
    if (old.done) h.bays.d = true;
    if (old.pell) { h.pell = true; h.orders.pell = 1; }
    if (old.ida) { h.queens = 1; h.orders.ida = 1; }
    const L = Object.values(old.st || {}).map((s) => ({ t: s.type, lv: Math.max(1, Math.floor(s.level || 1)) })).filter((s) => H.MACHINES.includes(s.t)).sort((a, b) => b.lv - a.lv);
    // highest first; leave a free square a bay to move things about with
    for (const s of L) { const i = spot(h, s); if (i) h.tiles[i] = Object.assign(s, { paid: 0 }); else { left.push(s); ff += Math.round((C.OLD_BUILD[s.t] || 0) / 2); h.light += C.CANDLES_A_LEVEL * s.lv; } }
    // the store yard: its floor, chests, boxes and chutes are gone (machines that stood there are in old.st, and moved above)
    const F = old.floor || {}, boxes = Object.values(F.tiles || {}).concat(F.held || []), box = (k) => boxes.reduce((n, t) => n + ((t.has && t.has[k]) || 0), 0);
    const yard = Math.round((C.YARD_ROWS.slice(0, F.rows || 0).reduce((n, x) => n + x, 0) + boxes.filter((t) => !t.sid).reduce((n, t) => n + (t.paid || 0), 0)) / 2); ff += yard;
    const st = old.store || {}, cap = H.cap(h);
    h.light += Math.floor((st.candles || 0) + box('candles')); h.goods.caps = Math.min(cap, (st.caps || 0) + box('caps')); h.goods.wax = Math.min(cap, (st.wax || 0) + box('wax'));
    if (old.done) { h.light += C.FURNACE.light; h.goods.brass = C.FURNACE.brass; }
    h.total.made = Math.floor(old.made || 0); h.converted = { rooms, done: !!old.done, left: left.length, ff: ff - yard, yard };
    return { h, ff, left };
  };
  if (!root.G || !root.G.on) return;
  const G = root.G;
  C.run = () => {
    const s = G.state, old = s.works;
    if (old && old.rooms > 0 && !s.hall) {
      const r = C.convert(old, 1 + Math.floor(Math.random() * 1e9)); s.hall = r.h; if (r.ff) s.fireflies += r.ff;
      if (s.zoneMemory) delete s.zoneMemory.works;   // the old building's fog and records fit another map
      console.log('[works] converted: rooms', old.rooms, 'machines placed', Object.keys(r.h.tiles).length, 'paid back', r.left.length, 'for', r.ff, 'ff; light', Math.round(r.h.light));
    }
    // nobody can stand or wake up in a place that's gone, or at the old building's spot in the new one
    const put = (o, zk) => { if (o && (C.GONE.includes(o[zk]) || (o[zk] === 'works' && old && !(s.hall && s.hall.moved)))) { o[zk] = 'works'; return true; } return false; };
    const at = G.data.zones.works.entries.door;
    if (put(s, 'zone')) { s.pos = { x: at.x, y: at.y }; console.log('[works] converted: standing at the hall\'s door now'); }
    if (put(s.respawn, 'zone')) { s.respawn.x = at.x; s.respawn.y = at.y; }
    if (s.hall) s.hall.moved = true;
    if (s.travelVisited) for (const k of C.GONE) delete s.travelVisited[k];
  };
  G.on('load', C.run);
})(typeof window !== 'undefined' ? window : globalThis);
