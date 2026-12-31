// WHAT LIVES IN THE FAR CELLARS, and what a trip there pays (docs/wiki/78-lich-extension.md sections 6 and 6a). Servants, sleepers and false books are the tower's own
// (js/content/realm/lich-life.js, "THE FLAME" and "the kept"); what is different about them away from home is here: they sleep or work until they notice you, lose you when you
// take the stairs, take their turns, and fetch a flame off a stand. The pallbearers and the candle moth are cellars-bearers.js, the Chandler cellars-boss.js. Every number is in N.
//   FAR.turn.free(z), FAR.turn.take(z, secs)   one big blow at a time: ask before you start one, and say how long until it has landed
//   FAR.stand(z, x, y, id)   a candle stand with a loose flame; FAR.stands(z): all of them, L.has(e): is it lit
//   FAR.lostOne()            { who, name } of whoever the rescue is about, on this trip
(function () {
  const FAR = G.farground, W = G.world, L = G.lich, RL = G.realm, fx = W.fx, T = FAR.themes.cellars, F = L.flame, KEPT = L.KEPT, AS = W.CELL_ASPECT, dist = L.dist;
  const M = G.twilight.life, BUG = 'gloambeetle', raw = (how) => RL.T.raw('lich', how), hp = (how) => RL.T.hp('lich', how), cap = (t) => t[0].toUpperCase() + t.slice(1), num = G.numWord;
  const N = T.N = { level: 2.05, big: 0.8, boss: 0.6, rare: 1.12, step: 0.05, mark: { hp: 1.35, mul: 0.87 },   // level: hp and damage over the tower's; rare: the same in the rare places; step: more for each later boss you've beaten; big: the pallbearers' and the moth's share of the level, or four with a coffin do more than everybody else together; boss: the Chandler's share (cellars-boss.js was tuned by itself with the level at 1.35 and no modifiers; a trip has two)
    // how many cells off each notices you (e.sight): at work, asleep in a chair, a sleeper in the floor, a book, the porter. lose: seconds out of sight; hunt: how long one that was woken by a noise looks for you
    see: { work: 40, doze: 15, riser: 12, book: 27, porter: 44 }, stoop: 1.2, doze: 0.4, lose: 2.5, hunt: 14, turn: 0.2, path: 95,
    stand: { back: 40, from: 45, share: [0.2, 0.2, 0.34] },   // seconds until it burns again; how far a servant goes for one; how many places have one, by floor
    porter: { blows: 14, pace: 7.5, roam: 9, drop: 0.95, rest: 1.5, slide: 0.85, every: 4.5, long: 30 }, burn: 0.6,   // burn: what a flame you throw does to a sleeper or a book, of its health
    chance: { lichkept: 0.09, lichriser: 0.06, lichbook: 0.05, farbearer: 0.05, farmoth: 0.08 } };

  // ---------------------------------------------------------------- what a trip pays
  T.pay = { lichlinen: 3, lichwax: 3, [BUG]: 3, ff: 320000 }; T.payFor = { boss: { lichlinen: 5, lichwax: 5, ff: 160000 }, hunt: { lichlinen: 1, lichwax: 2 }, collect: { lichlinen: 1, lichwax: 1 }, rescue: { lichlinen: 2, lichwax: 3 } };
  T.heap = { lichlinen: '≈', lichwax: '●' }; T.extra = ['lichlinen', 'lichwax'];
  T.chest = (k, floor = 0) => { const s = (a, b) => (k - a) / (b - a), up = 1 + floor * 0.35; return k < 0.06 ? { lichlinen: 1 } : k < 0.2 ? { lichwax: 1 } : k < 0.4 ? { [BUG]: 1 + Math.floor(s(0.2, 0.4) * 2) } : k < 0.92 ? { ff: Math.round(up * (22000 + Math.round(s(0.4, 0.92) * 95) * 520)) } : { lichlinen: 1 + Math.floor(s(0.92, 1) * 2), lichwax: 2 + floor }; };
  T.level = (rare) => (rare ? N.rare : N.level) + N.step * ['knights', 'urghast', 'minotaur', 'hydra', 'yeti', 'queen', 'giant', 'dragon'].filter((k) => RL.dead(k)).length;
  T.boothCost = 90000; T.bootCost = 150000;

  T.jobs = { boss: 'Find the Chandler and kill it.', hunt: 'Kill three marked groups of creatures. Everything in a marked group has a light hanging over it.', collect: 'Take five candle ends. When you take one, its place goes dark and any sleepers there wake up.', rescue: 'Find whoever is lost down there and walk them to the way out.' };
  T.todo = { boss: 'Find the Chandler and kill it.', hunt: 'Find and kill three marked groups.', collect: 'Find and take five candle ends.', get rescue() { return 'Find ' + FAR.lostOne().name + '.'; }, get out() { return 'Walk ' + FAR.lostOne().name + ' to the way out.'; }, done: 'Walk back to where you came in. You keep it all once you\'re out.', doneOut: 'Go out through the way out. You keep it all once you\'re out.' };

  // ---------------------------------------------------------------- whose turn it is
  const turn = FAR.turn = { free: (z) => !(z.mz.bigT > 0), take: (z, s) => { z.mz.bigT = Math.max(z.mz.bigT || 0, s); } };
  const blowOf = (z, e) => (z.rlBlows || []).find((b) => !b.done && b.by === e), took = (z, e) => { const b = blowOf(z, e); if (b && b !== e.lastBlow) { e.lastBlow = b; turn.take(z, b.left() + N.turn); } };

  // ---------------------------------------------------------------- asleep, at work, awake
  const lv = (z, c) => FAR.floorAt(z, c), calm = (e) => { e.engaged = false; e.noticed = false; };
  const wake = (z, e, secs) => { e.awake = true; e.away = 0; e.hunt = z.t + (secs || 0); if (e.enemy === 'lichriser') { e.born = z.t; if (!L.taken(e, z)) L.riserGrab(e, z); } };
  const rest = (e) => { e.awake = false; calm(e); e.away = 0; e.hunt = 0; e.arm = null; e.home = { x: e.x, y: e.y }; if (e.enemy === 'lichriser') L.riserPose(e, 'hand'); };
  // true while it is after you. The engine has noticed you for it (e.engaged: its `sight`, your slippers, the noise you make with somebody in tow), or you've hit it
  function up(z, e, dt) {
    const p = z.player, other = lv(z, e) !== lv(z, p); if (!e.awake) { if (!e.engaged || other) { calm(e); return false; } wake(z, e); }
    if (other) { rest(e); return false; } const at = z.dmap[e.y * z.w + e.x], lost = z.los[e.y * z.w + e.x] !== 1 && (at < 0 || at > N.path); e.away = lost ? (e.away || 0) + dt : 0;
    if (e.away > N.lose && z.t > (e.hunt || 0)) { rest(e); return false; } e.engaged = true; return true;
  }
  const seenBy = (z, e) => dist(e, z.player) < 90 && z.canSee(e.x, e.y);
  // about its work: a few steps along the wall and back, with a duster or a broom. No maps of the way: there may be sixty of them
  function idle(z, e, dt) {
    if (lv(z, e) !== lv(z, z.player) || dist(e, z.player) > 110) return; e.idleT = (e.idleT == null ? Math.random() * 3 : e.idleT) - dt; if (e.idleT > 0) return;
    if (e.doze) { e.idleT = 2.6; if (seenBy(z, e)) z.float(e.x, e.y - 3, 'z', '#a8a0c8', 1.4); return; }
    if (!(e.steps > 0)) { e.steps = 2 + Math.floor(Math.random() * 5); if (!e.home || dist(e, e.home) > 14) e.home = { x: e.x, y: e.y }; const h = e.home; e.way = Math.abs(e.x - h.x) > 6 ? Math.sign(h.x - e.x) : Math.random() < 0.5 ? 1 : -1; }
    e.idleT = 0.24; const x = e.x + e.way, y = e.y; if (z.blocked(x + e.way * 2, y) || z.blocked(x, y) || z.tileAt(x, y).onStep) e.steps = 0; else e.x = x;
    if (--e.steps <= 0) { e.steps = 0; e.idleT = 1.6 + Math.random() * 3; if (seenBy(z, e)) fx.bits(z, e.x + e.way * 3, e.y, { n: 4, glyphs: '.,\'', colors: ['#8a8298', '#b8b0c8'], speed: 7, life: 0.7, up: 2 }); }
  }

  // ---------------------------------------------------------------- a servant away from home
  F.within = (q, e) => dist(q, e) < (e.far ? N.stand.from : 70) && !(e.far && W.zone.far && lv(W.zone, q) !== lv(W.zone, e));
  // no flame, and it wants one: a loose one or a stand's, whichever is nearer. With none to be had it comes for you as it is (e.snuffed: `bare` in lich-gear.js)
  function seek(z, e, dt) {
    if (e.snuffed && !e.none) return false;   // yours was the snuffer: it doesn't look for another
    const near = (l) => l.sort((a, b) => dist(a, e) - dist(b, e))[0], f = near(F.list(z).filter((q) => ['lie', 'roll', 'beetle'].includes(q.st) && !q.noDead && F.within(q, e))), s = !F.yours(z) && z.t > (e.shut || 0) && near(FAR.stands(z).filter((q) => L.has(q) && F.within(q, e)));
    if (!f && !s && F.list(z).some((q) => q.st === 'fly' && F.within(q, e))) { e.none = e.snuffed = false; return false; }   // still in the air: it waits to see where it lands
    e.none = e.snuffed = !f && !s && !F.yours(z); if (!s || (f && dist(f, e) < dist(s, e))) return false;
    if (dist(s, e) < 5) { F.give(s.flame, e); e.rest = 0.5; return true; } if (L.walk(e, z, s.x, s.y, dt, KEPT.AFTER)) e.stuck = 0; else if ((e.stuck = (e.stuck || 0) + dt) > 1.2) { e.stuck = 0; e.shut = z.t + 6; } return true;
  }
  const D = G.data.enemies, away = (id, ai) => { const ai0 = D[id].ai; D[id].ai = (e, z, dt) => (e.far && z.far ? ai(e, z, dt, ai0) : ai0(e, z, dt)); };
  away('lichkept', (e, z, dt, ai0) => {
    if (e.work) return e.work(e, z, dt);   // sent somewhere (the bell board, cellars-uses.js): awake or not, it goes there first
    if (L.taken(e, z)) { e.awake = false; return ai0(e, z, dt); } if (!up(z, e, dt)) return idle(z, e, dt); const p = z.player;
    // with a wall behind it the flame falls at its feet, and it had it back before your next blow, for ever: it takes N.stoop seconds over one that close
    if (L.has(e)) e.lostAt = null; else { if (e.lostAt == null) e.lostAt = z.t; if (z.t - e.lostAt < N.stoop && !(e.busy > 0) && F.list(z).some((q) => ['lie', 'roll'].includes(q.st) && dist(q, e) < 7)) return; }
    if (!(e.busy > 0) && !(e.rest > 0)) {
      if (!L.has(e) && seek(z, e, dt)) return;
      if (!turn.free(z)) { e.nHabit = Math.max(e.nHabit || 0, z.t + z.mz.bigT); if (L.has(e) && L.near(e, p)) return; }   // beside you, with its arm down: somebody else is in the middle of a blow
    }
    ai0(e, z, dt); took(z, e);
  });
  // a sleeper lies under the floor with a hand out until it hears you, and goes down again when it has lost you
  away('lichriser', (e, z, dt, ai0) => { if (L.taken(e, z)) { if (e.awake || e.pose !== 'hand') { rest(e); W.logOnce('far:sleeper', 'The sleeper looks at your buttons and lies down again.', 'c-good'); } return calm(e); } if (e.bed) { if (!(e.angry > 0)) return calm(e); e.bed = false; } if (up(z, e, dt)) ai0(e, z, dt); });
  away('lichbook', (e, z, dt, ai0) => { if (L.taken(e, z)) return ai0(e, z, dt); const on = up(z, e, dt); e.reach = on ? 64 : 0; ai0(e, z, dt); if (!on) calm(e); });
  // a flame you throw burns them. A servant without one takes it, as at home
  const burns = (e, f, z) => { if (!f.yours) return false; F.knock(f, -f.ux, -f.uy, 14); fx.bits(z, e.x, e.y, { n: 22, glyphs: '*\'°^', colors: ['#ffffff', '#d8b8ff', '#9a5af0'], speed: 24, life: 0.8, up: 9 }); W.damageEnemy(e, Math.round(e.maxHp * N.burn), { src: 'flame' }); return true; };

  // ---------------------------------------------------------------- the night porter: the big one that walks about
  const PORTER = [' ▄▄▄▄▄▄▄ ', ' █══o══█ ', '  (o_o)  ', '▟███████▙', '█▌█████▐█', 'M  J J  M'];
  G.registerEnemy({ id: 'farporter', name: 'the night porter', glyph: '\u00a0', color: '#b89a70', hp: 600, atk: 0, def: 0, speed: 1, sight: 20, dayOk: true, footprint: true, spriteWhole: true, drops: {}, noWait: true, desc: 'A skeleton as wide as a door, carrying a guest\'s trunk on its back. It goes from room to room, looking for the guest.', deathText: 'The night porter puts the trunk down at last.',
    ai(e, z, dt) {
      const P = N.porter, p = z.player; if (!up(z, e, dt)) return roam(z, e, dt); if (e.busy > 0) { e.busy -= dt; return; }
      const d = dist(e, p), s = Math.sign(p.x - e.x) || 1; if (turn.free(z)) {
        if (d < 12) { const at = { x: p.x, y: p.y }; e.busy = P.drop + P.rest; e.trunk = z.t + P.drop + P.rest * 0.7; const x0 = e.x, y0 = e.y; fx.add(z, { life: P.drop, layer: 'air', until: () => e.dead, draw: (pen, t, k) => { const u = Math.max(0, k * 4 - 3); drawTrunk(pen, x0 + (at.x - x0) * u, y0 - 4 - Math.min(1, k * 2.5) * 4 * (1 - u) + (at.y - y0 + 4) * u * u); } }); RL.blow(z, { cells: RL.disc(at.x, at.y, 17), tell: P.drop, raw: raw('medium'), name: 'the night porter\'s trunk', by: e, knock: 3, color: '#8a5a2a', onLand: () => { fx.shake(z, 5, 0.25); fx.bits(z, at.x, at.y, { n: 26, glyphs: '▪.,=', colors: ['#a08a6a', '#6a563f'], speed: 30, life: 0.7, up: 7 }); trunk(z, at, P.rest * 0.7); z.float(at.x, at.y - 2, 'WHUMP', '#ffb070', 0.9); } }); took(z, e); return; }
        if (d < P.long && Math.abs(p.y - e.y) <= 2 && z.t > (e.slideT || 0) && W.lineClear(z, e.x, e.y, p.x, p.y)) { e.slideT = z.t + P.every; e.busy = P.slide + 0.9; e.trunk = z.t + e.busy; const y = p.y; RL.blow(z, { cells: RL.rect(s > 0 ? e.x + 5 : e.x - 4 - P.long, y - 1, P.long, 3), tell: P.slide, raw: raw('light'), name: 'the night porter\'s trunk', by: e, knock: { dx: s, dy: 0, n: 4 }, down: 0.6, style: 'lane', color: '#8a5a2a', onLand: () => { fx.shake(z, 3, 0.2); fx.add(z, { life: 0.35, layer: 'air', draw(pen, t, k) { const x = e.x + s * (5 + P.long * k); drawTrunk(pen, x, y); } }); } }); took(z, e); return; }
      } if (d > 7) L.walk(e, z, p.x, p.y, dt, P.pace);
    } });
  const drawTrunk = (pen, x, y) => ['▄▄▄▄▄▄▄', '█══o══█'].forEach((r, j) => Array.from(r).forEach((c, i) => pen.put(x - 3 + i, y - 1 + j, c, c === 'o' ? [240, 200, 88] : c === '═' ? [58, 40, 26] : [150, 112, 70], j ? [104, 76, 46] : null)));
  const trunk = (z, at, secs) => fx.add(z, { life: secs, layer: 'air', draw: (pen) => drawTrunk(pen, at.x, at.y) });
  const porter = (z, id, at) => { const e = z.spawn({ kind: 'enemy', enemy: 'farporter', id, x: at.x, y: at.y, hp: hp(N.porter.blows) }); if (!e) return null; e.sight = N.see.porter; e.sprite = PORTER; e.spriteAnchor = { x: 4, y: 5 }; e.spriteColor = (c, i, j) => (j < 2 ? (e.trunk > z.t ? '#0c0a10' : c === 'o' ? '#f0c858' : c === '═' ? '#3a281a' : '#96704a') : c === 'o' ? '#ffffff' : '(_)MJ'.includes(c) ? '#efe6d4' : j === 3 ? '#a08a6a' : '#80694e'); e.spriteBg = (c, i, j) => (c === ' ' ? null : j < 2 ? (e.trunk > z.t || c === '▄' ? null : '#684c2e') : j < 3 ? '#3a332c' : '▌▐'.includes(c) ? '#3a2c20' : null); return e; };
  // from room to room on its own floor, by the shortest way
  function roam(z, e, dt) {
    if (!e.map) { const l = z.far.places.filter((q) => q.kind !== 'start' && q.kind !== 'spot' && q.kind !== 'rare' && q.floor === lv(z, e)), q = l[Math.floor(Math.random() * l.length)], c = q && z.far.spotIn(q, 3, 1); if (!c) return; e.map = FAR.flow(z, [c]); }
    e.mv = Math.min(2, (e.mv || 0) + dt * N.porter.roam * (e.pace || 1)); while (e.mv >= 1) { const at = e.map[e.y * z.w + e.x]; let b = null, v = at < 0 ? 1e9 : at; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = e.map[(e.y + c) * z.w + e.x + a]; if (n >= 0 && n < v) { v = n; b = [a, c]; } } if (!b || v < 3) { e.map = null; e.mv = 0; return; } e.x += b[0]; e.y += b[1]; e.mv -= b[1] ? AS : 1; }
  }

  // ---------------------------------------------------------------- the candle stands
  const STAND = ['▙▄▟', '▐█▌', '▟█▙'], IRON = ['#a49ec0', '#6e6888', '#8a84a6'];   // iron, with the flame over the dish
  G.registerEntityKind('farstand', { layer: 2, remember: true, verb: (e) => (L.has(e) && !F.yours(W.zone) ? 'take the flame' : null), defaults: { solid: true, glyph: '║', color: '#b8a8c8', name: 'a candle stand', crown: 3, desc: 'An iron candle stand for a violet flame. If the flame goes, another one lights by itself after ' + num(N.stand.back) + ' seconds.' },
    init(e) { e.sprite = STAND; e.spriteAnchor = { x: 1, y: 2 }; e.spriteColor = (c, i, j) => IRON[j]; e.spriteBg = (c, i, j) => (j === 1 ? '#2c2838' : null); e.onLost = (q, f, z) => { q.back = z.t + N.stand.back; }; e.onFlame = (q, f) => { if (L.has(q)) return false; F.give(f, q); return true; }; },   // a flame thrown at an empty one lands in the dish
    onBump(e, z) { if (!L.has(e) || F.yours(z)) return; F.catch(e.flame); inGlass(); } });
  const inGlass = () => W.logOnce('far:stand', 'The flame jumps into your lantern glass and burns there for ' + num(F.S.GLASS) + ' seconds. The next blow knocks it out and doesn\'t hurt you. Flash your lantern to throw it.', 'c-magic');
  // violet light in a pool round each one that's lit
  const pools = (z) => fx.add(z, { life: 1e9, layer: 'ground', still: true, draw(pen) { const p = z.player; for (const e of FAR.stands(z)) { if (!L.has(e) || Math.abs(e.x - p.x) > 75 || Math.abs(e.y - p.y) > 34) continue; const a = 0.9 + 0.1 * fx.soft(z.t * 3, e.x); for (let j = -7; j <= 7; j++) for (let i = -13; i <= 13; i++) { const d = Math.hypot(i, j * AS) / 13.5; if (d < 1) pen.glow(e.x + i, e.y + j, VIOLET, 0.62 * a * (1 - d * d)); } } } });
  const VIOLET = [104, 52, 190];
  const lightIt = (z, e) => { const f = F.add(z, { x: e.x, y: e.y, dies: 14 }); F.give(f, e); };
  FAR.stand = (z, x, y, id) => { const e = z.spawn({ kind: 'farstand', id: id || 'far_stand' + x + '_' + y, x, y }); if (e) { lightIt(z, e); (z.farStands = z.farStands || []).push(e); } return e; };
  FAR.stands = (z) => z.farStands || [];
  G.on('flash', (z) => { if (!z.farStands || F.yours(z) || z.flashThrew === z.t) return; const e = z.farStands.filter((q) => L.has(q) && W.inFlash(q.x, q.y, z)).sort((a, b) => dist(a, z.player) - dist(b, z.player))[0]; if (e) { inGlass(); F.catch(e.flame); } });
  // where they stand: the look says (A.stands), or else a place here and there by the area's own dice
  const places = (A) => { if (A.stands) return A.stands; const r = G.mapkit.rng((A.seed ^ 0x2f6e2b1) >>> 0), busy = A.targets.concat(A.foes, A.chests, A.finds || [], A.out || [], A.stairs.flatMap((s) => [s.at, s.to])), out = [];
    for (const q of A.places) { const a = r(), k = N.stand.share[q.floor || 0]; if (!['room', 'one', 'feature'].includes(q.kind) || a >= k) continue; for (let n = 0; n < 40; n++) { const x = q.x + 3 + Math.floor(r() * (q.w - 6)), y = q.y + 3 + Math.floor(r() * (q.h - 4)); let ok = !busy.some((c) => Math.abs(c.x - x) < 5 && Math.abs(c.y - y) < 3); for (let j = -2; j <= 1 && ok; j++) for (let i = -3; i <= 3 && ok; i++) if (!A.reach[(y + j) * A.W + x + i] || A.own[(y + j) * A.W + x + i] !== q.n) ok = false; if (ok) { out.push({ x, y }); break; } } } return out; };

  // ---------------------------------------------------------------- the packs
  const off = (z, at, dx) => { for (const s of dx % 2 ? [1, -1] : [-1, 1]) for (let k = Math.abs(dx); k > 3; k--) if (M.open(z, at.x + s * k, at.y)) return { x: at.x + s * k, y: at.y }; return { x: at.x, y: at.y }; };
  const set = (z, e, r) => { e.doze = r < N.doze; e.sight = e.doze ? N.see.doze : N.see.work; return e; }, RISES = ['lichkept', 'lichriser', 'lichbook', 'farbearer', 'farmoth'];
  // staff from long before the nine who went looking for him (cellars-home.js), so an enemy never has a friend's name. e.who is the kind, which everything else reads
  FAR.old = (e) => { e.name = 'an old ' + e.who; e.desc = () => 'A ' + e.who + ' who worked for the lich hundreds of years ago and came down here to dig, ' + (L.has(e) ? 'with a small flame burning under the ribs.' : 'and who hasn\'t got a flame at the moment.'); return e; };
  const kept = (z, id, at, r, o) => { const who = L.FOLK[Math.floor(r * L.FOLK.length)]; return [set(z, FAR.old(L.kept(z, at.x, at.y, who, Object.assign({ id, small: who === 'sweep' }, o))), r * 7 % 1)]; };
  const riser = (z, id, at) => { const e = z.spawn({ kind: 'enemy', enemy: 'lichriser', id, x: at.x, y: at.y, hp: hp('light'), onFlame: burns, desc: 'A sleeper from under the cellar floor. It got up once in 1803 to complain about the noise.' }); e.born = 0; e.sight = N.see.riser; L.riserPose(e, 'hand'); return [e]; };
  const book = (z, id, at) => { const e = L.book(z, at.x, at.y); e.id = id; e.sight = N.see.book; e.onFlame = burns; return [e]; };
  const one = { kept, riser, book, bearers: (z, id, at, r) => FAR.bearers(z, id, at), moth: (z, id, at, r) => FAR.moth(z, id, at) };
  // tier 0 is one alone; 1 to 3 are the floors. Each name is a creature, or bearers: four of them with a coffin
  const PACKS = { 0: [['kept'], ['kept'], ['riser'], ['book'], ['moth']], 1: [['kept'], ['kept'], ['riser', 'riser'], ['book', 'kept'], ['kept', 'riser'], ['moth', 'kept']], 2: [['kept', 'kept'], ['riser', 'riser', 'riser'], ['kept', 'book'], ['kept', 'riser', 'riser'], ['bearers'], ['moth', 'kept']], 3: [['kept', 'kept', 'riser'], ['kept', 'kept', 'book'], ['kept', 'kept', 'kept'], ['kept', 'riser', 'riser', 'riser'], ['bearers'], ['bearers', 'kept'], ['moth', 'kept', 'kept'], ['moth', 'riser', 'riser']] };
  const MARKED = [['kept', 'kept'], ['kept', 'kept', 'riser'], ['kept', 'kept', 'book'], ['kept', 'riser', 'riser'], ['riser', 'riser', 'riser', 'riser'], ['kept', 'book', 'book'], ['kept', 'riser', 'book'], ['bearers', 'kept'], ['bearers', 'riser'], ['moth', 'kept', 'kept'], ['moth', 'riser', 'riser']];
  T.PACKS = PACKS; T.MARKED = MARKED;
  const pack = (z, at, l, id, r) => { const out = l.flatMap((k, i) => one[k](z, id + 'abcdef'[i], i ? off(z, at, 5 + i * 5 + (l[0] === 'bearers' ? 7 : 0)) : { x: at.x, y: at.y }, (r * 977 + i * 0.371) % 1)).filter(Boolean); for (const e of out) if (['farbearer', 'farmoth'].includes(e.enemy)) { e.hp = e.maxHp = Math.round(e.maxHp * N.big); e.mul = (e.mul || 1) * N.big; } return out; };

  // ---------------------------------------------------------------- the candle ends: each lights its place, and the dark stays behind it
  const DARK = [5, 4, 9], round = (z, q, a, b, f) => { const A = z.far, out = []; for (let y = q.y - b; y < q.y + q.h + b; y++) for (let x = q.x - a; x < q.x + q.w + a; x++) if (z.inside(x, y) && (A.own[y * z.w + x] === q.n || !A.reach[y * z.w + x] || (x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h))) out.push([x, y, f(x, y)]); return out; };   // a place's cells and the walls round it
  function dark(z, q, from) {   // the place and the walls round it, from now on. Whoever is in it, and any flame, still shows
    const cells = round(z, q, 3, 2, (x, y) => fx.hash(x, y, 5) * 0.25), at = from || { x: q.cx, y: q.cy };
    fx.add(z, { life: 1e9, layer: 'ground', still: true, draw(pen, t) { const p = z.player; if (Math.abs(q.cx - p.x) > 80 + q.w || Math.abs(q.cy - p.y) > 40 + q.h) return; for (const [x, y, n] of cells) { const k = from ? Math.min(1, Math.max(0, t * 1.6 + 0.35 - Math.hypot(x - at.x, (y - at.y) * AS) / 60)) : 1, d = Math.hypot(x - p.x, (y - p.y) * AS); pen.mix(x, y, DARK, k * (d < 7 ? 0.35 : 0.72 + n * 0.6)); } } });
  }
  const GOLD = [150, 100, 34], lit = (z, q, e) => { const cells = round(z, q, 2, 1, (x, y) => Math.max(0.12, 0.62 - Math.hypot(x - e.x, (y - e.y) * AS) / 70));
    fx.add(z, { life: 1e9, layer: 'ground', still: true, until: () => !z.entities.includes(e), draw(pen, t) { const p = z.player; if (Math.abs(q.cx - p.x) > 80 + q.w || Math.abs(q.cy - p.y) > 40 + q.h) return; const f = 0.94 + 0.06 * fx.soft(t * 3, 1); for (const [x, y, k] of cells) pen.glow(x, y, GOLD, k * f); } }); };
  const placeOf = (A, c) => A.places[A.own[c.y * A.W + c.x]], inBed = (z, c) => z.entities.filter((e) => e.bed === c && !e.dead);
  function taken(e, z) {
    const q = placeOf(z.far, e); if (q) dark(z, q, e); fx.wave(z, e.x, e.y, { r: 60, t: 0.8, glyphs: ' ·', color: '#2a2440', thick: 6 }); const l = inBed(z, e.useId), n = l.length; for (const o of l) { o.bed = null; wake(z, o, N.hunt); z.float(o.x, o.y - 2, '!', '#d8b8ff', 1); } const more = T.life.rouse(z, e, 34, 2);
    const staff = n && L.taken(l[0], z); W.log('You take the candle end, and the whole place goes dark. ' + (staff ? 'A sleeper sits up under the floor, sees your coat and lies down again.' : n > 1 ? cap(num(n)) + ' sleepers under the floor wake up.' : n ? 'A sleeper under the floor wakes up.' : more ? cap(T.life.first.name) + ' has noticed.' : 'Nothing in here wakes up.'), (n || more) && !staff ? 'c-bad' : 'c-good');
  }

  // ---------------------------------------------------------------- somebody to bring out: one of the servants who haven't come home (cellars-home.js), or with all of them home the man from 1911
  const METER_MAN = [' ▄█▄ ', '(• •)', '▟█▐≡▌', ' ▐ ▌ '], METER = { who: null, name: 'the meter reader' };
  FAR.lostOne = () => { const t = FAR.trip(); if (!t) return METER; if (!t.lost) { const q = FAR.home && FAR.home.next ? FAR.home.next(t) : { who: 'cook', name: 'the cook' }; t.lost = q ? { who: q.who, name: q.name || 'the ' + q.who } : METER; } return t.lost; };
  const found = () => { const q = FAR.home && FAR.home.SAY && FAR.home.SAY[FAR.lostOne().who], t = q && (typeof q.found === 'function' ? q.found() : q.found); return t ? t.replace(/\.$/, ',') : 'I\'ve been walking round and round down here for months!'; };   // what each of them says is in cellars-home.js
  const her = () => FAR.lostOne().name, The = () => cap(her()), meter = () => !FAR.lostOne().who, lines = (o) => { const q = {}; for (const k in o) Object.defineProperty(q, k, { enumerable: true, get: o[k] }); return q; };

  // sitting until you help them up, then on their feet behind you. cellars-home.js draws them, without a flame
  function dressLost(z) { const e = z.find('far_lost'), q = FAR.lostOne(); if (!e || e.worn === !!e.led) return; e.worn = !!e.led; e.glyph = '\u00a0'; if (!q.who) { e.sprite = METER_MAN; e.spriteAnchor = { x: 2, y: 3 }; e.spriteBg = () => null; e.spriteColor = (c, i, j) => (j === 0 ? '#5a6a9a' : c === '≡' || c === '▐' ? '#f4ecd0' : '(•)'.includes(c) ? '#ffd9b0' : j === 2 ? '#6878b0' : '#4a4038'); return; }
    return FAR.home.dress(e, q.who, e.led ? 'walk' : 'sit'); }

  T.life = { loud: 1.6, wade: 0.62, flames: 105, raises: RISES,
    foes: (z, at, tier, id, r) => { const l = PACKS[tier], q = r(); return pack(z, at, l[Math.min(l.length - 1, Math.floor(q * l.length))], id, q); },
    marked: (z, at, k, r) => { const l = pack(z, at, MARKED[Math.min(MARKED.length - 1, Math.floor(r * MARKED.length))], 'far_m' + k, r); for (const e of l) { e.hp = e.maxHp = Math.round(e.maxHp * N.mark.hp); e.mul = (e.mul || 1) * N.mark.mul; e.marked = true; e.name = 'the marked ' + e.name.replace(/^(the|an?) /, ''); } return l; },
    wanderer: (z, at, id) => porter(z, id, at), wandererDrops: { lichlinen: 1, lichwax: 1 }, boss: (z, at) => { const e = FAR.chandler(z, at); e.hp = e.maxHp = Math.round(e.maxHp * N.boss); e.mul = (e.mul || 1) * N.boss; return e; },
    spied: lines({ boss: () => 'That\'s the vat room, with a big hill of wax in it.', hunt: () => 'There are lights over that group, so it\'s one of the three.', collect: () => 'That\'s one of the candle ends.', rescue: () => (meter() ? 'There\'s somebody sitting on the floor with a clipboard.' : 'That\'s ' + her() + '.'), out: () => 'That\'s the way out.' }),
    lost: lines({ verb: () => 'help them up', name: her, desc: () => (meter() ? 'A meter reader with a clipboard, sent down here by the gas company in 1911.' : The() + ' from the tower, who came down here to look for the lich and got lost.'), with: () => The() + ', who is following you home.',
      freed: () => (meter() ? '"Is there a way out? I only came to read the meter," says the meter reader, who gets up and follows you, still talking.' : '"' + found() + '" says ' + her() + ', who gets up and follows you, talking all the way.'),
      behind: () => 'This is the way out, but you need ' + her() + ' with you.', wait: () => The() + ' hides until the danger has gone.', up: () => The() + ' comes out again and catches up with you.', guard: () => 'Something has heard the two of you talking, and it\'s coming.',
      out: () => (meter() ? '"Thank you! They\'ll be wondering where I am," says the meter reader, and hurries out.' : '"Thank you! I\'ll go straight home," says ' + her() + ', and hurries out.') }),
    collect: { name: 'a candle end', desc: 'A fat end of candle, still burning. It lights the whole place, and when you take it the light goes too.', glyph: '♦', color: '#ffd890', light: { radius: 17, color: '#ffd890', intensity: 1.25, flicker: 0.12 }, sprite: [' ♦ ', '▐█▌', '▟█▙'], spriteAnchor: { x: 1, y: 2 }, spriteColor: (c) => (c === '♦' ? '#fff4c8' : '#e8dcb8'), taken },
    rouse: (z, at, r, most) => { let n = 0; for (const e of FAR.foes(z)) { if (n >= most) break; if (e.awake || e.bed || e.boss || lv(z, e) !== lv(z, at) || dist(e, at) > r || L.taken(e, z) && /^lich/.test(e.enemy)) continue; if (e.st === 'graze') e.st = 'walk'; wake(z, e, N.hunt); n++; T.life.first = e; } return n; },
    drops: (e) => { const ff = Math.round((2500 + Math.floor(Math.random() * 2400)) * (e.enemy === 'farbearer' ? 0.5 : 1));   /* there are always four of them */ if (e.enemy === 'farporter') return Object.assign({ ff }, T.life.wandererDrops); const c = (N.chance[e.enemy] || 0) * (1 + (((FAR.trip() || {}).eff || {}).more || 0)) * (e.rung ? 1.6 : 1); return Math.random() < c ? { [['lichriser', 'farmoth'].includes(e.enemy) || (e.enemy === 'lichkept' && Math.random() < 0.65) ? 'lichwax' : 'lichlinen']: 1, ff } : { ff }; },
    holds: (e, z) => (e.kind === 'farcoffin' && Math.random() < 0.7 ? T.chest(Math.random(), lv(z, e)) : null),   // what is in things that aren't chests, for tools/far-pay.js (the 0.7 is burst's, cellars-bearers.js)
    // "the dead get up again": a servant comes back without its flame, so it goes to look for one; a bearer comes back by itself, with no coffin
    raise: (z, w, id, c) => { const e = w.enemy === 'lichkept' ? FAR.old(L.kept(z, c.x, c.y, w.who, { id, flame: false, small: w.who === 'sweep' })) : w.enemy === 'farmoth' ? FAR.moth(z, id, c)[0] : w.enemy === 'farbearer' ? z.spawn({ kind: 'enemy', enemy: 'farbearer', id, x: c.x, y: c.y, hp: w.maxHp }) : one[w.enemy === 'lichbook' ? 'book' : 'riser'](z, id, c)[0]; if (!e) return null; e.name = w.name; e.sight = w.sight; e.far = e.dry = true; e.farId = id; e.drops = {}; wake(z, e, N.hunt); return e; },   // dry: nothing to be had from it twice
    frame(z, dt) {
      const s = z.mz, p = z.player, f = F.yours(z), fl = lv(z, p); if (s.bigT > 0) s.bigT -= dt;
      if (f && z.flameFloor != null && z.flameFloor !== fl) { f.st = 'lie'; f.t = 0; f.rested = false; f.no = 1; f.trail = []; W.log('The flame in your lantern stays behind on the other floor.', 'muted'); }   // f.x, f.y are still where you stood when you took the stairs
      z.flameFloor = fl; if ((FAR.trip() || {}).job === 'rescue') dressLost(z); F.tick(z, dt); for (const e of FAR.stands(z)) if (!L.has(e) && z.t > e.back) { e.back = Infinity; lightIt(z, e); }
    },
    enter(z, A, t, r) {
      for (const f of F.list(z).slice()) if (f.e && !z.entities.includes(f.e)) F.out(f, true);   // of those who were dead already
      pools(z); places(A).forEach((c, k) => { if (!z.entityAt(c.x, c.y)) FAR.stand(z, c.x, c.y, 'far_stand' + k); });
      if (t.job === 'collect') A.targets.forEach((c, k) => { const n = r(), side = r() < 0.5 ? 1 : -1, id = 't' + k, gone = !!t.used[id]; if (gone) { const q = placeOf(A, c); if (q) dark(z, q); } if (t.done) return; if (!gone) { const q = placeOf(A, c), o = z.find('far_t' + k); if (q && o) lit(z, q, o); } for (let i = 0; i < (n < 0.2 ? 0 : n < 0.65 ? 1 : 2); i++) { const o = off(z, c, i ? -side * 9 : side * 8), u = 'far_s' + k + 'ab'[i]; if (t.dead[u]) continue; const [e] = riser(z, u, o); if (gone) wake(z, e, N.hunt); else e.bed = id;   /* you took it from under them, so they're up after a reload too */ e.far = true; e.farId = u; e.drops = {}; FAR.harden(e, z); } });
      if (t.job === 'rescue') dressLost(z);
      let n = 0; const l = A.places.filter((q) => ['room', 'one', 'feature'].includes(q.kind)); for (let k = 0; k < 60 && n < 5 && l.length; k++) { const q = l[Math.floor(r() * l.length)], c = A.spotIn(q, 2, 1), u = 'g' + n; if (!c) continue; n++; if (!t.used[u]) z.spawn({ kind: 'twguide', id: 'far_' + u, x: c.x, y: c.y, onStep: (e, zz) => { FAR.trip().used[u] = true; zz.remove(e); FAR.find(zz, BUG, 1, e); W.log('You catch the beetle.', 'c-good'); } }); }
    } };
})();
