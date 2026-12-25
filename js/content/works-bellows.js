// Bellows, the colliers' newt, in the den in the middle of the roots: the fight at the bottom of section 2
// (docs/wiki/57-works-glass.md "The fight: Bellows"). Numbers: works-roots-core.js BELLOWS, CLAMPS, DEN. The rest of the place:
// works-roots.js. State: hs().bellows once it's won. Logs: '[bellows]'.
// The fight in one line: a fire you light is thrown at you when it breathes out, and goes down its throat when it breathes in.
(function () {
  const W = G.world, D = window.DARK_CORE, R = window.ROOTS_CORE, B = R.BELLOWS, H = window.HALL_CORE, T = window.HALL_TUNING, DARK = G.dark, K = DARK.kit, hs = () => G.hall.state();
  const TURN = { '(': ')', ')': '(', '<': '>', '>': '<', '/': '\\', '\\': '/', '`': '\'', '\'': '`', d: 'b', b: 'd', '{': '}', '}': '{' };
  const flip = (r) => Array.from(r).reverse().map((c) => TURN[c] || c).join('');
  // drawn facing right, nineteen by five. ':' is belly, which lights up when there's a fire in it
  const LOOK = {
    asleep: ['                   ', '    .---------.__  ', '  .\'  : : : :    `.', ' (  : : : : :  - _)', '~~`~~-------~~~~~\' '],
    fed: ['                   ', '    .---------.__ ^', '  .\'  : : : :    `.', ' (  : : : : :  - _)', '~~`~~-------~~~~~\' '],   // with its own small flame
    walk: ['                   ', '    .---------.__  ', '~-.\'  : : : :  o `.', '   \\ : : : : :   _/', '    `d-b---d-b--\'  '],
    fat: ['   .-----------.   ', ' .\' : : : : : : `. ', '( : : : : : : : o )', ' `. : : : : : : .o ', '   `-d-b--d-b--\'   '],
    out: ['   .---------.__   ', ' .\' : : : : :   `. ', '~  : : : : : : O >=', ' `. : : : : :  _.\' ', '   `-d-b--d-b-\'    '],
    thin: ['                   ', '     _   _   _.-/  ', '~-._/ )_/ )_/  o   ', '    `--:-:-:-.__   ', '     d b   d b  `\\ '],
    gulp: ['                 / ', '    _   _   _ .-/  ', '~-_/ )_/ )_/ O (   ', '   `--:-:-:-._  \\  ', '     d b  d b `-.\\ '],
    roll: ['    .-_-----_-.    ', '  .\' p q : p q `.  ', ' ( : : : : : : : ) ', '  `. : : o : : .\'  ', '    `---------\'    '],
  };
  const pose = (e, k) => { const s = LOOK[k + e.face] || (LOOK[k + e.face] = e.face > 0 ? LOOK[k] : LOOK[k].map(flip)); if (e.sprite !== s) e.sprite = s; };
  const mouth = (e) => ({ x: e.x + e.face * 10, y: e.y });
  const clamps = (z) => z.entities.filter((c) => c.kind === 'rclamp' && !c.dead);
  const floor = (z, x, y) => z.inside(x, y) && (!z.tileSolid(x, y));

  // ---------------------------------------------------------------- clamps: heaps of wood under turf
  function setClamp(c, st) {
    c.st = st; c.t = st === 'lit' ? B.burn : st === 'ash' ? B.ash : 0; c.name = { cold: 'a cold clamp', lit: 'a burning clamp', ash: 'a heap of hot ash' }[st];
    c.sprite = st === 'ash' ? ['     ', '.:::.'] : st === 'lit' ? [' ^*^ ', '▟███▙'] : [' ▄▄▄ ', '▟███▙']; c.color = st === 'lit' ? '#ff9a4a' : st === 'ash' ? '#a86a4a' : '#8a7858'; c._rgb = W.rgb(c.color);
    c.light = st === 'lit' ? Object.assign(W.light({ radius: 9, color: '#ff9a4a', intensity: 1.4, flicker: 0.25 }), { _scaled: true }) : null;
  }
  G.registerEntityKind('rclamp', { layer: 2, remember: true, verb: (e) => (e.st === 'cold' ? 'light' : null), defaults: { solid: true, footprint: true, footprintBox: true, glyph: '▲', color: '#8a7858', spriteAnchor: { x: 2, y: 1 }, desc: 'A clamp: a heap of wood with turf over it, for burning into charcoal.' },
    init(e) { setClamp(e, 'cold'); },
    onBump(e, z) {
      const p = z.player; if (e.st === 'lit') return W.log('It\'s well alight.', 'muted'); if (e.st === 'ash') return W.log('That one\'s ash. There\'s more wood underneath, when it has cooled down.', 'muted');
      if (!DARK.handLit(z) && !G.roots.burning(z).some((l) => Math.abs(l.x - p.x) <= 4 && Math.abs(l.y - p.y) <= 3)) return W.logOnce('clamp:flame', 'You\'d need a flame. A lit lamp in your hand would do it.', 'muted');
      setClamp(e, 'lit'); z.float(e.x, e.y - 1, 'fwoomp', '#ff9a4a', 0.8); W.logOnce('bellows:lit', 'The turf splits, and the whole heap goes up.', 'c-acc'); console.log('[bellows] clamp', e.n, 'lit');
    } });

  // ---------------------------------------------------------------- the breath
  // the rows it covers: from its mouth to the far wall. The end of the taproot stops it
  function lane(e, z, lean = 0) { const m = mouth(e), out = []; for (let b = -B.half; b <= B.half; b++) for (let x = m.x; z.inside(x, m.y); x += e.face) { const y = m.y + b + lean; if (!floor(z, x, y)) { if (Math.abs(x - m.x) > 6) break; continue; } out.push({ x, y }); } return out; }
  const inLane = (e, z, t, lean = 0) => { const m = mouth(e), a = (t.x - m.x) * e.face; return a >= -1 && Math.abs(t.y - m.y - lean) <= B.half; };
  G.roots.blowing = (z, x, y) => { const e = z.find('bellows'); return !!(e && !e.dead && e.act === 'breath' && e.left > 0 && inLane(e, z, { x, y }, e.leanNow)); };
  function inhale(e, z, quick) {   // or out: the tell. Never two breaths out in a row, so a fire is always worth lighting once one has passed
    const w = quick || e.last === 'out' ? 'in' : e.last && e.run < 2 && Math.random() >= B.turn ? e.last : 'out';
    if (quick) { const near = clamps(z).filter((c) => c.st === 'lit' && Math.abs(c.y - e.y) <= B.half + 1).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0] || z.player; if (Math.abs(near.x - e.x) > 9) e.face = Math.sign(near.x - e.x); }   // it turns to the nearest fire in its row, or to you
    e.run = w === e.last ? e.run + 1 : 1; e.last = w; e.dir = w; e.act = 'tell'; e.left = quick ? B.quick : B.tell; e.lean = e.hp <= e.maxHp * 0.6 ? (z.player.y > e.y ? 1 : -1) * B.swing : 0; e.leanNow = 0; e.bit = false;
    const cells = lane(e, z); if (e.lean) for (const c of lane(e, z, e.lean)) if (!cells.some((q) => q.x === c.x && q.y === c.y)) cells.push(c);
    z.telegraph(cells, e.left, () => {}, w === 'out' ? '#4a3a24' : '#262e4c', { style: 'shadow', full: true });
    z.float(e.x, e.y - 3, w === 'out' ? 'hhhhhhHHH' : 'HHHhhhhhh', w === 'out' ? '#ffd0a0' : '#a0b0e8', 0.9);
  }
  function breathe(e, z, dt) {
    e.left -= dt; e.leanNow = e.lean * (1 - Math.max(0, e.left) / B.blow); const p = z.player, m = mouth(e), out = e.dir === 'out';
    for (const l of G.roots.burning(z)) if (inLane(e, z, l, e.leanNow)) { K.lightLamp(l, false); z.float(l.x, l.y, 'fff', '#c8b088', 0.8); }
    if (inLane(e, z, p, e.leanNow)) {
      if (DARK.handLit(z)) { z._handOut = true; z.float(p.x, p.y, 'fff', '#c8b088', 0.8); }
      e.pull = (e.pull || 0) + dt; const every = out ? B.push : B.drag / G.pullScale(); while (e.pull > every) { e.pull -= every; if (out || Math.abs(p.x - m.x) > 1) W.knock((out ? 1 : -1) * e.face, 0, 0.5); }
    }
    for (const c of clamps(z)) if (c.st === 'lit' && inLane(e, z, c, e.leanNow)) {
      setClamp(c, 'ash'); c.t = out ? B.spent : B.eaten;   // blown off it, there's nothing left on top to light for a good while
      if (out) throwFire(e, z, c); else swallow(e, z, c);
    }
    if (e.left <= 0) {
      if (!out && !e.bit && Math.abs(p.x - m.x) <= 3 && Math.abs(p.y - m.y) <= 2) { e.bit = true; W.hurtPlayer(W.afterDef(B.bite), 'Bellows shuts its mouth on you', { hit: true, by: e, knock: { dx: e.face, dy: 0, n: 3 } }); }
      e.act = 'rest'; e.left = B.rest[0] + Math.random() * (B.rest[1] - B.rest[0]);
      if (out && e.hp <= e.maxHp * 0.3) { if (!e.saidQuick) { e.saidQuick = true; W.log('It hardly stops for breath now. It breathes out and then straight in again.', 'c-bad'); } inhale(e, z, true); }
    }
  }
  function throwFire(e, z, c) {   // the clamp's fire goes along the wind, a row at a time
    W.logOnce('bellows:throw', 'It blows, and the whole fire comes off the clamp at once.', 'c-bad'); console.log('[bellows] threw the fire of clamp', c.n);
    const cells = []; for (let a = 3; a < 32; a++) for (let b = -2 - Math.floor(a / 9); b <= 2 + Math.floor(a / 9); b++) { const x = c.x + e.face * a, y = c.y + b; if (floor(z, x, y)) cells.push({ x, y, a }); }
    e.thrown = (e.thrown || 0) + 1; const hit = { done: false }; for (let n = 0; n < 4; n++) { const part = cells.filter((q) => Math.floor((q.a - 3) / 8) === n); if (part.length) z.telegraph(part, 0.18 + n * 0.17, (cs) => { const p = z.player; z.telegraph(cs, 0.2, () => {}, '#ffb060', { style: 'light', light: { color: '#ff9a4a', intensity: 0.8 } }); if (!hit.done && cs.some((q) => q.x === p.x && q.y === p.y)) { hit.done = true; W.hostileHit({ damage: B.fire, burns: true, by: e, name: 'a clampful of fire' }, z); } }, '#ff7a3a', { style: 'lane' }); }
  }
  function swallow(e, z, c) {
    z.float(e.x, e.y - 2, '-' + B.eat, '#ffb060', 1); e.belly = B.belly; e.sinceFire = 0; e.eaten = (e.eaten || 0) + 1;
    W.logOnce('bellows:eat', 'The fire goes along the floor and down its throat. You can see it through its skin, still burning.', 'c-good'); console.log('[bellows] swallowed clamp', c.n, 'hp', Math.round(e.hp));
    e._fire = true; W.damageEnemy(e, B.eat, { src: 'fire', pierce: true }); e._fire = false;
  }
  // ---------------------------------------------------------------- the rest of what it does
  function roll(e, z) {
    const p = z.player, up = p.y < e.y, y0 = up ? e.y - 2 - B.roll.rows : e.y - 2, y1 = up ? e.y + 2 : e.y + 2 + B.roll.rows, cells = []; for (let y = y0; y <= y1; y++) for (let x = e.x - 10; x <= e.x + 10; x++) if (floor(z, x, y) && !(Math.abs(x - e.x) <= 9 && Math.abs(y - e.y) <= 2)) cells.push({ x, y });   // not where it's lying already: you couldn't see it
    e.act = 'roll'; e.left = B.roll.tell; e.near = 0; pose(e, 'roll');
    z.telegraph(cells, B.roll.tell, (cs) => {
      if (e.dead) return; const q = z.player; if (cs.some((c) => c.x === q.x && c.y === q.y)) W.hurtPlayer(W.afterDef(B.roll.dmg), 'Bellows rolls on you', { hit: true, by: e, knock: { dx: 0, dy: up ? -1 : 1, n: 2 } });
      for (const c of clamps(z)) if (cs.some((k) => k.x === c.x && k.y === c.y)) setClamp(c, 'ash');
      for (const l of G.roots.burning(z)) if (cs.some((c) => c.x === l.x && c.y === l.y)) K.lightLamp(l, false);
    }, '#c8a8a8', { style: 'shadow', full: true });
  }
  function cough(e, z) {
    // one where you are and one to each side, so you can't wait beside the next clamp. They don't light clamps: it did half your work for you
    const p = z.player, at = [{ x: p.x, y: p.y }]; e.coughT = B.cough.every; for (let n = 1; n < B.cough.n; n++) at.push({ x: p.x + (n % 2 ? 7 : -7), y: p.y + (n % 2 ? 1 : -1) });
    W.logOnce('bellows:cough', 'It coughs, and bits of burning wood go everywhere.', 'c-bad');
    for (const t of at) { const cells = []; for (let b = -1; b <= 1; b++) for (let a = -2; a <= 2; a++) if (floor(z, t.x + a, t.y + b)) cells.push({ x: t.x + a, y: t.y + b }); if (cells.length) z.telegraph(cells, B.cough.tell, (cs) => { const q = z.player; if (cs.some((k) => k.x === q.x && k.y === q.y)) W.hostileHit({ damage: B.cough.dmg, burns: true, by: e, name: 'a burning ember' }, z); }, '#ff7a3a', { full: true }); }
  }
  const gapTo = (e, t) => Math.max(Math.abs(t.x - e.x) - 9, Math.abs(t.y - e.y) - 2);
  function reset(e, z) { e.hp = e.maxHp; e.phase = 0; e.awake = z._awake = e.spriteAlways = false; e.engaged = false; e.last = null; e.act = null; e.belly = 0; e.face = -1; e.x = B.ends[1]; e.y = B.rows[0]; for (const c of clamps(z)) setClamp(c, 'cold'); z.invalidate(); console.log('[bellows] goes back to sleep'); }
  // moving: free of the clamps and the player, so it's drawn by its rows and never gets stuck on what it's built round
  function shift(e, z, tx, ty, dt) {
    e.ax = (e.ax || 0) + dt * B.sideways; e.ay = (e.ay || 0) + dt * B.updown; let moved = false; const p = z.player;
    const bump = (dx, dy) => { const x = e.x + dx, y = e.y + dy; if (Math.abs(p.x - x) <= 9 && Math.abs(p.y - y) <= 2) { const o = p.x + ',' + p.y; W.knock(dx, dy, 0.5); if (o === p.x + ',' + p.y) W.knock(dx ? 0 : 1, dx ? (p.y < y ? -1 : 1) : 0, 0.5); if (Math.abs(p.x - x) <= 9 && Math.abs(p.y - y) <= 2) return false; } e.x = x; e.y = y; return (moved = true); };
    while (e.ay >= 1) { e.ay--; if (e.y !== ty) bump(0, Math.sign(ty - e.y)); }
    while (e.ax >= 1) { e.ax--; if (e.x !== tx) bump(Math.sign(tx - e.x), 0); }
    return moved;
  }
  function ai(e, z, dt) {
    const p = z.player, here = R.inDen(p.x, p.y, 1); e.stun = 0; if (!e.face) e.face = -1;
    if (!e.awake) {
      pose(e, 'asleep'); if (!here) return; e.awake = z._awake = e.spriteAlways = true; e.gone = 0; e.sinceFire = 0; e.act = 'rest'; e.left = 1.6;
      W.log('The breathing stops.', 'c-bad'); W.logOnce('bellows:hint', 'Something very big and very cold turns round to see who has come in.', 'c-acc'); console.log('[bellows] awake'); return;
    }
    e.gone = here ? 0 : (e.gone || 0) + dt; if (e.gone > B.leave) { if (!(G.state.hp <= 0) && !z.dying) W.log('Behind you the breathing starts up again. Bellows has gone back to its corner, and the damp is closing its cuts.', 'c-bad'); return reset(e, z); }
    e.engaged = true; e.belly = Math.max(0, (e.belly || 0) - dt); e.sinceFire = (e.sinceFire || 0) + dt; e.coughT = (e.coughT == null ? 1.5 : e.coughT) - dt;
    const most = e.maxHp * [1, 0.6, 0.3][e.phase || 0]; if (e.sinceFire > B.mendAfter && e.hp < most && (e.phase || 0) < 2) {   // not in the last phase: the end shouldn't slip away from you
      e.hp = Math.min(most, e.hp + B.mend * dt); W.logOnce('bellows:mend', 'The cuts in its hide are closing up. The damp down here is good for it.', 'c-bad'); }
    e.near = gapTo(e, p) <= 2 && Math.abs(p.x - e.x) <= 9 ? (e.near || 0) + dt : Math.max(0, (e.near || 0) - dt);
    if (e.act === 'tell') { pose(e, e.dir === 'out' ? 'fat' : 'thin'); if ((e.left -= dt) <= 0) { e.act = 'breath'; e.left = B.blow; if (e.dir === 'in') { const m = mouth(e), c = []; for (let b = -2; b <= 2; b++) for (let a = -3; a <= 3; a++) if (floor(z, m.x + a, m.y + b) && !(Math.abs(m.x + a - e.x) <= 9)) c.push({ x: m.x + a, y: m.y + b }); z.telegraph(c, B.blow, () => {}, '#a04040', { style: 'shadow' }); } } return; }   // where the mouth will shut
    if (e.act === 'breath') { pose(e, e.dir === 'out' ? 'out' : 'gulp'); return breathe(e, z, dt); }
    if (e.act === 'roll') { pose(e, 'roll'); if ((e.left -= dt) <= 0) { e.act = 'rest'; e.left = 0.5; } return; }
    if (e.near > B.roll.lean) return roll(e, z);
    if (e.hp <= e.maxHp * 0.3 && e.coughT <= 0) cough(e, z);
    // the warmest thing: the nearest fire, or you. It gets into that row and squares up to it
    const lit = clamps(z).filter((c) => c.st === 'lit').sort((a, b) => Math.hypot(a.x - e.x, (a.y - e.y) * 2) - Math.hypot(b.x - e.x, (b.y - e.y) * 2)), t = lit[0] || p;
    const row = t === p ? (Math.abs(p.y - e.y) <= B.half ? e.y : p.y < R.CY ? B.rows[0] : B.rows[1]) : t.y < R.CY ? B.rows[0] : B.rows[1];
    // it stays where it is and turns round if that puts the thing in front of its mouth, and goes to the far end if it's too close
    const end = Math.abs(t.x - e.x) >= (t === p ? 0 : 16) ? e.x : t.x < R.CX - 6 ? B.ends[1] : t.x > R.CX + 6 ? B.ends[0] : Math.abs(e.x - B.ends[0]) < Math.abs(e.x - B.ends[1]) ? B.ends[0] : B.ends[1];
    const face = Math.sign(t.x - end) || e.face, there = e.x === end && e.y === B.rows[row === B.rows[1] || row > R.CY ? 1 : 0]; e.left -= dt;
    if (!there) { pose(e, 'walk'); if (e.x !== end) e.face = Math.sign(end - e.x); e.stall = shift(e, z, end, row > R.CY ? B.rows[1] : B.rows[0], dt) ? 0 : (e.stall || 0) + dt; if (e.stall < 1.5) return; }
    e.face = face; pose(e, 'walk'); if (e.left <= 0) { e.stall = 0; inhale(e, z); }
  }
  // what the air is doing: leaves along the lane, away from it or into it, all through the tell and the breath
  const leaves = (z) => W.fx.add(z, { life: 1e9, layer: 'air', still: () => { const e = z.find('bellows'); return !e || (e.act !== 'tell' && e.act !== 'breath'); }, draw(pen, t, k, zz) {
    const e = zz.find('bellows'); if (!e || (e.act !== 'tell' && e.act !== 'breath')) return; const m = mouth(e), on = e.act === 'breath', way = (e.dir === 'out' ? 1 : -1) * e.face, len = 62;
    for (let i = 0; i < (on ? 90 : 36); i++) { const s = W.fx.hash(i, 5, 9) * len, a = (((s + way * e.face * (on ? 52 : 20) * zz.t * (0.7 + W.fx.hash(i, 2, 3) * 0.6)) % len) + len) % len, x = Math.round(m.x + e.face * a), y = Math.round(m.y - B.half + W.fx.hash(i, 8, 1) * B.half * 2 + (on ? e.leanNow : 0)); if (floor(zz, x, y)) pen.put(x, y, on ? '-' : ',\'`'[i % 3], e.dir === 'out' ? [200, 170, 120] : [130, 150, 210]); }
  } });
  G.roots.wake = leaves;   // works-roots.js, on the way in
  G.registerEnemy({
    id: 'bellows', name: 'Bellows', glyph: 'B', color: '#8a94a0', hp: B.hp, atk: B.roll.dmg, attackSpeed: 0.01, speed: 1, sight: 0, boss: true, dayOk: true, music: 'boss', sprite: LOOK.asleep, spriteAnchor: { x: 9, y: 2 }, footprint: true, footprintBox: true, spriteWhole: true, spriteAlways: false,
    drops: { fireflies: B.ff }, deathText: 'The last of the fire goes down, and Bellows stops.', desc: 'A newt, grey and very fat, as long as a cart with the horse still on it. It hasn\'t been warm for two hundred years.',
    spriteColor: (ch, i, j, e) => (ch === ':' ? (e.belly > 0 ? (Math.floor((i + (e.belly * 6)) % 3) ? '#ff9a4a' : '#ffd080') : '#5a646e') : ch === 'o' || ch === 'O' ? '#d8e0c0' : ch === '=' ? '#e8e0d0' : e.belly > 0 ? '#c89a80' : null),
    phases: [{ at: 0.6, onEnter: () => W.log('Its head starts to swing as it breathes. Watch which way it leans.', 'c-bad') }, { at: 0.3, onEnter: () => W.log('There\'s something wrong with its breathing now. It rattles.', 'c-bad') }], ai,
    onDamage(e, amount, opts) { if (e._fire) return amount; if (!e.awake) return 0; if (e.belly > 0) { W.logOnce('bellows:warm', 'With a fire in it its hide goes soft.', 'c-good'); return amount * B.warm; } W.logOnce('bellows:cold', 'It\'s like hitting a wet sandbag. You hardly mark it.', 'muted'); return amount * B.cold; },
    onFlash(e) { e.stun = 0; return undefined; },
    onDeath(e, z) {
      const h = hs(); h.bellows = true; z._awake = false; z.combatT = 0; for (const c of clamps(z)) if (c.st === 'lit') setClamp(c, 'ash'); console.log('[bellows] won at playTime', Math.round(G.state.playTime));
      W.log('Nothing happens for a while. Then it hiccups, and a very small blue flame comes up, and stays there on the end of its nose.', 'c-ff');
      W.log('Bellows looks at that for some time. Then it winds itself round the root and goes to sleep, and the air that comes past you is warm.', 'c-ff');
      G.give('colliersbellows'); G.findSecret('works_bellows'); G.discover('n_bellows'); z.spawn({ kind: 'bellows', id: 'bellows_asleep', x: 82, y: 46 }); G.hall.stepOut(z); if (!z.find('post_c3')) z.spawn({ kind: 'wpost', id: 'post_c3', post: 'c3', x: D.POSTS.c3.x, y: D.POSTS.c3.y });
      W.hint('There\'s a post in the den, and a stair in its north wall.'); G.save(); z.invalidate(); DARK.sync(z);
    },
  });
  G.registerNote({ id: 'n_bellows', cat: 'creatures', title: 'Bellows', text: 'A newt the length of a cart and horse. The colliers brought it down to keep the cellar dry, and it learned to blow on their fires. When they left, the last fire went out, and it was cold for a very long time.\n\nIt has a small one of its own now. It lives in the middle of the roots and it eats **charcoal**, whatever the notice says.' });
  G.registerSecret('works_bellows', 'where the draught was coming from');
  G.registerEntityKind('bellows', { layer: 2, remember: true, verb: () => 'talk to', defaults: { solid: true, footprint: true, footprintBox: true, glyph: 'B', color: '#a89a90', name: 'Bellows', spriteAnchor: { x: 9, y: 2 }, sprite: LOOK.fed, spriteColor: (ch) => (ch === '^' ? '#7ab8ff' : ch === ':' ? '#c87a4a' : ch === '-' ? '#c8b0a0' : null), light: { radius: 3, color: '#ff9a5a', intensity: 0.7, flicker: 0.2 }, desc: 'Bellows, asleep, with a small blue flame on the end of its nose. It\'s warm enough in here to take your coat off.' },
    onBump: () => feed() });
  function feed() {
    const h = hs(), c = T.BLOW, n = (h.blowNext || 0) - h.secs, on = H.blowing(h);
    G.ui.say('Bellows', on ? 'Bellows is awake, and blowing up through the hatch as hard as it can. Everything in the hall is going twice as fast.' : n > 0 ? 'Bellows is asleep and full. It might be hungry again in ' + Math.ceil(n / 60) + ' minutes.' : 'One eye opens. It looks at you, and then at your hands. Give it ' + c.coal + ' charcoal and it will blow up through the hatch for ten minutes, and everything in the hall will work twice as fast.',
      [on || n > 0 ? null : { label: 'feed it ' + c.coal + ' charcoal', cls: h.goods.coal >= c.coal && h.posts.c3 ? 'ffbtn' : 'cant', fn: () => { if (!h.posts.c3) return W.log('It can\'t find the hatch in the dark. Light the post beside it first.', 'c-bad'); const r = H.blow(h); if (!r.ok) return W.log('You have ' + G.fmt(Math.floor(h.goods.coal)) + ' charcoal. It wants ' + c.coal + '.', 'c-bad'); G.save(); W.log('Bellows crunches it all up, breathes in for a very long time, and points its nose at the hatch.', 'c-good'); console.log('[bellows] fed'); } }, { label: 'scratch it behind the gills', fn: () => W.log('The flame on its nose goes yellow for a moment.', 'c-acc') }, { label: 'leave it to sleep', fn() {} }].filter(Boolean));
  }
  DARK.bellowsDialog = (e, z) => {
    const h = hs(), q = h.posts.c3, t = T.POSTS.c3, on = q && q.on, sz = G.fmt(t.light);
    G.ui.say(t.name, 'A lamp post with a leather pipe on it, and the marks of very small teeth. ' + (on ? 'It\'s burning ' + sz + ' light a minute, and both charcoal posts send twice as much while it does.' : 'Lit, it would burn ' + sz + ' light a minute, and both charcoal posts would send twice as much.'),
      [on ? { label: 'put it out', fn: () => { H.setPost(h, 'c3', false); DARK.sync(z); } } : { label: 'light it', cls: h.light >= H.toStart('c3') ? 'ffbtn' : 'cant', fn: () => {
        if (h.light < H.toStart('c3')) return W.log('It takes ' + H.toStart('c3') + ' candles on the shelf to start it, and there are ' + G.fmt(Math.floor(h.light)) + '.', 'c-bad');
        if (q) H.setPost(h, 'c3', true); else H.winPost(h, 'c3'); console.log('[bellows] the post is lit'); G.save(); DARK.sync(z); W.log('The post catches. Behind you Bellows sighs, and the flame leans over and comes back.', 'c-good'); } }, { label: 'go back up to the hall', fn: () => G.hall.enter('hatch') }, { label: 'leave it', fn() {} }]);
  };
  G.roots.fight = (z, dt) => { for (const c of clamps(z)) if (c.t > 0 && (c.t -= dt) <= 0) setClamp(c, c.st === 'lit' ? 'ash' : 'cold'); };

  G.ABILITIES.puff = 'blows by hand push small creatures back a step (js/content/works-bellows.js; the colliers\' bellows)';
  G.registerItem({ id: 'colliersbellows', name: 'the colliers\' bellows', slot: 'offhand', ability: 'puff', color: '#b08a6a', does: 'every blow comes with a puff of air that shoves small creatures back a step',
    desc: 'A pair of hand bellows with a newt burned into the leather. Bellows had been lying on them.' });
  G.on('enemyHurt', (e, n, opts, z) => {
    if (!opts || opts.src !== 'melee' || e.dead || e.boss || !G.hasAbility('puff') || (e.sprite && (e.sprite.length > 3 || Math.max(...e.sprite.map((r) => r.length)) > 7))) return; const p = z.player, dx = Math.sign(e.x - p.x), dy = dx ? 0 : Math.sign(e.y - p.y);
    for (let k = 0; k < z.scale; k++) { e.moveCd = 0; if (!W.ai.step(e, z, dx, dy)) break; }   // moveCd: a step it has just taken doesn't save it
  });
})();
