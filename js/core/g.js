// G: the single global namespace. Everything registers here.
// Content (items, zones, scenes, shops, enemies) is DATA registered via G.register*(),
// so new content can be added as new files without editing the core.
window.G = (function () {
  const G = {
    VERSION: '0.1.0',
    data: { items: {}, enemies: {}, zones: {}, shops: {}, notes: {}, recipes: {}, spells: {} },
    _listeners: {},
  };

  // ---- registries -------------------------------------------------------
  G.registerItem = (def) => { G.data.items[def.id] = def; return def; };
  G.registerEnemy = (def) => { G.data.enemies[def.id] = def; return def; };
  G.registerZone = (def) => { G.data.zones[def.id] = def; return def; };
  G.registerShop = (def) => { G.data.shops[def.id] = def; return def; };
  // Field-notes entries (in-game wiki). Unlocked by G.discover(id).
  G.registerNote = (def) => { G.data.notes[def.id] = def; return def; };
  G.registerRecipe = (def) => { G.data.recipes[def.id] = def; return def; };
  G.registerSpell = (def) => { G.data.spells[def.id] = def; return def; };

  // ---- events -----------------------------------------------------------
  // Events in use: 'tick' (1/s), 'frame' (dt seconds), 'flag' (name, value),
  // 'item' (id, qty), 'tab' (id), 'load', 'fireflies' (delta)
  G.on = (ev, fn) => { (G._listeners[ev] = G._listeners[ev] || []).push(fn); };
  G.off = (ev, fn) => { const l = G._listeners[ev]; if (l) G._listeners[ev] = l.filter(f => f !== fn); };
  G.emit = (ev, ...args) => {
    const l = G._listeners[ev]; if (!l) return;
    for (const fn of l.slice()) {
      try { fn(...args); } catch (e) { console.error('[G] listener for "' + ev + '" threw:', e); }
    }
  };

  // ---- helpers ----------------------------------------------------------
  G.fmt = (n) => {
    n = Math.floor(n);
    if (n < 1e6) return n.toLocaleString('en-US');
    const u = ['', 'k', 'million', 'billion', 'trillion'];
    let i = 0; while (n >= 1000 && i < u.length - 1) { n /= 1000; i++; }
    return n.toFixed(2) + ' ' + u[i];
  };
  G.rand = (a, b) => a + Math.random() * (b - a);
  G.irand = (a, b) => Math.floor(G.rand(a, b + 1));
  G.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  G.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  G.esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // plural helper: G.pl(3,'firefly','fireflies')
  G.pl = (n, one, many) => (Math.floor(n) === 1 ? one : many);

  return G;
})();
