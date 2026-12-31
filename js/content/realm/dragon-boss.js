// THE DRAGON (69, part 3): what it does. It lies round the clock and has a foot against the big hand; you push the hand from ten
// to seven to seven. The place and the hands: dragon.js. The pale ones and the beetles: dragon-life.js. Pictures: dragon-fx.js.
//
// There is no health: the clock is the bar. B (z.brain) is the dragon; z.wyrm is what dragon-fx.js draws from. Every part of it
// (two feet, a head) has a place and is only ever moved by move(), so nothing jumps from one pose to the next.
//   B.st      'sleep' | 'fight' | 'rise' (getting up at 6:54) | 'last' (6:59) | 'gone'
//   B.stage   0 lying down, 1 on its feet (6:54), 2 wings open (6:57)
//   B.act     the one big thing it is doing, { name, t, step(dt) -> true when over }; the long breath (B.ray) runs beside the others
//   a foot F  st: 'on' the hand (it can't go your way) | 'off' (hurt; the hand is yours until it comes back) | 'back' (on its way
//             down) | 'up' (off to stamp) | 'down' (where it stamped) | 'none' (the second foot, before it is up)
(function () {
  const W = G.world, RL = G.realm, D = RL.dragon, A = window.REALM_ANCHORS, fx = W.fx, AS = W.CELL_ASPECT, TAU = Math.PI * 2, { at, near, POL, CW, CX, CY } = D;
  // ---------------------------------------------------------------- numbers (hp in blows; what a blow does: REALM_ANCHORS)
  const N = D.N = {
    foot: [9, 11, 12],                // blows until it lifts that foot, by stage
    off: [3.6, 3.6, 3.6],            // seconds until it is back
    rest: [1.7, 1.3, 1.0],           // seconds between two things it does
    grab: [3, 3, 1],                 // stones you win in one go before every foot that is off comes straight back (one more once it's tired)
    lean: { tell: 0.95, every: 1.05, most: [3, 4, 4], least: 3 },   // a stone each `every`; it never waits longer than `least` seconds of standing there to lean
    jaw: 4, stagger: 4.5,            // blows on the jaw while it chews, and how long both feet are off for it
    turn: [12, 10.5, 9.5],           // seconds the line of fire takes to go round
    groove: 3,                       // a stone won this often can't be taken back
    mark: [50, 54, 57],              // where you begin again
    both: 5.4,                       // after it gets up: seconds both feet are off, if you get the second up while the first is
    swing: 3,                        // minutes the hand is thrown back at most; a beetle on a stone nearer than that stops it there
    claws: 0.3,                      // what a blow is worth on the claws that come over the hand to your side
    last: { push: 13, each: 0.45, drip: 2.6 },   // 6:59: seconds of pushing alone, what each pale one beside you adds, seconds between drips of fire
    // it tires: by how long since the hand was last further on than ever, and by how long the whole thing has taken ([from, over]
    // seconds). At its most tired a foot stays off `off` times as long and needs `foot` of the blows, it waits `wait` times as
    // long to lean and leans `every` times slower, one stone at a time, and rests `rest` times as long
    tired: { stale: [60, 60], whole: [240, 110], off: 2.2, foot: 0.5, wait: 2.4, every: 1.8, rest: 1.8 },
    raw: { stamp: 'heavy', back: 'medium', bite: 'worst', tail: 'medium', ray: 'medium', sweep: 'heavy', fall: 'light' },
  };
  const smooth = (k) => k * k * (3 - 2 * k), E = { slow: smooth, fall: (k) => k * k * k, out: (k) => 1 - (1 - k) * (1 - k) };
  const move = (o, to, secs, ease, then) => { o.mv = { from: { x: o.x, y: o.y, up: o.up || 0, a: o.a }, to, t: 0, secs, ease: ease || smooth, then }; };
  const moving = (o, dt) => {
    const m = o.mv; if (!m) return; m.t += dt; const k = Math.min(1, m.t / m.secs), e = m.ease(k), to = typeof m.to === 'function' ? m.to() : m.to;
    for (const q of ['x', 'y', 'up']) if (to[q] != null) o[q] = m.from[q] + (to[q] - m.from[q]) * e; if (to.a != null) o.a = m.from.a + near(to.a, m.from.a) * e;
    if (k >= 1) { o.mv = null; if (m.then) m.then(); }
  };
  const raw = (z, how) => A.raw('dragon', N.raw[how]) * z.brain.f.atk, now = (B, list) => list[Math.min(B.stage, list.length - 1)];
  const blow = (z, o) => RL.blow(z, Object.assign({ keep: true }, o));   // the dragon's, not a foot's: one coming off the hand mustn't call off what the other is doing
  const say = (B, ...a) => console.log('[dragon]', B.t.toFixed(1) + 's', ...a);

  G.registerEnemy({ id: 'twdragon', dayOk: true, noSting: true, noReel: true, name: 'dragon', glyph: ' ', color: '#8aa050', hp: 1000, atk: 0, def: 0, speed: 0, sight: 200, boss: true, layer: 3, ai: () => {}, desc: 'One of the dragon\'s feet, green and gold, warm, and as long as a rowing boat.' });

  // ---------------------------------------------------------------- setting up, and waking it
  const HEAD0 = () => { const h = at(55.5, 90); return { x: h.x - 6, y: h.y + 1 }; };
  D.setUp = (z) => {
    const from = (z.data.mark = Math.min(57, Math.max(50, z.data.mark || 50))), h = HEAD0();
    // dead, or the hand is off and it's down on the lawn already (a reload in between: dragon-life.js takes you there)
    if (z.data.fell || G.flag('twDragonDead') && !RL.again('dragon')) { z.wyrm = null; z.brain = null; D.setHand(z, 60); return; }
    D.setHand(z, from);
    z.wyrm = { lie: 0, wake: 0, breath: 1, spread: 0, head: { x: h.x, y: h.y, up: 0, side: -1, jaw: 0, eye: 0, fire: 0, gaze: 0 }, feet: [] };
    z.brain = { t: 0, st: 'sleep', stage: 0, cd: 2.5, stood: 0, run: 0, since: {}, feet: [0, 1].map((i) => ({ i, st: 'none', x: 0, y: 0, up: 0, a: 40, side: i, t: 0 })), n: { hits: 0, lifts: 0, lost: 0, won: 0 }, f: { hp: 1, atk: 1 } };
    z.brain.f = RL.fight('dragon', z.brain, z);   // the rounds of a rematch set B.awake (it doesn't wait for you) and B.small
    if (D.life) D.life.setUp(z);
  };
  // the glass case on the spindle: touching it puts it out (so does leaning on the hand, in D.frame)
  D.touch = (z) => { const B = z.brain; if (!B && z.hand && z.hand.k >= 60 && !z.wind && D.callBack) return D.callBack(z); if (B && B.st === 'sleep') wake(z); };
  // called back: the hand goes back stone by stone from seven to ten to, and it is there again
  D.wind = (z) => { z.wind = 0.01; z.data.mark = 50; z.data.fell = false; W.log('The hand goes back a minute at a time, and something behind the pillars breathes in.', 'c-bad'); };
  function winding(z, dt) { const h = z.hand; z.wind += dt; if (h.st !== 'rest' || h.ring < 0.1) return; if (h.k > 50) return D.dropOn(z, -1); z.wind = 0; D.setUp(z); say(z.brain, 'wound back'); }
  function wake(z) {   // the hand doesn't give until its feet are down on it (B.waking), or whoever leant on it first would be let off a stone or three
    const B = z.brain, w = z.wyrm; B.st = 'fight'; B.waking = true; z.fight = true; G.emit('clockwoken', z); B.stage = z.hand.k >= 57 ? 2 : z.hand.k >= 54 ? 1 : 0;
    fx.bits(z, CX, CY - 1, { n: 30, glyphs: '*\'.', colors: ['#c8a8ff', '#8a6ac8', '#ffffff'], speed: 26, life: 0.9, up: 10 }); fx.wave(z, CX, CY, { r: 60, t: 1.1, glyphs: '░·', color: '#8a6ac8', thick: 4 });
    W.log('The light in the case goes out. Behind the pillars, the wall opens an eye.', 'c-bad'); say(B, 'awake, hand at', z.hand.k, 'stage', B.stage, JSON.stringify(B.f));
    const S = D.SHOULDER(z, 0); Object.assign(B.feet[0], { x: S.x, y: S.y, up: 6 }); B.cd = 5;
    if (B.stage) { w.lie = 1; w.spread = B.stage > 1 ? 1 : 0; D.rise(z); z.open = true; } const p = rest(z); move(w.head, { x: p.x, y: p.y, up: p.up }, 2.4); B.eyeTo = 1; toHand(z, B.feet[0], 2.2); if (B.stage) toHand(z, B.feet[1], 2.8);
  }

  // ---------------------------------------------------------------- the feet
  // where a foot belongs: against the far side of the hand, the claws over it. The hand's own angle carries it
  const post = (z, F) => { const m = z.hand.m, a = m * TAU / 60, r = F.i ? 25 : 41, p = at(m, r), o = 10.5; return { x: p.x + Math.cos(a) * o, y: p.y + Math.sin(a) * o / AS, up: 0, a: m - 12 }; };
  const BOX = Array(5).fill(' '.repeat(13));
  const behind = (z, p) => { const d = near(D.pol(p.x, p.y).m, z.hand.m); return d < 0 && d > -20; };
  function plant(z, F) {   // a body you can hit, where the foot stands
    if (F.e && !F.e.dead) return; F.e = z.spawn({ kind: 'enemy', enemy: 'twdragon', id: 'tw_dragonfoot' + F.i, unique: false, x: Math.round(F.x), y: Math.round(F.y), hp: Math.max(1, Math.round(F.full || 1000)), sprite: BOX, footprint: true, footprintBox: true, spriteAnchor: { x: 6, y: 2 }, name: F.i ? 'dragon\'s other foot' : 'dragon\'s foot', onDamage: (e, n, o) => struck(z, F, e, n, o) }); F.e.foot = F; F.e.engaged = true; if (F.full) F.e.hp = Math.max(1, F.hp);   // its bar is how much it will take before it lets go
    clear(z, F.e);
  }
  // the claws, the toes and the heel, as they are drawn (dragon-fx.js FX.foot): walk into any of it and that's a blow at the foot
  D.clawAt = (z, x, y) => {
    const B = z.brain; if (!B) return null; for (const F of B.feet) { if (!F.e || F.e.dead || F.st !== 'on' && F.st !== 'down') continue; const dx = x - F.x, dy = (y - F.y) * AS, r = Math.hypot(dx, dy); if (r > 17) continue; if (r < 5) return F;
      const a = Math.atan2(dx, -dy) - F.a * TAU / 60, o = Math.atan2(Math.sin(a), Math.cos(a)), grip = F.grip || 0; for (const q of [-0.5, -0.17, 0.17, 0.5]) { const t = q * 1.25, l = r * Math.cos(o - t), w = Math.abs(r * Math.sin(o - t)); if (l > 0 && l < 16 - 2 * grip && w < 3.4 - 0.12 * l) return F; } }
    return null;
  };
  const move0 = W.move; W.move = (dx, dy) => {
    const z = W.zone, p = z && z.player; if (z && z.id === 'tw_clock' && z.brain && z.fight && !(dx && dy) && !W._eat && !W.status.has('down') && !W.status.has('held') && !z.rlCarry) {
      const x = p.x + dx, y = p.y + dy, F = D.clawAt(z, x, y); if (F && !W.occupies(F.e, x, y) && Math.hypot(x - F.x, (y - F.y) * AS) < Math.hypot(p.x - F.x, (p.y - F.y) * AS)) { p.dx = dx; p.dy = dy; if (W.cd.attack > 0) return 0; W.attack(F.e, { x, y }); W.cd.attack = W.attackTime ? W.attackTime() : 0.4; W.cd.move = Math.max(W.cd.move, W.cd.attack * G.tune('attackRoot', 0.6)); return W.cd.attack; } }
    return move0(dx, dy);
  };
  const lift = (z, F) => { if (F.e) { z.remove(F.e); F.e = null; } };
  const clear = (z, e) => { const p = z.player; if (W.occupies(e, p.x, p.y)) { const q = RL.freeNear(z, p.x, p.y, 24); if (q) { W.glideTo(z, q.x, q.y, 0.08, 0); p.x = q.x; p.y = q.y; G.state.pos = { x: q.x, y: q.y }; z.losKey = ''; } } };
  function struck(z, F, e, n, o) {
    const B = z.brain; if (B.st === 'last' || B.st === 'gone') { e.hp = e.maxHp; z.float(e.x, e.y - 3, 'clang', '#a8a4c0', 0.5); return 0; }
    if (o && o.src === 'melee' && F.st === 'on' && behind(z, z.player)) { n = Math.max(1, Math.round(n * N.claws)); const q = o.at || e; fx.bits(z, q.x, q.y, { n: 4, glyphs: '*\'', colors: ['#ffe08a', '#e2d6b8'], speed: 18, life: 0.3, up: 5 }); }   // only the claws are on your side of the hand
    B.n.hits++; hurt(z, F, n, o && o.at); e.hp = Math.max(1, F.hp) + n; return n;
  }
  const hurt = D.hurtFoot = (z, F, n, q) => {
    const B = z.brain; F.hurt = 0.16; F.hp -= n; F.shy = 1; const s = q || F; fx.bits(z, s.x, s.y, { n: 5, glyphs: 'v\'.', colors: ['#c8d070', '#7a9a48', '#ffe8a0'], speed: 22, life: 0.45, up: 7 });
    if (F.hp <= 0) off(z, F, 'hurt');
  };
  function off(z, F, why) {
    const B = z.brain, S = D.SHOULDER(z, F.i); lift(z, F); F.st = 'off'; F.t = (why === 'jaw' ? N.stagger : now(B, N.off)) * spent(B, N.tired.off); shed(z, F); B.n.lifts++; if (B.act && (B.act.foot === F || B.act.name === 'lean')) end(z);
    move(F, { x: F.x + (S.x - F.x) * 0.24 + 4, y: F.y + (S.y - F.y) * 0.24 + 3, up: 9, a: F.a + 5 }, 0.5, E.out); fx.wave(z, F.x, F.y, { r: 22, t: 0.4, glyphs: '░·', color: '#a8a060' }); fx.bits(z, F.x, F.y, { n: 18, glyphs: 'v.\'°', colors: ['#c8d070', '#7a9a48', '#b0a8c4'], speed: 30, life: 0.7, up: 10 });
    D.fx.jolt(z, F.x, F.y, 6, 0.3); B.flinch = 0.5; W.logOnce('dragon:lift', 'The dragon snatches its foot off the hand.', 'c-good');
    if (B.stage && B.feet.every((q) => q.st !== 'on' && q.st !== 'back')) { for (const q of B.feet) if (q.st === 'off') q.t = Math.max(q.t, N.both * spent(B, N.tired.off)); B.flinch = 0.9; fx.shake(z, 7, 0.4); D.fx.jolt(z, F.x, F.y, 9, 0.5); W.logOnce('dragon:both', 'The dragon has both feet off the hand.', 'c-good'); }
    say(B, 'foot', F.i, 'off for', F.t.toFixed(1), why || '');
  }
  // in the first ten minutes only one foot holds; the other is by its chest until it's wanted
  const home = (z, F) => { const S = D.SHOULDER(z, F.i); F.st = 'home'; move(F, { x: S.x, y: S.y, up: 8 }, 0.9, smooth, () => { F.st = 'none'; }); };
  // back to the hand from wherever it is; it comes down in front of it, marked, and holds
  function toHand(z, F, secs) {
    const B = z.brain; F.st = 'back'; F.hp = F.full = A.hp('dragon', now(B, N.foot)) * B.f.hp * spent(B, N.tired.foot); const t = Math.max(0.95, secs || 1.1), spot = () => { const p = post(z, F); return RL.disc(Math.round(p.x), Math.round(p.y), 15); };
    let done = false; const b = blow(z, { cells: spot(), tell: t, raw: raw(z, 'back'), name: 'the dragon\'s foot', knock: null, color: '#6a5a2c', group: 'foot' + F.i, until: () => done || z.brain !== B || B.st === 'gone' });
    F.track = () => { if (b && b.left() > 0.4) b.move(spot()); };
    move(F, () => { const p = post(z, F); return { x: p.x, y: p.y, up: 0, a: p.a }; }, t, (k) => (k < 0.7 ? smooth(k / 0.7) * 0.86 : 0.86 + 0.14 * E.fall((k - 0.7) / 0.3)), () => {
      done = false; F.st = 'on'; F.up = 0; F.track = null; B.run = 0; Object.assign(F, post(z, F)); plant(z, F); land(z, F, 0.7); say(B, 'foot', F.i, 'on the hand at', z.hand.k);
    });
  }
  function land(z, F, big) { fx.wave(z, F.x, F.y, { r: 14 + 16 * big, t: 0.4, glyphs: '▒░·', color: '#b0a8c4', thick: 3 }); fx.bits(z, F.x, F.y, { n: 16 + 20 * big, glyphs: '°.\'▪', colors: ['#b0a8c4', '#6e6884', '#d8d0e4'], speed: 36, life: 0.7, up: 9, w: 14 }); D.fx.jolt(z, F.x, F.y, 5 + 7 * big, 0.3); }

  // ---------------------------------------------------------------- getting tired, 0..1
  const spent = (B, more) => 1 + (more - 1) * (B.tired || 0);
  function tire(z, dt) {
    const B = z.brain, T = N.tired, k = z.hand.k; if (k > (B.best || 0)) { B.best = k; B.stale = 0; } else B.stale = (B.stale || 0) + dt; const part = ([from, over], v) => Math.max(0, Math.min(1, (v - from) / over));
    const to = Math.max(part(T.stale, B.stale), part(T.whole, B.t)); B.tired = (B.tired || 0) + Math.max(-dt * 0.2, Math.min(dt * 0.2, to - (B.tired || 0)));
    if (B.tired < 0.35) return; if (!B.pants) { B.pants = true; W.log('The dragon\'s out of breath.', 'c-good'); say(B, 'tired', B.stale.toFixed(0), 's since the last new stone'); }
    if ((B.puff = (B.puff || 0) - dt) <= 0) { const H = z.wyrm.head; B.puff = 1.5 - 0.6 * B.tired; B.gasp = 0.55; fx.bits(z, H.x + 14 * (H.side || 1), H.y - (H.up || 0) + 4, { n: 7 + Math.round(8 * B.tired), glyphs: '°.~\'', colors: ['#c8c0b0', '#8a8478', '#6e6860'], speed: 15, life: 1.1, up: 3, layer: 'air' }); }
  }
  D.shoo = (z, F, why) => off(z, F, why);
  // a claw or a scale comes off a foot each time it is driven off, and stays where it fell
  function shed(z, F) { const L = z.data.shed || (z.data.shed = []), q = RL.freeNear(z, Math.round(F.x + G.rand(-9, 9)), Math.round(F.y + G.rand(-4, 4)), 12); if (q) L.push({ x: q.x, y: q.y, a: G.rand(0, TAU), claw: L.length % 3 === 1 }); if (L.length > 16) L.shift(); }

  // ---------------------------------------------------------------- what it does
  const end = (z) => { const B = z.brain; B.act = null; B.cd = now(B, N.rest) * spent(B, N.tired.rest); };
  const begin = (z, name, act) => { const B = z.brain; B.act = Object.assign({ name, t: 0 }, act); B.since[name] = B.t; B.lastAct = name; say(B, name, 'hand', z.hand.k, 'you at', Object.values(D.pol(z.player.x, z.player.y)).map(Math.round).join('/')); };
  // the lowest stone the hand can be dragged to now: a groove, a beetle sitting on its stone, where it got up
  D.floor = (z) => Math.max(50, z.brain ? [50, 51, 53][z.brain.stage] : 50, z.groove || 50, D.life ? D.life.beetleFloor(z) : 50);
  const ACTS = {
    // it leans on the hand, and the hand goes back, a stone at a time, while the foot is there
    lean(z) {
      const B = z.brain, F = B.feet.find((q) => q.st === 'on'); if (!F) return false; let left = B.tired > 0.6 ? 1 : 1 + Math.floor(Math.random() * now(B, N.lean.most)), next = N.lean.tell; B.stood = 0;
      z.float(F.x, F.y - 5, 'grrrr', '#c8c070', 0.9);
      begin(z, 'lean', { foot: F, step(dt) {
        if (F.st !== 'on') return true; B.lean = Math.min(1, (B.lean || 0) + dt * 2.4); if ((B.spark = (B.spark || 0) - dt) <= 0) { B.spark = 0.07; fx.bits(z, CX, CY, { n: 4, glyphs: '*\'.', colors: ['#ffe08a', '#ffb050'], speed: 34, life: 0.35, up: 6 }); }
        if ((next -= dt) > 0) return false; if (!left) return true; next = N.lean.every * spent(B, N.tired.every); left--;
        if (z.hand.k <= D.floor(z)) { const b = D.life && D.life.beetleFloor(z) >= z.hand.k; z.hand.strain = z.t; D.fx.jolt(z, F.x, F.y, 4, 0.3); const s = D.STONES[z.hand.k % 60]; fx.bits(z, s.x, s.y, { n: 12, glyphs: '*\'.', colors: b ? ['#8ab0ff', '#e890c8'] : ['#ffe08a', '#ffffff'], speed: 26, life: 0.5, up: 6 }); left = 0; return false; }
        if (z.hand.st === 'rest') { D.dropOn(z, -1); B.n.lost++; } return false;
      } }); return true;
    },
    // a foot comes off the hand, hangs over you, and comes down
    stamp(z) {
      const B = z.brain, on = B.feet.filter((q) => q.st === 'on'), F = B.stage ? (on.length > 1 ? on[Math.random() < 0.5 ? 0 : 1] : null) : B.feet[1], p = z.player, S = D.SHOULDER(z, 1); if (!F || Math.hypot(p.x - S.x, (p.y - S.y) * AS) > 128) return false; lift(z, F); F.mv = null; F.track = null; if (F.st === 'none') Object.assign(F, { x: S.x, y: S.y, up: 8, a: 45 }); F.st = 'up'; F.hp = F.full = A.hp('dragon', now(B, N.foot)) * B.f.hp;
      let hit = null, over = 0; const cells = () => RL.disc(p.x, p.y, 23); const b = blow(z, { cells: cells(), tell: 1.25, raw: raw(z, 'stamp'), name: 'the dragon\'s foot', knock: null, onLand: () => { hit = true; } }); let aim = { x: p.x, y: p.y };
      begin(z, 'stamp', { foot: F, step(dt) {
        const left = b ? b.left() : 0; if (left > 0.7) { aim = { x: p.x, y: p.y }; b.move(cells()); }
        if (!hit) { const k = Math.min(1, dt * 7); F.x += (aim.x + 1 - F.x) * k; F.y += (aim.y - F.y) * k; F.a += near(45, F.a) * k; F.up = left > 0.16 ? F.up + (12 - F.up) * k : 12 * Math.max(0, left / 0.16); return false; }
        if (F.st === 'up') { F.st = 'down'; F.up = 0; plant(z, F); land(z, F, 1); D.fx.crack(z, F.x, F.y); if (D.life) D.life.blowOut(z, (x, y) => Math.hypot(x - F.x, (y - F.y) * AS) < 12, 'stamp'); over = 1.7; }
        if (F.st !== 'down') return true; if ((over -= dt) > 0) return false; lift(z, F); if (B.stage) toHand(z, F, 1.0); else home(z, F); return true;
      } }); return true;
    },
    // the head comes over, and the ground under it goes. If it got you, that's that; if it got a mouthful of floor it has to chew
    bite(z) {
      const B = z.brain, w = z.wyrm, H = w.head, p = z.player, r = D.pol(p.x, p.y).r; if (r < 16) return false; let st = 0, over = 0, jaw = null, got = false, aim = { x: p.x, y: p.y }; const cells = () => RL.rect(aim.x - 11, aim.y - 4, 23, 9);
      const b = blow(z, { cells: cells(), tell: 1.45, raw: raw(z, 'bite'), name: 'the dragon\'s jaws', knock: null, onLand: (zz, how) => { st = 1; got = how === 'hit'; } });
      B.jawTo = 1; move(H, () => ({ x: aim.x + 4, y: aim.y - 9, up: 14 }), 0.95);
      begin(z, 'bite', { step(dt) {
        const left = b ? b.left() : 0; if (left > 0.75) { aim = { x: p.x, y: p.y }; b.move(cells()); }
        if (!st && left < 0.2 && !this.down) { this.down = true; move(H, { x: aim.x + 4, y: aim.y - 2, up: 0 }, Math.max(0.05, left), E.fall); }
        if (st === 1) { st = 2; B.jawTo = 0; H.jaw = 0.3; bitten(z, aim); land(z, aim, 1); over = got ? 0.5 : 2.6; let hp = A.hp('dragon', N.jaw) * B.f.hp; const full = Math.max(1, Math.round(hp));
          if (D.life) D.life.blowOut(z, (x, y) => Math.abs(x - aim.x) < 12 && Math.abs(y - aim.y) < 5, 'bite');
          if (!got) jaw = z.spawn({ kind: 'enemy', enemy: 'twdragon', id: 'tw_dragonjaw', unique: false, x: aim.x, y: aim.y, hp: full, sprite: Array(7).fill(' '.repeat(25)), footprint: true, footprintBox: true, spriteAnchor: { x: 12, y: 3 }, name: 'dragon\'s jaw', onDamage: (e, n) => { hp -= n; e.hp = Math.max(1, hp) + n; B.n.hits++; H.hurt = 0.16; if (hp <= 0 && st === 2) { st = 3; B.flinch = 0.8; W.logOnce('dragon:jaw', 'The dragon bites its tongue, and both its feet come up.', 'c-good'); for (const F of B.feet) if (F.st === 'on') off(z, F, 'jaw'); } return n; } }); if (jaw) { jaw.engaged = true; clear(z, jaw); } }
        if (st < 2) return false; H.jaw = got ? 0 : st === 2 ? 0.18 + 0.16 * Math.sin(z.t * 15) : 0.8; if (st === 2 && (over -= dt) > 0) return false;
        if (jaw) { z.remove(jaw); jaw = null; const q = rest(z); move(H, q, 0.9); B.jawTo = 0; } return !H.mv;
      }, stop() { if (jaw) z.remove(jaw); } }); return true;
    },
    // out along the rim from behind the pillars by VI, root first and the tip last
    tail(z) {
      const p = z.player, q = D.pol(p.x, p.y); if (q.r < 59 || q.m < 27 || q.m > 51) return false; const w = z.wyrm, T = { on: 0, off: 0 }, tell = 1.15; w.tail = T;
      for (let i = 0; i < 6; i++) { const c = []; for (let k = 0; k < POL.r.length; k++) if (POL.m[k] >= 27.5 + i * 3.8 && POL.m[k] < 27.5 + (i + 1) * 3.8 && POL.r[k] > 60.5 && POL.r[k] < 78) c.push([k % CW, Math.floor(k / CW)]); blow(z, { cells: c, tell: tell + i * 0.07, raw: raw(z, 'tail'), name: 'the dragon\'s tail', group: 'tail', knock: null, onLand: () => { if (D.life) D.life.blowOut(z, (x, y) => { const s = D.pol(x, y); return s.r > 60 && s.m >= 27.5 + i * 3.8 && s.m < 27.5 + (i + 1) * 3.8; }, 'tail'); } }); }
      begin(z, 'tail', { step(dt) { this.t += dt; const t = this.t; w.rattle = t < tell ? 1 : 0; if (t > tell - 0.12) T.on = Math.min(1, (t - tell + 0.12) / 0.5); if (t > tell + 0.7) T.off = Math.min(1, (t - tell - 0.7) / 0.9); if (t > tell - 0.1 && t < tell + 0.4 && !this.j) { this.j = true; D.fx.jolt(z, p.x, p.y, 8, 0.5); } if (t < tell + 1.6) return false; w.tail = null; return true; }, stop() { w.tail = null; w.rattle = 0; } }); return true;
    },
    // a line of fire once round the whole face, like a second hand
    breath(z) {
      const B = z.brain, H = z.wyrm.head; if (B.ray) return false; B.jawTo = 1; B.fireTo = 0.55; const q = at(56, 62); move(H, { x: q.x, y: q.y - 1, up: 7 }, 1.2);
      begin(z, 'breath', { step(dt) { this.t += dt; if (this.t < 1.7) { z.smoke = this.t / 1.7; return false; } z.smoke = 0; B.fireTo = 1; B.ray = { m: D.BURN, gone: 0, hit: -9 }; return true; }, stop() { z.smoke = 0; B.fireTo = 0; } }); return true;
    },
    // it curls its claws round the hand, lifts it clear of the stones and throws it back, three minutes or as far as the first
    // stone with a beetle on it, where it bangs and stops; then home. No minute is lost by it (D.dropOn is what loses one)
    sweep(z) {
      const B = z.brain, h = z.hand, F = B.feet.find((q) => q.st === 'on'); if (!F || h.st !== 'rest') return false; const k0 = h.k, seat = D.life ? D.life.beetleFloor(z) : 50, bug = !!(z.seats && z.seats[seat]) && k0 - seat < N.swing; if (bug && seat >= k0) return false; const far = bug ? k0 - seat : N.swing, cells = [], small = D.smallAt(k0); for (let i = 0; i < POL.r.length; i++) { const d = near(k0, POL.m[i]), e = near(small, POL.m[i]); if (d > -1 && d < far + 1.5 && POL.r[i] > 7 && POL.r[i] < 56 || B.small && e > -1 && e < far + 1.5 && POL.r[i] > 7 && POL.r[i] < 35) cells.push({ x: i % CW, y: Math.floor(i / CW) }); }
      lift(z, F); F.st = 'up'; z.telegraph(cells, 1.35, () => {}, '#7a3440', { style: 'shadow', full: true }); if (D.fx.gate) D.fx.gate(z, k0, far, 1.35, B.small); const home = () => { h.swing = 0; h.lifted = 0; h.smallOff = 0; h.m = h.k; h.flex = 0; D.lay(z); };
      begin(z, 'sweep', { foot: F, stop: home, step(dt) {
        this.t += dt; const t = this.t, g = (a, b) => smooth(Math.max(0, Math.min(1, (t - a) / (b - a)))), d = far * (Math.pow(g(1.35, 1.75), 1.6) - g(2.5, 3.1)); h.lifted = Math.min(1, t / 0.8) * (t > 3.1 ? 0 : 1); h.load = 0;
        if (t > 1.75 && !this.bang) { this.bang = true; const s = D.STONES[(k0 - far) % 60]; fx.wave(z, s.x, s.y, { r: bug ? 30 : 18, t: 0.45, glyphs: '▒░·', color: bug ? '#8ab0ff' : '#b0a8c4', thick: 3 }); fx.bits(z, s.x, s.y, { n: bug ? 34 : 14, glyphs: '*\'°.', colors: bug ? ['#8ab0ff', '#ffffff', '#e890c8'] : ['#b0a8c4', '#6e6884'], speed: 42, life: 0.7, up: 10 }); D.fx.jolt(z, s.x, s.y, 9, 0.35); if (bug) { const w = at(k0 - far - 4, 34); z.float(Math.round(w.x), Math.round(w.y), 'BANG', '#8ab0ff', 0.9); W.logOnce('dragon:bang', 'The hand goes CLONK against the beetle and stops, and the beetle doesn\'t budge.', 'c-good'); } say(B, 'the hand thrown back to', k0 - far, bug ? 'a beetle stops it' : ''); }
        h.swing = t > 1.35 && t < 1.75 ? -1 : t > 2.5 && t < 3.1 ? 1 : 0; h.m = k0 - d; h.smallOff = B.small ? -d : 0; h.flex = -0.5 * (h.swing || 0) * Math.sin(Math.PI * (t < 2.2 ? g(1.35, 1.75) : g(2.5, 3.1))); if (!h.swing) { h.swing = 0; D.lay(z); }
        const p = post(z, F); F.x = p.x; F.y = p.y - 1; F.a = p.a; if (h.swing && (this.s = (this.s || 0) - dt) <= 0) { this.s = 0.05; const q = at(h.m, 30 + 24 * Math.random()); fx.bits(z, q.x, q.y, { n: 3, glyphs: '\'.-', colors: ['#b0a8c4', '#6e6884'], speed: 14, life: 0.4 }); if (D.life) D.life.blowOut(z, (x, y) => { const s = D.pol(x, y); return s.r < 56 && Math.abs(near(s.m, h.m)) < 1.6; }, 'sweep', 0.5); }
        if (t < 3.15) return false; home(); D.fx.clack(z, h.k, 1); F.st = 'on'; F.up = 0; if (F.hp <= 0) F.hp = F.full = A.hp('dragon', now(B, N.foot)) * B.f.hp; Object.assign(F, post(z, F)); plant(z, F); return true;
      } }); return true;
    },
    // one beat of its wings: small things go out
    wing(z) {
      const w = z.wyrm; begin(z, 'wing', { step(dt) { this.t += dt; const t = this.t; w.spread = Math.max(w.spread, Math.min(1, t / 0.9)); z.dim = t < 1.2 ? t / 1.2 : Math.max(0, 1 - (t - 1.2) * 2.5); w.flap = t < 1.2 ? -0.35 * t / 1.2 : Math.max(0, 1 - (t - 1.2) / 0.7);
        if (t >= 1.2 && !this.done) { this.done = true; const S = at(12, 70); fx.wave(z, S.x, S.y, { r: 170, t: 0.8, glyphs: '-~\' ', color: '#c8c0dc', thick: 9 }); D.fx.gust(z); D.fx.jolt(z, z.player.x, z.player.y, 5, 0.5); if (D.life) { D.life.blowOut(z, () => true, 'wing'); D.life.shake(z); } }
        if (t < 2.1) return false; w.flap = 0; z.dim = 0; return true; } }); return true;
    },
  };
  D.acts = ACTS;
  D.swept = (z, p) => { const B = z.brain; if (z.t - (B.sweptT || -9) < 0.6) return; B.sweptT = z.t; RL.hurt(z, { raw: raw(z, 'sweep'), name: 'the big hand', heavy: true, down: 0.5 }); D.fx.jolt(z, p.x, p.y, 7, 0.3); };
  // what it bites out of the floor: the hours, stone and all, and a square of the ring they stand on. Never the track or the face
  function bitten(z, c) {
    let n = 0; for (let y = c.y - 4; y <= c.y + 4; y++) for (let x = c.x - 11; x <= c.x + 11; x++) { if (!z.inside(x, y) || Math.hypot(x - D.STAIR.x, (y - D.STAIR.y) * AS) < 14) continue; const i = y * CW + x; if (POL.r[i] > 63 && POL.r[i] < 77.5) { z.cells[y * z.w + x] = z.resolveTile('V'); n++; } }
    for (const q of D.NUMERALS) if (!q.gone && c.x + 11 >= q.x && c.x - 11 < q.x + q.w && c.y + 4 >= q.y && c.y - 4 < q.y + 5) { q.gone = true; for (let j = 0; j < 6; j++) for (let i = 0; i < q.w; i++) { const x = q.x + i, y = q.y + j; if (z.inside(x, y)) z.cells[y * z.w + x] = z.resolveTile('V'); } fx.bits(z, q.x + q.w / 2, q.y + 2, { n: 40, glyphs: '█▓▪°.', colors: ['#d8d0e4', '#a8a0b8', '#7a7290'], speed: 46, life: 1, up: 14, w: q.w }); W.logOnce('dragon:hour:' + q.name, 'The dragon has eaten ' + q.name + '.', 'c-bad'); }
    D.fx.crack(z, c.x, c.y); if (n) { z.invalidate(); if (z.cells[z.player.y * z.w + z.player.x].name === 'a bitten hole') D.fallIn(z); }
  }
  // the wheels under the floor take you round and put you out by the spindle
  D.fallIn = (z) => { if (RL.carried(z) || z.fellT > z.t - 1.5) return; z.fellT = z.t; const p = z.player, q = D.pol(p.x, p.y), path = []; for (let i = 0; i <= 14; i++) { const c = at(q.m + i * 1.6, q.r + (13 - q.r) * i / 14); path.push([Math.round(c.x), Math.round(c.y)]); } RL.hurt(z, { raw: A.raw('dragon', N.raw.fall), name: 'the wheels under the floor', heavy: false }); W.logOnce('dragon:wheels', 'You fall in among the wheels, and they carry you round and drop you by the spindle.', 'c-bad'); if (!z.dying) RL.carry(z, { path, secs: 1.3, height: () => 0, over: true }); };

  function pick(z) {
    const B = z.brain, p = z.player, q = D.pol(p.x, p.y), ago = (n) => B.t - (B.since[n] == null ? -99 : B.since[n]), out = [], add = (n, w) => { if (w > 0 && n !== B.lastAct || n === 'lean' && w > 2) out.push([n, w]); }, on = B.feet.some((F) => F.st === 'on'), up = z.hand.k > D.floor(z);
    if (on && up && B.stood > N.lean.least * spent(B, N.tired.wait)) return ACTS.lean(z);
    add('lean', on && up && B.stood > 2.5 * (B.tired || 0) * N.tired.wait ? 3 : 0); add('stamp', ago('stamp') > 6 ? 2 : 0); add('tail', q.r > 60 ? 4 : 0); add('bite', !B.ray && ago('bite') > 11 ? (q.r > 58 ? 4 : 1.4) : 0); add('breath', !B.ray && ago('breath') > 22 && B.t > 14 ? 2 : 0);
    if (B.stage) { add('sweep', on && ago('sweep') > 15 && !B.ray ? 2 : 0); add('wing', ago('wing') > 18 && D.life && D.life.small(z) ? 1.6 : 0); }
    while (out.length) { let r = Math.random() * out.reduce((s, o) => s + o[1], 0), i = 0; while (i < out.length - 1 && (r -= out[i][1]) > 0) i++; if (ACTS[out[i][0]](z)) return true; out.splice(i, 1); } B.cd = 0.5; return false;
  }

  // the line of fire. It goes round the face once; a numeral still standing keeps what is behind it out of it
  const shaded = (m, r) => r > 66 && D.NUMERALS.some((n) => !n.gone && Math.abs(near(n.k * 5, m)) < n.w / 2 / 68 / TAU * 60 && r > 70);
  D.shaded = shaded;
  function ray(z, dt) {
    const B = z.brain, R = B.ray; if (!R) return; const v = 60 / now(B, N.turn); R.m += v * dt; R.gone += v * dt; z.data.scorch = Math.max(z.data.scorch || 0, Math.min(60, R.gone)); const p = z.player, q = D.pol(p.x, p.y), d = near(q.m, R.m) * TAU / 60 * q.r;
    if (Math.abs(d) < 2.2 && q.r > 5 && q.r < 78 && !shaded(q.m, q.r) && z.t - R.hit > 1.4 && !RL.carried(z)) { R.hit = z.t; RL.hurt(z, { raw: raw(z, 'ray'), name: 'the long breath', heavy: false }); }
    if (D.life) D.life.blowOut(z, (x, y) => { const s = D.pol(x, y); return s.r < 78 && Math.abs(near(s.m, R.m)) * TAU / 60 * s.r < 2.2; }, 'fire');
    if (R.gone >= 60) { B.ray = null; z.lastRay = z.t; B.fireTo = 0; if (!B.act || B.act.name !== 'bite') B.jawTo = 0; say(B, 'the breath is out'); }
  }

  // ---------------------------------------------------------------- stages
  const rest = (z) => { const B = z.brain, p = D.pol(z.player.x, z.player.y), m = 56 + Math.max(-3.2, Math.min(2.2, near(p.m, 56) * 0.14)), r = B.stage ? 60 : 71, q = at(m, r); return { x: q.x, y: q.y - (B.stage ? 1 : 0), up: B.stage ? 7 : 4 }; };
  function getUp(z) {
    const B = z.brain, w = z.wyrm; if (B.act && B.act.stop) B.act.stop(); B.act = null; B.ray = null; B.fireTo = 0; B.st = 'rise'; B.riseT = 0; for (const F of B.feet) { lift(z, F); F.st = 'off'; F.t = 99; const S = D.SHOULDER(z, F.i); if (F.i) Object.assign(F, { x: S.x, y: S.y, up: 8 }); const q = at(F.i ? 10 : 3.5, 50); move(F, { x: S.x - 8, y: S.y + 8, up: 5, a: F.i ? 35 : 38 }, 0.5 + 0.25 * F.i, E.out, () => move(F, { x: q.x, y: q.y, up: 0 }, 0.45, E.fall, () => land(z, F, 1))); }
    move(w.head, { x: at(57.5, 52).x, y: at(57.5, 52).y, up: 16 }, 1.6); B.jawTo = 1; W.log('The dragon gets up.', 'c-bad'); D.rise(z, 2.2); say(B, 'gets up');
  }
  function rising(z, dt) {
    const B = z.brain, w = z.wyrm; B.riseT += dt; z.hand.stuck = true; w.lie = smooth(Math.min(1, B.riseT / 2.4)); w.flash = Math.max(0, 0.4 - Math.abs(B.riseT - 1.6)); if (B.riseT < 2.6 && (B.rumble = (B.rumble || 0) - dt) <= 0) { B.rumble = 0.2; fx.shake(z, 7, 0.3); } w.spread = 0.7 * Math.sin(Math.min(1, B.riseT / 3.4) * Math.PI); w.flap = Math.sin(B.riseT * 3) * 0.4;
    if (B.riseT > 1.5 && !B.roared) { B.roared = true; D.fx.roar(z); } if (B.riseT < 3.5) return; w.lie = 1; w.spread = 0; w.flap = 0; w.flash = 0; z.open = true; B.stage = 1; B.st = 'fight'; B.jawTo = 0; B.cd = 2.2; toHand(z, B.feet[0], 1.2); toHand(z, B.feet[1], 1.9);
  }
  function lastMinute(z) {   // 6:59: everything it has is on the hand
    const B = z.brain, w = z.wyrm, h = z.hand; if (B.act && B.act.stop) B.act.stop(); B.act = null; B.ray = null; B.st = 'last'; B.pull = 0; h.swing = 0; h.held = 0; B.fireTo = 0; B.jawTo = 0.5; z.dim = 0; for (const b of z.rlBlows || []) b.cancel();
    for (const F of B.feet) { lift(z, F); F.st = 'grip'; move(F, () => post(z, F), 0.9, E.fall, () => { land(z, F, 0.8); F.x = post(z, F).x; plant(z, F); }); } const q = () => { const t = at(h.m, 53); return { x: t.x + 11, y: t.y - 3, up: 0 }; };
    move(w.head, q, 1.1, E.fall, () => { B.jawTo = 0.12; land(z, at(h.m, 53), 1); B.bit = true; }); B.headTo = q; B.dripT = 2.4; if (D.life) D.life.crowd(z); say(B, 'one minute to seven');
  }
  function lastFrame(z, dt) {
    const B = z.brain, h = z.hand, w = z.wyrm; if (D.life) D.life.frame(z, dt); if (!B.bit) return; const on = D.pushing(z), L = N.last, n = z.crowd || 0; B.pull = Math.max(0, Math.min(on ? 1 : 0.96, B.pull + (on ? dt * (1 + L.each * n) / L.push : dt * (0.1 * n - 0.6) / L.push))); if ((B.dripT -= dt) <= 0) { B.dripT = L.drip; drip(z); } h.held = B.pull * 0.98; h.flex = -0.16 * h.held - 1.5 * B.pull * B.pull; if (on && (B.shudder = (B.shudder || 0) - dt) <= 0) { B.shudder = 0.32 - 0.2 * B.pull; fx.shake(z, 2 + 9 * B.pull, 0.3); fx.bits(z, CX, CY, { n: 4 + Math.round(16 * B.pull), glyphs: '*\'.', colors: ['#ffe08a', '#ffb050', '#ffffff'], speed: 40, life: 0.5, up: 9 }); }
    for (const F of B.feet) if (!F.mv) { const p = post(z, F); F.x = p.x + Math.sin(z.t * 37 + F.i) * B.pull; F.y = p.y; F.grip = 1; } if (!w.head.mv) { const p = B.headTo(); w.head.x = p.x + Math.sin(z.t * 31) * B.pull; w.head.y = p.y; }
    if (B.pull >= 1) breaks(z);
  }
  // the fire it's holding in runs out round the iron in its teeth, and drops where you are. The pale ones aren't spared
  function drip(z) {
    const p = z.player, H = z.wyrm.head, x = p.x, y = p.y, cells = RL.disc(x, y, 9), tell = 1.15, x0 = H.x - 8, y0 = H.y + 2; const b = blow(z, { cells, tell, raw: raw(z, 'ray'), name: 'fire out of its mouth', heavy: false, onLand: () => { fx.wave(z, x, y, { r: 14, t: 0.35, glyphs: '^*\'', color: '#ffb050', thick: 3 }); fx.bits(z, x, y, { n: 26, glyphs: '^\'*.', colors: ['#ffe08a', '#ff8030', '#c84020'], speed: 30, life: 0.7, up: 10 }); if (D.life) D.life.blowOut(z, (i, j) => Math.hypot(i - x, (j - y) * AS) < 9, 'fire'); } });
    fx.add(z, { life: tell, layer: 'air', until: () => !b || b.done, draw(pen, t) { const k = t / tell; for (let i = 0; i < 9; i++) { const q = Math.max(0, k - i * 0.035), cx = x0 + (x - x0) * q, cy = y0 + (y - y0) * q - Math.sin(q * Math.PI) * 12, r = 2.6 - i * 0.25; for (let u = -r; u <= r; u++) for (let v = -r / AS; v <= r / AS; v++) fx.fire(pen, cx + u, cy + v, z.t, 1.05 - i * 0.1); } } });
  }
  function breaks(z) {
    const B = z.brain, h = z.hand, w = z.wyrm; if (D.life) D.life.quiet(z); for (const b of z.rlBlows || []) b.cancel(); B.st = 'gone'; B.goneT = 0; z.data.mark = 57; z.data.fell = true; for (const F of B.feet) { lift(z, F); const S = D.SHOULDER(z, F.i); move(F, { x: S.x - 6, y: S.y + 6, up: 4 }, 0.7); } h.off = true; h.broken = h.cells; h.cells = []; h.big = new Map(); w.head.stick = true; B.jawTo = 0.2; D.fx.breaks(z); fx.shake(z, 14, 0.8);
    move(w.head, { x: at(59, 66).x, y: at(59, 66).y - 2, up: 16 }, 1.1, E.out, () => move(w.head, { x: at(1.5, 118).x, y: at(1.5, 118).y - 8, up: 20 }, 1.2, E.fall)); W.log('The big hand comes off at the spindle.', 'c-bad'); say(B, 'the hand comes off');
  }
  function going(z, dt) {
    const B = z.brain, w = z.wyrm; B.goneT += dt; if (D.life) D.life.frame(z, dt); if (B.goneT > 1.1) w.lie = 1 - smooth(Math.min(1, (B.goneT - 1.1) / 1.2)) * 3.2; if (B.goneT > 1.5 && !B.wall) { B.wall = true; D.fx.wall(z); fx.shake(z, 14, 1); W.log('The dragon goes backwards through the wall with the hand in its mouth.', 'c-bad'); }
    if (B.goneT > 2.5) w.gone = true; if (B.goneT > 4.2 && !B.left) { B.left = true; say(B, 'over', JSON.stringify(B.n)); if (D.lastRun) D.lastRun(z); else D.won(z); }
  }
  // seven has struck: the books. The lawn calls it (dragon-life.js), and the clock itself if there is no lawn yet
  D.won = (z) => { const r = RL.beaten('dragon', { x: z.player.x, y: z.player.y }); console.log('[dragon] beaten', JSON.stringify(r)); if (r.first) { RL.firstPay('dragon'); if (D.firstLeft) D.firstLeft(); } const d = G.zoneData('tw_clock'); d.mark = 50; d.fell = false; return r; };

  // ---------------------------------------------------------------- every frame
  G.on('clockclack', (z, k, dir) => {
    const B = z.brain; if (!B) return; if (B.st === 'sleep') { if (dir < 0) return; wake(z); }   // going straight for the hand wakes it too: the first stone does it
    if (dir > 0) { B.n.won++; const won = z.won || (z.won = {}); won[k] = (won[k] || 0) + 1; if (won[k] >= N.groove && k > (z.groove || 0)) { z.groove = k; const s = D.STONES[k % 60]; fx.bits(z, s.x, s.y, { n: 20, glyphs: '*▪', colors: ['#ffffff', '#ffe08a'], speed: 24, life: 0.8, up: 8 }); say(B, 'groove at', k); } if (D.life) D.life.win(z, k); }
    else if (D.life) D.life.lose(z, k + 1);
    say(B, dir > 0 ? 'won' : 'lost', dir > 0 ? k : k + 1); if (dir < 0) return;
    for (const m of N.mark) if (k >= m && m > z.data.mark) z.data.mark = m;
    if (k >= 59) lastMinute(z); else if (B.st === 'rise') return; else if (k >= 54 && B.stage < 1) getUp(z); else if (k >= 57 && B.stage < 2) { B.stage = 2; B.run = 0; W.log('The dragon opens its wings and keeps them open.', 'c-bad'); D.fx.roar(z); B.cd = Math.max(B.cd, 1.6); for (const F of B.feet) if (F.st === 'off') toHand(z, F, 1.0); }
    else if (k < 59 && ++B.run >= now(B, N.grab) + (B.tired > 0.35 ? 1 : 0)) { B.run = 0; B.flinch = 0; for (const F of B.feet) if (F.st === 'off' && F.t > 0.1) toHand(z, F, 1.0); say(B, 'grabs for it at', k); }
  });
  const drawnFrame = D.frame;
  D.frame = (z, dt) => {
    if (drawnFrame) drawnFrame(z, dt); if (z.wind) winding(z, dt); const B = z.brain, w = z.wyrm; if (!B || !w || z.dying) return; B.t += B.st === 'sleep' ? 0 : dt;
    // alive: it breathes, looks at you, and works its claws when the hand strains
    const H = w.head, calm = B.st === 'sleep' ? 0.9 : B.act ? 2.6 : 1.7; w.breath += dt * calm; w.wake = Math.max(0, Math.min(1, w.wake + (B.st === 'sleep' ? -dt : dt * 0.6)));
    const to = (k, v, r) => { H[k] += Math.max(-r * dt, Math.min(r * dt, v - H[k])); }; to('eye', B.st === 'sleep' ? 0 : B.flinch > 0 ? 0.2 : 1, B.flinch > 0 ? 9 : 1.4); if (!(B.act && B.act.name === 'bite' && H.mv == null && z.find('tw_dragonjaw'))) to('jaw', Math.max(B.jawTo || 0, B.gasp > 0 ? 0.42 : 0) + (B.flinch > 0 ? 0.6 : 0), 3.4); to('fire', B.fireTo || 0, 1.3);
    to('gaze', Math.max(-1, Math.min(1, (z.player.x - H.x + 4) / 30)), 3); if (B.flinch > 0) B.flinch -= dt; if (H.hurt > 0) H.hurt -= dt;
    moving(H, dt); for (const F of B.feet) { moving(F, dt); if (F.track) F.track(); F.hurt = Math.max(0, (F.hurt || 0) - dt); }
    w.feet = B.feet.filter((F) => F.st !== 'none'); if (B.st === 'sleep') { const h0 = HEAD0(); H.y = h0.y + 0.5 * Math.sin(w.breath); z.hand.stuck = true; B.doze = (B.doze || 0) + dt; if (D.pushing(z) && z.hand.load > 0.3 || B.awake && B.doze > 1.2) wake(z); return; }
    if (B.st === 'rise') return rising(z, dt); if (B.st === 'last') return lastFrame(z, dt); if (B.st === 'gone') return going(z, dt);
    if (B.stage > 1) w.spread = Math.min(1, w.spread + dt * 0.6); else if (!B.act || B.act.name !== 'wing') w.spread = Math.max(0, w.spread - dt * 0.8);
    // the head hangs over the hall and drifts after you
    if (!H.mv && !(B.act && (B.act.name === 'bite' || B.act.name === 'breath')) && !B.ray) { const q = rest(z), k = Math.min(1, dt * 1.1); H.x += (q.x + 1.6 * Math.sin(B.t * 0.7) - H.x) * k; H.y += (q.y + 0.8 * Math.sin(w.breath) - H.y) * k; H.up += (q.up + Math.sin(w.breath) * 0.8 - H.up) * k; }
    const h = z.hand; let any = false; B.lean = B.act && B.act.name === 'lean' ? B.lean : Math.max(0, (B.lean || 0) - dt * 3);
    for (const F of B.feet) {
      if (F.st === 'on') { any = true; const p = post(z, F), lean = (B.lean || 0) * 2.2, a = h.m * TAU / 60, k = Math.min(1, dt * 16); F.x += (p.x - Math.cos(a) * lean + (h.load > 0.2 ? Math.sin(z.t * 21) * 0.5 * h.load : 0) - F.x) * k; F.y += (p.y - Math.sin(a) * lean / AS - F.y) * k; F.a = p.a; F.grip = Math.max(B.lean || 0, Math.min(1, h.load * 2)); if (F.e) { const x = Math.round(F.x), y = Math.round(F.y); if (x !== F.e.x || y !== F.e.y) { F.e.x = x; F.e.y = y; clear(z, F.e); } } }
      else if (F.st !== 'none') { F.grip = Math.max(0, (F.grip || 0) - dt * 4); if (F.st === 'off') { F.t -= dt; if (!F.mv) { F.x += Math.sin(z.t * 24) * 0.35 * Math.max(0, F.t - 1.2); F.grip = 1; } if (F.t <= 0) { if (F.i && !B.stage) home(z, F); else toHand(z, F); } } }
    }
    if (B.waking && B.feet.every((F) => F.st === 'on' || F.st === 'off' || F.i && !B.stage)) B.waking = false; h.stuck = any || !!h.lifted || B.waking; if (any) B.stood += dt; ray(z, dt); if (D.life) D.life.frame(z, dt);
    if (z.open && D.bodyAt(z, z.player.x, z.player.y)) D.inside(z); tire(z, dt); if (B.gasp > 0) B.gasp -= dt; if (B.act) { if (B.act.step(dt)) end(z); } else if ((B.cd -= dt) <= 0) pick(z);
  };
})();
