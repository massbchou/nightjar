// The tortoise's plates that lie in the older parts of the realm, each behind a challenge of its own, built into its
// area. Spec: docs/wiki/44-twilight-tortoise-maze.md. Added onto the zones after they are registered, so nothing here
// moves a random draw in their maps. Plates and gifts: twilight-tortoise.js. The purple plate: twilight-knot.js.
(function () {
  const W = G.world, P = window.TWILIGHT_TUNING.PLATES, Z = window.TWILIGHT_MAZE, TWL = G.twilight, { got, win, mem, isNow } = TWL.plates;
  const zone = (id) => G.data.zones[id];
  const hook = (id, key, fn) => { const d = zone(id), prev = d[key]; d[key] = (z, dt) => { if (prev) prev(z, dt); fn(z, dt); }; };
  const add = (id, list) => { zone(id).entities = (zone(id).entities || []).concat(list); };
  const A = () => W.CELL_ASPECT, stepRate = () => 1 / (W.STEP_TIME / Math.max(0.2, G.stats().speed || 1) / 3);   // your own cells a second, sideways
  // a plate lying where a challenge left it
  G.registerEntityKind('twplate', { layer: 3, verb: () => 'pick up', defaults: { glyph: '⬢', solid: false, name: 'a shell plate', light: { radius: 2, color: '#fff0c0', intensity: 0.7, flicker: 0.1 } },
    init: (e) => !got(e.plate), onStep(e, z) { z.remove(e); win(e.plate, e.text); } });

  // ---------------------------------------------------------------- gold: the hare (glade)
  // It runs straight away from you, a bit faster than you go, and at an edge it doubles back past you, so it can't be
  // cornered: only the hollow log holds it. Get it between you and the log's open (west) end.
  const H = P.hare, MOUTH = { x: 105, y: 41 }, PATCH = { x: 62, y: 47 };
  G.registerEntityKind('twhare', { layer: 3, verb: () => null, defaults: { solid: false, glyph: 'h', color: '#f0c84a', name: 'a hare', desc: 'A hare with something gold and six-sided on a string round its neck. It\'s keeping one eye on you.' },
    init(e, z) { if (got('gold')) return false; e.sprite = ['(\\ ', '(")']; e.spriteAnchor = { x: 1, y: 1 }; e.footprint = false; e.fx = e.x; e.fy = e.y; },
    onTick(e, dt, z) {
      const p = z.player;
      if (e.inLog) { if ((e.logT -= dt) <= 0) { e.inLog = false; e.hidden = false; e.sprite = ['(\\ ', '(")']; e.fx = 101; e.fy = MOUTH.y; bolt(e, z); W.log('The hare shoots out of the log again.', 'muted'); } return; }
      const dx = e.fx - p.x, dy = (e.fy - p.y) * A(), d = Math.hypot(dx, dy) || 1;
      e.run = d < H.sight * (e.run ? 2.4 : 1.8);
      // left alone, it goes back to its patch in the open (at the trees' edge nobody could ever get behind it)
      if (!e.run) {
        e.calm = (e.calm || 0) + dt; const hx = PATCH.x - e.fx, hy = (PATCH.y - e.fy) * A(), hd = Math.hypot(hx, hy); if (e.calm < 1.2 || hd < 2) return;
        // by the shortest open way (wayHome), and never towards you
        const far = wayHome(z), w = z.w; e.homeT = (e.homeT || 0) + 11 * dt;
        while (e.homeT >= 1) { e.homeT -= 1; const here = far[e.y * w + e.x], q = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => ({ x: e.x + a, y: e.y + b })).find((c) => far[c.y * w + c.x] >= 0 && far[c.y * w + c.x] < here); if (!q || Math.hypot(q.x - p.x, (q.y - p.y) * A()) <= H.sight * 1.9) break; e.fx = e.x = q.x; e.fy = e.y = q.y; }
        return;
      }
      e.calm = 0;
      if (d < 2.5) return bolt(e, z);
      let left = Math.min(stepRate(), 1 / dt) * H.speed * dt;   // you take at most one step a frame, so on a slow machine it slows with you
      while (left > 0) {
        const st = Math.min(0.5, left); left -= st; let ok = false;
        for (const t of [0, 0.3, -0.3, 0.7, -0.7, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5]) {
          const c = Math.cos(t * (e.side || 1)), s = Math.sin(t * (e.side || 1)), ux = (dx * c - dy * s) / d, uy = (dx * s + dy * c) / d, nx = e.fx + ux * st, ny = e.fy + uy * st / A();
          if (ux > 0.4 && nx >= MOUTH.x - 6 && nx <= MOUTH.x + 1 && Math.abs(ny - MOUTH.y) <= 2) { into(e, z); return; }
          const far = [1, 3].every((k) => free(z, e.fx + ux * k, e.fy + uy * k / A())); if (!far) continue;
          e.fx = nx; e.fy = ny; ok = true; if (Math.abs(t) > 1) e.side = -(e.side || 1); break;
        }
        if (!ok) return bolt(e, z);
      }
      e.x = Math.round(e.fx); e.y = Math.round(e.fy);
    } });
  const free = (z, x, y) => { x = Math.round(x); y = Math.round(y); return x > 3 && y > 3 && x < z.w - 4 && y < z.h - 4 && !z.tileSolid(x, y); };
  // steps from the patch to every cell the hare can get to, -1 where it can't
  const wayHome = (z) => {
    if (z.hareWay) return z.hareWay; const w = z.w, d = new Int32Array(w * z.h).fill(-1), q = [PATCH.y * w + PATCH.x]; d[q[0]] = 0;
    for (let i = 0; i < q.length; i++) { const x = q[i] % w, y = (q[i] - x) / w; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (y + b) * w + x + a; if (free(z, x + a, y + b) && d[k] < 0) { d[k] = d[q[i]] + 1; q.push(k); } } }
    return (z.hareWay = d);
  };
  // through your legs and away: to open ground well behind you
  function bolt(e, z) {
    const p = z.player, c = []; for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = 26 + Math.random() * 14, x = p.x + r * Math.cos(a), y = p.y + r * Math.sin(a) / A(); if (free(z, x, y) && wayHome(z)[Math.round(y) * z.w + Math.round(x)] >= 0) c.push([x, y]); }
    if (!c.length) return; const q = c[0]; e.fx = q[0]; e.fy = q[1]; e.x = Math.round(e.fx); e.y = Math.round(e.fy); z.float(p.x, p.y - 1, 'zip', '#f0c84a', 0.6);
    W.logOnce('twhare:bolt', 'The hare zips past you before you can grab it.', 'muted');
  }
  function into(e, z) { e.inLog = true; e.logT = H.logStay; e.sprite = [' ', ' ']; e.x = MOUTH.x + 1; e.y = MOUTH.y; e.fx = e.x; e.fy = e.y; W.log('The hare runs straight into the hollow end of the fallen tree, and you can hear it scrabbling about at the other end.', 'c-ff'); console.log('[plates] hare in the log'); }
  // the hare comes to the glade once the naga is dead (docs/wiki/60 "The plates")
  const hareOut = () => isNow('gold') || !!G.flag('twnagaDead'); if (!isNow('gold')) TWL.plates.place('gold');
  add('twilight', [
    { kind: 'twhare', id: 'tw_hare', x: PATCH.x, y: PATCH.y, when: hareOut },
    { kind: 'thing', id: 'tw_logmouth', when: hareOut, x: MOUTH.x, y: MOUTH.y, glyph: '(', color: '#8a7458', name: 'the hollow end of the log', verb: () => 'reach in', desc: 'The hollow end of the fallen tree, wide enough for something a lot smaller than you. The far end is blocked with roots and earth.',
      onBump(e, z) { const h = z.find('tw_hare'); if (!h || !h.inLog) return W.log('You put your arm in up to the shoulder, but there\'s nothing in there except leaves.', 'muted'); z.remove(h); win('gold', 'You reach in and pull out the hare. It crossly hands over the gold plate and runs off without its shoes.'); } },
  ]);

  // ---------------------------------------------------------------- green: the bramble floor (bramble path)
  // The slab floor of twilight-maze-core.js, turned on its side: 5 slabs across and 7 down, each 6 x 4 cells. Brambles
  // grow over each slab as you leave it; cover all of them in one walk and the bramble is used up. No open slab beside
  // you, or stepping off, and it all draws back.
  const F = { x: 113, y: 92, w: 6, h: 4 }, SL = Z.slabList(Z.SLABS).map((s) => ({ sx: s.y, sy: s.x })), KN = { x: F.x + 2 * F.w, y: F.y + 3 * F.h };
  if (isNow('green')) (() => {
    const d = zone('tw_path'), g = d.map.map((r) => Array.from(r));
    const put = (x0, y0, x1, y1, c, over) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!over || over.includes(g[y][x])) g[y][x] = c; };
    put(F.x - 2, F.y - 1, F.x + 5 * F.w + 1, F.y + 7 * F.h, '1'); put(106, 114, F.x - 1, 117, '1', 'Yj');
    put(F.x, F.y, F.x + 5 * F.w - 1, F.y + 7 * F.h - 1, 'j');
    for (const s of SL) put(F.x + s.sx * F.w, F.y + s.sy * F.h, F.x + s.sx * F.w + F.w - 1, F.y + s.sy * F.h + F.h - 1, (s.sx + s.sy) % 2 ? '2' : '3');
    put(KN.x, KN.y, KN.x + F.w - 1, KN.y + F.h - 1, '2');   // under the knot
    d.map = g.map((r) => r.join(''));
    const slab = (c) => ({ tile: '_', glyph: '▫', color: c, name: 'a stone slab', desc: 'One of a floor of square stone slabs, covered in bramble scratches.' });
    Object.assign(d.legend, { 1: { tile: '.', glyph: '·', color: ['#5a5048'], name: 'bare earth', desc: 'Bare earth where the brambles don\'t grow.' }, 2: slab(['#8a86a0']), 3: slab(['#66627c']) });
  })();
  const slabAt = (p) => { const sx = Math.floor((p.x - F.x) / F.w), sy = Math.floor((p.y - F.y) / F.h); return SL.findIndex((s) => s.sx === sx && s.sy === sy); };
  const THORN = ['%&%%&%', '&%%&%%', '%%&%%&', '%&%%&%'];
  const knotArt = (left) => { const f = left / SL.length; return f > 0.66 ? ['&%&%&%', '%&@@%&', '&%@@&%', '%&%&%&'] : f > 0.33 ? [' %&%& ', '&%@@%&', '%&@@&%', ' &%&% '] : f > 0 ? ['  %&  ', ' %@@& ', ' &@@% ', '  &%  '] : ['      ', '      ', '      ', '      ']; };
  function draw(z, why) { for (const e of z.entities.filter((q) => q.id && q.id.startsWith('tw_thorn'))) z.remove(e); z.br = null; const k = z.find('tw_bknot'); if (k) k.sprite = knotArt(SL.length); if (why) W.log(why, 'muted'); }
  if (isNow('green')) hook('tw_path', 'onFrame', (z) => {
    if (got('green') || z.brDone) return;
    const p = z.player, i = slabAt(p), b = z.br;
    if (i < 0) { if (b) draw(z, b.seen.size > 1 ? 'You step off the slabs, and all the brambles draw back to the middle.' : ''); return; }
    if (!b) { z.br = { cur: i, seen: new Set([i]) }; return; }
    if (i !== b.cur) {
      const s = SL[b.cur]; z.spawn({ kind: 'thing', id: 'tw_thorn' + b.cur, x: F.x + s.sx * F.w, y: F.y + s.sy * F.h, sprite: THORN, spriteAnchor: { x: 0, y: 0 }, footprint: true, footprintBox: true, glyph: '%', color: '#4e7a4a', solid: true, name: 'brambles', verb: () => null, desc: 'Brambles that have grown right over the slab.' });
      b.cur = i; b.seen.add(i); W.logOnce('tw:bramble', 'The brambles in the middle uncurl and grow over the slab you\'ve just left.', 'c-ff');
      const k = z.find('tw_bknot'); if (k) k.sprite = knotArt(SL.length - b.seen.size);
      if (b.seen.size === SL.length) {
        z.brDone = true; draw(z); const kn = z.find('tw_bknot'); if (kn) z.remove(kn); console.log('[plates] slab floor walked');
        z.spawn({ kind: 'twplate', id: 'tw_plate_green', plate: 'green', color: '#5ab05a', x: KN.x + 2, y: KN.y + 1, text: 'You pick up the green plate from the middle, where the brambles used to be.' });
        W.log('There are no brambles left in the middle to grow. They all dry up and fall down at once, and there\'s something green lying where they were.', 'c-good'); return;
      }
    }
    const s = SL[i], open = SL.some((q, k) => !b.seen.has(k) && Math.abs(q.sx - s.sx) + Math.abs(q.sy - s.sy) === 1);   // a corner is no way out: you can't slip between two brambles
    if (!open) draw(z, 'There are brambles all round you and nowhere left to go. After a moment they get bored and draw back.');
  });
  if (isNow('green')) add('tw_path', [{ kind: 'thing', id: 'tw_bknot', x: KN.x, y: KN.y, when: () => !got('green'), sprite: knotArt(SL.length), spriteAnchor: { x: 0, y: 0 }, footprint: true, footprintBox: true, spriteColor: (c) => (c === '@' ? '#8af08a' : null), glyph: '&', color: '#4e7a4a', solid: true, name: 'a knot of brambles', verb: () => null, desc: 'A thick knot of brambles wound round something green, all growing on one long stem.' }]);

  // white: the evening round's hooks are in the lich's hall now (js/content/realm/lich-set.js)

  // ---------------------------------------------------------------- blue: a walk in a square (the wood)
  // twilight-wood.js brings a square walk back to its first clearing; the plate is there once you've met Marjoram
  G.on('zone', (id, z) => {
    if (!/^tw_wood_/.test(id) || !G.zoneData('tw_back').square) return;
    const p = z.player; W.log('You\'re back in the clearing you started from.', 'c-ff');
    if (got('blue')) return;
    if (!mem().met) { W.log('Something very heavy has been standing here, and the grass in the middle is squashed flat.', 'muted'); return; }
    const x = Math.round(p.x + (71 - p.x) * 0.55), y = Math.round(p.y + (29 - p.y) * 0.55);
    z.spawn({ kind: 'twplate', id: 'tw_plate_blue', plate: 'blue', color: '#5a80e0', x, y, text: 'You pick up the blue plate from the grass.' });
  });

  // her tracks, in the first clearing of a walk: where they go in and where they come out is the clue (she says only that
  // it's in the wood). The square she walked is never the roost's way, the one code that can be a square
  G.on('zone', (id) => {
    const d = G.zoneData('tw_back'); if (!/^tw_wood_/.test(id) || d.square || (d.path || []).length || !mem().met || got('blue')) return;
    W.log('There are deep round footprints in the grass. One line of them goes off to the north, and another comes back in from the ' + (TWL.code('roost').join('') === 'nesw' ? 'west' : 'east') + '.', 'c-ff');
  });

  // ---------------------------------------------------------------- red: the tree in the water (back garden)
  // Eight bare trees round the pond, no two alike (four shapes and their mirrors). Stand at the water's edge and the pond
  // shows one of them upside down with an apple in it. Shake that one. A wrong one and the apple is gone from the water
  // until you go back and look, and then it's another tree.
  const SH = [['\\ _/ ', ' \\/  ', '  |  '], [' \\_ /', '  \\/ ', '  |  '], ['_\\|  ', '  \\\\ ', '  |  '], ['  |/_', ' //  ', '  |  '], ['\\|/  ', ' \\|_ ', '  |  '], ['  \\|/', ' _|/ ', '  |  '], ['_   /', ' \\_/ ', '  |  '], ['\\   _', ' \\_/ ', '  |  ']];
  const TREES = [[88, 62], [98, 56], [109, 55], [120, 56], [131, 62], [124, 78], [111, 77], [98, 77]], POND = { x: 109, y: 66 };
  const flip = { '\\': '/', '/': '\\', _: '‾' };
  const wet = (i) => { const r = SH[i].slice().reverse().map((q) => Array.from(q).map((c) => flip[c] || c)); const k = r[1].lastIndexOf(' ', 3) >= 0 && i % 2 ? r[1].lastIndexOf(' ') : r[1].indexOf(' '); r[1][k] = '●'; return r.map((q) => q.join('')); };
  if (isNow('red')) add('tw_back', TREES.map(([x, y], i) => ({ kind: 'thing', id: 'tw_pondtree' + i, x, y, sprite: SH[i], spriteAnchor: { x: 2, y: 2 }, spriteAlways: false, footprint: false, glyph: '¥', color: '#8a7a78', solid: true, name: 'a bare tree', verb: () => (got('red') ? null : 'shake it'), desc: 'A small bare tree on the bank of the pond, with nothing on it at all.',
    onBump(e, z) {
      if (got('red')) return W.logOnce('pondtree', 'A bare tree.', 'muted');
      if (z.apple === i) return void win('red', 'You shake the bare tree, and something you can\'t see drops into your hands. You hold it up, and it\'s a wet red plate.');
      const was = z.apple; z.apple = null; z.appleWas = was != null ? was : z.appleWas; z.lookT = 0; W.log(was != null ? 'You shake the tree, but nothing falls. There\'s a splash behind you, and the tree in the pond breaks up into ripples.' : 'You shake the tree, but nothing falls.', was != null ? 'c-water' : 'muted');
    } })));
  if (isNow('red')) hook('tw_back', 'onFrame', (z, dt) => {
    if (got('red')) { const r = z.find('tw_reflect'); if (r) z.remove(r); return; }
    const p = z.player; let edge = false; if (Math.abs(p.x - POND.x) < 22 && Math.abs(p.y - POND.y) < 11) for (let a = -3; a <= 3 && !edge; a++) for (let b = -3; b <= 3; b++) if (z.inside(p.x + a, p.y + b) && z.tileAt(p.x + a, p.y + b).ch === '~') { edge = true; break; }
    const r = z.find('tw_reflect'); if (!edge) { z.lookT = 0; if (r) z.remove(r); return; }
    if ((z.lookT = (z.lookT || 0) + dt) < 0.8) return;
    if (z.apple == null) { const c = SH.map((_, i) => i).filter((i) => i !== z.appleWas); z.apple = c[Math.floor(Math.random() * c.length)]; if (r) z.remove(r); console.log('[plates] apple in tree', z.apple); }
    if (!z.find('tw_reflect')) { z.spawn({ kind: 'thing', id: 'tw_reflect', x: POND.x, y: POND.y, sprite: wet(z.apple), spriteAnchor: { x: 2, y: 1 }, spriteAlways: true, spriteColor: (c) => (c === '●' ? '#f05a4a' : null), glyph: ' ', color: '#8a86c0', solid: false, name: 'a tree in the water', verb: () => null, desc: 'An upside-down tree in the pond, with a red apple on it.' }); W.logOnce('tw:pond', 'The pond goes still while you stand there, and you can see a tree in it, upside down.', 'muted'); }
  });

  // ---------------------------------------------------------------- black: the young ravens (roost, the raven dead)
  // Five of them, one in each tree. One shows you the plate, tucks it under a wing, and they swap about. Bump the tree the
  // right one ends in. Three rounds, each longer and quicker; a wrong tree costs fireflies and starts them over.
  const FL = P.fledge, tree = (z, i) => z.find('tw_perch' + i), seat = (z, i) => { const t = tree(z, i); return { x: t.x, y: t.y - 2 }; };
  const birds = (z) => z.entities.filter((e) => e.kind === 'twfledge').sort((a, b) => a.n - b.n);
  G.registerEntityKind('twfledge', { layer: 5, verb: () => null, defaults: { solid: false, glyph: 'v', color: '#7a6a9a', name: 'a young raven', desc: 'A young raven, hopping from one foot to the other.' },
    init(e) { e.sprite = [' v ', '(")']; e.spriteAnchor = { x: 1, y: 1 }; e.spriteAlways = true; } });
  hook('tw_roost', 'onEnter', (z) => {
    if (!G.flag('twravenDead') || got('black')) return;
    for (let n = 0; n < 5; n++) { const s = seat(z, n); z.spawn({ kind: 'twfledge', id: 'tw_fledge' + n, n, at: n, x: s.x, y: s.y }); }
    z.fl = { st: 'idle', round: 0 }; show(z); W.log('There are five young ravens in the trees now. One of them is showing off something black and shiny.', 'c-ff');
  });
  function show(z) { const f = z.fl, b = birds(z); f.has = Math.floor(Math.random() * 5); f.st = 'idle'; b.forEach((e) => { e.sprite = [e.n === f.has ? '◆v ' : ' v ', '(")']; e.spriteColor = (c) => (c === '◆' ? '#e0d0ff' : null); }); }
  // a bump on a perch tree while the young are here (twilight-wood.js asks before its own firefly shake)
  TWL.fledge = {
    here: (z) => !!(z && z.fl && !got('black')),
    verb: (z) => (z.fl.st === 'idle' ? 'shake it' : z.fl.st === 'pick' ? 'shake it out of this one' : null),
    bump(e, z) {
      const f = z.fl, i = +e.id.slice(-1), b = birds(z); if (!f) return;
      if (f.st === 'idle') { f.round = 0; start(z); W.logOnce('tw:fledge', 'The one with the shiny thing tucks it under its wing, and they all start changing places.', 'c-ff'); return; }
      if (f.st !== 'pick') return;
      const who = b.find((q) => q.at === i);
      if (who.n === f.has) {
        if (++f.round >= FL.rounds.length) { z.fl = null; z.flDone = z.t; win('black', 'You shake out the right raven for the third time. It drops the black plate on your foot, and all five of them laugh.'); b.forEach((q) => z.remove(q)); return; }
        W.log(f.round === 1 ? 'That\'s the right one! It shows you the plate and puts it back, and they all go again, but faster.' : 'Right again! The ravens look at each other and go even faster this time.', 'c-good'); f.has = who.n; start(z); return;
      }
      const c = Math.min(G.ff(), FL.cost); if (c) G.spend(c); W.log('Wrong one. All five of them come down and help themselves to your jar. (-' + c.toLocaleString('en-US') + ')', 'c-bad'); show(z);
    },
  };
  function start(z) { const f = z.fl, b = birds(z); b.forEach((e) => { e.sprite = [e.n === f.has ? '◆v ' : ' v ', '(")']; }); f.st = 'tuck'; f.t = 1.1; f.left = FL.rounds[f.round][0]; f.time = FL.rounds[f.round][1]; }
  hook('tw_roost', 'onFrame', (z, dt) => {
    const f = z.fl; if (!f || f.st === 'idle' || f.st === 'pick') return; const b = birds(z);
    if (f.st === 'tuck') { if ((f.t -= dt) <= 0) { b.forEach((e) => { e.sprite = [' v ', '(")']; }); f.st = 'swap'; f.pair = null; } return; }
    if (!f.pair) {
      if (f.left-- <= 0) { f.st = 'pick'; W.log('The ravens settle down again, and you can\'t tell them apart.', 'c-acc'); return; }
      // the one with the plate moves in at least every other swap
      const a = f.left % 2 ? b[f.has] : b[Math.floor(Math.random() * 5)], o = b.filter((q) => q !== a), c = o[Math.floor(Math.random() * o.length)]; f.pair = [a, c]; f.t = 0;
    }
    f.t += dt; const k = Math.min(1, f.t / f.time), [a, c] = f.pair, s = seat(z, a.at), t = seat(z, c.at), arc = Math.sin(k * Math.PI) * 2.5;
    a.x = Math.round(s.x + (t.x - s.x) * k); a.y = Math.round(s.y + (t.y - s.y) * k - arc); c.x = Math.round(t.x + (s.x - t.x) * k); c.y = Math.round(t.y + (s.y - t.y) * k + arc);
    if (k >= 1) { const q = a.at; a.at = c.at; c.at = q; f.pair = null; }
  });
  TWL.challenge = { MOUTH, F, SL, KN, slabAt, TREES, POND, FL };
})();
