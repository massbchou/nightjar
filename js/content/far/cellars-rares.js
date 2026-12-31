// THE FAR CELLARS' OWN RARE PLACES (docs/wiki/78-lich-extension.md section 6; the rules are at the head of rares.js): the round grave and the ballroom. The other three are in cellars-rares-more.js.
(function () {
  const FAR = G.farground, W = G.world, L = G.lich, RL = G.realm, fx = W.fx, T = FAR.themes.cellars, AS = W.CELL_ASPECT, { dim, mix } = L, { hash, soft } = fx, say = (t, c) => W.log(t, c || 'c-acc');

  // ================================================================ THE ROUND GRAVE. A stronger lich, as strong as your wins and half as many again (three at least), in a zone of its own.
  // His fight is lich-boss.js, told by the zone's `lich` (see "ANOTHER ROOM OF HIS" there) what it would else ask of the rematch book: so nothing here touches your wins, the call
  // you've paid for, the great candle, the rooms he's shown you, or anything about the tower. Every round up to his own applies but the third: the candle wheel that falls down
  // the tower isn't here. What the room has to keep of his is its shape (L.inRoom, the nine niches, four pillars and four windows): the rest is earth.
  const GRAVE = 'tw_far_grave', R0 = L.ROOM, DOES = L.ROOM_DOES, NOT = [3], grave = () => { const t = FAR.trip(); return (t && t.grave) || null; }, NAGA = window.REALM_TUNING.NAGA;
  FAR.lichRound = () => Math.max(3, Math.ceil(1.5 * G.rematch.wins('lich'))); FAR.sides.push(GRAVE); FAR.lasting.push('lichwick');
  const times = (n) => (n === 1 ? 'once' : n + ' times');

  // ---------------------------------------------------------------- the grave from above, in the cellars: a round hole with steps going down, and its lid pulled half off. Not to be turned round: there's writing on it
  const STONE = { name: 'a round lid', desc: 'The lid of the grave, a round slab as thick as a mattress. It\'s covered in dates, and there\'s room for a few more.', solid: true };
  FAR.rare({ id: 'celgrave', theme: 'cellars', w: 47, h: 17, noflip: true, doors: [[23, 16]], marks: [[23, 13]], near: ['knock, knock', '#c89cff'], shut: 'A heavy stone lid has slid shut somewhere near here.',
    draw(P) { P.rect(0, 0, 47, 17, 'wall'); P.rect(2, 2, 43, 14, 'lawn'); P.rect(20, 11, 7, 6, 'path');
      const HX = 18, HY = 6.4, LX = 33, LY = 6.4, rows = [];
      const DATES = ['', '3 MAR 9 JUN', '30 OCT 1 FEB', '12 MAY 7 SEP', '2 APR 28 NOV', '5 AUG 6 AUG', ''], inLid = (x, y) => Math.hypot((x - LX) / 10.6, (y - LY) / 4.7), inHole = (x, y) => Math.hypot((x - HX) / 12.4, (y - HY) / 5), cell = (i, j) => { const x = i + 6, y = j + 2, l = inLid(x, y), h = inHole(x, y); if (l <= 1) { const row = DATES[Math.round(y - LY + 3.4)] || '', g = row[Math.round(x - LX + (row.length - 1) / 2)]; return { lid: true, c: l > 0.88 ? '#d8d2e0' : '#c4bcd0', b: l > 0.88 ? '#6a6478' : '#565064', g: l > 0.88 || !g || g === ' ' ? '\u00a0' : g }; } const k = Math.max(0, 1 - h); if (h > 0.86) return { c: '#a89c88', b: '#4c4238', g: hash(x, y, 2) < 0.4 ? '.' : '\u00a0' }; const down = Math.abs(x - HX) < 8; return down && y > HY - 3.4 ? { c: L.hx(mix('#2a2030', '#d0b89a', (y - HY + 4) / 9)), b: L.hx(mix('#07050a', '#5a4a3a', (y - HY + 4) / 9.4)), g: '▔' } : { c: '#3a2c40', b: '#07050a', g: '\u00a0' }; };
      for (let y = 2; y <= 11; y++) { let s = ''; for (let x = 6; x <= 44; x++) s += inLid(x, y) <= 1 || inHole(x, y) <= 1 ? (cell(x - 6, y - 2).g === '\u00a0' ? '¬' : cell(x - 6, y - 2).g) : ' '; rows.push(s); }
      P.art(6, 2, rows, { name: STONE.name, desc: STONE.desc, solid: true, paint: (c, i, j) => { const q = cell(i, j); return { color: q.c, bg: q.b }; } }); },
    use: { part: STONE.name, name: 'the round grave', verb: (q) => (FAR.rareOpen(q) ? 'climb down' : null), free: true,
      can(z, q) { if (FAR.rareOpen(q)) return true; say('The lid has slid shut and you can\'t shift it.', 'muted'); return false; },
      ask: () => ((n, w) => 'The lich is buried down there, but he keeps getting up. He\'s as strong as the one in the tower gets after you\'ve beaten him ' + times(n) + '. So far you\'ve beaten the one in the tower ' + times(w) + '.\n\nThe lid will slide shut behind you, and it won\'t open again until you\'ve beaten him.' + (FAR.trip().coffin ? ' The coffin you bought is no use down there.' : ''))(FAR.lichRound(), G.rematch.wins('lich')),
      go(z, q) { const t = FAR.trip(); t.side = GRAVE; t.grave = { x: z.player.x, y: z.player.y, n: FAR.lichRound(), won: false }; FAR.begin(z, q); W.goto(GRAVE, STEPS.x, STEPS.y - 3); } } });

  // ---------------------------------------------------------------- the grave from inside
  const STEPS = { x: R0.x, y: R0.y + 17, w: 6, h: 6 };   // the way up: its middle and its top step; y is the lowest of them
  Object.assign(L.KIND, {
    graveearth: { tile: '.', name: 'packed earth', desc: 'Earth, trodden flat by the lich walking up and down.' },
    graveslab: { tile: '=', name: 'a round slab', desc: 'The bottom of the grave is a round stone slab, with twenty candles standing round the edge of it.' },
    gravewall: { tile: '#', name: 'earth', desc: 'Solid earth, with roots in it.' },
    graveface: { tile: '^', name: 'an earth wall', desc: 'A wall of earth with roots, stones and the odd bone sticking out of it.' },
    graveroot: { tile: '^', name: 'a root', desc: 'A thick root that comes down through the roof and goes on into the floor.' },
    graveheap: { tile: '^', name: 'a heap of earth', desc: 'A heap of loose earth with a spade stuck in it.' },
    gravepane: { tile: '^', name: 'a boarded-up tunnel', desc: 'A tunnel with boards nailed over it. There\'s a draught coming through the gaps.' },
    gravestep: { tile: ':', name: 'the steps', desc: 'The steps up to the lid, cut out of the earth.', onStep: () => climb() },
  });
  const P = L.graveRoom = (() => {
    const w = R0.w, h = R0.h, P = L.paint(w, h), In = L.inRoom, top = '#241a12', slab = (x, y) => Math.hypot((x - R0.x) / 19, (y - R0.y) / 10), faceY = (x) => { for (let y = 0; y < h; y++) if (In(x, y)) return y; return -1; };
    // the floor: trodden palest in a ring round the slab and up to the steps, darker and rougher towards the walls
    P.each(0, 0, w - 1, h - 1, (x, y) => { if (!In(x, y)) return null; const d = slab(x, y), worn = Math.max(0, 1 - Math.abs(d - 1.55) * 2.2, (Math.abs(x - R0.x) < 6 && y > R0.y ? 0.7 : 0)), n = soft(x * 0.11, y * 0.23), r = hash(x, y, 1); return { k: 'graveearth', g: r < 0.05 ? '.' : r < 0.075 ? ',' : r < 0.088 ? 'o' : r < 0.094 ? '°' : ' ', c: r < 0.088 && r > 0.075 ? '#8a7a68' : '#6a5238', b: mix(dim('#33261b', 0.72 + 0.5 * n), '#5a452f', worn * (0.45 + 0.3 * n)) }; });
    // solid earth all round, and the face of it where you see one: turf hanging down at the top, then three layers with stones and bones in them
    const near = (x, y) => { for (let j = -2; j <= 2; j++) for (let i = -4; i <= 4; i++) if (In(x + i, y + j)) return true; return false; };
    P.each(0, 0, w - 1, h - 1, (x, y) => (!In(x, y) && near(x, y) ? { k: 'gravewall', g: hash(x, y, 2) < 0.12 ? '·' : ' ', c: dim(top, 2), b: dim(top, 0.8 + hash(x >> 2, y, 3) * 0.3) } : null));
    P.when(() => { for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (In(x, y) && !In(x, y - 1)) for (let j = -2; j < 9; j++) { const wave = Math.round(soft(x * 0.13, 3) * 2.4 - 1), layer = j < 0 ? 0 : j + wave < 2 ? 1 : j + wave < 5 ? 2 : 3, base = [top, '#3a2c1c', '#4e3622', '#5c3a26'][layer], r = hash(x, y - 9 + j, 6), hang = j >= 0 && j < 1 + Math.floor(hash(x, 7, 7) * 3.4) && hash(x, 9, 9) < 0.55;
      P.set(x, y - 9 + j, Object.assign({ k: 'graveface', b: dim(base, 0.88 + hash(x >> 1, y + j, 8) * 0.24) }, j === -1 ? { g: '"', c: '#6a7a42', b: '#2c3018' } : j === -2 ? { g: ' ', b: '#1c2010' } : hang ? { g: hash(x, j, 3) < 0.3 ? '╎' : '│', c: '#8a7048' } : j === 8 ? { g: '▄', c: '#33261b' } : r < 0.035 ? { g: '●', c: '#8c8478' } : r < 0.05 ? { g: 'o', c: '#746a5e' } : r < 0.06 ? { g: '¬', c: '#d8ceb4' } : r < 0.1 ? { g: '.', c: dim(base, 1.7) } : { g: ' ' })); } });
    // the nine niches: coffins stood on end, which is where his dead come from
    const BOX = [' ▗▄▄▄▖ ', ' /   \\ ', '/ ─┼─ \\', '|  │  |', '|  │  |', ' \\   / ', ' |   | ', ' ▀▀▀▀▀ ']; for (const q of L.NICHES) { P.each(q.x - 3, q.y - 8, q.x + 3, q.y - 1, (x, y) => { const i = Math.abs(x - q.x), j = y - q.y + 8, wide = j === 0 || j > 4 ? 2 : j < 2 ? 2 : 3; return i <= wide ? { g: ' ', c: '#d8b878', b: dim('#6e4a2a', (i === wide ? 0.72 : 1) * (1.12 - j * 0.045)) } : { g: ' ', b: '#1c130c' }; }); P.art(q.x - 3, q.y - 8, BOX, { c: (c) => ('─┼│'.includes(c) ? '#e8c884' : '#2c1a0e') }); }
    // the slab: worn stone, two lines cut in it, and a flame in the middle
    P.oval(R0.x, R0.y, 20.4, 10.8, (x, y, d) => (d > 0.93 ? { k: 'graveearth', g: ' ', b: '#150e0a' } : null));
    P.oval(R0.x, R0.y, 19, 10, (x, y, d) => { if (d > 0.985) return { k: 'graveslab' }; const crack = Math.abs((y - R0.y) - (x - R0.x) * 0.24 - 2.4 + soft(x * 0.4, 5) * 2.6) < 0.5 && x > R0.x + 2; return { k: 'graveslab', g: crack ? '~' : ' ', c: '#2c2a30', b: d > 0.9 ? '#6e6c74' : dim(d > 0.6 && d < 0.82 ? '#45444c' : '#55545c', 0.92 + 0.16 * hash(x >> 1, y, 4)) }; });
    P.when(() => [['HERE LIES THE LICH', -1], ['AND HERE HE LIES AGAIN', 1]].forEach(([t, up]) => Array.from(t).forEach((c, i) => { const x = i - (t.length - 1) / 2; P.set(Math.round(R0.x + x), Math.round(R0.y + up * 6), { g: c, c: '#8f8b9c' }); })));
    P.art(R0.x - 3, R0.y - 2, ['   ,   ', '  / \\  ', ' ( ) ) ', '  \\_/  '], { c: '#c89cff' });
    // four roots down through the roof, where his pillars are, and what they send out along the floor
    P.when(() => L.PILLARS.forEach((q, k) => { for (let n = 0; n < 7; n++) { let x = q.x, y = q.y + 1, a = n / 7 * Math.PI * 2 + k; for (let i = 0; i < 22; i++) { a += (hash(i, n, k + 11) - 0.5) * 0.7; x += Math.cos(a) * 1.5; y += Math.sin(a) * 0.8; const X = Math.round(x), Y = Math.round(y), o = P.get(X, Y); if (!o || o.k !== 'graveearth' || slab(X, Y) < 1.1) break; P.set(X, Y, { g: i > 16 ? '·' : Math.abs(Math.cos(a)) > 0.8 ? '~' : Math.cos(a) * Math.sin(a) > 0 ? '\\' : '/', c: dim('#9a7a4e', 1.05 - i * 0.03) }); } } }));
    for (const q of L.PILLARS) P.art(q.x - 4, q.y - 5, [' ▓███▓██ ', ' ▐█▓██▓▌ ', '  ▓██▓█  ', '  █▓███  ', ' ▐██▓██▌ ', ' ▓█▓███▓ ', '▟█▓██▓██▙', '▀▘▀▀▘▀▝▀▀'], { k: 'graveroot', c: (c, i, j) => dim(c === '▓' ? '#6a4e30' : '#8c6a42', 1.2 - i * 0.075), b: (c, i) => ('█▓'.includes(c) ? L.hx(dim('#4a3420', 1.2 - i * 0.075)) : null) });
    // the four tunnels, where his windows are, with boards nailed over them
    const boards = (x0, y0, x1, y1, up) => P.each(x0, y0, x1, y1, (x, y) => { const n = up ? Math.floor((x - x0) / 4) : Math.floor((y - y0) / 2), gap = up ? (x - x0) % 4 === 3 : (y - y0) % 2 === 1; return { k: 'gravepane', g: gap ? (up ? '▕' : '▁') : hash(x, y, 4) < 0.1 ? '•' : hash(x >> 2, y, 5) < 0.3 ? '─' : ' ', c: gap ? '#0c0806' : '#c0a078', b: dim('#7a5834', 0.85 + hash(n, x0, 3) * 0.35) }; });
    const n = faceY(R0.x); boards(R0.x - 6, n - 8, R0.x + 6, n - 2, true); boards(3, 32, 4, 46); boards(145, 32, 146, 46); boards(R0.x - 8, R0.y + 26, R0.x + 8, R0.y + 27, true);
    // heaps of what he has dug out, and the steps up
    for (const [x, y] of [[47, 62], [103, 62], [15, 48], [135, 48]]) P.art(x - 5, y - 3, ['     │     ', '   ▂▄┼▄▂   ', ' ▂▅█████▅▂ '], { k: 'graveheap', c: (c) => ('│┼'.includes(c) ? '#c8b088' : '#5e4630'), b: (c) => (c === '┼' ? '#5e4630' : null) });
    P.each(STEPS.x - STEPS.w, STEPS.y, STEPS.x + STEPS.w, STEPS.y + STEPS.h, (x, y) => { const j = y - STEPS.y, u = j / STEPS.h; return { k: 'gravestep', g: Math.abs(x - STEPS.x) === STEPS.w ? '█' : '▔', c: Math.abs(x - STEPS.x) === STEPS.w ? '#1c130c' : mix('#8a6e4c', '#d8c09a', u), b: mix('#3e2e20', '#80684a', u) }; });
    return P;
  })();

  // the lid over the steps: z._lid runs from 0 (off, and the light of the cellar on the floor) to 1 (shut)
  const lid = (z) => fx.add(z, { life: 1e9, layer: 'ground', draw(pen) {
    const to = z._lidTo; if (z._lid !== to) { const was = z._lid, d = (z.t - (z._lidT == null ? z.t : z._lidT)) / 1.5; z._lid = to > was ? Math.min(to, was + d) : Math.max(to, was - d); if (z._lid === to && to === 1) { fx.shake(z, 6, 0.4); fx.bits(z, STEPS.x, STEPS.y + 2, { n: 40, w: 14, h: 4, glyphs: '.,:\'', colors: ['#8a6e4c', '#5a452f'], speed: 20, life: 1, up: 4 }); } } z._lidT = z.t;
    const c = { x: STEPS.x, y: STEPS.y + 1 }; if (z._lid < 1) for (let j = -8; j <= 8; j++) for (let i = -17; i <= 17; i++) { const r = Math.hypot(i / 17, j / 8); if (r > 1 || Math.hypot((i + 36 * (1 - z._lid)) / 17.5, j / 8.3) <= 1) continue; pen.glow(c.x + i, c.y + j, [226, 206, 164], 0.42 * (1 - r * r * 0.5)); } } });
  const climb = () => { const z = W.zone, g = grave(); if (!z || z.id !== GRAVE || !g) return; if (g.won && !z._ending) { const t = FAR.trip(); return W.goto('tw_far_' + t.key, g.x, g.y); } if (!(z._saidT > z.t)) { z._saidT = z.t + 5; say(g.won ? 'The lid hasn\'t opened yet.' : 'The lid is shut, and you can\'t move it from underneath.', 'muted'); } };

  // ---------------------------------------------------------------- what his fight asks of this room
  const HERE = {
    room: P, sheet: [[150, 104, 62], [92, 62, 36]], stands: () => { const g = grave(); return !!(g && !g.won); },
    fight(e, z) {
      const g = grave(), n = g ? g.n : FAR.lichRound(), own = RL.T.GROWS.lich, m = 1 + own.atk * n, hard = FAR.trip() ? FAR.hard() : 1, on = Object.keys(L.ROUNDS).map(Number).sort((a, b) => a - b).filter((k) => k <= n && !NOT.includes(k)); for (const k of on) L.ROUNDS[k].setup(e, z);
      e._graveRounds = on; e.rlBoss = 'lich'; e.rlAgain = false;   // rlBoss: nothing that multiplies a blow kills him without his ending (engine.js). He's dead in the book, so the rails never count this one
      const f = { again: true, wins: n, step: 0, extra: n, hp: (1 + own.hp0 + own.hp * n) * hard, atk: m * hard, rounds: on.map((k) => L.ROUNDS[k].name) }; z.rlFoe = { id: 'lich', e, atk: f.atk, grown: m, more: n }; console.log('[far] the grave: round', n, JSON.stringify(f)); return f;
    },
    won(e, z) {   // at the last blow, whatever happens in the seconds his ending takes
      const g = grave(); if (!g || g.won) return; g.won = true; const two = ([a, b]) => { let k = 0; for (let i = 0; i < 2; i++) k += a + Math.floor(Math.random() * (b - a + 1)); return k; }, b = { lichshield: two(NAGA.scales(g.n)), lichgilt: two(NAGA.teeth(g.n)), lichspark: two(NAGA.venoms(g.n)), lichwick: 1 };
      for (const [id, k] of Object.entries(b)) if (k) FAR.find(z, id, k, { x: e.x, y: e.y }); say('The lich leaves you ' + FAR.said(b) + '. That\'s twice what you\'d get from the one in the tower.', 'c-good'); console.log('[far] grave won at round', g.n, JSON.stringify(b)); G.save();
    },
    left(z, at) { z._lidTo = 0; if (at) { fx.shake(z, 3, 0.8); say('The lid slides open again, so you can climb back up the steps.', 'c-good'); } },
  };
  { const real = G.data.zones.tw_lich5, def = {}; for (const k of Object.keys(real)) if (!['map', 'legend', 'wakes', '_wakes', 'respawn', 'music', 'lichFight'].includes(k)) def[k] = real[k];
    Object.assign(def, { id: GRAVE, name: 'a round grave', farSide: 'cellars', keepsJar: true, beetleOut: () => false, lich: HERE, lightCap: false, ambient: 0.5, ambientColor: '#d8c09a', stock: () => FAR.stock(), job: () => FAR.jobBox(), spawn: { x: STEPS.x, y: STEPS.y - 3 }, entries: {}, entities: [], map: null, legend: null,
      onEnter(z) { const g = grave(); z._lid = z._lidT = null; z._lid = g && !g.seen && !g.won ? 0 : g && g.won ? 0 : 1; z._lidTo = g && g.won ? 0 : 1; lid(z); DOES.tw_lich5.enter(z); if (g && !g.seen) { g.seen = true; say('The lid slides shut over your head.', 'c-bad'); } }, onFrame: (z, dt) => L.frame(z, dt) });
    DOES[GRAVE] = { frame: (z, dt) => DOES.tw_lich5.frame(z, dt) }; const home = () => T.yard || { zone: 'tw_back', x: G.data.zones.tw_back.entries.gate.x, y: G.data.zones.tw_back.entries.gate.y };
    G.registerZone(G.mapkit.late(def, () => { const map = P.rows(); return { map, legend: P.legend }; })); Object.defineProperty(G.data.zones[GRAVE], 'respawn', { enumerable: true, configurable: true, get: home }); }
  G.registerFlow({ id: 'lich in the far cellars', from: 'far', in: [], out: ['lichshield', 'lichgilt', 'lichspark', 'lichwick'] });

  // ================================================================ THE BALLROOM. Follow my leader, to a beat. The floor is squares, and the dancers are one long line of couples: on every beat each couple steps
  // on to the square that the couple in front has just left. You're one of them (B.you of them are ahead of you), so what you do next is always being done in front of you. Four dances: round the
  // edge, then wherever the leader goes, then with rests in, each quicker. What they pay is held (trip.ball.held) until you bow out; walk into anybody or be left behind and you lose it, and they come for you.
  // Boots and drinks don't come into it: with a partner you walk at the plain pace (the 'stats' hook), so the beats below are the same for everybody. A step is 9 columns or 4 rows: 0.35 s or 0.28 s at that pace.
  // trip.ball: { n dances finished, on: true from the count to the end of a dance (a reload in it starts that dance again: no bowing out of one that's going badly), held { id: n }, over: null | 'left' | 'won' | 'stopped' }. Live state is q.b, set again in `enter`; q.b.st:
  //   ring (nobody has asked you) > gather (they go round fast until the gap is at your side) > ready (stand on the lit square) > count > dance > ask > count ...; stop (heads turn) > hunt; over
  const B = FAR.BALL = { w: 91, h: 27, x: 8, y: 5, cw: 9, ch: 4, C: 9, R: 5, couples: 16, you: 4, count: 4, late: 0.86, turn: 1.4, atOnce: 4, gap: 0.6,
    ahead: [0, 0.5], behind: [0.2, 0.78],   // the part of a beat the couples before you and after you are walking in. Those in front are off at once, so that being a tenth of a second early doesn't walk you into them
    hit: { tell: 0.62, secs: 0.32, rest: 1.1, raw: 'light', reach: 46 },
    dances: [
      { name: 'march', secs: 0.9, beats: 18, pay: 6 },
      { name: 'waltz', secs: 0.76, beats: 22, pay: 10, wander: true, is: 'It\'s quicker and goes all over the floor instead of round the edge.' },
      { name: 'polka', secs: 0.66, beats: 22, pay: 16, wander: true, rests: 0.2, is: 'It\'s quicker again, and it has rests in it. Watch the board under the band: when the word BOW gets to the arrow, everybody stands still for that beat, and your square goes blue.' },
      { name: 'gallop', secs: 0.58, beats: 22, pay: 0, wander: true, rests: 0.2, is: 'It\'s the last one and the quickest, with rests in it like the polka.' }] };
  const M = G.twilight.life, ball = () => { const t = FAR.trip(); return (t && t.ball) || null; }, dancing = (b) => !!b && ['count', 'dance'].includes(b.st), roll = (salt) => { const r = G.mapkit.rng((FAR.trip().seed ^ salt) >>> 0); r(); r(); return r; };
  const pays = () => [...new Set(T.extra)].map((id) => G.item(id).plural || G.item(id).name).join(' or ');
  const RING = []; for (let c = 0; c < B.C; c++) RING.push([c, 0]); for (let r = 1; r < B.R; r++) RING.push([B.C - 1, r]); for (let c = B.C - 2; c >= 0; c--) RING.push([c, B.R - 1]); for (let r = B.R - 2; r > 0; r--) RING.push([0, r]);
  const spot = (q, c) => ({ x: q.x + B.x + c[0] * B.cw + 4, y: q.y + B.y + c[1] * B.ch + 1 }), same = (a, b) => a[0] === b[0] && a[1] === b[1], ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  G.on('stats', (s) => { if (W.zone && W.zone.far && dancing(W.zone.farBall)) s.speed = 1; });
  // `n` more squares on the end of the line, never on to one that a couple is standing on
  function wander(P, n, r) { let tries = 0; const go = (left) => { if (!left) return true; if (++tries > 4000) return false; const [c, w] = P[P.length - 1], busy = P.slice(-B.couples), l = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [c + a, w + b, r()]).filter(([x, y]) => x >= 0 && y >= 0 && x < B.C && y < B.R && !busy.some((o) => same(o, [x, y]))).sort((a, b) => a[2] - b[2]); for (const [x, y] of l) { P.push([x, y]); if (go(left - 1)) return true; P.pop(); } return false; }; return go(n); }
  const around = (P) => { const at = P[P.length - 1], k = RING.findIndex((c) => same(c, at)); P.push(RING[(k + 1) % RING.length]); };

  // ---------------------------------------------------------------- the couples. Three pictures of them turning, one of them bowing, and one of them looking at you
  const TURN = [['  o o  ', ' ▐█▟▌  ', ' ▐▌▟█▙ '], ['  oo   ', '  ▟█▙  ', ' ▟███▙ '], ['  o o  ', '  ▐▙█▌ ', ' ▟█▙▐▌ '], ['   oo  ', '  ▐██▌ ', '  ▟██▙ ']], BOW = ['       ', ' o   o ', ' ▐█ ▟█▙'], LOOK = ['  ◉ ◉  ', ' ▐█▌█▌ ', ' ▐▌▟█▙ '];
  const GOWN = ['#d8506a', '#4a9ad8', '#e0a83c', '#58b878', '#b070d8', '#e07ab0', '#50b8b8', '#d87848'], SUIT = '#8a88a8', gown = (rows, i, j) => (rows === TURN[2] ? i < 4 : rows === TURN[1] ? true : rows === TURN[3] ? i > 3 : i > 2);
  const dress = (e, rows) => { if (e.sprite === rows) return; e.sprite = rows; e.spriteAnchor = { x: 3, y: 1 }; e.spriteColor = (c, i, j) => (c === 'o' ? '#f4ecd8' : c === '◉' ? '#ff5a4a' : gown(rows, i, j) ? dim(GOWN[e.n % GOWN.length], j === 2 ? 1 : 0.86) : SUIT); };
  const PAIR = { name: 'a dancing couple', desc: 'Two dead people in evening dress. They\'ve been dancing for so long that the soles have gone from their shoes.' };
  const ONE = [' o ', '▐█▌', '▟█▙'], partner = (z, q) => { const old = z.find('far_partner'); if (old) z.remove(old); return z.spawn({ kind: 'thing', id: 'far_partner', x: q.x + 6, y: q.y + 14, glyph: '\u00a0', color: '#f0d8ff', sprite: ONE, spriteAnchor: { x: 1, y: 1 }, footprint: true, solid: true, spriteColor: (c) => (c === 'o' ? '#f4ecd8' : '#f0f0ff'), name: 'a dancer with no partner', desc: 'A dead dancer in a white ball gown, holding out a hand to you.', light: { radius: 5, color: '#f0e0ff', intensity: 0.8, flicker: 0.1 }, verb: () => 'take their hand', onBump: () => offer(z, q) }); };
  function offer(z, q) {
    if (FAR.trip().done) return; if (FAR.foes(z).some((e) => e.engaged && M.sd(e, z.player) < 60)) { say('The dancer won\'t dance with you while something\'s chasing you.', 'muted'); return; }
    G.ui.dialog([{ who: 'the dancer', text: 'Will you dance with me? There are four dances, and each one is quicker than the last. On every beat, step on to the square that the couple in front of us has just left. It lights up, so you can see which one it is.\n\nThe march is first, and it pays ' + B.dances[0].pay + ' ' + pays() + '. You can bow out after any dance and keep everything you\'ve earned. If you bump into anybody or get left behind, the music stops and you lose it all.' }],
      [{ label: 'dance', fn: () => { FAR.begin(z, q); FAR.trip().ball = { n: 0, held: {}, over: null }; const e = z.find('far_partner'); if (e) Object.assign(e, { solid: false, verb: () => null, name: 'your partner', desc: 'Your partner, in a white ball gown.' }); q.b.st = 'gather'; say('You take the dancer\'s hand, and the others make room for you both.', 'c-good'); G.save(); } }, { label: 'not now', esc: true, fn: () => {} }]);
  }

  // ---------------------------------------------------------------- one dance
  function begin(z, q) { const b = q.b, g = ball(), D = B.dances[g.n], r = roll(0x3b1 * (g.n + 1) + (g.go = (g.go || 0) + 1) * 977); b.D = D; b.secs = D.secs; g.on = true; G.save(); b.moves = []; for (let i = 0, was = false; i < D.beats; i++) { const rest = !!D.rests && !was && i > 2 && i < D.beats - 1 && r() < D.rests * 1.25; was = rest; b.moves.push(!rest); }
    const n = b.moves.filter(Boolean).length; b.P = b.P.slice(0, b.h + 1); if (!D.wander || !wander(b.P, n, r)) for (let i = 0; i < n; i++) around(b.P); b.k = -1; b.st = 'count'; b.t = 0; b.said = -1; }
  const here = (b, p) => Math.abs(p.x - b.at.x) <= 3 && Math.abs(p.y - b.at.y) <= 1;
  // where couple i stands, u of the way through a beat; `still`: a beat nobody moves on
  const stands = (q, i, u, still) => { const b = q.b, to = spot(q, b.P[b.h - i]); if (still || b.h - i < 1) return to; const from = spot(q, b.P[b.h - i - 1]), [a, c] = i > B.you ? B.behind : B.ahead, v = Math.max(0, Math.min(1, (u - a) / (c - a))), k = i > B.you ? ease(v) : 1 - (1 - v) * (1 - v); return { x: Math.round(from.x + (to.x - from.x) * k), y: Math.round(from.y + (to.y - from.y) * k) }; };
  function place(z, q, u, still) { const b = q.b; for (const e of b.pairs) { const c = stands(q, e.n, u, still); e.x = c.x; e.y = c.y; e.fx = c.x; e.fy = c.y; dress(e, b.st === 'stop' ? LOOK : b.st === 'dance' && still ? BOW : ['count', 'ready', 'ask'].includes(b.st) ? TURN[0] : TURN[(b.h + e.n + (u > 0.35 ? 1 : 0)) % 4]); } b.at = spot(q, b.P[b.h - B.you]); }
  const WHY = { front: 'You walk into the couple in front.', back: 'You\'re too slow, and the couple behind walks into you.', other: 'You walk into another couple.', lost: 'You\'re not on your square when the beat comes.' };
  function stop(z, q, why) { const b = q.b, g = ball(), had = Object.keys(g.held).length; g.held = {}; g.over = 'stopped'; b.st = 'stop'; b.t = 0; const p = z.player, e = z.find('far_partner'); if (e) { fx.bits(z, e.x, e.y, { n: 16, glyphs: '·\'*', colors: ['#f0f0ff'], speed: 18, life: 0.7, up: 5 }); z.remove(e); } fx.shake(z, 4, 0.35); fx.bits(z, p.x, p.y, { n: 14, glyphs: '*!\'', colors: ['#ff8a70', '#ffffff'], speed: 26, life: 0.6 }); console.log('[far] ballroom: stopped, dance', g.n + 1, 'beat', b.k + 1, why);
    say(WHY[why] + ' The music stops, and everybody turns round to look at you.' + (had ? ' You\'ve lost what you\'d earned.' : ''), 'c-bad'); G.save(); }
  function ended(z, q) {
    const b = q.b, g = ball(), D = b.D, r = roll(0x71 * (g.n + 3)); for (let i = 0; i < D.pay; i++) { const id = T.extra[Math.floor(r() * T.extra.length)]; g.held[id] = (g.held[id] || 0) + 1; } g.n++; g.on = false; fx.wave(z, z.player.x, z.player.y, { r: 18, t: 0.6, glyphs: '·\'*', color: '#ffe0a0', thick: 2 });
    if (g.n < B.dances.length) { b.st = 'ask'; b.t = 0; G.save(); return; }
    const p = z.player, had = FAR.said(g.held); keep(z, q, 'won'); if (FAR.first('farshoes')) { FAR.find(z, 'farshoes', 1, p); say('Everybody claps when the gallop ends. You get the ' + had + ', and your partner takes off their dancing shoes for you.', 'c-good'); } else say('Everybody claps when the gallop ends. You get the ' + had + ', and the dancers empty their pockets for you as well: ' + FAR.haul(z, p, r) + '.', 'c-good');
    FAR.notYet(); G.save(); }
  function keep(z, q, how) { const g = ball(), p = z.player; for (const [id, n] of Object.entries(g.held)) FAR.find(z, id, n, p); g.held = {}; g.over = how; q.b.st = 'over'; q.b.t = 0; const e = z.find('far_partner'); if (e) z.remove(e); console.log('[far] ballroom:', how, 'after', g.n); }
  function ask(z, q) {
    const g = ball(), was = B.dances[g.n - 1], D = B.dances[g.n], last = g.n === B.dances.length - 1; if (G.ui.dialogOpen()) return;
    G.ui.dialog([{ who: 'your partner', text: 'That was the ' + was.name + '. You\'ve earned ' + FAR.said(g.held) + ' so far.\n\nThe ' + D.name + ' is next. ' + D.is + ' ' + (last ? (FAR.first('farshoes') ? 'If you get to the end, you can have my dancing shoes, because I\'ll need to sit down.' : 'If you get to the end, the dancers will empty their pockets for you.') : 'It pays ' + D.pay + ' more.') + '\n\nIf you miss a step, you lose it all.' }],
      [{ label: 'dance the ' + D.name, fn: () => begin(z, q) }, { label: 'bow out', esc: true, fn: () => { const got = FAR.said(g.held); keep(z, q, 'left'); say('Your partner counts what you\'ve earned into your hand: ' + got + '.', 'c-good'); FAR.notYet(); G.save(); } }]);
  }

  // ---------------------------------------------------------------- what you see: your square and the next one, and the tune going by over the band
  const see = (z, q) => fx.add(z, { life: 1e9, layer: 'ground', draw(pen) {
    const b = q.b, sq = (c, f) => { for (let j = 0; j < B.ch; j++) for (let i = 0; i < B.cw; i++) f(q.x + B.x + c[0] * B.cw + i, q.y + B.y + c[1] * B.ch + j, i, j); }; if (!b || !b.at) return;
    if (['ready', 'count', 'dance'].includes(b.st)) {
      const mine = b.P[b.h - B.you], beat = b.st === 'dance' ? Math.max(0, 1 - b.u * 1.6) : 0.5 + 0.5 * Math.sin(z.t * 7); const bow = b.st === 'dance' && !b.moves[b.k], stay = b.st === 'dance' && b.k + 1 < b.moves.length && !b.moves[b.k + 1]; sq(mine, (x, y) => pen.mix(x, y, bow ? [96, 168, 235] : [255, 206, 96], 0.42 + 0.3 * beat));
      const go = b.st === 'dance' ? b.moves[b.k + 1] : b.st === 'count', next = b.P[b.h - B.you + 1]; if (stay || (go && next)) sq(stay ? mine : next, (x, y, i, j) => { const c = (j === 0 ? '┌' : j === B.ch - 1 ? '└' : null) && (i < 2 || i > B.cw - 3) ? (j === 0 ? (i === 0 ? '┌' : i === B.cw - 1 ? '┐' : '─') : i === 0 ? '└' : i === B.cw - 1 ? '┘' : '─') : null; if (c) stay ? pen.put(x, y, '\u00a0', [130, 200, 255], [70, 146, 230]) : pen.put(x, y, c, [255, 214, 120]); });   // stay: a rest is next, so the corners are on the square you're on, in the blue of the word BOW
    }
    const x0 = q.x + 11, x1 = q.x + 83, y = q.y + 4, mid = q.x + 26; if (['count', 'dance'].includes(b.st)) {
      const k = b.st === 'dance' ? b.k + Math.min(1, b.u) : -1 - (B.count - b.t / b.secs) + 1; for (let i = 0; i < b.moves.length; i++) { const x = Math.round(mid + (i - k) * 7), on = Math.abs(x - mid) <= 2, t = b.moves[i] ? (i % 3 ? '♪' : '♫') : 'BOW'; Array.from(t).forEach((g, n) => { const X = x + n - (t.length >> 1); if (X >= x0 && X <= x1) pen.put(X, y, g, on ? [255, 255, 255] : b.moves[i] ? [255, 206, 96] : [130, 200, 255]); }); }
      pen.put(mid, y - 1, '▼', [255, 255, 255]);
    } else if (['ring', 'gather', 'over'].includes(b.st)) for (let i = 0; i < 11; i++) pen.put(x0 + ((i * 7 - Math.floor(z.t * 5)) % 73 + 73) % 73, y, i % 3 ? '♪' : '♫', [200, 160, 90]);
  } });
  // the band: four of the household behind a rail, who go up and down with the beat
  const BAND = [['clerk', '~', 'the fiddler', 'A dead clerk playing the fiddle.'], ['piper', '=', 'the piper', 'The piper, who can play and breathe out at the same time because he doesn\'t need to breathe in.'], ['cook', 'o', 'the drummer', 'The cook, drumming on a saucepan.'], ['nurse', '|', 'the bass player', 'The nurse, playing a double bass that\'s taller than she is.']];
  const PLAYS = { '~': ['  o /', ' /█\\~', ' ▟█▙ '], '=': ['  o_ ', ' ▟█▌═', ' ▟█▙ '], o: ['  o  ', '\\▟█▙/', '(███)'], '|': ['  o│ ', ' ▟█┼ ', ' (█│)'] };

  // ---------------------------------------------------------------- when the music has stopped: they come for you, a few at a time, whirling across the floor along a line you can see
  const inHall = (q, p, off = 0) => p.x >= q.x + 2 + off && p.x < q.x + q.w - 2 && p.y >= q.y + B.y && p.y < q.y + B.y + B.R * B.ch;
  function lane(z, q, e, c) { const dx = c.x - e.x, dy = c.y - e.y, n = Math.max(1, Math.hypot(dx, dy * AS)), far = Math.min(B.hit.reach, n + 12), cells = [], seen = new Set(); let end = { x: e.x, y: e.y }; for (let d = 0; d <= far; d++) { const x = Math.round(e.x + dx / n * d), y = Math.round(e.y + dy / n * d); if (!inHall(q, { x, y }, 8) || !M.open(z, x, y)) break; end = { x, y: Math.max(q.y + B.y + 1, Math.min(q.y + B.y + B.R * B.ch - 2, y)) }; for (let j = -1; j <= 1; j++) for (let i = -3; i <= 3; i++) { const k = (x + i) + ',' + (y + j); if (!seen.has(k) && M.open(z, x + i, y + j)) { seen.add(k); cells.push({ x: x + i, y: y + j }); } } } return { cells, end }; }
  G.registerEnemy({ id: 'fardancers', dayOk: true, spriteWhole: true, footprint: true, solid: true, name: 'a dead couple', glyph: 'o', color: '#d8506a', hp: RL.T.hp('lich', 'light'), atk: 0, def: 0, speed: 1, sight: 60, drops: {}, desc: 'Two of the dancers, still holding on to each other. They whirl across the floor and knock down anybody in the way.', deathText: 'The couple lets go of each other and falls to bits.',
    ai(e, z, dt) {
      const q = e.hall, p = z.player; if (!q || z.dying) return; if (e.run) { const o = e.run; o.t += dt; const k = Math.min(1, o.t / B.hit.secs); M.put(e, { x: Math.round(o.a.x + (o.b.x - o.a.x) * k), y: Math.round(o.a.y + (o.b.y - o.a.y) * k) }); dress(e, TURN[Math.floor(o.t * 22) % 4]); if (k >= 1) { e.run = null; e.wait = B.hit.rest; } return; }
      if (e.mark) return; dress(e, LOOK); if (!inHall(q, p)) { e.engaged = false; return; } e.engaged = true; if ((e.wait || 0) > 0) { e.wait -= dt; return; }
      const d = M.sd(e, p), busy = z.entities.filter((o) => o.enemy === 'fardancers' && o.mark && !o.dead).length; if (d < 38 && busy < 2) { const l = lane(z, q, e, M.ahead(z, B.hit.tell * 0.7)); if (l.cells.length) { e.mark = true; dress(e, TURN[0]); RL.blow(z, { cells: l.cells, tell: B.hit.tell, raw: RL.T.raw('lich', B.hit.raw), name: 'a dead couple', by: e, color: '#ff7a6a', onLand: () => { e.mark = false; if (e.dead) return; e.run = { a: { x: e.x, y: e.y }, b: l.end, t: 0 }; } }); return; } }
      if (d > 9) { M.walk(e, z, dt, 13); dress(e, TURN[Math.floor(z.t * 5) % 4]); }
    } });
  function hunt(z, q, dt) { const b = q.b; if ((b.t -= dt) > 0 || !inHall(q, z.player)) return; const up = z.entities.filter((e) => e.enemy === 'fardancers' && !e.dead).length; if (!b.pairs.length) { if (!up) { b.st = 'over'; say('That was the last of the dancers.', 'c-good'); } return; } if (up >= B.atOnce) return; b.t = B.gap;
    const o = b.pairs.sort((a, c) => M.sd(a, z.player) - M.sd(c, z.player)).shift(), at = M.sd(o, z.player) < 6 ? M.ground(z, o, o.x + (o.x < q.cx ? 14 : -14), o.y) : { x: o.x, y: o.y }; z.remove(o); const e = z.spawn({ kind: 'enemy', enemy: 'fardancers', id: 'far_dancers' + o.n, x: at.x, y: at.y, n: o.n, wait: 0.3 + Math.random() * 0.5 }); e.hall = q; e.far = true; e.farId = e.id; e.drops = {}; e.dry = true; FAR.harden(e, z, true); dress(e, LOOK); }

  FAR.rare({ id: 'celball', theme: 'cellars', w: B.w, h: B.h, noflip: true, doors: [[0, 14]], marks: [[3, 14]], near: ['ONE two three', '#ffd890'], shut: 'The music near here has stopped, and the dancers have gone home.',
    draw(P) { P.rect(0, 0, B.w, B.h, 'wall'); P.rect(2, B.y, 6, B.R * B.ch, 'path'); P.rect(0, 13, 3, 3, 'path');
      const A = (o) => (c, i, j) => o(i, j);
      P.art(B.x, B.y, Array(B.R * B.ch).fill('¬'.repeat(B.C * B.cw)), { name: 'the dance floor', desc: 'Squares of polished wood, light and dark. Each one is big enough for one couple.', solid: false, paint: A((i, j) => ({ color: '#8a6c54', bg: (Math.floor(i / B.cw) + Math.floor(j / B.ch)) % 2 ? '#4a3430' : '#2e2230' })) });
      P.art(2, 0, Array(5).fill('¬'.repeat(B.w - 4)), { name: 'the wall', desc: 'A wall covered in red silk, with gold stripes down it.', solid: true, paint: A((i, j) => ({ color: '#e0b860', bg: i % 10 < 1 ? '#8a6a30' : j === 4 ? '#5a4420' : (i + j) % 2 ? '#4a1a28' : '#521e2c' })) });
      P.art(10, 4, ['¬'.repeat(75)], { name: 'the music', desc: 'A long board over the dance floor. The tune goes by on it, a note for every beat, and the one under the arrow is being played now.', solid: true, color: '#ffd890', bg: '#120c14' });
      P.art(2, 25, ['¬'.repeat(B.w - 4)], { name: 'the wall', desc: 'A wall covered in red silk, with gold stripes down it.', solid: true, color: '#e0b860', bg: '#5a4420' }); },
    use: { part: 'the music', name: 'the music', free: true, verb: () => null, go() {}, can: () => false, dry: () => !!ball() && ball().over === 'stopped',
      enter(z, q) {
        const g = ball(), b = q.b = { st: !g ? 'ring' : g.over === 'stopped' ? 'hunt' : g.over ? 'over' : g.n && !g.on ? 'ask' : 'ready', P: [], h: B.couples + 1, k: -1, u: 0, t: 0, secs: 0.8, pairs: [], ask: () => ask(z, q) }; z.farBall = b; for (let i = 0; i <= b.h; i++) b.P.push(RING[(i + RING.length - (b.h - B.you) + RING.length - 2) % RING.length]);   // your square starts at the left-hand end, next to the way in
        const lamp = (n, x, y, r) => z.spawn({ kind: 'thing', id: 'far_ballamp' + n, x: q.x + x, y: q.y + y, hidden: true, solid: false, name: 'candles', light: { radius: r, color: '#ffd8a0', intensity: 0.95, flicker: 0.08 } }); [8, 27, 46, 65, 84].forEach((x, k) => { lamp('a' + k, x, 9, 22); lamp('b' + k, x, 20, 22); }); see(z, q);
        const cross = !!g && g.over === 'stopped';   // a reload doesn't send them away: those you haven't put down are still there
        if (!cross) BAND.forEach(([, i, name, desc], k) => { const at = [18, 36, 54, 72][k]; b['m' + k] = z.spawn({ kind: 'thing', id: 'far_band' + k, x: q.x + at, y: q.y + 3, glyph: '\u00a0', color: '#d8c8f0', sprite: PLAYS[i], spriteAnchor: { x: 2, y: 2 }, solid: true, name, desc, spriteColor: (c, x, y) => (c === 'o' && y === 0 ? '#f4ecd8' : '█▟▙▌'.includes(c) ? ['#7a74b0', '#a8803c', '#c8c0b0', '#8a8ab0'][k] : '#e0a860'), verb: () => null }); });
        for (let i = 0; i < B.couples; i++) if (i !== B.you && !(cross && FAR.trip().dead['far_dancers' + i])) b.pairs.push(Object.assign(z.spawn(Object.assign({ kind: 'thing', id: 'far_couple' + i, x: q.x + 20, y: q.y + 6, glyph: '\u00a0', color: GOWN[i % GOWN.length], solid: false, verb: () => null }, PAIR)), { n: i }));
        if (!FAR.trip().done && !(g && g.over)) { const e = partner(z, q); if (g) Object.assign(e, { solid: false, verb: () => null, name: 'your partner', desc: 'Your partner, in a white ball gown.' }); } if (g && !g.over) say('The dancers are waiting for you.'); place(z, q, 1, true); if (cross) for (const e of b.pairs) dress(e, LOOK); },
      frame(z, q, k, dt) {
        const b = q.b, g = ball(), p = z.player; if (!b || !b.at || z.dying) return; if (M.sd({ x: q.cx, y: q.cy }, p) > 130 && !dancing(b)) return; b.t += b.st === 'hunt' ? 0 : dt; if (inHall(q, p)) q.nearT = 2;   // you aren't told that you can hear it when you're in it
       
        if (b.st === 'ring' && FAR.trip().done) { const e = z.find('far_partner'); if (e) z.remove(e); for (const o of b.pairs) z.remove(o); for (let i = 0; i < 4; i++) if (b['m' + i]) z.remove(b['m' + i]); b.pairs = []; b.st = 'gone'; return; }
        if (b.st === 'gone') return; const e = z.find('far_partner'), beat = b.st === 'dance' ? b.k : Math.floor(b.t / 0.4); for (let i = 0; i < 4; i++) if (b['m' + i]) b['m' + i].spriteAnchor.y = ['stop', 'hunt', 'ask', 'ready'].includes(b.st) ? 2 : (beat + i) % 2 ? 2 : 3;
        if (g && e && b.st !== 'gather') { const s = b.st === 'dance' && b.k % 2 ? -1 : 1; const near = inHall(q, p); if (near) { e.x = p.x + 2 * s; e.y = p.y; if (z.tileSolid(e.x, e.y)) e.x = p.x - 2 * s; e.fx = e.x; e.fy = e.y; } }
        if (b.st === 'stop') { place(z, q, b.stopU, b.stopStill); if (b.t > B.turn) { b.st = 'hunt'; b.t = 0; say('They\'re coming for you. They won\'t go further than the door.', 'c-bad'); } return; }
        if (b.st === 'hunt') return hunt(z, q, dt);
        if (b.st === 'ask') { place(z, q, 1, true); if (b.t > 0.35 && inHall(q, p)) { b.t = 0; ask(z, q); } return; }
        if (b.st === 'ready') { place(z, q, 1, true); if (here(b, p)) begin(z, q); return; }
        if (b.st === 'count') { place(z, q, 1, true); if (!here(b, p) && b.t < B.count * b.secs - 0.3) { b.st = 'ready'; return; }   /* setting off a little early on the last count is setting off */ const n = Math.floor(b.t / b.secs); if (n !== b.said && n < B.count) { b.said = n; z.float(b.at.x, b.at.y - 2, ['one', 'two', 'three', 'four'][n], '#ffe0a0', b.secs * 0.9); } if (b.t < B.count * b.secs) return; b.t -= B.count * b.secs; b.st = 'dance'; b.k = -1; step(b); }
        else if (b.st === 'dance') { if (b.t >= b.secs) { b.t -= b.secs; if (b.k + 1 >= b.moves.length) { place(z, q, 1, true); return ended(z, q); } step(b); } }
        else { const every = b.st === 'gather' ? 0.16 : 0.8; b.secs = every; if (b.t >= every) { b.t %= every; if (b.st === 'gather' && b.P[b.h - B.you][0] === 0) { b.st = 'ready'; say('Stand on the lit square when you\'re ready for the band to count you in.', 'c-acc'); place(z, q, 1, true); return; } if (b.st === 'over') wander(b.P, Math.max(0, b.h + 9 - b.P.length), Math.random); else around(b.P); if (b.P[b.h + 1]) b.h++; if (b.P.length > 200) { b.P.splice(0, 100); b.h -= 100; } } }
        b.u = b.t / b.secs; const still = b.st === 'dance' && !b.moves[b.k]; place(z, q, b.u, still); if (b.st !== 'dance') return;
        const hit = b.pairs.find((o) => Math.abs(o.x - p.x) <= 2 && Math.abs(o.y - p.y) <= 1), why = hit ? (hit.n === B.you - 1 ? 'front' : hit.n === B.you + 1 ? 'back' : 'other') : b.u >= B.late && !here(b, p) ? 'lost' : null; if (why) { b.stopU = b.u; b.stopStill = still; stop(z, q, why); place(z, q, b.u, still); }
      } } });
  const step = (b) => { b.k++; if (b.moves[b.k]) b.h++; };

  // ---------------------------------------------------------------- the dancing shoes. Every mark in every zone is watched: if you were on it in its last SHOES.late seconds and off it when it landed, your next hit does double
  const SHOES = FAR.SHOES = { late: 0.4, secs: 4, times: 2 }; FAR.lasting.push('farshoes'); let ready = 0, shod = null;
  FAR.useOf.farshoes = 'Carry them. If you step off the ground where a blow is about to land, in the last ' + SHOES.late + ' seconds, your next hit does double.';
  G.registerItem({ id: 'farshoes', name: 'a pair of dancing shoes', plural: 'pairs of dancing shoes', carried: true, color: '#e8a0c0', does: 'step out of a blow\'s way in the last ' + SHOES.late + ' s before it lands and your next hit does double', desc: () => 'Your partner\'s dancing shoes, from the ballroom in the cellars. You keep them on under your boots. (the double hit has to come within ' + SHOES.secs + ' seconds)', meta: { cat: 'carried', art: [
    '  __        __', ' /  \\__    /  \\__', '|<>   _\'. |<>   _\'.', '|_|--\'--\' |_|--\'--\'' ].join('\n') } });
  G.on('worldframe', (z) => {
    if (!G.has('farshoes') || z.dying) return; if (shod !== z) { shod = z; ready = 0; z._marks = []; } const p = z.player, now = z.telegraphs.filter((g) => g.style !== 'light'), on = (g) => g.cells.some((c) => c.x === p.x && c.y === p.y);
    for (const m of z._marks) if (!now.includes(m.g) && m.left < 0.11 && m.stood != null && z.t - m.stood <= SHOES.late + 0.05 && !m.on) { ready = z.t + SHOES.secs; z.float(p.x, p.y - 1, 'neat', '#ffb0d0', 0.7); fx.bits(z, p.x, p.y, { n: 8, glyphs: '\'·*', colors: ['#ffb0d0', '#ffffff'], speed: 14, life: 0.5, up: 3 }); }
    z._marks = now.map((g) => { const m = z._marks.find((o) => o.g === g) || { g }; m.left = g.delay - g.t; m.on = on(g); if (m.on && m.left <= SHOES.late) m.stood = z.t; return m; }); });
  G.on('meleeHit', (i) => { if (ready && i.z === shod && i.z.t <= ready && i.amount > 0) { ready = 0; i.amount *= SHOES.times; i.z.float(i.at.x, i.at.y - 1, 'x' + SHOES.times, '#ffb0d0', 0.6); } });
  G.registerFlow({ id: 'the ballroom in the far cellars', from: 'far', in: [], out: ['farshoes'] });
})();
