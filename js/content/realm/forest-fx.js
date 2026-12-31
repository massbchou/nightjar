// The dark forest's pictures of events (62 part 1): the candle's round, eyes, bolts, and being blind. The rest are beside what makes them.
// The ground the candle lights is painted warmer than the light alone would make it, right to the rim, so that from outside it
// reads as one lit piece of forest with an edge, and whatever crosses it can be drawn as a black shape (forest-life.js shade()).
(function () {
  const W = G.world, RL = G.realm, COLOR = [1, 0.6, 0.26];
  // how strongly the ground is painted. In the round with it you want the trunks and the leaves, so hardly at all; from
  // outside you want one lit place with an edge. rim: the edge, next to the middle
  const INSIDE = { bg: 0.07, rim: 0.3 }, OUTSIDE = { bg: 0.27, rim: 0.42 }, LIFT = 0.2;   // LIFT: how much of it goes on the things themselves
  // called every frame by the zone's candle (forest.js); worked out again only when the candle has moved, its round has grown
  // or you have crossed its edge
  G.darkwood.candleGround = (c, z) => {
    const w = Math.round(c.w), out = !c.held && !RL.candle.lit(z, z.player.x, z.player.y), key = c.x + ',' + c.y + ',' + w + out; if (z.glow && z.glow.key === key) return;
    const G1 = out ? OUTSIDE : INSIDE, R = RL.radiusOf(w), i = [], v = [], map = new Map(), rx = Math.ceil(w / 2), ry = Math.ceil(w / 2 / W.CELL_ASPECT);
    for (let y = Math.max(0, c.y - ry); y <= Math.min(z.h - 1, c.y + ry); y++) for (let x = Math.max(0, c.x - rx); x <= Math.min(z.w - 1, c.x + rx); x++) {
      const d = W.screenDist(x - c.x, y - c.y); if (d > R || !RL.candle.lit(z, x, y)) continue; const n = y * z.w + x, k = d / R; map.set(n, i.length); i.push(n); v.push(LIFT * (G1.rim + (1 - G1.rim) * (1 - k) * (1 - k * 0.4)));
    }
    z.glow = { key, i, map, color: COLOR, bg: G1.bg / LIFT, at: (k) => v[k] };
  };

  // eyes in the dark, the druids' green bolts, and what it is to be blind. One picture over everything, for as long as you're here
  const fx = W.fx, EYES = { twkobold: [[0, -1, 'ö', [255, 216, 74]]], twkoboldpale: [[0, -1, 'ö', [255, 154, 154]]], twmistwolf: [[2, 0, '°', [232, 244, 255]], [4, 0, '°', [232, 244, 255]]], twdruid: [[0, -3, ':', [140, 255, 106]]], twkingspider: [[-2, 0, 'o', [255, 90, 58]], [0, 0, 'O', [255, 90, 58]], [2, 0, 'o', [255, 90, 58]]] };
  G.darkwood.pictures = (z) => fx.add(z, { life: 1e9, layer: 'air', still: () => !G.darkwood.st(z).bolts.length && !z.entities.some((e) => e.kind === 'enemy' && e.gather > 0), draw(pen) {
    const S = G.darkwood.st(z), p = z.player;
    for (const e of z.entities) {
      if (e.kind !== 'enemy' || e.dead || !EYES[e.enemy] || (e.enemy === 'twdruid' && e.mode !== 'up') || (e._uid * 7 + Math.floor(z.t * 5)) % 23 === 0) continue;   // they blink
      const m = e.left && e.enemy === 'twmistwolf' ? -1 : 1; for (const [a, b, g, c] of EYES[e.enemy]) { const x = e.x + a * m, y = e.y + b; if (z.inside(x, y) && z.lightAt(x, y) < W.SEE_MIN) pen.put(x, y, g, c); }
      if (e.gather > 0) { const k = 1 - e.gather / 0.8; for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) pen.glow(e.x - 2 + i, e.y - 3 + j, [110, 255, 80], 0.55 * k / (1 + Math.abs(i) + Math.abs(j))); for (let i = 0; i < 6; i++) { const a = i + z.t * 6, r = (1 - k) * 6 + 0.6; pen.put(e.x - 2 + Math.cos(a) * r, e.y - 3 + Math.sin(a) * r / 2, '·', [150, 255, 110]); } }
    }
    for (const b of S.bolts) { const n = fx.beat(z.t, 10); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) pen.glow(b.x + i, b.y + j, [110, 255, 80], 0.5 / (1 + Math.abs(i) + Math.abs(j))); pen.put(b.x, b.y, '%', [190, 255, 140]); pen.put(b.x + (n % 2 ? 1 : -1), b.y, n % 2 ? '\'' : ',', [122, 200, 74]); const l = Math.hypot(b.to.x - b.x, b.to.y - b.y) || 1; for (let i = 1; i < 5; i++) pen.put(b.x - (b.to.x - b.x) / l * i * 1.4, b.y - (b.to.y - b.y) / l * i * 1.4, '·', fx.fade([122, 200, 74], 1 - i * 0.2)); }
    if (S.blind > 0) for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + z.t * 0.7, r = 5 + 3 * fx.hash(i, 1, Math.floor(z.t * 3)); pen.put(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r / W.CELL_ASPECT, '~', fx.fade([170, 176, 190], Math.min(1, S.blind) * 0.6)); }
  } });
})();
