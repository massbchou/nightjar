// Game state + save system.
// G.state is plain JSON. Anything that must persist goes in G.state.
// Save format: { v: SAVE_VERSION, t: timestamp, s: state }.
// To change the shape of state later, bump SAVE_VERSION and add a migration. Clean-ups that depend on the
// current item defs (pieces out of slots they no longer fit, tempering refunds) run in migrate() on every load instead.
(function () {
  const SAVE_VERSION = 1;
  const KEY_AUTO = 'nightjar.save.auto';
  const KEY_SLOT = (n) => 'nightjar.save.slot' + n;

  G.defaultState = () => ({
    fireflies: 0,          // in the jar (float; floor for display)
    rate: 1,               // base fireflies per second (other sources add via G.rateSources)
    totalCaught: 0,
    released: 0,           // lifetime released
    warmed: 0,             // lifetime "warmed hands" -> max HP
    hp: 100,
    flags: {},             // arbitrary progress flags: G.flag('x') / G.setFlag('x', v)
    counters: {},          // arbitrary numeric counters
    inv: {},               // itemId -> qty
    equip: { weapon: null, offhand: null, head: null, armor: null, legs: null, hands: null, feet: null, charm: null, trinket: null, ring: null, ring2: null, lantern: null, jar: null, trinket2: null }, // one per slot in G.SLOTS (js/core/player.js)
    ui: {},                // remembered UI choices, e.g. ui.satchel = {sub, cat, sel, slot, perm, outfits} (js/scenes/satchel.js)
    spells: [],            // known spell ids
    buffs: {},             // timed buffs: id -> {left, total, stats} (js/core/buffs.js)
    stolen: [],            // items a creature is carrying off: [{id, slot, by, zone}]; given back on load and zone change (engine W.steal)
    temper: {},            // Brannoch's tempering: item id -> level (js/content/economy.js; read by G.stats())
    skills: {}, wants: {}, grade: {}, gradeOver: {}, rematch: {}, // grafts, wants met, graded pieces, boss rematches (js/core/craft.js)
    unheard: {},           // what somebody hadn't finished saying when you walked off: 'zone:who' -> {lines, again} (js/core/ui.js, ui.talk)
    notes: {},             // discovered field-note ids -> timestamp
    notesRead: {},         // field-note ids the player has opened in the notebook -> true
    notesFolded: {},       // field-note categories the player folded shut -> true
    tabsUnlocked: ['jar', 'options'], // options is a utility tab: it never makes the tab bar appear on its own
    tab: 'jar',
    zone: null,            // current world zone id
    pos: null,             // {x,y} in current zone
    zoneMemory: {},        // zoneId -> { seen: base64 bitmask string, data: {} }
    far: null,             // trips to the random areas (js/content/far/trip.js); made on first use
    works: null,           // the lantern works (js/content/works.js, docs/wiki/53-works.md); made on first use
    travelVisited: {},     // zoneId -> true for zones with a `travel` block the player has entered (world map, js/scenes/worldmap.js)
    playTime: 0,           // seconds
    created: Date.now(),
    lastTick: Date.now(),
  });

  // migrations[n] upgrades a save from version n to n+1
  const migrations = {
    // 1: (s) => { s.newField = 0; return s; },
  };

  function migrate(save) {
    let v = save.v || 1, s = save.s;
    while (v < SAVE_VERSION) {
      if (!migrations[v]) throw new Error('No migration from save version ' + v);
      s = migrations[v](s); v++;
    }
    // fill any missing fields from defaults (lets new features add state safely)
    const d = G.defaultState();
    for (const k in d) if (!(k in s)) s[k] = d[k];
    for (const k in d.equip) if (!(k in s.equip)) s.equip[k] = null;
    fitSlots(s);
    refundTemper(s);
    return s;
  }

  // Pieces in slots they no longer fit (docs/wiki/33-items-v2.md section 7 "Old saves"). Runs on every load
  // rather than as a numbered migration because it depends on the current item defs, and later conversions
  // need it too. Any slot holding an item that is now permanent (`key`/`passive`/`carried`), has no slot, or
  // belongs in another slot is emptied; the item stays in the inventory, so a permanent keeps working. A piece
  // that moved to another slot (the umbrella to the other hand, the thimble and the toad ring to the ring, the
  // corn dolly and three more from the neck to the charm slot, `trinket`) is
  // then worn there if that slot is empty (the umbrella only if no two-hander is in hand), so nothing quietly
  // stops working. A two-hander worn with something in the other hand empties the other hand.
  function fitSlots(s) {
    const moved = [];
    for (const sl in s.equip) {
      const id = s.equip[sl], def = id && G.data.items[id];
      if (!def) continue;   // an item no longer registered: left alone (it can't be worn or read anyway)
      const permanent = G.isPermanent(def);
      if (!permanent && def.slot === G.slotKind(sl) && G.SLOTS.find((o) => s.equip[o] === id) === sl) continue;   // and worn once only
      s.equip[sl] = null;
      if (!permanent && def.slot && G.SLOTS.includes(def.slot)) moved.push({ id, from: sl, to: def.slot, def });
      else console.log('[save] took', id, 'out of the', sl, 'slot:', permanent ? 'it is carried now' : 'it is in the satchel');
    }
    const twoHand = () => { const w = s.equip.weapon && G.data.items[s.equip.weapon]; return !!(w && w.twoHanded); };
    for (const m of moved) {
      if (Object.values(s.equip).includes(m.id)) continue;   // it was in two places, and is still in one
      m.to = G.SLOTS.find((sl) => G.slotKind(sl) === m.to && !s.equip[sl] && sl !== 'trinket2') || m.to;
      const free = !s.equip[m.to] && !(m.to === 'offhand' && twoHand()) && !(m.def.twoHanded && s.equip.offhand);
      if (free) s.equip[m.to] = m.id;
      console.log('[save] took', m.id, 'out of the', m.from, 'slot:', free ? 'it is worn in ' + m.to + ' now' : 'it is in the satchel');
    }
    if (twoHand() && s.equip.offhand) {
      console.log('[save] took', s.equip.offhand, 'out of the offhand slot:', s.equip.weapon, 'takes both hands; it is in the satchel');
      s.equip.offhand = null;
    }    // a hand left empty by a move (the umbrella was a weapon and is an off-hand piece now): take up the best
    // weapon you own instead of loading empty-handed (village agent's review, 2026-11-29)
    if (moved.some((m) => m.from === 'weapon') && !s.equip.weapon) {
      let best = null;
      for (const id in s.inv || {}) {
        const d = G.data.items[id];
        if (!d || d.slot !== 'weapon' || !(s.inv[id] > 0) || (d.twoHanded && s.equip.offhand)) continue;
        if (!best || ((d.stats && d.stats.atk) || 0) > ((best.stats && best.stats.atk) || 0)) best = d;
      }
      if (best) { s.equip.weapon = best.id; console.log('[save] the weapon hand was empty after the move: took up', best.id); }
    }
  }
  // Tempering on a piece that can no longer be tempered (only weapon and armour pieces can; a save that tempered
  // the umbrella while it was a weapon): G.stats() would throw. Brannoch refunds the fireflies and ironstone of
  // every level (the tempering table, G.econ.TEMPER in js/content/economy.js; the kingsclaw stays with him).
  function refundTemper(s) {
    const tm = s.temper; if (!tm) return;
    for (const id of Object.keys(tm)) {
      const def = G.data.items[id];
      if (!def || (def.slot && G.TEMPER_STAT[def.slot])) continue;
      if (!G.econ || !G.econ.TEMPER) throw new Error('[save] ' + id + ' is tempered but can no longer be, and the tempering table (G.econ.TEMPER, js/content/economy.js) is not loaded to refund it');
      const lv = tm[id];
      if (!(Number.isInteger(lv) && lv >= 0 && lv < G.econ.TEMPER.length)) throw new Error('[save] G.state.temper.' + id + ' is ' + JSON.stringify(lv) + ': not a level the tempering table has');
      let ff = 0, iron = 0;
      for (let k = 1; k <= lv; k++) { ff += G.econ.TEMPER[k][0]; iron += G.econ.TEMPER[k][1]; }
      delete tm[id];
      s.fireflies += ff;
      if (iron) s.inv.ironstone = (s.inv.ironstone || 0) + iron;
      console.log('[save] refunded tempering of', id, '(+' + lv + ', no longer a weapon or armour):', ff, 'fireflies and', iron, 'ironstone');
      if (lv > 0) {
        const name = def.name.replace(/^(a|an) /, 'the ');
        setTimeout(() => { if (G.ui && G.ui.toast) G.ui.toast('Brannoch sends back what you paid for tempering ' + name + '.', 6000); }, 700);
      }
    }
  }

  G.state = G.defaultState();

  G.flag = (name) => G.state.flags[name];
  G.setFlag = (name, v = true) => {
    if (G.state.flags[name] === v) return;
    G.state.flags[name] = v; G.emit('flag', name, v);
  };
  G.count = (name) => G.state.counters[name] || 0;
  G.addCount = (name, d = 1) => { G.state.counters[name] = G.count(name) + d; return G.state.counters[name]; };

  // ---- serialize ----
  G.serialize = () => { G.emit('saving'); return JSON.stringify({ v: SAVE_VERSION, t: Date.now(), gv: G.VERSION, s: G.state }); };
  G.deserialize = (str) => {
    const save = JSON.parse(str);
    if (!save || !save.s) throw new Error('That doesn\'t look like a save.');
    return migrate(save);
  };

  G.save = (key = KEY_AUTO) => {
    try { localStorage.setItem(key, G.serialize()); G.lastSaved = { key, t: Date.now() }; G.emit('save', key); return true; }
    catch (e) { console.error('[save] failed to write', key, e); G.ui && G.ui.toast('could not save: ' + e.message); return false; }
  };
  G.saveSlot = (n) => G.save(KEY_SLOT(n));
  G.slotInfo = (n) => {
    const raw = localStorage.getItem(KEY_SLOT(n));
    if (!raw) return null;
    try { const p = JSON.parse(raw); return { t: p.t, fireflies: p.s.fireflies, playTime: p.s.playTime }; }
    catch (e) { return { corrupt: true }; }
  };

  // Load replaces state and reboots the UI.
  G.loadFrom = (str, source) => {
    const s = G.deserialize(str);
    G.state = s;
    console.log('[save] loaded from', source, 'playTime', s.playTime);
    G.emit('load');
  };
  G.loadSlot = (n) => { const raw = localStorage.getItem(KEY_SLOT(n)); if (!raw) throw new Error('slot ' + n + ' is empty'); G.loadFrom(raw, 'slot' + n); };
  G.loadAuto = () => {
    const raw = localStorage.getItem(KEY_AUTO);
    if (!raw) return false;
    G.loadFrom(raw, 'autosave'); return true;
  };
  G.exportSave = () => btoa(unescape(encodeURIComponent(G.serialize())));
  // what is in an export, without loading it: { v, t, gv, s }. Throws if it isn't one.
  G.readSave = (b64) => {
    let p; try { p = JSON.parse(decodeURIComponent(escape(atob(b64.trim())))); } catch (e) { throw new Error('it isn\'t a whole save'); }
    if (!p || !p.s || typeof p.s.fireflies !== 'number' || !p.s.inv || typeof p.s.inv !== 'object') throw new Error('that isn\'t a save'); return p;
  };
  G.importSave = (b64) => G.loadFrom(decodeURIComponent(escape(atob(b64.trim()))), 'import');
  G.wipe = () => { localStorage.removeItem(KEY_AUTO); G.state = G.defaultState(); G.emit('load'); };
})();
