// Section 5's half in the hall (docs/wiki/72-works-twilight.md): the round board, and the evening round going out. The rule (which squares the
// beetles walk, which kinds of machine they call on, what it's worth) is H.round in works-hall-core.js; everything here is seeing it.
// State: h.five (the board has turned up), h.walk (it's hung, and the rule is on), h.roundFrom (playTime the
// last round set off), h.roundSat (the same, for a round that found the ring shut: its lamps sit there until it opens), h.flags.sawOut, h.flags.sawOff.
// G.round: go() sends a round off now, t() seconds since it set off or null, way(h) the line they walk in the hall. Logs: '[round]'.
(function () {
  const W = G.world, T = window.HALL_TUNING, H = window.HALL_CORE, S = G.sky, fx = W.fx, ZID = G.hall.ZID, hs = () => (G.state && G.state.hall) || null;
  const R = G.round = { get LAMPS() { const f = (hs() || {}).far; return f && f.eve === 'out' ? 12 : 6; } /* twice as many on the first evening */, GAP: 10, SPEED: 8 }, GOLD = [255, 210, 122], WARM = [255, 190, 110], BLUE = [138, 176, 255], PINK = [232, 144, 200];
  const NAME = { bed: 'beds', hive: 'hives', bench: 'chandler\'s benches', pot: 'glass pots', glazier: 'glaziers', forge: 'forges', fitter: 'fitters', cup: 'night cupboards', sil: 'silverers' };

  // it turns up once everything Old Wen asked for has been paid (docs/wiki/59-works-night.md)
  G.on('tick', () => { const h = hs(); if (!h || h.five || !h.four || (h.darkSky || 0) < 3) return; h.five = true; console.log('[round] section 5 is open'); W.log('Pell has taken the old coats down from beside the works door, and there was a board behind them.', 'c-acc'); const z = W.zone; if (!z || z.id !== ZID) return; const c = z.find('hall_coats'); if (c) z.remove(c); if (!z.find('hall_board')) z.spawn(Object.assign({}, BOARD)); });

  // ---------------------------------------------------------------- when: at six every evening, and once the moment the board is hung
  let tickAt = 0, tickZ = null, shown = -1, hour = 0;
  R.go = () => { const h = hs(); h.roundFrom = G.state.playTime; if (!S.portalOpen()) h.roundSat = h.roundFrom; tickAt = W.zone ? W.zone.t : 0; tickZ = W.zone; shown = -1; console.log('[round] off; calls on', H.round(h).n); };
  G.on('tick', () => {
    const h = hs(); tickAt = W.zone ? W.zone.t : 0; tickZ = W.zone; if (!h || !h.walk) return;
    const now = S.hour(); if (now < hour || !S.portalOpen()) h.roundOut = false; hour = now;   // the clock at home can be wound back to six
    if (h.roundSat != null && S.portalOpen() && now > 18.5) delete h.roundSat;   // they've gone in
    if (!S.portalOpen() || now >= 19.5 || h.roundOut) return; h.roundOut = true; if (R.t() === null || R.t() > 75) R.go(); G.emit('roundOut', h);   // 75: the ones still on the road are this evening's
  });
  // the game's clock goes in whole seconds: between two of them, the zone's
  R.t = () => { const h = hs(), z = W.zone; if (!h || h.roundFrom == null || !z) return null; const t = G.state.playTime - h.roundFrom + (z === tickZ ? Math.max(0, Math.min(1, z.t - tickAt)) : 0); return t >= 0 && t < 240 ? t : null; };

  // ---------------------------------------------------------------- where: a line of points, and how far along it something is
  const cost = (a, b) => Math.hypot(b[0] - a[0], (b[1] - a[1]) * 1.8);
  const line = (P) => { const at = [0]; for (let k = 1; k < P.length; k++) at.push(at[k - 1] + cost(P[k - 1], P[k])); return { P, at, len: at[at.length - 1] }; };
  const on = (L, d) => { let k = 1; while (k < L.P.length - 1 && L.at[k] < d) k++; const a = L.P[k - 1], b = L.P[k] || a, s = L.at[k] - L.at[k - 1] || 1, f = Math.max(0, Math.min(1, (d - L.at[k - 1]) / s)); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  const GX = (c) => 5 + 8 * c, GY = (r) => (r < 3 ? 3 + 4 * r : 17 + 4 * (r - 3)), GATE = { 5: 47, 6: 57 }, AISLE = 15;   // the book and the candle shelf stand in front of two of the columns
  // from the candle shelf, in and out of every opening that has somebody to call on, and out of the front door
  R.way = (h, round) => {
    const r = round || H.round(h), need = new Set(), kids = {}, P = [[52, AISLE]], calls = [];
    const all = Object.keys(r.calls).map((k) => ({ k, i: r.calls[k].from })).concat(Object.keys(r.again).map((k) => ({ k, i: r.again[k].from, again: true })));
    for (const c of all) for (let i = c.i; i && !need.has(i); i = r.on.get(i)) need.add(i);
    for (const i of need) (kids[r.on.get(i) || '-'] = kids[r.on.get(i) || '-'] || []).push(i);
    const mid = (i) => { const [c, q] = H.cr(i); return [GX(c), GY(q)]; }, here = (i) => { for (const c of all) if (c.i === i) calls.push({ k: c.k, i, again: c.again, n: P.length - 1 }); };
    const walk = (i) => { P.push(mid(i)); here(i); for (const j of kids[i] || []) { walk(j); P.push(mid(i)); } };
    for (const i of (kids['-'] || []).sort((a, b) => H.cr(b)[0] - H.cr(a)[0] || H.cr(a)[1] - H.cr(b)[1])) { const [c, q] = H.cr(i), x = GATE[c] || GX(c); P.push([x, AISLE], [x, GY(q)]); walk(i); P.push([x, GY(q)], [x, AISLE]); }
    P.push([3, AISLE], [2, 14], [0, 14]); const L = line(P); L.calls = calls.map((c) => ({ k: c.k, i: c.i, again: c.again, d: L.at[c.n] })); return L;
  };
  // out of doors: the shortest way there is, with its corners taken off
  const roads = {};
  function road(z, a, b) {
    if (roads[z.id]) return roads[z.id]; const w = z.w, from = new Int32Array(w * z.h).fill(-1), s = a[1] * w + a[0], q = [s]; from[s] = s; let end = s, best = 1e9;
    for (let k = 0; k < q.length; k++) { const n = q[k], x = n % w, y = (n - x) / w, d = Math.hypot(x - b[0], (y - b[1]) * 1.8); if (d < best) { best = d; end = n; if (d < 1) break; } for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = (y + j) * w + x + i; if (z.inside(x + i, y + j) && from[m] < 0 && !z.blocked(x + i, y + j)) { from[m] = n; q.push(m); } } }
    const P = []; for (let n = end; ; n = from[n]) { P.unshift([n % w, Math.floor(n / w)]); if (n === s) break; }
    const Q = P.map((p, k) => { let x = 0, y = 0, m = 0; for (let j = Math.max(0, k - 4); j <= Math.min(P.length - 1, k + 4); j++) { x += P[j][0]; y += P[j][1]; m++; } return k === 0 || k === P.length - 1 ? p : [x / m, y / m]; }); return (roads[z.id] = line(Q));
  }
  const V = G.data.zones.village, M = G.data.zones.meadow, RING = (() => { const c = M.entities.filter((e) => e.kind === 'ringcap'); return [Math.round(c.reduce((n, e) => n + e.x, 0) / c.length), Math.round(c.reduce((n, e) => n + e.y, 0) / c.length)]; })();
  const LEN = { village: 37, meadow: 69 };   // how long the two roads are, near enough, for when you're somewhere else and they haven't been walked yet
  const roadOf = (z) => (z.id === 'village' ? road(z, [V.entries.works.x, V.entries.works.y], [V.entries.east.x, V.entries.east.y]) : z.id === 'meadow' ? road(z, [M.entries.west.x, M.entries.west.y], RING) : null);
  R.road = (z) => roadOf(z);
  R.lamp = (...a) => lamp(...a);   // the far workshop draws the same ones coming in
  R.secs = () => (R.way(hs()).len + long('village') + long('meadow') + (R.LAMPS - 1) * R.GAP) / R.SPEED + 1.5;   // from the candle shelf until the last one is through the ring
  const long = (id) => (roads[id] ? roads[id].len : LEN[id]);

  // ---------------------------------------------------------------- what: a silvered lamp, with a dozen beetles under it
  // flat: the lamp beside its beetles and not on top of them, for the walkway, where there are things standing in the row above
  function lamp(pen, x, y, t, k, up, flat) {
    const p = W.zone.player; x = Math.round(x); y = Math.round(y); if (Math.abs(p.x - x) < 3 && Math.abs(p.y - y) < 2) y += p.y >= y ? -1 : 1;   // they go round your feet
    const b = Math.min(1, 0.55 + 0.05 * up); for (let j = -3; j <= 2; j++) for (let i = -6; i <= 6; i++) { const d = Math.hypot(i, j * 1.9 + 0.9); if (d < 6.5) pen.glow(x + i, y + j, WARM, 0.34 * b * (1 - d / 6.5)); }
    const top = flat ? y : y - 1; pen.put(x - 1, top, '(', GOLD); pen.put(x, top, up >= 5 ? '☼' : 'o', [255, 236, 190]); pen.put(x + 1, top, ')', GOLD);
    for (let i = flat ? -3 : -2; i <= (flat ? 3 : 2); i++) { if (flat && Math.abs(i) < 2) continue; const s = fx.hash(i, k, fx.beat(t + k * 0.13, 7)); pen.put(x + i, y, s < 0.45 ? '.' : s < 0.8 ? ':' : ',', i + k & 1 ? BLUE : PINK); }
  }
  const draw = (z, k, t, off, L, up) => { const d = t * R.SPEED - k * R.GAP - off; if (d < 0 || d > L.len) return null; return on(L, d); };
  const hall = (z) => { let was = '', L = null; return fx.add(z, { life: 1e9, layer: 'ground', still: () => !(hs() && hs().walk) || (R.t() === null && !hs().held && !(z._way > z.t)), draw(pen) {
    const h = hs(); if (!h || !h.walk) return; const t = R.t(), at = h.held && G.hall.facing(z), k = at && !h.tiles[at] && H.usable(h, at) ? Object.assign({}, h, { tiles: Object.assign({}, h.tiles, { [at]: h.held }) }) : h, key = JSON.stringify(k.tiles) + Object.keys(h.bays).length; if (key !== was) { was = key; L = R.way(k); }
    if (h.held || z._way > z.t) { const lit = new Set(); for (let d = 0; d < L.len; d++) { const [x, y] = on(L, d), at = Math.round(x) + ',' + Math.round(y); if (lit.has(at)) continue; lit.add(at); const run = ((d - Math.floor(z.t * 14)) % 16 + 16) % 16 < 2; pen.glow(x, y, GOLD, run ? 0.42 : 0.2); pen.put(x, y, '•', run ? [255, 246, 214] : [240, 190, 104]); } }
    if (t === null) return; const head = t * R.SPEED;
    for (const c of L.calls) if (head >= c.d && head - c.d < R.SPEED && shown < c.d && !h.held) { const [x, y] = on(L, c.d); const j = L.calls.filter((o) => o.d === c.d).indexOf(c); z.float(Math.round(x), Math.round(y) - 1 + j, '+' + Math.round((c.again ? H.second(h) : T.ROUND.per) * 100) + '% ' + (c.again ? 'more ' : '') + NAME[c.k], '#ffd27a', 1.6); } shown = Math.max(shown, head);
    for (let n = R.LAMPS - 1; n >= 0; n--) { const p = draw(z, n, t, 0, L, 0); if (p) lamp(pen, p[0], p[1], t, n, L.calls.filter((c) => c.d <= head - n * R.GAP).length, Math.round(p[1]) === AISLE); }
  } }); };
  // at the ring. Open: they go through it as they come. Shut: they sit round it, and go in one after another when the sun goes down
  const gone = (pen, late) => { if (late >= 0 && late < 0.7) for (let i = 0; i < 9; i++) { const a = i * 0.7 + late * 9, r = 5 * (1 - late / 0.7); pen.put(RING[0] + Math.cos(a) * r, RING[1] + Math.sin(a) * r * 0.5, '*', i & 1 ? PINK : GOLD); } };
  const seated = () => { const h = hs(); return !!h && !!h.walk && h.roundSat != null; }, inAt = (k) => 2 + k * 1.4, sunset = () => (S.portalOpen() ? (S.hour() - 18) * 50 + Math.max(0, Math.min(1, W.zone.t - tickAt)) : -1);
  const arrived = (h, k) => ((G.state.playTime - h.roundSat) * R.SPEED - k * R.GAP - R.way(h).len - long('village') - long('meadow')) >= 0;
  const sitting = (pen) => { const h = hs(), n0 = H.round(h).n, s = sunset(); for (let k = 0; k < R.LAMPS; k++) { if (!arrived(h, k)) continue; if (s > inAt(k)) { gone(pen, s - inAt(k)); continue; } const a = k / R.LAMPS * 6.283; lamp(pen, RING[0] + Math.cos(a) * 9, RING[1] + Math.sin(a) * 5, 0, k, n0); } };
  const outside = (z) => { const L = roadOf(z); return fx.add(z, { life: 1e9, layer: 'air', still: () => R.t() === null && !(z.id === 'meadow' && seated()), draw(pen) {
    const h = hs(), t = R.t(); if (!h || !h.walk) return; if (z.id === 'meadow' && seated()) sitting(pen); if (t === null) return; const n0 = H.round(h).n, before = R.way(h).len + (z.id === 'meadow' ? long('village') : 0);
    for (let k = R.LAMPS - 1; k >= 0; k--) {
      const d = t * R.SPEED - k * R.GAP - before; if (d < 0) continue; if (d <= L.len) { const [x, y] = on(L, d); lamp(pen, x, y, t, k, n0); continue; } if (z.id !== 'meadow') continue;
      const late = (d - L.len) / R.SPEED;   // at the ring: through it while the sun is setting, and any other time they sit round it and wait
      if (S.portalOpen() && h.roundSat !== h.roundFrom) gone(pen, late);
    }
  } }); };
  G.on('zone', (id) => { const z = W.zone; if (!z || z.id !== id) return; if (id === ZID) hall(z); else if (id === 'village' || id === 'meadow') outside(z); });
  // what you see of it out of doors, said once
  G.on('tick', () => {
    const h = hs(), z = W.zone, t = R.t(); if (!h || !h.walk || !z || (z.id !== 'village' && z.id !== 'meadow')) return; const d = (t || 0) * R.SPEED - R.way(h).len;
    if (z.id === 'village' && d > 0 && d < 30 && !h.flags.sawOut) { h.flags.sawOut = true; W.log('A line of lamps is coming out of the works, close to the ground.', 'c-acc'); }
    // at the ring yourself, with lamps still sitting there or going in
    if (z.id !== 'meadow' || h.flags.sawOff || Math.hypot(z.player.x - RING[0], (z.player.y - RING[1]) * 1.8) > 24) return;
    const there = seated() ? arrived(h, 0) && sunset() < inAt(R.LAMPS - 1) : t !== null && S.portalOpen() && d > long('village') + long('meadow') && d - (R.LAMPS - 1) * R.GAP < long('village') + long('meadow');
    if (there) { h.flags.sawOff = true; console.log('[round] seen as far as the ring'); W.log(S.portalOpen() ? 'The lamps go into the ring one at a time, and none of them come out of the other side.' : 'The lamps stop round the ring and wait. It won\'t open until the sun goes down.', 'c-acc'); }
  });

  // ---------------------------------------------------------------- the board, on the wall beside the door
  const kinds = (h) => { const P = H.plan(h), r = P.round || H.round(h, P); return H.KINDS.filter((k) => h.recipes[k] || ['bed', 'hive', 'bench'].includes(k)).map((k) => { const L = Object.keys(h.tiles).filter((i) => h.tiles[i].t === k); return [NAME[k], r.calls[k] ? '+' + Math.round(T.ROUND.per * 100) + '%' + (!h.hooks ? '' : r.again[k] ? ', and +' + Math.round(H.second(h) * 100) + '% for a second' : ', no second one') : !L.length ? 'none here' : L.every((i) => P.tiles[i].f.stop) ? 'not working' : L.some((i) => H.darkOnly(h, i, P)) ? 'only a dark square beside it' : 'not on the way', r.calls[k] ? 'good' : 'dim']; }); };
  R.nowhere = '"They\'ve walked straight past everything," says Pell. "There\'s no room to get in. Take one machine away beside the walkway, next to a bench or a fire, and they\'ll go in there."';
  function hang(z) {
    const h = hs(); if (h.walk) return; h.walk = true; const n = H.round(h).n; console.log('[round] board hung; calls on', n); G.save(); G.hall.refresh();
    G.ui.dialog([{ text: 'You hang the board on its nail, and a blue beetle about the size of your thumbnail comes in under the door, with a lot more behind it.\n\nThey go straight to the candle shelf. A dozen of them get underneath one of the silvered lamps, and it goes up in the air and sets off.' }, { text: n ? '"Oh, mind your feet!" says Pell. "They\'re working, bless them."' : R.nowhere }], [{ label: 'stand back', fn: () => R.go() }]);
  }
  function board(z) {
    const h = hs();
    if (!h.walk) return G.ui.dialog([{ who: 'a round board', text: 'A round board as wide as a table, with hooks for lamps all round the edge. There are two columns down the middle, OUT and BACK, in a clerk\'s small handwriting.\n\nThe last line says "Six o\'clock" under OUT, but there\'s nothing beside it under BACK.' }], [{ label: 'hang it up', fn: () => hang(z) }, { label: 'leave it', fn() {} }]);
    const r = H.round(h); G.ui.sheet('the evening round', 'x' + H.roundWorth(r, h).toFixed(1) + ' light', kinds(h).concat(h.hooks ? [['a second one of any kind', '+' + Math.round(H.second(h) * 100) + '% each', r.twice ? 'good' : '']] : [], G.farshop.rows(), [['out at six every evening', 'it\'s ' + S.clockText() + (S.hour() < 12 ? ' in the morning' : ' now'), 'dim'], ['they walk the empty, lit squares joined to the walkway', '', 'dim']]), [{ label: 'show the way', row: { name: 'show the way', note: 'on the floor' }, fn: () => { z._way = z.t + 12; } }, { label: 'leave it', fn() {}, row: {} }]);
  }
  const BOARD = { kind: 'thing', id: 'hall_board', x: 0, y: 12, glyph: '◎', color: '#ffd27a', name: 'the round board', verb: 'read', solid: true, when: () => !!hs().five, desc: () => (hs().walk ? 'The board for the evening round, on its nail beside the door.' + ((hs().far || {}).shop ? ' Under BACK it says "Seven", in new ink.' : hs().flags.sawOff ? ' Pell says she\'s always wondered where the lamps go.' : '') : 'A round board, leaning where the coats used to be.'), light: { radius: 5, color: '#ffd59a', intensity: 0.6, flicker: 0.05 }, onBump: (e, z) => board(z || W.zone) }; G.data.zones[ZID].entities.push(BOARD,
    { kind: 'thing', id: 'hall_coats', x: 0, y: 12, glyph: '¶', color: '#8a7050', name: 'some old coats', verb: null, solid: true, when: () => !!hs().four && !hs().five, desc: 'Old coats on a row of pegs, mostly eaten by moths. They hang a good foot out from the wall.' });
})();
