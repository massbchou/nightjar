// OSWIN'S MAP: the twilight's sheet on the world map (js/scenes/worldmap.js), and the course you set on it. Spec:
// docs/wiki/43-twilight-wood.md "The map and the course". Owner, 2026-12-23: the pinned line of arrows was "unreadable.
// imagine when we have more", so: "chart course and the correct location glows". With Oswin's map, clicking a place in the
// wood you haven't found yet sets a course: in the back garden and the clearings a glowing way then runs from where you
// stand to the gate, or to the gap you should leave by; after a wrong turning it runs back the way you came. Clicking
// anywhere you have been takes you there (owner, later that day: "should be able to teleport to places you've been").
// State: zoneData('tw_back').course = a place of TWILIGHT_TUNING.PLACES, or null. It ends when you get there.
(function () {
  const W = G.world, T = window.TWILIGHT_TUNING, TW = window.TWILIGHT_CORE, TWL = G.twilight, WM = G.worldmap;
  const back = () => G.zoneData('tw_back'), has = () => G.qty('twmap') > 0, isWood = (id) => T.WOODS.includes(id), inWood = (id) => /^tw_wood_/.test(id);
  // stood in it: its fog is saved. (Its memory existing proves nothing: G.zoneData makes one for any zone it's asked about.)
  const mem = (id) => !!((G.state.zoneMemory || {})[id] || {}).seen || G.state.zone === id;
  // been: you have stood in it, so the map takes you there. The roost counts from the way up to it, where you arrive; its
  // drawing (the raven) waits until you've seen it
  const saw = (p) => (p === 'roost' ? !!G.zoneData('tw_roost').seen : been(p));
  const been = (p) => (p === 'roost' ? !!G.zoneData('tw_roost').seen || mem('tw_roostway') : !!(back().found || {})[p] || (p === 'far' && !!G.far.s().at) || (p === 'log' && TWL.town.told()));   // the log: Tolliver has shown you on the map (longlog-news.js)
  // a course only ever leads somewhere new
  const course = () => (has() && T.PLACES.includes(back().course) && !been(back().course) ? back().course : null);

  // ---------------------------------------------------------------- the way
  // the side to leave this clearing by; the way you came in once the walk is no longer the start of the place's way
  function side() {
    const d = back(), path = d.path || [], c = course(), way = c && TWL.code(c); if (!c) return null;
    const lost = d.square || path.some((s, i) => s !== way[i]);
    return { to: lost ? (d.back || TW.ENTRY_BACK) : way[path.length], lost };
  }
  const goals = (z) => (z.id === 'tw_back' ? TWL.GATE_CELLS : TWL.GAP_CELLS[side().to]);
  const GLOW = { color: [0.45, 1, 0.72], base: 1.1, wave: 2.4, len: 18, speed: 26, end: 2.6, bg: 0.1, stray: 14 };
  // the shortest open way from where you stand to the goal cells, five cells wide: { i: cells, d: how far along each is }
  function lay(z) {
    const A = W.CELL_ASPECT, w = z.w, n = w * z.h, far = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), g = goals(z);
    const open = (x, y) => x >= 0 && y >= 0 && x < w && y < z.h && !z.tileSolid(x, y) && !(z.keepOff && z.keepOff(x, y) && y * w + x !== z.player.y * w + z.player.x), near = (x, y) => (open(x - 1, y) && open(x + 1, y) && open(x, y - 1) && open(x, y + 1) ? 0 : 3);
    // Dijkstra out from the goal in tenths of a cell, by buckets
    const B = []; const push = (k, v) => { (B[v] = B[v] || []).push(k); };
    for (const c of g) { far[c.y * w + c.x] = 0; push(c.y * w + c.x, 0); }
    const me = z.player.y * w + z.player.x, S = [[1, 0, 10], [-1, 0, 10], [0, 1, Math.round(10 * A)], [0, -1, Math.round(10 * A)]]; for (const a of [1, -1]) for (const b of [1, -1]) S.push([a, b, Math.round(10 * Math.hypot(1, A))]);
    for (let v = 0; v < B.length; v++) for (const k of B[v] || []) {
      if (far[k] !== v) continue; if (k === me) { v = B.length; break; }
      const x = k % w, y = (k - x) / w;
      for (const [a, b, c] of S) { const nx = x + a, ny = y + b; if (!open(nx, ny) || (a && b && !(open(nx, y) && open(x, ny)))) continue; const q = ny * w + nx, u = v + c + near(nx, ny) * 10; if (u < far[q]) { far[q] = u; from[q] = k; push(q, u); } }
    }
    const cells = new Map(); let steps = 0;
    for (let k = me; k >= 0 && far[k] < Infinity; k = from[k], steps++) { const x = k % w, y = (k - x) / w; for (let a = -2; a <= 2; a++) if (open(x + a, y) && !cells.has(k + a)) cells.set(k + a, steps); if (from[k] < 0) break; }
    for (const c of g) cells.set(c.y * w + c.x, -1);   // the gap itself: bright all the time
    if (steps < 2 && !g.some((c) => c.y * w + c.x === me)) console.warn('[course] no open way to the', z.id === 'tw_back' ? 'gate' : side().to, 'from', z.player.x, z.player.y);
    return { i: [...cells.keys()], d: [...cells.values()], steps };
  }
  function relay(z) { z.glow = null; if (z && course() && (z.id === 'tw_back' || isWood(z.id))) { const t = lay(z); z.glow = { i: t.i, color: GLOW.color, bg: GLOW.bg, map: new Map(t.i.map((c, k) => [c, k])), at: (k) => (t.d[k] < 0 ? GLOW.end : GLOW.base + GLOW.wave * Math.pow(0.5 + 0.5 * Math.cos((t.d[k] - z.t * GLOW.speed) / GLOW.len * Math.PI * 2), 3)) }; z.glowT = 0; } }
  for (const id of ['tw_back', ...T.WOODS]) {
    const def = G.data.zones[id], prev = def.onFrame;
    def.onFrame = (z, dt) => {
      if (prev) prev(z, dt); if (!z.glow) return;
      // strayed well off it: lay it again from where you are now
      if ((z.glowT += dt) < 0.5) return; z.glowT = 0; const p = z.player; let best = 1e9; for (const k of z.glow.i) { const x = k % z.w, y = (k - x) / z.w, q = Math.hypot(x - p.x, (y - p.y) * W.CELL_ASPECT); if (q < best) best = q; }
      if (best > GLOW.stray) relay(z);
    };
    def.hudLine = () => (course() ? ['course', TWL.PLACE_NAME[course()]] : null);
  }
  G.on('zone', (id, z) => {
    const d = back(), at = { tw_roostway: 'roost', tw_roost: 'roost', tw_grove: 'grove', tw_maze: 'maze', tw_logdoor: 'log', tw_log: 'log', tw_far: 'far', tw_farhill: 'far', tw_farshop: 'far' }[id] || (G.realm.placeOf(id) || {}).key;
    if (at && d.course === at) { d.course = null; console.log('[course] arrived at', at); }
    if (id !== 'tw_back' && !inWood(id)) return;
    relay(z);
    if (course() && inWood(id) && side().lost && !d.lostSaid) { d.lostSaid = true; W.log('That was the wrong way, so the light goes back to the gate from here.', 'c-ff'); }
    if (id === 'tw_back' || !(d.path || []).length) d.lostSaid = false;
  });
  function set(place) {
    const d = back(); TWL.seed(); d.course = place || null; console.log('[course] set to', d.course);
    const z = W.zone; if (!z) return; relay(z);
    if (!place) return; const lost = z.glow && isWood(z.id) && side().lost; if (lost) d.lostSaid = true;
    W.log(lost ? 'You mark the map. You\'ve already come the wrong way for that, so the light goes back to the gate.' : z.glow ? 'You mark the map, and a light runs off through the grass for you to follow.' : 'You mark the map. The way will light up when you\'re in the back garden.', 'c-ff');
  }

  // ---------------------------------------------------------------- the sheet
  const r = String.raw, TREES = [['^', '#3a3a78', 0.28], ['^', '#4a4a8e', 0.2], ['Y', '#5a4a80', 0.06]], DIM = [['^', '#2a2a48', 0.12]];
  // The places in the wood, where Oswin drew them. lx, ly: the label; art: drawn once you have been there, at x, y.
  // A later area is one more entry here (and in TWILIGHT_TUNING.PLACES); most of the wood is still empty for them.
  const WOOD = {
    roost: { lx: 62, ly: 8, art: { x: 62, y: 2, color: '#8a80a8', colors: { v: '#c8a0f0', '"': '#c8a0f0', '(': '#c8a0f0', ')': '#c8a0f0' }, rows: [
      r` \ | /    v   \_ /`,
      r`  \|/   \(")/   |/`,
      r`   |     \|/    |`,
      r`   |      |     |`,
      r`  _|_  ___|__  _|_`] } },
    grove: { lx: 57, ly: 36, art: { x: 57, y: 30, color: '#a8a070', colors: { '=': '#c8c090' }, rows: [
      r`   .-""""""-.    __`,
      r`  /[=][=][=]:\  /o \ `,
      r` |:[=][=][=]::\/  _/`,
      r`_|_____________|-'`,
      r`  (__)    (__)`] } },
    maze: { lx: 102, ly: 18, road: [120, 11], art: { x: 99, y: 10, color: '#5a9a5a', rows: [
      r`#######_###########`,
      r`#   #   #     #   #`,
      r`# # ### # ### # # #`,
      r`# #     # #   # # #`,
      r`# ### ### # ### # #`,
      r`_   #     #     #  `,
      r`###################`] } },
    log: { lx: 79, ly: 24, art: { x: 77, y: 20, color: '#a88860', colors: { o: '#ffd27a', '|': '#6a9a5a', '/': '#6a9a5a' }, rows: [
      r`\_______________|/_`,
      r` _)=o==o==o==o==__/`,
      r`/"""""""""""""""|\ `] } },
    lich: { lx: 157, ly: -8, road: [164, -7], links: ['maze'], art: { x: 159, y: -16, color: '#8a86a0', colors: { o: '#ffb060', '"': '#5a6a50', '+': '#a8a4b8' }, rows: [
      r`  _|"|_|"|_ `,
      r` |_o_   _o_|`,
      r`   |_ o _|  `,
      r`    |   |   `,
      r`    | o |   `,
      r` +  |   |  +`,
      r`"+""/___\""+`] } },
  };
  WOOD.far = { lx: 114, ly: 43, art: { x: 112, y: 36, color: '#7a6a98', colors: { '☼': '#ffd27a', '▄': '#5a4a74', '█': '#5a4a74', '~': '#4a6a98' }, rows: [
      r`           ▄   ▄   `,
      r`        __▄█▄▄▄█▄_ `,
      r`     _/ ☼         \ `,
      r`   _/    ☼         \ `,
      r`~~~~~   ☼    ☼      `,
      r`~~~~~~☼    ☼        `] } };
  // The glade, the house and the wood are the bottom left of the twilight's big sheet: cells here are moved by AT. The deep wood and the
  // high ground are its other parts (realm/rails-map.js), up and to the right, with the lich's tower where they meet.
  const AT = [0, 54];
  // These three are drawn on the part with the deep wood (realm/rails-map.js), with everything else after the lich
  const DEEP = ['forest', 'swamp', 'snow'];
  for (const p of T.PLACES) if (!WOOD[p] && !DEEP.includes(p)) throw new Error('[course] no spot on the twilight sheet for "' + p + '"');
  // being somewhere means you came through everything before it
  const ORDER = ['tw_path', 'tw_house', 'tw_oswin', 'tw_back'];
  const seen = (id) => has() || !!back().seed || ORDER.slice(ORDER.indexOf(id)).some(mem);
  // travel to where you'd come in on foot; a walk through the wood that was under way is over
  const go = (label, zone, p) => ({ label: 'travel: ' + label, fn: () => WM.go(zone, p, 'its way in', () => { const d = back(); d.path = []; d.back = TW.ENTRY_BACK; d.square = false; d.cameIn = null; }) });
  const entry = (zone, at) => G.data.zones[zone].entries[at];
  const comesOut = (p) => (p === 'roost' ? { zone: 'tw_roostway', x: TWL.WAY.arrive.x, y: TWL.WAY.arrive.y } : p === 'log' && G.flag('twLogOpen') ? Object.assign({ zone: 'tw_log' }, G.data.zones.tw_log.spawn) : p === 'far' && G.far.s().shop ? Object.assign({ zone: 'tw_farshop' }, entry('tw_farshop', 'door')) : p === 'far' && G.far.s().road ? Object.assign({ zone: 'tw_far' }, entry('tw_far', 'top')) : TWL.PLACE_AT[p]);   // once the road's lit, the map puts you at the top of it, and once the workshop is, in there
  const beenGate = () => mem('tw_back') || T.PLACES.some(been), beenHouse = () => ['tw_house', 'tw_oswin'].some(mem) || beenGate();
  WM.sheet({ id: 'twilight', name: 'the twilight', order: 2,
    when: () => !!(G.state.travelVisited && G.state.travelVisited.twilight), has: (id) => id === 'twilight' || /^tw_/.test(id),
    note: () => (has() ? 'Click a place you\'ve been to go there, or one you haven\'t to set a course for it. Drag the map to look round.' : 'The twilight, as far as you know it. Click a place to go there.'),
    size: [220, 102],
    // the ordinary wood between everything: round the way to the lich's tower at first, and all the way across once more than that is known
    paint(put, speck) {
      const more = WM.parts('twilight').length > 0; if (!more && !(has() && TWL.shown().includes('lich'))) return;
      for (let y = 0; y < 102; y++) for (let x = 0; x < 220; x++) {
        const edge = Math.min(x, 219 - x, (y - 1) * 2, (101 - y) * 2), round = Math.hypot((x - 146) / 40, (y - 52) / 21); if (x < 50 && y > 60 || Math.hypot((x - 90) / 50, (y - 76) / 23) < 0.98) continue;   // not over the garden, and the wood has its own
        const n = more ? 0.13 * Math.min(1, edge / 16) : round < 1 ? 0.24 * Math.min(1, (1 - round) * 3) : 0, q = speck(x, y, 51); if (q < n) put(x, y, q < n * 0.12 ? 'Y' : '^', q < n * 0.12 ? '#4a3e6a' : q < n * 0.5 ? '#34346a' : '#2c2c58');
      }
    },
    terrain: () => [{ cx: 14, cy: 27, rx: 15, ry: 5.5, tex: [['.', '#5a4a80', 0.3], ["'", '#7a5a9a', 0.12], ['^', '#4a4a8e', 0.06]] }]
      .concat(seen('tw_path') ? [{ cx: 16, cy: 17, rx: 15, ry: 5, tex: [['%&', '#4a6a4a', 0.2], ['.', '#4a5a40', 0.2]] }] : [], seen('tw_back') ? [{ cx: 90, cy: 22, rx: 50, ry: 23, tex: has() ? TREES : DIM }] : []).map((q) => Object.assign(q, { cy: q.cy + AT[1] })),
    places() {
      const z = G.state.zone, L = [{ id: 'glade', label: 'the twilight glade', lx: 5, ly: 32, here: z === 'twilight', road: [14, 24], act: z === 'twilight' ? null : go('the twilight glade', 'twilight', entry('twilight', 'ring')),
        art: { x: 7, y: 26, color: '#d08ab0', colors: { '*': '#c8a0f0' }, rows: [r`    . o .`, r`  o       o`, r` o    *    o`, r`  o       o`, r`    ' o '`] } }];
      if (seen('tw_path')) L.push({ id: 'path', label: 'the bramble path', lx: 18, ly: 22, here: z === 'tw_path', road: [15, 22], links: ['glade'], act: z !== 'tw_path' && (mem('tw_path') || beenHouse()) ? go('the bramble path', 'tw_path', entry('tw_path', 'glade')) : null });
      if (seen('tw_house')) L.push({ id: 'house', fresh: TWL.town.at('house'), label: 'the clerk\'s house', lx: 5, ly: 18, here: ['tw_house', 'tw_oswin'].includes(z), road: [14, 19], links: ['path'],
        act: !['tw_house', 'tw_oswin'].includes(z) && beenHouse() ? go('the clerk\'s house', 'tw_house', entry('tw_house', 'front')) : null,
        art: { x: 3, y: 10, color: '#9a8a80', colors: { '/': '#7a5a5a', '\\': '#7a5a5a', _: '#7a5a5a', o: '#f0d070', '%': '#4e7a4a' }, rows: [
          r`       _/\_____/\_`, r`  ____/__________\____`, r` /____\ o |  | o /____\ `, r` | o  |   |__|   |  o |`, r` |    | o  _   o |    |`, r` |%___|___|+|____|___%|`] } });
      if (seen('tw_back')) L.push({ id: 'gate', label: 'the back gate', lx: 29, ly: 18, here: z === 'tw_back', road: [34, 16], links: ['house'], act: z !== 'tw_back' && beenGate() ? go('the back gate', 'tw_back', entry('tw_back', 'gate')) : null,
        art: { x: 30, y: 14, color: '#4e7a5a', colors: { '|': '#b09870', '=': '#b09870' }, rows: [r`%%%      %%%`, r`%%%|=||=|%%%`, r`%%%|=||=|%%%`] } });
      if (inWood(z)) L.push({ id: 'wood', label: 'somewhere in the wood', lx: 74, ly: 28, here: true });
      const gaps = !inWood(z) && G.farground.gapPlace(z === 'tw_back' ? null : go('the back gate', 'tw_back', entry('tw_back', 'gate'))); if (gaps) L.push(gaps);   // where random areas are come across (far/gaps.js)
      for (const p of TWL.shown()) { if (!has() && p !== 'log' && !(p === 'lich' && G.realm.been('lich'))) continue; if (DEEP.includes(p)) continue; const w = WOOD[p], news = p === 'log' ? (TWL.town.opened() ? TWL.town.at('log') : TWL.town.told() ? 'new: a town, with shops' : null) : p === 'maze' ? TWL.nagaNews() : null, here = { roost: ['tw_roost', 'tw_roostway'], grove: ['tw_grove'], maze: ['tw_maze', 'tw_knot', 'tw_court'], log: ['tw_logdoor', 'tw_log', 'tw_gallery'], far: ['tw_far', 'tw_farhill', 'tw_farshop'], lich: (G.realm.PLACES.lich || { inside: [] }).inside }[p].includes(z);
        L.push({ id: p, label: p === 'far' && G.far.s().shop ? 'the far workshop' : TWL.PLACE_NAME[p], lx: w.lx, ly: w.ly, here, fresh: news, road: w.road, links: w.links, marked: course() === p, art: saw(p) ? w.art : { x: w.lx + 5, y: w.ly - 3, color: '#8a80a8', rows: [r` .---.`, r`(  ?  )`, r` '---'`] },
          act: here ? null : been(p) ? go(TWL.PLACE_NAME[p], comesOut(p).zone, comesOut(p)) : { label: 'course: ' + TWL.PLACE_NAME[p], fn: () => { G.ui.switchTab('outside'); set(p); } } }); }
      G.farground.places('twilight', L); return WM.moved(L, AT);   // the far hedges are there once the naga's dead, with Oswin's map or without
    },
    extra: () => (course() ? [{ label: 'forget the course', fn: () => set(null) }] : []) });
  Object.assign(TWL, { course: { set, now: course, side, lay, relay, go, comesOut, been, has, mem, inWood } });
})();
