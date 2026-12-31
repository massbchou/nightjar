// The well (60, "Two small places"): its rules. (There's no boss in either small place; this file came with the others.)
//
// ONE RULE, up the rope (tw_well1): what you go towards goes away, and what you leave comes after you. Keep what you want
// behind you and what you don't want in front. Every step you take is measured against each thing (`shy`): a step nearer and
// it backs off, a step further and it follows. Stand still, and it's your face that counts (`behind`): what's at your back
// keeps coming, and what you're looking at stops where it is. So waiting with your back turned works, for good and bad.
//   chests   shut while you come; ten columns' walk away and one opens, and what was in it follows you and catches you up
//   stream   backs off from you, as far as its banks; walk along it and it slides under you to the other side
//   rams     back off from your face; turn your back and they come, put their heads down (SM.W.HEAD s) and run at you
//   plate    keeps the stump between you and it. Leave something of yours on the stump, turn your back: it's yours
//   beetle   let go, it comes back, the first BROTHERS times with its brother (once a visit)
//   rope     goes up as you reach for the well. Walk away and it comes after you; stand still and it's at your shoulder; turn to it, and
//            `e` climbs. Whatever was still on its way to you comes up after you (SM.tow)
// Saved in zoneData('tw_well1'): open {k: true}, left {id, name}, brothers n.
(function () {
  const W = G.world, SM = G.realmSmall, RL = G.realm, AS = W.CELL_ASPECT, fx = W.fx, WL = SM.WELL, { D } = SM;
  const C = SM.W = { SEE: 40, OPEN: 10, NEAR: 26, FOLLOW: 33, FLEE: 44, GAP: 7, SLIDE: 2, HEAD: 0.85, RUN: 52, REST: 2.6, BUTT: 9, SWAP: 12, BROTHERS: 3, ROPE: 24 };
  const once = (k, t, c) => W.logOnce('small:' + k, t, c || 'muted'), mem = () => G.zoneData('tw_well1');
  // what the chests hold. Bottles, ore and fireflies until the set is made (look 3)
  const LOOT = SM.LOOT = [[['twsmall', 1]], [['ff', 'find']], [['twcapore', 4], ['twhotfoot', 1]], [['ff', 'find'], ['twkin', 2], ['twcapore', 4]]];

  // ---------------------------------------------------------------- the stream: one offset for the whole of it
  const ST = WL.stream; SM.streamAt = (z, y) => ST.x + ST.sway(y) + Math.round(z.wl ? z.wl.off : 0);
  const LOW = WL.bank.x0 + 9 - ST.x, HIGH = WL.bank.x1 - 9 - ST.x, WATER = 'the stream';
  function lay(z) {   // the banks as they are without it, and then the stream where it is now
    const S = z.wl, from = WL.bank.x0 - 3, to = WL.bank.x1 + 3; for (let y = 2; y < z.h - 2; y++) { const m = SM.streamAt(z, y); for (let x = from; x <= to; x++) { const d = Math.abs(x - m); z.cells[y * z.w + x] = d <= ST.half ? S.water : d === ST.half + 1 && S.dry[y][x] !== 'Y' ? S.reed : S.bank[y][x - from]; } } S.laid = Math.round(S.off); mem().off = S.laid; z.invalidate();
  }
  // you can be in it if it has come to you, or if you are walking along it; you can't walk across it
  SM.wet = (z, x, y, ent) => { if (!z.wl) return false; if (ent) return true; const p = z.player, here = z.cells[p.y * z.w + p.x]; return !!p.dx && !(here && here.name === WATER); };
  SM.bank = () => SM.told('bank', 'The stream has backed up against its own bank and can\'t go any further.');
  // the vaulting pole: the far bank goes with you, and you come down where you went up
  SM.pole = (z, p) => {
    if (!z.wl || !p.dx) return null; const m = SM.streamAt(z, p.y), gap = (m - p.x) * Math.sign(p.dx); if (gap < 0 || gap > 22) return null;
    RL.carry(z, { path: [[p.x, p.y], [p.x, p.y]], secs: 0.55, height: 5 }); SM.crossed(z, 0); z.wl.off = Math.max(LOW, Math.min(HIGH, z.wl.off + Math.sign(p.dx) * 4)); lay(z); return 'You vault with the pole, but the stream comes along with you, and you land on the bank you started from.';
  };
  function stream(z, dx, dy) {
    const S = z.wl, p = z.player, m = SM.streamAt(z, p.y), side = p.x < m ? -1 : 1, gap = Math.abs(p.x - m) - ST.half; if (p.x < WL.bank.x0 - 12 || p.x > WL.bank.x1 + 12) { S.slip = 0; return; }
    if (dx) { S.slip = 0; if (Math.sign(dx) === -side) { if (gap <= C.GAP) S.off += -side; } else if (gap > C.GAP + 2) S.off += side; S.mir = S.mir || p.y; }   // nearer: it goes. further: it comes, but not on to your heels
    if (dy && !dx) { if (!S.slip && gap < C.GAP + 8) S.slip = side; if (S.slip) { const past = (p.x - m) * -S.slip - ST.half; if (past < C.GAP) S.off += S.slip * C.SLIDE; } }
    S.off = Math.max(LOW, Math.min(HIGH, S.off)); if (Math.round(S.off) !== S.laid) lay(z);
    const now = p.x - SM.streamAt(z, p.y), wet = Math.abs(now) <= ST.half; if (wet && S.shore && !S.wet) { SM.crossed(z, 1); SM.told('under', 'You walk along the stream, and it slides in under your feet until you\'re walking on it.', 'c-acc'); } S.wet = wet; if (!wet) { const s = Math.sign(now); if (S.shore && s !== S.shore) { mem().crossed = true; SM.crossed(z, s); SM.told('crossed', 'The stream has gone by underneath you, and you\'re on the other side without ever walking towards it.', 'c-good'); } S.shore = s; }
  }

  // where the plate can go: anywhere you could walk, and over the water
  const over = (z, x, y) => { const t = z.inside(x, y) && z.tileAt(x, y); return !!t && (t.name === WATER || SM.free(z, x, y)); };

  // ---------------------------------------------------------------- things that mind which way you're going
  // e.minds: seconds left of coming (+) or going (-), set by your steps. Moves it; true if it has come right up to you
  const mind = (e, x0, y0, p) => { const a = D(e.x, e.y, x0, y0), b = D(e.x, e.y, p.x, p.y); if (b > (e.far || 60)) return; e.minds = b < a - 0.2 ? -0.22 : b > a + 0.2 ? (e.kind === 'smallgift' ? 0.6 : 0.3) : e.minds; };
  // is it at your back (1), in front of your face (-1), or off to one side (0)
  const behind = (z, e) => { const p = z.player, S = z.wl, d = D(e.x, e.y, p.x, p.y), k = S.hx * (p.x - e.x) + S.hy * (p.y - e.y) * AS; return k > 0.2 * d ? 1 : k < -0.2 * d ? -1 : 0; };
  // you're standing still: whatever you have your back to goes on coming, and whatever you look at stops
  function waits(z, dt) {
    const S = z.wl, p = z.player; for (const e of z.entities) { if (e.kind === 'smallgift' || e.kind === 'smallram') { if (D(e.x, e.y, p.x, p.y) > (e.far || 60)) continue; const b = behind(z, e); if (b > 0) e.minds = Math.max(e.minds || 0, 0.12); else if (b < 0 && e.minds > 0) e.minds = 0; }
      else if (e.kind === 'smallchest' && !mem().open[e.k] && e.came && D(e.x, e.y, p.x, p.y) < C.SEE && behind(z, e) > 0) { e.away = (e.away || 0) + 5 * dt; if (e.away >= C.OPEN) opens(z, e); } }
    const st = z.find('small_stump'); if (S.swap != null && st && behind(z, WL.stump) > 0) { S.swap += 6 * dt; if (S.swap > C.SWAP) follows(z); }
  }
  function shy(z, e, dt, o) {
    const p = z.player, d = D(e.fx, e.fy, p.x, p.y); if (!e.minds) return false; const come = e.minds > 0; e.minds = come ? Math.max(0, e.minds - dt) : Math.min(0, e.minds + dt);
    if (come && d < (o.stop || 1.6)) return true; if (!come && d > C.NEAR) return false; const v = (come ? C.FOLLOW + d : C.FLEE) * dt * (o.k || 1); let tx = p.x, ty = p.y;
    if (o.air) { if (come) { if (!e.f || z.t - e.fAt > 0.2) { e.f = SM.field(z, p.x, p.y, o.air); e.fAt = z.t; } const n = SM.down(z, e.f, e.x, e.y, o.air); if (n) { tx = n.x; ty = n.y; } } }
    else if (come && !SM.clear(z, e.x, e.y, p.x, p.y)) { const S = z.wl; if (!S.f || z.t - S.fAt > 0.25) { S.f = SM.field(z, p.x, p.y); S.fAt = z.t; } const n = SM.down(z, S.f, e.x, e.y); if (n) { tx = n.x; ty = n.y; } }
    const dx = (tx - e.fx) * (come ? 1 : -1), dy = (ty - e.fy) * AS * (come ? 1 : -1), m = Math.hypot(dx, dy) || 1, X = e.fx + dx / m * Math.min(v, come ? m : v), Y = e.fy + dy / m * Math.min(v, come ? m : v) / AS, ok = (x, y) => (o.air && o.air(z, Math.round(x), Math.round(y))) || (e.kind === 'smallram' ? room(z, x, y) : SM.free(z, Math.round(x), Math.round(y)));
    if (ok(X, Y)) { e.fx = X; e.fy = Y; } else if (ok(X, e.fy)) e.fx = X; else if (ok(e.fx, Y)) e.fy = Y; if (Math.abs(p.x - e.fx) > 1) e.face = Math.sign(p.x - e.fx); e.x = Math.round(e.fx); e.y = Math.round(e.fy); return false;
  }

  // ---------------------------------------------------------------- the chests, and what was in them
  G.registerEntityKind('smallgift', { layer: 3, verb: () => null, defaults: { solid: false, glyph: '*', color: '#ffd060', name: 'something out of the chest', desc: 'Something from the chest. It follows you when you aren\'t looking.' }, init(e) { e.fx = e.x; e.fy = e.y; e.light = W.light({ radius: 1.6, color: e.color, intensity: 0.8, flicker: 0.2 }); },
    onStep: (e, z) => have(z, e) });
  function have(z, e, tow) {
    if (e.had) return; e.had = true; z.remove(e); const o = mem().owe; if (o && o[e.from]) o[e.from] = o[e.from].filter((i) => i !== e.nth); fx.wave(z, z.player.x, z.player.y, { r: 8, t: 0.4, glyphs: '·*', color: e.color, thick: 1.6 });
    if (e.plate) { W.log(tow ? 'Something has come up the rope behind you.' : 'Something bumps against the back of your knees.', 'c-acc'); G.twilight.plates.win('lime', 'The lime plate climbs into your satchel by itself.'); return; }
    const what = e.item === 'ff' ? 'a cloud of fireflies' : G.qtyName(e.item, e.q), its = what[0].toUpperCase() + what.slice(1), many = e.item !== 'ff' && e.q > 1;
    if (e.item === 'ff') { const n = RL.ff('small', e.q); G.gain(n); z.float(z.player.x, z.player.y - 1, '+' + G.fmt(n), '#f4d35e', 1.2); } else G.give(e.item, e.q); if (!SM.told('gift', its + (many ? ' catch you up from behind, and get into your satchel by themselves.' : ' catches you up from behind, and gets into your satchel by itself.'), 'c-good')) W.log(its + (many ? ' have' : ' has') + ' caught you up.', 'c-good');
  }
  const shutText = 'The chest is shut. It was open until you started walking towards it.';
  function chests(z, x0, y0) {
    const p = z.player, d = mem(); for (const e of z.entities) { if (e.kind !== 'smallchest' || d.open[e.k]) continue; const a = D(e.x, e.y, x0, y0), b = D(e.x, e.y, p.x, p.y); if (b > C.SEE) { e.away = 0; continue; }
      if (b < a) { e.away = 0; if (b < 24) look(e, 0); } else { if (a < 24) e.came = true; e.away = (e.away || 0) + b - a; if (e.came && e.away >= C.OPEN) opens(z, e); } }
  }
  function opens(z, e) { const d = mem(); d.open[e.k] = true; look(e, 2); fx.bits(z, e.x, e.y - 1, { n: 10, glyphs: '*°', colors: ['#ffd060'], speed: 12, life: 0.6, up: 10 }); console.log('[small] chest', e.k, 'open behind you'); d.owe[e.k] = LOOT[e.k].map((_, i) => i); gifts(z, e); }
  // what came out of a chest and hasn't caught you yet. It's saved (`owe`), so it's there again after a death or a reload
  function gifts(z, e) { for (const i of mem().owe[e.k] || []) { const [item, q] = LOOT[e.k][i], c = RL.freeNear(z, e.x + (i - 1) * 2, e.y + 2); z.spawn({ kind: 'smallgift', id: 'small_gift' + e.k + i, x: c.x, y: c.y, item, q, from: e.k, nth: i, minds: 0.25, name: item === 'ff' ? 'a cloud of fireflies' : G.item(item).name, color: item === 'ff' ? '#f4d35e' : (G.item(item) || {}).color }); } }
  const look = (e, n) => { if (e.lk === n) return; e.lk = n; e.sprite = SM.CHEST[n]; e.spriteAnchor = { x: 3, y: 1 }; };
  SM.shut = (e) => once('chest' + e.k, mem().open[e.k] ? 'The chest is empty, and it looks relieved.' : shutText);

  // ---------------------------------------------------------------- the rams
  const RAM = { 1: ['oOO6>', '" " "'], '-1': ['<9OOo', '" " "'], '1h': ['oOOo ', '" "`6'], '-1h': [' oOOo', '9´" "'], '1r': ['=OO6»', '/ / /'], '-1r': ['«9OO=', '\\ \\ \\'] };
  G.registerEntityKind('smallram', { layer: 3, verb: () => null, defaults: { solid: false, spriteOnly: true, glyph: 'O', color: '#e8e0d0', name: 'a ram', desc: 'A wild ram. It\'s frightened of your face, but the rest of you doesn\'t bother it.' }, init(e) { e.fx = e.x; e.fy = e.y; e.face = -1; e.rest = 0.2; e.st = 'graze'; e.spriteAnchor = { x: 2, y: 1 }; e.spriteColor = (c) => ('69'.includes(c) ? '#d8a850' : '<>«»'.includes(c) ? '#8a7a68' : '"/\\`´'.includes(c) ? '#6a5e50' : null); } });
  const room = (z, x, y) => { x = Math.round(x); y = Math.round(y); for (let i = -2; i <= 2; i++) if (!SM.free(z, x + i, y)) return false; return SM.free(z, x, y - 1); };   // it's five cells wide and stands on all of them
  // butted with the stream in front of you, you go over it, and that doesn't hurt. Only once you've found your own way over
  function over2(z, kx) {
    const p = z.player, m = SM.streamAt(z, p.y), gap = (m - p.x) * kx; if (!mem().crossed || !kx || gap < 0 || gap > 20) return false; const X = m + kx * (ST.half + 5); if (!SM.free(z, X, p.y)) return false;
    RL.carry(z, { path: [[p.x, p.y], [X, p.y]], secs: 0.6, height: 5 }); SM.crossed(z, 0); z.wl.shore = kx; z.wl.px = X; z.wl.py = p.y; once('butted', 'The ram butts you right over the stream, and looks as surprised as you are.', 'c-good'); console.log('[small] butted over the stream'); return true;
  }
  function ram(z, e, dt) {
    if (e.st === 'hop') { const h = e.hop; h.t = Math.min(1, h.t + dt / 0.35); e.fx = h.x0 + (h.x1 - h.x0) * h.t; e.fy = h.y0 + (h.y1 - h.y0) * h.t; e.x = Math.round(e.fx); e.y = Math.round(e.fy - 3 * Math.sin(h.t * Math.PI)); if (h.t >= 1) { e.st = 'graze'; e.rest = 0.6; e.y = Math.round(e.fy); } e.look = null; e.sprite = RAM[(h.x1 < h.x0 ? '-1' : '1') + 'r']; return; }
    const m0 = SM.streamAt(z, e.y); if (e.x > WL.bank.x0 - 6 && Math.abs(e.fx - m0) < ST.half + 4) {   // the bank pushes it along, and when there's a tree behind it, it jumps the stream
      const s = e.fx < m0 ? -1 : 1, X = m0 + s * (ST.half + 4); if (room(z, X, e.y)) { e.fx = X; e.x = Math.round(X); }
      else { const far = m0 - s * (ST.half + 5); let to = null; for (let r = 0; r < 16 && !to; r++) for (const y of [e.y + r, e.y - r]) if (!to && room(z, far, y)) to = y; if (to != null) { e.st = 'hop'; e.hop = { t: 0, x0: e.fx, y0: e.fy, x1: far, y1: to }; e.minds = 0; fx.bits(z, e.x, e.y, { n: 6, glyphs: ',.', colors: ['#8a9a5a'], speed: 12, life: 0.3, up: 4 }); return; } } }
    const p = z.player, S = z.wl; e.rest = Math.max(0, e.rest - dt); let d = D(e.fx, e.fy, p.x, p.y);
    const back = behind(z, e) > 0;
    if (e.st === 'head') { e.tm -= dt; shy(z, e, dt, { stop: C.BUTT - 1.5 }); if (!back || d > 20) { e.st = 'graze'; e.minds = -0.4; e.rest = C.REST * 2; z.float(e.x, e.y - 2, '?', '#e8e0d0', 0.6); } else if (e.tm <= 0) { e.st = 'run'; e.tm = 0.6; e.hit = false; const m = d || 1; e.vx = (p.x - e.fx) / m; e.vy = (p.y - e.fy) * AS / m; } }
    else if (e.st === 'run') { e.tm -= dt; const X = e.fx + e.vx * C.RUN * dt, Y = e.fy + e.vy * C.RUN * dt / AS; if (room(z, X, Y)) { e.fx = X; e.fy = Y; e.x = Math.round(X); e.y = Math.round(Y); } else e.tm = 0; if (Math.floor(e.tm * 20) & 1) fx.bits(z, e.x, e.y, { n: 2, glyphs: ',.', colors: ['#8a9a5a'], speed: 8, life: 0.3, up: 2 }); d = D(e.fx, e.fy, p.x, p.y);
      if (!e.hit && d < 2.6) { e.hit = true; const kx = Math.sign(Math.round(e.vx * 1.4)), ky = Math.sign(Math.round(e.vy * 1.4)); e.tm = 0.16; e.vx *= -0.8; e.vy = -Math.abs(e.vy) * 0.8 || -0.2; if (!over2(z, kx)) { mem().butts = (mem().butts || 0) + 1; RL.hurt(z, { raw: RL.T.raw('small', 'light'), name: 'a ram', by: e, knock: { dx: kx, dy: ky, n: 3 } }); } fx.bits(z, p.x, p.y, { n: 14, glyphs: '*+\'', colors: ['#ffe9a8', '#e8e0d0'], speed: 22, life: 0.5, up: 5 }); fx.shake(z, 4, 0.2); } if (e.tm <= 0) { e.st = 'graze'; e.rest = C.REST * (1 + 1.5 * Math.min(4, mem().butts || 0)); } }
    else { if (!e.rest || e.minds < 0) shy(z, e, dt, { stop: C.BUTT - 1.5, k: 0.92 }); if (!e.rest && back && D(e.fx, e.fy, p.x, p.y) < C.BUTT) { e.st = 'head'; e.tm = C.HEAD; SM.charge(z, e); z.float(e.x, e.y - 2, '!', '#ff8050', 0.6); } }
    const k = (e.face < 0 ? '-1' : '1') + (e.st === 'head' ? 'h' : e.st === 'run' ? 'r' : ''); if (e.look !== k) { e.look = k; e.sprite = RAM[k]; }
  }

  // ---------------------------------------------------------------- the stump and the plate
  // e.f: how far off the stump it has slid (0 on it, 1 in the grass on the far side from you)
  function plate(z, e, near, dt) {
    const p = z.player, s = WL.stump, d = D(p.x, p.y, s.x, s.y); if (near) e.to = Math.max(0, Math.min(1, (e.to || 0) + (d < C.NEAR + 4 ? near * -0.07 : -0.1)));
    e.f = (e.f || 0) + Math.sign((e.to || 0) - (e.f || 0)) * Math.min(Math.abs((e.to || 0) - (e.f || 0)), 3 * dt); const want = Math.atan2((s.y - p.y) * AS, s.x - p.x); let a = want - (e.ang == null ? want : e.ang); while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; e.ang = (e.ang == null ? want : e.ang) + Math.sign(a) * Math.min(Math.abs(a), 5 * dt);
    e.x = Math.round(s.x + Math.cos(e.ang) * 14.5 * e.f); e.y = Math.round(s.y + Math.sin(e.ang) * 14.5 / AS * e.f);
  }
  const GRADED = (id) => ((G.state.temper || {})[id] || 0) > 0 || ((G.state.grade || {})[id] || 1) > 1 || Object.values(G.data.upgrades || {}).some((u) => u.to === id);
  // food first, then plain gear: nothing you wear, and nothing you've had improved
  const mayLeave = () => { const all = Object.keys(G.state.inv).filter((id) => { const i = G.item(id); return i && G.qty(id) > 0 && !i.key && !i.passive && !/^(twplate_|pt-)/.test(id); }), worn = Object.values(G.state.equip || {}); return all.filter((id) => G.item(id).heal && !G.item(id).slot).sort((a, b) => G.item(a).heal - G.item(b).heal).slice(0, 4).concat(all.filter((id) => G.item(id).slot && !worn.includes(id) && !GRADED(id)).slice(0, 2)); };
  SM.offer = (z) => {
    const d = mem(); if (d.left) return once('left', 'Your ' + d.left.name + ' is on the stump, looking quite at home.'); const L = mayLeave();
    G.ui.dialog([{ who: '', text: 'The plate has slid off the far side, so the top of the stump is empty. It would be a good place to put something down.' + (L.length ? '' : ' You haven\'t anything on you that you\'d miss.') }], L.map((id) => ({ label: 'leave ' + G.item(id).name, fn: () => { G.take(id, 1); d.left = { id, name: G.item(id).name.replace(/^(a|an|the|some) /, '') }; W.log('You put ' + G.item(id).name + ' on the stump.', 'c-acc'); z.wl.swap = 0; kept(z); console.log('[small] left', id, 'on the stump'); } })).concat([{ label: 'keep everything', esc: true, fn: () => {} }]));
  };
  function kept(z) { const d = mem(), i = G.item(d.left.id) || {}; z.spawn({ kind: 'thing', id: 'small_kept', x: WL.stump.x, y: WL.stump.y, solid: false, glyph: '◆', color: i.color || '#ffd060', name: 'your ' + d.left.name, desc: 'You left this here, where the plate was, and it won\'t come when you call.', verb: null, light: { radius: 1.6, color: '#c8f04a', intensity: 0.6, flicker: 0.1 } }); }

  // you've left something and turned your back: the plate gets down and comes after you
  function follows(z) {
    z.wl.swap = null; const e = z.find('small_stump'); if (!e) return; z.remove(e); const q = RL.freeNear(z, e.x, e.y);
    SM.plateLook(z, z.spawn({ kind: 'smallgift', id: 'small_plategift', x: q.x, y: q.y, plate: true, minds: 0.3, far: 200, name: 'the lime plate', desc: 'The lime plate. It stops moving when you look at it.', sprite: ['(###)'], spriteAnchor: { x: 2, y: 0 }, spriteOnly: true, spriteColor: (c) => (c === '#' ? '#a8d838' : null), color: '#c8f04a' }));
  }

  // ---------------------------------------------------------------- the beetle and its brother
  function beetleBack(b, z, dt) {
    const S = z.wl, d = mem(), p = z.player; if (!S) return false; if (!b.twin && b.t > 0.7) { b.twin = true; if (!S.brother && (d.brothers || 0) < C.BROTHERS) { S.brother = true; d.brothers = (d.brothers || 0) + 1; const c = RL.freeNear(z, b.x + 2, b.y + 1), e = RL.beetle.release(z, c.x, c.y, 0, 0); e.twin = true; e.t = 1; e.sat = false; once('brother', 'Your beetle turns round and comes back, and it has brought its brother.', 'c-good'); console.log('[small] a brother,', d.brothers, 'of', C.BROTHERS); } }
    if (b.t < 0.7) return false; b.fx = b.fx == null ? b.x : b.fx; b.fy = b.fy == null ? b.y : b.fy; b.sat = false; b.minds = 0.2; b.t = Math.max(b.t, 1); if (shy(z, b, dt, { stop: 1.5, k: 0.7 })) W.kinds.twbeetleout.onStep(b, z); return true;
  }

  // ---------------------------------------------------------------- the rope
  function rope(z, dt) {
    const S = z.wl, R = S.rope, p = z.player, w = WL.well, d = D(R.x, R.y, p.x, p.y), still = W._stillT > 0.9;
    if (R.home) { R.lift += Math.sign((S.near < 0 && d < 24 ? 13 : 2) - R.lift) * Math.min(1, 20 * dt); if (D(w.x, w.y, p.x, p.y) > C.ROPE && S.m > 0) R.home = false; return; }
    if (still && d < 6 && R.lift < 1) R.here = true; else if (d > 7) R.here = false; if (R.here) { R.lift = Math.max(0, R.lift - 8 * dt); return; }   // it has come to you: it lets you turn round and take hold
    // never on your heels while you walk; at your shoulder when you stop with your back to it
    const back = still ? 2.6 : 9, tx = p.x - S.hx * back, ty = p.y - S.hy * back / AS, coming = !(S.near < 0); let dx = tx - R.x, dy = (ty - R.y) * AS; if (!coming && d < 12) { dx = R.x - p.x || 1; dy = (R.y - p.y) * AS; } const m = Math.hypot(dx, dy), v = Math.min(m, (still ? 9 : 26) * dt); if (m > 0.3) { R.x += dx / m * v; R.y += dy / m * v / AS; } R.lift += Math.sign((still && d < 6 ? 0 : 4) - R.lift) * Math.min(Math.abs((still && d < 6 ? 0 : 4) - R.lift), 8 * dt);
  }
  const ropeBy = (z) => { const R = z.wl && z.wl.rope; if (!R || R.home || !R.here || R.lift > 1.5) return false; const d = D(R.x, R.y, z.player.x, z.player.y); return d < 1.2 || (d < 6 && behind(z, R) < 0); };
  const home = (z) => { const p = z.player, q = WL.arrive; if (z.wl.going) return false; z.wl.going = true; SM.tow = z.entities.filter((e) => e.kind === 'smallgift' && !e.had); SM.hoist(z, p.x, p.y); RL.carry(z, { path: [[p.x, p.y], [p.x, p.y]], secs: 0.8, height: (k) => k * 16, onEnd: () => { W.log('You climb the rope until your head comes out of a well, and the bluebells are blue again.', 'c-acc'); W.goto('tw_well', q.x, q.y); } }); return true; };
  RL.hand({ id: 'small_rope', name: 'the rope', verb: 'climb the rope', auto: true, can: ropeBy, use: home });

  // ---------------------------------------------------------------- the twelfth time round (tw_well)
  // The lord has been round it eleven times. Go round once and the white stones light up behind you one by one; when all
  // twelve are lit there's a twelfth scratch, and the rope lets down what the well has been keeping
  function lap(z) {
    const p = z.player, w = WL.well, r = Math.hypot(p.x - w.x, (p.y - w.y) * AS), a = Math.atan2((p.y - w.y) * AS, p.x - w.x); if (mem().lapped || r > 62) { z.lap = null; return; } if (!z.lap) { z.lap = { a, a0: a, sum: 0, best: 0 }; return; }
    let d = a - z.lap.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; z.lap.a = a; z.lap.sum += d; if (Math.abs(z.lap.sum) < 2 * Math.PI) return;
    mem().lapped = true; const n = RL.ffBase('small', 'creature', 10); fx.wave(z, w.x, w.y, { r: 30, t: 0.9, glyphs: '·*', color: '#f0e8d8', thick: 2 }); G.gain(n); SM.purse(z, () => { z.float(z.player.x, z.player.y - 2, '+' + G.fmt(n), '#f4d35e', 1.2); }); W.log('That\'s twelve times round, and there\'s a new scratch in the stone next to the pebble.', 'c-acc'); W.log('A purse comes down the rope, with ' + G.fmt(n) + ' fireflies in it.', 'c-good'); console.log('[small] the twelfth lap');
  }
  SM.pebble = (e) => G.ui.say(e.name, mem().lapped ? 'The pebble is sitting next to twelve scratches in the stone. Eleven of them are the lord of the castle\'s, and the last one is yours.' : e.desc);

  // ---------------------------------------------------------------- in, out, and every frame
  Object.assign(SM, { beetleBack, goHome: home,
    enterWell(z) { SM.came('You took a wrong turning, and it has brought you out by a well with a rope that goes up instead of down.'); fx.clear(z); z.wl = null; z.lap = null; SM.wellLook(z, false); SM.lapLook(z); }, frameWell(z) { if (SM.tow) { const T = SM.tow; SM.tow = null; for (const e of T) have(z, e, true); } lap(z); }, outOfWell: (z) => G.twilight.out(z, 'back'),
    climb(z) { const q = WL.arrive; if (z.id === 'tw_well') { W.log('You climb the rope until your head comes out of a well. It\'s the same clearing, and the grass is leaning away from you.', 'c-acc'); W.goto('tw_well1', q.x, q.y); } else once('ropeup', 'You reach for the rope, and it pulls itself up out of the way.', 'c-acc'); },
    enterUp(z) {
      fx.clear(z); const d = mem(), p = z.player; d.open = d.open || {}; d.owe = d.owe || {}; SM.shutCells(z); const from = WL.bank.x0 - 3, to = WL.bank.x1 + 3, map = z.def.map;
      const S = z.wl = { px: p.x, py: p.y, hx: 0, hy: 1, m: 0, near: 0, off: p.x >= from && p.x <= to ? d.off || 0 : 0, laid: null, slip: 0, mir: p.y, rope: { x: WL.well.x, y: WL.well.y, lift: 2, home: true }, water: z.resolveTile('v'), reed: z.resolveTile('r'), dry: map, bank: [] };
      const grass = z.resolveTile(','); for (let y = 0; y < z.h; y++) { S.bank[y] = []; for (let x = from; x <= to; x++) { const c = map[y][x]; S.bank[y].push('vr'.includes(c) ? grass : z.cells[y * z.w + x]); } }
      if (Math.abs(p.x - SM.streamAt(z, p.y)) <= ST.half) S.off += p.x < ST.x ? 14 : -14; lay(z); S.shore = Math.sign(p.x - SM.streamAt(z, p.y));   // a game saved on the bank opens on the bank
      for (const e of z.entities) if (e.kind === 'smallchest') look(e, d.open[e.k] ? 2 : 1); for (const e of z.entities.slice()) if (e.kind === 'smallchest' && d.open[e.k]) gifts(z, e);
      const pl = z.find('small_stump'); if (d.left) { kept(z); if (G.twilight.plates.got('lime')) z.remove(pl); else S.swap = 0; } else if (G.twilight.plates.got('lime')) z.remove(pl); SM.wellLook(z, true); SM.tow = null; if (!d.seen) { d.seen = true; W.log('It takes you a moment to notice that the leaves are green here.', 'c-acc'); } console.log('[small] up the rope');
    },
    frameUp(z, dt) {
      const S = z.wl, p = z.player; if (!S || z.dying) return; S.m = Math.max(0, S.m - dt * 2.2); const x0 = S.px, y0 = S.py, dx = p.x - x0, dy = p.y - y0; let near = 0;
      if (dx || dy) { S.px = p.x; S.py = p.y; if (Math.abs(dx) < 4 && Math.abs(dy) < 4) {
        const m = Math.hypot(dx, dy * AS); S.hx = dx / m; S.hy = dy * AS / m; S.m = Math.min(1, S.m + 0.3); stream(z, Math.sign(dx), Math.sign(dy)); chests(z, x0, y0); for (const e of z.entities) if (e.kind === 'smallgift' || e.kind === 'smallram') mind(e, x0, y0, p);
        const s = WL.stump, da = D(s.x, s.y, x0, y0), db = D(s.x, s.y, p.x, p.y); near = Math.sign(da - db) * -1; if (S.swap != null) { S.swap = db > da ? S.swap + db - da : 0; if (S.swap > C.SWAP) follows(z); }
        const R = S.rope, ra = D(R.x, R.y, x0, y0), rb = D(R.x, R.y, p.x, p.y); S.near = rb < ra ? -1 : 1; } }
      const [hx, hy] = W.facing(), hm = Math.hypot(hx, hy * AS) || 1; S.hx = hx / hm; S.hy = hy * AS / hm; if (W._stillT > 0.15) waits(z, dt);
      const pl = z.find('small_stump'); if (pl) plate(z, pl, near ? near : 0, dt); for (const e of z.entities.slice()) { if (e.kind === 'smallram') ram(z, e, dt); else if (e.kind === 'smallgift') { if (shy(z, e, dt, { air: e.plate && over })) have(z, e); } if (W.zone !== z) return; } rope(z, dt);
    } });
})();
