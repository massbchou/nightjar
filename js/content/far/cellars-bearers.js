// THE PALLBEARERS AND THE CANDLE MOTH, the far cellars' own creatures (docs/wiki/78-lich-extension.md section 6a).
//   FAR.bearers(z, id, at, o) -> the four bearers (the coffin is a picture that goes with them and isn't in the list)      FAR.moth(z, id, at, o) -> [the moth]
// Either wakes when it sees you, is hit, or has `awake` or `rung` set (life.rouse). Both wait for the shared clock z.mz.bigT (seconds until the next big blow may start; life.frame runs it down) and set it.
//
// PALLBEARERS (`farbearer`): four people, one body. What they do is on the coffin, `co` (e.co on each of them), and whichever living one comes first runs it. co.st:
//   rest (sitting on it), hup (picking it up), go (lining up on you, or on the way to you), turn, aim (the lane is marked), run, stop (out of breath), swing (all the way round, for who is beside them).
//   co.pose: h (carried across), v (up or down), up (stood on its end: how they get round corners and through passages; they can't run like that). With two down it falls and bursts (burst), and the rest are `loose`.
// What it asks of you: get out of the lane, then hit them while they get their breath, and be gone when they swing it round.
//
// CANDLE MOTH (`farmoth`): goes for the brightest flame it can see: one on a stand or lying about, then a servant's, then the violet one in your lantern, then the lantern itself. e.st:
//   rest, fly, swoop (your light is marked), bite (somebody else's), miss (on the floor), fed (slow, near the ground, and shaking dust out: whatever is in it sneezes, you too).
(function () {
  const FAR = G.farground, W = G.world, L = G.lich, RL = G.realm, fx = W.fx, F = L.flame, M = G.twilight.life, AS = W.CELL_ASPECT, T = FAR.themes.cellars, MARK = '#8a52d0', H_ = '\u00a0';
  const N = Object.assign(T.N, {
    // hp in blows of somebody dressed for it; run, swing, slap: what each takes, as RL.T.raw has it; from: how much room they want for a run; long: the furthest they run; pant: at a wall, and in the open
    bearer: { hp: 6, run: 'heavy', swing: 'medium', slap: 'chip', notice: 34, hup: 0.8, count: 0.95, speed: 66, long: 74, from: 5, pant: [1.6, 0.65], every: 0.35, turn: 0.6, arc: 0.85, reach: 13, near: 3, shift: 0.52, haul: 0.6, dazed: 1, down: 0.6, sick: 1.4 },
    // dark: how long your light is down, and what is left of it (in the lantern's own measure); fed: how long it takes over a meal; dust: how wide, how often
    moth: { hp: 6, hit: 'light', sneeze: 0.03, notice: 34, pace: 0.86, heavy: 0.34, from: 17, tell: 0.85, every: 1.5, missed: 1.3, fed: 8, dust: 21, puff: 2.5, hang: 2.2, tickle: 0.7, others: 1.6, dark: 5, left: 1.4, soft: 1.5, dazed: 1.1, see: 62 } });
  const raw = (h) => RL.T.raw('lich', h), alive = (z, e) => !e.dead && z.entities.includes(e), you = () => M.you(), sd = M.sd, sgn = (n) => Math.sign(n) || 1;
  const big = (z, s) => { z.mz.bigT = Math.max(z.mz.bigT || 0, s); }, clear = (z) => !((z.mz.bigT || 0) > 0) && M.mayHit(z) && !RL.carried(z), unmark = (z, o) => { const i = z.telegraphs.indexOf(o.mark); if (i >= 0) z.telegraphs.splice(i, 1); o.mark = null; };
  const sees = (z, c) => z.inside(c.x, c.y) && z.los[c.y * z.w + c.x] === 1, covers = (z, l) => l.some((e) => W.occupies(e, z.player.x, z.player.y));
  // you were standing where one of them has to be: you end up beside them
  const aside = (z, l) => { if (!covers(z, l)) return; const p = z.player, seen = new Set([p.x + ',' + p.y]), q = [[p.x, p.y]]; for (const [x, y] of q) { if (q.length > 900) return; if (!l.some((e) => W.occupies(e, x, y)) && !z.blocked(x, y)) return W.teleport(x, y); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + a) + ',' + (y + b); if (!seen.has(k) && M.open(z, x + a, y + b)) { seen.add(k); q.push([x + a, y + b]); } } } };

  // ================================================================ the pallbearers
  const B = N.bearer, WOOD = ['#8a5c34', '#6a4426', '#53341c'], BRASS = '#f0cc70', FACE = '#f2ead8', COAT = '#a8a2c4', CLOTH = '#5a5078';
  // each of the four has the piece of coffin over them in their own picture, so a blow at the coffin is a blow at whoever is under it. S(rows, coffin rows): how a picture is coloured
  const wood = (j) => WOOD[Math.min(2, j)], ink = (n) => (c, i, j) => (j < n ? (c === '✝' || c === 'o' ? BRASS : '#c08a54') : '()o'.includes(c) ? (c === 'o' ? '#ffffff' : FACE) : c === '█' ? CLOTH : COAT), back = (n) => (c, i, j) => (j < n ? wood(j) : j === n ? '#4a4252' : c === '█' || c === ':' ? CLOTH : null);
  const LEGS = [['/', H_, H_, '\\'], [H_, '|', '|', H_], ['\\', H_, H_, '/'], [H_, '|', '|', H_]].map((r) => r.join(''));
  const look = (e, rows, ax, ay, n) => { const k = rows.join('|') + n; if (e.lookK === k && e.spriteAnchor.x === ax && e.spriteAnchor.y === ay) return; e.lookK = k; e.sprite = rows; e.spriteAnchor = { x: ax, y: ay }; e.spriteColor = ink(n); e.spriteBg = back(n); };
  // the two in the middle take up the room between them, so there's nowhere to stand under the coffin
  const mid = (i, rows) => (i === 1 ? rows.map((q) => q + H_) : i === 2 ? rows.map((q) => H_ + H_ + q) : rows), OFF = [-8, -4, 3, 7], NARROW = [[-2, -1], [2, -1], [-2, 3], [2, 3]], ENDS = [[-2, -1], [2, -1], [-2, 0], [2, 0]];
  const LID = { h: ['▁'.repeat(19), '─o──────' + '─✝─' + '──────o─'], v: ['▁▁▁', '│o│', '│✝│', '│▏│', '│▏│', '│▏│', '│o│', '───'], up: ['▁▁▁', '│o│', '│✝│', '│▏│', '───'], open: ['▁▂▁' + '\\_ /'.replace(' ', H_) + '▂▁▁_', '╲▒░▒▒░▒░▒▒╱'] };
  G.registerEntityKind('farcoffin', { layer: 1, verb: () => null, defaults: { solid: false, footprint: true, glyph: H_, color: '#c08a54', name: 'a coffin', desc: 'A plain wooden coffin with brass handles.', spriteWhole: true },
    // this runs while they're stunned as well (their own ai doesn't): whatever stops one of them (a flash, a sheet, a ton of coal) ends what they were about to do and takes its mark up, and you're never left standing inside them
    onTick(P, dt, z) { const co = P.co; if (!co || co.st === 'burst') return; const all = men(z, co); if (all.some((e) => e.stun > 0) && ['aim', 'run', 'swing'].includes(co.st)) halt(z, co, 0.4); if (co.st !== 'run' && !RL.carried(z)) aside(z, all); } });
  function layout(z, co) {
    const { x, y, pose } = co, f = Math.floor(co.leg || 0), sit = co.st === 'rest' && pose === 'h', arms = co.st === 'stop' ? ['/', '\\'] : ['\\', '/'];
    co.pack.forEach((e, i) => { if (!alive(z, e) || e.loose) return; const k = (f + i * 1) % 4, step = LEGS[co.moving || co.st === 'aim' ? k : 1], blink = (Math.floor(z.t * 3) + i * 5) % 17 === 0 ? '(--)' : '(oo)';
      if (sit) { e.x = x + OFF[i]; e.y = y - 1; return look(e, mid(i, [blink, '/██\\', '|' + H_ + H_ + '|']), i === 2 ? 3 : 1, 2, 0); }
      if (pose === 'h') { e.x = x + OFF[i]; e.y = y; return look(e, [['▁▁▁▁', '▁▁▁▁▁', '▁▁▁▁▁▁', '▁▁▁▁'][i], ['─o──', '─────', '✝─────', '──o─'][i]].concat(mid(i, [blink, arms[0] + '██' + arms[1], step])), i === 2 ? 3 : 1, 4, 2); }
      const left = i % 2 === 0, [a, b] = (pose === 'v' ? NARROW : ENDS)[i], foot = co.moving || co.st === 'aim' ? (k & 1 ? '|' : left ? '/' : '\\') : '|'; e.x = x + a; e.y = y + b;
      const rows = pose === 'up' && i < 2 ? [left ? '(o' : 'o)'] : left ? ['(o', '/█', H_ + foot] : ['o)', '█\\', foot + H_], full = (pose === 'v' && i > 1 ? [H_ + H_] : []).concat(rows).map((q) => (left ? q + H_.repeat(2) : H_ + q)); look(e, full, 1, full.length === 1 ? 2 : full.length - 1, 0); });
    const P = co.pic; P.x = x; P.y = y; const key = sit ? 'sit' : pose; if (P.lookK !== key) { P.lookK = key; P.sprite = LID[pose]; P.spriteAnchor = pose === 'h' ? { x: 9, y: sit ? 1 : 4 } : pose === 'v' ? { x: 1, y: 4 } : { x: 1, y: 5 }; P.spriteColor = (c) => (c === '✝' || c === 'o' ? BRASS : c === '▏' ? WOOD[1] : '#c08a54'); P.spriteBg = (c, i, j) => (pose === 'h' ? wood(j) : j === 0 ? WOOD[0] : j === LID[pose].length - 1 ? WOOD[2] : i === 1 ? WOOD[0] : WOOD[1]); }
  }
  // ---- where the whole body fits. Its own ground: 19 by 2 carried across, 7 by 7 up and down, 7 by 2 on its end
  const BOX = { h: [-9, 9, -1, 0], v: [-3, 3, -3, 3], up: [-3, 3, -1, 0] }, CRATE = 'a stack of crates';
  const things = (z) => { const s = z._cofT; if (s && z.t - s.t < 0.5 && z.t >= s.t) return s.set; const p = z.player, set = new Set(); for (const e of z.entities) if (e.solid && !e.dead && !e.hidden && e.kind !== 'enemy' && Math.abs(e.x - p.x) < 130 && Math.abs(e.y - p.y) < 60) for (const c of e.sprite && e.footprint ? W.spriteCells(e) : [e]) set.add(c.y * z.w + c.x); z._cofT = { t: z.t, set }; return set; };
  const crate = (z, x, y) => z.inside(x, y) && z.tileAt(x, y).name === CRATE && !z.far.places.some((q) => FAR.hasUse(q) && x >= q.x && x < q.x + q.w && y >= q.y && y < q.y + q.h);
  const fits = (z, pose, x, y, smash) => { const [a, b, c, d] = BOX[pose], S = things(z); for (let j = y + c; j <= y + d; j++) for (let i = x + a; i <= x + b; i++) if (!(M.open(z, i, j) || (smash && crate(z, i, j))) || S.has(j * z.w + i)) return false; return true; };
  const inBox = (co, c, more = 0) => { const [a, b, e, d] = BOX[co.pose]; return c.x >= co.x + a - more && c.x <= co.x + b + more && c.y >= co.y + e - (co.pose === 'h' ? 1 : 0) - more && c.y <= co.y + d + more; };
  const men = (z, co) => co.pack.filter((e) => alive(z, e) && !e.loose);
  // one step of the lot of them, unless you're in the way
  const move = (z, co, dx, dy, pose = co.pose) => { if (!fits(z, pose, co.x + dx, co.y + dy)) return false; const p = z.player; if (men(z, co).some((e) => W.occupies(e, p.x - dx, p.y - dy))) return false; co.x += dx; co.y += dy; return true; };
  // steps to where they can swing it at you, for something 7 cells wide and 2 high, over the ground round you only
  function wayTo(z, co) {
    const p = z.player, old = co.way; if (old && z.t - old.t < 1 && Math.abs(old.px - p.x) + Math.abs(old.py - p.y) < 3) return old; const X = 100, Y = 44, w = 2 * X + 1, d = new Int16Array(w * (2 * Y + 1)).fill(-1), memo = new Map(), q = [], at = (x, y) => (Math.abs(x - p.x) > X || Math.abs(y - p.y) > Y ? -9 : (y - p.y + Y) * w + x - p.x + X), ok = (x, y) => { const k = at(x, y); if (!memo.has(k)) memo.set(k, fits(z, 'up', x, y)); return memo.get(k); };
    for (let y = p.y - 1; y <= p.y + 4; y++) for (let x = p.x - 6; x <= p.x + 6; x++) if (z.dmap[y * z.w + x] >= 0 && z.dmap[y * z.w + x] < 14 && ok(x, y)) { d[at(x, y)] = 0; q.push([x, y]); }
    for (const [x, y] of q) { const v = d[at(x, y)]; if (v > 170) break; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = at(x + a, y + b); if (k >= 0 && d[k] < 0 && ok(x + a, y + b)) { d[k] = v + 1; q.push([x + a, y + b]); } } }
    return (co.way = { t: z.t, px: p.x, py: p.y, of: (x, y) => { const k = at(x, y); return k < 0 ? -1 : d[k]; } });
  }
  // the lane of a run from here: every cell the front of it goes over, as far as the first wall
  function lane(z, co) { const [dx, dy] = co.pose === 'h' ? [co.dir, 0] : [0, co.dir], u = dy ? AS : 1, cells = [], seen = new Set(), add = (x, y) => { const k = y * z.w + x; if (!seen.has(k) && z.inside(x, y) && (M.open(z, x, y) || crate(z, x, y))) { seen.add(k); cells.push({ x, y }); } }, [a, b, c, d] = BOX[co.pose]; let n = 0;
    while (n * u < B.long && fits(z, co.pose, co.x + dx * (n + 1), co.y + dy * (n + 1), true)) { n++; if (dx) for (let j = c - 1; j <= d; j++) add(co.x + dx * (n + 9), co.y + j); else for (let i = a; i <= b; i++) add(co.x + i, co.y + dy * (n + 3)); } return { n, cells, set: seen }; }
  // can you get out of it in time, walking? If not they don't run: they come on, and you have to give way or fight them there
  function wayOut(z, set, secs) { const p = z.player, far = you() * secs * 0.7, best = new Map([[p.y * z.w + p.x, 0]]), q = [[p.x, p.y, 0]]; for (const [x, y, c] of q) { if (!set.has(y * z.w + x)) return true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, k = Y * z.w + X, v = c + (b ? AS : 1); if (v <= far && !(best.get(k) <= v) && !z.blocked(X, Y)) { best.set(k, v); q.push([X, Y, v]); } } } return false; }
  // whoever is in the way of the coffin: knocked over, a flame knocked out of them, a loose flame sent rolling
  const theirs = (e) => (e.sprite ? W.spriteCells(e) : [e]);
  function bash(z, co, on, dx, dy) {
    for (const f of F.list(z).slice()) if (['lie', 'roll'].includes(f.st) && !f.big && on({ x: Math.round(f.x), y: Math.round(f.y) })) F.knock(f, dx, dy, 34);
    for (const e of FAR.foes(z)) { if (co.pack.includes(e) || co.hit.has(e) || e.boss || e.hidden || (e.enemy === 'farmoth' && e.up) || !theirs(e).some(on)) continue; co.hit.add(e); z.float(e.x, e.y - 2, 'OOF', '#ffd0a0', 0.8); fx.bits(z, e.x, e.y - 1, { n: 10, glyphs: '*\',', colors: ['#c08a54', '#efe6d4'], speed: 28, life: 0.5, up: 6 });
      if (e.co && e.co !== co && !e.loose) { halt(z, e.co, 1.2); continue; } if (L.has(e)) { F.knock(e.flame, dx, dy); e.stun = 1.2; W.logOnce('farbearer:servant', 'The coffin knocks the flame right out of the servant.', 'c-good'); } else { W.damageEnemy(e, RL.T.hp('lich', 'light'), { src: 'coffin' }); if (!e.dead) e.stun = 1.2; } }
  }
  const to = (co, st, t = 0) => { co.st = st; co.t = t; co.moving = false; for (const e of co.pack) e.helpless = st === 'stop' ? 'out of breath' : null; };
  const halt = (z, co, secs) => { if (co.st === 'rest' || co.st === 'burst') return; unmark(z, co); to(co, 'stop', secs); };
  const turn = (co, pose, dir, secs) => { co.then = pose; co.dir = dir; co.pose = 'up'; to(co, 'turn', secs); };
  // ---- what they do, all four of them
  function drive(z, co, dt, lead) {
    const p = z.player, all = men(z, co), pace = lead.pace || 1, see = all.some((e) => sees(z, e)) || sees(z, co), d = sd(co, p); co.cd = Math.max(0, co.cd - dt); co.leg = (co.leg || 0) + dt * (co.st === 'run' ? 16 : co.st === 'aim' ? 9 : 6); for (const e of all) e.engaged = co.st !== 'rest';
    if (all.some((e) => e.stun > 0)) { if (['aim', 'run', 'swing'].includes(co.st)) halt(z, co, 0.8); return layout(z, co); }
    if (co.st !== 'rest') co.t -= dt;
    if (co.st === 'rest') { if (all.some((e) => e.awake || e.rung) || (see && d < B.notice * G.tune('seen', 1))) hup(z, co); }
    else if (co.st === 'hup') { if (co.t <= 0) to(co, 'go'); }
    else if (co.st === 'turn') { if (co.t <= 0) { if (fits(z, co.then, co.x, co.y)) co.pose = co.then; to(co, 'go'); layout(z, co); aside(z, all); } }
    else if (co.st === 'stop') { if (co.t <= 0) { co.cd = B.every; to(co, 'go'); } }
    else if (co.st === 'aim') { big(z, co.t + 0.3); const n = Math.min(3, 1 + Math.floor((B.count - co.t) / B.count * 3)); if (n !== co.said) { co.said = n; z.float(co.x, co.y - 6, ['one', 'two', 'THREE'][n - 1], n > 2 ? '#ffb070' : '#e8dcc0', 0.5); } if (co.t <= 0) { to(co, 'run'); co.fn = 0; co.n = 0; co.hit = new Set(); co.got = co.gotYou = false; } }
    else if (co.st === 'run') run(z, co, dt, all, pace);
    else if (co.st === 'swing') { big(z, co.t + 0.3); if (co.t < -0.4) to(co, 'stop', 0.4); }
    else if (co.st === 'go') go(z, co, dt, all, pace, see, d);
    layout(z, co);
  }
  function hup(z, co) { if (co.st !== 'rest') return; to(co, 'hup', B.hup); co.away = 0; for (const e of co.pack) e.awake = e.rung = false; z.float(co.x, co.y - 5, 'HUP!', '#e8dcc0', 0.9); if (co.pose === 'h') { layout(z, co); aside(z, men(z, co)); } }
  function run(z, co, dt, all, pace) {
    const [dx, dy] = co.pose === 'h' ? [co.dir, 0] : [0, co.dir], u = dy ? AS : 1, p = z.player; co.moving = true; big(z, 0.5); co.fn += B.speed * pace * dt / u;
    while (co.fn >= 1) { co.fn--;
      if (co.n * u >= B.long || !fits(z, co.pose, co.x + dx, co.y + dy, true)) { const wall = co.n * u < B.long, X = co.x + dx * 9, Y = co.y + dy * 3; halt(z, co, B.pant[wall ? 0 : 1]); if (wall) { z.float(X, Y - 3, 'THUMP', '#ffb070', 0.9); fx.shake(z, 4, 0.25); fx.bits(z, X, Y - 1, { n: 18, glyphs: '.,:°', colors: ['#8a84a0', '#c08a54'], speed: 26, life: 0.7, up: 5 }); } else z.float(co.x, co.y - 6, 'phew', '#e8dcc0', 0.9); layout(z, co); return aside(z, all); }
      co.x += dx; co.y += dy; co.n++; if (co.mark) co.mark.cells = co.mark.cells.filter((q) => (dx ? (q.x - co.x) * dx > 9 : (q.y - co.y) * dy > 3)); const [a, b, c, d] = BOX[co.pose]; for (let j = co.y + c; j <= co.y + d; j++) for (let i = co.x + a; i <= co.x + b; i++) if (crate(z, i, j)) { z.setTile(i, j, z.far.codes.floor); if ((i + j) % 3 === 0) fx.bits(z, i, j, { n: 6, glyphs: '▪/\\-', colors: ['#9a7a52', '#6a4a28'], speed: 30, life: 0.7, up: 8 }); }
      bash(z, co, (q) => inBox(co, q), dx, dy);
      const clip = (key) => { const p = z.player; if (co[key] || !inBox(co, p) || !M.mayHit(z)) return; co[key] = true; const side = co.pose === 'h' ? { dx: 0, dy: p.y >= co.y ? 1 : -1, n: 1 } : { dx: p.x >= co.x ? 1 : -1, dy: 0, n: 2 }; if (RL.hurt(z, { raw: raw(B.run), name: 'the pallbearers\' coffin', by: all[0], heavy: true, knock: side, down: B.down }) === 'hit') { z.float(p.x, p.y - 1, 'WHUMP', '#ffb070', 0.9); fx.shake(z, 5, 0.3); W.logOnce('farbearer:run', 'The end of the coffin catches you in the stomach and knocks you flat.', 'c-bad'); } };
      clip('got'); if (FAR.besidePicture) FAR.besidePicture(() => clip('gotYou')); if (z.dying || W.zone !== z) return; }
  }
  function swing(z, co) {
    to(co, 'swing', B.arc); const w = B.reach, body = men(z, co), S = things(z), cells = RL.disc(co.x, co.y - 1, w * 2).filter((c) => M.open(z, c.x, c.y) && !S.has(c.y * z.w + c.x) && W.lineClear(z, co.x, co.y, c.x, c.y) && !body.some((e) => W.occupies(e, c.x, c.y))), key = new Set(cells.map((c) => c.x + ',' + c.y)); big(z, B.arc + 0.3); z.float(co.x, co.y - 6, 'mind your heads', '#e8dcc0', 0.8);
    co.mark = z.telegraph(cells, B.arc, () => { co.mark = null; const all = men(z, co), p = z.player; if (co.st !== 'swing' || !all.length || all.some((e) => e.stun > 0)) return; co.hit = new Set(); const x = co.x, y = co.y; whirl(z, x, y, w); fx.shake(z, 2, 0.15);
      if (key.has(p.x + ',' + p.y) && M.mayHit(z)) RL.hurt(z, { raw: raw(B.swing), name: 'the pallbearers\' coffin', by: all[0], from: { x, y }, knock: 1 }); if (z.dying || W.zone !== z) return;
      for (const e of FAR.foes(z)) if (!co.pack.includes(e) && theirs(e).some((c) => key.has(c.x + ',' + c.y))) { const c = { x: e.x, y: e.y }; bash(z, co, (q) => q.x === c.x && q.y === c.y, e.x - x, e.y - y); } const f = F.list(z).filter((q) => q.st === 'lie' && key.has(Math.round(q.x) + ',' + Math.round(q.y))); for (const q of f) if (!q.big) F.knock(q, q.x - x, q.y - y, 34);
      const ax = Math.abs(p.x - x) >= Math.abs(p.y - y) * AS ? 'h' : 'v', pose = [ax, 'h', 'v', 'up'].find((k) => fits(z, k, x, y)); co.dir = pose === 'v' ? sgn(p.y - y) : sgn(p.x - x); if (pose) co.pose = pose; to(co, 'stop', B.pant[1]); layout(z, co); aside(z, all); }, MARK, { style: 'shadow', full: true });
  }
  // the coffin going round, end over end, in a third of a second
  const whirl = (z, x, y, w) => fx.add(z, { life: 0.32, layer: 'air', draw(pen, t, k) { for (let q = 0; q < 4; q++) { const a = (k * 1.15 - q * 0.05) * Math.PI * 2, f = 1 - q * 0.24; for (const s of [1, -1]) for (let r = 2; r <= w; r += 0.8) for (const o of [0, 1]) pen.put(x + Math.cos(a) * r * s, y - 2 + Math.sin(a) * r * s / AS + o, q ? '░' : r > w - 1.5 ? '█' : '▓', fx.fade([192, 138, 84], f), q ? null : [83, 52, 28]); } } });
  function go(z, co, dt, all, pace, see, d) {
    const p = z.player, way = see ? null : wayTo(z, co), far = way ? way.of(co.x, co.y) : 0; co.away = !see && (far < 0 || far > 110) ? co.away + dt : 0; if (co.away > 2) return sit(z, co);
    const gap = Math.min(...all.map((e) => M.gap(e, p))), ready = co.cd <= 0 && clear(z), pick = see ? line(z, co) : null, v0 = co.pose === 'v', wall = !!pick && pick.pose === co.pose && pick.dir === co.dir && !fits(z, co.pose, co.x - (v0 ? 0 : co.dir), co.y - (v0 ? co.dir : 0));   // wall: their backs are to one, so they run from where they are
     co.mv = Math.min(2, (co.mv || 0) + you() * (co.pose === 'up' ? B.haul : B.shift) * pace * dt);
    if (pick && pick.pose === co.pose && pick.dir === co.dir && !pick.shift && pick.room >= (wall ? 1 : B.from) && ready) { const l = lane(z, co); if (l.n * (co.pose === 'v' ? AS : 1) >= (wall ? 3 : 8) && l.set.has(p.y * z.w + p.x) && wayOut(z, l.set, B.count + pick.room / B.speed)) { to(co, 'aim', B.count); co.said = 0; big(z, B.count + 0.3); co.mark = z.telegraph(l.cells, B.count + l.n * (co.pose === 'v' ? AS : 1) / B.speed + 1.5, () => { co.mark = null; }, MARK, { style: 'shadow', full: true }); return; }
      if (!l.set.has(p.y * z.w + p.x) || pick.room >= B.from + 3 || wall) co.no = { x: p.x, y: p.y }; }   // a run can't get at you there, or you couldn't get out of its way: they carry it over to you instead
    if (see && gap <= B.near && ready) return swing(z, co);
    const walk = (dx, dy) => { const c = dy ? AS : 1; if (co.mv < c) { co.moving = true; return true; } co.mv -= c; const ok = move(z, co, dx, dy); co.moving = ok; if (!ok) co.mv = 0; return ok; };
    if (pick) {
      if (pick.pose !== co.pose || pick.dir !== co.dir) return gap <= B.near && !ready ? null : turn(co, pick.pose, pick.dir, co.pose === 'up' ? B.turn * 0.6 : B.turn);
      const v = co.pose === 'v'; if (pick.shift) return walk(v ? sgn(pick.shift) : 0, v ? 0 : sgn(pick.shift)); if (pick.room < B.from + 3 && !wall) return walk(v ? 0 : -co.dir, v ? -co.dir : 0); if (pick.room > 24 || ready || wall) return walk(v ? 0 : co.dir, v ? co.dir : 0); co.moving = false; return;
    }
    // no line on you from here: stand it on its end and carry it round
    if (co.pose !== 'up') return turn(co, 'up', co.dir, B.turn * 0.6); if (gap <= B.near) { co.moving = false; return; }
    const w = way || wayTo(z, co), here = w.of(co.x, co.y); if (here < 0) { co.moving = false; return; } const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => { const v = w.of(co.x + a, co.y + b); return here ? v >= 0 && v < here : v === 0 && sd({ x: co.x + a, y: co.y + b }, p) < d; }).sort((a, b) => sd({ x: co.x + a[0], y: co.y + a[1] }, p) - sd({ x: co.x + b[0], y: co.y + b[1] }, p)); for (const q of n) if (walk(q[0], q[1])) return;   // (here is 0 from as far off as six cells to the side, which can be a step short of a swing: with you in a corner they stood there and did nothing. So they come on until they reach)
  }
  // which way to have it to run at you, how far to shuffle to be in line, and how much room there is: { pose, dir, shift, room } or null
  function line(z, co) {
    const p = z.player; let best = null, bc = 1e9; if (co.no) { if (Math.abs(co.no.x - p.x) < 3 && Math.abs(co.no.y - p.y) < 2) return null; co.no = null; }
    for (const pose of ['h', 'v']) { const v = pose === 'v', along = v ? p.y - co.y : p.x - co.x, want = v ? p.x - co.x : p.y + 1 - co.y, s = Math.sign(want), slack = v ? 2 : 1; if (pose !== co.pose && !fits(z, pose, co.x, co.y)) continue; let got = 0; while (got < Math.abs(want) && fits(z, pose, co.x + (v ? s * (got + 1) : 0), co.y + (v ? 0 : s * (got + 1)))) got++; if (Math.abs(want) - got > slack) continue;
      const room = v ? (Math.abs(along) - 3) * AS : Math.abs(along) - 9, dir = sgn(along), shift = Math.abs(want) <= (co.pose === pose ? slack : 0) ? 0 : s * got, cost = Math.abs(shift) * (v ? 1 : AS) + (pose === co.pose ? (dir === co.dir ? 0 : 8) : 12) + Math.max(0, B.from + 3 - room) * 2; if (cost < bc) { bc = cost; best = { pose, dir, shift, room }; } }
    return best;
  }
  function sit(z, co) { unmark(z, co); to(co, 'rest'); co.away = 0; co.pose = fits(z, 'h', co.x, co.y) ? 'h' : 'up'; for (const e of men(z, co)) { e.engaged = false; e.awake = e.rung = false; } layout(z, co); }
  // two down: the other two can't hold it
  function burst(z, co) {
    if (co.st === 'burst') return; unmark(z, co); to(co, 'burst'); const t = FAR.trip(), P = co.pic, left = men(z, co), at = { x: co.x, y: co.y }; if (t) t.used['coffin ' + co.id] = true;
    P.sprite = LID.open; P.spriteAnchor = { x: 5, y: 1 }; P.spriteBg = (c, i, j) => (j ? '#241a24' : null); P.spriteColor = (c) => ('▒░'.includes(c) ? '#8a5a68' : '#c08a54'); P.name = 'a broken coffin'; P.desc = 'A coffin with a pink lining, burst open along one side.';
    z.float(co.x, co.y - 3, 'CRASH', '#ffb070', 1); fx.shake(z, 5, 0.3); fx.bits(z, co.x, co.y - 1, { n: 34, glyphs: '/\\-_▪,', colors: WOOD.concat('#c08a54'), speed: 34, life: 0.9, up: 9, w: 14 });
    left.forEach((e) => { e.loose = Math.random() < 0.5 ? 'fights' : 'runs'; e.t = 3.5; e.rest = 0.8; e.helpless = null; stand(z, e); });
    const k = Math.random(), who = k > 0.4, got = k < 0.7 && t && z.far ? FAR.loot(z, at, Math.random()) : null; if (who) sleeper(z, at);
    W.log(who ? 'The coffin bursts open' + (got ? '. You find ' + got + ' in it, and the sleeper it belonged to.' : ', and there\'s a sleeper inside.') : got ? 'The coffin bursts open, and you find ' + got + ' in it.' : 'The coffin bursts open.', who && !got ? 'c-bad' : 'c-good'); console.log('[far] coffin', co.id, who ? 'sleeper' : '', got || '');
  }
  function sleeper(z, at) { const e = L.rise(z, { x: at.x, y: at.y - 2 }); e.id = 'far_cof' + at.x + '_' + at.y; if (!FAR.trip() || !z.far) return; e.far = true; e.farId = e.id; e.drops = {}; FAR.harden(e, z); }
  // ---- one of them without a coffin: waves their fists and falls over, or runs and hides
  const LOOSE = { walk: [['(oo)', '/██\\', LEGS[0]], ['(oo)', '/██\\', LEGS[1]]], hit: [['(oo)', '-██-', LEGS[1]]], over: [['_(xx)', '██/\\_']], hide: [['.__.', '(██)', '\'--\'']], flee: [['\\oo/', H_ + '██' + H_, LEGS[0]], ['\\oo/', H_ + '██' + H_, LEGS[1]]] };
  const wear = (e, k, i = 0) => { const r = LOOSE[k][i % LOOSE[k].length]; look(e, r, 1, r.length - 1, 0); };
  const stand = (z, e) => { wear(e, 'walk'); const c = M.ground(z, e, e.x, e.y); e.x = c.x; e.y = c.y; };
  function loose(e, z, dt) {
    const p = z.player, d = sd(e, p), see = sees(z, e), k = Math.floor(z.t * 7); if (!e.loose) { e.loose = 'fights'; stand(z, e); } e.cd = Math.max(0, (e.cd || 0) - dt); if (e.rest > 0) { if ((e.rest -= dt) <= 0) e.helpless = null; return; }
    if (e.loose === 'hides') { wear(e, 'hide'); e.engaged = d < 30; e.helpless = 'hiding'; return; }
    if (!e.awake && !e.rung && !(see && d < B.notice)) { e.engaged = false; return; } e.awake = true; e.engaged = true;
    if (!see && (z.dmap[e.y * z.w + e.x] < 0 || z.dmap[e.y * z.w + e.x] > 70)) { if ((e.away = (e.away || 0) + dt) > 2) { e.awake = e.rung = false; e.away = 0; } return; } e.away = 0;
    if (e.loose === 'runs') { wear(e, 'flee', k); if ((e.t -= dt) <= 0 || d > 60 || !flee(e, z, dt)) { e.loose = 'hides'; z.float(e.x, e.y - 2, 'don\'t', '#e8dcc0', 0.9); } return; }
    if (M.gap(e, p) <= 2 && see) { wear(e, 'hit'); if (e.cd > 0 || !clear(z)) return; e.cd = 2; big(z, 0.8); const cells = M.patch(z, { x: p.x, y: p.y }, 2, 1); e.rest = 0.6; RL.blow(z, { cells, tell: 0.6, raw: raw(B.slap), name: 'a pallbearer', by: e, color: MARK, until: () => e.stun > 0, onLand: (zz, how) => { if (how !== 'miss') return; wear(e, 'over'); e.rest = B.sick; e.helpless = 'flat on their back'; z.float(e.x, e.y - 2, 'whoops', '#e8dcc0', 0.8); } }); return; }
    wear(e, 'walk', k); M.walk(e, z, dt, you() * 0.5);
  }
  function flee(e, z, dt) { e.bk = Math.min(2, (e.bk || 0) + you() * 0.7 * (e.pace || 1) * dt); const at = (x, y) => z.dmap[y * z.w + x]; while (e.bk >= 1) { const here = at(e.x, e.y), n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => M.open(z, e.x + a, e.y + b) && at(e.x + a, e.y + b) > here).sort((a, b) => sd({ x: e.x + b[0], y: e.y + b[1] }, z.player) - sd({ x: e.x + a[0], y: e.y + a[1] }, z.player))[0]; if (!n) return false; e.x += n[0]; e.y += n[1]; e.bk -= n[1] ? AS : 1; } return true; }
  G.registerEnemy({ id: 'farbearer', name: 'a pallbearer', glyph: H_, color: COAT, hp: 140, atk: 0, def: 0, speed: 1, sight: 30, dayOk: true, footprint: true, spriteWhole: true, drops: {}, desc: 'One of four people in black coats who carry a coffin about. They were told where it goes, but so much more cellar has been dug since then that they can\'t find it.', deathText: 'The pallbearer lies down on the floor and stays there.',
    heeds: (e, z, d, see) => (e.co && !e.loose ? e.co.st !== 'rest' || e.awake || e.rung || (see && d < B.notice) : e.awake || (see && d < B.notice)),
    ai(e, z, dt) { const co = e.co; if (!co || e.loose || co.st === 'burst') return loose(e, z, dt); const all = men(z, co); if (all.length <= 2) return burst(z, co); if (all.find((o) => !(o.stun > 0)) === e) drive(z, co, dt, e); },
    onFlash: (e) => { e.stun = B.dazed; if (e.co && !e.loose && ['aim', 'run', 'swing'].includes(e.co.st)) halt(W.zone, e.co, 0.4); },
    onDamage: (e, n, o, z) => { e.awake = true; if (e.loose === 'hides') return n; if (e.co && e.co.st === 'rest') hup(z, e.co); return n; },
    onDeath(e, z) { L.fx.fold(z, e.x, e.y); const co = e.co; if (co && !e.loose && men(z, co).length <= 2) burst(z, co); } });
  FAR.bearers = (z, id, at, o) => {
    const c = settle(z, at), done = FAR.trip() && FAR.trip().used['coffin ' + id], co = { id, x: c.x, y: c.y, pose: c.pose, dir: 1, st: 'rest', t: 0, cd: 0.4, away: 0, pack: [], hit: new Set() };
    if (!done) co.pic = z.spawn({ kind: 'farcoffin', id: id + '_coffin', x: c.x, y: c.y, sprite: LID.h, spriteAnchor: { x: 9, y: 1 }, co });
    co.pack = [0, 1, 2, 3].map((i) => z.spawn(Object.assign({ kind: 'enemy', enemy: 'farbearer', id: id + '_' + i, x: c.x + (c.pose === 'h' ? OFF[i] : ENDS[i][0]), y: c.y, hp: RL.T.hp('lich', B.hp) }, o))).filter(Boolean);
    if (done) co.pack.forEach((e) => { e.loose = 'fights'; stand(z, e); }); else { for (const e of co.pack) e.co = co; layout(z, co); } return co.pack; };
  // the nearest place with room for the coffin lying down, else for it standing on its end, else where they were put
  function settle(z, at) { if (z.far && !M.open(z, at.x, at.y)) at = FAR.ground(z, at, 0); for (const pose of ['h', 'up']) { const seen = new Set([at.x + ',' + at.y]), q = [[at.x, at.y]]; for (const [x, y] of q) { if (q.length > 1800) break; if (fits(z, pose, x, y)) return { x, y, pose }; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + a) + ',' + (y + b); if (!seen.has(k) && M.open(z, x + a, y + b)) { seen.add(k); q.push([x + a, y + b]); } } } } return { x: at.x, y: at.y, pose: 'up' }; }

  // ================================================================ the candle moth
  const K = N.moth, WING = { '█': '#c8a878', '◉': '#ffe9a0', o: '#ffffff', '.': '#5a4030', '\\': '#e8d0a0', '/': '#e8d0a0' };
  const WIDE = [
    [' ▟██▙▖     ▗▟██▙ ', ' ▜█◉██▖\\ /▗██◉█▛ ', '  ▝▜███o.o███▛▘  ', '    ▝▀▜███▛▀▘    ', '       ▝█▘       '],
    ['       \\ /       ', ' ▗▟███▙o.o▟███▙▖ ', ' ██◉█████████◉██ ', ' ▝▀▀▀▘▜███▛▝▀▀▀▘ ', '       ▝█▘       '],
    ['       \\ /       ', '    ▗▄▟o.o▙▄▖    ', '  ▗▟█████████▙▖  ', ' ▟█◉█▛▀███▀▜█◉█▙ ', ' ▜█▛▘  ▝█▘  ▝▜█▛ ']], BEAT = [0, 1, 2, 1];
  const SLIM = [[' \\   / ', '  o.o  ', ' ▟███▙ ', '▟█◉█◉█▙', '▀▀▀▀▀▀▀'], [' \\   / ', ' ▖o.o▗ ', '▐█████▌', '▝█◉█◉█▘', '  ▝█▘  ']];
  const DARKW = { '█': 1, '▟': 1, '▙': 1, '▜': 1, '▛': 1, '▀': 1, '▄': 1, '▗': 1, '▖': 1, '▝': 1, '▘': 1, '▐': 1, '▌': 1 };
  function dress(z, e) {
    const s = e.st, rest = s === 'rest', slim = rest || e.slim, k = rest ? 0 : Math.floor(e.wing || 0), rows = slim ? SLIM[k % 2] : WIDE[s === 'miss' ? 2 : BEAT[k % 4]]; e.up = s === 'fly' || s === 'swoop' || s === 'bite'; const w = slim ? 3 : 8, ay = e.up ? 5 : 4;
    if (e.sprite !== rows) { e.sprite = rows; } if (!e.spriteAnchor || e.spriteAnchor.x !== w || e.spriteAnchor.y !== ay) e.spriteAnchor = { x: w, y: ay };
    if (e.inked !== (s === 'fed') + '') { e.inked = (s === 'fed') + ''; const full = s === 'fed'; e.spriteColor = (c, i, j, o) => { const mid = o.sprite[0].length >> 1, a = Math.abs(i - mid); if (DARKW[c]) return a < 2 ? (full ? '#c89cff' : '#8a6848') : a > 6 || j === 0 ? '#a88858' : (i + j) % 3 === 0 ? '#d8bc8c' : '#c0a070'; return WING[c] || '#c8a878'; }; e.spriteBg = (c) => (c === '◉' ? '#6a3a8a' : 'o.'.includes(c) ? '#5a4030' : null); }
  }
  const airy = (z, x, y) => { if (!z.inside(x, y)) return false; const t = z.tileAt(x, y); return !z.tileSolid(x, y) || (!t.opaque && !z.opaqueAt(x, y)); }, onYouAt = (z, x, y) => { const p = z.player; return Math.abs(p.x - x) <= 9 && p.y - y <= 1 && p.y - y >= -5; };
  // flies a way toward c, never with its body on top of you; false when it can't get any nearer
  function flit(z, e, c, dt, v, near = 0) {
    if (e.fx == null || Math.round(e.fx) !== e.x || Math.round(e.fy) !== e.y) { e.fx = e.x; e.fy = e.y; } const d = sd(c, e); if (d <= near) return false; const s = v * (e.pace || 1) * dt, ux = (c.x - e.x) / d, uy = (c.y - e.y) / d, nx = e.fx + ux * s, ny = e.fy + uy * s;
    for (const [x, y] of [[nx, ny], [e.fx + sgn(ux) * s, e.fy], [e.fx, e.fy + sgn(uy) * s / AS]]) { const X = Math.round(x), Y = Math.round(y); if ((X !== e.x || Y !== e.y) && (!airy(z, X, Y) || (onYouAt(z, X, Y) && !(onYouAt(z, e.x, e.y))))) continue; e.fx = x; e.fy = y; e.x = X; e.y = Y; return true; } return false;
  }
  const line2 = (z, e, c) => sd(e, c) < K.see && W.lineClear(z, e.x, e.y, Math.round(c.x), Math.round(c.y));
  // the brightest there is: loose ones and stands, then a servant's, then the one in your glass, then the lantern
  const best = (z, e) => { const rank = (f) => (['lie', 'roll', 'fly'].includes(f.st) || (f.st === 'on' && f.e && f.e.kind !== 'enemy') ? 3 : f.st === 'on' && f.e && !f.e.boss ? 2 : 0), l = F.list(z).filter((f) => !f.big && rank(f) && (f.st !== 'on' || z.entities.includes(f.e)) && line2(z, e, f.st === 'on' ? f.e : f)).sort((a, b) => rank(b) - rank(a) || sd(a, e) - sd(b, e)); return l[0] || null; };
  const feed = (z, e, secs = K.fed) => { unmark(z, e); e.st = 'fed'; e.t = secs; e.puff = 0.7; e.helpless = 'too full to fly'; z.float(e.x, e.y - 5, 'gulp', '#d8b8ff', 0.9); fx.wave(z, e.x, e.y - 2, { r: 10, t: 0.3, glyphs: '°·', color: '#b684ff' }); };
  // your light goes down, and comes back by itself (the zone's own light change, which isn't saved)
  function dim(z) { const own = W.playerLightRadius() / W.scale() - (z.lightMod ? z.lightMod.add : 0), add = -Math.max(0, own - K.left); if (!z.lightMod || z.lightMod.add >= add || z.lightMod.moth) { W.modLight(add, K.dark); z.lightMod.moth = true; } fx.bits(z, z.player.x, z.player.y, { n: 14, glyphs: '·°\'', colors: ['#ffd89a', '#8a6848'], speed: 14, life: 0.7, up: 8 }); }
  function land(e, z, cells) {
    e.mark = null; if (e.dead || e.st !== 'swoop') return; const p = z.player; if (e.stun > 0) return down(e, z); const on = M.onYou(z, cells) && M.mayHit(z), f = F.yours(z);
    if (!on) { down(e, z); return; }
    if (f) { F.out(f); dim(z); feed(z, e); return W.log('The moth eats the violet flame out of your lantern. Your own light goes down too, for a few seconds.', 'c-bad'); }
    if (RL.hurt(z, { raw: raw(K.hit), name: 'a candle moth', by: e, knock: 1 }) === 'hit' && W.zone === z && !z.dying) { dim(z); feed(z, e, K.fed * 0.6); W.logOnce('farmoth:eat', 'The moth lands on you and eats the light out of your lantern. It\'ll come back in a few seconds.', 'c-bad'); } else if (W.zone === z) { e.st = 'fly'; e.cd = K.every; }
  }
  function down(e, z) { unmark(z, e); e.st = 'miss'; e.t = K.missed; e.helpless = 'on the floor'; fx.bits(z, e.x, e.y, { n: 14, glyphs: '.,°', colors: ['#d8bc8c', '#8a6848'], speed: 20, life: 0.6, up: 4 }); z.float(e.x, e.y - 5, 'flop', '#e8d0a0', 0.8); }
  function mothAi(e, z, dt) {
    const p = z.player, d = sd(e, p), see = sees(z, e); if (!e.st) e.st = 'rest'; if (!e.shown) { e.shown = true; under(z, e); } e.cd = Math.max(0, (e.cd == null ? 0.5 : e.cd) - dt); e.wing = (e.wing || 0) + dt * (e.st === 'fed' ? 4 : e.st === 'swoop' ? 15 : e.st === 'miss' ? 0 : 9); if (e.st !== 'rest') e.t = (e.t || 0) - dt;
    e.slim = ![-7, 7].every((i) => airy(z, e.x + i, e.y - 1)); e.engaged = e.st !== 'rest';
    if (e.st === 'rest') { if (e.awake || e.rung || (see && d < K.notice * G.tune('seen', 1))) { e.st = 'fly'; e.awake = e.rung = false; e.a = Math.atan2((e.y - p.y) * AS, e.x - p.x); z.float(e.x, e.y - 5, 'flupflupflup', '#e8d0a0', 0.9); } return dress(z, e); }
    if (e.st === 'miss') { if (e.t <= 0) { e.st = 'fly'; e.cd = 0.4; e.helpless = null; } return dress(z, e); }
    if (e.st === 'swoop') { big(z, e.t + 0.3); if (e.t < -0.3) e.st = 'fly'; else flit(z, e, e.aim, dt, you() * 1.5, 2); return dress(z, e); }
    if (e.st === 'bite') { const f = e.want; if (!f || !F.list(z).includes(f) || !['on', 'lie', 'roll'].includes(f.st)) e.st = 'fly'; else if (e.t <= 0) { const who = f.st === 'on' && f.e && f.e.kind === 'enemy' && f.e; F.out(f); if (who) { who.awake = true; W.log('The moth eats the flame out of ' + who.name + '.', 'c-good'); } else W.logOnce('farmoth:loose', 'The moth eats the violet flame.', 'c-acc'); feed(z, e); } return dress(z, e); }
    if (e.st === 'fed') { if (e.t <= 0 && !e.mark) { e.st = 'fly'; e.helpless = null; e.cd = K.every; return dress(z, e); } if ((e.puff -= dt) <= 0 && !e.mark && see && d < 40 && clear(z)) dust(e, z); if (d > 12) near(e, z, dt, you() * K.heavy, see); return dress(z, e); }
    // flying
    const lost = !see && (z.dmap[e.y * z.w + e.x] < 0 || z.dmap[e.y * z.w + e.x] > 70); e.away = lost ? (e.away || 0) + dt : 0; if (e.away > 2) { e.st = 'rest'; e.away = 0; return dress(z, e); }
    const f = best(z, e), v = you() * K.pace;
    if (f) { const c = f.e && f.st === 'on' ? { x: f.e.x + (e.x >= f.e.x ? 7 : -7), y: f.e.y } : { x: f.x, y: f.y }; if (sd(e, c) < 5 && f.st !== 'fly') { e.st = 'bite'; e.t = 0.35; e.want = f; } else if (!flit(z, e, { x: c.x, y: c.y + Math.sin(z.t * 6) * 1.5 }, dt, v, 1) && sd(e, c) < 14 && f.st !== 'fly') { e.st = 'bite'; e.t = 0.35; e.want = f; } return dress(z, e); }
    if (see && d <= K.from && e.cd <= 0 && clear(z)) { const c = M.ahead(z, 0.35), cells = M.patch(z, c, 7, 2); e.st = 'swoop'; e.t = K.tell; e.cd = K.every; e.aim = { x: c.x + (e.x >= c.x ? 10 : -10), y: c.y + 1 }; big(z, K.tell + 0.3); e.mark = z.telegraph(cells, K.tell, () => land(e, z, cells), MARK, { style: 'shadow', full: true }); z.float(e.x, e.y - 5, 'FLUP', '#e8d0a0', 0.7); return dress(z, e); }
    if (!see) near(e, z, dt, v, see); else { e.a = (e.a || 0) + dt * 0.9; flit(z, e, { x: p.x + Math.cos(e.a) * 14, y: p.y + 1 + Math.sin(e.a) * 7 }, dt, v, 1.5); }
    dress(z, e);
  }
  // toward you: straight if it can see you, by the walkers' way if it can't
  function near(e, z, dt, v, see) { if (see) return flit(z, e, z.player, dt, v, 11); e.mv2 = Math.min(3, (e.mv2 || 0) + v * (e.pace || 1) * dt); while (e.mv2 >= 1) { const at = (x, y) => (z.inside(x, y) ? z.dmap[y * z.w + x] : -1), here = at(e.x, e.y), n = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].filter(([a, b]) => { const q = at(e.x + a, e.y + b); return q >= 0 && (here < 0 || q < here); })[0]; if (!n) { e.mv2 = 0; const o = z.player; return flit(z, e, o, dt, v, 11); } e.x += n[0]; e.y += n[1]; e.mv2 -= n[1] ? AS : 1; } }
  // what it shakes out of its wings: marked, then hanging there for a while. Whoever is in it sneezes, once a cloud
  function dust(e, z) {
    const at = { x: e.x, y: e.y - 1 }, cells = RL.disc(at.x, at.y, K.dust).filter((c) => M.open(z, c.x, c.y) && W.lineClear(z, e.x, e.y, c.x, c.y)), set = new Set(cells.map((c) => c.y * z.w + c.x)); if (!cells.length) return; e.puff = K.puff + K.tickle; big(z, K.tickle + 0.3);
    e.mark = z.telegraph(cells, K.tickle, () => { e.mark = null; if (e.dead || e.stun > 0 || e.st !== 'fed') return; cloud(z, e, cells, set); }, '#a8843c', { style: 'shadow', full: true });
  }
  function cloud(z, by, cells, set) {
    const had = new Set(), sneeze = () => { const p = z.player; if (!had.has(p) && set.has(p.y * z.w + p.x) && M.mayHit(z) && !z.dying) { had.add(p); const lit = !!F.yours(z), how = RL.hurt(z, { raw: raw(K.sneeze), name: 'the moth\'s dust', by, hazard: true }); if (z.dying || W.zone !== z) return; if (how !== 'none' || lit) { W.status.add('down', { s: 0.7 }); z.float(p.x, p.y - 1, 'ACHOO!', '#ffe9a0', 1); W.logOnce('farmoth:dust', 'The moth\'s dust gets up your nose, and you can\'t do anything until you\'ve finished sneezing.', 'c-bad'); } }
      for (const o of FAR.foes(z)) if (o !== by && !had.has(o) && !o.boss && !o.hidden && o.enemy !== 'farmoth' && o.enemy !== 'lichbook' && Math.abs(o.x - by.x) < 40 && theirs(o).some((c) => set.has(c.y * z.w + c.x))) { had.add(o); o.stun = Math.max(o.stun || 0, K.others); o.busy = 0; z.float(o.x, o.y - 3, 'achoo!', '#ffe9a0', 1); if (L.has(o) && !o.flame.big && Math.random() < 0.5) F.knock(o.flame, o.x - by.x, o.y - by.y, 16); } };
    z.spawn({ kind: 'fardust', id: 'far_dust' + Math.round(z.t * 100), x: by.x, y: by.y, left: K.hang * 0.8, sneeze }); sneeze();
    if (W.zone === z) fx.add(z, { life: K.hang, layer: 'air', draw(pen, t, k) { for (const c of cells) { const n = fx.soft(c.x * 0.21 + t * 0.8, c.y * 0.5 - t * 0.7), a = (n - 0.25) * (1 - k * k); if (a <= 0.05) continue; pen.glow(c.x, c.y, [150, 116, 48], a * 0.8); if (fx.hash(c.x, c.y, Math.floor(t * 5)) < a * 0.5) pen.put(c.x, c.y, '·:°*'[Math.floor(n * 4) % 4], [255, 226, 140]); } } });
  }
  G.registerEntityKind('fardust', { layer: 0, verb: () => null, defaults: { solid: false, hidden: true, glyph: H_, color: '#d8bc8c', name: 'moth dust' }, onTick(e, dt, z) { if ((e.left -= dt) <= 0) z.remove(e); else e.sneeze(); } });
  // its shadow on the floor while it's up, and the light of what it has eaten
  const under = (z, e) => { fx.add(z, { life: 1e9, layer: 'ground', still: () => e.st === 'rest', until: () => e.dead || !z.entities.includes(e), draw(pen) { const w = e.slim ? 3 : 7; if (e.up) for (let i = -w; i <= w; i++) pen.mix(e.x + i, e.y + 1, [0, 0, 0], 0.55 * (1 - Math.abs(i) / (w + 2))); if (e.st === 'fed') for (let j = -6; j <= 3; j++) for (let i = -13; i <= 13; i++) { const r = Math.hypot(i, (j + 2) * AS) / 13; if (r < 1) pen.glow(e.x + i, e.y + j, [150, 90, 255], 0.35 * (1 - r)); } } }); };
  G.registerEnemy({ id: 'farmoth', name: 'a candle moth', glyph: H_, color: '#c8a878', hp: 185, atk: 0, def: 0, speed: 1, sight: 30, dayOk: true, footprint: true, spriteWhole: true, noSting: true, drops: {}, desc: 'A moth the size of a tablecloth that eats candle flames, including the one in your lantern.', deathText: 'The candle moth folds its wings up and drops to the floor.',
    heeds: (e, z, d, see) => !!e.awake || !!e.rung || (e.st && e.st !== 'rest') || (see && d < K.notice), ai: mothAi,
    onFlash: (e) => { const z = W.zone; e.stun = K.dazed; stopped(e, 0, z); },
    onDamage: (e, n) => { if (e.st === 'rest' || !e.st) e.awake = true; return e.st === 'fed' || e.st === 'miss' ? n * K.soft : n; },
    onFlame(e, f, z) { if (e.st === 'rest' || e.st === 'fed') return false; F.out(f); feed(z, e); return true; },
    onDeath(e, z) { unmark(z, e); fx.bits(z, e.x, e.y - 2, { n: 40, glyphs: '·°.,*', colors: ['#d8bc8c', '#ffe9a0', '#8a6848'], speed: 26, life: 1.3, up: 6, w: 12 }); } });
  // stopped in the air by anything, it comes down; full of candle, it keeps its dust to itself
  const stopped = (e, dt, z) => { if (e.dead || !(e.stun > 0)) return; if (['fly', 'swoop', 'bite'].includes(e.st)) down(e, z); else if (e.mark) { unmark(z, e); e.puff = 1; } if (e.st !== 'rest') dress(z, e); };
  FAR.moth = (z, id, at, o) => { const e = z.spawn(Object.assign({ kind: 'enemy', enemy: 'farmoth', id, x: at.x, y: at.y, hp: RL.T.hp('lich', K.hp), st: 'rest', onTick: stopped }, o)); if (!e) return []; dress(z, e); return [e]; };
})();
