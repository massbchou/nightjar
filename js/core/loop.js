// Tick (1/s) and frame (rAF) loops, autosave, offline progress.
(function () {
  const AUTOSAVE_EVERY = 10; // seconds
  let acc = 0, sinceSave = 0, last = performance.now(), calm = 0;
  G.paused = false; // set true during cutscenes that must freeze economy

  function tick() {
    const s = G.state;
    if (!G.paused) {
      const r = G.totalRate();
      if (r) G.gain(r);
      s.playTime += 1;
      // passive hp regen when not in a fight (world engine sets G.inCombat); regen is the out-of-fight stat
      // After a few calm seconds you catch your breath: regen x4, so healing up is never a long idle wait.
      calm = G.inCombat ? 0 : calm + 1;
      if (!G.inCombat) G.heal(G.stats().regen * (calm > 6 ? 4 : 1));
      // poultice (Mags' herb gloves, docs/wiki/33-items-v2.md): healing inside a fight, whether or not you hit
      else if (G.hasAbility('poultice') && s.hp > 0) G.heal(G.POULTICE);
    }
    s.lastTick = Date.now();
    G.emit('tick');
    G.ui.updateCounter();
    if (++sinceSave >= AUTOSAVE_EVERY && !G._holdAutosave) { sinceSave = 0; G.save(); }
  }

  // One simulation step of dt game-seconds: whole ticks as they come due, then one frame.
  // tickScale (G.timeScale, debug only) speeds up the economy without speeding up frames.
  function simulate(dt, tickScale = 1, frames = true) {
    acc += dt * tickScale;
    while (acc >= 1 - 1e-6) { acc = Math.max(0, acc - 1); tick(); } // epsilon: 10 x 0.1 must make one tick
    if (!frames) return;
    G.emit('frame', dt);
    const t = G.ui.current();
    if (t && t.frame) { try { t.frame(dt); } catch (e) { console.error('[frame] tab', t.id, e); } }
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    // Agent mode (G.debug.agentMode, playtest only): wall-clock time does not move the game;
    // only explicit G._advance() calls from the harness do.
    if (!(G.debug && G.debug.agentMode)) simulate(dt, G.timeScale || 1);
    requestAnimationFrame(frame);
  }

  // Advance the game by `seconds` of game time instantly, in 0.1 s frames (same as real play).
  // Used by G.debug.skip / the playtest harness. Autosave is held until the end.
  // opts.frames === false: only ticks (economy) advance, e.g. after a world step that ran its own time.
  G._advance = (seconds, opts = {}) => {
    const frames = opts.frames !== false;
    const wasHolding = G._holdAutosave; G._holdAutosave = true;
    try {
      let left = seconds;
      while (left > 1e-9) { const dt = Math.min(0.1, left); simulate(dt, 1, frames); left -= dt; }
    } finally { G._holdAutosave = wasHolding; }
    if (!wasHolding) G.save();
  };

  // Offline progress: fireflies keep drifting into the jar while the page is closed.
  // Capped at 12 hours; rate is evaluated at load time.
  G.applyOffline = () => {
    const s = G.state;
    const away = Math.floor((Date.now() - (s.lastTick || Date.now())) / 1000);
    if (away < 30) return;
    const capped = Math.min(away, 12 * 3600);
    const got = Math.floor(capped * G.totalRate());
    if (got > 0) {
      G.gain(got);
      console.log('[offline] away', away, 's, granted', got);
      setTimeout(() => G.ui.toast('while you were away, ' + G.fmt(got) + ' ' + G.pl(got, 'firefly', 'fireflies') + ' found the jar.', 6000), 400);
    }
    // systems that keep running while you're away (the lantern works, js/content/works.js) step through the same capped time
    G.emit('offline', capped);
    s.lastTick = Date.now();
  };

  // Background tab: browsers stop requestAnimationFrame for hidden tabs, so nothing advanced while
  // the game sat in another tab. On return, catch up: the first CATCHUP_TICKS seconds are simulated
  // as real ticks (so buffs, growing plots and every tick-driven system move too), the rest is
  // granted like offline progress. The world map itself does not run while you were away.
  const CATCHUP_TICKS = 900;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !G._booted || (G.debug && G.debug.agentMode)) return;
    const away = Math.floor((Date.now() - (G.state.lastTick || Date.now())) / 1000);
    last = performance.now();
    if (away < 2) return;
    const ticks = Math.min(away, CATCHUP_TICKS);
    console.log('[loop] tab visible again after', away, 's; simulating', ticks, 'ticks');
    G._advance(ticks, { frames: false });
    if (away > ticks) { G.state.lastTick = Date.now() - (away - ticks) * 1000; G.applyOffline(); }
    else G.state.lastTick = Date.now();
  });

  G.startLoop = () => { last = performance.now(); requestAnimationFrame(frame); };
  window.addEventListener('beforeunload', () => { if (!G._wiping) G.save(); });
})();
