// THE SERVANTS COME HOME (docs/wiki/78-lich-extension.md sections 4 and 4a). After the lich died nine of his household went down to the far cellars to look for him and never came back up (L.LOST,
// js/content/realm/lich-life.js, which also empties their beds). Here is how you find them, where each stands in the tower once home, what they ask for, and what each one then does. Loads last.
//   Two ways home: the rescue job is about one of them (FAR.home.next(trip)), and in any other cellars trip there may be one sitting in a room who comes along if you talk to them.
//   FAR.home for others to hook: next(trip) -> { who, name } or null · missing() -> [who] · left() · said() (a sentence: who is still down there) · works(who) · dress(entity, who, pose) draws one of them,
//   pose 'stand' (default), 'sit' or 'walk' (both with a candle; no violet flame, which is what everything that fights you down there has).
// Saved: G.state.far.home { in: [who], works: [who], asked: [who], beetles }. A save without it has nobody home. On the trip: homeSits (who is in there, '' for nobody), homeWith (who is with you), sent (trip.js), used['home:...'].
(function () {
  const FAR = G.farground, W = G.world, L = G.lich, RL = G.realm, fx = W.fx, T = FAR.themes.cellars, AS = W.CELL_ASPECT, KEY = 'cellars', LINEN = 'lichlinen', WAX = 'lichwax', BUG = 'gloambeetle', GLASS = L.flame.S.GLASS;
  // ---------------------------------------------------------------- the numbers, all of them. What the servants say is read from here
  const N = {
    sits: 0.5,        // of trips with another job, how many have one of them sitting in there
    often: 6,         // the three cheap ones (often: true) are this many times as likely to be the next you meet
    dinner: 0.2,      // cook: more health for the rest of the trip
    up: 0.4,          // nurse: the health you get up with
    safe: 2,          // and the seconds nothing hurts you after that, as with the lucky knot and the coffins (G.market.safe)
    linen: 1,         // laundress: more from every job
    dance: 2.5,       // piper: seconds
    beetles: 3,       // gardener: for each finished trip
    pan: 0.2,         // clerk: off the fireflies in the pan. (Even with this no step earns back its fireflies in the cellars: tools/lib/cellars-home.js holds that)
    glass: 2,         // seamstress: times as long as a flame stays in your lantern
  };
  const cost = (ff, wax, linen) => ({ fireflies: ff * 1e6, items: Object.assign({}, wax && { [WAX]: wax }, linen && { [LINEN]: linen }) });
  // zone and at: where they stand. roam: how far they potter about when they work. bits: what flies up while they do. All nine: 60M, 20 wax, 20 linen
  const FOLK = {
    cook: { cost: cost(1, 1, 0), often: true, zone: 'tw_lich3', at: [122, 32], bits: ['~°', '#f0d8b0'] },
    gardener: { cost: cost(2, 2, 0), often: true, zone: 'tw_lich', at: [98, 70], roam: -5, bits: ['"\'', '#8cc468'] },
    laundress: { cost: cost(3, 0, 2), often: true, zone: 'tw_lich3', at: [101, 58], roam: 4, bits: ['°o', '#d8e8f8'] },
    clerk: { cost: cost(5, 3, 0), zone: 'tw_lich2', at: [123, 34], bits: ['▱,', '#f0e8d0'] },
    piper: { cost: cost(6, 4, 0), zone: 'tw_lich3', at: [110, 25], roam: 6, bits: ['♪♫', '#d8b8ff'] },
    seamstress: { cost: cost(7, 0, 8), zone: 'tw_lich3', at: [30, 27], bits: ['\'·', '#f4f0ff'] },
    footman: { cost: cost(8, 0, 4), zone: 'tw_lich1', at: [30, 33], roam: 4, bits: ['▭', '#c8a070'] },
    sweep: { cost: cost(12, 10, 0), zone: 'tw_lich3', at: [134, 35], bits: ['▒░.', '#5a5660'] },
    nurse: { cost: cost(16, 0, 6), zone: 'tw_lich3', at: [46, 27], roam: 4, bits: ['+♥', '#ff9ab0'] },
  };
  const NINE = Object.keys(FOLK), WHERE = { tw_lich: 'in the graveyard', tw_lich1: 'in the hall', tw_lich2: 'in the library', tw_lich3: 'in the household' };
  const pc = (v) => Math.round(v * 100) + '%', num = (v) => +v.toFixed(1), linen = (n) => n + ' more ' + (n === 1 ? 'piece' : 'pieces') + ' of household linen', deep = () => T.floors[T.floors.length - 1].name, list = (l) => (l.length < 2 ? l[0] || '' : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]);

  // ---------------------------------------------------------------- the words
  const SAY = {
    cook: {
      found: 'Oh, thank goodness, it\'s a person! I came down to call the lich in for his dinner, and by the third lot of stairs I\'d forgotten which way I came.',
      ask: 'Hello! The pot was still going when I got back, so nobody\'s starved. I\'d like to send a hot dinner down to the cellars for you, if you\'d help me pay for the food.',
      does: () => 'A hot dinner will be waiting where you come into the cellars, once a trip. It gives you back all your health, and ' + pc(N.dinner) + ' more health until the end of that trip.', brief: () => 'a dinner a trip, +' + pc(N.dinner) + ' health',
      work: 'Your dinner\'s at the bottom of the cellar steps. It\'s barley soup with a dumpling in it, and I\'ve put a lid on to keep the moths out.' },
    gardener: {
      found: 'Mind the mushrooms, please. I was looking for the lich, to ask him what he\'d like planted on the graves, but I\'ve been down here so long that I\'ve started a garden.',
      ask: 'I\'ve dug a flower bed by the path. It\'s empty so far, but if I could put some marigolds in it, the gloaming beetles would come.',
      does: () => 'You get ' + N.beetles + ' gloaming beetles for every cellars job you finish. They wait for you in the flower bed. The sleepers in the graveyard also stop getting up when you walk past.', brief: () => N.beetles + ' beetles for each finished job',
      work: () => (state().beetles ? 'There are ' + state().beetles + ' beetles in the bed for you, in among the marigolds.' : 'There aren\'t any beetles in the bed today. Finish a job in the cellars and there\'ll be ' + N.beetles + ' more.') },
    laundress: {
      found: 'Have you seen the lich? He hasn\'t changed his sheets since the tower was built, and I\'ve brought him a clean pair.',
      ask: 'I found a heap of good linen while I was down in those cellars, and there\'s more on every floor. It only needs a wash, but I\'ve run out of soap.',
      does: () => 'Every job you finish in the cellars pays ' + linen(N.linen) + '.', brief: () => linen(N.linen).replace('household ', '') + ' a job',
      work: 'It\'s mostly candle grease that\'s the trouble. I iron it out through brown paper, and then it comes up lovely.' },
    clerk: {
      found: 'Would you mind not standing on that? It\'s my list of everybody who\'s down here. I\'ve counted twice, and I keep getting one too few, because I forget to count myself.',
      ask: 'I\'ve been going through the weighing yard\'s prices for the cellars. They charge for the stairs twice, once for going down and once for coming up. I\'d like to write to them, but I\'m out of ink and candles.',
      does: () => 'The fireflies you put in the pan to make the cellars harder cost ' + pc(N.pan) + ' less. If you go in by a cellar door in the wood and come out before the job\'s done, that costs you ' + pc(N.pan) + ' less too.', brief: () => 'the pan costs ' + pc(N.pan) + ' less',
      work: 'Mrs Stott has written back. She says I\'m right about the stairs, and she\'s sent me four more pages of sums to check.' },
    piper: {
      found: 'I\'ve been playing so that the others would hear me and come and find me. A few servants whose flames had gone out came instead. They dance very nicely, but none of them knew the way out.',
      ask: 'You know the servants who fight you? They\'d all rather be dancing, and it\'s only their flames that keep them at work. If you buy me a new reed, I can play loud enough for the whole cellar to hear.',
      does: () => 'When you knock the flame out of a servant, in the cellars or the tower, the servant dances for ' + num(N.dance) + ' seconds before going to fetch it.', brief: () => 'servants dance for ' + num(N.dance) + ' seconds',
      work: 'Have you seen them dance yet? I\'m playing as loudly as I can.' },
    seamstress: {
      found: 'Let me finish this row and I\'ll come with you. I only had one sock with me, so I\'ve darned it eleven times.',
      ask: 'I\'ve been looking at that lantern of yours. The wick\'s too short, and that\'s why flames don\'t stay in it. I could sew you a longer one out of good linen.',
      does: () => 'A flame you catch stays in your lantern for ' + num(GLASS * N.glass) + ' seconds instead of ' + num(GLASS) + '. It doesn\'t work in the lich\'s own room.', brief: () => 'flames last ' + num(GLASS * N.glass) + ' seconds, not ' + num(GLASS),
      work: 'How\'s the wick? If it smells of burnt sock, that\'s because I ran out of linen just before the end.' },
    footman: {
      found: 'Good evening. I\'m afraid the lich isn\'t at home. I\'ve looked in every room on this floor, and I announced myself at each one.',
      ask: 'I hear that you carry your own luggage down there, and I can\'t have that. If you\'d pay for a hamper and some rope, I could have your things sent up while you\'re busy.',
      does: () => 'Once a trip, a hamper waits by the hoist in ' + deep() + '. What you put in it is safe, even if you die. If you finish the job, it still counts for as much as if you\'d carried it.', brief: () => 'a hamper that keeps your things safe',
      work: () => 'The hamper is by the hoist in ' + deep() + '. Please don\'t get in it yourself. The coachman did, and we had to saw him out.' },
    sweep: {
      found: 'The lich wasn\'t up the chimney, so I tried the flue, and it goes right down into the cellars! It was really quick, but now I can\'t find the hole to get back up.',
      ask: () => 'There\'s a flue by the cellar steps, and it goes straight down to ' + T.floors[1].name + '! It\'s got a hundred years of soot in it, though. I\'d need new brushes, and a lot of wax for the rope.',
      does: () => 'There\'ll be a flue beside where you come into the cellars. It takes you straight down to ' + T.floors[1].name + ', but you can\'t climb back up it.', brief: () => 'a flue down to ' + T.floors[1].name,
      work: 'The flue\'s clear now, and I\'ve been down it six times! Keep your elbows in. I left some soot at the bottom for you to land on.' },
    nurse: {
      found: 'You\'re not hurt, are you? Oh, good. I came down with my bag in case the lich had fallen over, but then I fell over myself, and I\'ve used up all the bandages.',
      ask: 'You look dreadful, but I can do something about that. I\'ll need a proper stock of bandages first, and some smelling salts for you to take with you.',
      does: () => 'You can come here to get all your health back whenever you like. Once a trip, if something would have killed you in any of the areas past the weighing yard, you get up again with ' + pc(N.up) + ' of your health.', brief: () => 'gets you up once a trip, ' + pc(N.up) + ' health',
      work: 'Hold still, please. There, you\'re as good as new. Have you still got your smelling salts?', well: 'There\'s nothing wrong with you at all. You could try tiring yourself out on the stairs, and then come back.' },
  };
  const txt = (v) => (typeof v === 'function' ? v() : v), the = (who) => 'the ' + who, The = (who) => 'The ' + who;

  // ---------------------------------------------------------------- who is where
  const state = () => { const s = FAR.state(); return s.home || (s.home = { in: [], works: [], asked: [], beetles: 0 }); }, isIn = (w) => state().in.includes(w), works = (w) => state().works.includes(w), missing = () => (RL.dead('lich') ? NINE.filter((w) => !isIn(w)) : []), all = () => NINE.every(works);
  const draw = (r) => { const m = missing(), of = (w) => (FOLK[w].often ? N.often : 1); let k = r() * m.reduce((a, w) => a + of(w), 0); return m.find((w) => (k -= of(w)) < 0) || m[m.length - 1] || null; }, rng = (t, salt) => { const r = G.mapkit.rng(((t.seed * 31) ^ salt) >>> 0); r(); r(); return r; };
  const next = (t) => { const who = missing().length ? draw(rng(t, 0x2f6e2b1)) : null; return who ? { who, name: the(who) } : null; };
  const said = () => { const m = missing(); return !m.length ? 'All nine of the servants who went down to the cellars are home again.' : m.length === NINE.length ? 'Nine of the lich\'s servants went down to the cellars to look for him, and none of them have come back up.' : The(list(m).replace(/, /g, ', the ').replace(/ and /, ' and the ')) + (m.length > 1 ? ' are' : ' is') + ' still down in the cellars.'; };
  function comes(who) { const s = state(); if (!who || isIn(who)) return; s.in.push(who); const n = missing().length; W.log(The(who) + ' has gone home to the tower, and wants to see you ' + WHERE[FOLK[who].zone] + '. ' + (n ? (n === 1 ? 'There\'s one more servant' : 'There are ' + n + ' more servants') + ' still down in the cellars.' : 'That was the last of the nine.'), 'c-good'); console.log('[home]', who, 'is home,', n, 'to go'); }

  // ---------------------------------------------------------------- drawing one of them
  const SIT = (who) => [L.keptRows[who][0] + '   ', L.keptRows[who][1] + '   ', L.keptRows[who][2] + ' i ', ' J_L ▐█▌'], WALK = (who) => { const r = L.keptRows[who].slice(); return r.map((l, j) => l + (j === r.length - 3 ? 'i' : j === r.length - 2 ? '╿' : ' ')); }, CANDLE = '#ffd890';
  const dress = (e, who, pose = 'stand') => { const look = L.keptLook(who), rows = pose === 'sit' ? SIT(who) : pose === 'walk' ? WALK(who) : L.keptRows[who], n = 5, cloth = W.rgb(look.cloth), hex = (k) => W.hex(...cloth.map((v) => Math.min(255, Math.round(v * k))));
    e.sprite = rows.map((r) => r.replace(/#/g, '█')); e.spriteAnchor = { x: 2, y: rows.length - 1 }; e.color = look.cloth; e.spriteColor = (c, i, j) => (i >= n ? (c === 'i' ? '#fff4c0' : '#d8b878') : c === '█' && j ? hex(1.25 - j * 0.12) : look.own[c] || '#e8e0f0'); e.spriteBg = (c, i, j) => (i >= n || !j || c === ' ' ? null : c === '█' ? hex(1.25 - j * 0.12) : '#241c2e'); if (pose !== 'stand') e.light = W.prepLight({ radius: 7, color: CANDLE, intensity: 1, flicker: 0.2 }); return e; };   // prepared here: the rescue's lost one is dressed after it is spawned

  // ================================================================ DOWN THERE
  const sd = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS), usedUp = (t, k) => !!t.used['home:' + k], use = (t, k) => { t.used['home:' + k] = true; G.save(); };
  // how many steps to everywhere near c, on foot and no stairs: a spot just through the wall can be a long way round
  function steps(z, c, most = 170) { const ok = (x, y) => z.inside(x, y) && z.far.reach[y * z.w + x] && !z.blocked(x, y), s = FAR.ground(z, c, 6) || c, m = new Map([[s.y * z.w + s.x, 0]]), Q = [[s.x, s.y]]; for (const [x, y] of Q) { const k = m.get(y * z.w + x); if (k >= most) break; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j, q = Y * z.w + X; if (!m.has(q) && ok(X, Y)) { m.set(q, k + 1); Q.push([X, Y]); } } } return (x, y) => m.get(y * z.w + x); }
  // would a box there leave less than a comfortable way past it in a passage: open on two opposite sides, and hardly any floor beside it
  const pinch = (ok, x, y, w, h) => { const run = (X, Y, i, j, most) => { let n = 0; while (n < most && ok(X + i * n, Y + j * n)) n++; return n; }, mx = x + (w >> 1), my = y + (h >> 1); return (ok(mx, y - 1) && ok(mx, y + h) && run(x - 1, my, -1, 0, 9) + run(x + w, my, 1, 0, 9) < 9) || (ok(x - 1, my) && ok(x + w, my) && run(mx, y - 1, 0, -1, 5) + run(mx, y + h, 0, 1, 5) < 4); };
  // a box w by h on free floor near c that shuts nothing off: the ground round it still hangs together. Against a wall for choice. -> its top left corner, or null
  function room(z, c, w, h, near = 26) {
    const A = z.far, ok = (x, y) => z.inside(x, y) && A.reach[y * z.w + x] && !z.blocked(x, y), p = z.player, keep = (A.land || []).map((q) => ({ x: Math.round(q.cx), y: Math.round(q.cy) })).concat(A.targets || [], A.out || [], (A.stairs || []).map((q) => q.at)), tall = Math.max(9, Math.round(near / 3)), way = steps(z, c); let best = null;   // keep: where you arrive, what you came for and the stairs
    const busy = z.entities.filter((e) => !e.hidden && Math.abs(e.x - c.x) < near + 14), hits = (x, y) => busy.some((e) => { const sw = e.sprite ? e.sprite[0].length : 1, sh = e.sprite ? e.sprite.length : 1, a = e.spriteAnchor || { x: 0, y: 0 }, X = e.x - a.x, Y = e.y - a.y; return x < X + sw + 1 && x + w + 1 > X && y < Y + sh + 1 && y + h + 1 > Y; });
    for (let y = c.y - tall; y <= c.y + tall; y++) for (let x = c.x - near; x <= c.x + near; x++) {
      let good = Math.abs(x + w / 2 - p.x) > w / 2 + 1 || y > p.y + 1 || y + h < p.y; for (let j = 0; j < h && good; j++) for (let i = 0; i < w && good; i++) if (!ok(x + i, y + j)) good = false; if (!good || hits(x, y) || keep.some((o) => o.x > x - 3 && o.x < x + w + 2 && o.y > y - 2 && o.y < y + h + 1)) continue;
      const ring = []; for (let i = -1; i <= w; i++) for (const j of [-1, h]) if (ok(x + i, y + j)) ring.push([x + i, y + j]); for (let j = 0; j < h; j++) for (const i of [-1, w]) if (ok(x + i, y + j)) ring.push([x + i, y + j]);
      if (![0, 1, 2].some((i) => ok(x + Math.min(w - 1, i), y + h))) continue;   // you get at it from below
      const back = !Array.from({ length: w }, (_, i) => ok(x + i, y - 1)).some(Boolean), mouth = !Array.from({ length: w }, (_, i) => ok(x + i, y + h)).every(Boolean), go = way(x + (w >> 1), y + h) || way(x, y + h) || way(x + w - 1, y + h); if (go == null) continue; const d = go + (back ? 0 : 14) + (mouth ? 18 : 0) + (pinch(ok, x, y, w, h) ? 40 : 0) + (sd({ x: x + w / 2, y: y + h / 2 }, c) < 6 ? 8 : 0); if (best && d >= best.d) continue;
      const inBox = (a, b) => a >= x && a < x + w && b >= y && b < y + h, seen = new Set([ring[0].join()]), Q = [ring[0]]; for (const [a, b] of Q) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = a + i, Y = b + j, k = X + ',' + Y; if (!seen.has(k) && Math.abs(X - x) < w + 12 && Math.abs(Y - y) < h + 7 && !inBox(X, Y) && ok(X, Y)) { seen.add(k); Q.push([X, Y]); } }
      if (ring.every((o) => seen.has(o.join()))) best = { x, y, d };
    }
    return best;
  }
  // the same, set into the solid wall above the ground at c, where it's in nobody's way
  function wall(z, c, w, h, near = 40) { const A = z.far, way = steps(z, c), tall = Math.max(14, Math.round(near / 3)); let best = null; for (let y = c.y - tall; y <= c.y + tall; y++) for (let x = c.x - near; x <= c.x + near; x++) { const d = way(x + (w >> 1), y + h); if (d == null || (best && d >= best.d)) continue; let ok = true; for (let j = -1; j < h && ok; j++) for (let i = -1; i <= w && ok; i++) { const k = (y + j) * z.w + x + i; if (!z.inside(x + i, y + j) || A.reach[k] || A.own[k] >= 0) ok = false; } for (let i = 1; i < w - 1 && ok; i++) if (!z.inside(x + i, y + h) || !A.reach[(y + h) * z.w + x + i]) ok = false; if (ok && !z.entities.some((e) => !e.hidden && e.sprite && e.solid && Math.abs(e.x - (x + w / 2)) < w / 2 + 8 && Math.abs(e.y - (y + h / 2)) < h / 2 + 4)) best = { x, y, d }; } return best; }
  G.registerEntityKind('homething', { layer: 2, remember: true, verb: (e) => (typeof e.does === 'function' ? e.does(e) : e.does) || null, defaults: { solid: true, footprint: true, footprintBox: true, glyph: '\u00a0', color: '#c8b890', name: 'something' } });
  const thing = (z, id, c, rows, colors, back, o) => z.spawn(Object.assign({ kind: 'homething', id, x: c.x, y: c.y, sprite: rows, spriteAnchor: { x: 0, y: 0 }, spriteColor: (ch) => colors[ch] || colors[''], spriteBg: (ch) => (ch === ' ' ? null : back) }, o));

  // somebody sitting with a candle, who comes along once you've talked to them. Nothing down there hurts them, and they're wherever you are: down the stairs, up the hoist, after a reload
  G.registerEntityKind('homelost', { layer: 2, verb: (e) => (e.with ? null : 'talk'), defaults: { solid: true, footprint: true, glyph: '\u00a0', color: CANDLE, name: 'a servant' },
    init(e) { dress(e, e.who, e.with ? 'walk' : 'sit'); e.name = the(e.who); e.desc = e.with ? The(e.who) + ' is coming home with you.' : The(e.who) + ', sitting on the floor beside a candle.'; if (e.with) e.solid = false; },
    onBump(e, z) { const t = FAR.trip(); if (!t || e.with) return; G.ui.dialog([{ who: the(e.who), text: SAY[e.who].found }], [{ label: 'come home with me', fn: () => { const q = FAR.trip(); if (q !== t || e.with) return; t.homeWith = e.who; t.company = The(e.who); join(z, e.who, e); W.log(The(e.who) + ' picks up the candle and comes with you. Walk out of the cellars alive and ' + the(e.who) + ' goes home, even if you haven\'t done the job.', 'c-good'); G.save(); console.log('[home]', e.who, 'comes along'); } }, { label: 'wait here', esc: true, fn: () => {} }]); },
    onTick(e, dt, z) { if (!e.with) { if (!e.told && z.los[e.y * z.w + e.x] === 1 && Math.abs(e.x - z.player.x) < 40 && Math.abs(e.y - z.player.y) < 14) { e.told = true; const t = FAR.trip(); if (t && !usedUp(t, 'seen')) { t.used['home:seen'] = true; W.log(The(e.who) + ' is sitting over there with a candle.', 'c-acc'); } } return; } if (sd(e, z.player) > 8) FAR.follow(e, dt, z); } });
  const join = (z, who, was) => { if (was) z.remove(was); z.spawn({ kind: 'homelost', id: 'home_lost', who, with: true, x: was ? was.x : z.player.x, y: was ? was.y : z.player.y }); };
  function sit(z, A, t) {
    if (t.homeSits == null) { const r = rng(t, 0x51ed27); t.homeSits = t.job !== 'rescue' && r() < N.sits && draw(r) || ''; }
    if (t.homeWith) return join(z, t.homeWith); if (!t.homeSits || isIn(t.homeSits)) return;
    const r = rng(t, 0x77aa31), F = A.floors || 1, f0 = Math.floor(r() * F), plain = A.places.filter((q) => q.kind === 'room').map((q) => [r(), q]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), taken = A.foes.concat(A.targets, A.chests), on = (q) => FAR.floorAt(z, { x: q.cx, y: q.cy });
    for (let k = 0; k < F; k++) for (const q of plain) { if (on(q) !== (f0 + k) % F || sd({ x: q.cx, y: q.cy }, A.land && A.land[on(q)] ? { x: A.land[on(q)].cx, y: A.land[on(q)].cy } : A.spawn) < 40) continue;
      for (let n = 0; n < 40; n++) { const x = q.x + 4 + Math.floor(r() * Math.max(1, q.w - 11)), y = q.y + 4 + Math.floor(r() * Math.max(1, q.h - 5)); let ok = !taken.some((c) => sd(c, { x, y }) < 15); for (let j = -4; j <= 1 && ok; j++) for (let i = -3; i <= 6 && ok; i++) if (!z.inside(x + i, y + j) || !A.reach[(y + j) * z.w + x + i] || z.blocked(x + i, y + j)) ok = false; if (ok) { z.spawn({ kind: 'homelost', id: 'home_lost', who: t.homeSits, x, y }); return; } } }
    console.warn('[home] nowhere to sit in area', t.seed);
  }

  // what those who work for you have left ready for you: a dinner and a flue by the way in, a hamper at the last landing
  const DISH = [' _o_ ', '/~~~\\', '▔▔▔▔▔'], FLUE = ['▄▄▄▄▄▄▄▄▄', '█¬¬¬¬¬¬¬█', '█¬¬¬v¬¬¬█', '█¬¬vvv¬¬█'], HAMPER = ['┌─┬┬┬─┐', '├┼┼o┼┼┤', '└┴┴┴┴┴┘'];
  function slide(zz) { const q = zz.far.land[1]; FAR.through(zz, { x: Math.round(q.cx), y: Math.round(q.cy) }, 'You slide down the flue and land in a heap of soot.'); fx.bits(zz, zz.player.x, zz.player.y, { n: 34, glyphs: '▒░.,', colors: ['#5a5660', '#2a2830'], speed: 22, life: 1.3, up: 6 }); FAR.onFloor(zz); G.save(); console.log('[home] down the flue'); }
  function ready(z, A, t) {
    const s = A.spawn, last = A.land && A.land.length > 1 && A.land[A.land.length - 1];
    if (works('cook') && !usedUp(t, 'dinner')) { const c = room(z, s, 5, 3); if (c) thing(z, 'home_dish', c, DISH, { '~': '#d8dce8', '': '#b8bccc', o: '#f0d890' }, '#3a3c48', { does: 'eat your dinner', name: 'your dinner', light: { radius: 4, color: '#ffd8a0', intensity: 0.6, flicker: 0.1 }, desc: () => 'A hot dinner from the cook, under a lid. It gives you back all your health, and ' + pc(N.dinner) + ' more health until the end of this trip.',
      onBump: (e, zz) => { const q = FAR.trip(); if (!q || usedUp(q, 'dinner')) return; zz.remove(e); q.eff = q.eff || {}; q.eff.hp = (q.eff.hp || 0) + N.dinner; G.state.hp = G.stats().maxHp; fx.bits(zz, zz.player.x, zz.player.y, { n: 16, glyphs: '~°*', colors: ['#f0d8b0', '#ffe8c0'], speed: 12, life: 1, up: 8 }); W.log('You eat the barley soup and the dumpling. You\'re back to full health, and you have ' + pc(N.dinner) + ' more of it until you\'re out of here.', 'c-good'); console.log('[home] dinner'); use(q, 'dinner'); } }); }
    if (works('sweep') && A.land && A.land[1]) { const c = [wall(z, s, 9, 4), room(z, s, 9, 4, 40)].filter(Boolean).sort((a, b) => a.d - b.d)[0] || wall(z, s, 9, 4, 110) || room(z, s, 9, 4, 110); if (c) thing(z, 'home_flue', c, FLUE, { '▄': '#a07a68', '█': '#7e5a4e', '¬': '#0a080c', v: '#8a8494' }, '#0a080c', { does: 'slide down', name: 'the flue', desc: 'A flue that the sweep has cleaned out. It goes straight down to ' + T.floors[1].name + ', and you can\'t climb back up it.',
      onBump: (e, zz) => { const t = FAR.trip(); if (!t) return; if (zz.find('home_dish')) return G.ui.dialog([{ who: '', text: 'You haven\'t eaten your dinner yet, and you can\'t climb back up.' }], [{ label: 'slide down anyway', fn: () => { if (FAR.trip() === t) slide(zz); } }, { label: 'stay here', esc: true, fn: () => {} }]); slide(zz); } }); else console.warn('[home] no room for the flue in area', t.seed); }
    if (works('footman') && last && !usedUp(t, 'hamper')) { const l = { x: Math.round(last.cx), y: Math.round(last.cy) }, wide = room(z, l, 13, 3, 40), c = wide ? Object.assign({}, wide, { x: wide.x + 3 }) : room(z, l, 7, 3) || room(z, l, 7, 3, 80); if (c) thing(z, 'home_hamper', c, HAMPER, { '': '#c89858', o: '#f0d890' }, '#4a3218', { does: 'send your things up', name: 'the footman\'s hamper', light: { radius: 4, color: '#ffd8a0', intensity: 0.6, flicker: 0.1 }, desc: 'A hamper on a rope, from the footman. What you put in it is safe in the weighing yard, even if you die down here. You can send it up once.', onBump: (e, zz) => send(e, zz) }); }
  }
  function send(e, z) { const t = FAR.trip(); if (!t || usedUp(t, 'hamper')) return; const got = Object.assign({}, t.got), w = FAR.worth(Object.assign({}, t, { got }), false); if (!Object.keys(w).length) return W.log('You haven\'t found anything to put in the hamper yet.', 'muted');
    G.ui.dialog([{ who: '', text: 'You can only send the hamper up once this trip. What goes in it is yours even if you die: ' + FAR.said(w) + '.\n\nIf you finish the job, it still counts for as much as if you\'d carried it.' }], [{ label: 'send it up', fn: () => { if (FAR.trip() !== t || usedUp(t, 'hamper')) return; t.sent = got; z.remove(e); fx.bits(z, e.x + 3, e.y, { n: 18, glyphs: '|\'·', colors: ['#c8b088', '#f0d890'], speed: 26, life: 0.8, up: 16 }); W.log('The rope goes tight, and the hamper is pulled up into the dark.', 'c-good'); console.log('[home] sent up', JSON.stringify(got)); use(t, 'hamper'); } }, { label: 'keep it for later', esc: true, fn: () => {} }]); }
  { const enter = T.life.enter; T.life.enter = (z, A, t, r) => { if (enter) enter(z, A, t, r); ready(z, A, t); sit(z, A, t); }; }
  { const frame = T.life.frame; T.life.frame = (z, dt) => { if (frame) frame(z, dt); dances(z); }; }
  { const more = T.payMore; T.payMore = () => { const o = Object.assign({}, more && more()); if (works('laundress')) o[LINEN] = (o[LINEN] || 0) + N.linen; return o; }; }
  { const put = FAR.putCost; FAR.putCost = (n, key) => { const c = put(n, key); if (key === KEY && works('clerk')) c.fireflies = Math.round(c.fireflies * (1 - N.pan)); return c; }; }
  { const box = FAR.jobBox; FAR.jobBox = () => { const b = box(), t = FAR.trip(); if (!b || !t || t.key !== KEY) return b; const l = []; if (t.homeWith) l.push({ t: The(t.homeWith) + ' is with you.', c: CANDLE }); if (works('cook') && !usedUp(t, 'dinner')) l.push({ t: 'Your dinner is where you came in.' }); if (works('nurse')) l.push(usedUp(t, 'nurse') ? { t: 'You\'ve used your salts.', c: '#a89a80' } : { t: 'You\'ve got your smelling salts.' }); if (t.sent) l.push({ t: 'The hamper has gone up.', c: '#8ce08c' }); if (l.length) b.more = (b.more || []).concat([['from the tower', l]]); return b; }; }
  G.on('farOver', (t) => { if (t.key !== KEY) return; const won = t.done && t.walked;
    if (won && t.job === 'rescue') comes((next(t) || {}).who); if (t.homeWith) { if (t.walked) comes(t.homeWith); else W.log('You\'ve lost ' + the(t.homeWith) + ', who is still somewhere down in the cellars.', 'c-bad'); }
    if (won && works('gardener')) { state().beetles += N.beetles; W.log('The gardener has ' + state().beetles + ' gloaming beetles waiting for you in the graveyard.', 'c-ff'); } G.save(); });
  G.registerFlow({ id: 'the gardener\'s beetles', from: 'far', in: [], out: [BUG] });
  // the nurse's salts, in any random area. They go before a coffin (cellars-uses.js) or the lucky knot, which are asked only once your health has gone (G.market.saved), so a death uses one of them and the rest are still there.
  // At boot, after what stops a blow of its own accord, and before the form (realm-brews.js), which costs you something to replace
  G.on('boot', () => G.on('playerHurt', (i) => { const z = W.zone, t = FAR.trip(); if (!z || !t || !(z.far || z.id === t.side) || !(i.amount >= G.state.hp) || !works('nurse') || usedUp(t, 'nurse') || G.market.safe(z)) return; i.amount = 0; z._knotT = z.t + N.safe; const p = z.player; G.state.hp = Math.max(1, Math.round(G.stats().maxHp * N.up)); fx.wave(z, p.x, p.y, { r: 20, t: 0.7, glyphs: '+·', color: '#ffb0c0', thick: 3 }); z.float(p.x, p.y - 2, 'SNIFF', '#ffc0d0', 1.6); W.log('That would have killed you, but the nurse\'s smelling salts get you up again with ' + pc(N.up) + ' of your health.', 'c-good'); console.log('[home] the salts, in', z.id); use(t, 'nurse'); }));

  // ---------------------------------------------------------------- the piper: whoever has just lost a flame dances. Not the ones the lich raises (niche), nor one you've lent a flame to (work)
  function dances(z) { if (!works('piper')) return; for (const e of z.entities) { if (e.enemy !== 'lichkept' || e.niche || e.dead) continue; const has = L.has(e);
    if (e.homeLit && !has && !e.work) { e.busy = N.dance; e.homeDance = z.t + N.dance; e.homeNote = 0; W.logOnce('home:dance', e.name[0].toUpperCase() + e.name.slice(1) + ' hears the piper, and starts to dance.', 'c-acc'); } e.homeLit = has;
    if (!e.homeDance) continue; if (has || z.t >= e.homeDance) { e.homeDance = 0; if (has) e.busy = 0; e.spriteAnchor = { x: 2, y: e.spriteAnchor.y }; continue; } const n = Math.floor(z.t * 5); e.spriteAnchor = { x: 2 + [0, 1, 0, -1][n % 4], y: e.spriteAnchor.y }; if (n !== e.homeNote) { e.homeNote = n; if (n % 2) z.float(e.x + (n % 4 ? 2 : -2), e.y - 5, '♪', '#d8b8ff', 0.8); } } }
  { const frame = L.frame; L.frame = (z, dt) => { frame(z, dt); if (/^tw_lich[1-4]$/.test(z.id)) { dances(z); supper(z, dt); } }; }
  // the seamstress's wick: everywhere but the lich's own room and the roof
  const wick = (id) => { L.flame.S.GLASS = GLASS * (works('seamstress') && (/^tw_lich([0-4]|crypt)?$/.test(id) || id === 'tw_far_' + KEY) ? N.glass : 1); };
  G.on('zone', (id) => wick(id)); { const enter = T.life.enter; T.life.enter = (...a) => { wick('tw_far_' + KEY); return enter(...a); }; }

  // ================================================================ AT HOME
  G.registerEntityKind('homefolk', { layer: 3, verb: (e) => (e.guest ? null : 'talk'), defaults: { solid: true, footprint: true, glyph: '\u00a0', color: '#d8c8f0', name: 'one of the household' },
    init(e) { dress(e, e.who); e.name = the(e.who); e.desc = () => { const q = FOLK[e.who]; return !q ? The(e.who) + ', up for supper.' : works(e.who) ? The(e.who) + ', back at work.' : The(e.who) + ', home from the cellars.'; }; },
    onBump: (e, z) => talk(e, z),
    onTick(e, dt, z) { const q = FOLK[e.who], busy = q && works(e.who);
      if (e.to) { if (sd(e, { x: e.to[0], y: e.to[1] }) > 1.2 && (e.toT = (e.toT || 0) + dt) < 9) { L.walk(e, z, e.to[0], e.to[1], dt, 17); return; } e.x = e.to[0]; e.y = e.to[1]; e.to = null; e.toT = 0; if (e.leaving) z.remove(e); return; }
      if (e.seat) return; if (!e.solid && !e.guest && !W.occupies(e, z.player.x, z.player.y)) e.solid = true;   /* after supper: not while you're standing in them */ if (!busy) return; e.w = (e.w || 0) + dt; e.did = (e.did || 0) + dt; if (e.did > 0.7) { e.did = 0; fx.bits(z, e.x + (e.who === 'cook' ? 4 : 0), e.y - 4, { n: 2, glyphs: q.bits[0], colors: [q.bits[1]], speed: 6, life: 1.2, up: e.who === 'sweep' ? 2 : 7 }); }
      if (q.roam && sd(e, z.player) > 11 && e.w > 5) { const x = q.at[0] + (e.far1 ? 0 : q.roam); if (Math.abs(e.x - x) < 1 || e.w > 9) { e.w = 0; e.far1 = !e.far1; } else L.walk(e, z, x, q.at[1], dt, 6); } } });
  function talk(e, z) { const w = e.who, q = FOLK[w], S = SAY[w], s = state(); if (!q || e.guest || e.seat) return;
    if (works(w)) { let t = txt(S.work); if (w === 'nurse') { const hurt = G.state.hp < G.stats().maxHp - 0.5; if (hurt) { G.state.hp = G.stats().maxHp; fx.bits(z, z.player.x, z.player.y, { n: 14, glyphs: '+♥', colors: ['#ff9ab0', '#ffffff'], speed: 10, life: 1, up: 8 }); } else t = S.well; } if (w === 'gardener' && s.beetles) return take(z, t); return G.ui.say(the(w), t); }
    const first = !s.asked.includes(w), l = [{ who: the(w), text: txt(S.does) }]; if (first) { s.asked.push(w); l.unshift({ who: the(w), text: txt(S.ask) }); } l[l.length - 1].who = '';
    G.ui.dialog(l, [{ label: 'pay for it (' + G.costText(q.cost) + ')', cls: G.canPay(q.cost) ? 'ffbtn' : 'cant', fn: () => { if (works(w)) return; if (!G.pay(q.cost)) return W.log(G.missingText(G.missingFor(q.cost)), 'c-bad'); s.works.push(w); console.log('[home]', w, 'is at work'); refresh(); fx.wave(z, e.x, e.y - 2, { r: 18, t: 0.7, glyphs: '·*\'', color: '#ffe0a0', thick: 3 }); W.log(The(w) + ' goes back to work.', 'c-good'); if (all()) W.log('All nine are home and back at work. They\'re laying the long table in the household, and there\'s a place for you.', 'c-magic'); G.save(); } }, { label: 'not now', esc: true, fn: () => {} }]); }
  function take(z, line) { const s = state(), n = s.beetles; if (!n) return W.log('There\'s nothing in the flower bed but flowers.', 'muted'); s.beetles = 0; G.give(BUG, n); fx.bits(z, BED.x + 5, BED.y, { n: 8 + n * 2, glyphs: '*·°', colors: ['#8ab0ff', '#e890c8', '#c8d8ff'], speed: 16, life: 1.3, up: 9 }); if (line) G.ui.say('the gardener', line); W.log(n + ' gloaming beetles fly up out of the flower bed and settle on you.', 'c-good'); console.log('[home] beetles', n); G.save(); }

  // the things they work with, there once they're at work
  const BED = { x: 82, y: 69 }, PROP = {
    nurse: { x: 53, y: 25, rows: ['+ u i', '╤═══╤'], c: { '+': '#e85a5a', u: '#a8d8e8', i: '#f0e8a0', '': '#a07a50' }, name: 'the nurse\'s table', desc: 'Bandages, a basin and a jar of smelling salts.' },
    seamstress: { x: 36, y: 25, rows: ['≈≈≈ ✂', '╤═══╤'], c: { '≈': '#f0ecff', '✂': '#c8c8d8', '': '#a07a50' }, name: 'the sewing table', desc: 'A pile of cut linen, and a pincushion shaped like a tomato.' },
    laundress: { x: 86, y: 55, rows: ['┬──────────┬', '│▒▒ ▓▓▓ ░░ │', '│▒▒ ▓▓▓ ░░ │', '┴          ┴'], c: { '▒': '#e8e4f8', '▓': '#c8d8f0', '░': '#f4f0ff', '': '#8a7258' }, name: 'the washing line', desc: 'Two sheets and one of the porter\'s handkerchiefs, which is the biggest of the three.' },
    footman: { x: 38, y: 31, rows: ['┌┬┬┬┐', '├┼┼┼┤', '└┴┴┴┘'], c: { '': '#c89858' }, back: '#4a3218', name: 'a hamper', desc: 'A wicker hamper with a label on it that says THIS WAY UP on every side.' },
    clerk: { x: 127, y: 32, rows: ['▱▱ ✎ i', '╤════╤'], c: { '▱': '#f0e8d0', '✎': '#e8c860', i: '#fff0b0', '': '#a07a50' }, name: 'the clerk\'s desk', desc: 'Four pages of Mrs Stott\'s sums, with the mistakes marked in red.' } };
  // a bed with nobody in it: made, the face and the shoes gone. {} puts a cell back as it was drawn
  const bedCells = (b) => { const h = b.small ? 4 : 6, y0 = b.up ? 14 : 67 - h + 1, hy = b.up ? y0 + 1 : y0 + h - 2, sy = b.up ? y0 + h : y0 - 1; return { face: [-2, -1, 0, 1, 2].map((i) => [b.x + i, hy]), shoes: [-1, 0, 1].map((i) => [b.x + i, sy]) }; };
  const empty = (z, b, yes) => { const q = bedCells(b), P = L.household; for (const [x, y] of q.face) if (!b.small || Math.abs(x - b.x) < 2) L.lay(z, P, x, y, yes ? { g: ' ' } : {}); for (const [x, y] of q.shoes) L.lay(z, P, x, y, yes ? { g: ' ', b: '#4a3c34' } : {}); };
  const OUT = { lamplighter: 'The lamplighter\'s bed. The lamplighter has moved to the weighing yard, to look after the way into the cellars.' };
  function beds(z) { for (const b of L.BEDS) { if (!L.away(b.who)) continue; const w = b.small ? 5 : 9, h = b.small ? 4 : 6; empty(z, b, true); const desc = () => OUT[b.who] || (isIn(b.who) ? The(b.who) + '\'s bed. ' + The(b.who) + ' is up, and ' + WHERE[FOLK[b.who].zone] + '.' : The(b.who) + '\'s bed. It\'s made, and ' + the(b.who) + ' is still down in the far cellars.'); L.bit(z, 'home_bed_' + b.who, b.x - (w >> 1), b.up ? 14 : 67 - h, w, h + 1, { does: 'look', name: the(b.who) + '\'s bed', desc, onBump: () => W.log(desc(), 'muted') }); } z.invalidate(); }
  // the long table: the butler's list of who has gone, and once all nine are back at work, supper
  const TABLE = { x: 116, y: 34, w: 15, h: 9 };
  function table(z) { L.lay(z, L.household, 128, 41, { g: '▤', c: '#4a4040', b: '#f0e8d0' }); L.lay(z, L.household, 129, 41, { g: '▤', c: '#4a4040', b: '#f0e8d0' }); z.invalidate(); L.bit(z, 'home_list', TABLE.x, TABLE.y, TABLE.w, TABLE.h, { does: () => (z.supper ? null : all() ? 'sit down' : 'read the list'), name: 'the long table', desc: () => (all() ? 'The long table, laid for fifteen, with a place for you at the end.' : 'The long table is laid for fifteen, and the butler has left a list on it.'), onBump: () => reads(z) }); }
  const reads = (z) => { if (z.supper) return; const s = state(); G.ui.sheet('the butler\'s list', missing().length ? missing().length + ' to come home' : 'everybody\'s home', [[missing().length ? 'gone down to the far cellars to look for the lich:' : 'back from the far cellars:', '', 'dim']].concat(NINE.map((w) => [the(w), works(w) ? txt(SAY[w].brief) : isIn(w) ? 'home, and wants to see you ' + WHERE[FOLK[w].zone] : 'not back yet', works(w) ? 'good' : isIn(w) ? '' : 'dim'])), all() ? [{ label: 'sit down to supper', fn: () => sitDown(z) }, { label: 'leave it', esc: true, fn: () => {} }] : [{ label: 'put it back', esc: true, fn: () => {} }]); };
  function homes(z) { const s = state();   // everybody who lives in this room, and what they work with
    if (z.id === 'tw_lich' && works('gardener')) { z._next = 1e9; if (!z.find('home_bed')) thing(z, 'home_bed', BED, ['\'*,"\'*,"*\',', '~~~~~~~~~~~'], { '*': '#e8a040', '\'': '#e890c8', '"': '#8cc468', ',': '#a8d878', '~': '#7a5c44' }, '#2a1e14', { does: () => (s.beetles ? 'take the beetles' : null), name: 'the flower bed', desc: () => (s.beetles ? 'The gardener\'s flower bed, with ' + s.beetles + ' gloaming beetles in it for you.' : 'The gardener\'s flower bed, full of marigolds.'), onBump: () => take(z) }); }
    for (const w of NINE) { const q = FOLK[w], p = PROP[w]; if (q.zone !== z.id || !isIn(w)) continue; if (!z.find('home_' + w)) z.spawn({ kind: 'homefolk', id: 'home_' + w, who: w, x: q.at[0], y: q.at[1] }); if (p && works(w) && !z.find('home_prop_' + w)) thing(z, 'home_prop_' + w, p, p.rows, p.c, p.back || '#2a2024', { name: p.name, desc: p.desc }); }
    if (z._homeFx) return; z._homeFx = true;
    fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen) {
      for (const e of z.entities) if (e.kind === 'homefolk') { pen.put(e.x, e.y - 1, '♦', [255, 246, 255], [170, 104, 250]); for (const [i, j] of [[0, -2], [-1, -1], [1, -1], [0, 0]]) pen.glow(e.x + i, e.y + j, [160, 96, 255], 0.4 + 0.2 * fx.soft(z.t * 6, e.x + i)); }
      if (z.id === 'tw_lich' && s.beetles) for (let i = 0; i < Math.min(11, s.beetles); i++) { const x = BED.x + (i * 4) % 11, y = BED.y - (fx.soft(z.t * 1.3, i * 7) > 0.6 ? 1 : 0); pen.put(x, y, '*', i % 2 ? [138, 176, 255] : [232, 144, 200]); pen.glow(x, y, i % 2 ? [138, 176, 255] : [232, 144, 200], 0.5); }
      if (z.id === 'tw_lich3' && all()) laid(pen, z); } }); }
  const refresh = () => { const z = W.zone; if (!z) return; wick(z.id); if (!WHERE[z.id] || !RL.dead('lich')) return; for (const e of z.entities.slice()) if (/^home_(?!bed_|list)/.test(e.id || '') && ['homefolk', 'homething'].includes(e.kind)) z.remove(e); homes(z); };
  { const peace = L.peace; L.peace = (id) => peace(id) || RL.dead('lich') && NINE.some((w) => FOLK[w].zone === id && isIn(w)); }
  // the panel's word on where wax and linen come from: fewer and fewer of them fight you in the tower as they come home, so then it names the cellars
  { const r = RL.REMATCHES.lich, was = r.from; Object.defineProperty(r, 'from', { enumerable: true, get: () => (state().in.length ? 'Jobs in the far cellars pay' : was) }); }
  for (const id of Object.keys(WHERE)) { const r = L.ROOM_DOES[id] || (L.ROOM_DOES[id] = {}), enter = r.enter; r.enter = (z) => { if (enter) enter(z); if (!RL.dead('lich')) return; if (id === 'tw_lich3') { beds(z); table(z); } homes(z); }; }

  // ---------------------------------------------------------------- supper: with all nine at work, sit down at the long table and the whole house comes. It pays nothing
  const SEATS = [[118, 33], [123, 33], [128, 33], [113, 38], [113, 43], [133, 39], [133, 44], [115, 48], [120, 48], [126, 48], [131, 48]], AT = ['butler', 'cook', 'nurse', 'footman', 'clerk', 'sweep', 'gardener', 'laundress', 'seamstress', 'groom', 'lamplighter'], DANCE = { maid: [102, 48], coachman: [108, 48] }, PIPER = [107, 33], LONG = 26;
  const laid = (pen, z) => { const on = z.supper && z.supper.t > 3; for (const x of [119, 123, 127]) { pen.put(x, 38, 'i', [255, 240, 190]); for (let j = -5; j <= 5; j++) for (let i = -9; i <= 9; i++) { const d = Math.hypot(i / 9, j / 5); if (d < 1) pen.glow(x + i, 38 + j, [255, 200, 120], (on ? 0.32 : 0.16) * (1 - d)); } } if (on) for (let k = 0; k < 15; k++) { const top = k < 6, x = 117 + (top ? k : k - 6) * (top ? 2.4 : 1.6), y = top ? 35 : 41; pen.put(x, y, 'u', [240, 232, 208]); if (fx.soft(z.t * 2, k * 3) > 0.45) pen.put(x, y - 1, '~', [200, 180, 150]); } };
  function sitDown(z) { if (z.supper || !all()) return; const have = (w) => z.entities.find((e) => e.kind === 'homefolk' && e.who === w), S = z.supper = { t: 0, beds: z._beds }; z._beds = [];
    for (const b of S.beds) { if (b.e && !b.e.dead) { if (b.e.flame) L.flame.knock(b.e.flame, 0, 1, 8); z.remove(b.e); b.e = null; } empty(z, b, true); b.keep = [b.bit.does, b.bit.onBump, b.bit.onFlame]; b.bit.does = null; b.bit.onBump = () => W.log(The(b.who) + ' is up, having supper.', 'muted'); b.bit.onFlame = () => false; } z.invalidate();
    const come = (w, to) => { let e = have(w); if (!e) { const b = S.beds.find((q) => q.who === w), c = b ? { x: b.x, y: b.up ? b.y + 9 : b.y - 5 } : { x: 143, y: 38 }; e = z.spawn({ kind: 'homefolk', id: 'home_' + w, who: w, x: c.x, y: c.y, guest: true, bed: b || null }); } e.leaving = false; e.to = to; e.toT = 0; e.seat = to; e.solid = false; }; AT.forEach((w, i) => come(w, SEATS[i])); for (const w in DANCE) come(w, DANCE[w]); come('piper', PIPER);
    const c = RL.freeNear(z, 123, 43, 6); if (c) W.teleport(c.x, c.y); W.log('You sit down at the end of the table, and the whole household comes to supper.', 'c-magic'); console.log('[home] supper'); }
  function supper(z, dt) { const S = z.supper; if (!S) return; S.t += dt; const at = (t) => S.t >= t && S.t - dt < t, who = (w) => z.entities.find((e) => e.kind === 'homefolk' && e.who === w);
    if (at(6.5)) G.ui.dialog([{ who: 'the butler', text: 'We\'ve always laid for fifteen, in case the lich came down. He never did, because he\'d forgotten that people eat. We\'d like you to have his place.' }], [{ label: 'thank you', fn: () => {} }]);
    if (at(8)) W.log('The cook hands you a bowl of barley soup, and the piper starts to play.', 'c-good');
    if (S.t > 8 && S.t < LONG - 2) { const p = who('piper'), a = who('maid'), b = who('coachman'), k = (S.t - 8) * 1.7; if (p && Math.floor(S.t * 2) !== Math.floor((S.t - dt) * 2)) z.float(p.x + 2, p.y - 5, Math.floor(S.t) % 2 ? '♪' : '♫', '#ffe0a0', 1.4); for (const [e, o] of [[a, 0], [b, Math.PI]]) if (e && !e.to) { e.x = Math.round(105 + Math.cos(k + o) * 5); e.y = Math.round(48 + Math.sin(k + o) * 1.6); } }
    if (at(15)) W.log('The coachman dances with the maid, and then with the groom\'s broom.', 'muted');
    if (S.t < LONG) return; z.supper = null; for (const b of S.beds) { empty(z, b, false); [b.bit.does, b.bit.onBump, b.bit.onFlame] = b.keep; } z._beds = S.beds; z.invalidate();
    for (const e of z.entities) if (e.kind === 'homefolk') { e.seat = null; e.toT = 0; if (e.guest) { e.leaving = true; e.to = e.bed ? [e.bed.x, e.bed.up ? e.bed.y + 9 : e.bed.y - 5] : [142, 38]; } else e.to = FOLK[e.who].at.slice(); } W.log('Supper\'s over, and everybody goes back to what they were doing.', 'c-good'); }

  FAR.home = { N, FOLK, SAY, state, next, missing, left: () => missing().length, said, works, does: (w) => txt(SAY[w].does), dress, refresh };
})();
