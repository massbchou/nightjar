// The C key, and the candles you carry out into the world (docs/wiki/55-works-revamp.md "C"). In the hall C picks up, puts
// down and swaps machines; under the works it handles your lamps (dark.js); anywhere else it sets a works candle down.
// A shadow near a lit candle can be hurt. Candles are G.state.hall.bag, taken from the hall's shelf. Logs: '[bag]'.
(function () {
  const W = G.world, B = window.HALL_TUNING.BAG, BAG = G.bag = { TAPER: 1.2, LONG: 2 }, hs = () => G.hall.state();
  G.registerEntityKind('wcandle', { layer: 1, verb: () => null, defaults: { glyph: 'i', color: '#ffe9b0', solid: false, name: 'a works candle', desc: 'One of your candles, burning on the ground.' },
    init(e) { e.light = { radius: 4, color: '#ffd59a', intensity: 1.7, flicker: 0.1 }; },   // plain: the engine scales it when it's put down
    onTick(e, dt, z) { e.life -= dt; if (e.life < 5 && !e.low) { e.low = true; e.light = W.light({ radius: 3, color: '#ffb06a', intensity: 1.4, flicker: 0.3 }); } if (e.life <= 0) z.remove(e); } });
  // the foreman's long taper (off hand, from the settling tank): candles you set down burn BAG.LONG times as long, and what
  // stands in their light takes BAG.TAPER times the damage (engine W.damageEnemy). The works' own lamps count too
  BAG.max = () => (G.hasAbility('candletin') ? G.market.TIN : B.max);
  BAG.near = (e, z) => z.entities.some((c) => (c.kind === 'wcandle' || c.worksLit) && Math.hypot(c.x - e.x, c.y - e.y) <= W.S(4) && W.lineClear(z, c.x, c.y, e.x, e.y));
  W.BLOW_MULS.push((e, opts, z) => (G.hasAbility('taper') && BAG.near(e, z) ? BAG.TAPER : 1));
  // the hedge maze, the knot garden, the roost and the naga's court have their own rules about light
  BAG.REFUSE = new Set(['tw_maze', 'tw_knot', 'tw_roost', 'tw_roostway', 'tw_court']);
  BAG.place = (z) => {
    const h = hs(), p = z.player;
    if (BAG.REFUSE.has(z.id)) { if (h.bag > 0) W.logOnce('bag:refuse', 'The candle goes out as soon as you let go of it. It isn\'t going to stay lit in here.', 'muted'); return 0; }
    if (!(h.bag > 0)) { W.logOnce('bag:none', 'You have no works candles with you. There are some on the shelf at the works.', 'muted'); return 0; }
    const out = z.entities.filter((e) => e.kind === 'wcandle'); if (out.length >= B.out) z.remove(out.sort((a, b) => a.life - b.life)[0]);
    h.bag--; z.spawn({ kind: 'wcandle', id: 'wcandle' + z.t.toFixed(2), x: p.x, y: p.y, life: B.burn * (G.hasAbility('taper') ? BAG.LONG : 1) }); G.addCount('candlesSet');
    W.log('You set a candle down. (' + h.bag + ' left)', 'muted'); console.log('[bag] candle set down in', z.id, 'left', h.bag);
    return 0.25;
  };
  BAG.shelf = () => {
    const h = hs(), room = () => Math.max(0, Math.min(BAG.max() - (h.bag || 0), Math.floor(h.light))), n = room();
    G.ui.say('the candle shelf', 'There are ' + G.fmt(h.light) + ' candles here. ' + (h.keep === null ? 'Ida isn\'t selling any.' : 'Ida leaves at least ' + G.fmt(HALL_CORE.keepOf(h)) + ' and sells the rest.') + '\n\nYou can carry ' + BAG.max() + ' to use outside, and you have ' + (h.bag || 0) + '. Press C to set one down: it burns for ' + B.burn + ' seconds, and a shadow near it can be hurt like anything else.',
      (n > 0 ? [{ label: 'take ' + n, fn: () => { const k = room(); h.light -= k; h.bag = (h.bag || 0) + k; h.took = true; console.log('[bag] took', k); } }] : []).concat([{ label: 'leave them', fn() {} }]));
  };
  function key() {
    const z = W.zone; if (!z || !W.isActive() || !G.state.hall) return 0;
    if (G.realm && G.realm.takesC(z)) return 0;   // the undying candle has this key there (js/content/realm/core.js)
    if (z.id !== G.hall.ZID && G.quiet && G.quiet.corks()) { G.quiet.stop('corked'); return 0.2; }   // the night's out of its jar, and this key puts it back
    if (G.dark.ZONES.includes(z.id)) return G.dark.key(z);
    if (z.id === G.hall.ZID) { const i = G.hall.facing(z), h = hs(); if (!i) return 0; if (h.held) G.hall.place(i, z); else if (h.tiles[i]) G.hall.lift(i, z); return 0.2; }
    return BAG.place(z);
  }
  BAG.key = key;
  window.addEventListener('keydown', (e) => { if (e.key.toLowerCase() !== 'c' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || (G.debug && G.debug.agentMode)) return; if (/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) return; if (W.isActive()) { e.preventDefault(); key(); } }, true);
  // the playtest harness steps the world key by key: give C its turn there too
  const step = W.agentStep; W.agentStep = (a) => (typeof a === 'string' && a.toLowerCase() === 'c' && !(G.realm && G.realm.takesC(W.zone)) ? (W.frozen || G.ui.dialogOpen() ? 0 : step(Math.max(0.1, key()))) : step(a));
  // the C key in the side panel, wherever it does something
  W.SIDE_KEYS.push((z) => { const h = G.state.hall; if (!h || G.dark.ZONES.includes(z.id) || (G.realm && G.realm.takesC(z))) return null; if (z.id !== G.hall.ZID && G.quiet && G.quiet.corks()) return ['c', 'let the light back in']; return z.id === G.hall.ZID ? ['c', h.held ? 'put down' : 'pick up a machine'] : h.bag && !BAG.REFUSE.has(z.id) ? ['c', 'set down a candle (' + h.bag + ')'] : null; });
})();
