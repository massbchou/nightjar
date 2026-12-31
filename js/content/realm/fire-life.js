// The fire swamp and the hydra (65): who lives there, and the one fire under it all. Design: docs/wiki/60-realm-spec.md and the page in brackets; how it plugs in: 71-realm-build.md.
//
// VENTS (F.vents), the fen's and the hill's alike. A vent rests, pops four times, a second apart, and then a column stands on it
// for three seconds. Vents are joined in pairs (`to`). Shut one (a lid, the slag or one of the baked is standing on it) and its fire comes up
// at the other instead, twice as wide. Shut both, and the lid that has been on longer is blown off across the country.
//   F.vents.start(z, list, o)   list: { id, x, y, to?, w?, first?, off? }   o: { rest?, onBlow?(v), raw?(v) }
//   F.vents.danger(z)           [{ id, cells }]: where fire stands or is about to (for the bots)
// GLASS. A column warms the glass within w / 2 + HEAT columns: an ordinary one softens it for a moment, a double one takes it out for good.
(function () {
  const RL = G.realm, F = RL.fire, W = G.world, fx = W.fx, AS = W.CELL_ASPECT, V = F.vents = {}, { hash, beat, fade, mix } = fx, A = window.REALM_ANCHORS;
  const T = F.T.VENT = { rest: 4, pops: 4, blow: 3, w: 12, heat: 10, soft: 2.2 };
  const raw = (how) => A.raw('fire', how), far = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS), say = (...a) => console.log('[fire]', ...a);
  const LIDS = ['firelid', 'fireslag'];

  // ---------------------------------------------------------------- vents
  const on = (v, e) => Math.abs(e.x - v.x) <= 2 && Math.abs(e.y - v.y) <= 1;
  const cover = (z, v) => z.entities.find((e) => !e.dead && !e.flying && (LIDS.includes(e.kind) || (e.enemy === 'twbaked' && e.up)) && on(v, e)) || null;
  V.cover = cover;
  V.start = (z, list, o = {}) => {
    const S = z.fireVents = { o, L: list.map((v, i) => Object.assign({}, v, { w0: v.w || T.w, st: 'rest', t: v.first != null ? (o.rest || T.rest) - v.first : (i * 2.7) % (o.rest || T.rest), n: 0, wide: false })), cold: false, step: z.id === 'tw_fire' ? RL.step('fire') : 0 };
    fx.add(z, { life: 1e9, draw: (pen) => S.L.forEach((v) => rings(pen, v)) }); fx.add(z, { life: 1e9, layer: 'air', draw: (pen) => S.L.slice().sort((a, b) => a.y - b.y).forEach((v) => column(pen, v)) }); return S;
  };
  const width = (v) => v.w0 * (v.wide ? 2 : 1), inside = (v, x, y) => Math.hypot(x - v.x, (y - v.y) * AS) <= width(v) / 2;
  // on the hydra's floor whoever stands in the column as it's drawn is in it, and not only at its foot: that ground is marked from the third pop on
  const tallOf = (v) => Math.round((v.wide ? v.tallW || 24 : v.tallN || 16) * 0.6), within = (z, v, x, y) => inside(v, x, y) || (!!z.hydra && y < v.y && v.y - y <= tallOf(v) && Math.abs(x - v.x) <= width(v) / 2 * 0.72);
  const pop = (v, wide) => { v.st = 'pop'; v.t = 0; v.n = 0; v.wide = wide; };
  // the fire under a shut vent goes to the one it's joined to; both shut, and the older lid goes
  // from step 1 on in the fen (S.step): the pops come at the shut one, under its lid, and only the last of them at the other: the warning is as long, and somewhere else
  function divert(z, S, v, by) {
    const t0 = v.st === 'pop' ? v.t : 0; let p = S.L.find((q) => q.id === v.to); v.st = 'rest'; v.t = 0; if (!p) return; if (z.hydra) { for (let i = 0; i < 2 && cover(z, p); i++) p = S.L.find((q) => q.id === p.to); if (cover(z, p)) return; }   // on the hydra's floor three are joined in a ring, and all three can be shut
    const q = cover(z, p); if (q) { const old = (q.putAt || 0) < (by.putAt || 0) ? q : by; if (old.kind === 'firelid') fling(z, old); return; }
    if (p.st === 'blow') { v.t = T.rest - 1; return; } if (S.step >= 1 && !v.gave) { v.st = 'pop'; v.t = Math.min(t0, T.pops - 1); v.away = true; v.wide = false; return; } v.gave = false; if (!(p.st === 'pop' && p.wide)) { pop(p, true); if (S.step >= 1) p.t = T.pops - 1; p.by = by; say('vent', v.id, 'is shut; its fire goes to', p.id); }
  }
  V.step = (z, dt) => {
    for (const e of z.entities) if (e.flying && z.t >= e.flyT) e.flying = false;
    const S = z.fireVents; if (!S || S.cold) return; const R = S.o.rest || T.rest, pl = z.player;
    for (const v of S.L) {
      if (v.off) continue; v.t += dt; const c = cover(z, v);
      if (v.st === 'rest') { if (v.t >= R) { if (c) divert(z, S, v, c); else pop(v, false); } }
      else if (v.st === 'pop' && v.away && c) { const n = Math.min(T.pops, Math.floor(v.t) + 1); if (n !== v.n) { v.n = n; fx.bits(z, v.x, v.y, { n: 8, w: 8, glyphs: '*\'', colors: ['#ffd070', '#ff8a30'], speed: 14, life: 0.4 }); } if (v.t >= T.pops - 1) { v.away = false; v.gave = true; divert(z, S, v, c); v.gave = false; } }
      else if (v.st === 'pop') { v.away = false; if (c && !v.headed) { divert(z, S, v, c); continue; } v.n = Math.min(T.pops, Math.floor(v.t) + 1); if (v.t >= T.pops && v.headed) { v.st = 'rest'; v.t = 0; } else if (v.t >= T.pops) { v.st = 'blow'; v.t = 0; if (far(v, pl) < 70) fx.shake(z, v.wide ? 6 : 3, 0.4); if (v.by && v.by.enemy === 'twbaked') { for (const e of z.entities.slice()) if (e.enemy === 'twbaked' && !e.dead && Math.abs(e.x - v.by.x) < 5 && Math.abs(e.y - v.by.y) < 3) { e.up = true; e.hp = 1; W.damageEnemy(e, 60, { src: 'hazard' }); }; } v.by = null; if (S.step >= 2) { const p = S.L.find((q) => q.id === v.to); if (v.ran) v.ran = false; else if (!v.wide && p && !p.off && (p.st === 'rest' || (p.st === 'pop' && !p.wide && p.t < T.pops - T.blow)) && !cover(z, p)) { pop(p, false); p.t = T.pops - T.blow; p.ran = true; } }   // step 2: joined ones go off in a run, the other as this one dies
        if (S.o.onBlow) S.o.onBlow(v, z); } }
      else {
        if (within(z, v, pl.x, pl.y) && z.t >= (S.burnT || 0) && (S.burnT = z.t + 1.6)) RL.hurt(z, { raw: (S.o.raw ? S.o.raw(v) : raw('heavy')), name: 'a column of fire', hazard: true, knock: 4, from: v });
        for (const e of z.entities) if (e.enemy === 'twbaked' && !e.dead && inside(v, e.x, e.y)) { e.up = true; e.hp = 1, W.damageEnemy(e, 60, { src: 'hazard' }); } else if (e.enemy === 'twbaked' && !e.up && far(v, e) < 26 && far(e, pl) < 48) e.up = true;   // only with you near: they would all have walked and burst before you came
        if (v.wide && z.fireGlass && far(v, pl) < 44) F.warm(z, v, width(v) / 2 + T.heat, true);   // only where you can see it go
        if (v.t >= T.blow) { if (z.fireGlass && !v.wide) F.warm(z, v, width(v) / 2 + T.heat, false); v.st = 'rest'; v.t = 0; v.wide = false; }
      }
    }
  };
  V.danger = (z) => (z.fireVents && !z.fireVents.cold ? z.fireVents.L : []).filter((v) => v.st === 'blow' || (v.st === 'pop' && v.t > 1.5)).map((v) => ({ id: v.id + (v.wide ? ' wide' : ''), cells: RL.disc(v.x, v.y, width(v) + 3).map((c) => [c.x, c.y]).concat(z.hydra ? RL.rect(Math.round(v.x - width(v) * 0.36) - 1, v.y - tallOf(v) - 1, Math.round(width(v) * 0.72) + 3, tallOf(v)).map((c) => [c.x, c.y]) : []) }));
  // the count: a ring of sparks a step wider each time, and the ground inside the last one glowing
  function rings(pen, v) {
    if (v.st !== 'pop') return; const R = width(v) / 2, u = v.t - Math.floor(v.t), n = v.n, t = pen.z.t;
    if (pen.z.hydra && n >= 3 && !v.away) for (let y = v.y - tallOf(v); y < v.y; y++) for (let x = Math.ceil(v.x - R * 0.72); x <= v.x + R * 0.72; x++) if (!inside(v, x, y)) pen.put(x, y, hash(x, y, beat(t, 8)) < 0.2 ? '\'' : '·', fx.heat(0.5), fade(fx.heat(0.16 + 0.1 * (n - 2)), 0.55));
    for (let y = -Math.ceil(R / AS); y <= R / AS; y++) for (let x = -Math.ceil(R); x <= R; x++) {
      const d = Math.hypot(x, y * AS) / R; if (d > 1) continue; const lim = n / T.pops, edge = d > lim - 1.5 / R && d <= lim, q = hash(x + v.x, y + v.y, beat(t, 10));
      if (edge) pen.put(v.x + x, v.y + y, q < 0.6 ? '*' : '•', fx.heat(0.95 - u * 0.45), fade(fx.heat(0.6 - u * 0.3), 0.7)); else if (d < lim) pen.put(v.x + x, v.y + y, q < 0.2 ? '\'' : '·', fx.heat(0.55), fade(fx.heat(0.22 + 0.08 * n - 0.1 * u), 0.55));
      else if (d > 1 - 1.3 / R) pen.put(v.x + x, v.y + y, '·', fx.heat(0.4 + 0.1 * n), null);   // how far it will reach, from the first pop
    }
  }
  // the column: a round foot, and a wall of flame as tall as a house standing on it
  function column(pen, v) {
    if (v.st !== 'blow') return; const R = width(v) / 2, t = pen.z.t, grow = Math.min(1, v.t / 0.16), die = Math.min(1, (T.blow - v.t) / 0.35), tall = Math.max(1, Math.round((v.wide ? v.tallW || 24 : v.tallN || 16) * grow * (0.3 + 0.7 * die)));
    for (let j = Math.floor(R / AS); j >= -tall; j--) {
      const up = Math.max(0, -j) / tall, half = j > 0 ? R * Math.sqrt(Math.max(0, 1 - (j * AS / R) ** 2)) : R * (1 - 0.35 * up * up) * (0.82 + 0.3 * fx.soft(j * 0.35 + t * 11, v.x)), lean = Math.sin(t * 5 + j * 0.25) * 1.2 * up;
      for (let i = -Math.ceil(half); i <= half; i++) {
        const u = Math.abs(i) / (half || 1), n = fx.soft((i + v.x) * 0.45, j * 0.4 + t * 13), h = (1.06 - u * u * 0.55 - up * 0.5) * (0.62 + 0.45 * n) * (0.4 + 0.6 * die); if (h < 0.2) continue;
        pen.put(Math.round(v.x + i + lean), v.y + j, n > 0.72 ? '*' : n > 0.5 ? '^' : n > 0.32 ? '\'' : ' ', fx.heat(Math.min(1, h + 0.2)), fade(fx.heat(h), 0.92));
      }
    }
  }

  // ---------------------------------------------------------------- glass (the fen only). z.fireGlass: { cells: [{x, y, ch, wall}], soft: [{cells, until}] }
  F.glassStart = (z) => {
    const P = F.plan, J = P.from, cells = []; for (let y = 0; y < z.h; y++) for (let x = 0; x < z.w; x++) { const c = z.tileAt(x, y); if (c.name === 'reeds of glass') { const r = Math.hypot(x - J.x, (y - J.y) * AS); let wall = 0; P.walls.forEach((R, i) => { if (r > R - 3) wall = i + 1; }); cells.push({ x, y, ch: c.ch, wall }); } }
    z.fireGlass = { cells, soft: [] }; for (const [x, y, R] of G.zoneData('tw_fire').broken || []) smash(z, { x, y, id: R > 13 }, R);
  };
  // a vent works on the wall ahead of it only, never on the one behind (that would open walls nobody has come to yet)
  const ahead = (at, c) => !at.id || far(c, F.plan.from) > far(at, F.plan.from) - 1;
  function smash(z, at, R) { const g = z.fireGlass, hit = g.cells.filter((c) => far(c, at) <= R && (ahead(at, c) || (R > 13 && far(c, at) <= 13))); if (!hit.length) return 0; const at0 = new Set(g.cells.filter((c) => far(c, at) <= R + 9).map((c) => c.x + ',' + c.y)); for (const c of hit) at0.delete(c.x + ',' + c.y);
    for (let k = 0; k < 3; k++) for (const c of g.cells) { const id = c.x + ',' + c.y; if (!at0.has(id) || far(c, at) > R + 7) continue; let n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && at0.has(c.x + a + ',' + (c.y + b))) n++; if (n < 3) { at0.delete(id); hit.push(c); } }   // no single reeds left standing in the gap
    g.cells = g.cells.filter((c) => !hit.includes(c)); for (const s of g.soft) s.cells = s.cells.filter((c) => !hit.includes(c)); for (const c of hit) z.setTile(c.x, c.y, F.keyOf('shards')); return hit[0].wall; }
  F.warm = (z, v, R, breaks) => {
    if (breaks && v.id) { const c = z.fireGlass.cells.find((q) => far(q, v) <= R && ahead(v, q)); if (c && c.wall > 1 && far(z.player, F.plan.from) < F.plan.walls[c.wall - 2]) return; }   // nor on one that has another whole wall between you and it
    if (breaks) { const wall = smash(z, v, R); if (wall) { const d = G.zoneData('tw_fire'); (d.broken = d.broken || []).push([v.x, v.y, R]); say('wall', wall, 'is broken at', v.x, v.y); fx.shake(z, 7, 0.5); { const o = W._org, seen = !o || (v.x > o[0] - 8 && v.x < o[0] + W.VIEW_W + 8 && v.y > o[1] - 8 && v.y < o[1] + W.VIEW_H + 8); W.log(seen ? 'All the glass shatters at once.' : 'A lot of glass breaks, a long way off.', seen ? 'c-good' : 'muted'); } fx.bits(z, v.x, v.y, { n: 40, r: R, glyphs: '/|\\\'', colors: ['#bfe8d0', '#7fb898', '#f0fff4'] }); G.emit('fireglass', wall); } return; }
    const g = z.fireGlass, hit = g.cells.filter((c) => far(c, v) <= R && ahead(v, c) && !g.soft.some((s) => s.cells.includes(c))); if (!hit.length) return; for (const c of hit) z.setTile(c.x, c.y, F.keyOf('soft')); g.soft.push({ cells: hit, until: z.t + T.soft });
  };
  F.glassStep = (z) => { const g = z.fireGlass, p = z.player; if (g.soft.some((s) => s.cells.some((c) => c.x === p.x && c.y === p.y))) { if (g.safe) G.state.pos = Object.assign({}, g.safe); } else g.safe = { x: p.x, y: p.y };   // saved in the middle of soft glass you'd wake inside a wall, and be sent to the jetty: what is saved is where you stepped in
    for (const s of g.soft.slice()) if (z.t > s.until && !s.cells.some((c) => c.x === p.x && c.y === p.y)) { for (const c of s.cells) z.setTile(c.x, c.y, c.ch); g.soft.splice(g.soft.indexOf(s), 1); } };

  // ---------------------------------------------------------------- the lake: vents under the fire throw up cinder, and it sets into a road for a while
  // A single column's worth reaches the bank; a double one (shut l1, on the shore) reaches the big circle as well. HARD seconds from the blow, the last SOFT of them
  // glowing; whoever is still on it then has to jump for the nearest ground, and it costs. While l1 is shut the road comes again and again, so nobody is stuck out there
  const HARD = 9.5, SOFT = 2, ROADS = { l2: { bank: [267, 50], mid: [314, 52] }, l3: { bank: [346, 68], mid: [343, 58] }, l4: { bank: [379, 47], mid: [348, 50] } };
  const roadCells = (z, v, q, fn) => { const n = Math.ceil(Math.hypot(q[0] - v.x, (q[1] - v.y) * AS)); for (let i = 0; i <= n; i++) { const x = Math.round(v.x + (q[0] - v.x) * i / n), y = Math.round(v.y + (q[1] - v.y) * i / n); for (let b = -1; b <= 1; b++) for (let a = -3; a <= 3; a++) fn(x + a, y + b); } };
  F.roadForGood = (z) => { const v = F.plan.vents.find((q) => q.id === 'l2'); for (const q of [ROADS.l2.bank, ROADS.l2.mid]) roadCells(z, v, q, (x, y) => { if (z.tileAt(x, y).name === 'open fire') z.setTile(x, y, F.keyOf('cinderroad')); }); };
  F.lakeStep = (z) => {
    const S = z.fireVents, R = z.fireRoad = z.fireRoad || new Map(), p = z.player; if (!S) return;
    for (const v of S.L) { const to = ROADS[v.id]; if (!to) continue; if (v.st !== 'blow') { v.threw = false; continue; } if (v.threw) continue; v.threw = true;
      for (const q of v.wide ? [to.bank, to.mid] : [to.bank]) roadCells(z, v, q, (X, Y) => { const id = X + ',' + Y, c = z.tileAt(X, Y); if (R.has(id)) R.get(id).t = z.t + HARD; else if (c && c.name === 'open fire') R.set(id, { x: X, y: Y, was: c.ch, t: z.t + HARD, soft: null }); else return; const r = R.get(id); if (r.soft !== false) { r.soft = false; z.setTile(X, Y, F.keyOf('cinderroad')); } });
      if (far(v, p) < 90) { fx.bits(z, v.x, v.y, { n: 40, w: 10, h: 3, speed: 30, glyphs: '▪▒·', colors: ['#6a5058', '#ff8a30', '#4a363e'] }); W.logOnce('fire:road' + (v.wide ? 2 : 1), v.wide ? 'Twice the fire throws up twice the cinder, which comes down in a road all the way to the big circle, and sets.' : 'The fire throws up a lot of cinder, which comes down between there and the bank, and sets for now.', 'c-acc'); } console.log('[fire] vent', v.id, 'throws a road', v.wide ? 'both ways' : 'to the bank'); }
    let under = null; for (const [id, r] of R) { if (z.t >= r.t) { R.delete(id); z.setTile(r.x, r.y, r.was); if (r.x === p.x && r.y === p.y) under = r; } else if (!r.soft && z.t > r.t - SOFT) { r.soft = true; z.setTile(r.x, r.y, F.keyOf('cindersoft')); } }
    if (R.has(p.x + ',' + p.y)) { const l = z.lakeSafe; if (l) G.state.pos = Object.assign({}, l); } else if (!under && !z.tileSolid(p.x, p.y)) z.lakeSafe = { x: p.x, y: p.y };   // a save made out on it stands you where you last had ground
    if (under) { let best = null; for (let y = p.y - 26; y <= p.y + 26; y++) for (let x = p.x - 48; x <= p.x + 48; x++) { if (!z.inside(x, y) || z.blocked(x, y) || R.has(x + ',' + y) || S.L.some((v) => ROADS[v.id] && far(v, { x, y }) < 13)) continue; const d = Math.hypot(x - p.x, (y - p.y) * AS); if (!best || d < best.d) best = { x, y, d }; } if (best) { const a = { x: p.x, y: p.y }; W.teleport(best.x, best.y); fx.add(z, { life: 0.45, layer: 'air', draw(pen, t, k) { pen.put(Math.round(a.x + (best.x - a.x) * k), Math.round(a.y + (best.y - a.y) * k - 4 * Math.sin(k * Math.PI)), '@', [255, 240, 220], null); } }); W.log('The cinder goes soft under you, and you jump for solid ground.', 'c-bad'); RL.hurt(z, { raw: raw('heavy'), name: 'the fire in the lake', hazard: true }); } }
  };

  // ---------------------------------------------------------------- things you shove: walk into them and they go ahead of you, a cell a step
  const cellsOf = (e, x = e.x, y = e.y) => { const o = []; e.sprite.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ') o.push([x - e.spriteAnchor.x + i, y - e.spriteAnchor.y + j]); })); return o; };
  // (nor on to the cinder road over the lake: it goes soft again, and the lid that makes the road would be out there. And a lid keeps off the edge of the map: it can only be pushed, so nobody could ever get it back from there)
  const clear = (z, e, x, y) => (e.kind !== 'firelid' || (x > 9 && y > 4 && x < z.w - 10 && y < z.h - 5)) && cellsOf(e, x, y).every(([a, b]) => z.inside(a, b) && !(z.fireRoad && z.fireRoad.has(a + ',' + b)) && (!z.tileSolid(a, b) || /vent|cinder/.test(z.tileAt(a, b).name || '')) && !z.entities.some((q) => q !== e && q.solid && !q.dead && W.occupies(q, a, b)));
  // a shove is a bump, and those come 0.4 s apart: so each slides it four columns, or two rows, and it stops dead over a vent
  F.shove = (z, e, way) => {   // way: { dx, dy }, for one that's been knocked and slides by itself
    const p = way || z.player, dx = p.dx || 0, dy = dx ? 0 : p.dy || 0; W._lastBump = null;   // the way you lean; and leaning on goes on shoving (the engine gives one bump a key press)
    let k = 0; const n = dx ? 4 : 2, was = e.seat, vents = z.fireVents ? z.fireVents.L : [];
    if (z.hydra && F.hydra.plug && F.hydra.plug(z, e, dx, dy)) return true;
    for (; k < n && clear(z, e, e.x + dx, e.y + dy); k++) { e.x += dx; e.y += dy; if (vents.some((q) => q.id !== was && on(q, e))) { k++; break; } }
    // the slag is hot through: glass it's leant on gives way, and it goes on in
    if (!k && e.kind === 'fireslag' && z.fireGlass) { const n = z.fireGlass.cells.length, q = { x: e.x + dx * 8, y: e.y + dy * 3 }; if (z.fireGlass.cells.some((c) => far(c, q) < 5)) F.warm(z, q, 13, true); if (z.fireGlass.cells.length < n) k = 1; }
    if (!k) { W.logOnce('fire:stuck' + e.id, 'It won\'t go any further that way.', 'muted'); return false; }
    const v = vents.find((q) => q.id !== was && on(q, e)) || (vents.find((q) => q.id === was && on(q, e))); if (v && e.seat !== v.id) { e.seat = v.id; e.x = v.x; e.y = v.y; e.putAt = z.t; say(e.kind, e.id, 'is on vent', v.id); fx.wave(z, v.x, v.y, { r: 9, t: 0.3, glyphs: '░·', color: '#a89c94' }); } else if (!v) e.seat = null;
    keep(z, e); return true;
  };
  const keep = (z, e) => { if (z.id !== 'tw_fire' || e.kind !== 'firelid') return; const d = G.zoneData('tw_fire'); (d.lids = d.lids || {})[e.id] = [e.x, e.y]; };
  // blown off: over the ground, away from its vent, through any glass on the way
  function fling(z, e) {
    const p = z.player, a = Math.atan2((e.y - p.y) * AS, e.x - p.x), dx = Math.cos(a), dy = Math.sin(a) / AS; say(e.id, 'is blown off its vent'); W.log('The lid flies up in the air with a POP, like a cork.'); let x = e.x, y = e.y, best = [x, y];
    for (let k = 1; k <= 34; k++) { const X = Math.round(e.x + dx * k), Y = Math.round(e.y + dy * k); if (!z.inside(X, Y)) break; if (z.fireGlass && z.fireGlass.cells.some((c) => c.x === X && c.y === Y)) F.warm(z, { x: X, y: Y }, 9, true); if (clear(z, e, X, Y)) best = [X, Y]; }
    const from = [e.x, e.y]; e.x = best[0]; e.y = best[1]; e.seat = null; e.flying = true; keep(z, e); fx.add(z, { life: 0.8, layer: 'air', draw(pen) { const k = Math.min(1, (pen.z.t - this.t0) / 0.8), cx = from[0] + (best[0] - from[0]) * k, cy = from[1] + (best[1] - from[1]) * k - 12 * Math.sin(k * Math.PI); e.sprite.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ') pen.put(Math.round(cx) - e.spriteAnchor.x + i, Math.round(cy) - e.spriteAnchor.y + j, c, [220, 200, 180], [90, 40, 20]); })); } }); e.flyT = z.t + 0.8;
  }
  F.LID = { small: [' ▄█▄ ', '█████', ' ▀█▀ '], big: [' ▄█████▄ ', '███(O)███', ' ▀█████▀ '] };
  G.registerEntityKind('firelid', { defaults: { solid: true, footprint: true, spriteOnly: true, spriteWhole: true, glyph: 'O', color: '#a89c94', spriteBg: '#1a1412', name: 'a lid', desc: 'A round stone lid, as big as the hole beside it. It slides if you lean on it.' }, verb: () => 'shove', onBump: (e, z) => F.shove(z, e) });
  F.lid = (z, id, x, y, big) => { const S = big ? F.LID.big : F.LID.small; return z.spawn({ kind: 'firelid', id, x, y, sprite: S, spriteAnchor: { x: S[0].length >> 1, y: 1 }, name: big ? 'a millstone' : 'a lid' }); };
  // the slag: a crust with legs. It sits on a warm hole and shuts it. Shoved, it goes where it's shoved; off a vent it walks home after a while
  const SLAG = ['  .-^-.^-^-.  ', ' /▓█▓▓██▓█▓▓\\ ', '(█▓▓█▓▓█▓ o o)', ' \\/\\/ \\/ \\/\\/ '];
  G.registerEntityKind('fireslag', { defaults: { solid: true, footprint: true, spriteOnly: true, spriteWhole: true, glyph: '%', color: '#4e3c38', spriteBg: '#1a0f0c', name: 'the slag', desc: 'A crust with legs, the size of a table, and so hot that the air wobbles over it. It has made itself comfortable on a warm hole.' }, verb: () => 'shove', onBump: (e, z) => { F.shove(z, e); e.idle = 0; },
    onTick: (e, dt, z) => { if (e.seat) return; e.idle = (e.idle || 0) + dt; if (e.idle < 14) return; e.step = (e.step || 0) + dt; if (e.step < 0.16) return; e.step = 0; const h = e.home, dx = Math.sign(h.x - e.x), dy = Math.sign(h.y - e.y); if (dx && clear(z, e, e.x + dx, e.y)) e.x += dx; else if (dy && clear(z, e, e.x, e.y + dy)) e.y += dy; if (e.x === h.x && e.y === h.y) { e.seat = h.id; e.putAt = z.t; } } });
  F.slag = (z, v) => z.spawn({ kind: 'fireslag', id: 'tw_fireslag', x: v.x, y: v.y, sprite: SLAG, spriteAnchor: { x: 7, y: 1 }, home: v, seat: v.id, putAt: 0 });

  // drawn over its silhouette: a dark crust, red in the cracks, that breathes; two small eyes at whichever end faces you
  F.slagLook = (z) => fx.add(z, { life: 1e9, layer: 'air', draw(pen) {
    const t = pen.z.t; for (const e of pen.z.entities) { if (e.kind !== 'fireslag') continue; const left = pen.z.player.x < e.x, x0 = e.x - 7, y0 = e.y - 1, w = SLAG[0].length;
      SLAG.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c === ' ') return; const X = x0 + (left ? w - 1 - i : i), m = { '/': '\\', '\\': '/', '(': ')', ')': '(' }, ch = left ? m[c] || c : c; if (c === 'o') return pen.put(X, y0 + j, 'o', [255, 214, 120], [30, 18, 16]);
        const crack = /[▓█]/.test(c) && fx.soft(i * 0.8 + 3, j * 1.7 + 5) > 0.62; if (crack) return pen.put(X, y0 + j, '~', fx.heat(0.75 + 0.15 * Math.sin(t * 2 + i)), fade(fx.heat(0.5 + 0.12 * Math.sin(t * 2 + i)), 0.8)); pen.put(X, y0 + j, c === '█' ? ' ' : ch, /[▓█]/.test(c) ? [92, 74, 70] : [196, 160, 146], j === 3 ? [20, 12, 10] : [54, 42, 42]); })); } } });

  // ---------------------------------------------------------------- the baked: they sit in rows until a column goes up beside them
  G.registerEnemy({ id: 'twbaked', name: 'a baked villager', glyph: 'o', color: '#c0704a', dayOk: true, unique: false, hp: A.hp('fire', 'light'), atk: raw('chip'), def: 0, speed: 2.6, sight: 40, footprint: true, sprite: [' o ', '/█\\'], spriteAnchor: { x: 1, y: 1 }, spriteBg: '#1c0f0b', drops: {}, desc: 'A villager sitting on the ground, baked as hard as a pot, with a hand held out on either side.',
    onDamage: (e, n) => { e.up = true; return n; }, ai: (e, z, dt) => { if (!e.up) return; if (!e.lit) { e.lit = true; e.color = '#ff9a4a'; W.logOnce('fire:baked', 'One of the baked villagers gets up, cracked all over and lit from inside.'); } const v = z.fireVents && z.fireVents.L.find((q) => on(q, e)); if (v) { e.putAt = e.putAt || z.t; return; }   // it has what it wanted: it stops there, and shuts it, until it bursts
      const warm = z.fireVents && z.fireVents.L.find((q) => q.st === 'rest' && far(q, e) < 11 && !cover(z, q) && !z.entities.some((o) => o !== e && o.enemy === 'twbaked' && o.goal === q.id && !o.dead));   // cold all the way through: led past a hole that's resting, one of them turns aside to it
      e.goal = warm ? warm.id : null; if (warm) { e.stepT = (e.stepT || 0) + dt; if (e.stepT < 0.12) return; e.stepT = 0; const dx = Math.sign(warm.x - e.x), dy = Math.sign(warm.y - e.y); if (dx && clear(z, e, e.x + dx, e.y)) e.x += dx; if (dy && Math.random() < 0.55 && clear(z, e, e.x, e.y + dy)) e.y += dy; return; }
      if (W.ai.melee(e, z)) return; W.ai.chase(e, z, dt); } });
})();
