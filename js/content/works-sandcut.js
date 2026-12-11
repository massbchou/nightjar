// The lantern works' evening round, outside the works: the sand cut and the spar face
// (docs/wiki/54-works-evening.md sections 2.3 and 2.4; the rules are WORKS_EVE_CORE in js/content/works-eve-core.js).
// - Zone `sandcut` (scale 2, 96 x 30): a channel cut into the dunes west of Stillwater. Sand banks to dig (dune sand),
//   silver sand in the shallows, the works' old dredge sunk at the far (west) end. Travel node, linked to the lake.
// - Pushed into `lake`: the path west to the cut (exit `lake_tosandcut`) and its arrival entry `sandcut`.
// - Pushed into `mine3`: the white spar face (`eve_spar`) by the shaft, chipped with the pickaxe.
// Both pushed entities appear only once the works' great hall is lit (`w.rooms >= 4`): before that the sand cut and the
// spar have no use, and the round book that points at them isn't open yet.
// Every pushed entity has a load-time assert (G.works.sandcut.check(), which the tests can rerun): its cell is on
// ground of the right kind, nothing else stands there, and nothing it blocks is cut off.
// Load order: after works.js, works-eve-tuning.js, works-eve-core.js, lake.js and mine.js. Logs use '[sandcut]'.
(function () {
  const W = G.world, EVE = window.WORKS_EVE_CORE, ET = window.WORKS_EVE_TUNING;
  if (!EVE || !ET || !G.works) throw new Error('[sandcut] works-eve-tuning.js, works-eve-core.js and works.js must load before works-sandcut.js');
  const ZID = 'sandcut';
  const fmt = G.fmt;

  // ---------- state: everything lives in G.state.works.eve, changed only through the core ----------
  function ew() { const w = G.works.state(); EVE.ensure(w); return w; }
  const hallLit = () => !!(G.state.works && G.state.works.rooms >= 4);
  const flags = () => ({ dawn: !!G.flag('dawn'), moleDead: !!G.flag('moleDead') });
  // works-eve.js (the round book's owner) ticks and announces book entries; tell it something changed
  const changed = (why) => { if (typeof G.works.eveChanged === 'function') G.works.eveChanged(why); };
  const sackLine = (c) => 'The sack has ' + Math.round(c.sand + c.silver) + ' of ' + ET.SACK + ' in it'
    + (c.sand > 0 && c.silver > 0 ? ' (' + Math.round(c.sand) + ' sand and ' + Math.round(c.silver) + ' silver sand).' : '.');

  // ---------- the map: a straight cut through the dunes, deep water down the middle ----------
  // Rows by band (section 2.3): rock rows 0-3 and 29; dunes 4-11 and 22-28; the channel 12-21 with shallows at
  // both ends (x 2-8 west, 83-89 east); a trodden path at x 90-94 from the dunes down to the exit (95,15).
  const MW = 96, MH = 30;
  const EXIT = { x: 95, y: 15 }, ENTRY = { x: 93, y: 15 };
  const MAP = (() => {
    const K = G.mapkit.grid(MW, MH, '^', 61);
    K.rect(3, 4, 94, 7, ':'); K.rect(3, 26, 94, 28, ':');
    K.rect(2, 8, 89, 11, ':'); K.rect(2, 22, 89, 25, ':');
    K.rect(1, 12, 1, 21, ':');
    K.rect(2, 12, 8, 21, ','); K.rect(9, 12, 82, 21, '~'); K.rect(83, 12, 89, 21, ',');
    K.rect(90, 8, 94, 25, '.');
    K.set(EXIT.x, EXIT.y, '.');
    return K.rows();
  })();
  const LEGEND = {
    '^': { tile: '^', name: 'a high dune', glyph: '▲', color: ['#7a6c4e', '#72664a', '#807252'], desc: 'A dune too steep and loose to climb.' },
    ':': { tile: '.', name: 'dune sand', glyph: '·', color: ['#9a8c66', '#928462', '#a09068'], desc: 'Pale, soft sand that gets into your boots.' },
    '.': { tile: '.', name: 'a sandy path', glyph: '.', color: ['#8a7c5a', '#847656'], desc: 'A path trodden flat by the carts that used to come here for sand.' },
    ',': { tile: '.', name: 'shallow water', frames: '··.·', fps: 0.6, color: ['#7fa8c8', '#88b0cc', '#7aa2c0'], desc: 'Water up to your ankles, over white sand.' },
    '~': { tile: '~', solid: true, name: 'deep water', color: ['#3a5a8a', '#36548a', '#3e5e90'], desc: 'The channel down the middle of the cut. It\'s too deep to wade.' },
  };

  // ---------- digging (the banks and the shallows) ----------
  const DIG = {
    sand: { verb: 'dig (' + ET.DIG.sand + ' sand)', did: (n) => 'You dig ' + n + ' sand out of the bank and tip it into your sack.' },
    silver: { verb: 'wade in and dig (' + ET.DIG.silver + ' silver sand)', did: (n) => 'You wade in and scoop up ' + n + ' silver sand from the bottom.' },
  };
  function digBump(e) {
    const w = ew(), c = w.eve.carry, before = c[e.dig];
    const r = EVE.dig(w, e.dig);
    if (!r.ok) {
      console.log('[sandcut] dig', e.dig, 'at', e.id, 'refused:', r.why);
      return W.log(r.why === 'full' ? 'Your sack is full. It holds ' + ET.SACK + '.' : 'You can\'t dig here yet.', 'muted');
    }
    const n = Math.round(c[e.dig] - before);
    console.log('[sandcut] dug', n, e.dig, 'at', e.id, '- carrying', JSON.stringify(c));
    W.log(DIG[e.dig].did(n) + ' ' + sackLine(c), 'c-acc');
    W.zone.float(e.x, e.y, '+' + n, e.dig === 'silver' ? '#e8f0ff' : '#e0d0a0', 1);
    changed('dig');
  }
  const BANKS = [[8, 4], [16, 4], [24, 4], [32, 4], [40, 4], [8, 26], [16, 26], [24, 26], [32, 26], [40, 26]];
  const SHALLOWS = [[86, 13], [86, 15], [86, 17], [6, 17]];
  const bank = ([x, y], i) => ({ kind: 'thing', id: 'eve_bank' + (i + 1), x, y, dig: 'sand', glyph: '∩', color: '#e0d0a0',
    name: 'a sand bank', desc: 'A bank of fine pale sand. It digs easily.', verb: DIG.sand.verb, onBump: digBump });
  const shallow = ([x, y], i) => ({ kind: 'thing', id: 'eve_shallow' + (i + 1), x, y, dig: 'silver', glyph: '░', color: '#e8eef8',
    name: 'the shallows', desc: 'Clear shallow water over silver sand. The sand under it is whiter than the banks.', verb: DIG.silver.verb, onBump: digBump });

  // ---------- the dredge ----------
  const DREDGE = { x: 4, y: 15 };
  const dredgeRaised = () => !!(G.state.works && G.state.works.eve && G.state.works.eve.dredge);
  function dredgeText() {
    const e = ew().eve;
    if (e.dredge) return e.dampers.sluice === 'shut'
      ? 'The works\' old dredge, turning in the high water. Every bucket comes up full of sand, and Dree rows the loads over to the works.'
      : 'The dredge, sitting in the mud. The water in the cut is too low to turn it.';
    if (e.orders.dree1) return 'The works\' old dredge. Dree says it\'s worth raising, if the water in the cut were higher.';
    return 'A big iron bucket wheel lying on its side in the water, rusted through in places.';
  }
  function refreshDredge(d) {
    const up = dredgeRaised();
    d.name = up ? 'the old dredge' : 'a sunk dredge';
    d.color = up ? '#c08850' : '#7a5a40'; d._rgb = W.rgb(d.color);
  }
  function dredgeBump(d, z) {
    const w = ew(), e = w.eve;
    if (!e.found.dredge) { EVE.findDredge(w); console.log('[sandcut] found the sunk dredge'); changed('dredgefound'); }
    const lines = [dredgeText()];
    const choices = [];
    if (e.dredge) {
      const x = e.dredge2 ? ET.DREDGE.x2 : 1, rate = (n) => fmt(Math.round(n * 60 * x));
      lines.push('While the sluice under the works is shut, it brings ' + rate(ET.DREDGE.sand) + ' sand and ' + rate(ET.DREDGE.silver) + ' silver sand a minute to the yard.');
    } else if (e.orders.dree1 && e.dampers.sluice !== null) {
      const sat = G.qty('ironstone'), can = e.yard.plain >= ET.DREDGE.plain - 1e-9 && e.yard.iron + sat >= ET.DREDGE.iron;
      lines.push('In the yard: ' + Math.floor(e.yard.plain + 1e-9) + ' plain glass and ' + Math.floor(e.yard.iron) + ' old iron; in your satchel: ' + sat + ' ironstone.');
      choices.push({ label: 'raise and mend it (' + ET.DREDGE.plain + ' plain glass, ' + ET.DREDGE.iron + ' old iron or ironstone)', cls: can ? 'ffbtn' : 'cant', fn: () => raise(d, z) });
    }
    choices.push({ label: 'leave it', fn: () => {} });
    G.ui.say(d.name, lines.join('\n\n'), choices);
  }
  function raise(d, z) {
    const w = ew(), inv = { ff: G.state.fireflies, iron: G.qty('ironstone') }, iron0 = inv.iron;
    const r = EVE.raiseDredge(w, inv);
    if (!r.ok) {
      console.log('[sandcut] raise the dredge refused:', r.why);
      return W.log(r.why === 'cost' ? 'You need ' + ET.DREDGE.plain + ' plain glass in the works yard and ' + ET.DREDGE.iron + ' lumps of ironstone to mend it.' : 'You can\'t raise it yet.', 'c-bad');
    }
    const fromSatchel = iron0 - inv.iron;
    if (fromSatchel > 0) G.take('ironstone', fromSatchel);
    console.log('[sandcut] dredge raised: paid', ET.DREDGE.plain, 'plain glass,', ET.DREDGE.iron - fromSatchel, 'yard ironstone,', fromSatchel, 'from the satchel; sluice', w.eve.dampers.sluice);
    refreshDredge(d); z.invalidate();
    W.log('You get it upright and patch the buckets with glass and ironstone. Dree rows over and ties it to her boat. It only turns while the water\'s up.', 'c-acc');
    changed('dredge');
  }

  // ---------- the zone ----------
  G.registerZone({
    id: ZID, name: 'the sand cut', scale: 2, map: MAP, legend: LEGEND, music: 'lantern-works',
    ambient: 0.05, ambientColor: '#9a96b8',
    spawn: ENTRY, entries: { east: ENTRY },
    travel: { name: 'the sand cut', x: 4, y: 12, at: 'east', links: ['lake'] },
    entities: [
      ...BANKS.map(bank), ...SHALLOWS.map(shallow),
      { kind: 'thing', id: 'eve_dredge', x: DREDGE.x, y: DREDGE.y, glyph: '◙', color: '#7a5a40', name: 'a sunk dredge', verb: 'look at',
        desc: () => dredgeText(), onBump: dredgeBump },
      { kind: 'exit', id: 'eve_tolake', x: EXIT.x, y: EXIT.y, glyph: '<', color: '#c8b088', name: 'the path back to Stillwater',
        desc: 'The sandy path east, back to the lake.', to: 'lake', at: 'sandcut' },
    ],
    onEnter(z) {
      const w = ew(), first = !w.eve.found.sandcut;
      EVE.visitCut(w);
      const d = z.find('eve_dredge'); if (d) refreshDredge(d);
      if (first) W.log('An old sand pit cut into the dunes west of the lake, with a channel of water down the middle. The banks are pale sand all the way along.');
      console.log('[sandcut] enter' + (first ? ' (first time)' : '') + '; carrying', JSON.stringify(w.eve.carry), 'dredge', w.eve.dredge ? (w.eve.dampers.sluice === 'shut' ? 'turning' : 'in the mud') : 'sunk');
      changed('sand');
    },
  });

  // ---------- the way in, from the lake (pushed into the lake's def, like works.js does with the village door) ----------
  // Target cell (0,30) on the west edge is willow ('T'). The willows at x 0-2 have a one-cell gap of grass at x 3,
  // y 27-29, open to the shore at (3,30): the path starts at the far end of that gap (3,27), so it closes off nothing.
  const L = G.data.zones.lake;
  const LAKE_EXIT = { x: 3, y: 27 }, LAKE_ENTRY = { x: 4, y: 30 };
  L.entries.sandcut = LAKE_ENTRY;
  L.travel.links.push(ZID);
  L.entities.push({ kind: 'exit', id: 'lake_tosandcut', x: LAKE_EXIT.x, y: LAKE_EXIT.y, glyph: '>', color: '#c8b088',
    name: 'a path west to the sand cut', desc: 'A sandy path through the willows, heading west to the old sand cut.',
    to: ZID, at: 'east', when: hallLit });

  // ---------- the spar face in the King's hall (pushed into mine3's def) ----------
  // Target (62,4) is the shaft room's east wall; the face stands on the floor cell in front of it, (61,4). Solid like
  // mine.js's ironstone veins (you chip it by walking into it); the check below proves it cuts nothing off.
  const M3 = G.data.zones.mine3;
  const SPAR = { x: 61, y: 4 };
  M3.entities.push({ kind: 'thing', id: 'eve_spar', x: SPAR.x, y: SPAR.y, glyph: '▒', color: '#e8e8f0', solid: true,
    name: 'the white face', desc: 'A streak of white spar in the wall beside the shaft, the only clean rock in the Mole King\'s hall.',
    verb: 'chip it (' + ET.SPAR_SWING + ' spar)',
    when: () => hallLit() && (G.flag('moleDead') || G.flag('dawn')),
    onBump(e, z) {
      // the pickaxe is `carried` (never worn, always in inv), so G.has is right; mine.js's veins use the same check
      if (!G.has('pickaxe')) return W.logOnce('eve_spar:hand', 'It\'s too hard to break off by hand. A pickaxe would do it.', 'muted');
      const w = ew(), c = w.eve.carry, before = c.spar;
      const r = EVE.chipSpar(w, flags());
      if (!r.ok) { console.log('[sandcut] spar refused:', r.why); return W.log(r.why === 'full' ? 'You can carry ' + ET.SPAR_CARRY + ' spar.' : 'You can\'t get at it.', 'muted'); }
      const n = Math.round(c.spar - before);
      console.log('[sandcut] chipped', n, 'spar - carrying', c.spar);
      W.log('You chip ' + n + ' spar off the face with the pickaxe. You\'re carrying ' + Math.round(c.spar) + ' of ' + ET.SPAR_CARRY + '.', 'c-acc');
      z.float(e.x, e.y, '+' + n, '#e8e8f0', 1);
      changed('spar');
    } });

  // The way in (blind playtest S1): the face is three steps from where the shaft lands you, so say so on arrival until
  // the first spar is chipped. Wording matches the round book's "the white face in the Mole King's hall" (works-eve.js).
  G.on('zone', (id, z) => {
    if (id !== 'mine3' || !z.find('eve_spar') || ew().eve.found.spar) return;
    W.log('Beside the shaft, one patch of the wall shows white in your lantern light: the white face, the only clean rock down here.', 'c-acc');
    console.log('[sandcut] mine3: pointed at the white face (no spar chipped yet)');
  });

  // ---------- load-time checks (rerun by tests: G.works.sandcut.check()) ----------
  function cellsOf(s) {
    const def = s.kind === 'enemy' ? Object.assign({}, G.data.enemies[s.enemy], s) : s;
    return def.sprite && def.footprint ? W.spriteCells(def) : [{ x: s.x, y: s.y }];
  }
  // a pushed entity stands on one of `allowed` and shares its cell with nothing else in the zone
  function assertCell(zone, id, x, y, allowed) {
    const def = G.data.zones[zone], ch = (def.map[y] || '')[x];
    if (!allowed.includes(ch)) throw new Error('[sandcut] ' + id + ' in ' + zone + ' at ' + x + ',' + y + ' is on "' + ch + '" (allowed: ' + allowed.join(' ') + ')');
    const other = def.entities.find((s) => s.id !== id && cellsOf(s).some((c) => c.x === x && c.y === y));
    if (other) throw new Error('[sandcut] ' + id + ' in ' + zone + ' at ' + x + ',' + y + ' shares its cell with ' + (other.id || other.kind));
  }
  // cells reachable from (sx,sy) by 4-steps, through cells for which open(x,y) is true
  function reach(map, sx, sy, open) {
    const seen = new Set([sx + ',' + sy]), q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Y = y + dy, k = X + ',' + Y;
        if (Y < 0 || Y >= map.length || X < 0 || X >= map[Y].length || seen.has(k) || !open(X, Y)) continue;
        seen.add(k); q.push([X, Y]);
      }
    }
    return seen;
  }
  // solid entity cells of a zone def (everything but exits, pickups and enemies, which don't block placement)
  const solidCells = (def, skip) => new Set(def.entities.filter((s) => s.id !== skip && !['exit', 'pickup', 'enemy'].includes(s.kind) && s.solid !== false)
    .flatMap((s) => cellsOf(s).map((c) => c.x + ',' + c.y)));
  function check() {
    // the lake: the exit and its arrival on the lake's walkable ground (lake.js checkPlaced's rule, stricter)
    const LAKE_OK = [',', '.', 'p', '"'];
    assertCell('lake', 'lake_tosandcut', LAKE_EXIT.x, LAKE_EXIT.y, LAKE_OK);
    assertCell('lake', 'lake entry sandcut', LAKE_ENTRY.x, LAKE_ENTRY.y, LAKE_OK);
    if (Math.abs(LAKE_ENTRY.x - LAKE_EXIT.x) + Math.abs(LAKE_ENTRY.y - LAKE_EXIT.y) < 2) throw new Error('[sandcut] the lake arrival must not be on or touching the exit');
    const LAKE_SOLID = ['T', '#', '^', ' ', '~', '≈'], lakeEast = L.entries.east;   // lake.js checkPlaced's solid set, plus water
    const lakeOpen = reach(L.map, lakeEast.x, lakeEast.y, (x, y) => !LAKE_SOLID.includes(L.map[y][x]));
    if (!lakeOpen.has(LAKE_ENTRY.x + ',' + LAKE_ENTRY.y)) throw new Error('[sandcut] the lake arrival ' + LAKE_ENTRY.x + ',' + LAKE_ENTRY.y + ' is not reachable on foot from the lake road');
    // stepping on the exit leaves the lake, so every cell reachable before must still be reachable around it
    const lakeAround = reach(L.map, lakeEast.x, lakeEast.y, (x, y) => !LAKE_SOLID.includes(L.map[y][x]) && !(x === LAKE_EXIT.x && y === LAKE_EXIT.y));
    if (lakeAround.size !== lakeOpen.size - 1) throw new Error('[sandcut] the path west at ' + LAKE_EXIT.x + ',' + LAKE_EXIT.y + ' cuts off ' + (lakeOpen.size - 1 - lakeAround.size) + ' cells of the lake shore');
    // mine3: the spar face on plain floor, and with it solid every cell reachable from the shaft stays reachable
    assertCell('mine3', 'eve_spar', SPAR.x, SPAR.y, ['.']);
    const m = M3.map, floor = (x, y) => !['#', 'O', ' ', 'P', 'H'].includes(m[y][x]);
    const solid0 = solidCells(M3, 'eve_spar'), top = M3.entries.top;
    const before = reach(m, top.x, top.y, (x, y) => floor(x, y) && !solid0.has(x + ',' + y));
    const after = reach(m, top.x, top.y, (x, y) => floor(x, y) && !solid0.has(x + ',' + y) && !(x === SPAR.x && y === SPAR.y));
    if (after.size !== before.size - 1) throw new Error('[sandcut] the spar face at ' + SPAR.x + ',' + SPAR.y + ' cuts off ' + (before.size - 1 - after.size) + ' cells of mine3 from the shaft');
    // the sand cut: every entity on its own kind of ground; every open cell and every dig spot reachable from the arrival
    const D = G.data.zones[ZID], want = { eve_tolake: ['.'], eve_dredge: [','] };
    for (const s of D.entities) assertCell(ZID, s.id, s.x, s.y, want[s.id] || (s.dig === 'silver' ? [','] : [':']));
    const solidHere = solidCells(D), walk = (x, y) => !['^', '~'].includes(MAP[y][x]);
    const got = reach(MAP, ENTRY.x, ENTRY.y, (x, y) => walk(x, y) && !solidHere.has(x + ',' + y));
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (walk(x, y) && !solidHere.has(x + ',' + y) && !got.has(x + ',' + y)) throw new Error('[sandcut] cell ' + x + ',' + y + ' of the sand cut is cut off from the arrival');
    for (const s of D.entities) if (s.kind !== 'exit' && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => got.has((s.x + dx) + ',' + (s.y + dy)))) throw new Error('[sandcut] ' + s.id + ' has no open cell beside it to stand on');
    if (!got.has((EXIT.x - 1) + ',' + EXIT.y)) throw new Error('[sandcut] the exit back to the lake is not reachable');
    // the world map: no other place's node on the sand cut's row where its label goes ("the sand cut", right of x 4)
    const t = D.travel;
    for (const id in G.data.zones) {
      const o = G.data.zones[id].travel;
      if (id !== ZID && o && o.y === t.y && o.x >= t.x - 1 && o.x <= t.x + t.name.length + 1) throw new Error('[sandcut] the world map node of ' + id + ' at ' + o.x + ',' + o.y + ' collides with the sand cut\'s');
    }
    return { lakeExit: LAKE_EXIT, lakeEntry: LAKE_ENTRY, spar: SPAR, cutCells: got.size, mine3Cells: before.size };
  }
  console.log('[sandcut] load checks passed', JSON.stringify(check()));

  G.works.sandcut = { ZID, MAP, EXIT, ENTRY, DREDGE, LAKE_EXIT, LAKE_ENTRY, SPAR, check };
})();
