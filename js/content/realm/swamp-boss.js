// The swamp (64, part 1): its meetings. The swamp has no boss: what happens to you on the way down is here instead. The weir of
// nine, the two who steal the candle, what comes up under the raft in the lake, the otter, the druids' pot, and the finds.
// The river itself (raft, pads, midges, smoke) is swamp-life.js. Design: docs/wiki/64-swamp-labyrinth.md.
(function () {
  const RL = G.realm, F = RL.fen, W = G.world, AS = W.CELL_ASPECT, A = RL.T, def = G.data.zones.tw_swamp, { hash, soft } = F, mix = W.fx.mix;
  const M = F.M = {
    weir: { gap: 5, blows: 5, down: 4.5, back: 0.5, every: 1.9, bold: 1.15, reach: 17, tell: 0.95, mid: [3, 4, 5] },   // blows: how many of yours one takes; bold: the same as `every` once one of the three has gone; down: how long it is under before the hands on both sides pull it up; mid: the three the raft lies against, who all have to go
    thief: { walk: 11, dive: 17, down: 1.5, toss: 30, guard: 0.4, blows: 4, keep: 11, see: 7, every: 2.8, tell: 0.9 },   // the one with the candle loses its way under water at every blow and comes up nearer the raft; beaten within `toss` columns of the raft, the candle comes down on it; left alone, it gets where it's going and stands guard over the candle there with `guard` of a farmhand's health; blows: how many it takes, whatever you hit it with
    back: { at: 118, warn: 2.4, up: 8.5, rx: 25, ry: 5.2, v: 8, lean: 11, swell: 5, to: 210, slide: 2.2 },   // at, to: from where to where on the lake's course at most. It swims on down the lake with the raft at v columns a second, and `lean` more or less with you right up by its head or back by its tail; swell: the water coming over it carries you tailwards that fast
    hands: { after: 2.6, every: 4.5, tell: 1.05 },      // what lives in the water: this long off the pads and the raft, and hands come up under where you'll be; then again every so often
    otter: { tow: 16, time: 22, near: 9 },
    pot: { time: 75, bad: 40 },
  };
  const D = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS), round = (x, y, rx, ry) => { const c = []; for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(rx); i <= rx; i++) if ((i / (rx + 0.3)) ** 2 + (j / (ry + 0.3)) ** 2 <= 1) c.push({ x: Math.round(x) + i, y: Math.round(y) + j }); return c; };

  // ---------------------------------------------------------------- the drowned: how they stand
  const LOOK = {
    line: [' ,~, ', '(° °)', '─┤▒├─', ' │▒│ ', '≈~≈~≈'],        // holding hands
    alone: [' ,~, ', '(° °)', '/┤▒├\\', ' │▒│ ', '≈~≈~≈'],
    reach: [' ,~, ', '\\o o/', ' ┤▒├ ', ' │▒│ ', '≈~≈~≈'],     // let go, both arms up: about to come down on you
    grab: ['     ', ' ,~, ', '(o o)', '┌┤▒├┐', '┴≈~≈┴'],
    under: ['     ', '     ', '     ', ' ψ ψ ', '~≈o≈~'],        // only its hands, waiting for the others to pull
    arm: ['  │  ', '  │  ', '  ┤  ', '  │  ', '~≈│≈~'],         // gone under with the candle, and holding it out of the water
    slide: ['     ', '  │  ', '  ┤  ', '≈▒▒▒o', '     '],       // the same on a roof: flat on its front, sliding
    lie: [' ,;:;:;, ', ';:;(_);:;', ' \';:;:;\' '],               // a sheet of duckweed with a dent in it
  };
  const PALE = { ',': '#5c8a3e', '~': '#5c8a3e', '°': '#e8f0c8', o: '#f4f0b0', '≈': '#3f7a64', '▒': '#4a6a3a', ';': '#7a9a3a', ':': '#8fb044', "'": '#5c8a3e', ψ: '#c8d8c0' };
  const pose = (e, k) => { if (e.pose === k) return; e.pose = k; e.sprite = LOOK[k]; e.spriteAnchor = k === 'lie' ? { x: 4, y: 1 } : { x: 2, y: 3 }; };
  // the leaves are dry: nothing out of the water can take hold of you on one. It tries, and lets go
  function dry(z, B) { const p = z.player; if (!B || B.left() > 0.09 || !F.padAt(z, p.x, p.y) || !B.cells.some((c) => c.x === p.x && c.y === p.y)) return false; W.fx.bits(z, p.x, p.y, { n: 10, glyphs: '\'°.', colors: ['#c8f0dc', '#8ac46a'], speed: 14, life: 0.35, up: 5, dir: -Math.PI / 2, spread: 2 }); z.float(p.x, p.y - 2, 'it slips', '#c8f0a0', 0.9); F.once(z, 'dry', 'The hands grab the leaf you\'re standing on, but they slip off and let go.', 'c-good'); return true; }
  // you've been in the water a while: hands come up where it's carrying you
  function hands(z, dt) {
    const sw = z.sw, r = sw.raft, p = z.player, H = M.hands, h = sw.hands = sw.hands || { t: 0, cd: 0 }, w = sw.thief; h.cd = Math.max(0, h.cd - dt);
    const quiet = sw.calm || !F.cargo(z) || r.moored || r.home || sw.back || sw.race || (sw.meet.met && !sw.meet.open) || (w && !w.dead && D(w, p) < 40), wet = !quiet && F.what(z, p.x, p.y) === 'river' && !F.padAt(z, p.x, p.y) && !F.onRaft(z, p.x, p.y);
    h.t = wet ? h.t + dt : Math.max(0, h.t - dt * 1.5); if (!wet || h.t < H.after || h.cd) return; h.cd = H.every;
    const v = sw.vel || [0, 0], x = Math.round(p.x + v[0] * H.tell), y = Math.round(p.y + v[1] * H.tell), cells = round(x, y, 4, 1.2); if (!cells.some((c) => F.what(z, c.x, c.y) === 'river')) return;
    const B = RL.blow(z, { until: () => dry(z, B), cells, tell: H.tell, raw: A.raw('swamp', 'light'), name: 'hands in the water', hazard: true, color: '#2e6a5a', onLand(zz, how) { W.fx.wave(zz, x, y, { r: 7, t: 0.4, glyphs: '~≈', color: '#a8e0c8', thick: 1.3, from: 2 }); if (how === 'hit') { W.status.add('slowed', { s: 1.6 }); F.once(zz, 'held', 'Hands grab you by both ankles, and they\'re slow to let go.', 'c-bad'); } } });
    W.fx.add(z, { life: H.tell + 0.45, layer: 'ground', draw(pen, t) { const up = Math.min(1, t / H.tell); for (const [a, b] of [[-3, 0], [3, 0], [-1, 1], [1, -1]]) { pen.put(x + a * (1.25 - up * 0.5), y + b, up < 0.35 ? '°' : up < 0.95 ? 'ψ' : 'Ψ', mix([60, 110, 90], [226, 240, 200], up)); if (up > 0.6) pen.put(x + a * (1.25 - up * 0.5), y + b + 1, '│', mix([40, 80, 66], [150, 176, 140], up)); } } }); console.log('[swamp] hands at', x + ',' + y);
  }
  // it brings both arms down where you were standing. Three pictures: arms up over a mark, arms down and the water thrown up, back again
  function grasp(e, z, tell, how) {
    const p = z.player; pose(e, 'reach'); e.arms = tell + 0.55; e.struck = false;
    const B = RL.blow(z, { until: () => dry(z, B), cells: round(p.x, p.y, 4, 1.2), tell, raw: A.raw('swamp', how), name: 'the drowned', by: e, down: 0.4, color: '#2e6a5a', onLand(zz) { if (e.dead) return; pose(e, 'grab'); e.struck = true; const c = e.aim; W.fx.wave(zz, c.x, c.y, { r: 9, t: 0.45, glyphs: '~≈', color: '#a8e0c8', thick: 1.4, from: 2 }); W.fx.bits(zz, c.x, c.y, { n: 14, glyphs: '\'°.o', colors: ['#c8f0dc', '#6ab094'], speed: 16, life: 0.45, up: 6, dir: -Math.PI / 2, spread: 1.4 }); } }); e.aim = { x: p.x, y: p.y };
  }
  const step = (e, z, tx, ty, v, dt) => { e.go = (e.go || 0) + v * dt; let n = 0; while (e.go >= 1 && n++ < 4) { const dx = tx - e.x, dy = (ty - e.y) * AS; if (Math.abs(dx) < 1 && Math.abs(dy) < 1.5) { e.go = 0; return true; } const row = Math.abs(dy) > Math.abs(dx), a = row ? 0 : Math.sign(dx), b = row ? Math.sign(dy) : 0; e.go -= row ? AS : 1; const x = e.x + a, y = e.y + b, p = z.player; if (!z.inside(x, y) || (!e.ghost && z.tileSolid(x, y))) { const q = row ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy) || 1]; if (z.inside(e.x + q[0], e.y + q[1]) && !z.tileSolid(e.x + q[0], e.y + q[1])) { e.x += q[0]; e.y += q[1]; } continue; } if (!e.ghost && W.spriteCells(Object.assign({}, e, { x, y })).some((c) => c.x === p.x && c.y === p.y)) return false; e.x = x; e.y = y; } return false; };
  function ai(e, z, dt) {
    if (e.arms > 0 && (e.arms -= dt) <= 0) { e.arms = 0; e.cd = (e.part === 'weir' ? M.weir : M.thief).every; }
    if (e.st === 'lie' || (e.part === 'weir' && D(e, z.player) > 24)) e.engaged = e.noticed = false;   // no fight, and no bar, before there is anything to be seen of one
    if (e.part === 'weir') return;                                                        // the line moves as one: F.meet
    const p = z.player, sw = z.sw, r = sw.raft, near = D(e, p);
    if (e.st === 'lie') { pose(e, 'lie'); e.sway = (e.sway || 0) + dt; return; }
    if (e.st === 'walk') { const has = RL.candle.where(z); if (!(has && has.ride && has.ride.e === e)) { e.st = 'keep'; e.ghost = false; e.dive = 0; e.solid = true; e.cd = 0.5; pose(e, 'alone'); return; }   // it was made to let go (a flash)
      if (!e.arms) pose(e, e.dive > 0 ? (F.what(z, e.x, e.y) === 'dry' ? 'slide' : 'arm') : 'alone'); const deep = e.dive > 0; if (deep && (e.dive -= dt) <= 0) { e.dive = 0; e.solid = true; pose(e, 'alone'); W.fx.wave(z, e.x, e.y, { r: 8, t: 0.45, glyphs: '~≈', color: '#a8e0c8', from: 2 }); }
      const to = deep ? [Math.round(r.x), Math.round(r.y)] : e.way[0]; if (deep && D(e, r) < 10) e.go = 0; else if (step(e, z, to[0], to[1], deep ? M.thief.dive : M.thief.walk, dt) && !deep) e.way.shift(); if (!e.way.length) { const c = RL.candle.where(z); if (c && c.ride && c.ride.e === e) { const q = [[4, 0], [-4, 0], [4, 1], [-4, 1], [4, -1], [-4, -1], [0, 2], [0, -4]].map(([a, b]) => [e.x + a, e.y + b]).find(([a, b]) => z.inside(a, b) && !z.tileSolid(a, b)) || [e.x, e.y]; RL.candle.down(z, q[0], q[1]); } e.st = 'keep'; e.ghost = false; e.dive = 0; e.solid = true; e.cd = 0.8; e.hp = e.maxHp = Math.round(A.hp('swamp', 'medium') * M.thief.guard); W.log('The thief puts the candle on the ground, well away from the raft, and stands guard over it.', 'c-bad'); } return; }
    if (e.st === 'keep' && !e.arms) { pose(e, 'alone'); e.cd = Math.max(0, (e.cd == null ? 0.6 : e.cd) - dt); if (near < M.thief.keep && !e.cd) return grasp(e, z, M.thief.tell, 'medium'); const w = sw.thief, t = w && !w.dead && w.st === 'walk' ? { x: (w.x + p.x) / 2, y: (w.y + p.y) / 2 } : p; if (near > 6) step(e, z, t.x, t.y, M.thief.walk * 0.8, dt); }
  }
  G.registerEnemy({ id: 'swdrowned', name: 'drowned farmhand', glyph: 'D', color: '#a4bca4', desc: 'A drowned farmhand, who has been in the water so long that it\'s mostly weed.', dayOk: true, unique: false, ai, speed: 3, sight: 14,
    hp: A.hp('swamp', 'medium'), atk: A.raw('swamp', 'light'), def: 0, sprite: LOOK.line, spriteAnchor: { x: 2, y: 3 }, footprint: true, spriteWhole: true, spriteBg: (c, i, j, e) => (e.pose === 'slide' && '≈▒o'.includes(c) ? '#0b1714' : null), spriteColor: (c) => PALE[c] || null, deathText: 'The farmhand lets go and lies back, and the weed closes over it.', drops: { fireflies: 0 },
    onDamage(e, n, opts, z) {
      if (e.under || e.dive > 0) return 0; if (e.st === 'walk') { const q = Math.ceil(e.maxHp / M.thief.blows); if (e.hp > q) { e.dive = M.thief.down; e.solid = false; W.fx.wave(z, e.x, e.y, { r: 9, t: 0.5, glyphs: '~≈', color: '#a8e0c8', from: 2 }); W.logOnce('sw:dive', F.what(z, e.x, e.y) === 'dry' ? 'The thief falls on its front and slides back along the roof towards the raft, with the candle held up in the air.' : 'The thief goes under and gets turned round. You can see one hand sticking out of the water, and it\'s bringing the candle back towards the raft.', 'c-bad'); } return q; } if (e.st === 'lie') { e.st = 'keep'; e.cd = 0.5; W.log('The duckweed stands up.', 'c-bad'); }
      if (e.part !== 'weir' || e.hp - n > 0) return n;
      // whoever still has hold of both its hands will have it up again
      const L = z.sw.meet.line, i = L.indexOf(e), hold = (q) => q && !q.dead && !q.under && !q.arms, a = L[i - 1], b = L[i + 1];
      if (hold(a) && hold(b)) { e.under = M.weir.down; e.hp = 1; e.solid = false; pose(e, 'under'); W.logOnce('sw:pulled', 'The one you hit goes under, but the two beside it still have it by the hands.', 'c-bad'); return 0; }
      for (const q of [a, b]) if (q && !q.dead && q.under) q.lost = true;                 // the one going under next to it has nobody on that side now
      return n;
    } });

  // ---------------------------------------------------------------- the weir of hands
  const WR = F.weir, reeds = F.course('reeds'), weirS = F.weirS = reeds.points.findIndex((p, i) => i > 500 && p.x > 205 && p.dy < -0.5 && p.y <= WR.y + 5);
  if (weirS < 0) throw new Error('[swamp] the river never comes to the weir');
  function line(z, dt) {
    const L = z.sw.meet.line, p = z.player, r = z.sw.raft; if (!L || z.sw.meet.open) return;
    for (const e of L) if (e.under && ((e.under -= dt) <= 0 || e.lost)) { e.under = 0; if (e.lost) { e.hp = 0.5; e.solid = true; W.damageEnemy(e, 1, { pierce: true }); } else { e.hp = Math.round(e.maxHp * M.weir.back); e.solid = true; pose(e, 'line'); W.fx.wave(z, e.x, e.y, { r: 7, t: 0.4, glyphs: '~', color: '#a8e0c8', from: 2 }); z.float(e.x, e.y - 4, 'up', '#a8e0c8', 0.8); } }
    // in from an end is six of them, one after another; straight at the middle is three, but the first two within one breath
    if (M.weir.mid.every((i) => L[i].dead)) { z.sw.meet.open = true; W.log('The line is broken. The rest of them let go of each other and lie back, and the river flows on.', 'c-good'); console.log('[swamp] the weir is open'); for (const e of L) if (!e.dead) { W.fx.wave(z, e.x, e.y, { r: 8, t: 0.6, glyphs: '~-', color: '#7ac0a0', from: 2 }); z.remove(e); } return; }
    for (const e of L) if (!e.dead && !e.under && !e.arms) pose(e, 'line');
    z.sw.meet.cd = Math.max(0, (z.sw.meet.cd || 0) - dt); if (z.sw.meet.cd) return;
    const e = L.filter((q) => !q.dead && !q.under && !q.arms && D(q, p) < M.weir.reach).sort((a, b) => D(a, p) - D(b, p))[0]; if (e) { z.sw.meet.cd = M.weir.mid.some((i) => L[i].dead) ? M.weir.bold : M.weir.every; grasp(e, z, M.weir.tell, 'medium'); }
  }

  // ---------------------------------------------------------------- the two who want the candle
  const LAIRS = { lake: { s: 236, way: [[386, 44], [388, 36], [410, 44], [402, 58], [392, 68]] }, race: { s: 330, way: [[340, 134], [316, 134], [292, 134], [303, 137], [303, 146], [314, 151], [334, 150]] } };
  function thieves(z) {
    const sw = z.sw, r = sw.raft, L = LAIRS[r.course]; if (!L || sw.meet.thieves || sw.calm) return;
    const q = F.course(r.course).at(L.s); if (!sw.pair && L.s - r.s < 75 && r.s < L.s) { sw.pair = [-1, 1].map((k) => z.spawn({ kind: 'enemy', enemy: 'swdrowned', id: 'sw_thief' + k, part: 'thief', st: 'lie', x: Math.round(q.x - q.dy * 5 * k), y: Math.round(q.y + q.dx * 5 * k / AS), solid: true })); for (const e of sw.pair) if (e) pose(e, 'lie'); }
    if (!sw.pair) return; const left = sw.pair.filter((e) => e && !e.dead); if (!left.length) { sw.meet.thieves = true; return; }
    if (F.cargo(z) && left.some((e) => D(e, r) < M.thief.see + 5)) {
      const [t, g] = left; sw.meet.thieves = true; sw.thief = t; t.st = 'walk'; t.ghost = true; t.hp = t.maxHp; t.way = L.way.map((q) => q.slice()); pose(t, 'alone'); if (g) { g.st = 'keep'; pose(g, 'alone'); }
      RL.candle.ride(z, t, { carried: true, dx: 3, dy: -2 }); W.log(g ? 'Two of them stand up out of the duckweed. One takes the candle off the raft and walks away with it.' : 'One of the drowned stands up out of the duckweed, takes the candle off the raft and walks away with it.', 'c-bad'); console.log('[swamp] the candle is stolen');
    }
  }

  // ---------------------------------------------------------------- what comes up in the lake
  // Under the raft first, a dark place as long as the screen is high. Then it lifts, with whatever is on it, swims down the lake,
  // and goes down again. While it is up it is ground with no midges on it, the water it swims into comes over it and carries you
  // tailwards, and it puts its nose down where the weight is: run up to its head and it hurries, get carried to its tail and it stops
  F.onBack = (z, x, y) => { const b = z.sw && z.sw.back; return !!b && b.k > 0.5 && ((x - b.x) / M.back.rx) ** 2 + ((y - b.y) / M.back.ry) ** 2 < 0.9; };
  function back(z, dt) {
    const sw = z.sw, r = sw.raft, B = M.back; if (sw.calm) return;
    if (!sw.back) { if (sw.meet.back || r.course !== 'lake' || r.s < B.at - 22 * Math.min(3, sw.stir || 0) || !F.cargo(z)) return; sw.meet.back = true; sw.back = { t: 0, k: 0, x: r.x, y: r.y }; W.log('The bell on the buoy rings once, and the water under the raft goes darker.', 'c-acc'); }
    const b = sw.back; b.t += dt; const up = b.t - B.warn; if (up < 0) { b.x = r.x; b.y = r.y; } b.k = Math.max(0, Math.min(1, up / 0.9, (B.up + 0.9 - up) / 0.9)); if (up > B.up + 0.9) { sw.back = null; sw.meet.backDone = true; F.sank(z, r); return; }
    if (up > 0 && !b.said) { b.said = true; W.fx.shake(z, 3, 0.5); W.fx.wave(z, r.x, r.y, { r: 34, t: 0.9, glyphs: '≈~-', color: '#8ad0b0', thick: 2.4, from: 12 }); W.log('A huge back comes up under the raft and lifts it out of the water. Whatever it belongs to swims off down the lake with you on top, and it hurries when you\'re up by its head.', 'c-acc'); }
    const was = { x: b.x, y: b.y }, p = z.player, on = F.onBack(z, p.x, p.y) && !F.onRaft(z, p.x, p.y);
    if (b.k > 0.5) {
      const w = F.course('lake').at(r.s), len = 1 / Math.hypot(w.dx / B.rx, w.dy / (B.ry * AS)), f = Math.max(-1, Math.min(1, ((p.x - b.x) * w.dx + (p.y - b.y) * AS * w.dy) / (len * 0.75)));
      // run off the front of it and it comes and scoops you up
      b.lean = F.onBack(z, p.x, p.y) ? f : f > 0.6 && D(p, b) < len + 22 ? 0.6 : -0.3; b.v = (b.v || 0) + (B.v + B.lean * b.lean - (b.v || 0)) * Math.min(1, dt * 2.5); b.dir = w; b.len = len;
      r.s = Math.max(30, Math.min(B.to, r.s + b.v * dt)); const q = F.course('lake').at(r.s); r.ox *= 0.9; r.oy *= 0.9; b.x = q.x; b.y = q.y; r.t = 0; if (r.s >= B.to) b.t = Math.max(b.t, B.warn + B.up); }
    if (on) { const w = b.dir || { dx: 0, dy: 0 }; F.drift(z, (b.x - was.x) / dt - w.dx * B.swell, (b.y - was.y) / dt - w.dy * B.swell / AS + B.slide / AS * Math.sign(p.y - b.y || 1) * 0.6, dt, 0.1); }
  }
  F.stopped = (z) => { const sw = z.sw, r = sw.raft; if (sw.back && sw.back.t > M.back.warn) return true; if (sw.tow) return true; if (r.course === 'reeds' && sw.meet.line && !sw.meet.open && r.s >= weirS) { r.s = weirS; if (!sw.meet.met) { sw.meet.met = true; W.log('The raft bumps into nine people standing in the river, holding hands.', 'c-bad'); } return true; } return false; };

  // ---------------------------------------------------------------- the otter: for a fish it brings the raft to you
  G.registerEntityKind('swotter', { layer: 3, verb: () => (G.qty('fish') ? 'give it a fish' : 'say hello'), defaults: { glyph: 'o', solid: true, footprint: true, color: '#b08a5a', name: 'an otter', desc: 'An otter floating on its back, hugging a boot.', sprite: ['   __,-^°.', '~=(_,__,_/'], spriteAnchor: { x: 5, y: 1 }, spriteWhole: true, spriteColor: (c) => (c === '~' || c === '=' ? '#5aa088' : c === '°' ? '#f0e8c8' : null) },
    onBump(e, z) {
      if (z.sw.tow) return; if (!G.qty('fish')) return W.logOnce('sw:otter', 'The otter looks at your hands, and then at your pockets, and then at you.', 'muted');
      const r = z.sw.raft; if (!F.cargo(z) || r.moored || r.home) return W.logOnce('sw:otter2', 'The otter looks about for something to pull.', 'muted');
      G.take('fish', 1); z.sw.tow = { t: M.otter.time }; e.solid = false; W.log('The otter eats the whole fish and takes the raft\'s stalk in its teeth. It\'ll pull the raft wherever you go.', 'c-good');
    },
    onTick(e, dt, z) {
      const sw = z.sw, r = sw && sw.raft; if (!r) return; if (sw.tow) { e.x = Math.round(r.x + r.tx * 9); e.y = Math.round(r.y + r.ty * 4); return; }
      if (e.home && F.cargo(z) && !r.moored && !sw.calm && D(e, r) > 14 && D(e, r) < 60 && r.course !== 'race') { e.gx = (e.gx || 0) + dt * 17; if (e.gx > 1) { const n = Math.floor(e.gx), dx = r.x + r.dx * 14 - e.x, dy = (r.y + r.dy * 7 - e.y) * AS, l = Math.hypot(dx, dy) || 1; e.gx -= n; const x = Math.round(e.x + dx / l * n * 1.4), y = Math.round(e.y + dy / l * n / AS * 1.4); if (/river|still/.test(F.what(z, x, y)) && !W.spriteCells(Object.assign({}, e, { x, y })).some((c) => c.x === z.player.x && c.y === z.player.y)) { e.x = x; e.y = y; } } }
    } });
  function tow(z, dt) {
    const sw = z.sw, r = sw.raft, w = sw.tow; if (!w) return; if (!F.cargo(z) || (w.t -= dt) <= 0) { sw.tow = null; const o = z.find('sw_otter'), m = F.build(), i = Math.round(r.y) * z.w + Math.round(r.x); if (o) o.solid = true; if (m.C[i] >= 0) F.change(r, F.courses[m.C[i]].id, Math.min(m.S[i], F.courses[m.C[i]].len - 1)); W.log('The otter lets go of the stalk, rolls over and forgets about you.', 'muted'); return; }
    // round a bend it goes by the river, up or down it; near you it comes straight across
    const p = z.player, m = F.build(), i = p.y * z.w + p.x, c = F.course(r.course), gap = m.C[i] === c.idx && m.near[i] < 20 ? m.S[i] - r.s : 0;
    const shut = sw.meet.line && !sw.meet.open;   // the otter doesn't go through the nine either
    if (Math.abs(gap) > 20) { r.s = Math.max(0, Math.min(shut && r.course === 'reeds' ? weirS - 1 : c.len - 1, r.s + Math.sign(gap) * M.otter.tow * dt)); const q = c.at(r.s), k = Math.min(1, dt * 3); r.ox *= 1 - k; r.oy *= 1 - k; r.x = q.x + r.ox; r.y = q.y + r.oy; r.tx = q.dx * Math.sign(gap); r.ty = q.dy * Math.sign(gap); return; }
    const dx = p.x - r.x, dy = (p.y - r.y) * AS, l = Math.hypot(dx, dy); r.tx = l > 1 ? dx / l : r.tx || 1; r.ty = l > 1 ? dy / l : 0; if (l < M.otter.near) return; const v = Math.min(l - M.otter.near, M.otter.tow * dt), x = r.x + dx / l * v, y = r.y + dy / l * v / AS, wet = (a, b) => !(shut && a > WR.x0 - 12 && a < WR.x1 + 12 && b < WR.y + 5 && b > WR.y - 16) && /river|still|sedge|reeds/.test(F.what(z, Math.round(a), Math.round(b)));
    if (wet(x, y)) { r.x = x; r.y = y; } else if (wet(x, r.y)) r.x = x; else if (wet(r.x, y)) r.y = y;
  }

  // ---------------------------------------------------------------- the druids' pot
  // Six things lie about the lake. Midges cling to three of them: those are the ones they can't leave alone
  const BITS = [
    { id: 'skull', yes: true, x: 262, y: 56, name: 'a cow\'s skull', art: ['\\_ _/', '(°_°)', ' \\_/ '], color: '#d8d0b0', text: 'You take the skull. Some of the midges come with it.' },
    { id: 'shirt', yes: true, x: 312, y: 27, name: 'a wet shirt on a line', art: ['─┬───┬─', ' /▒▒▒\\ ', '  ▒▒▒  '], color: '#a8b0c8', text: 'You unpeg the shirt. Some of the midges come with it.' },
    { id: 'rushbrown', yes: true, x: 346, y: 60, name: 'brown rushes', art: ['▌▐▌', '│││', '│││'], color: '#a8703a', text: 'You cut a bundle of the brown rushes. Some of the midges come with it.' },
    { id: 'rushgreen', x: 372, y: 47, name: 'green rushes', art: ['╽╿╽', '│││', '│││'], color: '#6aa04a', text: 'You cut a bundle of the green rushes.' },
    { id: 'boot', x: 284, y: 47, name: 'a boot', art: ['|▒| ', '|▒▒\\'], color: '#8a6a4a', text: 'You take the boot, and a frog jumps out of it.' },
    { id: 'antlers', x: 392, y: 50, name: 'a pair of antlers', art: ['\\|/ \\|/', '  \\_/  '], color: '#c0a888', text: 'You take the antlers.' },
  ];
  F.BITS = BITS; const NEED = 3;
  // take anything out of the lake and what lies under it turns over; each time it lies less soundly, and comes up sooner on the crossing
  function stir(z) { const p = z.player, n = z.sw.stir = (z.sw.stir || 0) + 1, a = p.x < F.lake.x ? 1 : -1; W.fx.shake(z, 2, 0.6); W.logOnce('sw:stir' + n, n === 1 ? 'Something as long as a barn swims by underneath, and the bell on the buoy rings.' : n === 2 ? 'The long thing swims by again, nearer the top.' : 'This time the long thing doesn\'t go back down. It\'s waiting just under the water for something to do.', 'c-bad'); console.log('[swamp] stirred', n);
    W.fx.add(z, { life: 3.2, layer: 'ground', draw(pen, t, k) { const x0 = p.x - a * 45 + a * 90 * k, y0 = p.y + 5 - n * 1.5, B = M.back; for (let j = -5; j <= 5; j++) for (let i = -B.rx; i <= B.rx; i++) { const q = (i / B.rx) ** 2 + (j / B.ry) ** 2, x = Math.round(x0) + i, y = Math.round(y0) + j; if (q > 1 || !z.inside(x, y) || !/river|still/.test(F.what(z, x, y))) continue; pen.put(x, y, q > 0.8 ? '~' : null, [110, 170, 146], [2, 7, 9]); } } }); }
  G.registerEntityKind('swbit', { layer: 2, verb: () => 'take it', defaults: { glyph: '%', solid: true, footprint: true, spriteWhole: true },
    onBump(e, z) { const b = BITS.find((q) => q.id === e.bit), h = (z.sw.bag = z.sw.bag || []); if (h.length >= NEED) return W.logOnce('sw:bag', 'Your arms are full of things for the pot.', 'muted'); h.push(b.id); z.remove(e); W.log(b.text + (h.length === 1 ? ' The druids\' pot has room for three.' : h.length === 2 ? ' That makes two.' : ' That\'s a potful.'), b.yes ? 'c-acc' : null); stir(z); } });
  G.registerEntityKind('swpot', { layer: 2, verb: (e) => (W.zone.sw && W.zone.sw.pot ? null : 'use the pot'), defaults: { glyph: 'U', color: '#b0a890', solid: true, footprint: true, spriteWhole: true, sprite: ['.=======.', '(_~°~~°_)', '|       |', '\\_______/', 'o ^o^o^ o'], spriteAnchor: { x: 4, y: 4 }, spriteBg: '#0d0c0e', spriteColor: (c) => ({ '~': '#5a9a7a', '°': '#c8f0c8', '^': W.zone && W.zone.sw && W.zone.sw.pot ? '#ff8a3a' : '#4a3a34', o: '#8a8a80', '=': '#d8d0b4', '.': '#d8d0b4' }[c] || null), name: 'a black pot', desc: 'An iron pot big enough to sit in, on a ring of stones. It holds three things and a lot of water.' },
    onBump(e, z) {
      const sw = z.sw, h = sw.bag || []; if (sw.pot) return W.logOnce('sw:pot', 'The pot is boiling.', 'muted'); if (h.length < NEED) return W.logOnce('sw:pot0', h.length ? 'The pot holds three things, and there\'s still room in it.' : 'The pot\'s full of rain. There are marks inside it for three things.');
      const good = h.every((id) => BITS.find((b) => b.id === id).yes); sw.bag = []; sw.pot = { good, t: good ? M.pot.time : M.pot.bad }; console.log('[swamp] pot', h.join('+'), good); W.log(good ? 'The pot boils, and the smell is horrible. Every midge on the lake flies past you to get to it.' : 'The pot boils, and it smells of you. The midges are coming to look for you.', good ? 'c-good' : 'c-bad');
    } });
  function pot(z, dt) { const q = z.sw.pot; if (!q || (q.t -= dt) > 0) return; z.sw.pot = null; W.log(q.good ? 'The pot has boiled dry, and the midges are coming back.' : 'The smell of the pot has blown away.', q.good ? 'c-bad' : 'muted'); for (const b of BITS) if (!z.find('sw_' + b.id)) z.spawn(bit(b)); }
  const bit = (b) => ({ kind: 'swbit', id: 'sw_' + b.id, bit: b.id, x: b.x, y: b.y, name: b.name, color: b.color, sprite: b.art, spriteAnchor: { x: b.art[0].length >> 1, y: b.art.length - 1 }, desc: b.yes ? 'There are more midges here than anywhere else.' : 'There aren\'t any midges here.' });

  // ---------------------------------------------------------------- finds: something on both sides, all the way down
  // a chest has something of the swamp's in it, and fireflies beside: [item, how many]
  const HOLDS = { stump: ['fish', 3], slab: ['gloambeetle', 4], otter: ['twpikeoil', 2], low: ['swbroth', 1], high: ['gloambeetle', 5], hut: ['swbroth', 2], stable: ['fish', 4], barn: ['gloambeetle', 5], house: ['twsilk', 4], byre: ['twpikeoil', 2], gable: ['gloambeetle', 8] };
  const chest = (id, x, y, share, text) => ({ kind: 'chest', id: 'sw_ch_' + id, x, y, sprite: ['┌─┐', '╞$╡'], spriteAnchor: { x: 1, y: 1 }, footprint: true, name: 'a chest', text, items: [{ id: HOLDS[id][0], q: HOLDS[id][1] }], holds: (e) => (e.open ? '' : RL.inside({ items: [HOLDS[id]], fireflies: G.income.pay(RL.price('swamp') * share) })), onOpen: (e, z) => { const n = G.income.pay(RL.price('swamp') * share); G.gain(n); z.float(e.x, e.y, '+' + G.fmt(n), '#f4d35e', 1.3); const o = G.item(HOLDS[id][0]), q = HOLDS[id][1]; W.log((q > 1 ? q + ' ' + (o.plural || o.name) : o.name.replace(/^a/, 'A')) + ', and ' + G.fmt(n) + ' fireflies.', 'c-ff'); } });
  const S = 0.01, roof = (id) => F.farm.roofs.find((r) => r.id === id), on = (id, a, b) => [roof(id).x + a, roof(id).y + b];
  def.entities.push(
    { kind: 'thing', id: 'sw_fungus', x: 116, y: 31, glyph: '♣', color: '#a8f0b8', solid: true, name: 'a bracket of fungus', desc: 'The fungus glows so brightly that you could read a book by it.', light: { radius: 7, color: '#8af0b0', intensity: 1.5, flicker: 0.04 } },
    chest('stump', 129, 39, S, 'A chest behind the stump, wedged in so that it can\'t float off.'),
    chest('slab', 104, 82, S, 'A small stone box with a wooden lid. There\'s a wish in it as well, written on paper, but the ink has run.'),
    chest('otter', 108, 129, S, 'The otter\'s chest. It has bitten the lock into a shape it likes.'),
    chest('low', 270, 40, S, 'A chest between the stones.'), chest('high', 383, 38, S, 'A chest between the stones, with a snail on the lock.'),
    chest('hut', 291, 13, S * 1.5, 'The druids\' chest. There are people carved on the lid, and all their hands look like mittens.'),
    chest('stable', ...on('stable', 5, 2), S * 1.5, 'A chest with a rope round it, tied to the ridge.'), chest('barn', ...on('barn', 6, 3), S * 1.5, 'A chest, half sunk in the thatch.'),
    chest('house', ...on('house', 5, 3), S * 1.5, 'The farmer\'s best linen, with fireflies underneath it.'), chest('byre', ...on('byre', 20, 3), S * 1.5, 'A milk churn with a lid like a chest\'s, and no milk in it.'), chest('gable', ...on('gable', 15, 2), S * 2, 'The scarecrow\'s chest. The scarecrow doesn\'t mind you opening it.'),
    { kind: 'swpot', id: 'sw_pot', x: F.pot.x, y: F.pot.y }, ...BITS.map(bit));

  // ---------------------------------------------------------------- each visit, each step
  F.meetLine = (z) => {
    const sw = z.sw, c = sw.raft.course, before = !sw.meet.open && c !== 'lake' && c !== 'race' && (c !== 'reeds' || sw.raft.s < weirS + 5);
    sw.meet.line = before ? Array.from({ length: 9 }, (_, i) => z.spawn({ kind: 'enemy', enemy: 'swdrowned', id: 'sw_weir' + i, part: 'weir', hp: A.hp('swamp', M.weir.blows), x: Math.round((WR.x0 + WR.x1) / 2) + (i - 4) * M.weir.gap, y: WR.y })) : null;
  };
  F.meetEnter = (z) => {
    F.meetLine(z);
    if (F.meetPaint) F.meetPaint(z);
  };
  // beaten near the raft, it throws the candle back where it had it from
  function tossed(z) { const sw = z.sw, t = sw.thief, r = sw.raft; if (!t || !t.dead || t.tossed) return; t.tossed = true; const c = RL.candle.where(z); if (!c || c.held || (c.ride && !(c.ride.e === t)) || t.st !== 'walk' || D(t, r) > M.thief.toss) return; RL.candle.down(z, Math.round(r.x), Math.round(r.y)); W.fx.wave(z, r.x, r.y, { r: 12, t: 0.5, glyphs: '~≈', color: '#ffd8a0', from: 3 }); W.log('The thief lets go. The candle flies up out of its hand and lands on the raft, the right way up.', 'c-good'); console.log('[swamp] the candle is back on the raft'); }
  F.meet = (z, dt) => { hands(z, dt); line(z, dt); thieves(z); tossed(z); back(z, dt); tow(z, dt); pot(z, dt); };

  // ---------------------------------------------------------------- what it looks like
  F.meetPaint = (z) => {
    W.fx.add(z, { life: Infinity, still: true, layer: 'ground', draw(pen) {
      const b = z.sw.back, r = z.sw.raft; if (b) {       // the shadow, and then the back: lit along the top, wet, with weed on it
        const B = M.back, warn = Math.min(1, b.t / B.warn), up = b.k; for (let y = Math.floor(b.y - B.ry - 1); y <= b.y + B.ry + 1; y++) for (let x = Math.floor(b.x - B.rx - 2); x <= b.x + B.rx + 2; x++) {
          const u = (x - b.x) / B.rx, v = (y - b.y) / B.ry, q = u * u + v * v; if (q > 1.05 || (F.onRaft(z, x, y)) || F.padAt(z, x, y)) continue; if (up <= 0.02) { if (q < warn) pen.put(x, y, null, [20, 44, 40], [2, 6, 8]); continue; } if (q > 0.35 + up * 0.7) { pen.put(x, y, hash(x, y, Math.floor(z.t * 6)) < 0.5 ? '~' : '≈', [190, 236, 214]); continue; }
          const lit = Math.max(0, 1 - Math.hypot(u * 0.7 + 0.15, v + 0.55)), n = soft((x - b.x) / 5 + 40, (y - b.y) / 1.6 + 40, 91), c = mix([24, 50, 46], [116, 158, 128], lit); pen.put(x, y, n > 0.68 ? '"' : n > 0.5 ? (v < 0 ? '⌒' : '‿') : n < 0.22 ? '°' : ' ', mix(c, [170, 206, 150], 0.35), mix([8, 22, 22], [52, 88, 74], lit));
        }
      }
      // its bow wave: longer and whiter the faster it goes, at the end it's going towards
      if (b && b.k > 0.5 && b.dir) { const w = b.dir, v = Math.min(1, Math.max(0, b.v) / 17), B = M.back; for (let i = 0; i < 160; i++) { const a = i / 160 * Math.PI * 2, X = Math.cos(a), Y = Math.sin(a), g = X * w.dx + Y * w.dy; if (g < 0.35 - v * 0.75) continue; for (let m = 0; m < 1 + v * 3; m++) { const q = 1.06 + m * 0.07 + Math.sin(z.t * 8 + i * 0.7) * 0.02, fade = (0.35 + 0.65 * Math.max(0, g)) * (1 - m / 5) * (0.35 + v * 0.65); pen.put(b.x + X * B.rx * q, b.y + Y * (B.ry + 0.6) * q, m ? '~' : '≈', mix([40, 84, 72], [250, 255, 246], fade)); } } }
      for (const q of F.BITS) if (q.yes && z.find('sw_' + q.id)) for (let i = 0; i < 16; i++) { const a = z.t * (2 + hash(i, 1, 5) * 3) + i * 2.4, d = 2 + hash(i, 2, 5) * 4; pen.put(q.x + Math.cos(a) * d, q.y - 1 + Math.sin(a * 1.3) * d / 2, '.·\''[i % 3], [214, 206, 180]); }
      // what you're carrying for the pot trails behind you, one after another, each with its own midges or none
      const h = z.sw.bag || [], me = z.player; h.forEach((id, k) => { const b = F.BITS.find((o) => o.id === id), x = me.x - 3 - k * 3, y = me.y - 1 + (k & 1); pen.put(x, y, { skull: '☻', shirt: '▒', rushbrown: '‖', rushgreen: '‖', boot: 'L', antlers: 'Ψ' }[id], W.rgb(b.color)); if (b.yes) for (let i = 0; i < 7; i++) { const a = z.t * (3 + i % 3) + i * 1.7 + k; pen.put(x + Math.cos(a) * 2.4, y + Math.sin(a * 1.3) * 1.3, '.·\''[i % 3], [226, 218, 190]); } });
      // steam: a column of it as wide as the pot, leaning over and coming apart as it goes up; and the pot's own light on the water
      const w = z.sw.pot, Q = F.pot; if (w) { const hot = w.good ? [206, 226, 150] : [214, 130, 164]; for (let b = -4; b <= 3; b++) for (let a = -13; a <= 13; a++) pen.glow(Q.x + a, Q.y - 1 + b, [150, 74, 26], 0.4 * Math.max(0, 1 - Math.hypot(a, b * AS) / 13));
        for (let i = 0; i < 110; i++) { const q = (z.t * 0.35 + hash(i, 3, 6)) % 1, a = (hash(i, 4, 6) - 0.5) * (7 + q * 15) + Math.sin(q * 6 + z.t * 0.7) * 2 * q + q * q * 9; if (hash(i, 5, 6) > 1.15 - q) continue; pen.put(Q.x + a, Q.y - 4 - q * 15, q < 0.3 ? '()'[i % 2] : q < 0.7 ? '~≈'[i % 2] : '\'.'[i % 2], mix(hot, [30, 40, 34], q)); } }
    } });
    // a lid of midges over the hole, till there's smoke beside it
    W.fx.add(z, { life: Infinity, still: true, layer: 'air', draw(pen, t) { const H = F.hill.hole; for (let j = -4; j <= 4; j++) for (let i = -10; i <= 10; i++) { const q = Math.hypot(i / 9.5, j / 3.8); if (q > 1 || F.inSmoke(z, H.x + i, H.y + j)) continue; const n = Math.floor(t * 9); pen.glow(H.x + i, H.y + j, [110, 106, 90], 0.3); if (hash(H.x + i + (n & 1), H.y + j, n) < 0.95 - q * 0.45) pen.put(H.x + i, H.y + j, '.·\'∴∵:'[(i * 5 + j + n + 60) % 6], hash(i, j, n) < 0.3 ? [232, 226, 204] : [150, 144, 124]); } } });
  };
})();
