// THE LONG LOG: a hollow tree lying in the twilight wood, with a street down the middle of it. docs/wiki/47-long-log.md
// sections 2 and 3. Here: the beetle that shows the way (tw_back and the clearings), the outside (tw_logdoor) and the
// place (tw_log). Who lives there: longlog-people.js; the crown's grafts: longlog-crown.js; the race: longlog-race.js.
// Saved: flag twLogOpen; zoneData('tw_logdoor') = { knocked, told }; zoneData('tw_log') = { visits, tiles }.
(function () {
  const W = G.world, T = window.TWILIGHT_TUNING, TW = window.TWILIGHT_CORE, TWL = G.twilight, RFX = TWL.rfx, fx = W.fx, { LIGHT, WOOD_LEGEND } = TWL, AS = W.CELL_ASPECT;
  const back = () => G.zoneData('tw_back'), found = () => !!(back().found || {}).log, BEES = ['#8ab0ff', '#e890c8', '#a8a0ff'];

  // ---------------------------------------------------------------- the beetle at the gate
  // After the naga, one sits on the gate post and doesn't run. It goes through the wood ahead of you, clearing by clearing,
  // by the log's own way, and waits where it leaves each one. Lose the way and it is back at the gate.
  function steps(z, to) { const d = new Int32Array(z.w * z.h).fill(-1), q = [to.y * z.w + to.x]; d[q[0]] = 0; for (const k of q) { const x = k % z.w, y = (k - x) / z.w; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (y + b) * z.w + x + a; if (z.inside(x + a, y + b) && d[n] < 0 && !z.tileSolid(x + a, y + b)) { d[n] = d[k] + 1; q.push(n); } } } return d; }
  G.registerEntityKind('twleader', { layer: 3, verb: () => null, defaults: { solid: false, glyph: '•', color: '#ffe0a0', name: 'a gloaming beetle', desc: 'A gloaming beetle that isn\'t running away from you. It keeps walking a little way ahead and looking round to see if you\'re coming.', light: { radius: 4, color: '#c8a8ff', intensity: 1.2, flicker: 0.4 } },
    init(e, z) { e.way = steps(z, e.to); e.mv = 0; e.tw = 0; },
    onTick(e, dt, z) {
      e.tw += dt; const c = BEES[Math.floor(e.tw * 2) % 2]; if (c !== e._c) { e._c = c; e.color = c; e._rgb = W.rgb(c); }
      const p = z.player, d = Math.hypot(p.x - e.x, (p.y - e.y) * AS), k = e.y * z.w + e.x; if (e.way[k] === 0) { if (e.gone || d > 9) return; return; }
      if (d > (e.off ? 24 : 12)) return; e.off = true; e.mv += dt * Math.min(34, 20 + Math.max(0, 14 - d) * 2);
      while (e.mv >= 1) { e.mv -= 1; let b = null; const h = e.way[e.y * z.w + e.x]; for (const [a, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = e.way[(e.y + q) * z.w + e.x + a]; if (n >= 0 && n < h && (!b || Math.random() < 0.5)) b = [a, q]; } if (!b) { e.mv = 0; break; } if (b[1]) e.mv -= AS - 1; e.x += b[0]; e.y += b[1]; }
    },
    onStep(e) { W.logOnce('leader', 'The beetle walks round your foot and carries on.', 'muted'); } });
  G.on('zone', (id, z) => {
    if (!G.flag('twnagaDead') || G.flag('twLogOpen')) return; const wood = T.WOODS.includes(id); if (id !== 'tw_back' && !wood) return;
    if (id === 'tw_back') {   // the cell below the gate, wherever the map has it
      let g = null; const m = z.def.map; for (let y = 0; y < m.length && !g; y++) { const x = m[y].indexOf('G'); if (x >= 0) g = { x: x + 1, y: y + 1 }; } if (!g) return; z.spawn({ kind: 'twleader', id: 'tw_leader', x: Math.max(2, g.x - 9), y: g.y + 3, to: g });
      W.log('There\'s a beetle on the grass by the gate, and it doesn\'t run away when it sees you.', 'c-ff'); return;
    }
    const path = back().path || [], way = TWL.code('log'); if (back().square || path.length >= way.length || !path.every((s, i) => s === way[i])) return;
    const from = z.player, to = TWL.ARRIVE[way[path.length]], d = steps(z, to); let at = { x: from.x, y: from.y }; for (let i = 0; i < 14; i++) { const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => ({ x: at.x + a, y: at.y + b })).find((q) => z.inside(q.x, q.y) && d[q.y * z.w + q.x] >= 0 && d[q.y * z.w + q.x] < d[at.y * z.w + at.x]); if (!n) break; at = n; }
    z.spawn({ kind: 'twleader', id: 'tw_leader', x: at.x, y: at.y, to });
  });

  // ---------------------------------------------------------------- the outside: roots, a round door, and everybody waiting
  const DW = 150, DH = 44, DOOR = { x: 75, y: 13 }, DARR = { x: 75, y: DH - 4 };
  const doorMap = (() => {
    const K = G.mapkit.grid(DW, DH, 'Y', 9477);
    K.disc(75, 27, 60, 16, ','); for (let i = 0; i < 9; i++) { const a = K.r() * Math.PI; K.disc(75 + Math.cos(a) * 48, 27 + Math.sin(a) * 12, 10 + K.r() * 8, 4 + K.r() * 3, ','); } K.rect(70, 30, 80, DH - 1, ',');
    for (let i = 0; i < 380; i++) { const x = 2 + Math.floor(K.r() * (DW - 4)), y = 16 + Math.floor(K.r() * (DH - 18)); if (K.get(x, y) === ',') K.set(x, y, K.r() < 0.6 ? 'f' : 'b'); }
    // the end of the log: a disc of roots, half sunk, with arms running out over the grass
    K.disc(75, 6, 46, 11, 'r'); for (let i = 0; i < 9; i++) K.disc(75, 5, 39 - i * 4.2, 9.4 - i, i % 2 ? 'u' : 'q'); for (const [x, y, x2, y2] of [[34, 10, 12, 20], [44, 14, 30, 25], [106, 14, 120, 25], [116, 10, 138, 20]]) for (let k = 0; k <= 40; k++) { const u = k / 40; K.rect(Math.round(x + (x2 - x) * u), Math.round(y + (y2 - y) * u), Math.round(x + (x2 - x) * u) + 3 - Math.round(u * 2), Math.round(y + (y2 - y) * u) + (u < 0.6 ? 1 : 0), 'r'); }
    K.rect(66, 17, 84, 19, ','); for (let y = 17; y < DH; y++) K.rect(73, y, 77, y, ':', (c) => !'rqu'.includes(c));
    for (let x = 0; x < DW; x++) K.set(x, DH - 1, 'Y'); for (let y = 0; y < DH; y++) { K.set(0, y, 'Y'); K.set(DW - 1, y, 'Y'); } K.rect(71, DH - 1, 79, DH - 1, 'W'); return K.rows();
  })();
  const opened = () => !!G.flag('twLogOpen');
  // where the waiting ones sit: seven curved rows, all facing the door
  const ROWS = (() => { const o = []; for (let j = 0; j < 7; j++) for (let i = -9 - j; i <= 9 + j; i++) if (Math.abs(i) > 1) o.push({ x: 75 + i * 3 + (j % 2), y: Math.round(21 + j * 2 - Math.abs(i) * 0.16 * (1 + j * 0.05)), n: j }); return o; })();
  function waiting(z) {
    z.sit = ROWS.map((q, i) => ({ x: q.x, y: q.y, n: q.n, c: W.rgb(BEES[i % 3]), go: null }));
    fx.add(z, { life: 1e9, still: () => !z.goingIn, draw(pen) {
      const p = z.player; for (const b of z.sit) {
        if (b.in) continue; let x = b.x, y = b.y; if (z.goingIn) { const u = Math.max(0, (z.t - z.goingIn - b.n * 0.45 - (b.x % 5) * 0.09) * 0.42); if (u >= 1) { b.in = true; continue; } const v = u * u * (3 - 2 * u); x += (DOOR.x - b.x) * v; y += (DOOR.y + 3 - b.y) * v; if (Math.abs(x - p.x) < 2.5 && Math.abs(y - p.y) < 1) x += x < p.x ? -2 : 2; }   // round your feet
        const q = 0.5 + 0.5 * Math.sin(z.t * 1.6 + b.x * 0.7 + b.y); pen.put(x, y, '•', fx.mix(fx.fade(b.c, 0.65), [255, 240, 255], q * 0.25)); pen.glow(x, y, b.c, 0.14 + 0.12 * q); pen.glow(x + 1, y, b.c, 0.07); pen.glow(x - 1, y, b.c, 0.07);
      } } });
  }
  const SHUT = ['   .-------.   ', ' .\'  _____  \'. ', '/   |_____|   \\', '|      o      |', '\\             /', ' \'._________.\' '], AJAR = ['   .-------.   ', ' .\'·········\'. ', '/·············\\', '|·············|', '\\·············/', ' \'.·········.\' '];
  const thole = (t) => ({ who: 'behind the door', text: t });
  function knock(z) {
    const d = z.data, crest = G.has('nagatrophy'), more = [];
    if (!d.knocked) { d.knocked = true; more.push({ who: '', text: 'An eye looks out at you through the letterbox, and then an ear trumpet pokes out instead.' }); }
    more.push(thole(G.flag('twnagaDead') ? 'The naga\'s in BED? Well, if you ARE the naga, please go back to it. If you aren\'t, what\'s the word?' : 'Is the naga still out there? I\'m so sorry, but I can\'t open the door until it\'s gone.'));
    if (!G.flag('twnagaDead')) { G.ui.dialog(more); return; }
    G.ui.dialog(more, [crest ? { label: 'hold up the crest', fn: () => word(z) } : { label: 'tell him the naga\'s dead, louder', fn: () => word(z) }, { label: 'say you\'ll come back', esc: true, fn: () => {} }]);
  }
  function word(z) {
    const say = (t, s, x, y, c) => RFX.later(z, t, () => z.float(x, y, s, c, 1.3)), p = z.player; z.opening = true; console.log('[log] the word');
    if (G.has('nagatrophy')) { RFX.light(z, p.x, p.y, '#e0c060', 14, 2.4); W.log('The crest hums the first half of a word.', 'c-ff'); } else W.log('You shout "twi", which is as much of the word as you know.', 'c-ff');
    say(0.5, 'twi', p.x, p.y - 2, '#e8c860'); RFX.later(z, 0.5, () => fx.wave(z, p.x, p.y - 1, { r: 30, t: 0.9, glyphs: '·°', color: '#e8c860' }));
    say(1.7, 'light', DOOR.x + 2, DOOR.y - 1, '#c8b0ff'); RFX.later(z, 2, () => W.log('"Light!" says another voice behind the door, before it can stop itself.', 'c-acc')); say(2.9, 'JUNIOR!', DOOR.x - 6, DOOR.y - 2, '#e8a060');
    ['clunk', 'clack', 'clunk', 'rattle', 'clunk'].forEach((s, i) => { say(4 + i * 0.5, s, DOOR.x - 6 + i * 3, DOOR.y - (i % 2), '#d8c0a0'); RFX.later(z, 4 + i * 0.5, () => fx.shake(z, 2, 0.12)); });
    RFX.later(z, 6.8, () => {
      const e = z.find('tw_rounddoor'); if (e) { e.sprite = AJAR; e.spriteBg = '#5a3c20'; } z.goingIn = z.t; RFX.light(z, DOOR.x, DOOR.y + 4, '#ffc880', 50, 7); W.log('The door opens, and all the beetles get up at once and hurry in past your feet.', 'c-ff'); console.log('[log] the door opens');
    });
    RFX.later(z, 13.2, () => { G.setFlag('twLogOpen'); z.opening = false; const e = z.find('tw_rounddoor'); if (e) z.remove(e); z.spawn(doorSpec()); W.log('A woodlouse in a porter\'s cap looks up at you. "You\'d better come in too," he says.', 'c-acc'); });
  }
  const doorSpec = () => ({ kind: 'thing', id: 'tw_rounddoor', x: DOOR.x, y: DOOR.y, solid: true, remember: true, name: 'a round door', glyph: 'O', color: '#c89a60', sprite: opened() ? AJAR : SHUT, spriteAnchor: { x: 7, y: 2 }, spriteBg: opened() ? '#5a3c20' : '#3a2818', footprint: true, footprintBox: true, light: opened() ? { radius: 7, color: '#ffc880', intensity: 1.1, flicker: 0.1 } : { radius: 3, color: '#ffc880', intensity: 0.5 },
    verb: () => (opened() ? 'go in' : 'knock'), desc: () => (opened() ? 'A round door in the end of the log, standing open.' : 'A round door in the roots of a fallen tree, with a letterbox in it and a doorstep worn down by very small feet.'), onBump(e, z) { if (z.opening) return; if (opened()) W.goto('tw_log', LOG_IN.x, LOG_IN.y); else knock(z); } });
  G.registerZone(Object.assign({
    id: 'tw_logdoor', name: 'a fallen tree', scale: 3, map: doorMap, spawn: DARR, entries: { wood: DARR, door: { x: 75, y: 18 } }, respawn: { zone: 'tw_logdoor', x: DARR.x, y: DARR.y },
    legend: { Y: WOOD_LEGEND.Y, ',': WOOD_LEGEND[','], b: WOOD_LEGEND.b, f: WOOD_LEGEND.f,
      ':': { tile: ':', glyph: '·', color: ['#7a7090', '#706886'], name: 'a worn path', desc: 'A narrow path through the grass, going straight to the door.' },
      r: { tile: '#', glyphs: '╲╱│╱╲', opaque: false, color: ['#7a5c42', '#6e523a', '#866648'], bg: ['#20170f'], name: 'roots', desc: 'The roots of the fallen tree, as thick as your waist.' },
      u: { tile: '#', glyph: ' ', opaque: false, color: ['#5a4230'], bg: ['#2a1c12'], name: 'the end of a log', desc: 'The root end of the tree, with a door in the middle.' },
      q: { tile: '#', glyphs: '~≈~-', opaque: false, color: ['#9a7450', '#8a6846', '#a47c56'], bg: ['#22170f'], name: 'the end of a log', desc: 'The end of a fallen tree, as high as a church, with light showing all round the edge of the door.' },
      W: { tile: ':', glyph: '·', color: ['#6a6a9a'], name: 'the way back', desc: 'The way back into the wood.', onStep: (z) => TWL.out(z, 'back') } },
    entities: [],
    onEnter(z) {
      const bk = back(); z.spawn(doorSpec()); if (!opened()) waiting(z); G.discover('n_twlog');
      if (bk.cameIn) { W.log(opened() ? 'The trees thin out by the end of the log, and the door is open.' : bk.cameIn === 'punt' ? 'You took a wrong turning, and it has brought you out at a fallen tree with a door in it.' : 'The trees stop at a huge fallen tree with a door in the end of it. Rows of beetles are sitting on the grass, facing the door and waiting very politely.', 'c-ff'); bk.cameIn = null; }
    },
    onFrame(z) { RFX.run(z); },
  }, LIGHT));
  TWL.PLACE_AT.log = { zone: 'tw_logdoor', x: DARR.x, y: DARR.y }; TWL.SPOTS.logdoor = { arrive: DARR, knock: { x: DOOR.x, y: DOOR.y + 3 } };

  // ---------------------------------------------------------------- the inside
  // One straight street in a lying tree. x: 8 to 38 the roots, 38 to 166 the street with the square at SQ, then the crown and
  // its three boughs. The trunk narrows towards the crown. Everything stands on that plan, so you could draw it.
  const LW = 216, LH = 46, MY = 22, SQ = { x: 104, y: MY, rx: 20, ry: 12 }, HUB = { x: 176, y: MY }, LOG_IN = { x: 13, y: MY };
  const BOUGHS = { arm: { x: 207, y: 7 }, lamp: { x: 211, y: 22 }, leg: { x: 207, y: 37 } }, STAIRS = { x: 116, y: 31 }, STALLS = [{ x: 60, top: true }, { x: 60 }, { x: 146, top: true }, { x: 146 }], SPLITS = [48, 74, 132, 160];
  const half = (x) => 9.6 - (x - 38) / 128 * 1.8;   // half the street's height at column x
  const logMap = (() => {
    const K = G.mapkit.grid(LW, LH, 'X', 9478), wall = (x, y) => K.get(x, y) === 'X';
    K.disc(24, MY, 17, 10.5, '.'); for (let x = 36; x < 170; x++) { const h = half(x); K.rect(x, Math.round(MY - h), x, Math.round(MY + h), '.'); }
    K.disc(SQ.x, SQ.y, SQ.rx, SQ.ry, 'm'); K.disc(SQ.x, SQ.y, SQ.rx - 5, SQ.ry - 3.4, 'o'); K.disc(HUB.x, HUB.y, 12, 8, 'k');
    for (const b of Object.values(BOUGHS)) for (let u = 0; u <= 1; u += 0.01) K.disc(HUB.x + (b.x - HUB.x) * u, HUB.y + (b.y - HUB.y) * (0.5 - Math.cos(u * Math.PI) / 2), 4 - u * 1.2, 2.4 - u * 0.7, 'k');
    // knotholes: the stalls' recesses
    for (const s of STALLS) K.disc(s.x, s.top ? Math.round(MY - half(s.x)) : Math.round(MY + half(s.x)), 10, 3.4, 'n', (c) => c === 'X');
    // the pale track, worn down the middle, and round the square
    for (let x = 10; x < HUB.x - 6; x++) for (let y = MY - 2; y <= MY + 2; y++) { const c = K.get(x, y); if (c === '.' || c === 'k') K.set(x, y, 't'); if (c === 'm') K.set(x, y, 't'); }
    // evening through the splits in the roof: slanting bars, evenly spaced
    for (const s of SPLITS) for (let y = 0; y < LH; y++) for (let x = s - (y - MY) - 3; x <= s - (y - MY) + 3; x++) { const c = K.get(x, y); if (c === '.') K.set(x, y, 'l'); else if (c === 't') K.set(x, y, 'L'); }
    // the rim of the wood, then grain
    const out = []; for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) { if (!wall(x, y)) continue; let d = 9; for (let j = -4; j <= 4; j++) for (let i = -8; i <= 8; i++) { const c = K.get(x + i, y + j); if (c && !'Xgv'.includes(c)) d = Math.min(d, Math.max(Math.abs(i) / 2, Math.abs(j))); } if (d <= 1) out.push([x, y, 'v']); else if (d <= 4) out.push([x, y, 'g']); } for (const [x, y, c] of out) K.set(x, y, c);
    // the tangle at the root end
    for (let i = 0; i < 34; i++) { const a = K.r() * Math.PI * 2, x = Math.round(24 + Math.cos(a) * 15), y = Math.round(MY + Math.sin(a) * 9); if (Math.abs(y - MY) > 3 && K.get(x, y) === '.') K.set(x, y, 'r'); }
    // benches round the square, in the ring between the track and the open middle
    for (const [i, j] of [[-10, -8], [10, -8], [-10, 8], [10, 8]]) K.rect(SQ.x + i - 2, SQ.y + j, SQ.x + i + 2, SQ.y + j, 'b');
    for (let i = -2; i <= 2; i++) { K.set(STAIRS.x + i, STAIRS.y, 's'); K.set(STAIRS.x + i, STAIRS.y + 1, 's'); }
    for (let y = MY - 1; y <= MY + 1; y++) K.rect(6, y, 10, y, 't'); for (let y = MY - 1; y <= MY + 1; y++) K.set(6, y, 'D'); return K.rows();
  })();
  const DAY = '#3a2430';
  const legend = {
    X: { tile: '#', glyph: ' ', color: ['#1a120c'], name: 'solid wood', desc: 'Solid wood.' },
    g: { tile: '#', glyphs: '~─≈─', color: ['#5a4230', '#4e3828', '#644a34'], bg: ['#1c130d', '#1a120c'], name: 'the inside of the log', desc: 'The grain runs the whole length of the street.' },
    v: { tile: '#', glyph: '▒', color: ['#8a6a4a', '#7e6042', '#947250'], bg: ['#2a1d13'], name: 'the inside of the log', desc: 'A wooden wall with things pinned up along it: a lost glove, a recipe and a complaint about noise.' },
    '.': { tile: '_', glyphs: '··.·', color: ['#6a543e', '#624e3a'], bg: ['#17110c', '#19120d'], name: 'a wooden floor', desc: 'A clean wooden floor.' },
    t: { tile: '_', glyph: '·', color: ['#a88e6c', '#9c8464'], bg: ['#261c13', '#281e15'], name: 'the street', desc: 'The middle of the street, worn pale by everybody\'s feet.' },
    l: { tile: '_', glyph: '·', color: ['#c89aa0', '#b88a98'], bg: [DAY], name: 'a bar of evening', desc: 'A bar of evening light from a split in the roof. It never moves, so the floor has faded underneath it.' }, L: { tile: '_', glyph: '·', color: ['#e8bcae', '#dcaea6'], bg: ['#4a2e36'], name: 'a bar of evening', desc: 'A bar of evening light from a split in the roof. It never moves, so the floor has faded underneath it.' },
    m: { tile: '_', glyphs: '"\',"', color: ['#5e7a50', '#567048'], bg: ['#1a2016'], name: 'moss', desc: 'Moss, growing under a hole in the roof where a branch used to be.' },
    o: { tile: '_', glyphs: '\'·"', color: ['#8a9a70', '#a08a90', '#7e8e68'], bg: ['#2c2a30', '#302a34'], name: 'the open square', desc: 'The sky is straight above you here, pink at one side and blue at the other.' },
    k: { tile: '_', glyphs: '=-~=', color: ['#7a7684', '#6e6a78'], bg: ['#17161c'], name: 'dead wood', desc: 'Dry grey wood that used to be the top of the tree.' },
    n: { tile: '#', glyph: '░', opaque: false, color: ['#6a4e34'], bg: ['#120c08'], name: 'a knothole', desc: 'A knothole as big as a room.' },
    r: { tile: '#', glyphs: '╲╱', opaque: false, color: ['#8a6848', '#7a5c40'], bg: ['#17110c'], name: 'a root', desc: 'The end of a root that has come in through the wall, with a coat hung on it.' },
    b: { tile: '#', glyph: '▬', opaque: false, low: true, color: ['#b8905c'], bg: ['#1a2016'], name: 'a bench', desc: 'A bench made of half a twig.' },
    s: { tile: ':', glyph: '≡', color: ['#ffd9a0', '#f0c890'], bg: ['#3a2614'], name: 'stairs down', desc: 'Stairs down into the soft wood.', onStep: (z) => TWL.logStairs(z) },
    D: { tile: ':', glyph: '∙', color: ['#8a80b8'], name: 'the door', desc: 'The round door, and the wood outside it.', onStep: () => W.goto('tw_logdoor', 75, 18) },
  };
  // hanging lanterns down both sides of the street; the more people have opened up, the more of them are lit
  const LAMPS = [44, 53, 67, 78, 128, 138, 154, 163].flatMap((x, k) => [{ x, y: MY - 6, k }, { x, y: MY + 6, k }]);
  const lively = () => (TWL.logLife ? TWL.logLife() : 0);   // 0..1: how much of the street is open (longlog-people.js)
  G.registerEntityKind('twloglamp', { layer: 4, verb: () => null, defaults: { solid: false, glyph: 'o', color: '#6a5a48', name: 'a lantern', desc: 'A lantern made out of a beetle\'s old wing case. It\'s only lit when there are enough people about to need it.' },
    init(e) { const on = lively() * 8 > e.k; e.on = on; e.color = on ? '#ffd27a' : '#5a4c3e'; if (on) e.light = { radius: 5, color: '#ffc070', intensity: 0.85, flicker: 0.12 }; } });
  TWL.logLamps = (z) => { for (const e of z.entities.slice()) if (e.kind === 'twloglamp' && !e.on && lively() * 8 > e.k) { z.remove(e); z.spawn({ kind: 'twloglamp', id: e.id, k: e.k, x: e.x, y: e.y }); fx.bits(z, e.x, e.y, { n: 8, glyphs: '*·', colors: ['#ffd27a'], speed: 14, life: 0.5 }); } };
  // the beetles that came in live in the walls: they walk along them, over your head, more of them the livelier it is
  function walkers(z) {
    const n = 26 + Math.round(lively() * 50), B = Array.from({ length: n }, (_, i) => ({ u: fx.hash(i, 3, 1), v: 0.6 + fx.hash(i, 5, 2) * 1.4, top: i % 2, c: W.rgb(BEES[i % 3]), d: i % 4 < 2 ? 1 : -1 }));
    fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen) { for (const b of B) { const x = 38 + (((b.u * 128 + z.t * b.v * b.d) % 128) + 128) % 128; if (Math.abs(x - SQ.x) < SQ.rx + 1 || STALLS.some((s) => !!s.top === !!b.top && Math.abs(s.x - x) < 11)) continue; const y = b.top ? MY - half(x) - 1 : MY + half(x) + 1; pen.put(x, y, '•', b.c); pen.glow(x, y, b.c, 0.2); } } });
  }
  G.registerZone(Object.assign({
    id: 'tw_log', name: 'the long log', scale: 3, map: logMap, spawn: LOG_IN, entries: { door: LOG_IN, gallery: { x: STAIRS.x, y: STAIRS.y - 2 } }, respawn: { x: LOG_IN.x, y: LOG_IN.y }, legend,
    entities: LAMPS.map((l, i) => ({ kind: 'twloglamp', id: 'tw_loglamp' + i, k: l.k, x: l.x, y: l.y })),
    onEnter(z) { const d = z.data; d.visits = (d.visits || 0) + 1; G.discover('n_twlogin'); walkers(z); for (const f of TWL.logEnter) f(z); if (d.visits === 1) RFX.later(z, 1.6, () => { if (!G.ui.dialogOpen()) TWL.people.PEOPLE.thole(); }); if (d.visits === 1) W.log('A street runs the whole length of the tree. It\'s dark, and there\'s a face looking at you from nearly every window.', 'c-ff'); },
    onFrame(z, dt) { RFX.run(z); for (const f of TWL.logFrame) f(z, dt); },
  }, LIGHT, { ambient: 0.5, ambientColor: '#c89a78' }));
  TWL.logEnter = []; TWL.logFrame = [];
  TWL.logStairs = (z) => { if (TWL.race && TWL.race.enter && G.data.zones.tw_gallery) return TWL.race.ask ? TWL.race.ask(z) : TWL.race.enter('cup'); };
  G.registerNote({ id: 'n_twlog', cat: 'places', title: 'a fallen tree', get text() { return 'A fallen tree in the twilight wood, with a round door in the end of it' + (opened() ? ', which is open now.' : '. The gloaming beetles were all walking here. The door\'s shut, and I need to know a password to get in.'); } });
  G.registerNote({ id: 'n_twlogin', cat: 'places', title: 'the long log', text: 'A street inside the fallen tree: the roots by the door, then the shops, the square under the hole in the roof, and the dead crown at the far end. They shut the door when the naga came, and it stayed shut until I knocked.' });
  TWL.log = { MY, SQ, HUB, BOUGHS, STAIRS, STALLS, half, LOG_IN, opened, lively, steps };
})();
