// THE SIX KNIGHTS (62, part 3). One body among six ghosts. What anybody is hurt by is decided here; how it looks is in hold-fx.js.
//
// SEVEN PLACES (K.slots) stand in a FIGURE that moves (FIG: where place i is at time t). Knights (K.men) keep to their places;
// a place with nobody in it is empty. One man HAS the body (K.has): only he strikes, only he can be struck. A blow of yours
// sends the body one place on, away from you; when he has struck he hands it on himself, the way it was last going. It passes
// over an empty place, unless you're standing in it: then it stops on you (K.yours) and you have one great blow.
//   phases: intro, figure, sortie (the man with the body comes out for you), yours, end. Two left: `duel`. One left: `last`.
// In an empty place you are carried with it (K.ride), over tombs as well.
(function () {
  const W = G.world, AS = W.CELL_ASPECT, HD = G.hold, RL = G.realm, F = W.fx, C = { x: 131, y: 108 };
  const HALL = { x0: 63, y0: 80, x1: 199, y1: 136 }, WIDE = 13, ROW = WIDE / AS, PACE = 8.4, PASS = 0.44, HAND = 1.6;   // places apart, columns a second, seconds the armour flies, seconds they have to turn on you
  const BOX = { x: 4.5, y: 2.6 };           // half a place: a little more than its mark
  const ANSWER = 14;                        // your blow sends the body on, and the one it goes to swings at you as he fills, if you're within this many columns: without it, striking without a pause kept you safe, because he never got a swing in (the owner, 2026-12-28: "cheese where the boss just straight can't hit you")
  const NOTCH = [0.14, 0.14, 0.14, 0.14, 0.14, 0.3];   // each knight's share of the bar, the last one's twice as long
  const BLOWS = 48;                         // more than a boss's 28: every cell of him can be struck, and a great blow is worth a whole knight (six)
  // knock is in scale-1 cells: 2 is six columns here
  const raw = (how) => RL.T.raw('hold', how), log = (...a) => console.log('[hold]', ...a), dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS), clamp = G.clamp;
  const wrap = (i, n) => ((i % n) + n) % n;

  // ---------------------------------------------------------------- the figures: place i at time t. mid: the odd place out
  const FIG = {
    rank: { secs: 11, mid: [2, 3, 4], cold: true, set(K, p) { K.ax = K.n % 2 ? 'y' : 'x'; K.sg = K.ax === 'x' ? (p.y > C.y ? 1 : -1) : p.x > C.x ? 1 : -1; if (K.ax === 'x') K.sg = p.y > C.y ? 1 : -1; },
      at(K, i, t) { return K.ax === 'x' ? { x: C.x + (i - 3) * WIDE, y: C.y - K.sg * 23 + K.sg * t * PACE / AS } : { x: C.x - K.sg * 46 + K.sg * t * PACE, y: C.y + (i - 3) * ROW }; }, dir: (K) => (K.ax === 'x' ? [0, K.sg] : [K.sg, 0]),
      skip(K, p) { const x = K.ax === 'x', v = x ? PACE / AS : PACE, most = x ? 16 : 40, off = () => (x ? K.sg * (p.y - C.y) + 23 : K.sg * (p.x - C.x) + 46); let s = Math.max(0, (off() - most) / v); if (s > 5) { K.sg = -K.sg; s = Math.max(0, (off() - most) / v); } return s; } },
    wheel: { secs: 12, mid: [2, 3, 4], set(K, p) { K.sg = K.n % 2 ? 1 : -1; K.a0 = K.z && p ? Math.atan2((p.y - C.y) * AS, p.x - C.x) : 0; }, at(K, i, t) { const a = K.a0 + K.sg * t * 0.5, r = (i - 3) * WIDE; return { x: C.x + Math.cos(a) * r, y: C.y + Math.sin(a) * r / AS }; } },
    ring: { secs: 12, mid: [6], round: true, set(K, p) { K.sg = K.n % 2 ? 1 : -1; K.o = { x: clamp(p.x, C.x - 34, C.x + 34), y: clamp(p.y, C.y - 12, C.y + 12) }; }, at(K, i, t) { return i === 6 ? K.o : { x: K.o.x + Math.cos(i * Math.PI / 3 + K.sg * t * 0.36) * 23, y: K.o.y + Math.sin(i * Math.PI / 3 + K.sg * t * 0.36) * 23 / AS }; } },
    crossing: { secs: 9.5, mid: [3], cold: true, set() {}, at(K, i, t) { const d = Math.min(46, t * PACE / AS); return i === 3 ? C : i < 3 ? { x: C.x - 33 + i * 26, y: C.y - 22 + d } : { x: C.x - 20 + (i - 4) * 26, y: C.y + 22 - d }; }, dir: (K, i) => (i === 3 ? [0, 0] : [0, i < 3 ? 1 : -1]) },
    duel: { secs: 1e9, mid: [6], round: true, set(K, p) { K.sg = 1; K.o = { x: p.x, y: p.y }; }, at(K, i, t) { return i === 6 ? K.o : { x: K.o.x + Math.cos(i * Math.PI / 3 + t * 0.55) * 24, y: K.o.y + Math.sin(i * Math.PI / 3 + t * 0.55) * 24 / AS }; } },
    last: { secs: 1e9, mid: [6], set(K) { K.sg = 1; }, at(K, i, t) { return i === 6 ? C : { x: C.x + Math.cos(i * Math.PI / 3 + t * 0.1) * 36, y: C.y + Math.sin(i * Math.PI / 3 + t * 0.1) * 36 / AS }; } },
  };
  const ROUND = ['rank', 'ring', 'wheel', 'crossing'];
  HD.FIG = FIG;

  G.registerEnemy({ id: 'holdknights', name: 'the six', glyph: 'A', color: '#cfd8c0', hp: 1000, atk: 0, def: 0, speed: 1, sight: 300, boss: true, unique: false, dayOk: true, footprint: true, spriteWhole: true, noSting: true, noReel: true, drops: { fireflies: 0 },
    desc: 'Six ghostly knights, who only have one suit of armour and take turns wearing it.', spriteColor: (ch, i, j, e) => (e.art ? e.art.fg[j][i] : '#cfd8c0'), spriteBg: (ch, i, j, e) => (e.art ? e.art.bg[j][i] : null), ai: () => {}, onDamage: (e, n, o, z) => struck(e, n, o, z) });
  const NONE = ['\u00a0'];

  // ---------------------------------------------------------------- setting up
  const living = (K) => K.men.filter((m) => !m.dead);
  HD.fight = (z, from) => {
    const p = z.player, e = z.spawn({ kind: 'enemy', enemy: 'holdknights', id: 'holdknights', x: C.x, y: C.y }), f = RL.fight('knights', e, z); e.hp = e.maxHp = Math.round(RL.T.hp('hold', BLOWS) * f.hp); e.engaged = true; e.sprite = NONE; e.glyph = NONE[0]; e.solid = false;
    const K = z.kn = { z, e, f, atk: f.atk, t: 0, n: 0, dir: 1, on: 0, phase: 'intro', pt: 0, fig: 'rank', ft: 0, moving: false, slots: [], men: [], shots: [], left: [], ride: null, scars: [], lit: [], cold: 0 };
    K.men = ['sword', 'axe', 'pick', 'sword', 'axe', 'pick'].map((w, i) => ({ i, weapon: w, x: 0, y: 0, slot: i < 3 ? i : i + 1, face: 1, pose: 'stand' })); K.ax = 'x'; K.sg = 1; K.slots = Array.from({ length: 7 }, (_, i) => ({ i, x: C.x + (i - 3) * WIDE, y: C.y, weapon: 'own' }));
    for (const m of K.men) { const g = from && from[m.i]; m.x = g ? g.x : K.slots[m.slot].x; m.y = g ? g.y : K.slots[m.slot].y; }
    K.tombs = HD.TOMBS.map(([x, y]) => { const cells = []; for (let j = -4; j <= 4; j++) for (let i = -10; i <= 10; i++) if (z.tileSolid(x + i, y + j)) cells.push([x + i, y + j, z.def.map[y + j][x + i]]); return { x, y, hp: 2, cells }; });
    K.lamps = [[-46, -14], [-16, -18], [16, -18], [46, -14], [-50, 6], [-18, 4], [18, 4], [50, 6], [-34, 20], [0, 22], [34, 20]].map(([a, b], i) => z.spawn({ kind: 'thing', id: 'hold-glow' + i, x: C.x + a, y: C.y + b, hidden: true, solid: false, verb: null, name: 'corpse light', light: { radius: 9, color: '#b8dcb0', intensity: 0.62 } }));
    K.before = new Set(z.fxs || []); HD.fxFight(z, K); W.log('The six knights stop marching. A suit of armour gets up off the floor, one piece at a time, and goes to find one of them to wear it.', 'c-bad'); log('the fight', JSON.stringify(f), 'hp', e.maxHp); return K;
  };

  // which place he stands in, and who goes where when a figure begins. Everybody walks there; nobody jumps
  function form(K, fig) {
    const z = K.z, p = z.player, men = living(K), q = FIG[fig]; K.n++; K.fig = fig; if (fig === 'ring') K.ringN = K.n; K.ft = K.fs = K.halt = 0; K.back = K.turned = false; if (K.sev) { K.sev.cancel(); K.sev = null; } K.sevT = 1.2; if (K.e.risers && K.n % 2 === 0) riser(K); K.moving = false; K.phase = 'figure'; K.pt = 0; q.set(K, p); K.ft = K.fs = q.skip ? q.skip(K, p) : 0; K.ride = null;   // skip: seconds of it already marched, so that it doesn't begin where you can't see it
    const clear = q.mid.filter((i) => { const a = q.at(K, i, K.ft + 1.5); return !K.tombs.some((t) => t.hp > 0 && Math.abs(t.x - a.x) < 14 && Math.abs(t.y - a.y) < 6); }), mids = clear.length ? clear : q.mid;   // the empty place doesn't begin on a tomb if it can help it
    const mid = mids[Math.floor(Math.random() * mids.length)], rest = [0, 1, 2, 3, 4, 5, 6].filter((i) => i !== mid), gone = K.men.filter((m) => m.dead), empty = new Set([mid]);
    // the places the dead have left are spread along the figure
    gone.forEach((m, i) => { const k = rest[Math.floor((i + 0.5) * rest.length / gone.length)]; empty.add(k); K.slots[k].weapon = m.weapon; }); while (empty.size < 1 + gone.length) empty.add(rest.find((i) => !empty.has(i)));
    K.slots.forEach((s) => { const a = q.at(K, s.i, K.ft); s.x = a.x; s.y = a.y; }); K.slots[mid].weapon = gone.length ? gone.reduce((a, b) => (b.t > a.t ? b : a)).weapon : 'own'; K.mid = mid;   // the empty place holds what the last to fall was holding
    // whoever has the armour takes the place nearest you; the others the ones nearest them
    const open = K.slots.filter((s) => !empty.has(s.i)), him = K.has || (K.pass && K.pass.to !== 'you' && K.pass.to); if (him && !him.dead) { him.out = false; him.pose = 'stand'; const s = open.reduce((a, b) => (dist(b, p) < dist(a, p) ? b : a)); open.splice(open.indexOf(s), 1); him.slot = s.i; }
    for (const m of men) { if (m === him) continue; m.out = false; m.pose = 'stand'; const s = open.reduce((a, b) => (dist(b, m) < dist(a, m) ? b : a)); open.splice(open.indexOf(s), 1); m.slot = s.i; }
    log('figure', fig, 'empty', [...empty].join(','), 'left', men.length);
  }
  const manAt = (K, i) => living(K).find((m) => m.slot === i && !m.out), isEmpty = (K, i) => !living(K).some((m) => m.slot === i && !m.out);
  const counts = (K, i) => isEmpty(K, i) && (i === K.mid || living(K).length === 1);   // only one empty place takes you with it. The ones the fallen left are only gaps
  const inSight = (K, by, not) => living(K).filter((w) => w !== not && seen(K, w)).sort((a, b) => dist(a, by) - dist(b, by))[0];
  const seen = (K, m) => Math.abs(m.x - K.z.player.x) < W.VIEW_W / 2 - 4 && Math.abs(m.y - K.z.player.y) < W.VIEW_H / 2 - 3;
  const inPlace = (K) => { const p = K.z.player; if (K.ride) return K.ride.slot; const s = K.slots.find((q) => counts(K, q.i) && Math.abs(p.x - q.x) <= BOX.x && Math.abs(p.y - q.y) <= BOX.y); return s ? s.i : -1; };

  // ---------------------------------------------------------------- the body goes on
  // d: which way along the figure; by: 'you' or 'him'
  function hand(K, d, by) {
    const m = K.has; if (!m || K.pass) return; const you = inPlace(K), q = FIG[K.fig], men = living(K); K.dir = d; K.owed = by === 'you'; let to = null, steps = 0;
    if (men.length === 1) {   // the last one has only empty places: two on by himself, one on by your blow
      const s = wrap(m.slot + (by === 'you' ? d : 2 * d), 7); if (s === you) to = 'you'; else { m.slot = s; to = m; m.weapon = ['sword', 'axe', 'pick'][s % 3]; } steps = 2;
    } else if (q.round && you === 6) to = 'you';   // across the middle, and you're in it
    else {
      const N = q.round ? 6 : 7; let s = m.out ? m.slot : m.slot;
      for (let k = 1; k <= N && !to; k++) { s = wrap(s + d, N); if (s === you && s !== m.slot) to = 'you'; else { const o = living(K).find((w) => w.slot === s && w !== m); if (o) to = o; } steps = k; }
    }
    if (!to) return;
    if (to !== 'you' && men.length > 1 && !seen(K, to)) {   // never to somebody off the picture, if there is anybody on it
      const near = inSight(K, m, m); if (near) to = near; else if (seen(K, m) && by === 'him') { K.on = 0.4; return; }
    }
    m.pose = 'stand'; if (K.swing) { if (K.swing.left() > 0.3) K.swing.cancel(); K.swing = null; }
    // until you have once had it on: every figure it stops over the empty place first, in pieces, and waits a moment to see if anybody is in there
    if (men.length > 1 && K.hungN !== K.n && K.phase === 'figure' && !HD.mem().had) { K.hungN = K.n; K.hang = { from: { x: m.x, y: m.y }, t: 0, fly: clamp(dist(m, K.slots[K.mid]) / 40, 0.5, 1), stay: 1.5, next: to === 'you' ? men.filter((w) => w !== m)[0] : to }; K.has = null; K.e.sprite = NONE; K.e.solid = false; log('it hangs over the empty place', K.mid); return; }
    K.pass = { from: { x: m.x, y: m.y }, a: m, to, t: 0, d: PASS * (1 + 0.14 * Math.min(4, steps - 1)) }; K.has = null; K.e.sprite = NONE; K.e.solid = false; if (to !== 'you') { K.e.x = Math.round(to.x); K.e.y = Math.round(to.y); }
    if (men.length === 1 && to !== 'you') { m.run = { x: m.x, y: m.y }; m.out = false; }
  }
  // once in every figure it comes round to you, if you are in the empty place: the shorter way
  const toYou = (K) => { const you = inPlace(K), q = FIG[K.fig], N = q.round ? 6 : 7; if (you < 0 || K.gave === K.n || q.round) return K.dir; const a = wrap(you - K.has.slot, N); return a <= N - a ? 1 : -1; };
  // away from you: the way along the figure that takes it farther from where you stand
  const away = (K) => { const m = K.has, p = K.z.player, N = FIG[K.fig].round ? 6 : 7, one = living(K).length === 1 ? 7 : N, a = K.slots[wrap(m.slot + 1, one)], b = K.slots[wrap(m.slot - 1, one)], x = m.x - p.x, y = (m.y - p.y) * AS, dot = (s) => { const u = s.x - m.x, v = (s.y - m.y) * AS; return (u * x + v * y) / (Math.hypot(u, v) || 1); }; return dot(a) >= dot(b) ? 1 : -1; };
  const keyNow = () => Math.max(0, ...W.held.values());   // which press the key now down is
  function struck(e, n, o, z) {
    const K = z.kn; if (!K || K.e !== e || !K.has || K.on < 0.12 || K.phase === 'end') return 0; 
    if (!o.at && o.src !== 'melee') n *= 0.4;   // stings and sparks find little that isn't plate
    // his shield is between you while he is about something else; not once his weapon is in the floor
    else if (o.at && K.s && !['back', 'strike'].includes(K.has.pose) && (o.at.x - K.has.x) * K.has.face <= -3 && Math.abs(o.at.y - K.has.y + 1) <= 2) return 0;
    if (K.swing && (o.at || o.src === 'melee')) { HD.fxClang(z, K.has, z.player); return 0; }   // his arm is up and his shield is in front of it: get out of the way, and hit him when his weapon is in the floor
    K.hitAt = K.t; K.hitKey = keyNow();
    const floor = notchFloor(K), hp = Math.max(floor, e.hp - n), dealt = e.hp - hp; HD.fxClang(z, K.has, z.player);
    if (hp <= floor + 0.5) { kill(K, [K.has], true); return dealt; }
    if (o.src === 'melee' || o.at) {
      const d = away(K); hand(K, d, 'you'); if (K.phase === 'sortie') nextSortie(K); }
    return dealt;
  }
  const notchFloor = (K, more = 0) => { let left = 1; for (let i = 0; i <= 6 - living(K).length + more && i < 6; i++) left -= NOTCH[i]; return Math.max(0, left) * K.e.maxHp; };

  // ---------------------------------------------------------------- it stops on you
  function yours(K, slot) {
    const z = K.z, p = z.player; K.gave = K.n; K.hang = null; HD.mem().had = true; K.phase = 'yours'; K.pt = 0; K.moving = false; K.yours = { slot, weapon: K.slots[slot].weapon, free: !W.held.size, t: 0 }; K.ride = null; K.shots = [];
    K.yours.blow = RL.blow(z, { cells: RL.disc(p.x, p.y, 34), tell: HAND, raw: raw('heavy') * K.atk, name: 'all of them at once', by: K.e, heavy: true, color: '#7a5a1c', onLand: () => { if (!K.yours) return; K.yours = null; HD.fxAll(z, K, p); W.log('You wait too long, and all the knights hit you at once.', 'c-bad'); passFrom(K, far(K)); K.phase = 'break'; K.pt = 0; } });
    HD.fxDon(z, K); log('the body stops on you at place', slot, K.yours.weapon);
  }
  // who gets it when it leaves you or a fallen man: somebody you can see, well out of reach. And it flies slowly enough to follow
  const far = (K) => { const p = K.z.player, off = (m) => Math.abs(dist(m, p) - 30) + (Math.abs(m.x - p.x) > 55 || Math.abs(m.y - p.y) > 18 ? 100 : 0); return living(K).reduce((a, b) => (off(b) < off(a) ? b : a)); };
  const slow = (a, b) => clamp(dist(a, b) / 34, 0.8, 1.4);
  const passFrom = (K, to) => { const p = K.z.player; K.has = null; K.pass = { from: { x: p.x, y: p.y }, a: null, to, t: 0, d: slow(p, to) }; K.e.x = Math.round(to.x); K.e.y = Math.round(to.y); };
  const REACH = { own: (a, b) => Math.hypot(a, b) < 18, sword: (a, b, dx, dy) => { const u = a * dx + b * dy, v = Math.abs(a * dy - b * dx); return Math.hypot(a, b) < 11 || (u > 0 && u < 44 && v < 9); }, axe: (a, b, dx, dy) => { const u = a * dx + b * dy, v = Math.abs(a * dy - b * dx); return Math.hypot(a, b) < 11 || (u > 0 && u < 60 && v < u * 0.55 + 3); }, pick: (a, b) => Math.hypot(a, b) < 26 };
  function great(K, dx, dy) {
    const z = K.z, p = z.player, Y = K.yours; K.yours = null; Y.blow.cancel(); const hit = living(K).filter((m) => REACH[Y.weapon](m.x - p.x, (m.y - p.y) * AS, dx, dy)).sort((a, b) => dist(a, p) - dist(b, p)), n = hit.length, own = G.stats().atk;
    HD.fxGreat(z, K, Y.weapon, dx, dy, hit); log('great blow', Y.weapon, 'reaches', n); K.phase = 'break'; K.pt = 0;
    if (n) {
      const e = K.e, dmg = own * (living(K).length === 1 ? 5 : n ? 99 : 0), was = e.hp, floor = notchFloor(K)   /* one of them at most */; e.hp = Math.max(floor, e.hp - dmg); z.float(p.x, p.y - 4, '-' + Math.round(was - e.hp), '#ffe9a0');
      const down = []; while (living(K).length - down.length > 0 && e.hp <= notchFloor(K, down.length) + 0.5 && down.length < n) down.push(hit[down.length]); if (down.length) return kill(K, down, false);
    }
    passFrom(K, far(K));
  }

  // ---------------------------------------------------------------- one fewer
  function kill(K, men, byHand) {
    const z = K.z, p = z.player; for (const m of men) { m.dead = true; m.out = false; m.t = K.t; K.lit.push({ i: K.lit.length, x: m.x, y: m.y, t: K.t }); HD.fxDies(z, K, m); log('one fewer: the', m.weapon, living(K).length, 'left'); }
    if (K.swing) { K.swing.cancel(); K.swing = null; } K.shots = [];
    const left = living(K); if (!left.length) return end(K); K.e.hp = Math.max(1, K.e.hp); K.e.sprite = NONE; K.e.solid = false; K.has = null; K.phase = 'break'; K.pt = 0;
    W.log(left.length === 1 ? 'The last knight looks round at the six empty places, and then at you.' : left.length === 2 ? 'The last two knights stop marching.' : 'One of the knights falls, and his helmet rolls away across the floor. The others leave his place empty.', 'c-ff');
    const to = byHand ? left.reduce((a, b) => (dist(b, men[0]) < dist(a, men[0]) ? b : a)) : far(K); K.pass = { from: byHand ? { x: men[0].x, y: men[0].y } : { x: p.x, y: p.y }, a: null, to, t: 0, d: slow(byHand ? men[0] : p, to) }; K.e.x = Math.round(to.x); K.e.y = Math.round(to.y);
  }
  function end(K) {
    const z = K.z; K.phase = 'end'; K.pt = 0; K.has = null; K.pass = null; K.yours = null; off(K); K.e.sprite = NONE; K.e.hp = 0; for (const b of (z.rlBlows || [])) b.cancel(); K.e.dead = true; z.remove(K.e); HD.fxEnd(z, K);
    const first = !RL.dead('knights'); RL.beaten('knights', { x: C.x, y: C.y }); if (first) { RL.firstPay('hold'); if (G.data.items.holdiron) G.give('holdiron', 6); } W.log('There\'s nobody left to wear the armour, and it falls on the floor with a CLONK.', 'c-ff'); log('the end after', K.t.toFixed(1), 's');
    K.endAt = K.t; HD.breaches(z, true);
  }

  // ---------------------------------------------------------------- what he does with it
  const bodyBox = (m) => ({ x0: Math.round(m.x) - 5, x1: Math.round(m.x) + 5, y0: Math.round(m.y) - 4, y1: Math.round(m.y) + 2 });
  const gapTo = (K, m) => { const p = K.z.player, b = bodyBox(m), dx = Math.max(b.x0 - p.x, 0, p.x - b.x1), dy = Math.max(b.y0 - p.y, 0, p.y - b.y1); return Math.hypot(dx, dy * AS); };
  function swing(K, m) {
    const z = K.z, p = z.player, a = Math.atan2((p.y - m.y) * AS, p.x - m.x), cells = []; for (let j = -9; j <= 9; j++) for (let i = -17; i <= 17; i++) { const d = Math.hypot(i, j * AS); if (d > 16) continue; const q = Math.abs(Math.atan2(Math.sin(Math.atan2(j * AS, i) - a), Math.cos(Math.atan2(j * AS, i) - a))); if (q < 1.15 || d < 6) cells.push({ x: Math.round(m.x) + i, y: Math.round(m.y) + j }); }
    m.pose = 'raise'; m.face = p.x >= m.x ? 1 : -1; K.swing = RL.blow(z, { cells, tell: 0.72, raw: raw('medium') * K.atk, name: 'a knight\'s ' + m.weapon, by: K.e, heavy: false, knock: 2, onLand: () => { m.pose = 'strike'; m.struck = K.t; HD.fxSwing(z, m, a); K.swing = null; K.after = 0.65; } });   // after: his weapon is in the floor, and this is when to hit him
  }
  function lane(K, from, a, long, half) { const out = [], c = Math.cos(a), s = Math.sin(a), z = K.z; let end = long; for (let u = 6; u < long; u++) { const X = Math.round(from.x + c * u), Y = Math.round(from.y + s * u / AS); if (!z.inside(X, Y) || z.opaqueAt(X, Y)) { end = u - 6; break; } if (z.tileSolid(X, Y)) { end = u - 4; break; } } for (let y = -40; y <= 40; y++) for (let x = -100; x <= 100; x++) { const u = x * c + y * AS * s, v = Math.abs(-x * s + y * AS * c); if (u > -3 && u < end + 5 && v <= half) out.push({ x: Math.round(from.x) + x, y: Math.round(from.y) + y }); } return { cells: out, end: Math.max(4, end) }; }
  const crack = (K, x, y, why) => { const z = K.z, t = K.tombs.find((q) => q.hp > 0 && Math.abs(q.x - x) < 14 && Math.abs(q.y - y) < 6); if (!t) return false; t.hp--; HD.fxStone(z, t, t.hp <= 0); if (t.hp <= 0) for (const [a, b] of t.cells) z.setTile(a, b, HD.RUBBLE); log('a tomb', t.hp ? 'cracks' : 'is rubble', why); return true; };
  // each sortie is a list of steps in time; `who` is out of his place while it lasts
  const SORTIE = {
    sword(K, m, k) {
      const z = K.z, p = z.player, S = K.s; if (!S.go && !S.blow && k > 0.25) { const a = Math.atan2((p.y - m.y) * AS, p.x - m.x), L = lane(K, m, a, Math.min(80, dist(m, p) + 15), 5); S.L = L; S.a = a; m.face = Math.cos(a) >= 0 ? 1 : -1; m.pose = 'level'; S.blow = RL.blow(z, { cells: L.cells, tell: 0.95, raw: raw('heavy') * K.atk, name: 'the sword knight\'s rush', by: K.e, heavy: true, knock: { dx: Math.abs(Math.cos(a)) > 0.4 ? Math.sign(Math.cos(a)) : 0, dy: Math.abs(Math.sin(a)) > 0.4 ? Math.sign(Math.sin(a)) : 0, n: 1 }, until: () => K.has !== m, onLand: () => { S.go = { t: 0, x: m.x, y: m.y }; HD.fxRush(z, K, m, a, L.end); } }); S.t0 = K.t; }
      if (S.go) { S.go.t += K.dt; const q = Math.min(1, S.go.t / 0.22); m.x = S.go.x + Math.cos(S.a) * S.L.end * q; m.y = S.go.y + Math.sin(S.a) * S.L.end / AS * q; if (q === 1 && !S.hit) { S.hit = true; m.pose = 'back'; S.stun = crack(K, m.x + Math.cos(S.a) * 8, m.y + Math.sin(S.a) * 4, 'by the rush') ? 0.9 : 0; } if (S.go.t > 3 + (S.stun || 0)) { S.n = (S.n || 0) + 1; if (S.n >= S.times) return true; S.go = S.blow = S.hit = null; K.s.t = 0; m.pose = 'stand'; } }
    },
    axe(K, m, k) {
      const S = K.s, p = K.z.player; S.n = S.n || 0; m.face = p.x >= m.x ? 1 : -1; const T = 0.95, q = k - 0.3 - S.n * T; if (S.n >= S.times * 2 + 1) return q > 0.3; if (q > 0 && !S.aim) { S.aim = { a: Math.atan2((p.y - m.y) * AS, p.x - m.x), t: K.t }; m.pose = 'raise'; }
      if (S.aim && q > 0.55) { K.shots.push({ kind: 'axe', x: m.x + Math.cos(S.aim.a) * 6, y: m.y + Math.sin(S.aim.a) * 3, a: S.aim.a, v: 62, t: 0, how: 'medium', name: 'a thrown axe' }); m.pose = 'strike'; S.aim = null; S.n++; }
    },
    pick(K, m, k) {
      const S = K.s; m.pose = k < 1.05 || (k > 1.6 && k < 2.1) ? 'raise' : 'strike'; S.ring = k < 1.05 ? 0 : k < 2.1 ? 1 : 2;
      if (S.ring !== S.was) { if (S.ring > 0) { for (let i = 0; i < 8; i++) K.shots.push({ kind: 'pick', x: m.x, y: m.y, a: (i + (S.ring === 2 ? 0.5 : 0)) * Math.PI / 4, v: 34, t: 0, how: 'medium', name: 'a ring of picks', ring: K.t }); HD.fxPlant(K.z, m); } S.was = S.ring; } return k > 3.4;
    },
  };
  function sortie(K, times) { K.phase = 'sortie'; K.pt = 0; K.moving = false; K.times = times; K.s = null; }
  function nextSortie(K) { K.times--; K.s = null; }
  function sortieFrame(K) {
    if (K.pass || !K.has) return; const m = K.has; if (K.times <= 0) { m.out = false; m.pose = 'stand'; K.phase = 'break'; K.pt = 0; return; }
    if (!K.s) { K.s = { t: 0, who: m, times: living(K).length > 4 ? 2 : 1 }; m.out = living(K).length > 1; } K.s.t += K.dt; if (SORTIE[m.weapon](K, m, K.s.t)) { m.pose = 'stand'; nextSortie(K); hand(K, K.dir, 'him'); }
  }

  // ---------------------------------------------------------------- harder: the steps (62, "Step 1 and step 2") and the rematch's rounds
  // step 1, about turn: past the middle of a figure it halts, all the heads swing round, and it goes back the way it came, the body too
  function drill(K, dt, n, q) {
    K.fs += dt; if (K.f.step >= 1 && n > 2 && !K.turned && K.fs > q.secs * 0.5 && K.has) { K.turned = true; K.halt = 0.8; K.back = true; K.dir = -K.dir; for (const m of living(K)) m.face = -(m.face || 1); W.logOnce('hold:about', 'The knights all turn round at once and march back the other way.', 'c-bad'); log('about turn'); }
    if (K.halt > 0) K.halt -= dt; else K.ft = Math.max(0, K.ft + (K.back ? -dt : dt));
    // round 1, a seventh: somebody stands in the empty place, and every so often he cuts at whoever is in it with him
    if (!K.e.seventh || n < 2 || K.fig === 'duel') return; const s = K.slots[K.mid], cells = () => RL.rect(Math.round(s.x) - 5, Math.round(s.y) - 3, 11, 7);
    if (K.sev) { if (K.yours || K.sev.done) K.sev.cancel(); else K.sev.move(cells()); if (!K.sev.left()) { K.sev = null; K.sevT = 2.6; } } else if ((K.sevT -= dt) <= 0 && !K.yours) K.sev = RL.blow(K.z, { cells: cells(), tell: 0.95, raw: raw('medium') * K.atk, name: 'the seventh', by: K.e, heavy: false, until: () => K.phase !== 'figure', onLand: (z) => { HD.fxSwing(z, { x: s.x, y: s.y - 1, face: 1 }, 0); } });
  }
  // round 2: a tomb near you gets up, and lies down again
  function riser(K) {
    const z = K.z, p = z.player, t = K.tombs.filter((q) => q.hp > 0 && dist(q, p) < 60).sort((a, b) => dist(a, p) - dist(b, p))[0]; if (!t) return; W.logOnce('hold:riser', 'The lid of the nearest tomb starts to lift at one end.', 'c-bad'); log('a tomb gets up');
    HD.fxStone(z, t, false); RL.blow(z, { cells: RL.disc(t.x, t.y, 21), tell: 1.4, raw: raw('heavy') * K.atk, name: 'a tomb getting up', by: K.e, heavy: true, knock: 3, from: { x: t.x, y: t.y }, onLand: (zz) => { HD.fxStone(zz, t, true); W.fx.shake(zz, 9, 0.35); } });
  }

  // ---------------------------------------------------------------- every frame
  function next(K) { const n = living(K).length; if (n === 1) return form(K, 'last'); if (n === 2) return form(K, 'duel'); form(K, n === 6 && K.n < 2 ? ROUND[K.n] : ROUND.filter((f) => f !== K.fig && !(f === 'ring' && K.n - (K.ringN || 0) < 3))[Math.floor(Math.random() * 97) % 2]); }
  function step(K, dt) {
    const z = K.z, p = z.player; K.t += dt; K.dt = dt; K.pt += dt; const n = living(K).length, q = FIG[K.fig];
    if (K.phase === 'end') return; if (K.phase === 'intro') { if (K.pt > 1.6 && !K.pass && !K.has) K.pass = { from: { x: C.x, y: C.y }, a: null, to: far(K), t: 0, d: 1.6 }; if (K.has) form(K, 'rank'); }
    if (K.phase === 'break' && K.pt > 0.9 && !K.pass && K.has) next(K);
    // the figure moves once everybody is in place
    if (K.phase === 'figure') {
      if (!K.moving && (K.pt > 3 || living(K).every((m) => dist(m, K.slots[m.slot]) < 1.5)) && K.pt > 0.9) K.moving = true;
      if (K.moving) { drill(K, dt, n, q); if (K.fig === 'duel') { const a = Math.atan2((p.y - K.o.y) * AS, p.x - K.o.x), d = dist(p, K.o); if (d > 1) { K.o.x += Math.cos(a) * Math.min(d, 6 * dt); K.o.y += Math.sin(a) * Math.min(d, 6 * dt) / AS; } K.o.x = clamp(K.o.x, C.x - 40, C.x + 40); K.o.y = clamp(K.o.y, C.y - 14, C.y + 14); } for (const s of K.slots) Object.assign(s, q.at(K, s.i, K.ft)); if (K.fs > q.secs && K.has && !K.swing && !K.free) { const on = K.f.step >= 2 && !K.flowed && { crossing: 'ring', wheel: 'rank' }[K.fig]; if (on && n > 2) { K.flowed = true; log('one figure flows into the next'); form(K, on); } else { K.flowed = false; sortie(K, n > 4 ? 1 : 2); } } }
    }
    // the men keep to their places. Turned on you, they close in
    for (const m of living(K)) {
      if (m.out) continue; let to = K.slots[m.slot], v = K.moving ? 34 : m === K.has && !seen(K, m) ? 50 : 22; if (K.phase === 'yours') { const d = dist(m, p) || 1, r = 12; to = d > r ? { x: p.x + (m.x - p.x) * r / d, y: p.y + (m.y - p.y) * r / d } : m; v = 24; }
      if (m.run) { const k = K.pass ? K.pass.t / K.pass.d : 1; m.x = m.run.x + (to.x - m.run.x) * k; m.y = m.run.y + (to.y - m.run.y) * k; if (k >= 1) m.run = null; continue; }
      const d = dist(m, to), s = Math.min(d, v * dt); if (d > 0.01) { m.x += (to.x - m.x) * s / d; m.y += (to.y - m.y) * s / d; }
    }
    if (K.hang) {
      const h = K.hang, s = K.slots[K.mid]; h.t += dt; K.e.x = Math.round(s.x); K.e.y = Math.round(s.y); h.in = inPlace(K) === K.mid ? (h.in || 0) + dt : 0;
      if (h.t > h.fly + 0.5 && h.in > 0.35) yours(K, K.mid); else if (h.t > h.fly + h.stay || K.phase !== 'figure') { const to = h.next.dead || !seen(K, h.next) ? inSight(K, s) || living(K)[0] : h.next; K.hang = null; K.pass = { from: { x: s.x, y: s.y }, a: null, to, t: 0, d: slow(s, to) }; }
    }
    // out of the picture for a second: it goes to somebody who isn't. Nobody on it at all for three: they form up again, where you are
    { const him = K.has || (K.pass && K.pass.to !== 'you' && K.pass.to); K.lost = him && K.phase === 'figure' && K.moving && !K.swing && !K.ride && !seen(K, him) ? (K.lost || 0) + dt : 0; if (K.lost > 0.8 && K.has) { const to = inSight(K, K.z.player, K.has); if (to) { K.lost = 0; K.pass = { from: { x: him.x, y: him.y }, a: him, to, t: 0, d: slow(him, to) }; him.pose = 'stand'; K.has = null; K.e.sprite = NONE; K.e.solid = false; } } if (K.lost > 3 && K.has) { K.lost = 0; log('out of sight: they form up again'); next(K); } }
    z.combatT = Math.max(z.combatT || 0, 1);
    if (K.pass) { K.pass.t += dt; if (K.pass.t >= K.pass.d) { const to = K.pass.to; K.pass = null; if (to === 'you') { const s = inPlace(K); if (s >= 0) yours(K, s); else { const m = living(K).filter((w) => w !== K.last)[0] || living(K)[0]; K.has = m; K.on = 0; } } else { K.has = to; K.on = 0; K.after = 0; if (!K.moving || K.phase !== 'figure') { } crack(K, to.x, to.y, 'under his boots'); } } }
    const m = K.has;
    if (m) {
      if (K.owed && K.on > 0.05) { K.owed = false; if (K.phase === 'figure' && K.moving && !K.swing && !K.free && !K.ride && !K.s && gapTo(K, m) < ANSWER) swing(K, m); }
      K.on += dt; K.last = m; if (K.after > 0 && (K.after -= dt) <= 0) { m.pose = 'stand'; if (K.phase === 'figure') hand(K, K.dir, 'him'); }
      if (K.has === m && K.phase === 'figure' && K.moving && !K.swing && !K.free && !(K.after > 0)) {
        if (n <= 2) { if (K.on > 0.15 && !K.owed) { K.phase = 'sortie'; K.times = 1; K.s = null; K.quick = true; } }
        else if (K.on > 0.25 && gapTo(K, m) < 8 && !K.ride) swing(K, m); else if (K.on > (K.n === 1 && !K.met ? 3.2 : n > 4 ? 1.7 : 1.3)) K.met = true, hand(K, toYou(K), 'him');
      }
    }
    if (K.phase === 'sortie') { if (n <= 2 && K.moving) { K.ft += dt; for (const s of K.slots) Object.assign(s, q.at(K, s.i, K.ft)); } sortieFrame(K); if (n <= 2 && (K.times <= 0 || (!K.s && !K.has))) { K.phase = 'figure'; for (const w of living(K)) w.out = false; } }
    if (K.phase === 'break' && n <= 2 && K.moving && K.has && K.fig === (n === 1 ? 'last' : 'duel')) K.phase = 'figure';
    freeFrame(K, dt); shots(K, dt); cold(K, dt); carry(K); show(K);
    if (K.yours) { K.yours.t += dt; if (!W.held.size) K.yours.free = true; }
  }
  function shots(K, dt) {
    const z = K.z, p = z.player; for (const s of K.shots) { s.t += dt; const n = Math.ceil(s.v * dt); for (let i = 0; i < n && !s.done; i++) { s.x += Math.cos(s.a) * s.v * dt / n; s.y += Math.sin(s.a) * s.v * dt / n / AS; const X = Math.round(s.x), Y = Math.round(s.y);
      if (!z.inside(X, Y) || z.opaqueAt(X, Y) || (z.tileSolid(X, Y) && s.t > 0.1)) { s.done = true; HD.fxStuck(z, K, s); } else if (!s.past && !(s.ring && s.ring === K.ringHit) && !K.ride && !K.yours && Math.abs(p.x - s.x) <= 2.2 && Math.abs(p.y - s.y) <= 1.1) { s.past = true; if (s.ring) K.ringHit = s.ring; const how = RL.hurt(z, { raw: raw(s.how) * K.atk, name: s.name, by: K.e, heavy: false }); if (how !== 'none') s.done = true; if (z.dying) return; } } if (s.t > 3.2) s.done = true; }
    K.shots = K.shots.filter((s) => !s.done);
  }
  // A blow at one who hasn't got the body goes through him, and the one who has it is free to throw what he's holding at you. By then
  // you should be somewhere else. Walking up behind somebody you have just struck is the way to do it by mistake: go round him.
  const ghostAt = (K, x, y, g = 0) => living(K).find((m) => m !== K.has && !(K.pass && K.pass.to === m) && Math.abs(x - m.x) <= 2.5 + g && Math.abs(y - m.y) <= 1.6 + g);
  function through(K, dx, dy) {
    // a blow is a key pressed next to him and at him: not one still down from the last blow, nor one you are walking with
    const p = K.z.player, k = keyNow(); if (k !== K.key) { K.key = k; K.keyAt = K.t; } if (k && (k === K.hitKey || K.t - K.keyAt > 0.2)) return;
    const g = ghostAt(K, p.x + dx, p.y + dy); if (!g || (g.x - p.x) * dx + (g.y - p.y) * AS * dy < 0.6 * dist(g, p) || ghostAt(K, p.x, p.y) || K.ride || K.yours || !(K.has || K.pass) || K.free || K.swing || K.s || (K.phase !== 'figure' && K.phase !== 'sortie') || K.t < (K.freeAt || 0)) return;
    K.freeAt = K.t + 1.2; K.free = { t: 0, a: 0 }; HD.fxThrough(K.z, g, dx, dy); W.logOnce('hold:through', 'Your blow goes straight through a ghost, and the knight in the armour sees you miss and throws something at you.', 'c-bad'); log('a blow at nobody: he throws');
  }
  function freeFrame(K, dt) {
    const F0 = K.free, m = K.has; if (!F0 || K.pass) return; if (!m || (K.phase !== 'figure' && K.phase !== 'sortie')) { K.free = null; return; } F0.t += dt; m.pose = 'raise'; m.face = K.z.player.x >= m.x ? 1 : -1; if (F0.t < 0.3) F0.a = Math.atan2((K.z.player.y - m.y) * AS, K.z.player.x - m.x); if (F0.t < 0.5) return;
    K.shots.push({ kind: m.weapon === 'pick' ? 'pick' : 'axe', x: m.x + Math.cos(F0.a) * 6, y: m.y + Math.sin(F0.a) * 3, a: F0.a, v: 62, t: 0, how: 'medium', name: 'what he was holding' }); m.pose = 'strike'; K.free = null; K.after = Math.max(K.after || 0, 0.35);
  }
  // a rank that marches walks over you as the watch does: only its front, only while cold runs before it on the floor
  function cold(K, dt) {
    K.cold -= dt; const q = FIG[K.fig]; if (!q.cold || !K.moving || K.phase !== 'figure' || K.ride || K.cold > 0) return; const p = K.z.player;
    for (const m of living(K)) { if (m === K.has) continue; const [dx, dy] = q.dir(K, m.slot); if (Math.abs(p.x - m.x) < 2.6 && Math.abs(p.y - m.y) < 1.6 && (p.x - m.x) * dx + (p.y - m.y) * dy > 0) { K.cold = 1.4; HD.fxCold(K.z, p.x, p.y, { dx, dy }); RL.hurt(K.z, { raw: raw('light') * K.atk, name: 'the rank', by: K.e, heavy: false, knock: { dx, dy, n: 2 } }); return; } }
  }
  const put = (z, x, y, secs) => { const p = z.player; if (p.x === x && p.y === y) return; W.glideTo(z, x, y, secs); p.x = x; p.y = y; G.state.pos = { x, y }; };
  function carry(K) {
    const z = K.z, p = z.player; if (z !== W.zone || z.dying || K.yours || (z.rlCarry)) { K.ride = null; return; }
    if (K.ride) { const s = K.slots[K.ride.slot]; if (!counts(K, K.ride.slot) || K.phase === 'break' || K.phase === 'end') { off(K); return; } put(z, clamp(Math.round(s.x + K.ride.rx), HALL.x0, HALL.x1), clamp(Math.round(s.y + K.ride.ry), HALL.y0, HALL.y1), 0.1); return; }
    if (K.phase !== 'figure' && K.phase !== 'sortie') return; const i = inPlace(K); if (i >= 0) K.ride = { slot: i, rx: p.x - K.slots[i].x, ry: p.y - K.slots[i].y };
  }
  function off(K) { const z = K.z, p = z.player; K.ride = null; if (z.blocked(p.x, p.y)) { const q = RL.freeNear(z, p.x, p.y); if (q) put(z, q.x, q.y, 0.2); } }
  // the creature that can be struck is wherever the body is
  function show(K) {
    const e = K.e, m = K.has, p = K.z.player; if (!m) { e.sprite = NONE; e.solid = false; return; }
    if (m.pose === 'stand' && !K.s) m.face = p.x >= m.x ? 1 : -1; e.x = Math.round(m.x); e.y = Math.round(m.y); e.art = HD.draw.art(m.weapon, m.face, m.pose === 'back' ? 'back' : 'front', Math.floor(K.t * 5) % 2 && (K.moving || m.run)); e.sprite = e.art.rows; e.spriteAnchor = { x: 5, y: 4 }; e.solid = true;
    if (K.yours || K.ride) return; const b = bodyBox(m); if (p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1) { const to = [[b.x0 - 1, p.y], [b.x1 + 1, p.y], [p.x, b.y0 - 1], [p.x, b.y1 + 1]].filter(([x, y]) => K.z.inside(x, y) && !K.z.tileSolid(x, y)).sort((a, c) => Math.hypot(a[0] - p.x, (a[1] - p.y) * AS) - Math.hypot(c[0] - p.x, (c[1] - p.y) * AS))[0]; if (to) put(K.z, to[0], to[1], 0.08); }   // pushed aside, never hurt
  }

  // ---------------------------------------------------------------- your feet
  const tink = (z, K, x, y, dx, dy) => { K.tink = K.t; z.float(x + dx, y - 1, 'clank', '#aab4bc', 0.6); W.fx.bits(z, x, y, { n: 9, glyphs: '\'*+.', colors: ['#ffffff', '#ffe9a0', '#aab4bc'], speed: 22, life: 0.3, dir: Math.atan2(-dy, -dx), spread: 1.6, w: 1, h: 1 }); };
  const walk = W.move, can = W.canWalk, fightOf = () => { const z = W.zone; return z && z.def.realm === 'hold' && z.kn && z.kn.phase !== 'end' ? z.kn : null; };   // (the knot garden, older than this, keeps a z.kn of its own)
  const stays = (K, dx, dy) => Math.abs(K.ride.rx + dx) <= BOX.x && Math.abs(K.ride.ry + dy) <= BOX.y;
  W.canWalk = (dx, dy) => { const K = fightOf(); if (K && K.yours) return true; return (K && K.ride && stays(K, dx, dy)) || can(dx, dy); };
  W.move = (dx, dy) => {
    const K = fightOf(), z = W.zone; if (!K || z.dying) return walk(dx, dy); const secs = W.STEP_TIME / Math.max(0.2, G.stats().speed || 1) / W.scale() * W.stepMul(dx, dy), p = z.player;
    if (K.yours) { W.cd.move = secs; if (K.yours.t > 0.12 && (K.yours.free || K.yours.t > 0.5)) { p.dx = dx; p.dy = dy; const n = Math.hypot(dx, dy) || 1; great(K, dx / n, dy / n); } return secs; }
    // any cell of the picture of him can be struck, the gaps in it and his weapon too: a step at him is a blow, or a clank, and never nothing
    if (K.has && !z.sliding && !(W.status && W.status.has && (W.status.has('down') || W.status.has('held')))) {
      const m = K.has, b = bodyBox(m), x = p.x + dx, y = p.y + dy, at = (m.x - p.x) * dx + (m.y - p.y) * dy > 0, w = dx && !dy && y >= b.y0 && y <= b.y1 + 1;
      if (at && ((x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) || (w && x >= b.x0 - (m.face < 0 ? 3 : 0) && x <= b.x1 + (m.face > 0 ? 3 : 0)))) {
        if (W.cd.attack > 0 || W._eat) return 0; p.dx = dx; p.dy = dy; const was = K.hitAt; W.attack(K.e, { x, y }); W.cd.attack = W.attackTime(); W.cd.move = Math.max(W.cd.move, W.cd.attack * G.tune('attackRoot', 0.6)); if (K.hitAt === was) tink(z, K, x, y, dx, dy); return W.cd.attack;
      }
    }
    if (!K.ride) {
      through(K, dx, dy); const was = K.hitAt, x = p.x, y = p.y, r = walk(dx, dy), m = K.has || (K.pass && K.pass.to !== 'you' && K.pass.to), b = m && !z.dying && bodyBox(m);
      // a blow that lands on him and does nothing (the armour is still closing, or he's braced) rings and sparks, and looks like nothing else
      if (b && K.hitAt === was && p.x === x && p.y === y && K.t - (K.hitAt || -9) > 0.7 && K.t - (K.tink || -9) > 0.35 && x + dx >= b.x0 && x + dx <= b.x1 && y + dy >= b.y0 && y + dy <= b.y1) tink(z, K, x + dx, y + dy, dx, dy);
      return r;
    }
    if (K.has && W.occupies && W.occupies(K.e, p.x + dx, p.y + dy)) return walk(dx, dy);   // a blow from inside a place is still a blow
    p.dx = dx; p.dy = dy; W.cd.move = secs; if (stays(K, dx, dy)) { K.ride.rx += dx; K.ride.ry += dy; return secs; }
    const x = p.x + dx, y = p.y + dy; if (z.inside(x, y) && !z.blocked(x, y)) { put(z, x, y, secs); K.ride = null; } return secs;   // over a tomb you can't step off
  };

  // ---------------------------------------------------------------- when it begins, and what is there after
  const enter = HD.enter, frame = HD.frame, leave = HD.leave, inHall = (p, more = 0) => p.x >= HALL.x0 - more && p.x <= HALL.x1 + more && p.y >= HALL.y0 - more && p.y <= HALL.y1 + more;   // more: how far past the edge still counts as in, once it has begun
  HD.enter = (z) => { enter(z); z.kn = null; z.quiet = 0; };
  HD.leave = (z) => { leave(z); z.kn = null; };
  // whatever carried you through stone has let go: out of it (great blow, a wait too long, the win)
  const loose = (z) => { const p = z.player, K = z.kn; if (z.dying || HD.riding() || (K && (K.ride || K.yours)) || !z.tileSolid(p.x, p.y) || (RL.carried && RL.carried(z))) return; const q = RL.freeNear(z, p.x, p.y); if (q) { put(z, q.x, q.y, 0.2); log('out of the stone to', q.x + ',' + q.y); } };
  HD.frame = (z, dt) => {
    if (z.opening) { for (let i = 0; i < 12 && z.opening.length; i++) { const [x, y] = z.opening.pop(); z.setTile(x, y, HD.BREACH); } if (!z.opening.length) z.opening = null; }
    loose(z); if (z.kn) { if (z.kn.phase === 'end' && z.kn.t - z.kn.endAt > 6) z.kn = null; else { if (z.dying) return; if (z.kn.phase !== 'end' && !inHall(z.player, 4)) { stop(z); return; } step(z.kn, dt); return; } }
    frame(z, dt); if (z.id !== 'tw_hold2' || z.dying || !RL.standing('knights')) return; const p = z.player, o = HD.now();
    if (!inHall(p) || HD.riding()) return; HD.mem().hall = true;
    if (o && o.zone === z.id && o.kind === 'ease' && o.stop === 'hall of tombs') { const g = o.ghosts; HD.reset(); RL.wakeAt(z, 42, 104); HD.fight(z, g); } else if (dist(p, C) < 50 && !(o && o.zone === z.id && dist(o, C) < 60)) { HD.reset(); RL.wakeAt(z, 42, 104); HD.fight(z); }
  };
  const stop = (z) => { const K = z.kn; for (const b of (z.rlBlows || [])) b.cancel(); z.remove(K.e); K.lamps.forEach((l) => z.remove(l)); for (const t of K.tombs) if (t.hp <= 0) for (const [a, b, ch] of t.cells) z.setTile(a, b, ch); z.fxs = z.fxs.filter((f) => f.life < 1e8 || K.before.has(f)); z.kn = null; HD.reset(); log('left the hall: they stand down'); };
  HD.FIGHT = { form, hand, kill, living, sortie, great, yours, inPlace, C, BOX };
})();
