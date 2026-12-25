// Boot. Loaded last. Scripts register content before this runs.
(function () {
  function boot() {
    if (G.twice.length && G.BUILD === 'development copy') console.error('[boot] registered twice, the second replaced the first (js/core/g.js, G.put): ' + G.twice.join('; '));
    let loaded = false;
    try { loaded = G.loadAuto(); }
    catch (e) {
      console.error('[boot] autosave could not be loaded; starting fresh. Raw save kept at nightjar.save.broken', e);
      localStorage.setItem('nightjar.save.broken', localStorage.getItem('nightjar.save.auto') || '');
      G.state = G.defaultState();
    }
    G.ui.build();
    if (loaded) G.applyOffline();
    G.emit('boot', loaded);
    G.startLoop();
  }
  // Loading a save (slot/import/wipe) rebuilds the UI from the new state.
  G.on('load', () => { if (G.ui.$('#app') && G._booted) { G.emit('reset'); G.ui.build(); } });
  window.addEventListener('DOMContentLoaded', () => { boot(); G._booted = true; });
})();
