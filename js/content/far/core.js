// THE RANDOM AREAS as zones: one a theme, `tw_far_<key>`, whose map is made when it's asked for (docs/wiki/74-far-ground.md).
// Which one is meant: the trip under way (trip.js), or for tests and pictures the one FAR.show(key, seed, job) names.
(function () {
  const FAR = G.farground, LIGHT = G.twilight.LIGHT, made = {}; let shown = null;
  FAR.show = (key, seed, job, rares) => { shown = { key, seed, job, rares }; };
  const area = FAR.area = (key) => { const t = FAR.trip(), q = [t, shown].find((o) => o && o.key === key) || { seed: 1, job: 'boss' }, k = [key, q.seed, q.job, q.rares || ''].join(); if (!made[key] || made[key].k !== k) made[key] = { k, A: FAR.generate(key, q.seed, q.job, q.rares) }; return made[key].A; };
  for (const T of Object.values(FAR.themes)) {
    const def = Object.assign({ id: 'tw_far_' + T.key, farKey: T.key, name: T.name, scale: 3, thick: [7, 4], fronts: T.straight ? 3 : 0, keepsJar: true, respawn: T.yard || { zone: 'tw_back', x: G.data.zones.tw_back.entries.gate.x, y: G.data.zones.tw_back.entries.gate.y }, stock: () => FAR.stock(), job: () => FAR.jobBox(), beetleOut: (b, z, dt) => FAR.beetleOut(b, z, dt), onEnter: (z) => FAR.enter(z), onFrame: (z, dt) => FAR.frame(z, dt) }, LIGHT);
    for (const f of ['map', 'legend', 'entities', 'spawn']) Object.defineProperty(def, f, { get: () => area(T.key)[f], enumerable: true }); def.camera = FAR.camera; G.registerZone(def);
  }
})();
