// The night store's two other places (docs/wiki/59-works-night.md "Underground", 3 and 4): the moon pond, off the way, and the bright stretch
// with the trolleys, on the way in to the long shelf. Layouts, rules and numbers: works-night-core.js POND and STRETCH. The place itself and
// lit(x, y): works-night.js (G.night). State: hs().night.moonAt (the stone the small one waits on), .pair (it's across), hs().moons. Logs: '[night]'.
(function () {
  const W = G.world, N = window.NIGHT_CORE, NS = G.night, P = N.POND, Q = N.STRETCH, hs = () => G.hall.state(), st = NS.st;

  // ---------------------------------------------------------------- the pond: the moon on the water goes where you go
  const LOOKS = { open: ['(¨)', '/_\\'], shut: ['(-)', '/_\\'], glad: ['(^)', '/_\\'] }, HOP = 45;   // squares a second: it never falls behind a walker

  const onBank = (p) => p.x >= P.x0 && p.x <= P.x1 && p.y >= P.bank[0] && p.y <= P.bank[1];
  const stoneAt = (x, y) => (x <= P.landing.x1 && y >= P.chan[0] && y <= P.chan[1] ? P.start : (P.stones.find(([m, a, b]) => Math.abs(x - m) <= 1 && y >= a && y <= b) || null));
  G.registerEntityKind('nlost', { layer: 2, verb: () => null, defaults: { solid: false, sprite: LOOKS.shut, spriteAnchor: { x: 1, y: 1 }, spriteWhole: true, color: '#f0f2ff', name: 'somebody small in a nightshirt', desc: 'Somebody about as high as your knee, in a nightshirt, a long way from its bed. It doesn\'t like the dark.' } });
  NS.enters.push((z) => {
    if (st().pair) { z.spawn({ kind: 'nsmall', id: 'ns_two', x: 119, y: 51, name: 'two eyes', desc: 'Two eyes, just outside the lamplight. They belong to somebody who\'s sitting down.' }); z.spawn({ kind: 'nlost', id: 'ns_pal', x: 123, y: 52, sprite: LOOKS.glad, desc: 'It\'s sitting on the lit side of the line where the lamplight stops, and its friend is sitting on the other.' }); return; }
    const a = st().moonAt || P.start; z._lost = { x: a[0], y: a[1], stone: a, acc: 0, shy: 0 }; z.spawn({ kind: 'nlost', id: 'ns_lost', x: a[0], y: a[1] });
  });
  function pond(z, dt) {
    const p = z.player, n = z._n, L = z._lost; n.moon = onBank(p) ? [p.x, p.y] : null; if (!L || st().pair) return; const e = z.find('ns_lost'); if (!e) return;
    if (n.moon) W.logOnce('night:moon', 'The moon is lying on the water in front of you. You take a step along the bank and it goes with you.', 'c-acc');
    const w = n.moon && P.want(p.x, p.y, L.x, L.y), s = stoneAt(L.x, L.y); if (s) { L.stone = s[2] === undefined ? s : [s[0], (s[1] + s[2]) >> 1]; st().moonAt = L.stone; }
    if (!w) {
      if (!s) { if ((L.shy += dt) > 0.15) { z.float(L.x, L.y - 2, 'eek', '#c8d0f0', 0.8); [L.x, L.y] = L.stone; L.shy = 0; W.logOnce('night:eek', 'The light goes off it, and it runs back to the last place with something under its feet. It can\'t stand on the dark.', 'c-bad'); } }
      else if (n.moon && L.met) W.logOnce('night:waits', 'It shuts its eyes and stands quite still. It can wait on a stone.', 'c-good');
      e.sprite = LOOKS.shut;
    } else {
      L.shy = 0; e.sprite = LOOKS.open; L.acc = Math.min(4, L.acc + dt * HOP); if (!L.met) { L.met = true; W.logOnce('night:lost', 'There\'s somebody very small over there, in a nightshirt. It opens its eyes when the moon touches it, and walks to the middle.', 'c-acc'); }
      while (L.acc >= 1) { L.acc--; const q = P.want(p.x, p.y, L.x, L.y); if (!q || (q.step[0] === L.x && q.step[1] === L.y)) break; [L.x, L.y] = q.step; }
    }
    e.color = w ? '#28306a' : '#f0f2ff'; e._rgb = W.rgb(e.color);   // dark on the moon, pale off it
    e.x = L.x; e.y = L.y; if (L.x >= P.goal) across(z, e);
  }
  function across(z, e) {
    const h = hs(); st().pair = true; delete st().moonAt; h.moons = 1; e.sprite = LOOKS.glad; const s = z.find('ns_small'); if (s) s.hidden = true;
    W.fx.bits(z, e.x, e.y, { n: 24, glyphs: '*·\'', colors: ['#f0f4ff', '#c8d0ff'], speed: 14, life: 1.4 });
    W.log('It hops off the water and on to the bank, and the one who\'s been following you comes out from behind the hedge to meet it.', 'c-good'); W.log('They stand one on each side of the edge of the moonlight for a while. Then the small one gives you something out of its pocket: a moon, about as big as a plate.', 'c-ff');
    W.log('The small moon can be hung in the hall. It counts as four more squares of dark.', 'c-acc'); G.addCount('smallMoon'); G.save(); console.log('[night] the small one is across');
  }
  const RIPPLE = [[18, 30, 56], [21, 34, 62]];
  NS.paints.push((z, x, y, ch, L, out) => {
    if (ch !== '~' && ch !== 'c' && ch !== '0' && ch !== 'h') return false; const r = W.fx.hash(x, y, 6), t = Math.floor(z.t * 1.5 + r * 9) % 6;
    if (ch === 'h') { out[0] = r < 0.6 ? '♣' : '&'; out[1] = [88, 132, 132]; out[2] = [20, 38, 46]; return true; }
    if (ch === '0') { out[0] = r < 0.15 ? '.' : ' '; out[1] = [90, 96, 116]; out[2] = L ? [150, 158, 186] : [72, 78, 98]; return true; }
    if (L) { const c = ch === 'c'; out[0] = c ? (t === 0 ? '~' : ' ') : r < 0.7 ? '|' : ' '; out[1] = c ? [255, 255, 255] : [116, 132, 150]; out[2] = c ? [206, 214, 240] : [64, 76, 112]; return true; }
    out[2] = RIPPLE[(y + (x >> 3)) & 1]; if (ch === 'c') { out[2] = [8, 14, 32]; out[0] = r < 0.05 ? '·' : t === 0 && r < 0.3 ? '~' : ' '; out[1] = [70, 92, 140]; } else { out[0] = r < 0.55 ? '|' : r < 0.75 ? ')' : ' '; out[1] = [62, 92, 104]; } return true;
  });

  // ---------------------------------------------------------------- the trolleys: shove one, and it rolls until it hits something
  const RIDE = '╘▒╛', JAR = '#b8c8ff';
  G.registerEntityKind('ntrolley', { layer: 2, verb: () => 'shove', defaults: { solid: true, footprint: true, sprite: [RIDE], spriteAnchor: { x: 1, y: 0 }, color: '#c8a878', name: 'a trolley with a jar on it', desc: 'A book trolley on rails. There\'s one big jar on it with a night inside, and it isn\'t strapped down.', spriteColor: (c) => (c === '▒' ? JAR : null) }, onBump: shove });
  function shove(e, z) {
    const p = z.player; if (e.v || e.gone) return; const d = p.x > e.x + 1 ? -1 : p.x < e.x - 1 ? 1 : 0;
    if (!d) return W.log('It only rolls along its rails. You\'d have to push it from one end.', 'muted');
    e.v = d; e.acc = 0; z.float(e.x, e.y - 1, 'rrrr', '#e8d8b0', 0.6); console.log('[night] trolley', e.id, 'shoved', d);
  }
  // it stops at the first thing in its way: a shelf that's there, a wall, another trolley
  const clear = (z, e, x) => { const a = x + e.v; return z.inside(a, e.y) && !z.tileSolid(a, e.y) && !z.entities.some((o) => o !== e && !o.dead && !o.hidden && o.solid && W.occupies(o, a, e.y)); };
  const smash = NS.smash = (z, x, y, o) => { z._n.darks.push(Object.assign({ x, y, rx: Q.rx, ry: Q.ry, t: Q.secs }, o)); W.fx.bits(z, x, y, { n: 26, glyphs: '\'·*`', colors: ['#b8c8ff', '#e8ecff', '#7a8ac8'], speed: 26, life: 0.7 }); z.float(x, y - 1, 'crash', '#d8e0ff', 0.9); };
  function trolleys(z, dt) {
    for (const e of z.entities) if (e.kind === 'ntrolley') {
      if (e.v) { e.acc += dt * Q.speed; while (e.v && e.acc >= 1) { e.acc--; if (clear(z, e, e.x + e.v)) e.x += e.v; else { e.v = 0; e.gone = 1e9; e.hidden = true; e.solid = false; e.dark = z._n.darks.length; smash(z, e.x, e.y); e.d = z._n.darks[z._n.darks.length - 1]; W.logOnce('night:jar', 'The jar breaks and the night runs out of it over the floor. No lamp can light that, for a few seconds.', 'c-good'); console.log('[night] a jar broke at', e.x); } } }
      else if (e.gone) { if (e.d && e.d.t > 0) e.gone = Q.back; else if ((e.gone -= dt) <= 0) { const [hx, hy] = e.home; if (W.occupies({ x: hx, y: hy, sprite: e.sprite, spriteAnchor: e.spriteAnchor, footprint: true }, z.player.x, z.player.y)) { e.gone = 0.5; continue; } e.gone = 0; e.x = hx; e.y = hy; e.hidden = false; e.solid = true; W.logOnce('night:back', 'A trolley comes rattling back along its rails with a new jar on it. Nobody\'s pushing it.', 'muted'); } }
    }
  }
  function darks(z, dt) {   // they shrink a little before they go, so you can see it coming
    const D = z._n.darks; if (!D.length) return; for (const d of D) { d.t -= dt; if (d.full === undefined) d.full = d.rx; const k = d.t < 1 ? 0.55 + 0.45 * Math.max(0, d.t) : 1; d.rx = d.full * k; }
    z._n.darks = D.filter((d) => d.t > 0); NS.relight(z);
  }
  NS.enters.push((z) => {
    z._lamps = null; if (hs().keeper) return;
    Q.trolleys.forEach(([x, y], k) => z.spawn({ kind: 'ntrolley', id: 'ns_tr' + k, x, y, home: [x, y] })); Q.lamps.forEach(([x, y], k) => z.spawn({ kind: 'thing', id: 'ns_wl' + k, x, y, glyph: 'Ö', color: '#ffd98a', solid: true, verb: null, name: 'a lamp in the wall', desc: 'A lamp behind thick glass, let into the wall. There\'s no cord.' }));
    const flap = (id, x, to, desc) => z.spawn({ kind: 'thing', id, x, y: Q.y1 + 1, glyph: '▄', color: '#c89858', solid: true, verb: 'crawl through', name: 'a book flap', desc, onBump: () => { W.teleport(to, Q.y1); W.log('You crawl along behind the wall, past a great many returned books, and come out of the next flap.', 'muted'); } });
    flap('ns_flap0', 50, 60, 'A flap at knee height, marked RETURNS. It goes back towards the way in.'); flap('ns_flap1', 25, 49, 'A flap at knee height, marked RETURNS. It goes back towards the way in.');
  });
  NS.frames.push((z, dt) => { darks(z, dt); pond(z, dt); trolleys(z, dt); if (z.player.y >= Q.y0 && z.player.y <= Q.y1 && z.player.x <= Q.x1) W.logOnce('night:stretch', 'It\'s bright in here, and there are shelves right across the way from wall to wall. A brass rail runs along the floor and stops at each of them.', 'c-acc'); });
  // the rail along the floor
  NS.paints.push((z, x, y, ch, L, out) => { if (y !== 39 || x > Q.x1 || ch !== '.' || !L) return false; NS.look(z, x, y, ch, L, out); out[0] = '═'; out[1] = [128, 98, 58]; return true; });
})();
