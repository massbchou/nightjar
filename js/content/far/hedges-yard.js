// THE WEIGHING YARD (tw_gap), where every trip starts (docs/wiki/74-far-ground.md, "The way in"). Owner, 2026-12-28: "Map click could bring you to an area
// where you can expedition ... (plus someone obvious to allow you to reach it intentionally). Everything being menuing is lame, should toss the stuff in a
// interactiable that's cool ... tuning by 5% on difficulty", and "we could make this a second hub". The gaps you stumble on are gaps.js.
//   The map, a cart track from the back garden and the maze's hollows lead here. Each theme that is open has a way out (doors.js) with its job on a board
//   and somebody by it. Mrs Stott minds one pair of scales for all of them: what you tip into the left pan is let loose wherever you go in, 5% a time.
//   The one you last stood at is the one meant (`chosen`): the side panel, the pay in the right pan and the beetles are about it, and it grows as you pour.
//   You go by walking through. No dialog is needed for any of it. The yard is made of the hedges' tiles, as it stands in them.
(function () {
  const FAR = G.farground, W = G.world, fx = W.fx, TWL = G.twilight, T = FAR.themes.hedges, KEY = 'hedges', AS = W.CELL_ASPECT, NB = '\u00a0';
  const ZW = 131, ZH = 46, CX = 60, HB = 9, TRACK = { x: 3, y: 32 }, HOME = FAR.SLOTS[0].stand, PAN = { l: 38, r: 82, y: 22 }, TICK = 0.28;
  FAR.toYard = (key, by) => { const y = FAR.themes[key].yard, p = by === 'track' ? TRACK : y; W.goto(y.zone, p.x, p.y); };
  let at = KEY; const chosen = () => at;   // the theme whose way out you last stood at

  T.gap = { name: 'a gap in a hedge', desc: 'A piece of the far hedges, with a way through it. You can hear things moving on the other side.', seen: 'There\'s a gap into the far hedges in this clearing.', look: 'This gap goes into the far hedges.', through: 'You go through, and when you look back, the gap leads to the weighing yard.', light: '#a8f070',
    sprite: ['   .♣♣%♣♣.   ', ' .♣♣♣%♣♣♣♣%. ', '♣♣%♣¬¬¬¬¬♣♣♣♣', '♣♣♣¬¬¬¬¬¬¬%♣♣', '♣%♣¬¬¬¬¬¬¬♣♣♣'], color: (c) => (c === '%' ? '#8cc468' : '#4a9a58'), bg: '#16301f' };   // one you come across in the wood (gaps.js)

  // ---------------------------------------------------------------- the ground
  const names = [], letter = {}, legend = {}, chr = (n) => { if (!letter[n]) { letter[n] = String.fromCharCode(0x100 + names.length); names.push(n); legend[letter[n]] = T.tiles[n]; } return letter[n]; };
  const edge = (x) => HB + (Math.abs(x - CX) > 34 ? 1 : 0) + (Math.sin(x * 0.7) + Math.sin(x * 0.31) > 1.1 ? 1 : 0);
  const lay = (doors) => {
    const g = Array.from({ length: ZH }, () => Array(ZW).fill('floor')), put = (x0, y0, x1, y1, n) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y] && x >= 0 && x < ZW) g[y][x] = n; };
    put(31, 17, 89, 30, 'kerb'); put(33, 18, 87, 29, 'pave'); for (let y = 18; y <= 29; y++) for (let x = 33; x <= 87; x++) if (fx.hash(x >> 1, y, 5) < 0.16) g[y][x] = 'moss';
    put(0, 31, CX + 4, 33, 'path'); put(CX - 4, HB, CX + 4, 33, 'path'); for (const d of doors) if (d.at.dir > 0) put(d.at.x - 4, 31, d.at.x + 4, 37, 'path'); for (const x of [104]) for (const y of [18, 26]) put(x, y, x + 3, y + 2, 'box');
    for (let x = 0; x < ZW; x++) for (let y = 0; y < ZH; y++) { const side = x < 8 + (y % 3 === 0 ? 1 : 0) || x > ZW - 9 - (y % 4 === 0 ? 1 : 0), low = y > ZH - 10 + (Math.sin(x * 0.5) > 0.6 ? 1 : 0); if (y <= edge(x) || low || (side && !(x < 60 && y >= 30 && y <= 34))) g[y][x] = 'wall'; }
    for (const { at: q } of doors) { put(q.x - 5, q.y0, q.x + 5, q.y1, 'bare'); put(q.x - 3, q.y0, q.x + 3, q.y1, 'path'); if (q.dir < 0) put(q.x - 3, q.y1, q.x + 3, 16, 'path'); }
    const w = (x, y) => x < 0 || y < 0 || x >= ZW || y >= ZH || g[y][x] === 'wall', out = g.map((r) => r.slice());
    for (let y = 0; y < ZH; y++) for (let x = 0; x < ZW; x++) { if (g[y][x] === 'wall') out[y][x] = !w(x, y + 1) ? 'face2' : !w(x, y + 2) ? 'face' : !w(x, y - 1) ? 'top' : fx.hash(x >> 2, y >> 1, 3) > 0.62 ? 'wall2' : fx.hash(x >> 2, y >> 1, 3) > 0.35 ? 'wall1' : 'wall'; else if (g[y][x] === 'floor' && w(x, y - 1)) out[y][x] = 'shade'; }
    for (const { at: q } of doors) { const y0 = q.dir < 0 ? 4 : 38; for (let y = y0; y < y0 + 4; y++) for (let x = q.x - 10; x < q.x + 10; x++) out[y][x] = 'slate'; }   // behind the board, so that no leaves show between its words
    return out.map((r, y) => r.map((n, x) => (n === 'slate' ? '#' : (x === 0 && y >= 30 && y <= 34 ? '<' : mouthAt(doors, x, y) || chr(n)))).join(''));
  };
  const mouthAt = (doors, x, y) => { const d = doors.find(({ at: q }) => Math.abs(x - q.x) <= 5 && (q.dir < 0 ? y === q.y0 || y === q.y0 + 1 : y === q.y1 || y === q.y1 - 1)); return d ? String.fromCharCode(0x2f0 + d.slot) : null; };
  let made = null; const ground = () => { const doors = FAR.doorsOpen(), k = doors.map((d) => d.key).join(); if (!made || made.k !== k) { made = { k, map: lay(doors) }; for (const d of doors) legend[String.fromCharCode(0x2f0 + d.slot)] = Object.assign({ tile: '.', glyphs: '.,\u00a0' }, d.mouth, { onStep: () => FAR.start(d.key) }); } return made; };
  legend['#'] = { tile: '^', solid: true, glyph: NB, color: ['#c89a5e'], bg: ['#3a2c1c'], name: 'the sign' };
  legend['<'] = { tile: ':', glyph: '·', color: ['#8a7c62'], name: 'the cart track', desc: 'The cart track back to Oswin\'s garden.', onStep: () => W.goto('tw_back', 199, 47) };

  // ---------------------------------------------------------------- what the panel says: the job, and what it pays now
  const offer = () => Object.assign({}, FAR.offer(at), { put: FAR.put(at) });

  // ---------------------------------------------------------------- the scales
  const lvl = (n) => 1 - Math.exp(-n / 12);   // how far gone the hedge is, 0 to 1
  function pour(z, d) {
    const n = FAR.put(at), to = n + d; if (to < 0) return false;
    if (d > 0 && !FAR.canPut(to, at)) { W.logOnce('yard:poor', to * 5 + '% takes ' + FAR.putSaid(to, at) + ' in all, and you haven\'t got that much.', 'muted'); return false; }
    FAR.setPut(to); const p = z.player, S = z.scales, from = d > 0 ? [p.x, p.y - 1] : [PAN.l, PAN.y - 1], end = d > 0 ? [PAN.l, PAN.y - 1] : [p.x, p.y - 1];
    fx.add(z, { life: 0.5, layer: 'air', draw(pen, t, k) { for (let i = 0; i < 16; i++) { const u = k * 1.5 - (i % 8) * 0.06; if (u < 0 || u > 1) continue; const x = from[0] + (end[0] - from[0]) * u + (fx.hash(i, 1, to) - 0.5) * 5, y = from[1] + (end[1] - from[1]) * u - Math.sin(u * Math.PI) * (3 + i % 3); pen.put(x, y, i % 8 === 7 ? '•' : '*', W.rgb(i % 8 === 7 ? '#c8a0f0' : i % 2 ? '#fff0b0' : '#f4d35e')); pen.glow(x, y, [244, 211, 94], 0.25); } } });
    S.kick = z.t; z.float(CX, 14, (d > 0 ? '+' : '') + to * 5 + '%', d > 0 ? '#ffb050' : '#b8e0b0', 0.8); if (d > 0) { fx.shake(z, to > 9 ? 2 : 1, 0.18); if (to % 3 === 0) { const d = FAR.doors[at], q = d.at, x = q.x + (to % 2 ? -1 : 1) * (3 + to % 5), y = q.dir < 0 ? q.y1 : q.y0; fx.bits(z, x, y, { n: 14, glyphs: '·,\'*', colors: [].concat(d.mouth.color), speed: 16, life: 0.7, up: 5 }); z.float(x, y, d.noise[(to / 3) % d.noise.length], '#c88a9a', 1.1); } }
    console.log('[far] in the pan:', to * 5 + '%', JSON.stringify(FAR.putCost(to, at))); return true;
  }
  FAR.pour = pour;
  const mound = (n, rows) => { const o = []; for (let j = 0; j < rows && o.length < n; j++) { const w = 5 - j; for (let i = 0; i <= w * 2 && o.length < n; i++) o.push([(i % 2 ? -1 : 1) * Math.ceil(i / 2), -1 - j]); } return o; };
  // TAKING WHAT YOU EARNED (owner, 2026-12-28: "No idea if I got my stuff tbh. Also I think there should be a claiming rewards animation"). It is yours the moment you
  // reach in; the rest is a show: each thing flies out of the pan to you, and a board counts it on to what you had.
  const heapOf = (b) => { const pile = [], kinds = Object.entries(b).filter(([, q]) => q > 0); for (const [id, q] of kinds) if (id === 'ff') pile.push(['*', '#f4d35e'], ['*', '#f4d35e']); else for (let i = 0; i < q; i++) pile.push([id === 'gloambeetle' ? '•' : (T.heap || {})[id] || (FAR.themes[at].heap || {})[id] || '▪', G.item(id).color]); return pile; };
  function claim(z) {
    const due = FAR.due(); if (!due) return false; G.ui.holdFinds((4.2 + 1.4 * Object.keys(due).length) * 1000);   // a find card waits until the board has gone, or it covers the numbers
    const c = FAR.claim(), p = z.player, rows = Object.entries(c.got).filter(([, n]) => n > 0).sort((a, b) => (a[0] === 'ff') - (b[0] === 'ff')).map(([id, n]) => ({ id, n, had: c.had[id], g: heapOf({ [id]: 1 })[0][0], c: W.rgb(id === 'ff' ? '#f4d35e' : G.item(id).color), name: id === 'ff' ? 'fireflies' : (n === 1 ? G.item(id).name.replace(/^(an?|the) /, '') : G.item(id).plural || G.item(id).name).slice(0, 24) }));
    let t0 = 0.5; for (const r of rows) { r.k = Math.min(12, r.id === 'ff' ? 12 : r.n); r.gap = Math.min(0.16, 1.1 / r.k); r.at = t0; t0 += r.k * r.gap + 0.25; r.end = t0; } const FLY = 0.45, all = t0 + FLY, WIDE = 46, S = z.scales, done = new Set(); z.scales.kick = z.t; S.showing = z.t + all + 2.5;
    W.log('You take ' + FAR.said(c.got) + '.', 'c-good'); fx.wave(z, PAN.r, PAN.y - 1, { r: 14, t: 0.6, glyphs: '·\'*', color: '#ffe0a0', thick: 3 });
    fx.add(z, { life: all + 3.2, layer: 'air', still: true, draw(pen, t) {
      for (const r of rows) for (let i = 0; i < r.k; i++) { const u = (t - r.at - i * r.gap) / FLY; if (u < 0 || u > 1) continue; const x = PAN.r + (fx.hash(i, r.n, 4) - 0.5) * 8, X1 = x + (p.x - x) * u, Y1 = PAN.y - 1 + (p.y - PAN.y) * u - Math.sin(u * Math.PI) * (5 + i % 3); pen.put(X1, Y1, r.g, r.c); pen.glow(X1, Y1, r.c, 0.4); }
      if (t > all && !S.rang) { S.rang = true; fx.wave(z, p.x, p.y, { r: 26, t: 0.8, glyphs: '·*\'', color: '#ffe0a0', thick: 3 }); z.float(26, 25, FAR.state().early ? 'here you are' : 'well done!', '#ffd9a0', 1.8); }
      const h = rows.length + 4, x0 = CX - (WIDE >> 1), y0 = Math.max(18, 24 - (h >> 1)), line = (y, s, c, from = 0) => Array.from(s).forEach((ch, i) => pen.put(x0 + from + i, y, ch === ' ' ? NB : ch, c, [26, 20, 12]));
      line(y0, '╔' + '═'.repeat(WIDE - 2) + '╗', [216, 176, 96]); for (let y = y0 + 1; y < y0 + h - 1; y++) line(y, '║' + ' '.repeat(WIDE - 2) + '║', [216, 176, 96]); line(y0 + h - 1, '╚' + '═'.repeat(WIDE - 2) + '╝', [216, 176, 96]); line(y0 + 1, 'YOU TAKE', [255, 236, 190], (WIDE - 8) >> 1);
      rows.forEach((r, j) => { const u = Math.max(0, Math.min(1, (t - r.at - FLY) / Math.max(0.1, r.k * r.gap))), n = Math.round(r.n * u), hot = u > 0 && u < 1, y = y0 + 2 + j; if (t < r.at) return; line(y, r.g, r.c, 3); line(y, '+' + G.fmt(n), hot ? [255, 255, 255] : [255, 214, 130], 5); line(y, r.name, r.c, 14); const s = 'now ' + G.fmt(Math.round(r.had + n)); line(y, s, hot ? [255, 255, 255] : [190, 184, 170], WIDE - 3 - s.length); });
    } }); S.rang = false; return true;
  }
  function scales(z) {
    const S = z.scales = { tilt: 0, lvl: {}, kick: -9, turn: -9 }   // kick: when you last poured (the beam sways); turn: when another way out was last meant
   , IRON = W.rgb('#a8a4bc'), DARKI = W.rgb('#6e6a86'), BRASS = W.rgb('#d8b060'), OLD = W.rgb('#8a6c3a'), WOODC = W.rgb('#9a7a52');
    const busy = () => !!FAR.due() || z.t - Math.max(S.kick, S.turn) < 2.5;
    fx.add(z, { life: 1e9, layer: 'ground', still: () => !busy(), draw(pen, t) { for (const d of FAR.doorsOpen()) { if (d.look) d.look(pen, t, d.at, z); if (S.lvl[d.key] > 0.01) d.wild(pen, t, S.lvl[d.key], d.at, z); } } });
    // the frame you walk under, the beam, and the two pans with what's in them
    fx.add(z, { life: 1e9, layer: 'air', still: () => !busy(), draw(pen, t) {
      const n = FAR.put(at), age = z.t - S.kick, sway = age < 2.5 ? Math.sin(age * 9) * Math.exp(-age * 2.2) * 0.9 : 0, T0 = S.tilt + sway;
      for (const x of [CX - 8, CX + 7]) for (let y = 18; y <= 25; y++) { pen.put(x, y, '║', IRON, [30, 28, 42]); pen.put(x + 1, y, '║', DARKI, [24, 22, 34]); }
      for (let x = CX - 9; x <= CX + 9; x++) pen.put(x, 17, x === CX - 9 ? '╔' : x === CX + 9 ? '╗' : '═', IRON, [30, 28, 42]);
      const s = n ? '+' + n * 5 + '%' : 'level', w = Math.max(7, s.length + 4), x0 = CX - (w >> 1); for (let i = 0; i < w; i++) { const c = i === 0 ? '(' : i === w - 1 ? ')' : s[i - Math.floor((w - s.length) / 2)] || NB; pen.put(x0 + i, 16, c, i === 0 || i === w - 1 ? BRASS : n ? [255, 214, 130] : [190, 184, 210], [34, 28, 18]); }
      const beam = (x) => 19 + T0 * (CX - x) / 22; for (let x = PAN.l; x <= PAN.r; x++) { const y = beam(x); pen.put(x, y, x === CX ? '◊' : '=', x === CX ? [255, 236, 190] : BRASS, [44, 34, 16]); }
      for (const side of ['l', 'r']) { const x = PAN[side], y = Math.round(beam(x)) + 4; for (let j = 1; j < 4; j++) { pen.put(x - j * 1.6, y - 4 + j, '/', OLD); pen.put(x + j * 1.6, y - 4 + j, '\\', OLD); }
        const row = '\\_________/'; for (let i = 0; i < 11; i++) pen.put(x - 5 + i, y, row[i], BRASS, [44, 34, 16]);
        if (side === 'l') { mound(Math.min(30, n * 3), 4).forEach(([a, b], i) => { const bug = i % 7 === 3, c = bug ? [200, 160, 240] : fx.hash(i, Math.floor(t * 3), 2) > 0.5 ? [255, 244, 190] : [244, 211, 94]; pen.put(x + a, y + b, bug ? '•' : '*', c); pen.glow(x + a, y + b, c, 0.22); }); }
        else { const due = FAR.due(), pile = heapOf(due || FAR.pay(offer())); if (due) { const up = Math.floor(t * 2.5) % 2; pen.put(x, y - 7 - up, '▼', [255, 236, 190]); for (const d of [-1, 0, 1]) pen.glow(x + d, y - 7 - up, [255, 176, 80], 0.6); for (let i = -5; i <= 5; i++) pen.glow(x + i, y - 1, [255, 224, 160], 0.3); Array.from('YOURS').forEach((c, i) => pen.put(x - 2 + i, y - 8 - up, c, [255, 236, 190], [58, 36, 18])); } mound(Math.min(30, pile.length), 4).forEach(([a, b], i) => pen.put(x + a, y + b, pile[i][0], W.rgb(pile[i][1]), [20, 22, 24])); } }
    } });
    // beetles, going one after another to the way out you mean
    fx.add(z, { life: 1e9, layer: 'ground', still: true, draw(pen, t) { for (let i = 0; i < 4; i++) { const u = ((t * 0.045 + i / 4) % 1), q = FAR.doors[at].at, e = q.dir < 0 ? q.y0 + 1 : q.y1 - 1, x = CX + (q.x - CX) * Math.min(1, u * 1.5) + Math.sin(t + i) * 0.8, y = 28 + (e - 28) * u, c = W.rgb(['#c8a0f0', '#e0a0c8', '#a0b8f0'][i % 3]); pen.put(x, y, '•', c); pen.glow(x, y, c, 0.25); } } });
  }
  function frame(z, dt) {
    const S = z.scales, n = FAR.put(at), L = lvl(n); if (!S) return; const k = Math.min(1, dt * 5); S.tilt += (Math.min(2.4, 3 * lvl(n)) - S.tilt) * k; const y = z.player.y, near = (y < 17 || y > 30) && FAR.doorsOpen().find((d) => Math.hypot(d.at.stand.x - z.player.x, (d.at.stand.y - y) * AS) < 11);   // on the paving round the scales nothing changes which is meant
    if (near) { FAR.stood(near.key); if (near.key !== at) { at = near.key; S.turn = z.t; } }
    for (const d of FAR.doorsOpen()) { const e = z.find('gap_board_' + d.key), job = FAR.offer(d.key).job; if (e && e.says !== job) { e.says = job; e.sprite = board(d); } }   // a trip that has just failed gives a new job after you are already here
    for (const d of FAR.doorsOpen()) S.lvl[d.key] = (S.lvl[d.key] || 0) + ((d.key === at ? L : 0) - (S.lvl[d.key] || 0)) * Math.min(1, dt * 2.5);
    // held down, it goes on pouring: one press is one step, then about four a second
    const b = W._lastBump, p = z.player; if (!b || !b.ent.pours || W._press == null || b.press !== W._press || !W.held.size || G.ui.dialogOpen() || Math.hypot(p.x - b.ent.x, (p.y - b.ent.y) * AS) > 14) { S.hold = 0; return; }
    S.hold = (S.hold || 0) + dt; while (S.hold > 0.55 + TICK) { S.hold -= TICK; if (!pour(z, b.ent.pours)) { S.hold = -1e9; break; } }
  }
  const LODGE = FAR.LODGE = { door: [17, 19], y: 26, in: null }, atDoor = (z) => z.player.y >= LODGE.y && z.player.x >= LODGE.door[0] && z.player.x <= LODGE.door[1], goIn = (e, z) => { if (atDoor(z)) W.goto('tw_lodge', LODGE.in.x, LODGE.in.y); };   // the house's door, the row in front of it, and where you stand inside (hedges-lodge.js)
  const solid = { solid: true, remember: true, footprint: true, footprintBox: true };
  const thing = (id, x, y, sprite, colors, o) => Object.assign({ kind: 'thing', id: 'gap_' + id, x, y, glyph: sprite[0].trim()[0], color: colors[''] || '#a8a4bc', sprite: sprite.map((r) => r.replace(/¬/g, NB)), spriteAnchor: { x: sprite[0].length >> 1, y: sprite.length - 1 }, spriteColor: (c) => colors[c] || null }, solid, o);

  // ---------------------------------------------------------------- Mrs Stott
  G.registerCast({ id: 'stott', name: 'Mrs Stott', role: 'runs the weighing yard', line: 'Hands out the jobs and pays for them, and weighs things for fun.' });
  const m = (text) => ({ who: 'Mrs Stott', text });
  const ABOUT = {
    how: () => [m('There\'s a job on the sign over every way out of the yard. Walk through, do the job and walk back out again, and your pay will be in the right-hand pan of the scales.'), m('If you have to come out early, you can keep what you\'ve found, but I won\'t pay you and I won\'t double it. If you die in there, or leave by the map, you lose all of it.')],
    scales: () => [m('If the job looks too easy, you can make it harder and I\'ll pay you more for it. Tip some fireflies and beetles into the left pan. Each time you do, the creatures get 5% stronger and you bring back 7% more of everything.'), m('If you change your mind, the scoop gets your fireflies and beetles out again. I can\'t give them back once you\'ve gone in, I\'m afraid.')],
  };
  // the gaps in the wood (gaps.js): she comes over and tells you, once, after your first finished job (owner, 2026-12-29: "There's nothing that indicates that you can waddle thru the forest for this")
  const GAPS = (first, last) => [m(first + 'Bits of ' + FAR.doorsOpen().map((d) => FAR.themes[d.key].name).join(' and ') + ' come up in the wood behind Oswin\'s garden, and about one clearing in ten has a gap that you can go straight in through.'), m('Those jobs are harder than mine, and I pay more for them. But if you die or come out before you\'ve finished, you lose some of your fireflies. The gap tells you how many before you go in.' + last)];
  let walk = null;
  function comesOver(z, dt) {
    const s = FAR.state(), e = z.find('gap_stott'), p = z.player; if (s.toldGaps || !s.n || !e || FAR.due() || z.scales.showing > z.t) { walk = null; return; } if (G.ui.dialogOpen() || W.frozen || G.state.tab !== 'outside' || z.dying) return;
    if (!walk || walk.z !== z) walk = { z, t: -1.2, mv: 0, look: 0 }; if ((walk.t += dt) < 0) return; const near = Math.hypot(e.x - p.x, (e.y - p.y) * AS) < 9;
    if (!near && walk.t < 7) { e.solid = false; if ((walk.look -= dt) <= 0) { walk.look = 0.3; walk.d = FAR.flow(z, [{ x: p.x, y: p.y }]); z.float(e.x, e.y - 4, '!', '#ffe08a', 0.4); } for (walk.mv += dt * 34; walk.mv >= 1;) { const at = (x, y) => walk.d[y * z.w + x], here = at(e.x, e.y), n = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => { const v = at(e.x + a, e.y + b); return v >= 0 && (here < 0 || v < here); }); if (!n) { walk.t = 99; break; } e.x += n[0]; e.y += n[1]; walk.mv -= n[1] ? AS : 1; } return; }
    e.solid = true; walk = null; s.toldGaps = true; const d = G.zoneData('tw_gap'), found = s.gapped, hello = d.met ? (found ? 'Oh, you\'ve found one of the gaps in the wood! I meant to tell you about those. ' : 'Oh, before you go! I forgot to tell you about the wood. ') : 'Hello! I\'m Mrs Stott, and I run this yard. Thank you for getting rid of the naga! ';
    if (!d.met) { d.met = true; G.meet('stott'); } G.ui.dialog(GAPS(hello, ' I\'ve put the wood on your map.'), [{ label: 'thanks', esc: true, fn: () => {} }]); G.save();
  }
  function talk(first) {
    const d = G.zoneData('tw_gap'), say = (k) => () => G.ui.dialog(ABOUT[k](), opts());
    const opts = () => [{ label: 'how it works', fn: say('how') }, { label: 'how do I get paid more?', fn: say('scales') }, ...FAR.doorsOpen().filter((d) => d.stott).map((d) => ({ label: d.stott.ask, fn: () => G.ui.dialog(d.stott.says().map(m), opts()) })), ...(FAR.state().toldGaps ? [{ label: 'the gaps in the wood', fn: () => G.ui.dialog(GAPS('', ''), opts()) }] : []), { label: 'goodbye', esc: true, fn: () => {} }];
    if (!d.met) { d.met = true; G.meet('stott'); return G.ui.dialog([m('Hello! You must be the one who killed the naga! Thank you! I haven\'t been able to open the yard for years, and I got so bored that I weighed all my own furniture.'), m('I\'m Mrs Stott. The sign says what the job is, and I\'ll have your pay ready on the scales when you get back. Do finish it before you come out, because then I\'ll double whatever you found on the way.')], opts()); }
    const n = FAR.state().n; G.ui.dialog([m(n ? G.pick(['That\'s ' + n + (n === 1 ? ' job' : ' jobs') + ' you\'ve finished for me now, and it\'s lovely to be busy again.', 'Welcome back! The kettle\'s on, so go in and have a cup of tea if you like.', 'I\'ve put a new job up for you, and I\'ve given the scales a polish.']) : 'Hello again! Is there anything you\'d like me to explain before you go in?')], opts());
  }
  const board = (d) => { const c = (t) => { const n = 18 - t.length; return '|' + '█'.repeat(n >> 1) + t.replace(/ /g, '█') + '█'.repeat(n - (n >> 1)) + '|'; };   // █: wood; a blank goes black where the sign is half out of sight
    return ['.------------------.', c(FAR.themes[d.key].name), c(d.board[FAR.offer(d.key).job]), '\'------------------\'']; };

  const def = Object.assign({}, TWL.LIGHT, {
    id: 'tw_gap', name: 'the weighing yard', scale: 3, thick: [7, 4], legend, spawn: HOME, entries: { map: HOME, track: TRACK, lodge: { x: LODGE.door[0] + 1, y: LODGE.y } }, respawn: { zone: 'tw_gap', x: HOME.x, y: HOME.y },
    job: () => FAR.yardJob(chosen()),
    entities: [
      thing('lodge', 18, 25, ['        ____            ', '       |____|           ', '    ____|__|_________   ', '   /▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒\\  ', '  /▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒\\ ', ' /▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒\\', '  |█.--.██.---.██.--.█| ', '  |█|++|██|###|██|++|█| ', '  |█\'--\'██|##o|██\'--\'█| ', '  |███████|###|███████| '], { '': '#c8b49a', '+': '#fff0c0', '▒': '#a86a5a', '#': '#b07c48', '█': '#4a3c32', o: '#ffd24a', _: '#a89480' }, { name: 'Mrs Stott\'s house', desc: 'Mrs Stott\'s house, with the front door open.', verb: () => null, onBump: goIn, spriteBg: (c) => ({ '+': '#6a5020', '▒': '#3c201c', '#': '#3a2412', o: '#3a2412', '█': '#4a3c32', '.': '#4a3c32', '-': '#4a3c32', "'": '#4a3c32' }[c] || null), light: { radius: 8, color: '#ffc880', intensity: 1, flicker: 0.05 } }),
      thing('housedoor', 18, 25, ['###', '##o', '###'], { '': '#b07c48', o: '#ffd24a' }, { name: 'Mrs Stott\'s door', verb: (e, z) => (atDoor(z) ? 'go in' : null), desc: 'The front door of Mrs Stott\'s house is open.', spriteBg: '#3a2412', onBump: goIn }),
      thing('left', PAN.l, 27, ['[___________]', '[___________]'], { '': '#8a86a0' }, { name: 'the left pan', pours: 1, verb: () => 'tip in 5% more', desc: 'Put fireflies and beetles in this pan to make the job harder and the pay better.', onBump: (e, z) => pour(z, 1), spriteBg: '#262433' }),
      thing('right', PAN.r, 27, ['[___________]', '[___________]'], { '': '#8a86a0' }, { name: 'the right pan', verb: () => (FAR.due() ? 'take your things' : 'see what the job pays'), desc: 'This pan shows what the job pays, and your things will be in it when you come back.', onBump: (e, z) => claim(z) || W.log('The job pays ' + FAR.said(FAR.pay(offer())) + '.', 'c-acc'), spriteBg: '#262433' }),
      thing('scoop', 47, 28, [' _', '(_)--', ' |'], { '': '#d8b060', '|': '#9a7a52' }, { name: 'the scoop', pours: -1, verb: () => (FAR.put(at) ? 'take 5% out' : null), desc: 'Use this to take things back out of the left pan.', onBump: (e, z) => { if (!pour(z, -1)) W.logOnce('yard:empty', 'There\'s nothing in the pan.', 'muted'); } }),
      ...[CX - 8, CX + 7].map((x, i) => ({ kind: 'thing', id: 'gap_post' + i, x, y: 25, glyph: '║', color: '#a8a4bc', sprite: ['║║'], spriteAnchor: { x: 0, y: 0 }, ...solid, name: 'the frame of the scales', desc: 'The iron frame that holds up the scales.' })),
      { kind: 'lamp', id: 'gap_lamp', x: 97, y: 23, lit: true, radius: 7, lightColor: '#ffc880', name: 'a lamp', litText: 'A lit yard lamp on an iron hook.' },
      thing('barrow', 96, 20, ['    .♣♣%♣.   ', '___♣♣%♣♣♣♣___', ' \\_________/=', '  (_)   /_/  '], { '♣': '#5aa866', '%': '#7ab868', '': '#9a7a52' }, { name: 'a barrow of clippings', desc: 'A barrow of hedge clippings that have been there so long that they\'ve started to grow.' }),
    ],
    onEnter(z) {
      const s = FAR.state(); s.been = s.been || {}; for (const d of FAR.doorsOpen()) if (Math.hypot(d.at.stand.x - z.player.x, d.at.stand.y - z.player.y) < 3) at = d.key; if (!FAR.doorsOpen().some((d) => d.key === at)) at = KEY; FAR.stood(at); if (z.player.x !== LODGE.door[0] + 1 || z.player.y !== LODGE.y) FAR.setPut(0);   /* out of the house again: the pan is as you left it */ G.discover('n_farhedges');
      z.spawn({ kind: 'npc', id: 'gap_stott', x: 26, y: 29, name: 'Mrs Stott', glyph: '☻', color: '#e8e4f0', sprite: [' .^-^. ', '(\\o|o/)', ' /=T=\\ ', '/_|_|_\\'], spriteAnchor: { x: 3, y: 3 }, spriteColor: (c) => (c === 'o' ? '#ffe8b0' : c === 'T' || c === '=' ? '#a87a50' : c === '_' || c === '/' || c === '\\' ? '#7a6a8a' : null), ...solid, light: { radius: 3, color: '#ffd9a0', intensity: 0.5 }, desc: 'A badger in a brown shop coat, with a pencil behind each ear.', talk: () => talk() });
      for (const d of FAR.doorsOpen()) { const P = d.person, low = P && P.sprite[P.sprite.length - 1], foot = low && low[low.length >> 1];   // foot: what is drawn where it stands; a gap there would show the glyph
        z.spawn(thing('board_' + d.key, d.at.x, d.at.dir < 0 ? 7 : 41, board(d), { '': '#c89a5e' }, { name: 'the sign', spriteWhole: true, verb: () => null, desc: 'A sign with the name of the place and the job that needs doing there.', light: { radius: 5, color: '#ffc880', intensity: 0.8 }, spriteColor: (c, x, y) => (c === '█' ? '#3a2c1c' : /[-|.']/.test(c) && (y === 0 || y === 3 || c === '|') ? '#c89a5e' : y === 1 ? '#ffd24a' : '#f8f0d8'), spriteBg: () => '#3a2c1c' }));
        if (P) z.spawn({ kind: 'npc', id: 'gap_' + P.id, x: d.at.person.x, y: d.at.person.y, name: P.name, glyph: foot === ' ' ? NB : foot, color: P.colors[''], sprite: P.sprite, spriteAnchor: { x: P.sprite[0].length >> 1, y: P.sprite.length - 1 }, spriteColor: (c) => P.colors[c] || null, ...solid, light: { radius: 3, color: '#ffd9a0', intensity: 0.5 }, desc: P.desc, talk: () => P.talk() }); }
      if (FAR.due()) W.log('Your things are in the right-hand pan of the scales, ready for you to take.', 'c-good');
      scales(z); if (!G.zoneData('tw_gap').met) W.log('There\'s a huge pair of scales in the middle of this yard, and a badger in a brown coat is waving at you.', 'c-ff');
    },
    onFrame: (z, dt) => { frame(z, dt); comesOver(z, dt); },
  });
  Object.defineProperty(def, 'map', { get: () => ground().map, enumerable: true }); G.registerZone(def);   // asked for each time you come in: Object.assign would copy what it is now

  // the hurdle across the cart track, until the naga's dead; then a signpost
  const back = G.data.zones.tw_back, enter = back.onEnter; back.entries.track = { x: 199, y: 47 };
  back.onEnter = (z) => { enter(z); if (!G.flag(T.after)) { z.spawn({ kind: 'thing', id: 'tw_hurdle', x: 200, y: 47, glyph: '#', color: '#9a7a52', sprite: ['╫', '╫', '╫'], spriteAnchor: { x: 0, y: 1 }, ...solid, name: 'a hurdle', desc: 'A wooden hurdle, tied across the track with string. The card on it says THE YARD IS CLOSED BECAUSE OF THE SNAKE.' }); return; }
    z.spawn({ kind: 'thing', id: 'tw_yardsign', x: 182, y: 44, glyph: 'Y', color: '#c8b088', sprite: ['[WEIGHING YARD >', '      ||'], spriteAnchor: { x: 6, y: 1 }, spriteColor: (c) => (/[A-Z>]/.test(c) ? '#f0e4c0' : null), spriteBg: (c) => (c === '|' ? null : '#3a2c1c'), ...solid, light: { radius: 4, color: '#ffc880', intensity: 0.7 }, name: 'a signpost', desc: 'A signpost. The arrow for the WEIGHING YARD points along the cart track.' });
    if (!(FAR.state().been || {})[KEY]) W.logOnce('yard:sign', 'There\'s a lamp lit over on the far side of the garden, by the cart track.', 'c-ff'); };

  G.registerNote({ id: 'n_farhedges', cat: 'places', title: 'the far hedges', text: 'The hedges past the maze. They rearrange themselves whenever I\'m not looking.\n\n**To get paid:** do the job on the sign and walk back out. My pay will be in the right-hand pan of the scales, with double what I found. The special things from the strange places aren\'t doubled.\n\n**To leave early:** walk out without doing the job. I keep what I found, but it isn\'t doubled, and there\'s no pay.\n\n**To lose the lot:** die in there, or leave by the map.\n\n**To make it harder:** put fireflies and beetles in the left-hand pan. I don\'t get them back once I\'ve gone in. Each step makes everything in there 5% stronger, and I bring back 7% more of everything.\n\n**To get there:** use the map, or the cart track across Oswin\'s back garden. \n\n**Gaps in the wood:** about one clearing in ten has a gap that goes straight in. Those jobs are harder and pay more, and I lose fireflies if I die or come out before I\'ve finished.' });
})();
