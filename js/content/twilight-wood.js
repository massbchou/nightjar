// THE TWILIGHT WOOD (first section): the back gate of the clerk's house, the wood behind it, and the raven's roost.
// Spec: docs/wiki/43-twilight-wood.md. The code rules are the pure core js/content/twilight-core.js (TWILIGHT_CORE),
// numbers js/content/twilight-tuning.js. The house, the bramble path and Oswin are js/content/twilight-house.js.
//
// The wood is four look-alike clearings (tw_wood_a..d) with a gap in the trees in the middle of each side. Walking
// into a gap leaves by that side; TW.step decides where that goes from the save's seed and the steps walked since the
// gate (zoneData('tw_back').path). Each clearing's fog memory is wiped as you enter it, so it never looks visited.
(function () {
  const W = G.world, T = window.TWILIGHT_TUNING, TW = window.TWILIGHT_CORE;
  const LIGHT = { ambient: 0.5, ambientColor: '#c49ae0', sky: false, music: 'twilight-glade' };
  const back = () => G.zoneData('tw_back');

  // ---------------------------------------------------------------- the save's seed and the walk so far
  // drawn once, the first time the player goes through the gate (so it is saved with the game; never at load)
  function seed() {
    const d = back();
    if (!d.seed) { d.seed = 1 + Math.floor(Math.random() * 0x7ffffffe); console.log('[wood] new seed for this save', d.seed); }
    return d.seed;
  }
  const code = (place) => TW.codes(seed())[place];
  // where each place's way comes out (docs/wiki/44 "Reaching the places"); twilight-tortoise.js and twilight-maze.js add theirs
  const PLACE_AT = {};
  const PLACE_NAME = { roost: 'the raven\'s roost', grove: 'a quiet grove', maze: 'a hedge maze', log: 'the long log', lich: 'the lich\'s tower', forest: 'the dark forest', swamp: 'the swamp', snow: 'the snowy forest', far: 'the crossing' };
  const HEARD = { log: () => !!G.flag('twLogTold') };   // place: () => true once you know of it without having been (realm/rails-map.js)
  const SHUT = {};    // place: () => true while its way is only a wrong turning, though the place is built (works-far.js)
  const found = (place) => !!(back().found || {})[place];
  const shown = () => T.PLACES.filter((p) => PLACE_AT[p] || p === 'roost').filter((p) => !T.HIDDEN.includes(p) || found(p) || !!(HEARD[p] && HEARD[p]()));   // the places a map may name
  function arriveAt(place, how) {
    const d = back(), at = PLACE_AT[place];
    if (!at) throw new Error('[wood] no zone set for the place "' + place + '" (G.twilight.PLACE_AT)');
    d.path = []; d.back = TW.ENTRY_BACK; (d.found = d.found || {})[place] = true; d.cameIn = how;
    console.log('[wood] arrives at', place, '(' + how + ')');
    W.goto(at.zone, at.x, at.y);
  }

  // ---------------------------------------------------------------- the counting stone (docs/wiki/43 "The raven's stone")
  // A mastermind on the stone by the gate: every whole walk that comes out lost is a guess, scored by TW.score against the
  // roost's way. State in zoneData('tw_back'): guesses [{ guess, right, near }], solved (walked the way within the limit:
  // the raven's nest), dropped (the limit spent: the wood put you at the roost), stone 'old' (a save that reached the roost
  // before the stone existed: settled once, the first time any of this runs after load).
  const CT = T.COUNT;
  function stoneCheck() {
    const d = back();
    if (d.stoneChecked) return d;
    d.stoneChecked = true;
    const rd = G.zoneData('tw_roost');
    if (!d.solved && !d.dropped && (rd.seen || G.flag('twravenDead') || G.qty('twmap'))) { d.stone = 'old'; console.log('[wood] counting stone: this save found the roost before the stone; it shows the way, the nest is theirs'); }
    return d;
  }
  // still taking guesses?
  const stoneOpen = () => { const d = stoneCheck(); return !d.solved && !d.dropped && d.stone !== 'old'; };
  const nestOpen = () => { const d = stoneCheck(); return !!(d.solved || d.stone === 'old'); };
  // Each row: the walk as four arrows, then four pebble slots (● right way at the right clearing, ○ right way at another
  // clearing, · nothing), so a row reads as a four-step code and its score. No rules written on it (owner 2026-12-20:
  // "no need to have the explanation ... the user should grasp what's happening").
  const ARROW = { n: '↑', s: '↓', e: '→', w: '←' };
  const arrows = (p) => p.map((x) => ARROW[x]).join(' ');
  function stoneText() {
    const d = stoneCheck(), g = d.guesses || [];
    const rows = g.map((t, i) => (i + 1 + '.').padEnd(4) + arrows(t.guess) + '    ' + ['●'.repeat(t.right), '○'.repeat(t.near), '·'.repeat(T.CODE_LEN - t.right - t.near)].join('').split('').join(' '));
    const head = 'A flat stone by the gate, with pebbles laid on it in rows.';
    if (!stoneOpen()) return 'A flat stone by the gate. The pebbles have been laid out in one long line now. From the gate: ' + arrows(code('roost')) + (rows.length ? '\n\n' + rows.join('\n') : '');
    if (!rows.length) return 'A flat stone by the gate. There are no pebbles on it yet.';
    const left = CT.guesses - rows.length;
    return head + '\n\n' + rows.join('\n') + (left <= 3 ? '\n\nThere\'s only room on it for ' + (left === 1 ? 'one more row' : left + ' more rows') + '.' : '');
  }

  // ---------------------------------------------------------------- the clearings
  // Scale 3, 144 x 60 cells (48 x 20 world units; wood3 2026-12-19, owner: "we have so much real estate we should use
  // it"): bigger than one view (133 x 47 at most), so a clearing scrolls. A big ragged clearing with clumps of trees in
  // it; a lane from the middle to the gap in the middle of each side (six cells wide n/s, five rows tall e/w), so every
  // gap is reachable and clumps never block one. Fixed seeds: they still look alike.
  // where the wood puts you out at the back gate (tw_back, below): every clearing's death respawn too
  const GATE_ARRIVE = { x: 102, y: 6 };
  const CW = 144, CH = 60, MX = 71.5, MY = 29.5;
  const GAP = { n: { x0: 69, x1: 74 }, s: { x0: 69, x1: 74 }, e: { y0: 28, y1: 32 }, w: { y0: 28, y1: 32 } };
  // where you stand when you arrive by a side (one cell in from its gap's trigger cells)
  const ARRIVE = { n: { x: 71, y: 1 }, s: { x: 71, y: CH - 2 }, e: { x: CW - 2, y: 30 }, w: { x: 1, y: 30 } };
  function clearingMap(k) {
    const K = G.mapkit.grid(CW, CH, 'Y', 9100 + k * 37);
    // the clearing: a big ellipse with lobes, so its edge is ragged and no two are quite the same
    K.disc(MX, MY, 58 + K.r() * 6, 22 + K.r() * 3, ',');
    for (let i = 0; i < 9; i++) { const ang = K.r() * Math.PI * 2; K.disc(MX + Math.cos(ang) * (40 + K.r() * 16), MY + Math.sin(ang) * (14 + K.r() * 8), 10 + K.r() * 10, 5 + K.r() * 4, ','); }
    // lanes from the middle to each gap
    const mx = Math.floor(MX), my = Math.floor(MY);
    K.rect(GAP.n.x0, 0, GAP.n.x1, my + 1, ','); K.rect(GAP.s.x0, my, GAP.s.x1, CH - 1, ',');
    K.rect(0, GAP.w.y0, mx + 1, GAP.w.y1, ','); K.rect(mx, GAP.e.y0, CW - 1, GAP.e.y1, ',');
    // clumps of trees inside it, clear of the lanes
    for (let i = 0; i < 14; i++) {
      const x = 8 + K.r() * (CW - 16), y = 5 + K.r() * (CH - 10);
      if (Math.abs(x - MX) < 14 || Math.abs(y - MY) < 10) continue;
      K.disc(x, y, 2.5 + K.r() * 4, 1.2 + K.r() * 1.8, 'Y', (c) => c === ',');
    }
    // scatter: single trees, ferns, bluebells and stumps
    for (let i = 0; i < 520; i++) {
      const x = 2 + Math.floor(K.r() * (CW - 4)), y = 2 + Math.floor(K.r() * (CH - 4));
      if (K.get(x, y) !== ',') continue;
      const nearLane = Math.abs(x - MX) < 8 || Math.abs(y - MY) < 7;
      const r = K.r();
      K.set(x, y, r < 0.2 && !nearLane ? 'Y' : r < 0.5 ? 'b' : r < 0.82 ? 'f' : (nearLane ? 'f' : 'o'));
    }
    for (let x = 0; x < K.w; x++) { K.set(x, 0, 'Y'); K.set(x, K.h - 1, 'Y'); } for (let y = 0; y < K.h; y++) { K.set(0, y, 'Y'); K.set(K.w - 1, y, 'Y'); }   // a closed border; the gaps go in after
    // the trigger cells: the outermost row or column of each gap
    for (let x = GAP.n.x0; x <= GAP.n.x1; x++) { K.set(x, 0, 'N'); K.set(x, CH - 1, 'S'); }
    for (let y = GAP.w.y0; y <= GAP.w.y1; y++) { K.set(0, y, 'W'); K.set(CW - 1, y, 'E'); }
    for (const a of Object.values(ARRIVE)) K.set(a.x, a.y, ',');
    return K.rows();
  }
  const GAP_TILE = (side) => ({ tile: ':', glyph: '·', color: ['#6a6a9a', '#62628e'], name: 'a way between the trees', desc: 'A gap in the trees where the grass is trodden flat.', onStep: (z) => leave(z, side) });
  const WOOD_LEGEND = {
    Y: { tile: 'T', glyph: '♣', color: ['#3a3a6a', '#34346a', '#40406e', '#2e2e5e'], name: 'a tree', desc: 'A tree with dark blue leaves, just like all the other trees round here.' },
    ',': { tile: '.', glyphs: ',.\'.', color: ['#5a5a8a', '#545484'], name: 'grass', desc: 'Long grass, wet with dew.' },
    b: { tile: '.', glyph: '♣', color: ['#8a8ae8', '#9a8ae0'], name: 'bluebells', desc: 'Bluebells, all facing the pink side of the sky. They look just like the last ones you passed.' },
    f: { tile: '"', glyph: '"', color: ['#4e6a7a', '#466272'], name: 'ferns', desc: 'Ferns up to your knees.' },
    o: { tile: '^', glyph: 'o', color: ['#6a5a4a'], name: 'a stump', desc: 'An old tree stump.' },
    N: GAP_TILE('n'), E: GAP_TILE('e'), S: GAP_TILE('s'), W: GAP_TILE('w'),
  };
  T.WOODS.forEach((id, k) => G.registerZone(Object.assign({
    id, name: 'the twilight wood', scale: 3, map: clearingMap(k), legend: WOOD_LEGEND, entities: [],
    spawn: ARRIVE.s, entries: { n: ARRIVE.n, e: ARRIVE.e, s: ARRIVE.s, w: ARRIVE.w },
    respawn: { zone: 'tw_back', x: GATE_ARRIVE.x, y: GATE_ARRIVE.y + 1 },
    onEnter(z) {
      G.discover('n_twwood'); stoneCheck();
      // a save made mid-walk in a clearing that has since changed size loads at the zone's spawn (the south side): put
      // it at the side it came in by, so the way back is where it looks (design review 2026-12-19, wood3)
      const d = back(), p = z.player, b = d.back || TW.ENTRY_BACK;
      if ((d.path || []).length && b !== 's' && p.x === ARRIVE.s.x && p.y === ARRIVE.s.y) { console.log('[wood] mid-walk load at the spawn: moved to the', b, 'side it came in by'); W.teleport(ARRIVE[b].x, ARRIVE[b].y); }
    },
  }, LIGHT)));

  // ---------------------------------------------------------------- going somewhere
  // the side you leave by, from a wood clearing or the roost
  function leave(z, side) {
    const d = back();
    if (z.id === 'tw_roostway' || z.id === 'tw_roost') return out(z, 'back');   // their gaps go back the way you came, out to the gate
    // the clearing a square walk brought you back to: every way out of it goes to the gate
    if (d.square) { d.square = false; return out(z, 'square'); }
    const path = d.path || [], bk = d.back || TW.ENTRY_BACK;
    let r = TW.step(seed(), path, bk, side);
    if (r.to !== 'out' && r.to !== 'wood' && r.to !== 'roost' && (!PLACE_AT[r.to] || (SHUT[r.to] && SHUT[r.to]()))) r = { to: 'out', why: 'lost', path: r.path };   // the way to a place that isn't built yet, or isn't open, is only a wrong turning
    console.log('[wood] left', z.id, 'by', side, 'step', path.length + 1, '->', r.to, r.why || '');
    // outs: every trip out; lostOuts: only the ones after four clearings (what Oswin's 'four clearings' line is about)
    if (r.to === 'out') {
      d.outs = (d.outs || 0) + 1;
      if (r.why === 'lost') {
        d.lostOuts = (d.lostOuts || 0) + 1;
        if (stoneOpen()) {
          const sc = TW.score(code('roost'), r.path);
          d.guesses = (d.guesses || []).concat([{ guess: r.path, right: sc.right, near: sc.near }]);
          console.log('[wood] counting stone: guess', d.guesses.length, 'of', CT.guesses, '->', sc.right, 'white', sc.near, 'grey');
          // the last row spent: the wood gives up on you, and puts you at the roost (owner: "ten guesses before it just drops you into the place")
          if (d.guesses.length >= CT.guesses) { d.dropped = true; d.path = []; d.back = TW.ENTRY_BACK; console.log('[wood] counting stone: out of rows, the wood drops you at the roost'); d.cameIn = 'dropped'; return W.goto('tw_roostway', WAY.arrive.x, WAY.arrive.y); }
        }
        // walked in a square: the clearing you come to is the one you started in (the clearings go round in fours), its
        // fog left as you saw it. Before the punt, so a square always works.
        if (TW.isSquare(r.path)) {
          d.square = true; d.path = []; d.back = TW.OPP[side];
          console.log('[wood] a square walk: back in the first clearing');
          return W.goto(TW.nextWood(z.id), ARRIVE[d.back].x, ARRIVE[d.back].y);
        }
        const to = TW.punt(G.twilight.roll(), G.twilight.roll(), found, !!G.flag('twnagaDead'), (p) => !!(G.realm.PLACES[p] || {}).lost);
        if (to) return arriveAt(to, 'punt');
      }
      return out(z, r.why);
    }
    d.path = r.path;
    if (r.to === 'wood') {
      d.back = r.back;
      const next = TW.nextWood(z.id);
      forget(next);
      W.goto(next, ARRIVE[r.back].x, ARRIVE[r.back].y);
      return;
    }
    if (r.to !== 'roost') return arriveAt(r.to, 'walked');
    // the roost, walked to while the stone was still counting: solved
    if (stoneOpen()) { d.solved = true; console.log('[wood] counting stone: solved in', (d.guesses || []).length + 1, 'walks'); }
    W.goto('tw_roostway', WAY.arrive.x, WAY.arrive.y);
  }
  // wipe a clearing's fog memory so it looks unvisited (docs/wiki/43-twilight-wood.md: never looks visited)
  function forget(id) { const zm = G.state.zoneMemory; if (id && zm && zm[id]) delete zm[id].seen; }
  function out(z, why) {
    const d = back(); d.path = []; d.back = TW.ENTRY_BACK;
    console.log('[wood] out to the back gate (' + why + '); trips out so far', d.outs || 0);
    W.goto('tw_back', GATE_ARRIVE.x, GATE_ARRIVE.y);
    d.cameOut = why;   // tw_back's onEnter says so
  }

  // ---------------------------------------------------------------- the back gate
  // Scale 3, 204 x 84 cells (68 x 28 world units; wood3 2026-12-19: was 132 x 48, inside one view). The house's back
  // wall on the west with the back door; the hedge along the north with the gate in it; a flagstone path between them;
  // the old vegetable patch, an orchard of dead fruit trees, a pond, and off the path, south-east, the tool shed.
  const BW = 204, BH = 84;
  const GATE = { x0: 100, x1: 104, y: 4 };
  const BACK_DOOR = { x: 0, y0: 40, y1: 42 };
  const SHED = { x0: 156, y0: 54, x1: 180, y1: 70, door: { y0: 61, y1: 63 } };
  const backMap = (() => {
    const K = G.mapkit.grid(BW, BH, 'Y', 9007);
    K.rect(1, 5, BW - 2, BH - 2, ',');
    // a ragged wood edge along the east, south and the corners, so the garden doesn't read as a box
    for (let i = 0; i < 40; i++) { const side = K.r(); const x = side < 0.5 ? BW - 2 - K.r() * 4 : 6 + K.r() * (BW - 12), y = side < 0.5 ? 6 + K.r() * (BH - 12) : BH - 2 - K.r() * 3; K.disc(x, y, 2 + K.r() * 5, 1.5 + K.r() * 2.5, 'Y'); }
    K.rect(1, 4, BW - 2, 4, 'h');                         // the hedge along the top, with the gate in it
    K.rect(GATE.x0, GATE.y, GATE.x1, GATE.y, 'G');
    K.rect(GATE.x0, 0, GATE.x1, 3, 'Y');
    K.rect(0, BACK_DOOR.y0 - 14, 6, BACK_DOOR.y1 + 14, '#');  // the house's back wall
    K.rect(0, BACK_DOOR.y0, 6, BACK_DOOR.y1, ':');
    K.walk(7, 41, GATE_ARRIVE.x, GATE_ARRIVE.y + 2, { ch: ':', width: 3, wiggle: 0.3 });
    K.rect(GATE_ARRIVE.x - 3, GATE.y + 1, GATE_ARRIVE.x + 3, GATE.y + 4, ':');   // flagstones in front of the gate
    // the old vegetable patch (a low wall round it), south of the path
    K.rect(24, 56, 66, 74, 'g'); K.rect(25, 57, 65, 73, 'v'); K.rect(44, 56, 46, 56, ',');
    // the orchard: dead fruit trees in rough rows, north-east of the path
    for (let y = 14; y <= 40; y += 7) for (let x = 124; x <= 190; x += 9) { const jx = Math.round(K.r() * 3 - 1.5), jy = Math.round(K.r() * 2 - 1); if (K.get(x + jx, y + jy) === ',') K.set(x + jx, y + jy, 'a'); }
    // the pond, south of the middle
    K.disc(110, 66, 13, 5.5, '~'); K.disc(104, 64, 6, 3, '~'); K.disc(110, 66, 15, 7, 'r', (c) => c === ',');
    K.disc(110, 66, 13, 5.5, '~'); K.disc(104, 64, 6, 3, '~');
    // the tool shed: plank walls, a floor, a rack of tools along the back, a door in the west wall
    K.rect(SHED.x0, SHED.y0, SHED.x1, SHED.y1, 'w'); K.rect(SHED.x0 + 1, SHED.y0 + 1, SHED.x1 - 1, SHED.y1 - 1, '_');
    K.rect(SHED.x0 + 3, SHED.y0 + 1, SHED.x1 - 3, SHED.y0 + 1, 't');
    K.rect(SHED.x0, SHED.door.y0, SHED.x0, SHED.door.y1, '_');
    K.walk(SHED.x0 - 1, 62, 130, 30, { ch: ':', width: 2, wiggle: 0.4, keep: (c) => c === '~' || c === 'r' });   // a trodden way to it, off the main path
    for (let i = 0; i < 420; i++) { const x = 8 + Math.floor(K.r() * (BW - 12)), y = 6 + Math.floor(K.r() * (BH - 9)); if (K.get(x, y) === ',') K.set(x, y, K.r() < 0.5 ? 'f' : 'b'); }
    // the cart track off to the weighing yard (far/hedges-yard.js), last of all so that nothing above moves. Shut with a hurdle until the naga's dead
    K.walk(143, 46, 198, 47, { ch: ':', width: 3, wiggle: 0.35 }); K.rect(196, 46, BW - 2, 48, ':'); K.rect(BW - 1, 46, BW - 1, 48, 'C');
    return K.rows();
  })();
  G.registerZone(Object.assign({
    id: 'tw_back', name: 'the back gate', scale: 3, map: backMap,
    spawn: GATE_ARRIVE, entries: { house: { x: 8, y: 41 }, gate: GATE_ARRIVE },
    respawn: { zone: 'tw_back', x: GATE_ARRIVE.x, y: GATE_ARRIVE.y + 1 },   // a death in the realm wakes you here, by the zone def (never the global point)
    legend: {
      Y: WOOD_LEGEND.Y, ',': WOOD_LEGEND[','], b: WOOD_LEGEND.b, f: WOOD_LEGEND.f,
      '#': { tile: '#', color: ['#6a5a50', '#5e5046'], name: 'the house', desc: 'The back wall of the clerk\'s house, under a coat of ivy.' },
      ':': { tile: ':', color: ['#8a7a6a'], name: 'a path', desc: 'A path of mossy flat stones.' },
      h: { tile: 'T', glyph: '▒', color: ['#3a5a4a', '#34524a'], name: 'a hedge', desc: 'A tall, overgrown hedge. The wood starts on the other side of it.' },
      G: { tile: ':', glyph: '╫', color: ['#9a8a70'], name: 'the back gate', desc: 'A wooden gate in the hedge, leading into the wood.', onStep: () => intoWood() },
      C: { tile: ':', glyph: '·', color: ['#8a7a6a'], name: 'a cart track', desc: 'A cart track along the outside of the wood.', onStep: () => G.farground.toYard('hedges', 'track') },
      g: { tile: '.', glyph: '▫', color: ['#6a5a4a'], name: 'a garden wall', desc: 'A knee-high wall round what used to be a vegetable patch.', solid: true, low: true },
      v: { tile: '.', glyphs: '¥†', color: ['#5a7a5a', '#4e6e50'], name: 'old vegetables', desc: 'Leeks and beans that went to seed a long time ago and kept going.' },
      // planks with gaps (solid, see-through), so the shed doesn't throw a hard black wedge through its door
      w: { tile: '^', glyph: '▥', color: ['#6a5640', '#5e4c38'], name: 'the tool shed', desc: 'An old tool shed, leaning a little. The door has come off its top hinge, and you can see in through the gaps between the planks.' },
      _: { tile: '_', color: ['#4a3e34'], name: 'the shed floor', desc: 'Packed earth, with sawdust on it.' },
      a: { tile: 'T', glyph: '¥', color: ['#6a5a5a', '#5e5050'], name: 'a dead apple tree', desc: 'A dead apple tree. There are still a few black, shrivelled apples on it.' },
      '~': { tile: '~', color: ['#4a4a7a', '#52528a', '#44446e'], name: 'the pond', desc: 'A round, still pond. You can see the sky in it, pink at one end and blue at the other.' },
      r: { tile: '"', glyph: '"', color: ['#5a7a6a', '#4e6e60'], name: 'reeds', desc: 'Reeds round the pond, taller than you.' },
      t: { tile: '^', glyph: '╡', color: ['#8a8070'], name: 'a rack of tools', desc: 'Rakes, a hoe, shears and a spade hanging on pegs, all rusted orange.' },
    },
    entities: [
      ...[0, 1, 2].map((k) => ({ kind: 'exit', id: 'twback_to_house' + (k === 1 ? '_2' : k ? '_3' : ''), x: 0, y: BACK_DOOR.y0 + k, to: 'tw_oswin', at: 'back', glyph: '+', color: '#b08a5a', name: 'the back door' })),
      { kind: 'chest', id: 'tw_shedbox', x: SHED.x1 - 3, y: SHED.y0 + 4, glyph: '▣', color: '#b08a5a', name: 'a tool chest', text: 'You lift the lid of the old tool chest.', emptyText: 'The tool chest is empty now.',
        fireflies: 120000, items: [{ id: 'twbark', q: 1 }, { id: 'gloambeetle', q: 4 }] },
      // the counting stone, right where the wood puts you out
      // a wide pale slab (owner 2026-12-20: a one-cell grey ▒ read as grass, they never saw it), right beside the flagstones
      { kind: 'thing', id: 'tw_countstone', x: GATE_ARRIVE.x + 5, y: GATE_ARRIVE.y + 1, glyph: '▓', color: '#d8d4e8', sprite: ['▄▄▄▄', '▀▀▀▀'], spriteAnchor: { x: 0, y: 0 }, footprint: true, footprintBox: true, name: 'the stone by the gate', verb: 'look at it',
        desc: 'A flat stone beside the gate, with pebbles on it.', onBump: () => { console.log('[wood] read the counting stone'); G.ui.say('the stone by the gate', stoneText()); } },
    ],
    onEnter(z) {
      G.discover('n_twwood');
      stoneCheck();   // settles once, before this save can reach the roost: only a save that already had is 'old'
      const d = back();
      if (d.cameOut) {
        const newRow = stoneOpen() && (d.guesses || []).length && d.seenRows !== d.guesses.length;   // not after a drop: the stone shows the way then
        W.log(d.cameOut === 'square' ? 'The trees thin out, and you come out at the back gate of the clerk\'s house.' : d.cameOut === 'back' ? 'You go back the way you came, and come out at the back gate of the clerk\'s house.' : 'You were sure you were going the other way, but the trees thin out, and you come out at the back gate of the clerk\'s house.', 'muted');
        if (newRow) { W.log(d.seenRows ? 'There\'s a new row of pebbles on the stone by the gate.' : 'There\'s a row of pebbles on the flat stone beside the gate, and it wasn\'t there before.', 'c-ff'); d.seenRows = d.guesses.length; }
        d.cameOut = null;
      }
      // the first time here at all, point at the stone (owner 2026-12-20: nothing drew the eye to it before a lost walk)
      if (!d.stoneTold && stoneOpen()) { d.stoneTold = true; W.log('There\'s a big, pale, flat stone beside the gate, worn smooth on top.', 'c-ff'); }
    },
  }, LIGHT));
  // through the gate: a fresh walk (the code resets on entry)
  function intoWood() {
    const d = back(); seed();
    d.path = []; d.back = TW.ENTRY_BACK; d.square = false;
    const first = T.WOODS[(d.trips = (d.trips || 0) + 1) % T.WOODS.length];
    console.log('[wood] through the gate, trip', d.trips, 'into', first);
    forget(first);
    W.goto(first, ARRIVE.s.x, ARRIVE.s.y);
  }

  // ---------------------------------------------------------------- the raven's roost (map; the fight is below)
  // Scale 3 (docs/wiki/43 "Scale 3: the rest of the realm", design review): 111 x 27 cells, so the camera (which clamps to
  // the map) shows the whole roost at the owner's window (113 x 27). The arena is an ellipse round the stone; the five
  // dead trees stand on a wide, shallow ring (42 x 7 cells) so most dives run across the screen. The way out is at the
  // end of a corridor four units long going west, out of reach of any knock in the arena.
  const RW = 111, RH = 27;
  const ROOST_ARRIVE = { x: 3, y: 13 };
  const STONE = { x: 60, y: 13 };
  const PERCHES = [0, 1, 2, 3, 4].map((k) => { const a = -Math.PI / 2 + (k / 5) * Math.PI * 2; return { x: STONE.x + Math.round(42 * Math.cos(a)), y: STONE.y + Math.round(7 * Math.sin(a)) }; });
  const roostMap = (() => {
    const K = G.mapkit.grid(RW, RH, 'Y', 9333);
    K.disc(STONE.x, STONE.y, 48, 11.6, ',');
    K.rect(0, 12, 14, 14, ',');   // the corridor in from the wood
    for (let i = 0; i < 90; i++) { const x = 15 + Math.floor(K.r() * (RW - 18)), y = 2 + Math.floor(K.r() * (RH - 4)); if (K.get(x, y) === ',' && Math.hypot((x - STONE.x) / 9, (y - STONE.y) / 3) > 1) K.set(x, y, K.r() < 0.6 ? 'k' : 'f'); }
    K.rect(STONE.x - 2, STONE.y - 1, STONE.x + 2, STONE.y + 1, 'O');
    for (let y = 12; y <= 14; y++) K.set(0, y, 'W');
    K.set(ROOST_ARRIVE.x, ROOST_ARRIVE.y, ',');
    // each tree and the top of it where the raven sits: open grass (the tree is an entity)
    for (const p of PERCHES) K.rect(p.x - 3, p.y - 5, p.x + 3, p.y + 1, ',');
    return K.rows();
  })();
  // ---------------------------------------------------------------- the way to the roost (tw_roostway)
  // wood3 2026-12-19 (design review 1): the roost's ring must stay one view (the camera follows you in a bigger map and
  // the far perches go off screen), so the room is here, in front of it. 180 x 66 cells: walking the way (or being
  // dropped) puts you at its west gap; a trodden way winds east through a darker wood to the ring's corridor. The
  // raven's nest sits in a side glade off the way. Its west gap goes back out to the gate.
  const YW = 180, YH = 66;
  const WAY = { arrive: { x: 12, y: 33 },   // well in from its west gap: a player still holding the last step's key (often west) must not walk straight back out (blind playtest 2026-12-19)
                nest: { x: 120, y: 12 } };
  const wayMap = (() => {
    const K = G.mapkit.grid(YW, YH, 'Y', 9411);
    const p = K.walk(2, 33, YW - 3, 33, { ch: 'p', width: 2, wiggle: 0.55 });
    // the wood along the way opens out here and there, wider round the way's bends
    for (let i = 0; i < p.length; i += 6) { const c = p[i]; K.disc(c.x, c.y, 4 + K.r() * 5, 2 + K.r() * 3, ',', (ch) => ch === 'Y'); }
    for (let i = 0; i < 7; i++) { const c = p[Math.floor(K.r() * p.length)]; K.disc(c.x + (K.r() - 0.5) * 30, c.y + (K.r() - 0.5) * 24, 8 + K.r() * 8, 4 + K.r() * 3, ',', (ch) => ch === 'Y'); }
    // the side glade with the nest, and a way to it
    K.disc(WAY.nest.x, WAY.nest.y + 2, 10, 4.5, ',');
    const near = p.reduce((b, c) => (Math.hypot(c.x - WAY.nest.x, c.y - WAY.nest.y) < Math.hypot(b.x - WAY.nest.x, b.y - WAY.nest.y) ? c : b), p[0]);
    K.walk(near.x, near.y, WAY.nest.x, WAY.nest.y + 3, { ch: ',', width: 2, wiggle: 0.4, keep: (c) => c === 'p' });
    for (let i = 0; i < 360; i++) { const x = 3 + Math.floor(K.r() * (YW - 6)), y = 3 + Math.floor(K.r() * (YH - 6)); if (K.get(x, y) === ',') K.set(x, y, K.r() < 0.35 ? 'k' : K.r() < 0.6 ? 'f' : 'd'); }
    for (let x = 0; x < K.w; x++) { K.set(x, 0, 'Y'); K.set(x, K.h - 1, 'Y'); } for (let y = 0; y < K.h; y++) { K.set(0, y, 'Y'); K.set(K.w - 1, y, 'Y'); }   // a closed border; the gaps go in after
    K.rect(0, 31, WAY.arrive.x + 2, 35, 'p'); K.rect(YW - 2, 31, YW - 1, 35, 'p');   // an open way in from the west gap to where you arrive
    for (let y = 31; y <= 35; y++) { K.set(0, y, 'W'); K.set(YW - 1, y, 'E'); }
    K.set(WAY.nest.x, WAY.nest.y, ',');
    return K.rows();
  })();
  G.registerZone(Object.assign({
    id: 'tw_roostway', name: 'the twilight wood', scale: 3, map: wayMap,
    spawn: WAY.arrive, entries: { wood: WAY.arrive },
    respawn: { zone: 'tw_back', x: GATE_ARRIVE.x, y: GATE_ARRIVE.y + 1 },
    legend: {
      Y: WOOD_LEGEND.Y, ',': WOOD_LEGEND[','], f: WOOD_LEGEND.f,
      p: { tile: '.', glyph: '·', color: ['#6a5a7a', '#62546e'], name: 'a trodden way', desc: 'A line of flattened grass where something big often comes this way. There are black feathers in it.' },
      k: { tile: '.', glyph: '¸', color: ['#4a4a5a'], name: 'feathers', desc: 'Black feathers and little bones in the grass.' },
      d: { tile: 'T', glyph: '♠', color: ['#3a3048', '#342a42'], name: 'a dead tree', desc: 'A bare, dead tree. The bark is peeling off in strips.' },
      W: Object.assign({}, GAP_TILE('w'), { name: 'the way back', onStep: (z) => leave(z, 'w') }),
      E: { tile: ':', glyph: '·', color: ['#7a6a8a'], name: 'the way on', desc: 'The trodden way goes on between two dead trees.', onStep: () => W.goto('tw_roost', ROOST_ARRIVE.x, ROOST_ARRIVE.y) },
    },
    entities: [
      // the raven's nest: only for a save that walked the way itself (or found the roost before the stone existed)
      { kind: 'chest', id: 'tw_ravennest', x: WAY.nest.x, y: WAY.nest.y, glyph: '◙', color: '#8a7a9a', name: 'a nest of sticks', when: nestOpen,
        text: 'A big, untidy nest wedged in the roots, full of things the raven has stolen.', emptyText: 'The nest is empty now.',
        fireflies: CT.nest.fireflies, items: [{ id: 'gloambeetle', q: CT.nest.beetles }, { id: 'twbroth', q: CT.nest.broth }] },
    ],
    onEnter(z) {
      G.discover('n_twwood'); stoneCheck();
      const bk = back();
      if (bk.cameIn === 'dropped') { bk.cameIn = null; W.log('You walk for ages through the same trees, and then all at once the wood changes, and you\'re somewhere you haven\'t been before.', 'muted'); }
      else if (z.player.x === WAY.arrive.x && z.player.y === WAY.arrive.y) W.log(z.data.told ? 'The trees thin out and turn dead and black, and you\'re on the raven\'s way again.' : 'This isn\'t a clearing you\'ve seen before. The trees are all dead and black, and the grass is trodden flat in a line going east, with black feathers in it.', 'c-ff');
      z.data.told = true;
    },
  }, LIGHT));

  // ---------------------------------------------------------------- the raven (docs/wiki/43-twilight-wood.md "The raven")
  // A thief that dives at you from the dead trees. Up in a tree or in the air nothing touches it; down on the grass
  // everything does. A dive steals from the jar. It lands where its dive ends: it
  // shakes itself for a moment, or, when a lit tree is close to where it lands, the light dazzles it and it crashes.
  const RV = T.RAVEN, TR = T.TREE;
  // A tell outlasts its blow by PAD s: the blow is resolved on the creature's own timer, which can run a frame after the
  // engine has cleared a tell of the same length (the fight bot walked back into a vanished tell and was hit).
  const PAD = 0.15;
  const RAV = { perch: ['(R)'], up: ['\\R/'], ground: ['vRv'], crash: ['_R_'], peck: ['vR,'], shake: ['<R>'] };
  // scale 3: five wide and three tall, the same box in every pose (anchor its middle)
  const RAV_BIG = {
    perch: [' ,^, ', '((R))', ' " " '], up: ['\\   /', ' \\R/ ', '  v  '], ground: [' ,^, ', '<(R)>', ' / \\ '],
    crash: [' x x ', '_(R)_', ' ^ ^ '], peck: [' ,^, ', '<(R)v', ' / \\ '], shake: ['\\,^,/', '<(R)>', '/ " \\'],
  };
  const big = () => W.scale() >= 3;
  const HW = () => (big() ? 2 : 0), HH = () => (big() ? 1 : 0);   // half its body, across and down
  // cells from p to the nearest cell of its body (Chebyshev); 0 inside it
  const rdist = (e, p) => Math.max(Math.max(0, Math.abs(p.x - e.x) - HW()), Math.max(0, Math.abs(p.y - e.y) - HH()));
  const inBody = (c, p) => Math.abs(p.x - c.x) <= HW() && Math.abs(p.y - c.y) <= HH();   // p within a body with its middle at c
  // it sits in the top of the tree: its body just above the tree's two rows (the roost is scale 3; the raven's own
  // entity is placed at load, before any zone sets the scale, so this can't ask W.scale())
  const spot = (i) => ({ x: PERCHES[i].x, y: PERCHES[i].y - 3 });
  // a hit from the raven that knocks you: the roost's way out ignores arrivals by knock (design review 2026-12-19)
  function ravenHurt(z, n, src, opts) { z.knocking = true; try { W.hurtPlayer(n, src, opts); } finally { z.knocking = false; } }
  function line(a, b) {   // the cells from a to b (Bresenham), without a
    const out = []; let x = a.x, y = a.y; const dx = Math.abs(b.x - x), dy = -Math.abs(b.y - y), sx = Math.sign(b.x - x), sy = Math.sign(b.y - y); let err = dx + dy;
    while (x !== b.x || y !== b.y) { const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; } out.push({ x, y }); }
    return out;
  }
  const trees = (z) => PERCHES.map((_, i) => z.find('tw_perch' + i));
  const isLit = (t, z) => !!(t && t.litUntil > z.t);
  const sitting = (e) => !!e && !e.dead && (e.st === 'perch' || e.st === 'tell' || e.st === 'shed') ? e.at : -1;
  function setLit(t, z, on) {
    t.litUntil = on ? z.t + TR.lit : 0;
    t.light = on ? W.light({ radius: TR.radius, color: '#ffd860', intensity: 1.1, flicker: 0.2 }) : null;
    t.color = on ? '#f0d070' : '#7a6a7a'; t._rgb = W.rgb(t.color); z.invalidate();
  }
  function ravPose(e, k) {
    if (big()) { e.sprite = RAV_BIG[k]; e.spriteAnchor = { x: 2, y: 1 }; e.footprint = true; e.footprintBox = true; return; }
    e.sprite = RAV[k]; e.spriteAnchor = { x: 1, y: 0 };
  }
  function ground(e, on) { e.grounded = on; e.solid = on; }
  // fireflies out of the jar into what it carries (its hoard); dazing or killing it drops the lot (W.steal, engine H6)
  function rob(e, z, frac) {
    const n = Math.max(RV.stealMin, Math.min(RV.stealMax, Math.round(G.ff() * frac)));
    if (!e.carrying) { if (W.steal(e, { fireflies: n, glow: '#f4d35e' })) console.log('[twilight] raven stole', e.carrying.fireflies); return; }
    if (e.carrying.fireflies == null) return;
    const m = Math.min(n, G.ff()); if (!(m > 0)) return;
    G.spend(m); e.carrying.fireflies += m; z.float(e.x, e.y, '-' + m, '#f4d35e', 0.9);
    W.log('The raven snatches ' + m + ' more fireflies out of the jar.', 'c-bad');
    console.log('[twilight] raven stole', m, 'more; carrying', e.carrying.fireflies);
  }
  G.registerEnemy({ id: 'twraven', dayOk: true, name: 'twilight raven', glyph: 'R', color: '#6a5a9a', hp: RV.hp, atk: 0, def: RV.def, speed: 1, sight: 60,
    boss: true, flies: true, drops: { fireflies: RV.ff },   // music: boss-twilight-raven, then boss (MUSIC.md)
    desc: 'A raven the size of a dog, with eyes the colour of the sunset. It can\'t take its eyes off your jar.',
    // only on the ground: up a tree it is out of reach, and in the air it is too quick for a spark or a thrown thing
    // (the bot measure, tools/twilight-fights.js: hit in the air, sparking it beat the fight from range for nothing)
    onDamage: (e, amount, opts, z) => {
      if (e.grounded) {
        // from further than RV.near, sparks and thrown things skitter off its wings: on the ground you have to come in
        const far = rdist(e, z.player) > W.S(RV.near);
        if (far && !(opts && opts.src === 'melee')) { z.float(e.x, e.y, '~', '#8c86a8', 0.5); W.logOnce('twraven:wings', 'The raven hunches its wings round itself, and your spell skitters off its feathers.', 'muted'); return 0; }
        return amount;
      }
      if (sitting(e) >= 0) { if (!e.toldUp) { e.toldUp = true; W.log('The raven is up in the branches, where you can\'t reach it.', 'muted'); } return 0; }
      z.float(e.x, e.y, '~', '#8c86a8', 0.5); W.logOnce('twraven:air', 'The raven is too quick for you in the air.', 'muted');
      return 0;
    },
    onDeath: (e, z) => {
      clearTells(e, z);
      G.setFlag('twravenDead'); G.give('ravenfeather', 1); G.discover('n_twraven');
      console.log('[twilight] raven dead; feather given');
      W.log('The raven drops in the grass and lies still. You pick up one long feather that has come loose.', 'c-good');
    },
    ai: ravenAi });
  // the lane of a dive: from it, through your cell, on past you by RV.past, cut short by walls and trees
  // A creature's own warning tells (all display only: the blow is dealt by its AI), so it can take them down
  // when the blow is called off (a daze) or it falls: a tell left up after its blow is gone misleads (playtests).
  function tellOf(e, z, cells, delay, fn, color, opts) {
    // never over the creature's own body: you can't stand there, and the mark hid it (blind playtest: the captain's
    // sweep band covered the captain)
    const off = e && W.occupies ? cells.filter((c) => !W.occupies(e, c.x, c.y)) : cells;
    const tg = z.telegraph(off.length ? off : cells, delay, fn, color, opts);
    tg.owner = e; e._tgs = (e._tgs || []).filter((t) => z.telegraphs.includes(t)); e._tgs.push(tg); return tg;
  }
  // Each frame: take down warnings whose creature is dazed, fallen into bones or gone (a daze can come from the
  // flash, a bell or eyespots, all in the engine, so this checks the owner rather than hooking each).
  // A warning with `follow(z)` is redrawn each frame from what is still to come (an arrow's lane ahead of the arrow, a
  // charge's path ahead of the charger), and taken down when that returns nothing: a mark ends when its blow has passed
  // (owner 2026-12-19: "the warning signals ... persist even after firing ... have the danger signal fade quicker").
  function sweepTells(z) {
    for (let i = z.telegraphs.length - 1; i >= 0; i--) {
      const t = z.telegraphs[i], o = t.owner;
      if (o && (o.stun > 0 || o.dead || o.pile || !z.entities.includes(o))) { z.telegraphs.splice(i, 1); continue; }
      if (t.follow) { const c = t.follow(z); if (c == null) continue; if (!c.length) z.telegraphs.splice(i, 1); else t.cells = c; }
    }
  }
  function clearTells(e, z) {
    if (!e._tgs || !e._tgs.length) return;
    for (const t of e._tgs) { const i = z.telegraphs.indexOf(t); if (i >= 0) z.telegraphs.splice(i, 1); }
    e._tgs = [];
  }
  function diveLane(e, z) {
    const p = z.player, dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, k = W.S(RV.past) / d;
    const far = { x: Math.round(p.x + dx * k), y: Math.round(p.y + dy * k) }, ts = trees(z), out = [];
    // the tree it dives out of never stops it (at scale 3 its body takes several cells to clear its own tree)
    const own = e.at >= 0 ? ts[e.at] : null;
    const treeAt = (x, y) => ts.some((t) => t && t !== own && (W.occupies ? W.occupies(t, x, y) : t.x === x && t.y === y));
    for (const c of line({ x: e.x, y: e.y }, far)) {
      // its whole body must fit (scale 3: a 5 x 3 box): the map's edge, a wall and any tree but its own end the lane
      let fits = true;
      for (let y = c.y - HH(); y <= c.y + HH() && fits; y++) for (let x = c.x - HW(); x <= c.x + HW(); x++) {
        if (x < 1 || y < 1 || x >= z.w - 1 || y >= z.h - 1 || z.tileSolid(x, y) || treeAt(x, y)) { fits = false; break; }
      }
      if (!fits) break;
      out.push(c);
    }
    return out;
  }
  // the cells its body sweeps down a lane (what the lane's tell marks)
  function sweep(path, z) {
    const seen = new Set(), out = [];
    for (const c of path) for (let y = c.y - HH(); y <= c.y + HH(); y++) for (let x = c.x - HW(); x <= c.x + HW(); x++) { const k = x + ',' + y; if (!seen.has(k) && z.inside(x, y)) { seen.add(k); out.push({ x, y }); } }
    return out;
  }
  function tell(e, z) {
    e.path = diveLane(e, z); e.st = 'tell'; e.t = RV.tell; ravPose(e, 'up');
    z.float(e.x, e.y, 'CRUK', '#c8b0ff');
    // the lane goes when the dive starts (owner 2026-12-19: marks only while winding up)
    const tg = tellOf(e, z, sweep(e.path, z), RV.tell + PAD, () => {}, '#d8cfa8', { style: 'lane' });
    tg.follow = () => (e.st === 'tell' ? null : []);
  }
  // up to a perch: the nearest dark tree (none: the lit one with least light left, which its landing puts out); in
  // phase 2 by way of the lit tree with least light left, which it eats
  function rise(e, z) {
    const ts = trees(z), dist = (i) => Math.hypot(spot(i).x - e.x, spot(i).y - e.y);
    const dark = ts.map((t, i) => i).filter((i) => !isLit(ts[i], z)).sort((a, b) => dist(a) - dist(b));
    const lit = ts.map((t, i) => i).filter((i) => isLit(ts[i], z)).sort((a, b) => ts[a].litUntil - ts[b].litUntil);
    const to = dark.length ? dark[0] : lit[0];
    e.eat = e.p2 && dark.length && lit.length ? lit[0] : -1;
    e.path = e.eat >= 0 ? line({ x: e.x, y: e.y }, spot(e.eat)).concat(line(spot(e.eat), spot(to))) : line({ x: e.x, y: e.y }, spot(to));
    e.destTree = to; e.st = 'rise'; e.flyT = 0; ground(e, false); ravPose(e, 'up');
    console.log('[twilight] raven rises to tree', to, e.eat >= 0 ? '(eating tree ' + e.eat + ')' : '');
  }
  // along e.path at RV.fly; fn(cell) for each cell; true when the path is done
  function fly(e, z, dt, fn) {
    e.flyT += dt * W.S(RV.fly);
    while (e.flyT >= 1 && e.path.length) { e.flyT -= 1; const c = e.path.shift(), pr = { x: e.x, y: e.y }; (e.trail = e.trail || []).push(pr); e.x = c.x; e.y = c.y; if (fn) fn(c, pr); }
    return !e.path.length;
  }
  function ravenAi(e, z, dt) {
    const p = z.player;
    e.atkCd = 99; e.engaged = true;
    if (!e.st) { e.st = 'perch'; e.at = 0; e.t = 2; e.n = 0; ravPose(e, 'perch'); ground(e, false); e.solid = true; }
    // a daze (the flash, a bell) stops the AI; a tell it slept through is shown again rather than flying blind
    // a daze in a dive or a wing beat ends it there (its tell has gone): it drops in the grass, or just rises
    if (e._aiT != null && z.t - e._aiT > 0.2) {
      if (e.st === 'tell') { console.log('[twilight] raven tell re-shown after a daze'); tell(e, z); }
      else if (e.st === 'dive') { e.path = []; clearTells(e, z); console.log('[twilight] daze ended a dive'); }
      else if (e.st === 'flap') { e._aiT = z.t; clearTells(e, z); console.log('[twilight] daze ended a wing beat'); return rise(e, z); }
    }
    e._aiT = z.t;
    const ts = trees(z);
    for (const t of ts) if (t && t.litUntil && t.litUntil <= z.t) setLit(t, z, false);   // a tree's fireflies go home
    if (e.st === 'turn') { e.t -= dt; if (e.t <= 0) rise(e, z); return; }
    if (e.st === 'perch') {
      e.t -= dt; if (e.t > 0) return;
      e.n++;
      if (e.p2 && e.n % 2 === 0) {   // phase 2: it shakes down feathers instead of diving
        e.st = 'shed'; e.t = RV.featherT + 0.3; ravPose(e, 'shake'); z.float(e.x, e.y, 'KRRR', '#c8b0ff');
        const R = W.S(RV.featherSpread);
        for (let i = 0; i < RV.feathers; i++) {
          // the others scatter round you, onto open grass (a few tries: never into the trees round the roost)
          let to = { x: p.x, y: p.y };
          for (let k = 0; i > 0 && k < 8; k++) { const c = { x: p.x + Math.round((Math.random() * 2 - 1) * R), y: p.y + Math.round((Math.random() * 2 - 1) * R) }; if (z.inside(c.x, c.y) && !z.tileSolid(c.x, c.y)) { to = c; break; } }
          // scale 3: each lands as a patch one world unit across (3 x 3), or only the one aimed at you mattered (review)
          const cells = []; for (let y = to.y - HH(); y <= to.y + HH(); y++) for (let x = to.x - (big() ? 1 : 0); x <= to.x + (big() ? 1 : 0); x++) if (z.inside(x, y) && !z.tileSolid(x, y)) cells.push({ x, y });
          W.lob(z, { x: e.x, y: e.y }, to, RV.featherT, { cells, damage: RV.feather, dark: RV.featherDark, name: 'a falling feather', glyph: '/', color: '#4a3a6a', by: e });
        }
        console.log('[twilight] raven sheds feathers');
        return;
      }
      tell(e, z);
      return;
    }
    if (e.st === 'shed') { e.t -= dt; if (e.t <= 0) { e.st = 'perch'; e.t = RV.perch2; ravPose(e, 'perch'); } return; }
    if (e.st === 'tell') { e.t -= dt; if (e.t <= 0) { e.st = 'dive'; e.flyT = 0; e.hitThis = false; e.at = -1; e.solid = false; e.trail = []; } return; }
    if (e.st === 'dive') {
      const done = fly(e, z, dt, (c, pr) => {
        if (e.hitThis || !inBody(c, z.player)) return;
        e.hitThis = true;   // knocked on along its flight
        e.trail = [];
        ravenHurt(z, Math.max(1, Math.round(W.afterDef(RV.dive) * (0.9 + Math.random() * 0.2))), 'the raven', { hit: true, by: e, knock: { dx: Math.sign(c.x - pr.x), dy: Math.sign(c.y - pr.y), n: RV.diveKnock } });
        rob(e, z, RV.steal);
        console.log('[twilight] raven dive hit');
      });
      if (!done) return;
      // a lane cut short at you (your back to a tree or the edge) ends on you: it lands back along its flight, clear of you
      while (inBody(e, p) && e.trail && e.trail.length) { const c = e.trail.pop(); e.x = c.x; e.y = c.y; }
      if (inBody(e, p)) { e.st = 'perch'; e.t = RV.perch; ravPose(e, 'perch'); return; }
      const near = ts.some((t) => isLit(t, z) && Math.hypot(t.x - e.x, t.y - e.y) <= W.S(RV.crashNear));
      ground(e, true); e.peckCd = 0.6;
      if (near) { e.st = 'crash'; e.t = RV.crash; ravPose(e, 'crash'); W.log('The light in the tree dazzles it, and the raven tumbles into the grass.', 'c-acc'); console.log('[twilight] raven crashed by a lit tree'); }
      else { e.st = 'shake'; e.t = RV.shake; ravPose(e, 'ground'); }
      return;
    }
    if (e.st === 'shake' || e.st === 'crash') {
      e.t -= dt; e.peckCd -= dt;
      if (e.act) { e.act.t -= dt; if (e.act.t <= 0) { const a = e.act; e.act = null; a.fn(); } return; }
      if (!e.p2 && e.hp <= e.maxHp / 2) {   // the turn: it rises and shrieks
        e.p2 = true; ground(e, false); e.st = 'turn'; e.t = RV.turn; ravPose(e, 'up');
        W.log('The raven flies up out of the grass and shrieks, and all the dead trees round the clearing shake.', 'c-bad');
        console.log('[twilight] raven phase 2');
        return;
      }
      if (e.t <= 0) {   // up again: it beats its wings first, hard, at anyone close
        e.st = 'flap'; e.t = RV.flapTell; ravPose(e, 'shake');
        const R = Math.round(W.S(RV.near)), cells = [];
        for (let y = e.y - R - HH(); y <= e.y + R + HH(); y++) for (let x = e.x - R - HW() - (big() ? 0 : 1); x <= e.x + R + HW() + (big() ? 0 : 1); x++) if (z.inside(x, y) && !z.tileSolid(x, y) && (big() ? rdist(e, { x, y }) <= R : true)) cells.push({ x, y });
        // a plain mark, every cell it reaches (blind playtest 2026-12-19: the shadow style barely showed on lit grass, and
        // the beat reached past the square you could see)
        tellOf(e, z, cells, RV.flapTell + PAD, () => {}, '#c8b0ff');
        e.flapCells = cells;
        return;
      }
      if (e.st === 'crash') return;   // on its back: no pecking
      // it pecks anything within RV.near: exactly where sparks get past its wings, so coming close enough to hurt
      // it with a spell is as risky as coming close enough to hit it (fight bot: sparking from 2 above it was free)
      const reach = () => rdist(e, z.player) <= W.S(RV.near);
      if (e.peckCd <= 0 && reach()) {
        e.peckCd = RV.peckEvery; ravPose(e, 'peck');
        // its reach marked while it winds up (blind playtest 2026-12-19: pecks from 'four cells away' with no mark)
        { const R = Math.round(W.S(RV.near)), cells = []; for (let y = e.y - R - HH(); y <= e.y + R + HH(); y++) for (let x = e.x - R - HW(); x <= e.x + R + HW(); x++) if (z.inside(x, y) && !z.tileSolid(x, y) && rdist(e, { x, y }) <= R) cells.push({ x, y }); tellOf(e, z, cells, RV.peckTell + PAD, () => {}, '#d8cfa8'); }
        e.act = { t: RV.peckTell, fn: () => {
          ravPose(e, 'ground'); if (e.dead) return;
          if (reach()) {
            W.hurtPlayer(Math.max(1, Math.round(W.afterDef(RV.peck) * (0.9 + Math.random() * 0.2))), 'the raven', { hit: true, by: e });
            rob(e, z, RV.peckSteal);
          }
        } };
      }
      return;
    }
    if (e.st === 'flap') {
      e.t -= dt; if (e.t > 0) return;
      if (e.flapCells.some((c) => c.x === p.x && c.y === p.y)) {
        const dx = Math.sign(p.x - e.x) || 1, dy = Math.sign(p.y - e.y);
        ravenHurt(z, Math.max(1, Math.round(W.afterDef(RV.flap) * (0.9 + Math.random() * 0.2))), 'the raven\'s wings', { hit: true, by: e, knock: { dx, dy, n: RV.flapKnock } });
        console.log('[twilight] raven flap hit');
      }
      return rise(e, z);
    }
    if (e.st === 'rise') {
      const done = fly(e, z, dt, (c) => {
        if (e.eat < 0) return;
        const t = ts[e.eat], q = spot(e.eat);
        if (c.x === q.x && c.y === q.y && isLit(t, z)) {
          setLit(t, z, false); e.hp = Math.min(e.maxHp, e.hp + RV.eatHeal); z.float(e.x, e.y, '+' + RV.eatHeal, '#7ad07a');
          W.logOnce('twraven:eat', 'The raven flies through a lit tree and swallows its light.', 'c-bad');
          console.log('[twilight] raven ate the light of tree', e.eat, 'hp', e.hp);
        }
      });
      if (!done) return;
      const t = ts[e.destTree]; if (isLit(t, z)) setLit(t, z, false);   // landing in a lit tree puts it out
      e.at = e.destTree; e.st = 'perch'; e.t = e.p2 ? RV.perch2 : RV.perch; ravPose(e, 'perch');
      e.solid = !inBody(e, p);   // sitting, it fills its spot (blows there get 'out of reach')
    }
  }
  // the dead trees: bump one to shake fireflies into its branches (not the one the raven is sitting in)
  G.registerEntityKind('twperch', {
    layer: 2, remember: true,
    // the young ravens' game (twilight-plates.js) takes the trees over once the raven is dead
    verb: (e) => (G.twilight.fledge && G.twilight.fledge.here(G.world.zone) ? G.twilight.fledge.verb(G.world.zone) : G.world.zone && isLit(e, G.world.zone) ? null : 'shake fireflies into it (' + TR.ff.toLocaleString('en-US') + ')'),
    defaults: { solid: true, glyph: 'Ψ', color: '#7a6a7a', name: 'a dead tree' },
    // scale 3: three wide and two tall, its base at (x, y)
    init(e, z) { if (z.scale >= 3) { e.sprite = ['\\Ψ/', ' ║ ']; e.spriteAnchor = { x: 1, y: 1 }; e.footprint = true; e.footprintBox = true; } },
    onBump(e, z) {
      if (z.flDone != null && z.t - z.flDone < 2) return;   // the press that won the plate doesn't also spend fireflies
      if (G.twilight.fledge && G.twilight.fledge.here(z)) return G.twilight.fledge.bump(e, z);
      if (isLit(e, z)) return W.logOnce('twperch:lit', 'This tree is full of fireflies already.', 'muted');
      const r = z.find('tw_raven');
      if (r && sitting(r) >= 0 && z.find('tw_perch' + sitting(r)) === e) return W.log('The raven is sitting in that tree, and it pecks at your fingers.', 'muted');
      if (!G.canAfford(TR.ff)) return W.log('You haven\'t got ' + TR.ff.toLocaleString('en-US') + ' fireflies to spare.', 'muted');
      G.spend(TR.ff); setLit(e, z, true);
      console.log('[twilight] lit', e.id, 'for', TR.lit, 's');
      W.logOnce('twperch:first', 'You shake a handful of fireflies out of the jar into the branches, and they settle on the twigs and light up the tree.', 'c-ff');
    },
  });
  G.registerZone(Object.assign({
    id: 'tw_roost', name: 'the raven\'s roost', scale: 3, map: roostMap,
    onFrame(z) { sweepTells(z); },
    spawn: ROOST_ARRIVE, entries: { s: ROOST_ARRIVE },
    respawn: { zone: 'tw_back', x: GATE_ARRIVE.x, y: GATE_ARRIVE.y + 1 },
    legend: {
      Y: WOOD_LEGEND.Y, ',': WOOD_LEGEND[','], f: WOOD_LEGEND.f,
      k: { tile: '.', glyph: '¸', color: ['#4a4a5a'], name: 'feathers', desc: 'Black feathers and little bones in the grass.' },
      O: { tile: '_', glyph: '▒', color: ['#7a7488', '#6e687c'], name: 'a flat stone', desc: 'A big flat stone, covered in bird droppings.' },
      // the way back into the wood; a knock never takes you out by it (the raven's hits set z.knocking)
      W: Object.assign({}, GAP_TILE('w'), { name: 'the way out of the ring', onStep: (z) => { if (z.knocking) { console.log('[twilight] knocked onto the roost\'s way out: stays'); return; } leave(z, 'w'); } }),   // straight out to the gate, as before wood3: no hike back through the way (blind playtest)
    },
    entities: [
      ...PERCHES.map((q, i) => ({ kind: 'twperch', id: 'tw_perch' + i, x: q.x, y: q.y,
        desc: 'A dead tree with bare black branches. The top is worn smooth where something sits.' })),
      { kind: 'enemy', enemy: 'twraven', id: 'tw_raven', x: spot(0).x, y: spot(0).y, when: () => !G.flag('twravenDead') },
    ],
    onEnter(z) {
      stoneCheck();   // before d.seen is set below
      const d = G.zoneData('tw_roost');
      if (!d.seen) { d.seen = true; console.log('[twilight] found the roost'); }
      G.discover('n_twroost');
      W.log(G.flag('twravenDead') ? 'The raven\'s roost is quiet now.' : 'You\'re in a clearing with dead trees all round it, and a raven the size of a dog is sitting at the top of one of them.', 'muted');
      if (!G.flag('twravenDead')) G.discover('n_twraven');
      z.fought = !G.flag('twravenDead');
    },
    onExit(z) { if (z.fought && !G.flag('twravenDead')) { const d = G.zoneData('tw_roost'); d.tries = (d.tries || 0) + 1; console.log('[twilight] left the roost with the raven alive; tries', d.tries); } },
  }, LIGHT));

  // ---------------------------------------------------------------- items and notes
  const ways = () => shown().map((p) => PLACE_NAME[p] + ': ' + TW.words(code(p))).join('\n');
  G.registerItem({ id: 'ravenfeather', name: 'a raven feather', color: '#6a5a9a', desc: 'A long black feather from the twilight raven. It shines purple when you tilt it.' });
  G.registerItem({ id: 'twmap', name: 'Oswin\'s map', color: '#c8b088', does: 'on the world map, go back to any place you\'ve been in the twilight wood, or light the way to one you haven\'t',
    get desc() { return 'A map of the twilight wood, drawn with the raven\'s feather on the back of a page from Oswin\'s ledger. The turnings from the gate in his north hedge are written down the side.' + (back().seed ? '\n\n' + ways() : ''); } });
  G.registerNote({ id: 'n_twwood', cat: 'places', title: 'the twilight wood', text: 'The wood behind the clerk\'s house. Every clearing looks like the last one, and the paths don\'t go where they look like they go.\n\n**If I get lost:** go back the way I came, and I\'ll come out at the back gate.' });
  G.registerNote({ id: 'n_twroost', cat: 'places', title: 'the raven\'s roost', text: 'A clearing in the twilight wood, ringed with dead trees, where a huge raven sits.' });
  G.registerNote({ id: 'n_twraven', cat: 'creatures', title: 'the twilight raven', text: 'A raven the size of a dog that lives in the roost in the twilight wood. It sits up in the dead trees where I can\'t reach it, and dives at me to snatch fireflies out of the jar.' });
  G.registerNote({ id: 'n_twmap', cat: 'things', title: 'Oswin\'s map', get text() { const no = G.realm && G.realm.shut ? G.realm.shut() : []; return 'Oswin drew it with a pen cut from the raven\'s feather, and it\'s on the world map now.\n\n**Places I\'ve been:** pick one, and the map takes me there.\n\n**Places I haven\'t:** pick one, and the way there lights up from his back garden.' + (back().seed ? '\n\n' + ways() : '') + (no.length ? '\n\nWhere I was turned back:\n' + no.join('\n') : ''); } });

  G.twilight = G.twilight || {};
  // the cells of each gap and of the back gate, for the glowing way (twilight-course.js)
  const span = (x0, x1, y0, y1) => { const o = []; for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) o.push({ x, y }); return o; };
  const GAP_CELLS = { n: span(GAP.n.x0, GAP.n.x1, 0, 0), s: span(GAP.s.x0, GAP.s.x1, CH - 1, CH - 1), w: span(0, 0, GAP.w.y0, GAP.w.y1), e: span(CW - 1, CW - 1, GAP.e.y0, GAP.e.y1) };
  const GATE_CELLS = span(GATE.x0, GATE.x1, GATE.y, GATE.y);
  // named cells for tests and tools (see twilight.js). back.step: press w here to go through the gate; wood.edge: beside
  // each side's gap, press toward it to leave; roost.stand: open grass south of the stone; roost.fight: the bot's start
  G.twilight.SPOTS = G.twilight.SPOTS || {};
  Object.assign(G.twilight.SPOTS, {
    back: { gate: GATE_ARRIVE, step: { x: GATE_ARRIVE.x, y: GATE.y + 1 }, shed: { x: SHED.x1 - 3, y: SHED.y0 + 5 } },
    wood: { edge: { n: ARRIVE.n, s: ARRIVE.s, e: ARRIVE.e, w: ARRIVE.w } },
    roost: { stand: { x: STONE.x, y: STONE.y + 4 }, fight: { x: STONE.x, y: STONE.y + 5 }, maxY: RH - 4 },
  });
  Object.assign(G.twilight, { shown, HEARD, SHUT, GATE_ARRIVE, ARRIVE, PLACE_AT, out, roll: () => Math.random() /* the punt's dice: tests replace it */, WAY, ARROW, stoneText, stoneOpen, nestOpen, tellOf, clearTells, sweepTells, seed, code, leave, intoWood, forget, PLACE_NAME, GAP_CELLS, GATE_CELLS, ARRIVE, GATE_ARRIVE, ROOST_ARRIVE, STONE, PERCHES, roostMap, LIGHT, WOOD_LEGEND });
})();
