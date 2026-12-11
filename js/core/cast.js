// Cast registry for the end credits. Zones register their named characters and call G.meet(id)
// the first time the player talks to or sees them. Credits list only those the player met.
// G.registerCast({id, name, role, line, order?}); G.meet(id)
(function () {
  G.data.cast = {};
  G.registerCast = (def) => { G.data.cast[def.id] = def; return def; };
  G.meet = (id) => {
    if (!G.data.cast[id]) throw new Error('Unknown cast id ' + id);
    const m = G.state.flags.met || (G.state.flags.met = {});
    if (!m[id]) { m[id] = Date.now(); console.log('[cast] met', id); }
  };
  G.metCast = () => {
    const m = G.state.flags.met || {};
    return Object.values(G.data.cast).filter(c => m[c.id]).sort((a, b) => (m[a.id] - m[b.id]));
  };
})();
