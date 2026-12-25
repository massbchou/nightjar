// The old workings, the dark place behind the waterworks' iron door (zone `workings`, section 3 of the works): fire damp you
// light while it's thin, still air you send about with four doors, the knockers behind the walls, and the firedogs
// (docs/wiki/58-works-iron.md "Underground"). Map, numbers and rules: works-old-core.js (OLD_CORE). Lamps and posts:
// works-dark.js (DARK). The fight at the bottom: works-bloom.js. State: hs().gasLit { a, b, c } and hs().gasRooms (how many),
// hs().knocks (rounds of the knocking won, 6 is all of it). Logs: '[old]'.
(function () {
  const W = G.world, D = window.DARK_CORE, O = window.OLD_CORE, H = window.HALL_CORE, T = window.HALL_TUNING, DARK = G.dark, K = DARK.kit, ZID = O.ZID, GAS = O.GAS, S = O.STILL, hs = () => G.hall.state();
  const LAMPC = '#ffcf7a', JETC = '#8ab8ff', OLD = G.old = { ZID, fight: null, wake: null };
  const at = (z, x, y) => y * z.w + x, chAt = (z, x, y) => (z.inside(x, y) ? z.cells[at(z, x, y)].ch : '#');
  const setTile = (z, x, y, ch) => { z.cells[at(z, x, y)] = z.resolveTile(ch); };
  const inR = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
  const glow = (r, color, intensity, flicker = 0.1) => Object.assign(W.light({ radius: r, color, intensity, flicker }), { _scaled: true });

  // ---------------------------------------------------------------- the lamp in your hand burns here, as in the roots
  const before = DARK.handLit; DARK.handLit = (z) => (z.id === ZID ? !z._handOut && DARK.inHand() > 0 : before(z));
  function lampKey(z) {
    const p = z.player; if (!z._handOut || !(DARK.inHand() > 0) || K.lamps(z).some((l) => !l.worksLit && Math.abs(l.x - p.x) <= 1 && Math.abs(l.y - p.y) <= 1)) return false;
    if (stillAt(z, p.x, p.y)) { z.float(p.x, p.y, 'fff', '#9aa0a8', 0.6); W.logOnce('old:nolight', 'The wick goes red and then black. Nothing will burn in this air.', 'c-bad'); return true; }
    z._handOut = false; z.float(p.x, p.y, 'lit', LAMPC, 0.7); return true;
  }
  const douse = (z) => { if (DARK.handLit(z)) { z._handOut = true; z.float(z.player.x, z.player.y, 'fff', '#c8b088', 0.8); return true; } return false; };
  const burning = (z) => K.lamps(z).filter((l) => l.worksLit);
  // every naked flame: the lamp in your hand and those on the ground
  const flames = (z) => burning(z).map((l) => ({ x: l.x, y: l.y })).concat(DARK.handLit(z) ? [{ x: z.player.x, y: z.player.y, hand: true }] : []);

  // ---------------------------------------------------------------- fire damp
  // steps from the crack to every cell it can reach, nearest first
  function reach(z, c) {
    const d = new Map([[at(z, c.fx, c.fy), 0]]), q = [[0, c.fx, c.fy]], out = [];
    while (q.length) {
      let m = 0; for (let k = 1; k < q.length; k++) if (q[k][0] < q[m][0]) m = k; const [v, x, y] = q.splice(m, 1)[0]; if (v > d.get(at(z, x, y))) continue; out.push({ x, y, i: at(z, x, y), d: v });
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b, n = v + (a ? GAS.side : 1); if (n > GAS.far || !z.inside(nx, ny) || z.tileSolid(nx, ny)) continue; const i = at(z, nx, ny); if (n < (d.has(i) ? d.get(i) : 1e9)) { d.set(i, n); q.push([n, nx, ny]); } }
    }
    c.dist = d; return out;
  }
  const lit = (room) => !!((hs().gasLit || {})[room]) || (room === 't' && !!hs().gasTaught);
  const roomOf = (x, y) => { for (const k in O.ROOMS) if (inR(O.ROOMS[k], x, y)) return k; return inR({ x0: 82, y0: 32, x1: 100, y1: 42 }, x, y) ? 't' : null; };
  const cracksIn = (z, k) => z._cracks.filter((c) => c.room === k);
  function setJet(z, c, on) {
    c.jet = on; c.age = 0; const e = c.e; e.name = on ? 'a gas jet' : 'a crack in the coal'; e.glyph = on ? '*' : '¦'; e.color = on ? JETC : '#c8b860'; e._rgb = W.rgb(e.color); e.desc = on ? 'A crack in the coal with a blue flame on it, burning steadily.' : 'A crack in the coal. It hisses. It wants a flame, and you want to bring it one before the air gets thick.';
    const f = z.find(c.id + '_f'); if (on && !f) z.spawn({ kind: 'thing', id: c.id + '_f', x: c.fx, y: c.fy, glyph: '"', color: JETC, name: 'a gas jet', verb: null, solid: false, jet: true, worksLit: true, worksR: 14, light: glow(14, JETC, 1.3), desc: 'A blue flame as long as your arm, coming straight out of the coal. It makes a small steady noise.' });
    if (!on && f) z.remove(f); z._litKey = null; z.invalidate();
  }
  // `how` near a flame is: inside the cloud, or close enough to the crack to light it
  function cloudOf(z, c) { const r = z._rooms[c.room]; return O.cloud(c.age, c.fast); }
  function strike(z, c, f, what) {   // a flame at f, in what this crack has breathed out. True if anything came of it
    if (c.jet || !z._rooms[c.room].on) return false; const q = cloudOf(z, c), d = c.dist.get(at(z, f.x, f.y)); if (d === undefined || d > q.r) return false;
    if (q.thick) { bang(z, c.room, what); return true; }
    if (d > GAS.near) return false;
    setJet(z, c, true); z.float(c.fx, c.fy, 'fwip', JETC, 0.9); console.log('[old] crack', c.id, 'lit by', what, 'at', c.age.toFixed(1));
    const left = cracksIn(z, c.room).filter((o) => !o.jet).length;
    if (c.room === 't') { hs().gasTaught = true; W.log('The crack catches with a small pop, and burns blue and steady. The smell of matches goes away.', 'c-good'); W.hint('A crack that\'s lit while the air is still thin goes on burning. If you leave it, the air gets thick, and then a flame is a very bad idea.'); G.save(); }
    else if (left) W.log(left === 2 ? 'The crack catches, and burns blue. There are two more hissing in here.' : 'That\'s two. One more is still hissing.', 'c-good'); else done(z, c.room);
    return true;
  }
  const settle = (z, c) => { const f = z.find(c.id + '_f'); f.light = glow(26, '#a8c0ff', 1.9, 0.05); f.worksR = 22; z._litKey = null; };   // a finished room is light from end to end
  function done(z, k) {
    const h = hs(); h.gasLit = Object.assign({}, h.gasLit, { [k]: true }); h.gasRooms = Object.keys(h.gasLit).length; z._rooms[k].on = false; for (const c of cracksIn(z, k)) settle(z, c);
    W.log('That\'s all three, and the flames settle. You can see from one end of the room to the other.', 'c-good'); W.log('A pipe in the wall starts to tick as it warms up. There\'s gas in the hall for ' + T.GAS.room + ' more machines.', 'c-ff');
    console.log('[old] room', k, 'lit;', h.gasRooms, 'of 3'); G.save(); gate(z);
    if (h.gasRooms === 3) W.log('A long way behind you, something heavy goes up on a chain.', 'c-acc');
  }
  function bang(z, k, what) {
    const r = z._rooms[k], p = z.player, C = cracksIn(z, k), S0 = new Set(); let jets = 0;
    for (const c of C) { if (c.jet) { jets++; continue; } const q = cloudOf(z, c); for (const [i, d] of c.dist) if (d <= q.r) S0.add(i); }
    const hit = S0.has(at(z, p.x, p.y)); for (const c of C) setJet(z, c, false); r.boost = 20; console.log('[old] bang in', k, 'set off by', what, hit ? '(on the player)' : '');
    const cells = [...S0].map((i) => [i % z.w, (i / z.w) | 0]);
    W.fx.add(z, { life: 0.9, layer: 'air', draw(pen, t, q) { for (const [x, y] of cells) if (W.fx.hash(x, y, 4) > q * 0.95) W.fx.fire(pen, x, y, t + W.fx.hash(x, y, 2), 1 - q); } }); W.fx.shake(z, 7, 0.6);
    z.float(C[0].fx, C[0].fy, 'WHUMP', '#ffb040', 1.1);
    for (const l of burning(z)) if (S0.has(at(z, l.x, l.y))) K.lightLamp(l, false);
    for (const e of z.entities.slice()) if (e.enemy === 'firedog' && S0.has(at(z, e.x, e.y))) heat(e, z, O.DOG.warmFor);
    if (hit) {
      const out = douse(z); W.hurtPlayer(Math.ceil(G.stats().maxHp * GAS.bang * (G.hasAbility('heatproof') ? 0.5 : 1)), 'fire damp');
      const down = GAS.down * G.knockScale(); if (down > 0) { W.cd.move = Math.max(W.cd.move, down); W.cd.attack = Math.max(W.cd.attack, down); }
      W.log((what === 'the flash' ? 'The flash sets the air on fire all round you' : 'The air catches fire all round you') + (down > 0 ? ' and puts you on your back.' : ', but you keep your feet.') + (jets ? ' When it clears, every jet in the room is out.' : ''), 'c-bad'); if (out) W.log('Your lamp has gone out as well. C lights it again, but not in here until the air has cleared.', 'c-bad');
    } else W.log('The whole room goes up with a WHUMP.' + (jets ? ' It has blown out every jet that was burning in it.' : ''), 'c-bad');
    W.logOnce('old:fast', 'The bang has shaken the coal, and the cracks are hissing twice as fast.', 'c-bad');
  }
  function gasFrame(z, dt) {
    const p = z.player, here = roomOf(p.x, p.y), F = flames(z); let thickHere = 0;
    for (const k in z._rooms) {
      const r = z._rooms[k]; if (lit(k)) continue; if (r.boost > 0) r.boost -= dt; const C = cracksIn(z, k);
      if (here === k) { r.away = 0; if (!r.on) { r.on = true; for (const c of C) c.age = 0; console.log('[old] room', k, 'starts to breathe'); } }
      else if (r.on && (r.away += dt) > 3) {   // nobody walking on it: the coal stops shifting and the draught in the passage clears the room
        r.on = false; if (C.some((c) => c.jet)) { for (const c of C) if (c.jet) setJet(z, c, false); W.log('Behind you the blue flames sink and go out. They\'d have stayed in if every crack in the room had been lit.', 'c-bad'); }
      }
      if (!r.on) continue;
      for (const c of C) if (!c.jet) c.age += dt * (r.boost > 0 ? 2 : 1);
      const all = F.concat(C.filter((c) => c.jet).map((c) => ({ x: c.fx, y: c.fy, jet: true })));
      for (const c of C) { if (c.jet) continue; const f = all.find((q) => strike(z, c, q, q.jet ? 'a jet' : q.hand ? 'the lamp in your hand' : 'a lamp')); if (lit(k) || (f && !r.on)) break; if (f && !c.jet) break;
        const q = cloudOf(z, c), d = c.dist.get(at(z, p.x, p.y)); if (q.thick && d !== undefined && d <= q.r) thickHere++; if (q.k > 0.75 && !c.warned && here === k) { c.warned = true; z.float(c.fx, c.fy, 'SSSSS', '#ff9a5a', 1); } if (q.k < 0.5) c.warned = false; }
    }
    // thick, with nothing burning in it: it chokes you
    if (thickHere) { z._choke = (z._choke || 0) + dt; if (z._choke > GAS.chokeEvery) { z._choke = 0; z._chokeN = (z._chokeN || 0) + 1; W.hurtPlayer(Math.ceil(G.stats().maxHp * (GAS.choke + GAS.chokeGrow * (z._chokeN - 1))), 'fire damp'); W.logOnce('old:choke', 'It\'s too thick to breathe. Get out into the passage and let the room clear.', 'c-bad'); } } else z._chokeN = 0;
  }
  // a spark lights a crack or a room as well as a lamp does, and so does what there is of a flash
  G.on('projectile', (p, z) => { if (z.id !== ZID || !p.fromPlayer || p.name !== 'a spark') return; for (const c of z._cracks) if (strike(z, c, p, 'a spark')) { p.stop = true; return; } });
  G.on('flash', (z) => { if (!z || z.id !== ZID || !z.flash) return; for (const c of z._cracks) if (strike(z, c, { x: z.player.x, y: z.player.y }, 'the flash')) return; });

  // ---------------------------------------------------------------- still air, and the four doors
  const settled = () => !!(hs().posts.e1 && hs().posts.e1.won);   // the ore post draws a wind of its own through all of it
  // how much still air there is at a cell: it slides in and out of a chamber from one side
  function stillAt(z, x, y) { if (!inR(O.DIP, x, y) || !z._part) return false; const n = z._part[at(z, x, y)]; if (n < 0) return false; const a = z._air[n]; return a.k > 0 && (a.k >= 1 || (x * 7 + y * 3) % 17 / 17 < a.k * 1.3 - 0.3 * W.fx.hash(x, y, 1)); }
  function airGoes(z) { const S0 = settled() ? null : O.fresh(z._open); z._way = O.wind(z._open); for (const n in z._air) z._air[n].to = S0 && !S0.has(+n) ? 1 : 0; }
  function hang(z, k) {   // doors: shut across the gallery, or folded away
    const e = z.find('old_door' + k), q = O.link(O.DOORS[k][0], O.DOORS[k][1]).door, on = z._open[k]; e.solid = !on; e.hidden = on; for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) setTile(z, x, y, on ? ':' : 'D'); z._ways = null; z.invalidate();
  }
  function pull(k, z) {
    if (settled()) return W.log('The door is wedged open. The post draws so hard now that you couldn\'t shut it.', 'muted'); const q = O.link(O.DOORS[k][0], O.DOORS[k][1]).door, body = (c) => c.x >= q.x - 1 && c.x <= q.x + q.w && c.y >= q.y && c.y < q.y + q.h;
    if (z._open[k]) { if (body(z.player)) return W.log('You\'re standing in it.', 'muted'); if (z.entities.some((e) => e.kind === 'enemy' && !e.dead && W.spriteCells(e).some(body))) return W.log('There\'s something in the doorway.', 'muted'); for (const l of K.lamps(z)) if (body(l)) z.remove(l); }
    z._open[k] = !z._open[k]; hang(z, k); const old = z._way.join(); airGoes(z); z.float(z.player.x, z.player.y - 1, z._open[k] ? 'creeeak' : 'thud', '#c8a870', 0.8);
    console.log('[old] door', k, z._open[k] ? 'open' : 'shut', 'wind', z._way.join('>') || 'none');
    if (!z._way.length) W.log('The fan strains, and nothing moves. There\'s no way left open between it and the chimney.', 'c-bad'); else if (old !== z._way.join()) W.log('The wind changes. You can see the dust in it go another way.', 'c-acc'); else W.log('The door ' + (z._open[k] ? 'opens' : 'shuts') + ', and the wind takes no notice.', 'muted');
  }
  function airFrame(z, dt) {
    for (const n in z._air) { const a = z._air[n]; if (a.k < a.to) a.k = Math.min(1, a.k + dt / S.slide); else if (a.k > a.to) a.k = Math.max(0, a.k - dt / S.slide); }
    if (!settled()) for (const l of burning(z)) if (stillAt(z, l.x, l.y)) { K.lightLamp(l, false); z.float(l.x, l.y, 'fff', '#9aa0a8', 0.8); W.logOnce('old:lampout', 'The grey air slides over your lamp, and it goes out without a sound.', 'c-bad'); }
    const p = z.player; if (settled() || !stillAt(z, p.x, p.y)) { if (z._breath < S.breath) z._breath = Math.min(S.breath, z._breath + dt * 3); z._gasp = 0; return; }
    if (douse(z)) W.logOnce('old:handout', 'The lamp in your hand goes out. There\'s nothing in this air to burn, and nothing to breathe either.', 'c-bad');
    if ((z._breath -= dt) > 0) return; z._breath = 0; z._gaspT = (z._gaspT || 0) + dt; if (z._gaspT < S.every) return; z._gaspT = 0; z._gasp = (z._gasp || 0) + 1;
    W.logOnce('old:gasp', 'You can\'t hold your breath any longer.', 'c-bad'); W.hurtPlayer(Math.ceil(G.stats().maxHp * (S.hurt + S.grow * (z._gasp - 1))), 'the still air');
  }

  // ---------------------------------------------------------------- the knocking
  const WALK = { x: 17, y: 10.6 }, inHall = (x, y) => x >= 45 && x <= 124 && y >= 5 && y <= 19;
  const secs = (p, b) => Math.max(Math.abs(p.x - b[0]) / WALK.x, 0) + Math.abs(p.y - b[1]) / WALK.y;
  const whereabouts = (p, b) => { const h = Math.abs(b[0] - p.x) < 9 ? '' : b[0] < p.x ? 'to the left' : 'to the right'; return b === O.LAST ? 'from behind the wall by the way you came in' : b[0] === 44 || b[0] === 125 ? 'from the end wall ' + h : 'from the ' + (b[1] < 10 ? 'top' : 'bottom') + ' wall' + (h ? ', ' + h : ', close by'); };
  const FOUND = [
    ['Something behind the boards says "Oh!" and runs. It has left two good lumps of ironstone.', () => G.give('ironstone', 2)],
    ['A very small voice says a very rude word, and there\'s the sound of boots. They\'ve left their dinner money behind.', () => G.gain(2500)],
    ['There they are. You see three small lamps going away down a hole no wider than your arm, and somebody is still laughing. They\'ve left three lumps of ironstone.', () => G.give('ironstone', 3)],
    ['"How does it KEEP doing that?" says somebody behind the wall. This time it\'s a whole barrow of ironstone, four lumps, with the handles still warm.', () => G.give('ironstone', 4)],
    ['Nobody runs. There\'s some whispering, and then a tin is pushed out through the gap in the boards. It\'s full of fireflies.', () => G.gain(5000)],
  ];
  function knock(z) {
    const n = hs().knocks || 0, p = z.player, N = z._knock; if (n > O.ROUNDS.length) return; const last = n === O.ROUNDS.length;
    if (last) { N.at = [O.LAST]; N.left = 1e9; N.real = O.LAST; }
    else {
      const R = O.ROUNDS[n], far = O.BOARDS.filter((b) => b !== N.real && Math.abs(b[0] - p.x) >= 20 && Math.abs(b[0] - p.x) <= 62), pick = () => far.splice(Math.floor(Math.random() * far.length), 1)[0];
      N.real = pick(); N.at = [N.real]; if (R.n > 1) { const other = far.filter((b) => (b[0] - p.x) * (N.real[0] - p.x) < 0)[0] || pick(); if (other) N.at.push(other); }
      N.left = secs(p, N.real) + R.more + (R.n > 1 ? 0.8 : 0);
    }
    N.t = 0; const two = N.at.length > 1; W.log(two ? 'Knock, knock, knock, in two places at once. One of them has only just stopped, and dust is still coming off that wall.' : 'Knock, knock, knock, ' + whereabouts(p, N.real) + '.', 'c-acc');
    for (const b of N.at) z.float(b[0], b[1] + (b[1] < 10 ? 1 : -1), 'tok tok tok', '#e8d8b0', 1.2); console.log('[old] knock', n, 'at', N.real.join(), 'for', N.left.toFixed(1));
  }
  function knockFrame(z, dt) {
    const N = z._knock, p = z.player, n = hs().knocks || 0; if (n > O.ROUNDS.length) return;
    if (n === O.ROUNDS.length) { if (!N.at.length && (N.wait -= dt) <= 0) knock(z); return; }
    if (!inHall(p.x, p.y)) { if (N.at.length) { N.at = []; } N.wait = Math.max(N.wait, 1.5); return; }
    if (N.at.length) { N.t += dt; if ((N.left -= dt) <= 0) miss(z, 'late'); } else if ((N.wait -= dt) <= 0) knock(z);
  }
  function miss(z, why) { const N = z._knock; N.at = []; N.wait = 2; z.float(z.player.x, z.player.y - 2, 'tee hee', '#e8d8b0', 1); W.log(why === 'late' ? 'There\'s some giggling, and small boots running off behind the wall.' : 'You knock. There\'s nobody behind this one, and a good deal of giggling from somewhere else.', 'muted'); }
  function board(e, z) {
    const N = z._knock, n = hs().knocks || 0, b = e.b; if (n > O.ROUNDS.length) return W.log('You knock. After a moment somebody knocks back, politely, twice.', 'muted');
    if (!N.at.length) return W.log('Boards nailed over a hole in the wall. You knock, and there\'s no answer.', 'muted'); if (N.real !== b) return miss(z, 'wrong');
    N.at = []; N.wait = 2.6; hs().knocks = n + 1; console.log('[old] found the knockers, round', n);
    W.fx.bits(z, b[0], b[1] + (b[1] < 10 ? 1 : -1), { n: 16, glyphs: '.,:', colors: ['#b0a080', '#8a7a60'], speed: 10, life: 0.8 });
    if (n < O.ROUNDS.length) { W.log(FOUND[n][0], 'c-good'); FOUND[n][1](); }
    else { W.log('You knock on the boards by the way in. A very small door opens in the wall, a very small hat comes out of it on the end of a stick, and the door shuts.', 'c-ff'); W.log('There\'s no more giggling after that. Now and then there\'s singing.', 'c-good'); G.give('smallhat'); G.findSecret('works_knockers'); }
    G.save();
  }
  G.registerEntityKind('kboard', { layer: 1, remember: true, verb: () => 'knock on', defaults: { solid: true, glyph: '▤', color: '#8a7050', name: 'some boards', desc: 'Boards nailed over a hole in the wall.' }, onBump: board });
  G.registerItem({ id: 'smallhat', name: 'a very small hat', slot: 'head', stats: { hp: 20, def: 1 }, color: '#c86a4a', desc: 'A miner\'s hat, made with great care for somebody about a foot high. It sits on the very top of your head and it won\'t come off, whatever you do.' });
  G.registerSecret('works_knockers', 'the last knock');

  // ---------------------------------------------------------------- firedogs
  const DG = O.DOG, FLIP = (r) => Array.from(r).reverse().map((c) => ({ '╔': '╗', '╗': '╔', '╨': '╨', '/': '\\', '\\': '/', '<': '>', '>': '<' }[c] || c)).join('');
  const DOGS = { cold: ['╔══╤°', '╨  ╨ '], lie: ['╒══╤°', '╧══╧ '], warm: ['╔══╤ö', '/\\ /\\'], bite: ['╔══╤<', '/\\ /\\'], brittle: ['╓─ ╥°', '╨  ╨ '] };
  const dogPose = (e, k) => { const key = k + (e.face < 0 ? 'L' : ''), s = DOGS[key] || (DOGS[key] = DOGS[k].map(FLIP)); if (e.sprite !== s) e.sprite = s; };
  const told = (e, z, key, msg, cls) => { const p = z.player; if (Math.hypot(e.x - p.x, (e.y - p.y) * 1.6) < DG.see && z.canSee(e.x, e.y)) W.logOnce(key, msg, cls); };   // only about a dog you can see
  const heat = (e, z, secs0) => { if (e.crisp > 0) return; if (!(e.warm > 0)) { z.float(e.x, e.y - 1, 'grrr', '#ff9a5a', 0.8); told(e, z, 'old:warm', 'The iron goes red, and then it gets up. It\'s soft now, and it isn\'t slow any more.', 'c-bad'); console.log('[old] firedog', e.id, 'warm'); } e.warm = secs0; e.light = glow(4, '#ff7a3a', 0.9, 0.2); e.color = '#ff8a4a'; e._rgb = W.rgb(e.color); };
  const chill = (e, z) => { if (!(e.warm > 0)) return; e.warm = 0; e.crisp = DG.brittle; e.light = null; e.color = '#d8e0e8'; e._rgb = W.rgb(e.color); z.float(e.x, e.y - 1, 'tsssk', '#d8e8f0', 0.9); told(e, z, 'old:chill', 'It goes from red to grey in a moment, and a crack runs right across it.', 'c-good'); console.log('[old] firedog', e.id, 'chilled'); };
  const cool = (e) => { e.warm = 0; e.crisp = 0; e.light = null; e.color = '#7a7a84'; e._rgb = W.rgb(e.color); };
  OLD.heat = heat;
  function dogAI(e, z, dt) {
    const p = z.player; e.think = (e.think || 0) - dt; e.stun = 0;
    if (!e.face) e.face = 1;
    if (stillAt(z, e.x, e.y)) chill(e, z);
    if (e.crisp > 0) { dogPose(e, 'brittle'); e.engaged = false; if ((e.crisp -= dt) <= 0) cool(e); return; }
    const fires = z._fires || [], near = fires.find((f) => Math.abs(f.x - e.x) <= f.r + 2 && Math.abs(f.y - e.y) <= Math.max(2, f.r / 2));
    if (near) { e.hot = (e.hot || 0) + dt; if (e.warm > 0) { if (near.big) e.warm = DG.warmFor; } else if (e.hot > DG.warmIn) heat(e, z, DG.warmFor); } else e.hot = 0;
    if (e.warm > 0) {
      if ((e.warm -= dt) <= 0) { cool(e); told(e, z, 'old:cools', 'It slows down and goes dark. When it\'s cold it\'s as hard as the floor.', 'muted'); return; }
      const d = Math.hypot(p.x - e.x, (p.y - e.y) * 1.6); e.speed = DG.run * 2; e.engaged = d < DG.see && (e.engaged || z.canSee(e.x, e.y)); if (p.x !== e.x) e.face = Math.sign(p.x - e.x); dogPose(e, e.lunge > 0 ? 'bite' : 'warm'); if (e.engaged) return W.ai.chase(e, z); return W.ai.wander(e, z, 0.5);
    }
    e.engaged = false; e.speed = DG.creep * 2;
    if (near) { dogPose(e, 'lie'); return; } dogPose(e, 'cold');
    if (e.think <= 0 || !e.goal) { e.think = 0.6; e.goal = fires.filter((f) => Math.hypot(f.x - e.x, (f.y - e.y) * 1.6) <= DG.see).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0] || null; }
    if (e.goal) { if (e.goal.x !== e.x) e.face = Math.sign(e.goal.x - e.x); K.walkTo(e, z, e.goal); } else W.ai.wander(e, z, 0.15);
  }
  G.registerEnemy({
    id: 'firedog', name: 'firedog', glyph: 'd', color: '#7a7a84', hp: DG.hp, atk: DG.bite, def: 0, attackSpeed: 1 / DG.every, speed: DG.creep, sight: 0, dayOk: true, sprite: DOGS.cold, spriteAnchor: { x: 2, y: 0 }, footprint: true, footprintBox: true, spriteWhole: true,
    drops: { fireflies: [120, 180], items: [{ id: 'ironstone', chance: 0.5 }] }, deathText: 'The firedog comes apart into three pieces of iron, and none of them moves.',
    desc: 'One of the iron dogs that used to sit on either side of a big hearth, holding up the logs. The hearth has been out a long time.',
    spriteColor: (ch, i, j, e) => (ch === '°' || ch === 'ö' ? (e.warm > 0 ? '#ffe08a' : '#b0b0bc') : null), ai: dogAI,
    onDamage(e, amount, opts, z) {
      if (e.crisp > 0) { z.float(e.x, e.y - 1, 'CRACK', '#ffffff', 1); return e.hp + 1; }
      if (e.warm > 0) { if (opts.src === 'melee' && G.hasAbility('puff')) chill(e, z); return amount; }
      z.float(e.x, e.y - 1, 'tang', '#b0b0bc', 0.6); W.logOnce('old:cold', 'Your blow rings off it. It\'s cold iron, and it\'s as hard as the floor.', 'muted'); return amount * DG.cold;
    },
    onFlash(e) { e.stun = 0; return undefined; },
  });
  const fires = (z) => flames(z).map((f) => ({ x: f.x, y: f.y, r: 2 })).concat(z.entities.filter((e) => e.jet || (e.kind === 'wpost' && e.worksLit)).map((e) => ({ x: e.x, y: e.y, r: 4, big: true })));

  // ---------------------------------------------------------------- what the air looks like
  const picture = (z) => {
    const quiet = () => { const p = z.player; return !(Object.values(z._rooms).some((r) => r.on) || p.x > 96 || (p.y < 24 && z._knock.at.length)); };
    W.fx.add(z, { life: 1e9, layer: 'ground', still: quiet, draw(pen, t, k, zz) {
      const p = zz.player;
      for (const c of zz._cracks) {   // fire damp
        if (c.jet || lit(c.room) || Math.abs(c.fx - p.x) > 60 || Math.abs(c.fy - p.y) > 28) continue; const on = zz._rooms[c.room].on, q = on ? cloudOf(zz, c) : { r: 1.4, k: 0, thick: false }, b = W.fx.beat(t, 5), red = Math.max(0, q.k - 0.7) / 0.3, col = [232 + 23 * red, 208 - 90 * red, 112 - 50 * red];
        for (const m of c.cells) { if (m.d > q.r) break; const h0 = W.fx.hash(m.x, m.y, b + Math.floor(W.fx.hash(m.x, m.y, 3) * 9)); if (q.k > 0.3) pen.glow(m.x, m.y, col, 0.05 + 0.12 * q.k); if (h0 < 0.14 + 0.5 * q.k) pen.put(m.x, m.y, q.thick ? '~≈~'[Math.floor(h0 * 90) % 3] : '\'˙~·'[Math.floor(h0 * 90) % 4], col); }
      }
      if (p.x > 60 && !settled()) for (const m of zz._dip) if (stillAt(zz, m.x, m.y)) pen.put(m.x, m.y, W.fx.hash(m.x, m.y, 6) < 0.3 ? '▁' : '_', [116, 122, 132], [44, 48, 54]);   // still air
    } });
    W.fx.add(z, { life: 1e9, layer: 'air', still: quiet, draw(pen, t, k, zz) {
      const p = zz.player, way = settled() ? O.wind([true, true, true, true]) : zz._way;
      if (p.x > 60 && way.length > 1) for (let n = 0; n + 1 < way.length; n++) {   // the wind: dust along the way it takes
        const a = O.mid(way[n]), b = O.mid(way[n + 1]), dx = b.x - a.x, dy = b.y - a.y, h = Math.abs(dx) > Math.abs(dy);
        for (let i = 0; i < 11; i++) { const s = (W.fx.hash(i, n, 7) + t * (h ? 0.9 : 1)) % 1, w = (W.fx.hash(i, n, 3) - 0.5) * (h ? 1.9 : 3.4); for (let q = 0; q < (h ? 3 : 1); q++) pen.put(a.x + dx * s + (h ? -q * Math.sign(dx) : w), a.y + dy * s + (h ? w : 0), h ? '-' : '¦', [206 - q * 40, 196 - q * 40, 164 - q * 30]); }
      }
      for (const b of zz._knock.at) if (b === zz._knock.real || zz._knock.t < 0.9) { const d = b[1] < 10 || b === O.LAST ? 1 : -1; for (let i = 0; i < 16; i++) { const s = (W.fx.hash(i, b[0], 2) + t * 1.4) % 1; pen.put(b[0] + (W.fx.hash(i, 4, 1) - 0.5) * 8, b[1] + (d > 0 ? 1 + s * 4 : -4 + s * 3), '.,:'[i % 3], [200, 180, 140]); } for (let a = -5; a <= 5; a++) for (let c = 1; c <= 4; c++) pen.glow(b[0] + a, b[1] + c * d, [200, 170, 110], 0.3); }
      for (const c of zz._cracks) if (c.jet) { const dx = Math.sign(c.fx - c.x), dy = Math.sign(c.fy - c.y), fl = W.fx.beat(t + c.fx, 9); for (let q = 0; q < 2; q++) pen.put(c.fx + dx * q, c.fy + dy * q, (dx ? '-~' : '"\'')[(fl + q) % 2], q ? [110, 150, 255] : [200, 225, 255]); }
    } });
  };

  // ---------------------------------------------------------------- the ore post, the gate
  DARK.talk.e1 = (e, z) => {
    const h = hs(), P = T.POSTS.e1, q = h.posts.e1, up = { label: 'go back up to the hall', fn: () => G.hall.enter('hatch') }, leave = { label: 'leave it', fn() {} };
    if (q) return G.ui.say(P.name, q.on ? 'It\'s burning ' + G.fmt(H.postLight(h, 'e1')) + ' light a minute, and ' + G.fmt(H.postSends(h, 'e1')) + ' ore a minute goes up the pipe to the works. Every so often it puts a good lump aside for you in the box by the hatch.' : 'It\'s dark. You can light it again from here or from the order book.',
      [q.on ? { label: 'put it out', fn: () => { H.setPost(h, 'e1', false); DARK.sync(z); } } : { label: 'light it (' + G.fmt(P.light) + ' light a minute)', fn: () => { if (!H.setPost(h, 'e1', true).ok) W.log('There aren\'t enough candles on the shelf to start it.', 'c-bad'); DARK.sync(z); } }, up, leave]);
    if (stillAt(z, z.player.x, z.player.y)) return W.log('A lamp post with an iron hopper under it. The air round it is dead, and nothing would burn there.', 'c-bad');
    const flame = DARK.handLit(z) || burning(z).some((l) => Math.abs(l.x - e.x) <= 5 && Math.abs(l.y - e.y) <= 3);
    G.ui.say(P.name, 'A lamp post with an iron hopper under it, and a pipe going up. Lit, it would send ' + G.fmt(P.sends) + ' ore a minute up to the works and burn ' + G.fmt(P.light) + ' light a minute.' + (flame ? ' There\'s good air round it, and you have a flame.' : ' There\'s good air round it, but you haven\'t got a flame. Press C to light the lamp in your hand.'),
      [{ label: 'light it', cls: flame && h.light >= H.toStart('e1') ? 'ffbtn' : 'cant', fn: () => {
        if (!flame) return W.log('You need something burning to light it with.', 'c-bad'); if (h.light < H.toStart('e1')) return W.log('It takes ' + G.fmt(H.toStart('e1')) + ' candles on the shelf to start it, and there are ' + G.fmt(Math.floor(h.light)) + '.', 'c-bad');
        H.winPost(h, 'e1'); G.save(); console.log('[old] the ore post is lit'); z._open = O.DOORS.map(() => true); O.DOORS.forEach((d, k) => hang(z, k)); airGoes(z); DARK.sync(z);
        W.log('The post catches and starts to draw. All four doors bang open at once, and the last of the grey air goes up the chimney.', 'c-good'); W.log('Up in the works, ore starts to arrive.', 'c-ff');
      } }, { label: 'not yet', fn() {} }]);
  };
  function gate(z) { const on = (hs().gasRooms || 0) >= 3, g = O.GATE; for (let x = g.x0; x <= g.x1; x++) setTile(z, x, g.y, on ? '.' : 'G'); z._ways = null; if (OLD.lamps) OLD.lamps(z); z.invalidate(); }

  // ---------------------------------------------------------------- the zone
  const TILE = (name, glyph, color, desc) => ({ tile: '_', name, glyph, color, desc });
  G.registerNote({ id: 'n_workings', cat: 'places', title: 'the old workings', text: () => 'Behind the iron door in the waterworks, where the works dug its own coal and cast its own machines.\n\nThere are two kinds of bad air. The **yellow** kind comes out of cracks in the coal. Lit while it\'s thin it burns quietly for good, and left until it\'s thick it goes up all at once. The **grey** kind lies in the low galleries, puts out every flame, and goes wherever the wind sends it' + (hs() && hs().posts.e1 ? ', or it did until the ore post was lit' : '') + '.\n\nThere are iron dogs down here looking for a fire to lie beside, and somebody very small behind the walls.' });
  const hooks = []; for (let r = 0; r < 2; r++) for (let n = 0; n < 5; n++) hooks.push([70 + n * 2, 36 + r * 3]);
  const tally = ['ABEL', 'TOM', 'WILL', 'BIG TOM', 'EDITH', 'SAUL', 'NED', 'JORY', 'PIP', 'THE CAT'];
  G.registerZone({
    id: ZID, name: 'the old workings', scale: 2, map: O.build(G.mapkit), ambient: 0.015, ambientColor: '#9a94a8', dayDark: true, music: 'lantern-works', spawn: { x: O.ENTRY.x, y: O.ENTRY.y }, entries: { door: { x: O.ENTRY.x, y: O.ENTRY.y } }, respawn: { zone: G.hall.ZID, x: 41, y: 15 }, lampKey,
    hudLine: (z) => { const p = z.player, k = roomOf(p.x, p.y); if (OLD.hud && OLD.hud(z)) return OLD.hud(z); if (stillAt(z, p.x, p.y) && !settled()) return ['breath', '■'.repeat(Math.ceil(z._breath / S.breath * 8)).padEnd(8, '·')]; if (k && k !== 't' && !lit(k) && z._handOut && DARK.inHand()) return ['your lamp', 'out. [c] lights it, once the air clears']; if (k && k !== 't' && !lit(k)) return [O.ROOMS[k].name, cracksIn(z, k).filter((c) => c.jet).length + ' of 3 lit']; return ['[c] lamp', z._handOut && DARK.inHand() ? 'light the one in your hand' : DARK.inHand() + ' in hand, ' + K.lamps(z).length + ' down']; },
    legend: {
      '#': { tile: '#', name: 'rock', color: ['#4a4650', '#423e48'], desc: 'Rock, with pick marks in it.' }, c: { tile: '#', name: 'a pillar of coal', glyph: '▓', color: ['#3a3844', '#32303c', '#444250'], desc: 'Coal, left standing to hold the roof up. Everything round it has been dug out.' },
      '.': TILE('trodden coal dust', '.', ['#56525e', '#4c4854'], 'Coal dust, trodden hard.'), f: TILE('flagstones', '.', ['#6a6670', '#5e5a66'], 'Flagstones. Somebody used to sweep them.'), i: TILE('an iron floor', '.', ['#6a6460', '#5e5854'], 'Iron plates, bolted down.'), ':': TILE('a doorway', '.', ['#8a7858', '#7a6a4c'], 'An air door, folded back.'),
      w: { tile: '#', opaque: false, name: 'a low wall', glyph: '▒', color: ['#3c3a46', '#36343f'], desc: 'The galleries are cut into the floor of one long cave, and the rock between them only comes up to your chin.' }, D: { tile: '#', opaque: false, name: 'an air door', glyph: '▓', color: '#a07a4a', desc: 'An air door, shut.' },
      '~': { tile: '#', opaque: false, solid: true, name: 'the trough', glyph: '~', color: ['#3f6a8a', '#37607e'], desc: 'Black water, waist deep, for putting hot iron in.' }, '%': TILE('wet iron', '.', ['#58606a', '#505862'], 'Iron plates, wet and rusty.'),
      s: TILE('a sand bed', ':', ['#b8a070', '#a89060'], 'Casting sand, raked into channels like the ribs of a pig.'), j: TILE('a line of burners', '¤', ['#6a7488', '#5e687c'], 'Burners let into the floor in a row. There\'s a valve at the end of it.'),
      r: TILE('rails', '=', ['#7a6a5a', '#6e6052'], 'Narrow rails, for tubs of coal. There\'s a much narrower pair between them.'), o: { tile: '#', name: 'a prop', glyph: '║', color: '#7a6448', desc: 'A pit prop as thick as you are.' }, G: { tile: '#', opaque: false, name: 'an iron gate', glyph: '╫', color: '#8a8078', desc: 'An iron gate on a chain.', onBump: () => W.log('An iron gate, hung on a chain that goes up into the roof. There\'s a dial beside it with a needle and three marks, and the needle is on ' + ['nothing', 'one', 'two', 'three'][Math.min(3, hs().gasRooms || 0)] + '. It smells of hot metal in there.', 'muted') },
    },
    entities: [
      { kind: 'exit', id: 'old_out', x: O.ENTRY.x, y: O.ENTRY.y - 2, glyph: '+', color: '#b07a40', name: 'the iron door', desc: 'The door back to the waterworks.', to: DARK.ZID, at: 'iron' },
      { kind: 'sign', id: 'old_sign', x: 78, y: 31, glyph: '¶', color: '#c8a870', name: 'a painted board', text: () => 'HOLLOWMERE WORKS, LOWER LEVEL\n\nWest: the pillars. Three rooms, three cracks to a room. LIGHT THEM THIN.\nEast: the doors. Ore post at the far corner. Mind the still air.\nSouth: the casting floor. The gate wants three rooms of gas.\nNorth: nobody works in the long gallery. IT IS ONLY THE TIMBERS.' + ((hs().knocks || 0) > O.ROUNDS.length ? '\n\nThe last line has been crossed out, very low down.' : '') },
      ...hooks.map(([x, y], n) => ({ kind: 'thing', id: 'old_hook' + n, x, y, solid: true, verb: null, glyph: tally[n] === 'JORY' ? '¬' : '¥', color: tally[n] === 'JORY' ? '#d8b070' : '#7a7068', name: tally[n] === 'JORY' ? 'an empty hook' : 'a coat on a hook', desc: tally[n] === 'JORY' ? 'A hook with a brass tally under it that says JORY. It\'s the only one with nothing on it, so that\'s one person who went home.' : 'A coat, a helmet and a brass tally that says ' + tally[n] + '. ' + (tally[n] === 'THE CAT' ? 'It\'s a very small coat.' : 'The coat has been darned at the elbow.') })),
      ...O.CRACKS.map(([k, x, y], n) => ({ kind: 'thing', id: 'old_crack' + n, x, y, solid: true, glyph: '¦', color: '#c8b860', name: 'a crack in the coal', verb: null, desc: 'A crack in the coal. It hisses.' })),
      ...O.DOORS.flatMap((d, k) => { const q = O.link(d[0], d[1]), g = q.door, side = q.h ? [[q.x0 + 1, q.y0 - 1], [q.x1 - 1, q.y0 - 1]] : [[q.x0 - 1, q.y0], [q.x0 - 1, q.y1]];
        return [{ kind: 'thing', id: 'old_door' + k, x: g.x, y: g.y, solid: true, footprint: true, spriteAnchor: { x: 0, y: 0 }, sprite: Array(g.h).fill((q.h ? '▐' : '▄').repeat(g.w)), color: '#a07a4a', name: 'an air door', verb: 'open', onBump: (e, z) => pull(k, z), desc: 'A wooden door the width of the gallery, with sacking nailed round the edge to keep the air from getting past.' },
          ...side.map(([x, y], n) => ({ kind: 'thing', id: 'old_chain' + k + n, x, y, solid: true, glyph: '&', color: '#e8c060', name: 'a door chain', verb: 'pull', light: { radius: 3.4, color: '#ffe08a', intensity: 0.8, flicker: 0.2 }, onBump: (e, z) => pull(k, z), desc: 'A chain that works the air door, from either side of it. A jar with one firefly in it hangs on the end, so you can find it when your lamp\'s out.' }))]; }),
      { kind: 'thing', id: 'old_fan', x: 136, y: 23, solid: true, glyph: '✳', color: '#c8d0d8', name: 'the fan', verb: null, light: { radius: 3, color: '#a0b8d0', intensity: 0.6 }, desc: 'A fan as tall as a house, in a hole in the wall. It has never stopped. The wind starts here.' },
      { kind: 'thing', id: 'old_chimney', x: 158, y: 23, solid: true, glyph: '∩', color: '#c8b8a0', name: 'the chimney', verb: null, light: { radius: 3, color: '#c0b090', intensity: 0.5 }, desc: 'A shaft going straight up. All the wind down here ends by going up it.' },
      { kind: 'sign', id: 'old_plan', x: 109, y: 33, glyph: '¶', color: '#c8a870', name: 'a plan of the doors', text: '   [ ]══[fan]═1═[up]\n    ║     ║      ║\n  you══[ ]═══3══[ ]\n    ║     ║      4\n   [ ]══[ ]══2══[ore]\n\nThe wind comes in at the fan and goes out up the chimney, and it takes the shortest way that\'s open. Still air lies wherever the wind doesn\'t go. The doors are 1, 2, 3 and 4.' },
      ...[[62, 11], [101, 12]].map(([x, y], n) => ({ kind: 'thing', id: 'old_tub' + n, x, y, solid: true, verb: null, footprint: true, spriteAnchor: { x: 2, y: 1 }, sprite: ['\\▒▒▒/', ' o o '], color: '#8a7a6a', name: 'a coal tub', desc: n ? 'A coal tub on the rails. There\'s a very small tub in front of it, hitched on with string.' : 'A coal tub, still full.' })),
      { kind: 'wpost', id: 'post_e1', post: 'e1', x: D.POSTS.e1.x, y: D.POSTS.e1.y }, ...O.BOARDS.concat([O.LAST]).map((b, n) => ({ kind: 'kboard', id: 'old_board' + n, x: b[0], y: b[1], b })),
      ...O.DOGS.map(([k, x, y], n) => ({ kind: 'enemy', enemy: 'firedog', id: 'old_dog' + n, x, y, leash: 8 })),
    ],
    adrift: (z, x, y) => (z._part && z._part[at(z, x, y)] >= 0 ? true : null),   // loading a save puts the four doors back as they began, and shut in behind them you still have a chain on your side
    onEnter(z) {
      const h = hs(); G.discover('n_workings'); if ((h.gasRooms || 0) > Object.keys(h.gasLit || {}).length) { h.gasLit = {}; for (const k of ['a', 'b', 'c'].slice(0, h.gasRooms)) h.gasLit[k] = true; }
      z._stand = null; z._handOut = false; DARK.reset(); z._breath = S.breath; z._rooms = { t: {}, a: {}, b: {}, c: {} }; for (const k in z._rooms) z._rooms[k] = { on: false, away: 0, boost: 0 };
      W.fx.clear(z); z._cracks = O.CRACKS.map(([room, x, y, fx, fy, fast], n) => ({ id: 'old_crack' + n, room, x, y, fx, fy, fast: !!fast, age: 0, jet: false, e: z.find('old_crack' + n) })); for (const c of z._cracks) { c.cells = reach(z, c); if (lit(c.room)) { setJet(z, c, true); settle(z, c); } }
      z._part = new Int8Array(z.w * z.h).fill(-1); z._dip = []; z._air = {}; for (let y = O.DIP.y0; y <= O.DIP.y1; y++) for (let x = O.DIP.x0; x <= O.DIP.x1; x++) { const n = O.partAt(x, y); if (n >= 0) { z._part[at(z, x, y)] = n; z._dip.push({ x, y }); z._air[n] = { k: 0, to: 0 }; } }
      z._open = O.DOORS.map((d) => settled() || d[2]); O.DOORS.forEach((d, k) => hang(z, k)); airGoes(z); for (const n in z._air) z._air[n].k = z._air[n].to; z._knock = { at: [], real: null, wait: 1.5, left: 0, t: 0 };
      gate(z); picture(z); if (OLD.wake) OLD.wake(z); DARK.sync(z); W.logOnce('old:first', 'Rows of coats hang on hooks, with nobody in them. It smells of struck matches.', 'muted'); console.log('[old] entered with', h.lamps, 'lamps; gas rooms', h.gasRooms || 0);
    },
    onFrame(z, dt) { DARK.cool(dt); if (z.dying) return; z._fires = fires(z); gasFrame(z, dt); airFrame(z, dt); knockFrame(z, dt); if (OLD.fight) OLD.fight(z, dt); },
  });
  Object.assign(OLD, { stillAt, burning, lit, gate });

  // ---------------------------------------------------------------- the iron door in the waterworks
  const V = G.data.zones[DARK.ZID], E = D.ENDS[0], door = V.entities.find((e) => e.id === 'dk_end0'); V.entries = Object.assign(V.entries || {}, { iron: { x: E.x + 2, y: E.y } });
  Object.assign(door, { verb: () => (hs().gulpGas ? 'go through' : 'read'), desc: () => (hs().gulpGas ? 'An iron door standing open, with a blue flame burning in the tap beside it.' : 'An iron door with a gas tap beside it.'), onBump: (e, z) => {
    if (z._stand) return; if (hs().gulpGas) { G.enterZone(ZID, O.ENTRY.x, O.ENTRY.y); return; }
    G.ui.say('an iron door', 'An iron door with a gas tap beside it. Somebody has chalked "NOT WITHOUT GAS" across the middle. ' + (hs().three ? 'The tap has started to tick, but there\'s nothing in it.\n\nThe pipe goes up through the roof and off to the west, towards the village well. Old Gulp lives at the bottom of that.' : 'There isn\'t any gas in the tap.'), [{ label: 'leave it', fn() {} }]);
  } });
})();
