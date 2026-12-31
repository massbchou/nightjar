// THE GALLERY (zone tw_gallery), under the long log: the beetle races. Spec: docs/wiki/47-long-log.md 4b.
// The rules (what a beetle does, the courses, how the others drive) are longlog-race-core.js, which the bots run too
// (tools/race-model.js); here: the place, choosing a beetle, what you see, prizes and open races.
// You drive with your feet, so the race runs at your own pace (core "V"): quick boots shorten the clock and nothing else.
// Saved: zoneData('tw_gallery') = { cups: won so far, runs, kind: 'cup'|'open', open: { k, prize }, paid: the open race's fee is
// paid and it hasn't been run }. Flags: twRaced (ran one), twHotfootSold, twStripedLight, twStakesCup. Counter: twraces.
(function () {
  const W = G.world, R = window.LONGLOG_RACE, TWL = G.twilight, fx = W.fx, AS = W.CELL_ASPECT, { mix, fade, hash } = fx, rgb = W.rgb;
  const FEES = ((window.REALM_TUNING || {}).PRICE || {}).race || [150e3, 300e3, 500e3];
  const PRIZES = { beetles: { id: 'gloambeetle', q: 4, fee: 0 }, cuttings: { id: 'twcutting', q: 3, fee: 1 }, silk: { id: 'twsilk', q: 3, fee: 2 } };   // an open race costs more for a dearer prize
  const data = () => { const d = G.zoneData('tw_gallery'); if (d.cups == null) { d.cups = 0; d.runs = 0; } if (!d.open) roll(d); return d; };
  function roll(d) { const ids = Object.keys(PRIZES).filter((p) => !d.open || p !== d.open.prize); d.open = { prize: ids[Math.floor(Math.random() * ids.length)], k: Math.min(4, Math.max(1, d.cups - Math.floor(Math.random() * 3))) }; d.paid = false; }
  const cups = () => data().cups, nextCup = () => (cups() < 5 ? cups() + 1 : null), fee = (n) => FEES[Math.max(0, Math.min(FEES.length - 1, n))];
  const courseNo = () => { const d = data(); return d.kind === 'open' ? d.open.k : Math.min(4, d.cups); };
  const NAME = (k) => R.COURSES[k].name, prizeText = (o) => G.qtyName(PRIZES[o.prize].id, PRIZES[o.prize].q), openFee = (o) => fee(PRIZES[o.prize].fee);
  const pye = (text) => ({ who: 'Tolliver Pye', text });
  const [Y0, Y1, Y2] = R.RUN, ROWS = R.ROWS, MID = ROWS >> 1, LAST = Y2 + ROWS - 1, RAIL = LAST + 1, BENCH = [LAST + 2, LAST + 3];   // the three runs' top rows; under the last of them a rail and two rows of benches
  const START = { x: 5, y: Y0 + MID };
  // where you choose: a lane for each beetle, so none is ever drawn over another (owner, 2026-12-28: "really hard to pick your beetle cause
  // they're big and moving")
  const PEN = { x0: 24, x1: 39 }, LANE = { big: Y0 + 1, long: Y0 + 5, striped: Y0 + 9 };

  // ---------------------------------------------------------------- the map: the course's own rows, in wood
  const built = [], course = (k) => built[k] || (built[k] = R.build(k)), maps = [];
  function mapOf(k) {
    if (maps[k]) return maps[k]; const c = course(k), wall = (x, y) => c.solid(x, y);
    // the groove everybody runs in: the cells nearest the way a walking beetle takes from the start
    const near = new Set(); { const b = { x: c.starts[1].x, y: c.starts[1].y }; for (let i = 0; i < 700; i++) { const f = R.flow(c, b, 1); if (f.tx === b.x && f.ty === b.y) break; b.x = f.tx; b.y = f.ty; for (let j = -1; j <= 1; j++) for (let q = -2; q <= 2; q++) near.add((b.x + q) + ',' + (b.y + j)); } }
    const rows = []; for (let y = 0; y < c.H; y++) { let r = ''; for (let x = 0; x < c.W; x++) {
      const t = c.tile(x, y); let ch;
      if (t === '#') { if (y >= RAIL) ch = y === RAIL ? 'r' : 'c'; else { let rim = false; for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) if (!wall(x + i, y + j)) rim = true; ch = rim ? 'v' : y === Y0 - 1 || y === Y1 - 1 || y === Y2 - 1 ? 'g' : 'k'; } }
      else if (c.inHole.has(x + ',' + y)) ch = 'h'; else if (t === 's' || t === 'm') ch = t; else if (x === c.END && y >= Y2) ch = 'n';
      else if (x === c.PEN && y < Y0 + ROWS) ch = 'l'; else if (x === 1 && Math.abs(y - START.y) <= 1) ch = 'E'; else ch = near.has(x + ',' + y) ? 't' : '.';
      r += ch; } rows.push(r); }
    return (maps[k] = rows);
  }
  const legend = {
    g: { tile: '#', glyphs: '~─≈─', opaque: false, color: ['#6a4c32', '#5e422c', '#745538'], bg: ['#1e140c', '#1b120b'], name: 'soft wood', desc: 'Soft wood that smells of beer.' },
    k: { tile: '#', glyphs: '@O@', opaque: false, color: ['#7a4e2c', '#6a4226'], bg: ['#4a2e18'], name: 'a knot', desc: 'A knot in the wood, too hard for the grubs, so the tunnel goes round it.' },
    v: { tile: '#', glyph: '▒', opaque: false, color: ['#a87c50', '#9c7248', '#b48858'], bg: ['#3a2716'], name: 'the wall of the gallery', desc: 'Wood, rubbed round and shiny by sixty years of grubs going past.' },
    '.': { tile: '_', glyphs: '··.·', color: ['#8a6c4c', '#806446'], bg: ['#2a1d12', '#2c1f13'], name: 'the gallery floor', desc: 'A wooden floor, polished by feet.' },
    t: { tile: '_', glyph: '·', color: ['#c89c68', '#bc925f'], bg: ['#3c2a19', '#3f2c1a'], name: 'the groove', desc: 'A groove worn in the floor where most of the beetles go.' },
    s: { tile: '_', glyphs: '≈~≈', color: ['#ffc040', '#f0a828'], bg: ['#7a4a08', '#6e4206'], name: 'sap', desc: 'Wet, sticky sap, with a shoe in it.' },
    m: { tile: '_', glyphs: '"\',"', color: ['#8ac068', '#7ab05c'], bg: ['#24341a'], name: 'moss', desc: 'Moss, nibbled away at one end.' },
    h: { tile: '_', glyph: ':', color: ['#d8a870'], bg: ['#140c06'], name: 'a hole in the wall', desc: 'A hole gnawed through to the next tunnel, big enough for a beetle.' },
    n: { tile: '_', glyph: '┊', color: ['#f0e0c0'], bg: ['#4a3420'], name: 'the finish', desc: 'The end of the course.' },
    l: { tile: '_', glyph: '┊', color: ['#d8c8a0'], bg: ['#342414'], name: 'the start', desc: 'A chalk line with START written on it, upside down.' },
    r: { tile: '#', glyphs: '═╤══', opaque: false, color: ['#c89a60'], bg: ['#241810'], name: 'the rail', desc: 'A rail for leaning on.' },
    c: { tile: '#', glyph: ' ', opaque: false, color: ['#5a4430'], bg: ['#1c130c'], name: 'the benches', desc: 'Rows of benches, filled with everybody who isn\'t racing.' },
    E: { tile: ':', glyph: '≡', color: ['#ffd9a0'], bg: ['#4a3018'], name: 'the stairs', desc: 'The stairs back up to the square.', onStep: (z) => out(z) },
  };
  function out(z) { const log = G.data.zones.tw_log; if (z.rc && z.rc.phase === 'race' && !z.rc.home) W.log('You go back up the stairs and leave them to it.', 'muted'); if (z.rc && z.rc.phase === 'end') z.rc.phase = 'left';   /* only from the end: onExit still has to see a race that was walked out of */
    if (log) { const e = (log.entries || {}).gallery || log.spawn; return W.goto('tw_log', e.x, e.y); } const q = (TWL.PLACE_AT || {}).back || { zone: 'tw_back' }; W.goto(q.zone, q.x, q.y); }

  // ---------------------------------------------------------------- what a beetle looks like
  // Its wing cases go from blue through violet to red as it tires, and lift: = fresh, % tiring, # nearly done. Bolting, they
  // stand up and the legs go flat; past the limit it is a ball. Long ones are all legs, big ones all back, striped ones striped.
  const BLUE = [110, 165, 255], MAUVE = [196, 120, 240], RED = [255, 74, 58], tireColor = (t) => (t < 0.5 ? mix(BLUE, MAUVE, t * 2) : mix(MAUVE, RED, (t - 0.5) * 2)), hex = (c) => W.hex(c[0], c[1], c[2]);
  const BACK = { long: 3, big: 6, striped: 5 }, pics = {};
  const flip = (r) => Array.from(r).reverse().map((c) => ({ '(': ')', ')': '(', '/': '\\', '\\': '/', '<': '>', '>': '<' }[c] || c)).join('');
  function picture(kind, mode, h, tired, leg) {
    const lift = tired > 0.82 ? 2 : tired > 0.5 ? 1 : 0, dir = h.x > 0 ? 'r' : h.x < 0 ? 'l' : h.y < 0 ? 'u' : 'd', key = [kind, mode, dir, lift, leg].join(); if (pics[key]) return pics[key];
    const n = BACK[kind], fill = '=%#'[lift].repeat(n), pad = (s, w) => s.padEnd(w, ' ').slice(0, w), w = n + 3; let p;
    if (mode === 'curl') p = kind === 'big' ? [' .---. ', '( @@@ )', ' \'---\' '] : [' .-. ', '( @ )', ' \'-\' '];
    else if (dir === 'u' || dir === 'd') { const b = kind === 'big' ? 4 : kind === 'long' ? 2 : 3, B = '=%#'[lift].repeat(b), a = leg ? '/' : '-', c = leg ? '-' : '\\', head = ' '.repeat(Math.floor((b + 3) / 2)) + 'o'; p = [a + '(' + B + ')' + c, c + '(' + B + ')' + a]; p = dir === 'd' ? p.concat([pad(head, b + 4)]) : [pad(head, b + 4)].concat(p); }
    else {
      const fast = mode === 'bolt', top = fast ? (leg ? '_\\\\' : '\\\\_') : kind === 'long' ? (leg ? '/ | \\' : '| / |') : leg ? '/ | \\' : '\\ | /', bot = fast ? (leg ? '‾//' : '//‾') : kind === 'long' ? (leg ? '\\ | /' : '| \\ |') : leg ? '\\ | /' : '/ | \\';
      const shell = kind === 'big' && !fast ? [' .' + '-'.repeat(n - 1) + '.', ' \'' + '-'.repeat(n - 1) + '\''] : null;
      p = [pad(shell ? shell[0] : ' ' + top, w), (fast ? '-' : '(') + fill + ')' + (fast ? 'O' : 'o'), pad(shell ? shell[1] : ' ' + bot, w)]; if (dir === 'l') p = p.map((r) => flip(pad(r, w)));
    }
    return (pics[key] = p);
  }
  function dress(e, b, z) {
    const run = b.v > 0, T = z.t * (b.mode === 'bolt' ? 14 : 6) * (fx.calm() ? 0.5 : 1), leg = run ? Math.floor(T) % 2 : 0, held = b.hold > 0, mode = held ? b.mode : b.mode === 'bolt' ? 'bolt' : 'trot';
    e.sprite = picture(b.kind, mode, b.h, b.tired, leg); const w = Math.max(...e.sprite.map((r) => r.length)); e.spriteAnchor = { x: w >> 1, y: 1 }; e.tired = b.tired; e.back = hex(tireColor(b.tired));
    // nose against the wood, not in it
    let back = 0; const c = z.rc.c; for (let s = 1; s <= (w >> 1) && !back; s++) if (c.solid(b.x + b.h.x * s, b.y)) back = (w >> 1) - s + 1; const wob = held && b.mode === 'sap' ? Math.round(Math.sin(z.t * 16) * 0.6) : 0;
    e.x = Math.max(1, Math.min(c.W - 2, Math.round(b.x) - Math.round(b.h.x) * back + wob)); e.y = Math.max(0, Math.min(c.H - 1, Math.round(b.y)));
    if (e.light) { e.light.color = e.back; }
  }
  const EDGE = { you: '#fff0a8', tansy: '#c8a0c0', junior: '#d8c890', thole: '#a8a8c0', tolliver: '#a8c8e8' };
  G.registerEntityKind('twracer', { layer: 3, verb: () => null, defaults: { solid: false, glyph: ' ', color: '#8ab0ff', name: 'a racing beetle' },
    init(e) { e.spriteAlways = true; e.back = '#6ea5ff'; e.sprite = e.sprite || picture(e.beetle || 'long', 'trot', { x: 1, y: 0 }, 0, 0); e.spriteColor = (c, i, j, q) => ('=%#'.includes(c) ? (q.beetle === 'striped' && i % 2 ? '#f0e8d8' : q.back) : c === '@' ? q.back : c === 'o' || c === 'O' ? '#fff8e8' : '()'.includes(c) || q.beetle === 'big' && '.-\''.includes(c) ? q.edge : q.legs); } });
  const LOOK = {   // who is chasing: small, with a lantern
    tansy: { name: 'Aunt Tansy', sprite: ['¤.oo.', ' /^^\\'], color: '#d8a8d0', lamp: '#ffd0e0', desc: 'Aunt Tansy, running on six legs and holding her spectacles on with the other two.' },
    junior: { name: 'Junior', sprite: ['¤_ö_', ' (_)'], color: '#e8d8a0', lamp: '#ffe0a0', desc: 'Junior, in his barrel, being pushed along on a small cart.' },
    thole: { name: 'Barnaby Thole', sprite: ['¤o)))', ' """ '], color: '#b8b0c8', lamp: '#d8d8ff', desc: 'Barnaby Thole, jogging along on all fourteen feet.' },
    tolliver: { name: 'Tolliver Pye', sprite: ['¤<o_', '  ^\\'], color: '#d0d8f0', lamp: '#d0f0ff', desc: 'Tolliver Pye. His pockets rattle when he runs.' },
  };
  G.registerEntityKind('twrival', { layer: 4, verb: () => null, defaults: { solid: false, glyph: ' ' }, init(e) { e.spriteAlways = true; e.spriteAnchor = { x: 2, y: 1 }; e.spriteColor = (c, i, j, q) => (c === '¤' ? '#ffe090' : q.color); } });

  // ---------------------------------------------------------------- the picture round the race
  const HEADS = (() => { const o = []; for (const y of BENCH) for (let x = 2 + (y % 2); x < 110; x += 2) if (hash(x, y, 7) < 0.78) o.push({ x, y, g: 'oöooÖoó'[Math.floor(hash(x, y, 3) * 7)], c: rgb(['#c89a70', '#b0a0c0', '#a8b080', '#d0b080', '#90a0c8'][Math.floor(hash(x, y, 5) * 5)]), n: hash(x, y, 9) }); return o; })();
  const LAMPS = []; for (const y of [Y0 - 1, Y1 - 1, Y2 - 1]) for (let x = 12; x < 108; x += 16) LAMPS.push({ x, y });
  function scenery(z) {
    const c = z.rc.c, shine = []; for (let y = 0; y < c.H; y++) for (let x = 0; x < c.W; x++) if (c.tile(x, y) === 's') shine.push([x, y]);
    const warm = rgb('#ffb860'), red = rgb('#ff5a50');
    fx.add(z, { life: 1e9, still: () => z.rc.phase === 'pick', draw(pen) {
      const rc = z.rc, t = z.t;
      for (const [x, y] of shine) { const q = Math.sin(x * 0.55 - y * 1.3 - t * (fx.calm() ? 0.5 : 1.6)); if (q > 0.8) { pen.put(x, y, q > 0.95 ? '*' : null, [255, 244, 190]); pen.glow(x, y, warm, (q - 0.8) * 1.6); } }
      for (const l of LAMPS) { if (!c.solid(l.x, l.y)) continue; pen.put(l.x, l.y, '¤', [255, 226, 150]); for (let i = -4; i <= 4; i++) for (let j = -1; j <= 1; j++) pen.glow(l.x + i, l.y + j, warm, 0.2 * (1 - Math.abs(i) / 5) * (j ? 0.6 : 1)); }
      // which way round: three faint marks a run, moving along
      for (const [y, d, x0] of [[Y0 + MID, 1, rc.phase === 'pick' ? 50 : 24], [Y1 + MID, -1, 88], [Y2 + MID, 1, 24]]) for (let i = 0; i < 3; i++) for (let s = 0; s < 3; s++) { const x = x0 + d * (i * 26 + s * 2); if (c.tile(x, y) !== '.' || rc.phase === 'race') continue; const on = Math.floor(t * 3) % 6 === s; pen.put(x, y, d > 0 ? '>' : '<', on ? [255, 220, 150] : [150, 118, 80]); }
      // everybody on the benches, up on their feet when something comes by
      for (const h of HEADS) { const up = Math.max(rc.cheer * 0.9, rc.phase === 'race' ? 0.25 : 0) * (0.5 + 0.5 * Math.sin(t * (6 + h.n * 5) + h.n * 9)) > 0.42 - h.n * 0.2; pen.put(h.x, h.y - (up && !fx.calm() && h.y === BENCH[1] ? 1 : 0), h.g, up ? fade(h.c, 1.25) : fade(h.c, 0.8)); if (up && h.y === BENCH[0]) pen.put(h.x + 1, h.y, '\'', fade(h.c, 0.9)); }
      if (!rc.ribbon) for (let y = Y2; y <= LAST; y++) { const q = Math.sin(t * 2 + y) > 0 ? 1 : 0.8; pen.put(c.END, y, y % 2 ? '┃' : '║', fade(red, q)); pen.glow(c.END, y, red, 0.25); }
    } });
    // the race's own marks: silk across the way, food on the floor, a drip about to fall, light round yours
    fx.add(z, { life: 1e9, still: () => z.rc.phase === 'pick', draw(pen) {
      const st = z.rc.st; if (!st) return; const t = z.t;
      for (const q of st.threads) if (!q.cut) for (let y = R.RUN[R.runOf(q.y)], y1 = y + ROWS; y < y1; y++) if (!c.solid(q.x, y)) { pen.put(q.x, y, y % 2 ? '(' : ')', [236, 242, 255]); pen.glow(q.x, y, [200, 215, 255], 0.22); }
      for (const q of st.food) { pen.put(q.x, q.y, '♣', [168, 240, 112]); pen.glow(q.x, q.y, [140, 230, 90], 0.3); }
      for (const d of st.drips) if (d.t < 1) { const k = 1 - d.t, r = 5 - k * 3; for (let a = 0; a < 14; a++) pen.put(d.x + Math.cos(a / 14 * 6.283) * r, d.y + Math.sin(a / 14 * 6.283) * r / AS, '·', mix([120, 165, 205], [200, 236, 255], k)); if (k > 0.8) pen.put(d.x, d.y, '•', [190, 230, 255]); }
      const b = st.beetles[0]; if (z.rc.phase === 'line' || st.t < 2) { const q = fx.calm() ? 0 : Math.round(0.5 + 0.5 * Math.sin(t * 7)); pen.put(b.x + 5 + q, b.y, '<', [255, 236, 150]); pen.put(b.x + 6 + q, b.y, '-', [255, 236, 150]); 'yours'.split('').forEach((c, i) => pen.put(b.x + 8 + q + i, b.y, c, [255, 240, 168])); }
      if (!b.done) for (let j = -2; j <= 2; j++) for (let i = -6; i <= 6; i++) { const r = Math.hypot(i / 6, j / 2.2); if (r < 1) pen.glow(b.x + i, b.y + j, [255, 220, 120], 0.24 * (1 - r * 0.6)); }
    } });
  }
  const SHOUTS = { bolt: ['go on!', 'look at it go!', 'mind your feet!', 'that\'s my cousin!'], bonk: ['ooh', 'that\'s the wall', 'every year!'], curl: ['it\'s shut', 'give it a minute!', 'aah'], sap: ['it\'s in the sap!', 'pull!'], home: ['hooray!', 'well run!', 'hooray!'] };
  function crowd(z, what, x, big) { const rc = z.rc; rc.cheer = Math.max(rc.cheer, big ? 1 : 0.7); if (!big && z.t < rc.shoutT) return; rc.shoutT = z.t + 1.4; const l = SHOUTS[what]; for (let i = 0; i < (big ? 4 : 1); i++) z.float(Math.max(6, Math.min(100, big ? 14 + i * 26 : x + (Math.random() - 0.5) * 20)), RAIL, l[Math.floor(Math.random() * l.length)], '#f0d8a8', big ? 1.8 : 1.1); }

  // ---------------------------------------------------------------- choosing: three tipped out on the floor, each being itself
  const TIPPED = {
    long: { name: 'a long-legged beetle', desc: 'This one is mostly legs.', about: 'This one is mostly legs. It ran round the other two twice while you walked over, and now it\'s having a sit down.' },
    big: { name: 'a big beetle', desc: 'This one is as broad as a loaf.', about: 'This one is as broad as a loaf. It looks at you for a while and goes back to eating the moss.' },
    striped: { name: 'a striped beetle', desc: 'This one jumps when you move your foot.', about: 'This one jumped when you were still two steps away, and it\'s keeping an eye on your boots.' },
  };
  const TAG = { long: 'long-legged', big: 'big', striped: 'striped' }, MOSS = [28, 33].map((x) => ({ x, y: LANE.big }));
  function tip(z) {
    const rc = z.rc; rc.tip = ['big', 'long', 'striped'].map((kind, i) => ({ kind, x: 28 + i * 4, y: LANE[kind], h: { x: i % 2 ? -1 : 1, y: 0 }, mode: 'trot', tired: 0, v: 0, hold: 0, to: null, wait: 0.6 + i * 0.3, laps: 3 }));
    for (const b of rc.tip) b.e = z.spawn({ kind: 'twracer', id: 'tw_tip_' + b.kind, x: b.x, y: b.y, beetle: b.kind, edge: '#d8c8a8', legs: '#b09878', name: TIPPED[b.kind].name, desc: TIPPED[b.kind].desc, light: { radius: 2, color: '#6ea5ff', intensity: 0.7 } });
    rc.moss = MOSS.map((m) => Object.assign({ left: 3 }, m));
    fx.add(z, { life: 1e9, still: true, until: () => rc.phase !== 'pick', draw(pen) {
      for (const m of rc.moss) for (let i = 0; i < m.left; i++) pen.put(m.x + i, m.y, '"', [138, 192, 104]);
      // which is which, beside its lane; the one you're coming up to is lit and has an arrow at it
      for (const b of rc.tip) { const on = rc.at1 === b, x = PEN.x1 + 6, t = (on ? '<- ' : '   ') + TAG[b.kind]; Array.from(t).forEach((c, i) => pen.put(x + i, b.y, c, on ? [255, 240, 168] : [190, 160, 120])); if (on) for (let i = -6; i <= 6; i++) for (let j = -1; j <= 1; j++) pen.glow(b.x + i, b.y + j, [255, 220, 120], 0.3); }
    } });
  }
  // each keeps to its own lane and does what it does; come into its lane and it stops and looks at you, so you can walk up to it
  function mill(z, dt) {
    const rc = z.rc, p = z.player, lane = (b) => Math.abs(p.y - b.y) <= 1.5, was = rc.at1; rc.at1 = rc.tip.find((b) => lane(b) && Math.abs(p.x - b.x) < 20) || null;
    for (const b of rc.tip) {
      if (b === rc.at1 && !(b.kind === 'striped' && b.to && b.mode === 'bolt')) {
        if (b !== was) { z.float(b.x, b.y - 1, b.kind === 'striped' ? '!' : '?', '#fff0a8', 0.7); if (b.kind === 'striped' && !b.jumped) { b.jumped = true; b.mode = 'bolt'; b.to = { x: p.x > b.x ? PEN.x0 : PEN.x1 }; continue; } }   // the striped one jumps once
        b.mode = 'trot'; b.to = null; b.v = 0; b.wait = 0.8; b.tired = Math.max(0, b.tired - dt * 0.28); if (Math.abs(p.x - b.x) > 1) b.h = { x: Math.sign(p.x - b.x), y: 0 }; dress(b.e, b, z); continue;
      }
      if (b !== rc.at1) b.jumped = false;
      if (b.kind === 'long' && b.mode !== 'bolt' && b.tired < 0.1 && b.wait <= 0) { b.mode = 'bolt'; b.laps = 3; }
      if ((b.wait -= dt) > 0) { b.v = 0; b.tired = Math.max(0, b.tired - dt * 0.28); dress(b.e, b, z); continue; }
      if (!b.to) { if (b.kind === 'big') { const m = rc.moss.find((q) => q.left > 0); if (!m) for (const q of rc.moss) q.left = 3; b.to = m ? { x: m.x, eat: m } : null; } else b.to = { x: b.kind === 'long' ? (b.x < 32 ? PEN.x1 : PEN.x0) : PEN.x0 + Math.random() * (PEN.x1 - PEN.x0) }; if (!b.to) continue; }
      const dx = b.to.x - b.x, v = R.V * (b.mode === 'bolt' ? 0.7 : b.kind === 'big' ? 0.16 : 0.22) * dt; b.v = 1; if (Math.abs(dx) > 0.6) b.h = { x: Math.sign(dx), y: 0 };
      if (b.mode === 'bolt') b.tired = Math.min(1, b.tired + dt / (b.kind === 'long' ? 2 : 4));
      if (Math.abs(dx) > v) b.x += Math.sign(dx) * v; else {
        b.x = b.to.x; if (b.to.eat) { b.to.eat.left--; b.wait = 1.1; z.float(b.x, b.y - 1, 'munch', '#a8d088', 0.7); } else if (b.kind === 'long' && b.mode === 'bolt') { if (--b.laps <= 0) { b.mode = 'trot'; b.wait = 3.4; z.float(b.x, b.y - 1, 'puff', '#ff9a80', 0.9); } } else { b.mode = 'trot'; b.wait = 0.8; } if (!b.to.eat || b.to.eat.left <= 0) b.to = null;
      }
      dress(b.e, b, z);
    }
    // it asks when you come up to the one whose lane you're in; having said no, leave the lane or step back and come up to it again
    for (const b of rc.tip) if (b !== rc.at1 || Math.abs(p.x - b.x) > 10) b.no = false;
    const b = rc.at1; if (b && !b.no && !b.to && Math.abs(p.x - b.x) < 7) { b.no = true; offer(z, b); }
  }
  function offer(z, b) {
    const ch = [{ label: 'race this one', fn: () => line(z, b.kind) }, { label: 'look at the others', esc: true, fn: () => {} }];
    G.ui.dialog([{ who: '', text: TIPPED[b.kind].about }], ch);
  }

  // ---------------------------------------------------------------- the race
  function line(z, kind) {   // to the start
    const rc = z.rc, d = data(); if (rc.phase !== 'pick') return; if (d.kind === 'open' && !d.paid) { if (!G.pay({ fireflies: openFee(d.open), items: {} })) return poor(z); d.paid = true; G.ui.updateCounter && G.ui.updateCounter(); }
    for (const b of rc.tip) z.remove(b.e); const st = rc.st = R.start(rc.c, { kind, seed: 1 + Math.floor(Math.random() * 1e9) }); rc.phase = 'line'; rc.at = z.t; rc.count = 0; rc.rem = 0;
    st.beetles.slice().reverse().forEach((b) => { const i = b.i; b.v = 0; b.e = z.spawn({ kind: 'twracer', id: 'tw_racer' + i, x: Math.round(b.x), y: b.y, beetle: b.kind, edge: EDGE[b.id], legs: i ? '#a08868' : '#fff0a8', name: i ? LOOK[b.id].name + '\'s beetle' : 'your beetle', desc: i ? 'A racing beetle with a ribbon in ' + LOOK[b.id].name + '\'s colour.' : 'Your beetle, which looks round every so often to see that you\'re still there.', light: { radius: 3, color: '#6ea5ff', intensity: 0.8 } }); dress(b.e, b, z); });
    st.people.forEach((p, i) => { if (!i) return; const L = LOOK[p.id]; p.e = z.spawn({ kind: 'twrival', id: 'tw_rival' + i, x: Math.round(p.x), y: Math.round(p.y), sprite: L.sprite, color: L.color, name: L.name, desc: L.desc, light: { radius: 4, color: L.lamp, intensity: 0.9, flicker: 0.1 } }); });
    const me = st.people[0]; W.teleport(Math.round(me.x), Math.round(me.y)); console.log('[race] line-up', NAME(rc.c.k), d.kind, kind, 'pace', G.stats().speed);
  }
  const SAY = { late: ['Have we started?', 'Oh, is it today?'], shout: ['Keep to the left!', 'You\'re in the light!', 'That is not the line!'], drop: ['That was there before.', 'Nobody saw that.'], pass: { tansy: 'Sorry, dear.', junior: 'Excuse me!', thole: 'After you!', tolliver: 'Put it on the bill!' } };
  const pickOf = (l) => l[Math.floor(Math.random() * l.length)];
  function race(z, dt) {
    const rc = z.rc, st = rc.st, p = z.player, pace = Math.max(0.2, G.stats().speed || 1); rc.rem += Math.min(dt, 0.25) * pace; const you = { x: p.x, y: p.y }, evs = []; while (rc.rem >= 1 / 30) { rc.rem -= 1 / 30; evs.push(...R.step(st, 1 / 30, you)); }
    for (const e of evs) {
      const b = st.beetles[e.i], who = e.i != null ? st.people[e.i] : null, mine = e.i === 0;
      if (e.what === 'bolt') { fx.bits(z, b.x - b.h.x * 4, b.y, { n: 8, glyphs: '.,\'', colors: ['#c8a878', '#e0c8a0'], speed: 18, life: 0.5, dir: b.h.x > 0 ? Math.PI : 0, spread: 0.7 }); if (mine) crowd(z, 'bolt', b.x); }
      else if (e.what === 'bonk') { fx.bits(z, b.x + b.h.x * 3, b.y, { n: 14, glyphs: '*.\'+', colors: ['#ffe8a0', '#c89a60'], speed: 24, life: 0.6, up: 4 }); if (mine) fx.shake(z, 3, 0.15); z.float(b.x, b.y - 1, 'bonk', '#ffd080', 0.9); crowd(z, 'bonk', b.x); }
      else if (e.what === 'curl') { fx.wave(z, b.x, b.y, { r: 7, t: 0.35, glyphs: '·', color: '#ff7a60' }); if (mine) crowd(z, 'curl', b.x); }
      else if (e.what === 'sap') { fx.bits(z, b.x, b.y, { n: 12, glyphs: '°o.', colors: ['#ffc040', '#ffe090'], speed: 14, life: 0.7, up: 3 }); z.float(b.x, b.y - 1, 'schlup', '#ffc860', 0.9); if (mine) crowd(z, 'sap', b.x); }
      else if (e.what === 'thread') { fx.bits(z, b.x, b.y, { n: 12, glyphs: '~\'-', colors: ['#f0f4ff'], speed: 18, life: 0.8 }); z.float(b.x, b.y - 1, 'twang', '#e8f0ff', 0.9); }
      else if (e.what === 'eat') z.float(b.x, b.y - 1, 'munch', '#a8d088', 1);
      else if (e.what === 'meet') { fx.wave(z, b.x, b.y, { r: 8, t: 0.3, glyphs: '*·', color: '#ffe8a0' }); }
      else if (e.what === 'shy') z.float(b.x, b.y - 1, '!', '#fff0a8', 0.5);
      else if (e.what === 'shout') { z.float(e.x, e.y - 1, pickOf(SAY.shout), LOOK[who.id].color, 1.2); fx.wave(z, e.x, e.y, { r: 13, t: 0.45, glyphs: '·', color: '#ffe0a0' }); }
      else if (e.what === 'drop') z.float(e.x, e.y - 1, pickOf(SAY.drop), LOOK[who.id].color, 1.3);
      else if (e.what === 'drip') { fx.wave(z, e.x, e.y, { r: 6, t: 0.4, glyphs: '·°', color: '#a8d8ff', thick: 1.4 }); fx.bits(z, e.x, e.y, { n: 6, glyphs: '\'.', colors: ['#c0e4ff'], speed: 12, life: 0.4, up: 3 }); z.float(e.x, e.y - 1, 'plip', '#a8d8ff', 0.6); }
      else if (e.what === 'home') home(z, e, b);
    }
    st.beetles.forEach((b, i) => {
      dress(b.e, b, z); b.puff = (b.puff || 0) - dt; if (b.puff > 0) return;
      if (b.mode === 'bolt') { b.puff = 0.08; fx.bits(z, b.x - b.h.x * 4, b.y + (b.h.x ? 0.6 : -b.h.y * 2), { n: 2, glyphs: '.,\'', colors: ['#a88a62', '#d0b080'], speed: 9, life: 0.5, dir: b.h.x > 0 ? Math.PI : 0, spread: 0.8 }); }
      else if (b.tired > 0.75 && !b.done) { b.puff = 0.5; z.float(b.x + b.h.x * 3, b.y - 1, '°', '#ff9a80', 0.5); }
      else if (b.mode === 'look' && !b.done) { b.puff = 1.1; z.float(b.x, b.y - 1, '?', i ? '#c8b898' : '#fff0a8', 0.9); }
    });
    st.people.forEach((q, i) => { if (!i) return; const x = Math.round(q.x), y = Math.round(q.y); q.e.x = x; q.e.y = y; if (q.id === 'thole' && !q.said && st.t > 0.8) { q.said = true; z.float(x, y - 1, pickOf(SAY.late), LOOK.thole.color, 1.4); } });
    // somebody goes by you, or you go by them
    const place = R.placeOf(st, 0); if (rc.place && place !== rc.place && z.t > rc.passT && !rc.home) { rc.passT = z.t + 2.5; const o = st.people.slice(1).sort((a, b) => R.len(a.x - p.x, a.y - p.y) - R.len(b.x - p.x, b.y - p.y))[0]; if (place > rc.place && R.len(o.x - p.x, o.y - p.y) < 30) z.float(o.x, o.y - 1, SAY.pass[o.id], LOOK[o.id].color, 1.2); } rc.place = place;
    if (rc.home && z.t > rc.home + 2.2) finish(z); else if (st.over && !rc.home) { rc.home = z.t; W.log('The other three are home. Tolliver goes out and carries your beetle in.', 'muted'); }
  }
  function home(z, e, b) {
    const rc = z.rc, mine = e.i === 0, col = mine ? '#fff0a8' : EDGE[b.id];
    if (e.place === 1) {   // the ribbon: it stretches, breaks and comes down in pieces
      rc.ribbon = true; for (let y = Y2; y <= LAST; y++) fx.bits(z, rc.c.END, y, { n: 6, glyphs: '~\'-\\/', colors: ['#ff5a50', '#ff9080', '#ffd0c0'], speed: 26, life: 1.5, dir: 0, spread: 1.2, up: 5 });
      fx.wave(z, rc.c.END, b.y, { r: 34, t: 0.9, glyphs: '*·', color: '#ffe8a0', thick: 3 }); if (mine) { fx.shake(z, 3, 0.25); for (let i = 0; i < 5; i++) fx.bits(z, 12 + i * 21, BENCH[0], { n: 18, glyphs: '*\'·°', colors: ['#ffe080', '#ff9080', '#90c8ff', '#a8f070'], speed: 26, life: 1.6, up: 12, dir: -Math.PI / 2, spread: 1.1 }); }
    } else fx.wave(z, rc.c.END, b.y, { r: 12, t: 0.5, glyphs: '·', color: col });
    crowd(z, 'home', b.x, mine || e.place === 1); z.float(b.x - 4, b.y - 1, ['first', 'second', 'third', 'last'][e.place - 1], col, 1.8); if (mine) { rc.home = z.t; rc.won = e.place; }
  }

  // ---------------------------------------------------------------- what comes of it
  const CUP_PRIZE = [
    () => { G.give('twsilk', 2); G.give('twcutting', 2); return 'It comes with two skeins of silk and two cuttings.'; },
    () => { if (TWL.oddLot) { TWL.oddLot(); return 'You get something off the barrow as well, and I\'ve picked it for you to save you looking at the rest.'; } G.give('twsilk', 3); return 'It comes with three skeins of silk.'; },
    () => { if (G.data.items.twhotfoot) G.give('twhotfoot', 1); G.setFlag('twHotfootSold'); return 'It comes with a jar of hotfoot. Junior makes it, and he\'ll sell you more now that you\'ve got the cup.'; },
    () => { G.give('gloambeetle', 10); G.setFlag('twStripedLight'); G.give('twstripes', 1); return 'It comes with ten beetles, who all volunteered, and a striped glass for your lantern.'; },
    () => { G.setFlag('twStakesCup'); const P = TWL.plates, had = !P || (P.got && P.got('gold')); if (!had) P.win('gold', 'There\'s a gold plate under the cup, where a saucer would go.'); return 'We\'re putting the cup up in the square with your name on it.' + (had ? '' : ' The gold plate it stands on used to belong to a hare, and that\'s yours as well.'); },
  ];
  // Nothing off the naga may help here: races pay beetles, cuttings and silk, which are what calls it back (47-long-log.md 10).
  const ORD = ['first', 'second', 'third', 'last'];
  function finish(z) {
    const rc = z.rc, d = data(), st = rc.st, place = st.order.indexOf(0) + 1 || R.placeOf(st, 0), k = rc.c.k, ahead = st.order.filter((i) => i).map((i) => LOOK[st.people[i].id].name); rc.phase = 'end'; d.runs++; G.setFlag('twRaced'); G.addCount('twraces'); const say = []; let prize = null; const cup = d.kind !== 'open';
    if (cup && place === 1 && d.cups === k) { d.cups = k + 1; say.push(pye('First! That\'s ' + NAME(k) + ', and it\'s yours. ' + CUP_PRIZE[k]())); prize = 'cup'; }
    else if (cup) say.push(pye((place === 1 ? 'First! You\'ve already got that cup, though, so there\'s no prize this time.' : (ahead[0] === 'Tolliver Pye' ? 'I came first, as it happens.' : ahead[0] + ' came first.') + ' You\'re ' + ORD[place - 1] + '. ') + (place === 1 ? '' : pickOf(['You can have another go as soon as you like.', 'The cup\'s still on the shelf, and it doesn\'t cost anything to try again.', 'That was a good run, though. Your beetle looked pleased with itself.']))));
    else {
      const q = PRIZES[d.open.prize], n = place === 1 ? q.q : place === 2 ? Math.floor(q.q / 2) : 0; if (n) { G.give(q.id, n); prize = { id: q.id, q: n }; }
      say.push(pye(place === 1 ? 'First! ' + G.qtyName(q.id, n).replace(/^./, (c) => c.toUpperCase()) + ', and I\'ve counted them twice.' : n ? 'You\'re second, behind ' + (ahead[0] === 'Tolliver Pye' ? 'me' : ahead[0]) + '. You get ' + (n === 1 ? 'one ' + G.item(q.id).name.replace(/^an? /, '') : G.qtyName(q.id, n)) + ' for that.' : 'You\'re ' + ORD[place - 1] + ', so there\'s no prize this time. Your entry money goes on mending the benches.')); roll(d);
    }
    console.log('[race] done', NAME(k), d.kind, 'place', place, 'at', st.t.toFixed(1), 'prize', JSON.stringify(prize), 'cups', d.cups); for (const f of API.onDone) f({ kind: cup ? 'cup' : 'open', k, cup: k + 1, place, prize });
    W.log('The race is over: you came ' + ORD[place - 1] + '.' + (prize ? ' Tolliver has something for you.' : ''), place === 1 ? 'c-good' : 'muted'); G.emit('race', { kind: cup ? 'cup' : 'open', k, place }); const again = cup && nextCup() && place !== 1; G.ui.dialog(say, choices(again)); }
  function choices(again) {
    const d = data(), n = nextCup(), o = d.open, L = []; if (n) L.push({ label: (again ? 'race again for ' : 'race for ') + NAME(n - 1), cls: 'ffbtn', fn: () => enter('cup') });
    if (d.cups > 0) L.push({ label: 'an open race: ' + prizeText(o) + ' for first (' + (d.paid ? 'you\'ve paid' : G.costText({ fireflies: openFee(o), items: {} }) + ' to enter') + ')', cls: d.paid || G.canPay({ fireflies: openFee(o), items: {} }) ? 'ffbtn' : 'cant', fn: () => enter('open') });
    L.push({ label: W.zone && W.zone.id === 'tw_gallery' ? 'go back up' : 'not now', esc: true, fn: () => { if (W.zone && W.zone.id === 'tw_gallery') out(W.zone); } }); return L;
  }
  const poor = (z) => { G.ui.dialog([pye('You haven\'t got enough for the entry, I\'m afraid. I let Thole off once, and he still owes me.')], z && z.id === 'tw_gallery' ? choices() : null); };
  // at the top of the stairs, or asked at the barrow
  function ask() {
    const d = data(), n = nextCup(), first = !d.told; d.told = true;
    G.ui.dialog([pye(first ? 'It\'s down those stairs. You walk behind your beetle, it goes in front, and the first one through the ribbon wins a prize. There are five cups, and I\'m looking after all of them.' : n ? 'It\'s ' + NAME(n - 1) + ' next. ' + pickOf(['Junior still owes me for the last one, and he\'ll be trying hard.', 'Come down whenever you\'re ready.', 'The benches are full already, because I sold some of them twice.']) : 'You\'ve won all five! I still run open races, if you\'d like another go.')], choices());
  }
  function enter(kind) {
    const d = data(); if (kind === 'open' ? !d.cups : !nextCup()) kind = d.cups ? 'open' : 'cup'; if (kind === 'open' && !d.paid && !G.canPay({ fireflies: openFee(d.open), items: {} })) return poor(W.zone);
    d.kind = kind; if (W.zone && W.zone.rc) W.zone.rc.phase = 'left'; console.log('[race] go in', kind, NAME(courseNo())); W.goto('tw_gallery', START.x, START.y);
  }

  // ---------------------------------------------------------------- what you brought: c drops a cutting, x strings silk behind you
  const BRING = { c: { id: 'twcutting', use(z, st, p) { st.food.push({ x: p.x, y: p.y, by: 0, t: st.t }); z.float(p.x, p.y - 1, 'dropped', '#a8f070', 0.8); } }, x: { id: 'twsilk', use(z, st, p) { st.threads.push({ x: p.x, y: p.y }); fx.bits(z, p.x, p.y, { n: 10, glyphs: '~\'', colors: ['#f0f4ff'], speed: 14, life: 0.6 }); } } };
  window.addEventListener('keydown', (e) => {
    const q = BRING[e.key.toLowerCase()], z = W.zone; if (!q || e.repeat || e.metaKey || e.ctrlKey || e.altKey || !z || z.id !== 'tw_gallery' || !W.isActive() || !z.rc || z.rc.phase !== 'race' || z.rc.home) return;
    e.preventDefault(); if (!G.data.items[q.id] || !G.has(q.id)) return; const p = z.player; if (e.key.toLowerCase() === 'x' && z.rc.st.threads.some((t) => !t.cut && Math.abs(t.x - p.x) < 3 && R.runOf(t.y) === R.runOf(p.y))) return;
    G.take(q.id, 1); q.use(z, z.rc.st, p); console.log('[race] used', q.id);
  });

  // what your beetle is doing, in words and a bar of how tired it is
  const mood = (b) => 'Your beetle ' + (b.done ? 'is home' : b.hold > 0 ? (b.mode === 'curl' ? 'has curled up' : 'is stuck') : b.mode === 'bolt' ? 'is running' : b.mode === 'look' ? 'is looking round for you' : b.mode === 'curl' ? 'has curled up' : 'is trotting') + ', tired [' + '#'.repeat(Math.round(b.tired * 8)).padEnd(8, '-') + ']';
  const def = Object.assign({
    id: 'tw_gallery', name: 'the gallery', scale: 3, spawn: START, respawn: { zone: 'tw_gallery', x: START.x, y: START.y }, legend, entities: [],
    noVault: () => 'The wood\'s too soft to vault on. The pole would sink in and get stuck.',
    hudLine(z) {
      const rc = z.rc; if (!rc || (rc.phase !== 'race' && rc.phase !== 'line')) return null; const has = (k) => G.data.items[BRING[k].id] && G.qty(BRING[k].id), b = [has('c') ? 'c: drop a cutting (' + has('c') + ')' : '', has('x') ? 'x: string silk (' + has('x') + ')' : ''].filter(Boolean);
      return ['race', [rc.phase === 'race' ? ORD[R.placeOf(rc.st, 0) - 1] + ' of 4. ' + mood(rc.st.beetles[0]) : 'ready'].concat(b).join(', ')];
    },
    onEnter(z) {
      const d = data(); if (!d.kind || (d.kind === 'cup' && !nextCup())) d.kind = nextCup() ? 'cup' : 'open'; const c = course(courseNo()), k = c.k;
      z.rc = { c, phase: 'pick', st: null, cheer: 0, shoutT: 0, passT: 0, ribbon: false, home: 0 }; scenery(z); tip(z); if (z.player.x !== START.x || z.player.y !== START.y) W.teleport(START.x, START.y); G.discover('n_twgallery');
      W.log(d.runs ? NAME(k).replace(/^t/, 'T') + '. Tolliver tips three beetles out of a sack.' : 'The course is three tunnels, one above another. It goes along the top, back through the middle and along the bottom to a ribbon. Tolliver tips three beetles out of a sack onto the floor. "They\'re borrowed," he says, although you didn\'t ask.', 'muted');
    },
    onExit(z) { const d = data(); if (z.rc && z.rc.phase === 'race' && d.kind === 'open' && d.paid) { console.log('[race] left an open race'); roll(d); } },
    onFrame(z, dt) {
      const rc = z.rc; if (!rc) return; rc.cheer = Math.max(0, rc.cheer - dt * 0.5);
      if (rc.phase === 'pick') mill(z, dt);
      else if (rc.phase === 'line') { const n = Math.floor((z.t - rc.at) / 0.6); if (n > rc.count && n <= 3) { rc.count = n; z.float(rc.c.PEN + 2, 1, ['three', 'two', 'one'][n - 1], '#ffe8b0', 0.55); } for (const b of rc.st.beetles) dress(b.e, b, z); if (n >= 4) { rc.phase = 'race'; z.float(rc.c.PEN + 2, 1, 'go!', '#fff0a0', 0.9); fx.wave(z, rc.c.PEN, START.y, { r: 16, t: 0.5, glyphs: '·', color: '#ffe8b0' }); crowd(z, 'bolt', 40, true); console.log('[race] go'); } }
      else if (rc.phase === 'race') race(z, dt);
      else if (rc.phase === 'end' && !G.ui.dialogOpen()) out(z);   // walked off from Tolliver: nobody is left standing at the ribbon
    },
  }, TWL.LIGHT, { ambient: 0.95, ambientColor: '#ffd8a8' });
  Object.defineProperty(def, 'map', { enumerable: true, get: () => mapOf(G.state && G.state.zoneMemory ? courseNo() : 0) });
  G.registerZone(def);
  const API = { enter, ask, cups, nextCup, fee, onDone: [], data, course, NAME };
  TWL.race = API;
  G.registerNote({ id: 'n_twgallery', cat: 'places', title: 'the gallery', get text() { const n = cups(); return 'Tunnels in the soft wood under the long log, where they race beetles. Everybody runs behind their own, and nobody\'s allowed to carry one.' + (n >= 5 ? ' I\'ve won all five cups.' : n ? ' Cups so far: ' + R.COURSES.slice(0, n).map((c) => c.name).join(', ') + '.' : ''); } });
})();
