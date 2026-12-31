// The lich called back, rematch 3 (docs/wiki/78-lich-extension.md section 3): DOWN THE TOWER. As stage 2 begins he pulls you on to
// the candle wheel, it comes off its chain with both of you on it, and it stops at each floor of the tower on the way down: the cold
// room, the household, the library, the birch room. The flame drops ahead. On every floor you race him for it: with it he can't be hurt.
//
// HOW IT'S BUILT. The fight never leaves tw_lich5. A floor is a painting the size of his room (FLOORS), with the wheel in the same
// place, and its cells are laid over the room's (setCells); L.inRoom answers for whichever floor you're on, so everything in
// lich-boss.js works there. Between floors the picture is drawn cell by cell (shaft): what you'd see looking down a well as you fall.
// z._fall is all there is to know about it: { n: the floor (-1 his room, 0 to 3), phase: 'room' 'haul' 'drop' 'race' 'on' 'home', shape }.
// FOR THE OTHER ROUNDS: e.falling is true from the moment he takes hold of you till the race is decided: make nothing new then.
// e.onFall (e, z, n) is called as each fall starts: put away what you have on the floor. z._fall.n >= 0: not in his room (no niches, no windows).
(function () {
  const G = window.G, W = G.world, L = G.lich, RL = G.realm, F = L.flame, B = L.fight, FX = L.fx, fx = W.fx, { hash, soft, mix, fade } = fx, { dist, unit } = L;
  const AS = W.CELL_ASPECT, R0 = L.ROOM, KIND = L.KIND, CX = R0.x, CY = R0.y, RX = 20.6, RY = 10.8, TR = B.TR, say = B.say, MARK = B.MARK, THING = '#b87818', rnd = (a, b) => a + Math.random() * (b - a);
  const T = L.FALL = { DROP: [2.7, 2.1, 2.1, 3], WIND: 0.9, SLACK: 1.15, WALK: 29, LEAST: 4, LAST: 24, EVERY: 2.7, WON: 1.9, STALL: 0.8, HURTS: 0.04, RIDE: 4.6 };
  const wheelD = (x, y) => Math.hypot((x - CX) / 19, (y - CY) / 10), wellD = (x, y) => Math.hypot((x - CX) / RX, (y - CY) / RY), onWheel = (x, y) => wheelD(x, y) <= 0.9;
  const dim = (c, k) => L.rgb(c).map((v) => Math.min(255, v * k)), of = (c) => (c == null ? null : L.rgb(c)), checker = (x, y, a, b, w = 6) => ((((x + 400) / w) | 0) + (((y + 400) / (w / 2)) | 0)) & 1 ? a : b;
  const brick = (x, y, tone, a, b) => { const j = (x + (y & 1) * 4) % 8 === 0, q = dim(mix(of(a), of(b), hash(x >> 2, y, 5)), tone); return { g: j ? '│' : '_', c: dim(q, 0.62), b: q }; };

  // ================================================================ which arena (49, section 2, rule 4)
  // Shown first at its own rematch; after that one already seen, or his plain room, never the same twice running. Kept with the call
  // (G.state.rematch.lich.arena), so that dying doesn't pick another; .seen and .last are written when he's beaten.
  const ARENAS = L.ARENAS = {};
  L.pickArena = (n, b, random) => {
    const ids = Object.keys(ARENAS).sort((p, q) => ARENAS[p].at - ARENAS[q].at), seen = b.seen || [], due = ids.find((id) => ARENAS[id].at <= n && !seen.includes(id)); if (due) return due;
    const from = ids.filter((id) => seen.includes(id)).concat('plain'), other = from.filter((id) => id !== b.last), pool = other.length ? other : from; return pool[Math.floor((random || Math.random)() * pool.length)];
  };
  G.on('rematch', (id) => { const b = id === 'lich' && G.state.rematch.lich; if (!b || !b.arena) return; b.seen = b.seen || []; if (ARENAS[b.arena] && !b.seen.includes(b.arena)) b.seen.push(b.arena); b.last = b.arena; delete b.arena; });
  L.ROUNDS[3] = { name: 'the candle wheel falls', setup(e, z) {
    const b = G.state.rematch.lich; if (!b.arena || (b.arena !== 'plain' && !ARENAS[b.arena])) b.arena = L.pickArena(G.rematch.wins('lich'), b);
    e.onFall = e.onFall || []; e.arena = b.arena; say('arena:', e.arena); if (ARENAS[e.arena]) ARENAS[e.arena].setup(e, z);
  } };
  ARENAS.fall = { at: 3, setup(e, z) {
    z._fall = { n: -1, phase: 'room', shape: null, clk: 0 };
    e.onBegin.push(() => { for (let n = 0; n < 4; n++) tilesOf(z, n); });   // all four laid out before the fight, or the first fall would stick
    e.onStage.push((q, zz, stage) => (stage === 2 ? (z._fall.go = z._fall.clk + 0.7) : dark(q, zz))); e.each.push(floor); e.onEnd = homeward; e.least = markOf;
  } };

  // without the flame he's only dots, which is plain enough in his own dark room and not down here: something dark behind them
  const robe = L.robe; L.robe = (e, pose, has) => { robe(e, pose, has); const S = W.zone && W.zone._fall; if (!has && S && S.n >= 0) e.spriteBg = (c) => (c === ' ' ? null : '#221838'); };

  // ================================================================ the four floors
  KIND.rug = KIND.rug || { tile: '_', name: 'a long blue rug', desc: 'A long blue rug with diamonds on it, worn thin by slippers.' };
  const FLOORS = [], S3 = (x, y, a, up, down, p = 3) => Math.pow(Math.max(5, Math.abs(x - CX)) / a, p) + Math.pow(Math.abs(y - CY) / (y < CY ? up : down), p) <= 1;
  // the painting all four have in common: the ground, the wheel stuck in the middle of it in a rim of broken stone, the walls round it
  function painting(inn, high, ground, face, top) {
    const P = L.paint(R0.w, R0.h); P.each(0, 0, P.w - 1, P.h - 1, (x, y) => (inn(x, y) ? ground(x, y) : null));
    P.when(() => {
      const near = (x, y) => { for (let j = -2; j <= 2; j++) for (let i = -4; i <= 4; i++) if (inn(x + i, y + j)) return true; return false; };
      P.each(0, 0, P.w - 1, P.h - 1, (x, y) => (!inn(x, y) && near(x, y) ? { k: 'wall', g: hash(x, y, 2) < 0.1 ? '·' : ' ', c: dim(top, 1.7), b: dim(top, 0.9 + hash(x >> 2, y, 3) * 0.2) } : null));
      for (let x = 0; x < P.w; x++) for (let y = 1; y < P.h; y++) if (inn(x, y) && !inn(x, y - 1)) { for (let j = 0; j < high; j++) P.set(x, y - high + j, Object.assign({ k: 'face' }, face(x, y - high + j, j))); for (let j = 1; j <= 2; j++) P.set(x, y - high - j, { k: 'face', g: j === 1 ? '▁' : ' ', c: dim(top, 2.4), b: dim(top, 1.1) }); }
    });
    return P;
  }
  function wheelIn(P, rim, k = 'board') {
    P.oval(CX, CY, RX + 1.6, RY + 1, (x, y) => { const d = wellD(x, y), n = hash(x, y, 9); return d > 0.93 && d < 1.09 ? { k, g: L.pick('▟▙▄▪▞ ', x, y), c: dim(rim, 1.1 + n * 0.7), b: dim(rim, 0.35 + n * 0.25) } : null; });
    P.oval(CX, CY, 19, 10, (x, y) => { const q = L.wheelCell(x, y, R0); return q && Object.assign({ k: 'wheel' }, q); });
  }
  const seam = (x, y, w, a, b, tone, line) => ({ k: 'board', g: (x + ((y >> 1) % 3) * 9) % w === 0 ? '▏' : y & 1 ? '_' : ' ', c: line, b: dim(mix(of(a), of(b), hash((x / w + (y >> 1) * 5) | 0, y >> 1, 3)), tone) });

  // ---- the cold room: blue flags, frost, ice in blocks, and a shelf of stone busts the whole length of the wall
  const BUST = ['.-.', '(")', '▟█▙'];
  FLOORS[0] = { id: 'cold', name: 'the cold room', shape: (x, y) => S3(x, y, 57, 14, 16), spots: [[-47, 1], [47, 1]], tone: ['#2c3848', '#4a5c74'], rim: '#7a90a8', dust: ['▪*·\'', ['#d8ecff', '#8aa8c8', '#ffffff']], log: 'The wheel lands in the cold room with a CRASH and gets stuck in the floor.' };
  FLOORS[0].paint = (sh) => {
    const P = painting(sh, 7, (x, y) => { const r = Math.hypot((x - CX) / 57, (y - CY) / 15.5), f = Math.max(0, (r - 0.62) * 2.2) * soft(x * 0.2, y * 0.4), ice = hash(x, y, 1) < f * 0.4, j = (x + ((y >> 1) & 1) * 5) % 10 === 0; return { k: 'floor', g: ice ? L.pick('·*˙', x, y) : j ? '▏' : y & 1 ? '_' : ' ', c: ice ? '#d8ecff' : '#25303e', b: mix(dim('#3a4a62', 0.8 + hash((x + ((y >> 1) & 1) * 5) / 10 | 0, y >> 1, 3) * 0.25), of('#9abada'), Math.min(0.6, f * 0.8)) }; },
      (x, y, j) => (j === 5 ? { g: '▀', c: '#c8dcf0', b: '#2a3646' } : j === 6 ? { g: '▄', c: '#a8c4dc', b: '#222a38' } : brick(x, y, 1, '#2c3848', '#3e4c62')), '#2c3442');
    for (let x = CX - 48; x <= CX + 48; x += 8) P.when(() => { let y = 0; while (y < 60 && !sh(x, y)) y++; P.art(x - 1, y - 5, BUST, { k: 'face', c: '#dce4f2', b: (ch) => (ch === '▟' || ch === '▙' ? '#3a485c' : '#5a6a82') }); });
    for (const [x, y] of [[CX - 37, 27], [CX + 28, 27], [CX - 37, 49], [CX + 28, 49]]) P.each(x, y, x + 9, y + 3, (a, b) => ({ k: 'iceblock', g: b === y ? '▀' : a % 5 === 0 ? '│' : hash(a, b, 1) < 0.2 ? '╱' : ' ', c: '#f0faff', b: dim('#7aa4c4', b === y ? 1.2 : 1 - (b - y) * 0.08) }));
    wheelIn(P, '#7a90a8', 'floor'); return P;
  };
  // ---- the household: a long warm room, evening in the windows, the fire at the head of it, and six beds on castors
  const BEDX = [-50, -39, -28, 28, 39, 50], BLANKET = ['#4a5a9a', '#9a4a4a', '#4a8a5a', '#a07a3a', '#7a4a9a', '#3a8a90'], BW = 9, BH = 6, TOP = 26, FOOT = 54;
  FLOORS[1] = { id: 'house', name: 'the household', shape: (x, y) => Math.abs(x - CX) <= 57 && y >= TOP && y <= FOOT, spots: [[-44, 0], [44, 0]], tone: ['#4a463c', '#6a6252'], rim: '#a08468', dust: ['°,~\'', ['#ffffff', '#e8e0f0', '#c8a878']], log: 'The wheel comes down in the middle of the household, and nobody in the beds wakes up.' };
  FLOORS[1].paint = (sh) => {
    const P = painting(sh, 7, (x, y) => ((y >= 33 && y <= 34) || (y >= 46 && y <= 47) ? { k: 'rug', g: (x + y) % 6 === 0 ? '◆' : ' ', c: '#8a86c0', b: dim('#3c3c66', 0.9 + hash(x, y, 1) * 0.15) } : seam(x, y, 27, '#6a5242', '#7c6250', 0.86, '#4a3428')),
      (x, y, j) => { const w = (x - CX + 170 + 8) % 17, pane = w > 5 && w < 12 && Math.abs(x - CX) > 12; if (pane && j > 0 && j < 5) return { g: j === 3 ? '─' : w === 8 ? '│' : ' ', c: '#4a3050', b: mix(of('#6a3458'), of('#f0a468'), j / 5) }; return j === 6 ? { g: '▄', c: '#8a6a50', b: '#3a2a28' } : { g: x % 4 === 0 ? '╎' : ' ', c: '#8a7e66', b: j ? '#5a5444' : '#6a6450' }; }, '#33291f');
    P.each(CX - 11, 18, CX + 11, 25, (x, y) => { const fire = Math.abs(x - CX) < 7 && y > 20, u = (y - 21) / 4; return Object.assign({ k: 'hearth' }, brick(x, y, 1.15, '#6a3e36', '#86564a'), y === 18 ? { g: '▀', c: '#d8a888' } : {}, fire ? { g: L.pick('^*\'( ', x, y), c: '#ffd070', b: mix(of('#4a1810'), of('#f07828'), u) } : {}); });
    BEDX.forEach((dx) => { for (const y of [TOP + 1, FOOT - 1]) P.each(CX + dx - 4, y, CX + dx + 4, y, (x) => ({ g: Math.abs(x - CX - dx) === 4 ? '┼' : '─', c: '#8a6a52' })); });
    wheelIn(P, '#a08468'); return P;
  };
  // ---- the library: books from floor to ceiling, and the middle of the floor gone in two ragged holes you have to go round
  const SPINES = ['#a84444', '#44709a', '#7e943e', '#a87e3e', '#70468a', '#44826e', '#c8a468'], shelf = (x, y, j) => (j % 3 === 2 ? { g: '▂', c: '#a8784c', b: '#4a3220' } : { g: hash(x, y, 8) < 0.12 ? '╱' : '▌', c: dim(SPINES[Math.floor(hash(x, y - j % 3, 6) * 7)], 1), b: dim(SPINES[Math.floor(hash(x, y - j % 3, 9) * 7)], 0.55) });
  const hole = (x, y) => { const dx = Math.abs(x - CX) - 31; return Math.hypot(dx / 7.6, (y - CY) / 5.4) + (soft(x * 0.5, y * 0.8) - 0.5) * 0.5 < 1; }, BOOKS = [[-31, -9], [31, 10], [-31, 10], [31, -9]];
  FLOORS[2] = { id: 'books', name: 'the library', shape: (x, y) => S3(x, y, 57, 14, 16, 4), spots: [[-49, 0], [49, 0]], tone: ['#4a3220', '#6e5038'], rim: '#a87e58', books: true, dust: ['▬▭≡\'', ['#f0e6d0', '#c86a5a', '#6a9ac8', '#d8a85a']], log: 'The wheel lands in the library, and four big books fall open on the floor.' };
  FLOORS[2].paint = (sh) => {
    const P = painting(sh, 8, (x, y) => { if (!hole(x, y)) return seam(x, y, 21, '#5e4230', '#704e38', 0.86, '#38241a'); const lip = !hole(x, y - 1), low = !hole(x, y + 1); return { k: 'void', g: lip ? L.pick('╷│╿|', x, y) : hash(x, y, 5) < 0.06 ? '·' : ' ', c: lip ? '#b08a5c' : '#4a4058', b: lip ? '#2e1e14' : low ? '#0a080e' : '#110e18' }; },
      (x, y, j) => (j === 0 ? { g: '▄', c: '#c89a68', b: '#5a3e28' } : j === 7 ? { g: '▀', c: '#5a3e28', b: '#2a1c14' } : x % 14 === 0 ? { g: '┃', c: '#a8784c', b: '#4a3220' } : shelf(x, y, j - 1)), '#2e2018');
    for (const [x, y] of [[CX - 49, 26], [CX + 45, 26], [CX - 49, 49], [CX + 45, 49]]) P.each(x, y, x + 4, y + 4, (a, b) => Object.assign({ k: 'bookcase' }, b === y ? { g: '▀', c: '#d8a870', b: '#5a3e28' } : a === x || a === x + 4 ? { g: a === x ? '▌' : '▐', c: '#a8784c', b: '#4a3220' } : shelf(a, b, b - y - 1)));
    for (let i = 0; i < 34; i++) { const a = hash(i, 1, 4) * 6.28, r = 0.45 + hash(i, 2, 4) * 0.5, x = Math.round(CX + Math.cos(a) * 54 * r), y = Math.round(CY + Math.sin(a) * 14 * r); P.when(() => { const o = P.get(x, y); if (o && o.k === 'board') P.set(x, y, { g: L.pick('▬▭≡▪', i, 7), c: SPINES[i % 7] }); }); }
    wheelIn(P, '#a87e58'); return P;
  };
  // ---- the birch room: the wheel has come down in the top of the tree. Dark flags, the red carpet all round, twelve candles, gold leaves
  const TREE = (x, y) => { const d = wellD(x, y); return d > 0.93 && d + (soft(x * 0.33, y * 0.7) - 0.5) * 0.42 < 1.2; };
  FLOORS[3] = { id: 'birch', name: 'the birch room', shape: (x, y) => S3(x, y, 54, 14, 16, 2.3), spots: [[-43, 1], [43, 1]], tone: ['#332f42', '#4c465e'], rim: '#c8b464', dust: ['•*,°✦', ['#fff4c0', '#c0cc88', '#e8d070', '#ffffff']], log: 'The wheel falls right past the hall and lands in the top of the birch tree.' };
  FLOORS[3].paint = (sh) => {
    const ring = (x, y) => Math.hypot((x - CX) / 54, (y - CY) / (y < CY ? 14 : 16));
    const P = painting(sh, 7, (x, y) => { const d = ring(x, y), a = Math.atan2((y - CY) * AS, x - CX), hem = Math.abs(d - 0.93) < 0.025 || Math.abs(d - 0.62) < 0.02, vine = Math.abs(d - (0.775 + 0.05 * Math.sin(a * 12))) < 0.022; if (d < 0.95 && d > 0.6) return { k: 'carpet', g: hem ? '▪' : vine ? '∙' : ' ', c: hem || vine ? '#e0ac58' : '#9a424e', b: dim('#8a2a3c', 0.92 + hash(x, y, 1) * 0.12) }; return { k: 'floor', g: hash(x, y, 1) < 0.05 ? '·' : ' ', c: '#6a6478', b: checker(x, y, '#433c50', '#302b3a') }; },
      (x, y, j) => (j === 6 ? { g: '▄', c: '#6a6078', b: '#2a2632' } : Object.assign(brick(x, y, 0.95, '#38344a', '#4c465e'), Math.abs(x - CX) > 6 && (x + 2) % 14 < 5 && j > 0 ? { g: (x + 2) % 14 === 0 ? '▌' : (x + 2) % 14 === 4 ? '▐' : ' ', c: '#8a80a0', b: '#1c1826' } : {})), '#2c2838');
    for (let i = 0; i < 70; i++) { const a = hash(i, 1, 1) * 6.28, r = 0.35 + hash(i, 2, 1) * 0.6, x = Math.round(CX + Math.cos(a) * 52 * r), y = Math.round(CY + Math.sin(a) * 14 * r); P.when(() => { const o = P.get(x, y); if (o && (o.k === 'carpet' || o.k === 'floor')) P.set(x, y, { g: L.pick('•,\'*', i, 3), c: '#e8d880' }); }); }
    wheelIn(P, '#8a7c4a', 'floor');
    P.each(CX - 30, CY - 16, CX + 30, CY + 16, (x, y, o) => { if (!o || !TREE(x, y) || !['carpet', 'floor', 'board'].includes(o.k)) return null; const n = soft(x * 0.33, y * 0.7), lit = 1.15 - (y - CY + 14) / 60 + (n - 0.5) * 0.6; return { k: 'leaf', g: L.pick('✦♦•°"*,', x, y), c: dim(mix(of('#c0cc88'), of('#fff4c0'), n), lit), b: dim(mix(of('#5c6a34'), of('#9a964a'), n), lit * 0.85) }; });
    for (const s of [-1, 1]) for (const [dx, dy] of [[25, -11.5], [38, -9.5], [48.5, -5], [48.5, 7], [38, 11.5], [25, 13.5]]) { const x = CX + s * dx, y = Math.round(CY + dy); P.set(x, y, { k: 'candle', g: '┃', c: '#f0e8d8' }); P.set(x, y - 1, { k: 'candle', g: '*', c: '#ffd890' }); P.set(x, y + 1, { k: 'candle', g: '┴', c: '#c8964a' }); }
    return P;
  };
  const paintingOf = (n) => FLOORS[n].P || (FLOORS[n].P = FLOORS[n].paint(FLOORS[n].shape));

  // a floor's cells, ready to be the zone's. Its legend goes into the zone's under names of its own (the private letters of two paintings are the same)
  function tilesOf(z, n) {
    const all = z._fallTiles || (z._fallTiles = []); if (all[n]) return all[n]; const P = paintingOf(n), rows = FLOORS[n].rows || (FLOORS[n].rows = P.rows()), Q = z.def.legend;
    return (all[n] = rows.flatMap((r) => Array.from(r).map((ch) => { if (ch === ' ') return z.resolveTile(' '); const id = 'fall' + n + ch; if (!Q[id]) Q[id] = P.legend[ch]; return z.resolveTile(id); })));
  }
  const nothing = (z) => { const id = 'fallvoid'; if (!z.def.legend[id]) z.def.legend[id] = Object.assign({}, KIND.void, { glyph: '\u00a0', color: ['#15121e'], bg: ['#0a080e'] }); return z.resolveTile(id); };
  function setCells(z, pickCell) { for (let i = 0; i < z.cells.length; i++) z.cells[i] = pickCell(i, i % z.w, (i / z.w) | 0) || z.cells[i]; z._tileN = (z._tileN || 0) + 1; z.invalidate(); }
  // the wheel comes loose: a gap all round it that nobody walks over
  const loosen = (z) => { const v = nothing(z); setCells(z, (i, x, y) => (wheelD(x, y) > 0.99 && wellD(x, y) < 1.1 ? v : null)); };
  const aloft = (z) => { const v = nothing(z), w = z._fall.wheel; setCells(z, (i, x, y) => (wheelD(x, y) <= 1 ? w[i] : v)); };
  const whole = L.inRoom; L.inRoom = (x, y) => { const S = W.zone && W.zone._fall; return S && S.shape ? S.shape(x, y) : whole(x, y); };

  // ================================================================ what you see as you fall
  // You look straight down a well that goes through every floor. Heights are in H, how far above the wheel you're looking from: a thing h
  // above the wheel is drawn H / (H - h) times its size, so a floor under you is small and grows till it's the floor you stand on, and one
  // above you flies out past the edges of the screen. LEVELS: how far down each floor is; `wall`: how much of the well under it is masonry.
  const hall = { P: () => L.hall, c: L.WELL }, LEVELS = [{ at: 0, wall: 3.1, P: () => L.room, tone: ['#2e2440', '#4a3a66'] }, { at: 5.3, wall: 2.1, n: 0 }, { at: 9.5, wall: 2.1, n: 1 }, { at: 13.7, wall: 1.9, n: 2 }, { at: 17.5, wall: 2, P: hall.P, c: hall.c, tone: ['#34303f', '#544a5e'] }, { at: 21.6, wall: 0, n: 3 }];
  const levelOf = (n) => (n < 0 ? 0 : LEVELS.find((q) => q.n === n).at), toneOf = (q) => (q.rgb = q.rgb || (q.tone || FLOORS[q.n].tone).map(of));
  const seenCell = new Map(), decoded = (P, x, y) => { let m = seenCell.get(P); if (!m) seenCell.set(P, m = new Map()); const k = y * 512 + x; let v = m.get(k); if (v === undefined) { const o = P.get(x, y); m.set(k, v = o && o.k !== ' ' ? { g: o.g || ' ', c: of(o.c) || [106, 100, 112], b: of(o.b) || [10, 8, 14] } : null); } return v; };
  const BLACK = [8, 6, 12];
  function shaft(pen, z, fallen, speed, o) {
    const [ox, oy] = W.viewFrom(z, z.player.x, z.player.y), x1 = Math.min(z.w - 1, ox + W.VIEW_W), y1 = Math.min(z.h - 1, oy + W.VIEW_H), beat = Math.floor(z.t * 26), gold = o.gold, lamp = gold ? [255, 214, 120] : [214, 160, 255], near = LEVELS.map((q) => { const h = fallen - q.at, lo = h - q.wall; return { q, h, s: h < 1 ? 1 / (1 - h) : 0, sb: lo < 1 ? 1 / (1 - lo) : 0 }; }).filter((q) => q.sb > 0);
    for (let y = Math.max(0, oy); y <= y1; y++) for (let x = Math.max(0, ox); x <= x1; x++) {
      const d = wellD(x, y); if (d < 0.955) continue; const a = Math.atan2((y - CY) / RY, (x - CX) / RX) * 180 / Math.PI + 180; let done = false;
      for (const { q, h, s, sb } of near) {
        if (s && d / s >= 1) {   // a floor, seen whole: from under your feet, or going away over your head
          const P = q.P ? q.P() : paintingOf(q.n), c = q.c || R0, f = (q.c ? q.c.rx / RX : 1) / s, X = Math.round(c.x + (x - CX) * f), Y = Math.round(c.y + (y - CY) * f), v = X >= 0 && Y >= 0 && X < P.w && Y < P.h ? decoded(P, X, Y) : null, k = h > 0 ? Math.max(0.25, 1 - h * 0.7) : Math.max(0.35, 1 + h * 0.3), t = toneOf(q);
          if (!v) { const r = Math.floor(a / 3) & 1; pen.put(x, y, r ? '·' : ' ', fade(t[1], 0.4 * k), fade(t[0], (r ? 0.42 : 0.36) * k)); }
          else { const big = s > 1.35 || s < 0.7, b = fade(v.b, k); pen.put(x, y, big && !'▀▄█▌▐'.includes(v.g) ? ' ' : v.g, fade(v.c, k), big ? mix(b, fade(v.c, k), v.g === ' ' ? 0 : 0.18) : b); }
          if (s < 1 && o.side) { const fr = Math.hypot(x - (CX + o.spot[0] * s), (y - (CY + o.spot[1] * s)) * AS); if (fr < 15) pen.glow(x, y, [170, 96, 255], 0.8 * (1 - fr / 15)); }
          done = true; break;
        }
        if (sb && d >= sb) {   // the wall of the well, between one ceiling and the next floor
          const hh = 1 - 1 / d, lv = fallen - hh - q.at, t = toneOf(q), row = Math.floor(lv * 8), off = (row & 1) * 7.5, joint = ((a + off) % 15) < 15 / Math.max(6, 11 * d), tread = ((a - lv * 95) % 360 + 360) % 360, k = Math.max(0.16, 1.2 - hh * 1.15) * (0.9 + 0.2 * hash(Math.floor((a + off) / 15), row, 4)), edge = (lv * 8) % 1 < 0.22 * d;
          let b = fade(mix(t[0], t[1], hash(Math.floor((a + off) / 15), row, 7) * 1.25), k * (edge ? 0.62 : 1.12)), g = joint ? (Math.abs(x - CX) / RX > Math.abs(y - CY) / RY ? '─' : '│') : edge ? '·' : ' ', c = fade(b, 0.55);
          if (tread < 30 && lv > 0.15) { const st = Math.floor(lv * 5 + tread / 10) & 1; b = fade(st ? [150, 142, 176] : [112, 104, 136], k); c = fade([214, 206, 232], k); g = st ? '▌' : ' '; }   // what's left of the stair, winding up past you
          const li = Math.abs(((a - lv * 95 - 200) % 360 + 360) % 360 - 6); if (li < 6 && (lv % 0.8 + 0.8) % 0.8 < 0.13) { b = fade(lamp, 0.55 + 0.45 * k); g = '✦'; c = [255, 250, 255]; }
          const st = speed * (d - 0.9); if (hash(Math.floor(a / 1.6), beat >> 1, 3) < Math.min(0.13, st * 0.03)) { g = fx.strokeOf(x - CX, y - CY); c = mix(c, gold ? [255, 236, 190] : [226, 214, 255], 0.75); }   // the wind
          if (lv < 0.12 || q.wall - lv < 0.12) { b = fade(mix(t[1], [230, 220, 240], 0.35), k); g = '▪'; c = fade(b, 0.6); }
          pen.put(x, y, g, c, b); done = true; break;
        }
      }
      if (!done) pen.put(x, y, ' ', BLACK, BLACK);
      if (d < 1.28) { const v = (1.28 - d) / 0.33; pen.glow(x, y, gold ? [255, 190, 90] : [120, 70, 200], 0.22 * v); if (o.side) { const w = 0.5 + 0.5 * Math.cos((a - (o.side > 0 ? 180 : 0)) * Math.PI / 180); if (w > 0.6) pen.glow(x, y, [190, 120, 255], (w - 0.6) * 2.4 * v * (0.8 + 0.2 * soft(z.t * 11, y))); } }
    }
    // the candles' flames are blown out flat behind them as you go down
    for (const c of L.candles(R0)) { const u = unit(c.x - CX, c.y - CY), m = Math.min(5, 1 + speed * 1.1); if (!gold) for (let i = 1; i <= m; i++) pen.put(c.x + u.x * i * 1.2, c.y - 1 + u.y * i * 1.2, i < 2 ? '*' : fx.strokeOf(u.x, u.y), fade([224, 176, 255], 1 - i / (m + 2)), null); }
  }
  // him, in the air over you, with the wind in his robe
  const LEAP = ['    \\.^./      ', ' W  |VVV|   W ', '  \\#(O O)#_/  ', '   \\#\\-/###   ', ' .-#######-.  ', '/####:#:####\\ ', '\\###:###:###/ ', " '\\_/\\_/\\_/'  "], body = {};
  function himAloft(pen, z, x, y, up, t) {
    if (!body.sprite) L.dress(body, LEAP, false, { cloth: '#4a3470', lx: 7, ly: 0, own: {}, reach: 20 }); const X = Math.round(x + (soft(t * 3, 2) - 0.5) * 3), Y = Math.round(y - up);
    LEAP.forEach((r, j) => { const w = j > 3 ? Math.round((soft(t * 9, j) - 0.5) * 1.6) : 0; Array.from(r).forEach((ch, i) => { if (ch === ' ') return; const g = body.sprite[j][i], face = 'WVO^.'.includes(ch) && j < 4; pen.put(X - 7 + i + w, Y - 7 + j, face ? ch : g === '\u00a0' ? ' ' : g, face ? [255, 232, 190] : [206, 196, 236], [40, 28, 62]); }); });
  }

  // ================================================================ the way down, a step at a time
  const calmDown = (e, z) => { for (const t of (z.rlBlows || []).slice()) t.cancel(); for (const f of F.list(z).slice()) if (f !== z.big) F.out(f, true); e.line = e.thread = e.stamp = e.arm = e.cut = null; e.sink = e.burnt = 0; e.gone = false; e.beside = 0; if (e.act && e.act.d) e.act = null;
    z.telegraphs.length = 0; if (z._wax) { z._wax = []; z._prints = []; z._waxTells = []; e.boiling = null; } if (e.flung && e.flung.half) e.flung = e.open = null; };   // lich-again.js: round 2's wax stays on the floor it was spilled on, and half a shield in the air is left behind
  const outOf = (e, z) => { const p = z.player; if (!W.occupies(e, p.x, p.y)) return; const q = RL.freeNear(z, p.x + Math.sign(p.x - e.x || 1) * 9, p.y, 20); if (q) W.teleport(q.x, q.y); };   // he stands where you are: you're moved out
  // He goes up in flame where he is, stands up on the wheel, and if you aren't on it his arm comes for you. He has the flame by then: he calls it in
  function takeHold(e, z) {
    const S = z._fall, p = z.player; calmDown(e, z); if (S.from == null) { S.from = e.hp / e.maxHp; S.share = Math.max(0.02, S.from - 0.25) / 4; } S.phase = 'haul'; S.go = null; const card = z.find('lich_card'); if (card && S.card == null) { S.card = card.y; card.y = 1; }   /* the shelf in his room isn't on the floors: out of reach till you're home */ e.falling = true; for (const f of e.onFall) f(e, z, S.n + 1); say('takes hold of you, on floor', S.n); if (!S.home) S.home = z.cells.slice(); S.wheel = S.wheel || z.cells.slice(); S.cam = { k: 0 };
    if (!L.has(e)) pullIn(e, z);
    let stood = false, armed = 0, pulled = false, loose = 0, pings = 0; B.pose(e, 'stand');
    B.act(e, 'haul', () => {
      const t = e.act.t, on = onWheel(p.x, p.y);
      if (t < 0.3) { e.burnt = t / 0.3; return; }
      if (!stood) { stood = true; const spots = [[0, 1], [-10, 1], [10, 1]].filter(([a, b]) => !on || Math.abs(p.x - CX - a) > 9 || p.y > CY + b + 1 || p.y < CY + b - 12), q = spots[0] || [p.x > CX ? -10 : 10, 1]; B.place(e, CX + q[0], CY + q[1]); outOf(e, z); fx.bits(z, e.x, e.y - 3, { n: 30, glyphs: '▓▒^\'', colors: ['#9a5af0', '#d8b8ff', '#5a2ab0'], speed: 26, life: 0.6, up: 14, w: 5, h: 3 }); }
      e.burnt = Math.max(0, 1 - (t - 0.3) / 0.25); if (t < 0.6) return;
      if (!on && !pulled) {   // his arm is longer than it was
        if (!armed) { armed = t; B.pose(e, 'palm'); e.arm = { t: z.t }; } if (t - armed < 0.55 || RL.carried(z)) return; pulled = true; const s = Math.sign(p.x - e.x) || 1, to = [CX + (e.x === CX ? s * 12 : Math.sign(CX - e.x) * 8), CY + 4];
        RL.carry(z, { path: [[p.x, p.y], [(p.x + to[0]) / 2, (p.y + to[1]) / 2], to], secs: 0.55, height: 5, onEnd: () => { e.arm = null; } }); if (S.n < 0) W.log('The lich gets hold of your collar and pulls you on to the candle wheel.', 'c-bad'); return;
      }
      if (RL.carried(z)) return; if (!on) { pulled = false; armed = t - 0.4; return; }
      if (!loose) { loose = t; e.arm = null; B.pose(e, 'cast'); loosen(z); fx.shake(z, 4, 0.3); if (S.n < 0) chains(z, S); }
      const k = t - loose, n = S.n < 0 ? 4 : 2, gap = S.n < 0 ? 0.26 : 0.2; if (pings < n && k > 0.3 + pings * gap) { pings++; S.snapped = pings; fx.shake(z, 3 + pings * 1.5, 0.22); if (S.n < 0) { const c = CHAIN[pings - 1]; if (pings === 1) z.float(CX + c[0], CY + c[1] - 3, 'PING', '#ffffff', 0.8); fx.bits(z, CX + c[0], CY + c[1], { n: 12, glyphs: '°-¦', colors: ['#d8e0f0', '#8a94a8', '#ffd66e'], speed: 34, life: 0.6, up: 10 }); } else fx.bits(z, CX + (pings & 1 ? -19 : 19), CY, { n: 16, glyphs: '▪▬.', colors: FLOORS[S.n].dust[1], speed: 26, life: 0.6, up: 8, h: 8 }); }
      if (k > 0.3 + n * gap + 0.1) drop(e, z);
    });
  }
  // the four chains it hangs on: they come tight, and go one after another
  const CHAIN = [[-13, -7], [13, 7], [13, -7], [-13, 7]];
  const chains = (z, S) => fx.add(z, { life: 6, layer: 'air', until: () => S.phase !== 'haul' && S.clk - S.t0 > 0.5, draw(pen, t) { CHAIN.forEach(([a, b], i) => { const gone = (S.snapped || 0) > i, up = gone ? (S.off = S.off || {}, S.off[i] = S.off[i] || t, (t - S.off[i]) * 60) : 0; for (let j = 1 + Math.floor(up); j < 44; j++) { const w = gone ? Math.sin(j * 0.5 + t * 30) * 2.2 : S.snapped ? Math.sin(t * 60 + j) * 0.5 : 0; pen.put(CX + a + w, CY + b - j, j & 1 ? '°' : '¦', gone ? [255, 236, 190] : [196, 206, 226]); } }); } });

  function drop(e, z) {
    const S = z._fall, f = z.big, from = levelOf(S.n); S.n++; const Q = FLOORS[S.n], to = levelOf(S.n), secs = T.DROP[S.n], side = Math.random() < 0.5 ? -1 : 1, spot = Q.spots.find((q) => Math.sign(q[0]) === side), land = { x: CX - side * 10, y: CY + 3 };
    Object.assign(S, { phase: 'drop', t0: S.clk, secs, side, spot, shape: onWheel }); S.beds = null; for (const q of z.entities.slice()) if (q.kind === 'lichbed') z.remove(q); aloft(z); say('falls to', Q.name, 'the flame', side < 0 ? 'left' : 'right'); if (S.n === 0) { W.log('The chains snap, and the wheel falls down the tower with both of you on it.', 'c-bad'); L.after(z, 0.5, () => W.log('The flame flies out of the lich\'s crown and over the edge.', 'c-magic')); }
    F.drop(f); Object.assign(f, { st: 'away', yours: false, win: { x: -99, y: -99, dx: 0, dy: 1 }, back: 1e12, trail: [], x: CX + side * 19, y: CY });
    e.arm = null; e.pose = null; e.gone = true; e.solid = false; e.sprite = null; e.glyph = '\u00a0'; const hx = e.x, hy = e.y; B.place(e, land.x, land.y); z._scorch.length = 0; fx.shake(z, 9, 0.4);
    // u 0..1 of the way: quicker and quicker, so that it stops at its fastest
    const way = (u) => 0.22 * u + 0.78 * u * u, pace = (u) => (0.22 + 1.56 * u) * (to - from) / secs;
    let t = 0; fx.add(z, { life: 1e9, layer: 'air', anywhere: true, until: () => z._fall !== S || S.phase !== 'drop', draw(pen) {
      if (e.act && e.act.name === 'drop') t = e.act.t; const u = Math.min(1, t / secs); shaft(pen, z, from + (to - from) * way(u), pace(u), { side, spot });
      if (t < 0.75) { const k = t / 0.75, X = hx + (CX + side * 21 - hx) * Math.min(1, k * 1.5), Y = hy - 10 + (CY - hy + 10) * k * k; FX.flameAt(pen, Math.round(X), Math.round(Y - Math.sin(Math.min(1, k * 1.5) * Math.PI) * 4), z.t, k < 0.7 ? 2 : 1, { out: Math.max(0, k - 0.7) }); }   // out of his crown and over the edge
      const m = Math.min(1, t / 0.5), hang = u > 0.86 ? 1 - (u - 0.86) / 0.14 : 1; himAloft(pen, z, hx + (land.x - hx) * Math.min(1, u * 1.6), hy + (land.y - hy) * Math.min(1, u * 1.6), m * 9 * hang, z.t);
    } });
    let marked = false; B.act(e, 'drop', () => {
      const left = secs - e.act.t; if (left > 0.3 && Math.random() < 0.25) fx.shake(z, 1.5 + 3 * (1 - left / secs), 0.12);
      if (!marked && left <= 1.15) { marked = true; RL.blow(z, { cells: RL.disc(land.x, land.y - 1, 19).filter((c) => wheelD(c.x, c.y) < 0.97), tell: Math.max(0.05, left), raw: TR('medium') * e.mulA, name: 'the lich, landing on you', by: e, color: MARK, knock: 5, from: { x: land.x, y: land.y - 1 }, heavy: false }); }   // he comes down where his shadow is
      if (left <= 0) landed(e, z);
    });
  }
  function landed(e, z) {
    const S = z._fall, Q = FLOORS[S.n], f = z.big, p = z.player, tiles = tilesOf(z, S.n); S.phase = 'race'; S.t0 = S.clk; S.won = null; S.last = null; S.next = S.clk + 1.1; S.shape = Q.shape; S.beds = null; S.books = null; S.boughs = null; setCells(z, (i) => tiles[i]); furnish(e, z);
    e.gone = false; e.clipped = -1; B.pose(e, 'stoop'); outOf(e, z);
    // what was standing about in his room comes down with you: a beetle (your candle is moved by core.js, candleFrame)
    for (const q of z.entities) if (q.kind === 'twbeetleout' && !onWheel(q.x, q.y)) { const c = RL.freeNear(z, CX + rnd(-12, 12), CY + 6, 20); if (c) { q.x = c.x; q.y = c.y; if (q.fx != null) { q.fx = c.x; q.fy = c.y; } } }
    W.stopT = Math.max(W.stopT, 0.07); fx.shake(z, 13, 0.55); fx.wave(z, CX, CY, { r: 62, t: 0.6, glyphs: '█▓▒░', color: Q.dust[1][1], from: 18, thick: 4 }); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; fx.bits(z, CX + Math.cos(a) * 21, CY + Math.sin(a) * 11, { n: 9, glyphs: Q.dust[0], colors: Q.dust[1], speed: 62, life: 1.1, up: 9, dir: a, spread: 0.5 }); }
    W.log(Q.log, 'c-bad'); say('stops at', Q.name); const at = { x: CX + S.spot[0], y: CY + S.spot[1] }, s = { x: CX + S.side * 20, y: CY + 1 };
    fx.add(z, { life: 0.45, layer: 'air', draw(pen, t, k) { for (let i = 5; i >= 0; i--) { const u = Math.max(0, k - i * 0.05), X = s.x + (at.x - s.x) * u, Y = s.y + (at.y - s.y) * u - Math.abs(Math.sin(u * Math.PI * 2)) * 5 * (1 - u * 0.5); if (i) pen.put(X, Y, '▓▒░·'[i - 1] || '·', [170 - i * 18, 110 - i * 12, 255 - i * 20]); else FX.flameAt(pen, Math.round(X), Math.round(Y), z.t, 1); } } });
    const need = Math.hypot(S.spot[0], S.spot[1] * AS) / (T.WALK * Math.max(0.4, G.stats().speed || 1)) * (Q.books ? 1.45 : 1.2), limit = need + Math.max(0.75, T.SLACK - 0.05 * Math.max(0, G.rematch.wins('lich') - 3));   /* and he gets a little quicker each time he's called back */ S.limit = S.clk + limit; let stuck = 0, gave = false, nearest = 1e9, ran = S.clk;
    // THE RACE. He won't go through you: if you only stand in his way he goes under the floor in flame (line), but if you're running for it he stays behind you.
    // He's winded first; then he goes for it at the pace that gets him there `limit` after the stop. Whatever hits him on the way makes him later
    B.act(e, 'race', (dt) => {
      const t = e.act.t; if (!gave && t > 0.45) { gave = true; settle(z, at); }
      if (gave && f.st === 'lie' && !F.yours(z) && !z.dying && Math.abs(p.x - f.x) < 3 && Math.abs(p.y - f.y) < 2) F.catch(f);   // running past it counts: elsewhere you have to stand right on it
      if (gave && (f.st === 'you' || (f.st === 'fly' && f.yours))) return won(e, z); if (gave && ['fly', 'on', 'away'].includes(f.st)) return over(e, z, L.has(e) ? 'his' : 'gone');
      if (e.daze > S.clk) { S.limit += dt; B.pose(e, 'stoop'); return; } if (t < T.WIND) return; B.pose(e, 'palm'); const left = dist({ x: e.fx, y: e.fy }, { x: f.x, y: f.y + 2 }); if (left < 5) { if (f.st === 'beetle') F.puff(f, z); F.give(f, e); e.next = 0.45; B.pose(e, 'stand'); fx.wave(z, e.x, e.y - 5, { r: 26, t: 0.45, glyphs: '░▒', color: '#c89cff' }); return over(e, z, 'his'); }
      const v = left / Math.max(0.12, S.limit - S.clk), u = unit(f.x - e.fx, f.y + 2 - e.fy), step = Math.min(left, Math.min(v, 90) * dt), X = e.fx + u.x * step, Y = e.fy + u.y * step;
      const inWay = Math.abs(p.x - X) < 8 && p.y > Y - 12 && p.y <= Y + 1 && Math.abs(p.x - X) < Math.abs(p.x - e.fx) + 0.01 && Math.sign(p.x - e.fx) === Math.sign(u.x); const far = dist(p, f); if (far < nearest - 0.5) { nearest = far; ran = S.clk; } if (inWay) { if (S.clk - ran > 0.25) stuck += dt; if (stuck > 0.45) { S.late = true; return B.line(e, z, { x: Math.round(f.x), y: Math.round(f.y) + 1 }, () => { over(e, z, 'line'); B.stoop(e, z, 0.35); }); } return; }
      B.place(e, X, Y); if (Math.random() < 0.6) fx.bits(z, e.x - u.x * 6, e.y - 1, { n: 2, glyphs: '░~°', colors: ['#6a4aa8', '#8a80a8'], speed: 9, life: 0.5, up: 2, h: 5 });
    });
  }
  const settle = (z, at) => { const f = z.big; Object.assign(f, { st: 'lie', t: 0, rested: false, x: at.x, y: at.y, vx: 0, vy: 0, no: 0, win: null, back: 0, trail: [] }); FX.sparks(z, at.x, at.y, 16); };
  // you have it: he pulls up short, and for a moment he hasn't got anything
  function won(e, z) { say('you get there first'); over(e, z, 'yours'); B.pose(e, 'stoop'); fx.wave(z, z.player.x, z.player.y, { r: 20, t: 0.4, glyphs: '░·', color: '#ffe8b0' }); B.act(e, 'beaten to it', () => { if (e.act.t > T.WON) { B.pose(e, 'stand'); B.idle(e, 0.1); } }); }
  function over(e, z, how) { const S = z._fall; S.phase = 'on'; S.won = how; S.t0 = S.clk; e.falling = false; e.plan = null; e.held = 0; say('the race is over:', how); if (how !== 'line') B.idle(e, 0.25); }

  // What he has left above stage 3's quarter is shared out over the four floors. A floor lasts till he's at its mark, but LEAST seconds
  // after the race at least, so that the floor gets its turn, and LAST at most.
  // THE MARKS. Stage 3 comes at a quarter, and he has been to all four floors by then: a run of good blows took him from the household
  // to the end in ten seconds. So no blow takes him past a floor's mark; if he's at it early he calls the flame in, which shuts you out in the way you know
  const markOf = (e) => { const S = W.zone && W.zone._fall; if (!S || e.stage !== 2 || S.n >= 3) return 0; return Math.ceil(e.maxHp * (S.from == null ? 0.45 : S.from - S.share * (Math.max(0, S.n) + 1))); };
  G.on('enemyHurt', (e) => { if (e.enemy === 'lich' && e.least && !e.down && e.hp < markOf(e)) e.hp = markOf(e); });   // what your gear adds to a blow comes after his own say in it
  const pullIn = (e, z) => { const f = z.big, s = { x: f.x, y: f.y }; F.give(f, e); fx.add(z, { life: 0.35, layer: 'air', draw(pen, t, k) { for (let i = 0; i < 9; i++) { const u = Math.max(0, k - i * 0.05); pen.put(s.x + (e.x - s.x) * u, s.y + (e.y - 9 - s.y) * u, '█▓▒░·'[i >> 1] || '·', [200 - i * 14, 150 - i * 12, 255]); } } }); };
  // every frame he's up: when to fall, and what each floor does
  function floor(e, z, dt) {
    const S = z._fall; if (!S || z._ending) return;
    if (S.phase === 'race' && !(e.act && ['race', 'line', 'drop'].includes(e.act.name))) over(e, z, L.has(e) ? 'his' : 'gone');   // he caught it as he went under: that's the race as well
    if (S.n >= 0 && S.n < 3 && e.stage === 2 && S.shut !== S.n && e.hp <= markOf(e) && ((S.phase === 'race' && z.big.st !== 'away') || S.phase === 'on') && !L.has(e) && !(e.line || e.sink)) { S.shut = S.n; e.arm = null; pullIn(e, z); if (S.phase === 'race') over(e, z, 'his'); B.pose(e, 'stand'); B.idle(e, 0.4); e.next = 0.6; }
    if (S.phase === 'room' || S.phase === 'on') {
      const due = S.phase === 'room' ? S.go && S.clk > S.go : e.stage === 2 && S.n < 3 && S.clk - S.t0 > (e.hp <= markOf(e) ? T.LEAST : T.LAST);
      if (due && e.stage === 2 && !(S.beds || []).some((b) => b.run) && !RL.carried(z) && !z.dying) return takeHold(e, z);
    }
    if (S.n >= 0 || S.go) e.nRaise = 1e9;   // there are no niches down here to raise anybody from
    if (S.n < 0 || (S.phase !== 'race' && S.phase !== 'on')) return;
    if (e.stage !== 2 || S.clk < S.next || z.telegraphs.some((t) => t.style !== 'light') || e.line || (e.act && ['throw', 'stamp', 'hand', 'drink', 'shield', 'rug', 'bumped', 'leap'].includes(e.act.name)) || RL.carried(z)) return;   // one thing at a time
    if (ACTS[S.n].go(e, z, S) !== false) { S.next = S.clk + T.EVERY; S.acts = (S.acts || 0) + 1; }
  }
  // the lights go out wherever you are by then. The floor keeps still for it, and he mustn't be kept from you by a hole
  function dark(e, z) { const S = z._fall; e.falling = false; if (S.n < 0) return; if (z.big.st === 'away' && z.big.back > 1e9) settle(z, { x: CX + S.spot[0], y: CY + S.spot[1] }); S.phase = 'on'; S.boughs = null; S.books = null; if (S.n === 2) { const b = z.resolveTile('fall2' + FLOORS[2].rows[CY][CX + 45]); setCells(z, (i) => (z.cells[i].name === KIND.void.name ? b : null)); } }

  // ================================================================ what each floor does
  // Whatever it is, it's for anybody who hasn't got the flame. It takes HURTS of his health, whatever you wear (what your gear adds to a
  // blow isn't added to a bust: it took a fifth of him), and it makes him late
  const hitsHim = (e, z, cells, what) => { if (e.gone || e.down || L.has(e) || !cells.some((c) => Math.abs(c.x - e.x) < 7 && Math.abs(c.y - e.y + 1) < 3)) return false; e.daze = z._fall.clk + T.STALL; say(what, 'hits him'); const was = e.hp, n = Math.round(e.maxHp * T.HURTS); W.damageEnemy(e, n, { src: 'floor', at: { x: e.x, y: e.y - 4 } }); if (!e.dead && !e.down) e.hp = Math.max(e.hp, was - n); fx.shake(z, 3, 0.15); return true; };
  const ahead = (z, far) => { const S = z._fall, p = z.player, f = z.big; if (S.phase !== 'race' || dist(f, p) < 16) return { x: p.x, y: p.y }; const u = unit(f.x - p.x, f.y - p.y); return { x: Math.round(p.x + u.x * far), y: Math.round(p.y + u.y * far) }; };
  const HEAD = [' .--. ', '( oo )', ' \\__/ ', ' _||_ ', '▟████▙'];
  const ACTS = [
    // ---- busts: a shadow, and down one comes. In the race it comes down on the way there
    { go(e, z, S) {
      const at = ahead(z, 19), big = (S.acts || 0) % 3 === 2, c = B.clampIn(at.x, at.y), cells = RL.disc(c.x, c.y, big ? 19 : 14), tell = 1.15;
      const from = S.clk; fx.add(z, { life: 9, layer: 'air', until: () => z._fall !== S || S.clk - from >= tell || !['race', 'on'].includes(S.phase), draw(pen) { const k = (S.clk - from) / tell, up = 26 * (1 - k * k * k); HEAD.forEach((r, j) => Array.from(r).forEach((ch, i) => { if (ch !== ' ') pen.put(c.x - 3 + i, c.y - 4 + j - up, ch, [236, 240, 250], [92, 106, 130]); else if (j > 0 && j < 4 && i > 0 && i < 5) pen.put(c.x - 3 + i, c.y - 4 + j - up, ' ', [0, 0, 0], [92, 106, 130]); })); } });
      RL.blow(z, { cells, tell, raw: TR(big ? 'medium' : 'light') * e.mulA, name: 'a stone bust', by: e, color: '#1c2c48', heavy: false, knock: 3, onLand: () => { fx.shake(z, big ? 8 : 5, 0.25); fx.wave(z, c.x, c.y, { r: big ? 16 : 12, t: 0.35, glyphs: '▓▒░', color: '#c8d8ec' }); fx.bits(z, c.x, c.y, { n: 30, glyphs: '▟▙▪.', colors: ['#dce4f2', '#8a9ab4', '#5a6a82'], speed: 36, life: 0.9, up: 12 }); hitsHim(e, z, cells, 'a bust');
        const n = S.n, roll = hash(c.x, c.y, 3) < 0.5 ? -1 : 1; fx.add(z, { life: 40, still: true, until: () => z._fall.n !== n || z._fall.phase === 'home', draw(pen, t) { const r = Math.min(1, t * 1.6) * 6 * roll; [[-3, 0, '▟'], [-2, 0, '▄'], [0, 0, '▖'], [2, 0, '▗'], [3, 1, '▪'], [-1, 1, '▪']].forEach(([i, j, g]) => pen.put(c.x + i, c.y + j, g, [176, 190, 212])); ['(oo)'].forEach((q) => Array.from(q).forEach((ch, i) => pen.put(c.x - 2 + i + r, c.y - 1, ch, [226, 232, 244], [82, 96, 120]))); } }); } });
    } },
    // ---- beds: one rolls along its wall till it's opposite you, and goes across the room, wheel and all, with whoever is asleep in it
    { go(e, z, S) {
      const at = ahead(z, 16), tell = 1.05, secs = 0.5, x = Math.round(Math.max(CX - 53, Math.min(CX + 53, at.x))), b = S.beds.filter((q) => !q.run).sort((q, r) => Math.abs(q.x - x) - Math.abs(r.x - x))[0]; if (!b) return false;
      const cells = RL.rect(x - 4, TOP, BW, FOOT - TOP + 1); b.run = { t: z._fall.clk + tell, x0: b.x, x, from: b.y, to: b.y === TOP ? FOOT - BH + 1 : TOP, hit: false, him: false, secs, tell }; z.telegraph(cells, tell + secs, () => {}, THING, { style: 'shadow', full: true });
    }, tick(e, z, S) {
      const p = z.player, off = (q) => { if (!W.occupies(q, p.x, p.y)) return; const c = RL.freeNear(z, p.x, q.y < CY ? TOP + BH + 1 : FOOT - BH - 1, 14); if (c) W.teleport(c.x, c.y); };
      // two on one wall don't fit in one place: the one that was there is pushed along, and pushes the next
      if (!S.beds) return; for (const b of S.beds) for (const q of S.beds) if (b !== q && !q.run && q.y === b.y && Math.abs(q.x - b.x) < 10 && (b.run || (b.came || 0) > (q.came || 0) || ((b.came || 0) === (q.came || 0) && b.x < q.x))) { const d = q.x === b.x ? (b.x < CX ? 1 : -1) : Math.sign(q.x - b.x), X = q.x + d; if (Math.abs(X - CX) <= 53) q.x = X; else { q.came = z._fall.clk; b.came = b.run ? b.came : 0; } q.e.x = q.x; off(q.e); }
      for (const b of S.beds) { const r = b.run, q = b.e; if (!r) continue; const k = (z._fall.clk - r.t) / r.secs; if (k < 0) { const u = Math.min(1, (z._fall.clk - r.t + r.tell) / (r.tell * 0.6)), X = Math.round(r.x0 + (r.x - r.x0) * u * u * (3 - 2 * u)); b.x = X; q.x = X + (u >= 1 ? Math.floor(z._fall.clk * 24) & 1 : 0); off(q); continue; } b.x = q.x = r.x; const was = q.y; q.y = Math.round(r.from + (r.to - r.from) * Math.min(1, k * k * 0.6 + k * 0.4));
        const lo = Math.min(was, q.y) - 1, hi = Math.max(was, q.y) + BH; if (!r.hit && Math.abs(p.x - b.x) <= 4 && p.y >= lo && p.y <= hi && !RL.carried(z)) { r.hit = true; const s = Math.sign(p.x - b.x) || (Math.random() < 0.5 ? 1 : -1), how = RL.hurt(z, { raw: TR('light') * e.mulA, name: 'a bed', by: e, heavy: false, knock: { dx: s, dy: 0, n: 2 } }); say('a bed runs into you:', how); if (Math.abs(p.x - b.x) <= 5) { const c = RL.freeNear(z, b.x + s * 7, p.y, 14); if (c) { p.x = c.x; p.y = c.y; G.state.pos = { x: c.x, y: c.y }; z.losKey = ''; } } }
        if (!r.him && hitsHim(e, z, RL.rect(b.x - 4, lo, BW, hi - lo), 'a bed')) r.him = true; if (Math.random() < 0.7) fx.bits(z, b.x, r.to > r.from ? q.y : q.y + BH, { n: 3, glyphs: '≡=-', colors: ['#d8c8b0', '#8a7460'], speed: 10, life: 0.35, w: 9 });
        if (k >= 1) { b.y = q.y = r.to; b.run = null; b.came = z._fall.clk; fx.shake(z, 5, 0.22); fx.bits(z, b.x, r.to === TOP ? TOP + 1 : FOOT - 1, { n: 22, glyphs: '°,\'~', colors: ['#ffffff', '#e8e0f0', '#c8b8a0'], speed: 26, life: 1.1, up: 8, w: 9 }); if (W.occupies(q, p.x, p.y)) { const c = RL.freeNear(z, p.x, p.y, 16); if (c) W.teleport(c.x, c.y); } } }
    } },
    // ---- books: they lie open. One shuts on whoever walks over it, a moment later; and one at a time they hop to where you are
    { go(e, z, S) {
      const free = S.books.filter((b) => b.st === 'open'); if (S.phase === 'race' || !free.length || S.books.some((q) => q.st === 'hop' || q.st === 'shutting')) return false; const p = z.player, b = free.sort((a, c) => dist(a, p) - dist(c, p))[0], c = B.clampIn(p.x, p.y), s = { x: b.x, y: b.y }, tell = 1.05; if (hole(c.x, c.y)) return false; b.st = 'hop'; b.t = z._fall.clk; Object.assign(b, { sx: s.x, sy: s.y, tx: c.x, ty: c.y, tell });
      RL.blow(z, { cells: page(c.x, c.y), tell, raw: TR('light') * e.mulA, name: 'a big book', by: e, color: THING, heavy: false, onLand: () => { b.x = c.x; b.y = c.y; snap(e, z, b); } });
    }, tick(e, z, S) {
      const p = z.player; for (const b of S.books || []) { if (b.st === 'shut' && z._fall.clk - b.t > 3) { b.st = 'open'; b.t = z._fall.clk; } if (b.st !== 'open' || z._fall.clk - b.t < 0.4 || S.books.some((q) => q.st === 'hop' || q.st === 'shutting')) continue; const him = !e.gone && !e.down && !L.has(e) && Math.abs(e.x - b.x) < 8 && Math.abs(e.y - b.y) < 3 && e.stage === 2, you = Math.abs(p.x - b.x) <= 7 && Math.abs(p.y - b.y) <= 2 && !RL.carried(z); if (!him && !you) continue;
        b.st = 'shutting'; b.t = z._fall.clk; b.tell = 0.62; RL.blow(z, { cells: page(b.x, b.y), tell: b.tell, raw: TR('light') * e.mulA, name: 'a big book', by: e, color: THING, heavy: false, onLand: () => snap(e, z, b) }); }
    } },
    // ---- boughs: bent down under the wheel all round it. The nearest one creaks round till it points at you, and whips up from the rim: outwards, or in over the wheel
    { go(e, z, S) {
      const p = z.player, b = S.boughs.filter((q) => z._fall.clk > q.back).sort((q, r) => dist(q, p) - dist(r, p))[0]; if (!b) return false; const tell = 1.05, at = ahead(z, 14), way = Math.atan2((at.y - b.y) * AS, at.x - b.x), cells = laneOf(b, way); if (cells.length < 9) return false;
      b.go = z._fall.clk; b.tell = tell; b.back = z._fall.clk + 9; b.to = b.rest + Math.atan2(Math.sin(way - b.rest), Math.cos(way - b.rest));
      RL.blow(z, { cells, tell, raw: TR('light') * e.mulA, name: 'a birch branch', by: e, color: THING, heavy: false, knock: 4, onLand: () => { fx.shake(z, 5, 0.25); b.up = z._fall.clk; const q = along(b, b.to); for (let i = 2; i < q.length; i += 5) fx.bits(z, q[i][0], q[i][1], { n: 9, glyphs: '•*,✦', colors: ['#fff4c0', '#c0cc88', '#e8d070'], speed: 24, life: 1.5, up: 9 }); hitsHim(e, z, cells, 'a branch'); } });
    } },
  ];
  // a branch from its place on the rim, pointing `way`: the middle of it, and the cells it comes up over
  const LONG = 34, along = (b, way) => { const q = []; for (let r = 0; r < LONG; r++) { const x = b.x + Math.cos(way) * r, y = b.y + Math.sin(way) * r / AS; if (!FLOORS[3].shape(Math.round(x), Math.round(y))) break; q.push([x, y]); } return q; };
  const laneOf = (b, way) => { const set = new Map(), side = Math.abs(Math.cos(way)) > 0.75; for (const [x, y] of along(b, way)) for (let j = -1; j <= 1; j++) for (let k = side ? 0 : -3; k <= (side ? 0 : 3); k++) { const X = Math.round(x) + k, Y = Math.round(y) + (side || !j ? j : 0); if (FLOORS[3].shape(X, Y)) set.set(X + ',' + Y, { x: X, y: Y }); } return [...set.values()]; };
  const page = (x, y) => RL.rect(x - 7, y - 2, 15, 5), OPEN = ['.______ ______.', '|≡≡ ≡≡≡│≡≡≡ ≡≡|', '|≡≡≡ ≡≡│≡ ≡≡≡≡|', '|≡≡≡≡≡ │≡≡≡≡ ≡|', "'------^------'"], SHUT = ['▄▄▄▄▄▄▄', '█▒✦✦✦▒█', '█▒▒✦▒▒█', '█▒▒▒▒▒█', '▀▀▀▀▀▀▀'];
  function snap(e, z, b) { b.st = 'shut'; b.t = z._fall.clk; fx.shake(z, 4, 0.18); z.float(b.x, b.y - 4, 'SNAP', '#f0e6d0', 0.6); fx.bits(z, b.x, b.y, { n: 20, glyphs: '▭\'.~', colors: ['#f0e6d0', '#c8b890'], speed: 30, life: 0.8, up: 8, w: 9 }); hitsHim(e, z, page(b.x, b.y), 'a book'); }

  // what stands about on a floor, and moves
  G.registerEntityKind('lichbed', { layer: 1, verb: () => null, defaults: { solid: true, footprint: true, glyph: ' ', color: '#c8a078', name: 'a bed', desc: 'A bed on castors, with one of the household fast asleep in it.' } });
  const BED = { up: ['▛▀▀▀▀▀▀▀▜', '▌(˘‿˘)  ▐', '▌▔▔▔▔▔▔▔▐', '▌ ◆   ◆ ▐', '▌   ◆   ▐', '▙▄▄▄▄▄▄▄▟'], down: ['▛▀▀▀▀▀▀▀▜', '▌   ◆   ▐', '▌ ◆   ◆ ▐', '▌▁▁▁▁▁▁▁▐', '▌(˘‿˘)  ▐', '▙▄▄▄▄▄▄▄▟'] };
  function furnish(e, z) {
    const S = z._fall, n = S.n, here = () => z._fall !== S || S.n !== n || S.phase === 'home' || S.phase === 'done'; for (const q of z.entities.slice()) if (q.kind === 'lichbed') z.remove(q); S.acts = 0;
    if (n === 1) S.beds = BEDX.map((dx, i) => { const y = i & 1 ? FOOT - BH + 1 : TOP, up = !(i & 1), c = BLANKET[i], b = { x: CX + dx, y, run: null }; b.e = z.spawn({ kind: 'lichbed', id: 'fallbed' + i, x: b.x, y, sprite: BED[up ? 'up' : 'down'].map((r) => r.replace(/ /g, '\u00a0')), spriteAnchor: { x: 4, y: 0 }, spriteColor: (ch) => ('▛▀▜▌▐▙▄▟'.includes(ch) ? '#d8a870' : '(˘‿)'.includes(ch) ? '#4a3a4a' : W.hex(...dim(c, 1.8))), spriteBg: (ch, i2, j) => { const row = up ? j : 5 - j; return '▛▀▜▙▄▟▌▐'.includes(ch) ? '#6a4a30' : row === 1 ? '#e8e2ee' : W.hex(...dim(c, row === 2 ? 1.25 : 1)); } }); return b; });
    if (n === 1) for (const b of S.beds) if (W.occupies(b.e, z.player.x, z.player.y)) { const c = RL.freeNear(z, z.player.x, z.player.y, 16); if (c) W.teleport(c.x, c.y); }
    if (n === 1) fx.add(z, { life: 1e9, still: true, layer: 'air', until: here, draw(pen) { for (let y = 21; y <= 25; y++) for (let x = CX - 6; x <= CX + 6; x++) fx.fire(pen, x, y, z.t, 0.45 + (y - 20) * 0.13); for (let j = 0; j < 9; j++) for (let i = -20; i <= 20; i++) { const r = Math.hypot(i / 20, j / 9); if (r < 1) pen.glow(CX + i, 26 + j, [255, 150, 60], 0.2 * (1 - r)); } (S.beds || []).forEach((b, i) => { const k = (z.t * 0.5 + i * 0.37) % 1; if (!b.run) pen.put(b.x + 3 + k * 3, (b.y === TOP ? b.y + 1 : b.y + 4) - k * 4, k < 0.5 ? 'z' : 'Z', fade([240, 236, 250], 1 - k * 0.6)); }); } });
    if (n === 2) { S.books = BOOKS.map(([dx, dy], i) => ({ x: CX + dx, y: CY + dy, st: 'open', t: S.clk, c: SPINES[[0, 1, 4, 5][i]] }));
      fx.add(z, { life: 1e9, still: () => !S.books || !S.books.some((b) => b.st !== 'open'), layer: 'ground', until: here, draw(pen) { for (const b of S.books || []) if (b.st !== 'hop') book(pen, z, b); } }); fx.add(z, { life: 1e9, still: true, layer: 'air', until: here, draw(pen) { for (const b of S.books || []) if (b.st === 'hop') book(pen, z, b); } }); }
    if (n === 3) { S.boughs = Array.from({ length: 10 }, (_, i) => { const a = (i + 0.5) / 10 * Math.PI * 2 + 0.1; return { x: CX + Math.cos(a) * RX * 1.02, y: CY + Math.sin(a) * RY * 1.02, rest: Math.atan2(Math.sin(a) * RY * AS, Math.cos(a) * RX), to: 0, back: 0, go: -99, up: -99, tell: 1 }; });
      fx.add(z, { life: 1e9, still: () => !(S.boughs || []).some((b) => S.clk < b.back), layer: 'ground', until: here, draw(pen) { for (const b of S.boughs || []) bough(pen, z, b); } });
      fx.add(z, { life: 1e9, still: true, layer: 'air', until: here, draw(pen) { for (let i = 0; i < 22; i++) { const q = hash(i, 5, 2), k = (z.t * (0.1 + q * 0.08) + q * 7) % 1, x = CX + (hash(i, 1, 8) - 0.5) * 100 + Math.sin(z.t * 1.3 + i) * 3, y = CY - 16 + k * 34; if (FLOORS[3].shape(Math.round(x), Math.round(y)) && e.stage !== 3) pen.put(x, y, '•,\'*'[i & 3], [232, 220, 140]); } } }); }
    // the blank parts of his dotted shape aren't drawn with the sprite (L.robe, above), so the dark behind them goes on the floor
    fx.add(z, { life: 1e9, layer: 'ground', until: here, still: () => L.has(e), draw(pen) { if (e.gone || e.down || e.stage === 3 || L.has(e) || !e.sprite || !e.spriteAnchor) return; e.sprite.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c === '\u00a0') pen.put(e.x - e.spriteAnchor.x + i, e.y - e.spriteAnchor.y + j, ' ', null, [34, 24, 56]); })); } });
    // where the flame is, for anybody who looks: rings running in to it while it's to be raced for, and an arrow at the edge if it's off the screen
    fx.add(z, { life: 12, layer: 'air', until: () => here() || S.phase !== 'race', draw(pen) { const f = z.big, X = CX + S.spot[0], Y = CY + S.spot[1], k = 1 - (z.t * 1.6) % 1; for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = 3 + 11 * k; pen.put(X + Math.cos(a) * r, Y + Math.sin(a) * r / AS, k < 0.4 ? '•' : '·', fade([236, 200, 255], 1 - k * 0.5)); }
      for (let j = -7; j <= 7; j++) for (let i = -13; i <= 13; i++) { const r = Math.hypot(i, j * AS) / 13; if (r < 1) pen.glow(X + i, Y + j, [180, 110, 255], 0.4 * (1 - r)); }
      const [ox, oy] = W.viewFrom(z, z.player.x, z.player.y), x = Math.round(f.st === 'away' ? X : f.x); if (x < ox + 1 || x > ox + W.VIEW_W - 2) { const s = x < ox + 1 ? 1 : -1, ex = s > 0 ? ox + 2 : ox + W.VIEW_W - 3; [[0, 0, s > 0 ? '◄' : '►'], [s, 0, '█'], [s * 2, 0, '█'], [s * 2, -1, '▄'], [s * 2, 1, '▀']].forEach(([i, j, g]) => pen.put(ex + i, Y + j, g, [240, 210, 255])); } } });
  }
  function book(pen, z, b) {
    let x = b.x, y = b.y, open = b.st !== 'shut', lift = 0; if (b.st === 'hop') { const k = Math.min(1, (z._fall.clk - b.t) / b.tell), q = k < 0.35 ? 0 : (k - 0.35) / 0.65; x = b.sx + (b.tx - b.sx) * q; y = b.sy + (b.ty - b.sy) * q; lift = Math.sin(q * Math.PI) * 9 + (k < 0.35 ? (Math.floor(z._fall.clk * 20) & 1) : 0); }
    x = Math.round(x); y = Math.round(y - lift); const near = b.st === 'shutting' ? Math.min(1, (z._fall.clk - b.t) / b.tell) : 0, cover = of(b.c);
    if (!open) { SHUT.forEach((r, j) => Array.from(r).forEach((ch, i) => pen.put(x - 3 + i, y - 2 + j, ch, ch === '✦' ? [255, 226, 140] : ch === '▒' ? fade(cover, 1.1) : fade(cover, 1.5), fade(cover, 0.8)))); return; }
    const flap = b.st === 'hop' && lift > 1 ? Math.floor(z._fall.clk * 12) & 1 : 0; OPEN.forEach((r, j) => Array.from(r).forEach((ch, i) => { const d = Math.abs(i - 7), up = near ? Math.round(near * near * d * 0.55) : flap ? Math.round(d * 0.3) : 0, edge = '._|\'-^'.includes(ch); if (near > 0.5 && d > 7 - (near - 0.5) * 6) return; if (ch === ' ' && j === 0) return; pen.put(x - 7 + i, y - 2 + j - up, ch, edge ? fade(cover, 1.6) : ch === '│' ? [150, 130, 100] : [150, 136, 116], edge ? fade(cover, 0.8) : [236, 226, 202]); }));
  }
  function bough(pen, z, b) {
    if (z._fall.clk < b.back && b.up > b.go) { const k = (z._fall.clk - b.up) / 0.35; if (k > 1) return; along(b, b.to).forEach(([x, y], i) => pen.put(x, y - Math.sin(k * 1.6) * i * 0.35, '▓', fade([244, 240, 236], 1 - k * 0.5))); return; }
    const k = z._fall.clk < b.back ? Math.min(1, (z._fall.clk - b.go) / b.tell) : 0, turn = Math.min(1, k * 3), way = b.rest + (b.to - b.rest) * (k ? turn * turn * (3 - 2 * turn) : 0), side = Math.abs(Math.cos(way)) > 0.75, q = along(b, way), n = Math.max(4, q.length * 0.85);
    q.forEach(([x, y], i) => { const w = k ? Math.sin(z._fall.clk * 50 + i) * 0.45 * k : 0; if (i < n) pen.put(x, y + w, side ? (i % 5 === 2 ? '╪' : '═') : i % 4 === 2 ? '╫' : '║', k ? [255, 252, 240] : [226, 220, 214], k ? [120, 96, 60] : null); if (i % 2) for (const s of [-1, 1]) if (hash(i, Math.round(b.x), s + 3) < 0.6) pen.put(x + (side ? 0 : s * 2), y + (side ? s : 0) + w, L.pick('•✦♦*', i, s + 5), k ? [255, 250, 180] : [214, 208, 116]); });
  }

  // ================================================================ home again
  // He's beaten, wherever that was: when his candles have lit up again gold the wheel goes back up past every floor with you on it, and
  // what he leaves is left in his own room. Answers how many seconds later than usual that is (lich-boss.js, end)
  function homeward(e, z) {
    const S = z._fall; if (!S || S.n < 0) { z._fall = null; return 0; } const from = levelOf(S.n), at = 4.7, p = z.player; S.boughs = S.books = null; S.phase = 'done';
    L.after(z, 3.7, () => { if (z.dying) return; z.ambient = z.def.ambient; fx.add(z, { life: at - 3.7 + T.RIDE, layer: 'air', draw(pen) { FX.flameAt(pen, CX, CY, z.t, 2, { gold: true }); } }); if (!onWheel(p.x, p.y)) RL.carry(z, { path: [[p.x, p.y], [CX, CY + 5]], secs: 0.85, height: 5 }); });
    L.after(z, at, () => { if (z.dying) return; for (const q of z.entities.slice()) if (q.kind === 'lichbed') z.remove(q); S.wheel = S.wheel || z.cells; S.phase = 'home'; z._scorch.length = 0; S.shape = onWheel; S.cam = S.cam || { k: 0 }; aloft(z); if (!onWheel(p.x, p.y)) W.teleport(CX, CY + 5); fx.shake(z, 3, 0.3); W.log('The wheel goes back up the tower with you on it.', 'c-good'); say('up again');
      const ease = (u) => u * u * (3 - 2 * u); fx.add(z, { life: T.RIDE, layer: 'air', anywhere: true, draw(pen, t, k) { shaft(pen, z, from * (1 - ease(k)), 0.4, { gold: true }); L.candles(R0).forEach((c) => FX.candle(pen, c.x, c.y, z.t, 1)); } }); });
    L.after(z, at + T.RIDE, () => { if (z.dying) return; const home = S.home, card = z.find('lich_card'); if (card && S.card != null) card.y = S.card; z._fall = null; setCells(z, (i) => home[i]); for (const q of z.entities) if (q.kind === 'twbeetleout' && !whole(q.x, q.y)) { q.x = CX + 4; q.y = CY + 12; } fx.shake(z, 3, 0.2); say('home'); });
    return at + T.RIDE + 0.1 - 4;
  }

  // ================================================================ the view and the save
  // While you fall the view stays on the wheel: the walls go by, and nothing else moves
  const def = G.data.zones.tw_lich5, cam = def.camera; def.camera = (z, x, y) => { const c = cam(z, x, y), S = z._fall, k = S && S.cam ? S.cam.k : 0; if (!k) return c; const u = k * k * (3 - 2 * k); return [c[0] + (CX - x - c[0]) * u, c[1] + (CY - 2 - y - c[1]) * u]; };
  const DOES = L.ROOM_DOES.tw_lich5, frame = DOES.frame; DOES.frame = (z, dt) => {
    frame(z, dt); const S = z._fall; if (!S) return; S.clk += dt; const e = z.entities.find((q) => q.enemy === 'lich' && !q.dead);   // S.clk: what times everything here. The hourglass slows it, as it does him; z.t it doesn't
    if (e && (S.phase === 'haul' || S.phase === 'drop')) e.stun = 0;   // a flash in his face doesn't hold the wheel up
    if (e && (S.phase === 'on' || S.phase === 'race') && S.n >= 0 && ACTS[S.n].tick && !z.dying) ACTS[S.n].tick(e, z, S);   // here and not in floor(): a bed goes on rolling while he's stunned or on his knees
    if (!S.cam) return; const to = ['haul', 'drop', 'home'].includes(S.phase) ? 1 : 0; S.cam.k = Math.max(0, Math.min(1, S.cam.k + (to ? 1 : -1) * dt * 1.6)); };
  // a save made on another floor is a save on the wheel in his room: that's where you are when you come back, and the fight starts again
  G.on('saving', () => { const z = W.zone; if (z && z.id === 'tw_lich5' && z._fall && z._fall.n >= 0 && G.state.zone === z.id) G.state.pos = { x: CX, y: CY + 6, out: false }; });
  Object.assign(L.FALL, { FLOORS, LEVELS, onWheel, takeHold, tilesOf });
})();
