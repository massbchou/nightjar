// G.debug: internal playtest tools. NOT shown in the UI; used from the console and by
// tools/playtest.js + tools/play.js (see docs/wiki/12-playtesting.md).
// Everything here runs on game time: nothing waits on the wall clock.
(function () {
  const D = G.debug = {};
  const snaps = {}; // in-page savestates: name -> serialized save string
  const SNAP_KEY = (n) => 'nightjar.debug.snap.' + n;

  // When true, the rAF loop stops advancing the game; only skip()/act() move time.
  // The playtest harness sets window.__PT_AGENT before the page loads.
  D.agentMode = !!window.__PT_AGENT;
  // Game-seconds one agent action (a click or a key press without a world hook) advances.
  D.BEAT = 0.25;

  // ---- economy / inventory / progress ----
  D.give = (n = 1000) => { G.gain(n); G.ui.updateCounter(); return G.ff(); };
  D.item = (id, q = 1) => { G.give(id, q); return G.qty(id); };
  D.flag = (name, v = true) => { G.setFlag(name, v); return G.flag(name); };
  D.note = (id) => G.discover(id);
  D.notes = () => { for (const id in G.data.notes) G.discover(id); return Object.keys(G.state.notes); };
  // Unlock every registered tab.
  D.tabs = () => { for (const id in G.ui.tabs) G.ui.unlockTab(id); return G.state.tabsUnlocked.slice(); };
  // teleport(zone, x?, y?): unlock + show the outside tab and enter the zone (world engine).
  D.teleport = (zone, x, y) => {
    if (typeof G.debugEnter === 'function') { G.debugEnter(zone, x, y); return G.state.pos; }
    if (typeof G.enterZone !== 'function') throw new Error('G.enterZone does not exist yet (world engine not loaded)');
    G.enterZone(zone, x, y); return G.state.pos;
  };

  // ---- time ----
  // fast(mult): wall-clock ticks run mult times faster (frames stay real-time). fast(1) resets.
  D.fast = (mult = 10) => { G.timeScale = mult; console.log('[debug] timeScale', mult); return mult; };
  // skip(seconds): instantly simulate that much game time: ticks, rate sources, tick and frame
  // listeners, the current tab's frame(). One autosave at the end.
  D.skip = (seconds) => {
    if (!(seconds >= 0)) throw new Error('skip(seconds) needs a number >= 0, got ' + seconds);
    G._advance(seconds);
    G.ui.updateCounter();
    return G.ff();
  };
  D.step = D.skip;

  // One agent action's worth of time. For world movement keys, the engine may provide
  // G.world.agentStep(key) -> seconds (it moves the player one step and advances its own
  // world/enemies); the economy then catches up by that many seconds without extra frames.
  // Returns {hooked:boolean, seconds}.
  D.act = (key) => {
    const W = G.world;
    if (key && W && typeof W.agentStep === 'function' && (!W.isActive || W.isActive())) {
      const secs = Number(W.agentStep(key)) || 0;
      if (secs > 0) D._ticksOnly(secs);
      return { hooked: true, seconds: secs };
    }
    G._advance(D.BEAT);
    return { hooked: false, seconds: D.BEAT };
  };
  D._ticksOnly = (secs) => G._advance(secs, { frames: false });

  // ---- savestates ----
  // snapshot(name): keep the full state in memory and in localStorage (survives reload).
  D.snapshot = (name = 'quick') => {
    const str = G.serialize(); snaps[name] = str;
    try { localStorage.setItem(SNAP_KEY(name), str); } catch (e) { console.error('[debug] snapshot not persisted', name, e); }
    console.log('[debug] snapshot', name);
    return name;
  };
  D.restore = (name = 'quick') => {
    const str = snaps[name] || localStorage.getItem(SNAP_KEY(name));
    if (!str) throw new Error('no snapshot named "' + name + '"');
    G.loadFrom(str, 'snapshot:' + name);
    G.save();
    return name;
  };
  D.snapshots = () => {
    const names = new Set(Object.keys(snaps));
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(SNAP_KEY(''))) names.add(k.slice(SNAP_KEY('').length)); }
    return [...names];
  };

  D.state = () => JSON.parse(JSON.stringify(G.state));

  // ---- toast capture (toasts fade on the wall clock; agents read them from here) ----
  D.toasts = []; // {seq, msg}
  let seq = 0;
  const origToast = G.ui.toast;
  G.ui.toast = (msg, ms) => { D.toasts.push({ seq: ++seq, msg: String(msg) }); if (D.toasts.length > 50) D.toasts.shift(); return origToast(msg, ms); };
})();
