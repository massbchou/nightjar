// THE HEDGE MAZE'S THREE TRIALS (docs/wiki/45-hedge-maze.md): the beetle bowl, the brood mother, the green. Each ends in a
// lit bowl (TWL.lightBowl, twilight-maze.js); all three open the archway. TWL.mazeTrials(z, m, OX) sets them up on entry,
// TWL.trialsFrame(z, dt) runs them.
(function () {
  const W = G.world, T = window.TWILIGHT_TUNING, H = T.HEDGE, Z = window.TWILIGHT_MAZE, TWL = G.twilight, L = TWL.life, BUG = 'gloambeetle', OX0 = 16, A = W.CELL_ASPECT;
  const lit = (z) => z.data.bowls || {};

  // ---------------------------------------------------------------- the beetle bowl: drive them in
  const ROOM = (n) => 'There\'s room in the bowl for ' + (n === 1 ? 'one more.' : ['', '', 'two', 'three'][n] + ' more.');
  TWL.bowlSays = (z) => (z.data.herd === 1 ? 'One small blue flame stands' : ['', '', 'Two', 'Three'][z.data.herd] + ' small blue flames stand') + ' in the bowl. ' + ROOM(H.herd.need - z.data.herd);
  const glow = (b, n) => { b.color = '#8ab0ff'; b._rgb = W.rgb(b.color); b.light = W.prepLight({ radius: 1.5 + n, color: '#8ab0ff', intensity: 0.9, flicker: 0.3 }); };
  TWL.herdIn = (e, z) => {
    const d = z.data; d.herd = (d.herd || 0) + 1; (d.beetles = d.beetles || {})[e.id] = G.state.playTime - (T.BEETLES.refill - H.herd.back); z.remove(e);   // another comes to its place soon
    const b = z.find('tw_bowl_b'), n = H.herd.need - d.herd; z.float(b.x, b.y - 1, '•', '#8ab0ff', 1.2); console.log('[maze] beetle in the bowl', d.herd);
    if (n <= 0) return TWL.lightBowl(z, 'b');
    glow(b, d.herd); W.log(['The beetle runs up the side of the bowl and jumps in, and a small blue flame pops up where it was.', 'Another beetle jumps in, and a second flame pops up beside the first.', 'A third beetle jumps in after them.'][d.herd - 1] + ' ' + ROOM(n), 'c-good');
  };

  // ---------------------------------------------------------------- the brood mother
  const B = H.brood, C = { x: Z.BROOD.x + OX0, y: Z.BROOD.y }, norm = (x, y) => Math.hypot((x - C.x) / Z.BROOD.rx, (y - C.y) / Z.BROOD.ry);
  const MUM = { up: ['  /\\_____/\\  ', ' / (" v ") \\ ', '/ /(#####)\\ \\', '| | \'---\' | |'], low: ['   _______   ', ' _/(" v ")\\_ ', '//((#####))\\\\', '^^  \'---\'  ^^'], hurt: [' \\ \\     / / ', '  \\(#####)/  ', '   (" x ")   ', '    \'---\'    '] };
  G.registerEntityKind('twseal', { layer: 2, verb: () => null, defaults: { glyph: '%', color: '#e0e8d8', solid: true, name: 'a curtain of web', desc: 'Web as thick as a blanket, pulled across the way out.' } });
  G.registerEntityKind('twfloorweb', { layer: 1, verb: () => null, defaults: { glyph: '%', color: '#c8d0bc', solid: false, name: 'a sticky patch', desc: 'A sticky patch of web on the grass.' },
    onTick(e, dt, z) { if ((e.life -= dt) <= 0) z.remove(e); },
    onStep(e, z) { if (e.used || W.status.has('held')) return; for (const o of z.entities.slice()) if (o.kind === 'twfloorweb' && o.lot === e.lot) z.remove(o); const m = z.find('tw_brood'); if (m) W.grab(m, { hold: B.hold, attack: 'any', name: 'the web' }); } });
  G.registerEnemy({ id: 'twsac', dayOk: true, spriteWhole: true, noSting: true, name: 'egg sac', glyph: 'o', color: '#e8e8d0', hp: B.sac, atk: 0, def: 0, speed: 0, sight: 12, drops: {}, desc: 'An egg sac about the size of a pumpkin, with a lot of wriggling going on inside it.', deathText: 'The egg sac splits, and nothing gets out.',
    onFlash: (e) => { e.stun = 0; }, onDamage: (e, n, o) => (L.byHand(o) ? n : n * H.spell),
    ai: (e, z, dt) => { e.engaged = true; e.t = (e.t || 0) + dt; if (e.t < B.hatch) return; z.remove(e); for (let k = 0; k < 3; k++) { const c = L.ground(z, { x: 0, y: 0 }, e.x + (k - 1) * 4, e.y + 1); const l = z.spawn({ kind: 'enemy', enemy: 'twling', id: 'tw_brling' + (z.mz.n = (z.mz.n || 0) + 1), nest: 'brood', x: c.x, y: c.y }); if (l) l.hp = l.maxHp = B.ling.hp; } W.log('The egg sac bursts, and the spiderlings come out running.', 'c-bad'); } });
  const spot = (z, k) => { const a = Math.atan2((z.player.y - C.y) * A, z.player.x - C.x) + Math.PI + (k ? 1 : -1) * 0.7; return L.ground(z, { x: 0, y: 0 }, Math.round(C.x + Math.cos(a) * 13), Math.round(C.y + Math.sin(a) * 4)); };
  const st = (e, s) => { e.st = s; e.t = 0; e.helpless = s === 'dazed' ? 'dazed' : null; };
  // the ground her feet can stand on: her body stays inside the room
  const inRoom = (c) => { const n = Math.hypot((c.x - C.x) / (Z.BROOD.rx - 6), (c.y - C.y) / (Z.BROOD.ry - 2)); return n <= 1 ? c : { x: Math.round(C.x + (c.x - C.x) / n), y: Math.round(C.y + (c.y - C.y) / n) }; };
  G.registerEnemy({ id: 'twbrood', dayOk: true, boss: true, spriteWhole: true, noSting: true, name: 'brood mother', glyph: 'W', color: '#a8c878', hp: B.hp, atk: 0, def: B.def, speed: 1, sight: 14, drops: { fireflies: B.ff, items: [{ id: BUG, q: B.beetles }] },
    desc: 'An enormous hedge spider, badly in need of a trim. She fills the whole end of the room.', deathText: 'The brood mother folds her legs up one at a time and turns back into a hedge.',
    onFlash: (e) => { e.stun = 0; },
    // from outside the room nothing reaches her while she sleeps
    onDamage: (e, n, o) => { if (e.st === 'up') return 0; if (e.st === 'sleep') { if (norm(W.zone.player.x, W.zone.player.y) > 1.04) return 0; wake(e, W.zone); } return (L.byHand(o) ? n : n * H.spell) * (e.st === 'dazed' ? B.open : 1); },
    onDeath(e, z) { for (const o of z.entities.slice()) if (o.kind === 'twseal' || o.kind === 'twfloorweb' || o.enemy === 'twsac' || (o.enemy === 'twling' && o.nest === 'brood')) z.remove(o); shears(z, 'A long, bright pair of shears drops out of the web over your head. There\'s a leaf stamped on each blade.'); },
    ai: motherAi });
  function shears(z, text) { if (G.qty('twshears')) return; G.give('twshears', 1); W.log(text, 'c-good'); }
  function land(e, z, cells, dmg, src, o) { if (L.onYou(z, cells) && L.mayHit(z)) { const p = z.player; L.hurt(dmg, src, e, Object.assign({ knock: { dx: Math.sign(p.x - C.x) * -1 || 1, dy: 0, n: 1 } }, o || {})); return true; } return false; }
  function wake(e, z) { st(e, 'wait'); seal(z); W.log('The whole end of the room gets up, and web comes down across the way out behind you.', 'c-bad'); e.eggs = B.eggs.slice(); e.upCd = 0; e.nip = 1; }
  function motherAi(e, z, dt) {
    const p = z.player, half = e.hp < e.maxHp / 2; e.t += dt; if (!e.st) st(e, 'sleep');
    L.pose(e, e.st === 'dazed' ? MUM.hurt : e.st === 'crouch' || e.st === 'sleep' ? MUM.low : MUM.up, 6, 2); e.hidden = e.st === 'up'; e.solid = e.st !== 'up';
    if (e.st === 'sleep') { e.engaged = false; if (norm(p.x, p.y) < 0.92 && e.t > 0.3) wake(e, z); return; }
    e.engaged = true; e.upCd -= dt; e.nip -= dt;
    // eggs, at B.eggs shares of her hp
    if (e.eggs && e.eggs.length && e.hp / e.maxHp <= e.eggs[0]) { e.eggs.shift(); const c = spot(z, e.eggs.length % 2); const s = z.spawn({ kind: 'enemy', enemy: 'twsac', id: 'tw_sac' + e.eggs.length, x: c.x, y: c.y }); if (s) L.pose(s, ['.oo.', '(__)'], 1, 1); W.log('The brood mother leaves an egg sac on the far side of the room, and it\'s already wriggling.', 'c-bad'); }
    if (e.st === 'wait') {
      if (L.gap(e, p) <= 1 && e.nip <= 0 && L.mayHit(z)) { L.hurt(B.bite, 'the brood mother', e); e.nip = B.biteEvery; }
      else if (L.sd(e, p) > 9) { const c = inRoom(p); if (!L.onYou(z, W.spriteCells(Object.assign({}, e, { x: Math.round((e.fx || e.x) + Math.sign(c.x - e.x)), y: e.y })))) L.crawl(e, dt, L.you() * B.pace, c); }
      if (e.t < e.gapT) return;
      if (half && e.upCd <= 0) { st(e, 'up'); e.n = 0; e.next = 0.5; z.float(e.x, e.y - 2, 'KRRRK', '#e8a060', 0.9); W.logOnce('twbrood:up', 'The brood mother climbs up into the web, where you can\'t see her.', 'c-bad'); return; }
      e.turn = (e.turn || 0) + 1;
      if (e.turn % 3 === 0) { st(e, 'web'); e.n = 0; z.float(e.x, e.y - 2, 'ptt', '#e0e8d8', 0.7); return; }
      const c = L.ahead(z, B.tell); e.aim = inRoom(c); e.cells = L.patch(z, e.aim, 6, 2); st(e, 'crouch'); z.float(e.x, e.y - 2, 'HSSS', '#e8a060', 0.7);
      z.telegraph(e.cells, B.tell, () => { if (e.dead || e.st !== 'crouch') return; const got = land(e, z, e.cells, B.pounce, 'the brood mother\'s pounce'); if (got) { let x = e.aim; for (const s of [9, -9, 12, -12]) { const q = inRoom({ x: p.x + s, y: e.aim.y }); if (!L.onYou(z, W.spriteCells(Object.assign({}, e, q)))) { x = q; break; } } L.put(e, x); st(e, 'wait'); e.gapT = 1.3; } else { L.put(e, e.aim); st(e, 'dazed'); e.for = B.stuck; W.logOnce('twbrood:stuck', 'The brood mother gets her feet stuck in the turf, and has to pull them out one by one.', 'c-acc'); } }, '#e8a060');
      return;
    }
    if (e.st === 'web') { if (e.t > e.n * 0.35 && e.n < 3) { const c = e.n ? { x: p.x + (e.n === 1 ? 6 : -6), y: p.y } : L.ahead(z, 0.8), cells = L.patch(z, c, 2, 1), lot = (z.mz.lot = (z.mz.lot || 0) + 1); e.n++; W.lob(z, e, c, 0.8, { cells, glyph: '%', color: '#e0e8d8', damage: 0, onLand: (zz, cs, on) => { if (e.dead) return; cs.forEach((q, i) => zz.spawn({ kind: 'twfloorweb', id: 'tw_fw' + lot + '_' + i, lot, life: B.webLife, x: q.x, y: q.y })); if (on) { const f = zz.find('tw_fw' + lot + '_0'); if (f) W.kinds.twfloorweb.onStep(f, zz); } } }); } if (e.t > 1.5) { st(e, 'wait'); e.gapT = 0.8; } return; }
    if (e.st === 'up') {   // three shadows after you, and then she's down and dizzy
      if ((e.next -= dt) > 0) return; if (e.n === 3) { L.put(e, inRoom(L.ground(z, e, e.aim.x, e.aim.y))); if (L.onYou(z, W.spriteCells(e))) L.put(e, inRoom({ x: p.x + (p.x > C.x ? -10 : 10), y: C.y })); e.upCd = B.upEvery; st(e, 'dazed'); e.for = B.dizzy; return; }
      e.n++; e.next = B.shadow + 0.15; const c = L.ahead(z, B.shadow), cells = L.patch(z, c, 5, 2); e.aim = c; z.telegraph(cells, B.shadow, () => { if (!e.dead) land(e, z, cells, B.drop, 'the brood mother, from above'); }, '#86a858', { style: 'shadow', full: true }); return;
    }
    if (e.st === 'dazed' && e.t > e.for) { st(e, 'wait'); e.gapT = 0.7; }
  }
  // web over every way in, once you're inside; it comes down when she does
  function seal(z) { for (let y = C.y - 12; y <= C.y + 12; y++) for (let x = C.x - 28; x <= C.x + 28; x++) if (L.open(z, x, y) && norm(x, y) > 1.04 && norm(x, y) <= 1.22 && !(z.player.x === x && z.player.y === y)) z.spawn({ kind: 'twseal', id: 'tw_seal' + x + '_' + y, x, y }); }

  // ---------------------------------------------------------------- the green
  const GR = Z.GREEN, GN = Z.GN, G0 = { x: GR.x + OX0 + 5, y: GR.y + 2 }, START = { x: GR.x + OX0 + 2, y: GR.y + 9 };
  const slabOf = (p) => { const x = Math.floor((p.x - G0.x) / GN.SX), y = Math.floor((p.y - G0.y) / GN.SY); return x >= 0 && y >= 0 && x < GN.W && y < GN.H ? { x, y } : null; };
  const cellOf = (q) => ({ x: G0.x + q[0] * GN.SX + 2, y: G0.y + q[1] * GN.SY + 1 });
  const FACE = { row: (d) => (d > 0 ? ['__ ', '||>'] : [' __', '<||']), col: (d) => (d > 0 ? ['[_]', ' v '] : [' ^ ', '[_]']), hunt: () => ['\\o/', '/"\\'] };
  const KIND = { row: ['a clipped goose', '#7ec88a', 'A clipped goose, looking along its own row and nowhere else.'], col: ['a clipped cat', '#a8c870', 'A clipped cat. It looks up and down, but never sideways.'], hunt: ['a clipped bear', '#d8a868', 'A clipped bear, looking straight at you.'] };
  G.registerEntityKind('twbeast', { layer: 3, verb: () => null, defaults: { solid: false, glyph: '&' }, init(e) { const k = KIND[e.k]; e.name = k[0]; e.color = k[1]; e.desc = k[2]; } });
  const board = () => { const s = G.zoneData('tw_back').seed || 1; return TWL._green && TWL._green.seed === s ? TWL._green : (TWL._green = Object.assign(Z.green(s), { seed: s })); };
  TWL.greenBoard = board;
  function show(z) { const b = board(), g = z.gr; g.st.forEach((q, i) => { const e = z.find('tw_beast' + i); if (!e) return; const c = cellOf(q); e.x = c.x; e.y = c.y; e.sprite = FACE[b.kinds[i]](q[2]); e.spriteAnchor = { x: 1, y: 1 }; e.spriteWhole = true; }); }
  function reset(z) { z.gr = { st: board().beasts.map((q) => q.slice()), at: null }; show(z); }
  function touched(z) {
    const p = z.player; L.hurt(H.green.touch, 'something clipped', null); if (z.dying) return; W.teleport(START.x, START.y); reset(z);
    W.log('One of the clipped animals picks you up by the collar and puts you back where you started.', 'c-bad'); console.log('[maze] green: touched');
  }
  function greenFrame(z) {
    const g = z.gr, p = z.player; if (!g || lit(z).s || z.dying) return; const s = slabOf(p);
    if (!s) { if (g.at && p.x < G0.x) reset(z); else if (g.at && p.x >= G0.x + GN.W * GN.SX) g.over = true; return; }
    if (g.over) return; if (g.at && s.x === g.at.x && s.y === g.at.y) return;
    const from = g.at || { x: -1, y: s.y };
    if (Math.max(Math.abs(s.x - from.x), Math.abs(s.y - from.y)) > 1 || (!g.at && s.x !== 0)) return touched(z);
    const st2 = Z.greenMove(board(), g.st, from, s); g.at = s; if (!st2) return touched(z); g.st = st2; show(z);
    W.logOnce('twgreen:move', 'You step on to the slab, and all the clipped animals move one slab too. They stop when you stop.', 'c-acc');
  }

  // ---------------------------------------------------------------- entry and frame
  TWL.mazeTrials = (z) => {
    const dead = z.data.dead || {}, p = z.player;
    if (!dead.tw_brood) { const e = z.spawn({ kind: 'enemy', enemy: 'twbrood', id: 'tw_brood', unique: true, x: C.x + 6, y: C.y + 1, gapT: 1 }); if (e) L.pose(e, MUM.low, 6, 2); if (norm(p.x, p.y) < 1.25) { const c = z.mz.out = TWL.mazeNow().door.n.out; W.teleport(c.x + OX0, c.y); } }
    else shears(z, 'The shears you left in the maze are hanging on the hedge by the way in.');
    const bn = z.find('tw_bowl_n'), bs = z.find('tw_bowl_s'), bb = z.find('tw_bowl_b');
    if (bn) bn.touch = () => (lit(z).n ? W.logOnce('twbowl:nlit', 'The bowl is burning.', 'c-ff') : z.find('tw_brood') ? W.logOnce('twbowl:nweb', 'The bowl is full of web.', 'muted') : TWL.lightBowl(z, 'n'));
    if (bs) bs.touch = () => (lit(z).s ? W.logOnce('twbowl:slit', 'The bowl is burning.', 'c-ff') : TWL.lightBowl(z, 's'));
    if (bb && z.data.herd && !lit(z).b) glow(bb, z.data.herd);
    if (bb) bb.touch = () => W.logOnce('twbowl:b' + (z.data.herd || 0) + !!lit(z).b, lit(z).b ? 'The bowl is burning.' : z.data.herd ? TWL.bowlSays(z) : 'The bowl is cold. The beetles carved round the rim are all walking in, but your own beetles just walk out again.', 'muted');
    if (slabOf(p)) W.teleport(START.x, START.y);
    board().kinds.forEach((k, i) => z.spawn({ kind: 'twbeast', id: 'tw_beast' + i, k, x: G0.x, y: G0.y })); reset(z);
  };
  TWL.trialsFrame = (z) => greenFrame(z);
  TWL.trials = { slabOf, cellOf, START, G0, norm, C };
})();
