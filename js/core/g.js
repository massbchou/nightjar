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
  // Every registry goes through G.put. An id belongs to one definition: a second one still replaces the first, but it is
  // noted in G.twice while the page's scripts load, main.js prints the list in a development copy, and `node
  // tools/realm/run.js rig` fails on it. (Two files gave a creature and an item the names of older ones, and nobody saw it.)
  // What a test or a running game registers later isn't counted. On purpose? Change the first definition instead:
  // Object.assign(G.data.items.x, {...}).
  G.twice = [];
  const from = {};   // 'item twplate' -> the file that registered it first
  G.put = (kind, map, id, def) => {
    const s = document.currentScript;
    if (s) {
      const k = kind + ' ' + id, f = (s.src || 'the page').split('/').pop();
      if (Object.prototype.hasOwnProperty.call(map, id)) G.twice.push(k + ' (' + (from[k] || '?') + ', then ' + f + ')'); else from[k] = f;
    }
    map[id] = def; return def;
  };
  G.registerItem = (def) => G.put('item', G.data.items, def.id, def);
  G.registerEnemy = (def) => G.put('enemy', G.data.enemies, def.id, def);
  G.registerZone = (def) => G.put('zone', G.data.zones, def.id, def);
  G.registerShop = (def) => G.put('shop', G.data.shops, def.id, def);
  // Field-notes entries (in-game wiki). Unlocked by G.discover(id).
  G.registerNote = (def) => G.put('note', G.data.notes, def.id, def);
  G.registerRecipe = (def) => G.put('recipe', G.data.recipes, def.id, def);
  G.registerSpell = (def) => G.put('spell', G.data.spells, def.id, def);

  // ---- events -----------------------------------------------------------
  // Events in use: docs/wiki/10-tech-contract.md and 11-world-engine.md, "Events".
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
  // What you have, beside a price you're short of: rounded down (G.fmt rounds a million to the nearest hundredth), and if it would still read the same as the price,
  // a hundredth less. "30.00 million (you have 30.00 million)" in red tells you nothing. `need` is the price
  G.fmtHave = (n, need) => { n = Math.floor(n); if (n < 1e6) return G.fmt(n); let u = 1e6; while (n >= u * 1000 && u < 1e12) u *= 1000; const step = u / 100, down = Math.floor(n / step) * step; return G.fmt(n < need && G.fmt(down) === G.fmt(need) ? down - step : down); };
  G.rand = (a, b) => a + Math.random() * (b - a);
  G.irand = (a, b) => Math.floor(G.rand(a, b + 1));
  G.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  G.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  G.esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  // 7 -> 'seven', 40 -> 'forty', 24 -> 'twenty-four': for a setting that stands in a sentence, so that the sentence is never typed out beside the number. Past 99, figures
  const ONES = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  G.numWord = (n) => (n !== Math.floor(n) || n < 0 || n > 99 ? String(n) : n < 20 ? ONES[n] : TENS[Math.floor(n / 10) - 2] + (n % 10 ? '-' + ONES[n % 10] : ''));
  // plural helper: G.pl(3,'firefly','fireflies')
  G.pl = (n, one, many) => (Math.floor(n) === 1 ? one : many);

  return G;
})();
