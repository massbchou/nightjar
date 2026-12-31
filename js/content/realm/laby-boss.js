// THE MINOTAUR (docs/wiki/64-swamp-labyrinth.md: "Its rule: he hears, and he comes straight", and part 3).
// Before the fight he sits by his pot, gets up for a noise, and goes to it in a straight line through every wall on the way. Struck in his own ground,
// the fight begins, and it is about hearing and walls: he goes to the last sound you made (e.ear) or to where he sees you; you know where he is by
// his rings. Nothing here teleports, and he is never drawn behind a wall he hasn't come through. LB.HIM: the numbers. A state is e.st:
//   before: home, bellow, come, stand, back.   the fight: walk, wall, burst, paw, run, slam, throw, fetch, gore, listen, open, lap, end
(function () {
  const W = G.world, L = window.LABY, RL = G.realm, LB = RL.laby, T = RL.T, fx = W.fx, { N, PX, PY, WX, WY, I, at, key, mid } = L, A = W.CELL_ASPECT;
  const H = LB.HIM = {
    walk: 20, wall: 2.4, bellow: 1.3, stands: 5, quiet: 40, foot: 0.62, tell: 1,
    fight: { walk: 25, run: 58, paw: 1.25, slam: 1.05, shock: 32, shockPace: 60, throwTell: 1.2, axe: 70, gore: 0.95, burst: 1.1, listen: 3.2, past: 9, lapPace: 52,
      open: { burst: 2.4, slam: 1.7, gore: 1.1, run: 0.9, axe: 1.6, through: 2.6 }, rest: 0.4, through: 4, ambush: 1.8, front: 0.05, takes: 1.6, hide: 0.15, steps: 2.2, away: 30, crash: 0.8, hark: 4 },   // front: struck while he's watching you. takes: ordinary blows he'll stand for before he goes off through a wall. hark: how long he stands and listens then   // through: a blow through a wall, in ordinary blows. ambush: he didn't know you were there
  };
  const F_ = H.fight, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sd = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * A);

  // ================================================================ what he looks like: solid, lit from the upper left. One letter a cell says what it is made of
  // h horn, H head, e eye, n muzzle, o nostril, R red hide, W white patch, m mushroom, A arm, a axe, E its edge, s shaft, u hoof
  const POSE = {
    stand: { ax: 8, ay: 8, rows: [
      '.hh..........hh...EE...',
      '.hhh........hhh.EEaaEE.',
      '..hhhh....hhhh.EEaaaaEE',
      '....hhHHHHhh...EEaassEE',
      '.....HeHHeH....EEaassEE',
      '..mRRHHHHHHRRm.EEaaaaEE',
      '.RRRRHnnnnHRRRR.EEssEE.',
      'RRRWWRnoonRRWWRR.AAs...',
      'AARWWWRnnRRRWRRRAAAs...',
      'AA.RRRRRRWWRRRR..AAs...',
      'uu.RRRR.WWRRRRR...ss...',
      '...uuu......uuu...ss...'] },
    // both arms up and the axe across the top: a slam or a swing is coming
    raise: { ax: 11, ay: 10, rows: [
      '.EEEE...............EE.',
      'EEaaaEssssssssssssssaEE',
      '.EEEE.AA........AA..EE.',
      '....hhAA......hhAA.....',
      '....hhhAA....hhhAA.....',
      '.....hhhhHHHHhhhAA.....',
      '......AAHeHHeHAAA......',
      '......RRHHHHHHRR.......',
      '....RRRRHnoonHRRRR.....',
      '....RRWWRnnnnRRWWR.....',
      '....RWWWWRRRRRWWRR.....',
      '....RRRRWWRRRRRRRR.....',
      '....RRRR......RRRR.....',
      '....uuuu......uuuu.....'] },
    // head down, all four feet going
    charge: { ax: 10, ay: 5, rows: [
      '......mm..mm.mm........',
      '...RRRRRRRRRRRRRR....hh',
      '.RRRRWWWRRRRRWWRRHH.hhh',
      'RRRRWWWWWRRRRRWRRHHHHh.',
      'R.RRRWWWRRRRRRRRHeHHHhh',
      'R.RRRRRRRRWWWRRRRHHnn.h',
      '..RRRRRRRWWWWRRRR.on...',
      '..RR.RRR....RRR.RR.....',
      '..uu..uu....uu..uu.....'] },
    // no axe
    bare: { ax: 8, ay: 8, rows: [
      '.hh..........hh..',
      '.hhh........hhh..',
      '..hhhh....hhhh...',
      '....hhHHHHhh.....',
      '.....HeHHeH......',
      '..mRRHHHHHHRRm...',
      '.RRRRHnnnnHRRRR..',
      'RRRWWRnoonRRWWRR.',
      'AARWWWRnnRRRWRRAA',
      'AA.RRRRRRWWRRRRAA',
      'uu.RRRR.WWRRRRRuu',
      '...uuu......uuu..'] },
  };
  POSE.down = { ax: 12, ay: 4, rows: ['..........RRRRRR.........', 'hh......RRRRWWRRRRRR.....', 'hhh.HHHRRRRWWWWRRRRRRR...', '.hhHHHHHRRRRWWRRRWWRRRRR.', '..HeHHHHRRRRRRRRWWWWRRRuu', 'onnnnHHRRRRRRRRRRWWRRRRuu', '.nnnn...AAAA..RRRR..uuuu.'] };
  const MAT = { h: ['#efe2bd', '#b8a57c'], H: ['#8e3a28', '#5c2219'], e: ['#8e3a28', '#5c2219'], n: ['#d79a83', '#a06a58'], o: ['#d79a83', '#a06a58'], R: ['#a8432e', '#61231b'], W: ['#ece3d6', '#a3958a'], m: ['#e58ab4', '#a8547e'], A: ['#b44c34', '#702a1f'], a: ['#8b93a6', '#59607a'], E: ['#f4f8ff', '#b9c6e2'], s: ['#8a6238', '#5a3e24'], u: ['#3a2a26', '#211716'] }, M = {};
  for (const k in MAT) M[k] = MAT[k].map((c) => W.rgb(c));
  const GL = { e: '●', o: '•', m: '●', s: '║' }, INK = { e: '#ffe27a', o: '#4a1c16', m: '#ffd9ea', s: '#c09058' };
  const hash = fx.hash, mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  // -> { rows, ch, bg, ax, ay }, drawn once for each pose, side and lost horn
  const drawn = {};
  function art(name, left, horn) {
    const id = name + left + horn; if (drawn[id]) return drawn[id]; const P = POSE[name], w = Math.max(...P.rows.map((r) => r.length)), h = P.rows.length; let g = P.rows.map((r) => Array.from(r.padEnd(w, '.')));
    if (horn) { const side = name === 'charge' ? 1 : name === 'down' ? 0 : w; g = g.map((r, j) => r.map((c, i) => (c === 'h' && (name === 'charge' ? j < 3 : name === 'down' ? j < 2 : i > 9 && j < (name === 'raise' ? 5 : 3)) ? '.' : c))); }
    if (left) g = g.map((r) => r.slice().reverse()); const ax = left ? w - 1 - P.ax : P.ax, bg = [], fg = [], ch = [];
    g.forEach((r, j) => { bg.push([]); fg.push([]); ch.push(r.map((c, i) => {
      if (c === '.') { bg[j].push(null); fg[j].push(null); return ' '; }
      const up = !g[j - 1] || g[j - 1][i] === '.' || g[j - 1][i] === undefined, lf = i === 0 || r[i - 1] === '.', dn = !g[j + 1] || g[j + 1][i] === '.', rt = i === w - 1 || r[i + 1] === '.', q = clamp((i / w) * 0.5 + (j / h) * 0.55 + (up ? -0.22 : 0) + (lf ? -0.14 : 0) + (dn ? 0.2 : 0) + (rt ? 0.16 : 0) + (hash(i, j, 5) - 0.5) * 0.12, 0, 1), c2 = mix(M[c][0], M[c][1], q);
      bg[j].push(W.hex(...c2)); const G0 = GL[c] || (c === 'R' && hash(i, j, 9) < 0.22 ? '\'' : c === 'W' && hash(i, j, 9) < 0.15 ? ',' : c === 'H' && j && g[j + 1] && g[j + 1][i] === 'e' ? '▄' : '█'); fg[j].push(G0 === '█' ? W.hex(...c2) : INK[c] || W.hex(...mix(c2, c === 'H' ? [30, 8, 6] : [255, 220, 200], c === 'H' ? 0.75 : 0.22))); return G0; })); });
    return (drawn[id] = { rows: ch.map((r) => r.join('')), bg, fg, ax, ay: P.ay, w, h });
  }
  LB.himArt = art;
  // behind a wall he hasn't come through yet he isn't drawn past it: only the cracks are
  const look = (e) => {
    const name = e.pose || (e.axe === false ? 'bare' : 'stand'), a = art(name, e.face < 0, !!e.hornOff); let rows = a.rows; e.spriteAnchor = { x: a.ax, y: a.ay }; e.art = a;
    if (e.wall != null) { const c = mid(e.from), d = mid(e.wall), X = Math.sign(d.x - c.x), Y = Math.sign(d.y - c.y); rows = rows.map((r, j) => Array.from(r).map((q, i) => ((X && (e.x - a.ax + i - c.x) * X > 6) || (Y && (e.y - a.ay + j - c.y) * Y > 3) ? ' ' : q)).join('')); }
    e.sprite = rows; e.spriteColor = (c, i, j) => (a.fg[j] && a.fg[j][i]) || null; e.spriteBg = (c, i, j) => (c === ' ' ? null : a.bg[j] && a.bg[j][i]);
  };
  // marks lie on the floor: whoever is big is painted again over the top of them (bulls and beetles too, laby-life.js)
  LB.overMarks = (z) => fx.add(z, { life: Infinity, still: true, layer: 'air', draw(pen) {
    if (!z.telegraphs.length) return; const m = new Set(); for (const t of z.telegraphs) for (const c of t.cells) m.add(c.y * z.w + c.x); const WHITE = [255, 240, 220];
    for (const e of z.entities) { if (e.dead || !e.sprite || !(e.boss || e.over)) continue; const an = e.spriteAnchor || { x: 0, y: 0 }, lit = clamp(0.5 + z.lightAt(e.x, e.y) * 0.6, 0.55, 1); e.sprite.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c === ' ') return; const x = e.x - an.x + i, y = e.y - an.y + j; if (!m.has(y * z.w + x)) return; const b = typeof e.spriteBg === 'function' ? e.spriteBg(c, i, j, e) : e.spriteBg, f = (e.spriteColor && e.spriteColor(c, i, j, e)) || e.color; let B = b ? W.rgb(b).map((v) => v * lit) : [14, 11, 10]; if (e.hitT > 0) B = mix(B, WHITE, 0.6); pen.put(x, y, c, W.rgb(f).map((v) => v * lit), B); })); } } });

  G.registerEnemy({ id: 'minotaur', name: 'the minotaur', glyph: 'M', color: '#a8503c', desc: 'The minotaur has the legs and body of a red and white cow and the chest and head of a bull. There are mushrooms growing down his back, and his axe is as long as you are.', hp: 100, atk: 1, def: 0, speed: 1, sight: 30, dayOk: true, unique: false, drops: {}, footprint: true, sprite: art('stand', false, false).rows, spriteWhole: true, ai: (e, z, dt) => him(e, z, dt),
    onDeath(e, z) { fallen(e, z); } });
  const seat = (m) => LB.box(m.F.rooms.find((q) => q.id === 'his'));
  LB.boss = (z) => {
    const s = z.lb; if (LB.hornCall) LB.hornCall(z); if (s.m.floor !== 2) return; if (RL.CARDLABY && !z.find('tw_card_minotaur')) { const q = seat(s.m); z.spawn(Object.assign({}, RL.CARDLABY, { x: q.x0 + 3, y: q.y0 + 1 })); } if (!RL.standing('minotaur')) { if (G.flag('twMinotaurDead')) after(z); return; }
    // his ground has been put right since you were last in it
    const b = seat(s.m), e = z.spawn({ kind: 'enemy', enemy: 'minotaur', id: 'laby_him', x: b.cx, y: b.cy + 3, hp: 100, maxHp: 100, boss: true }); if (!e) throw new Error('[laby] no room for the minotaur at ' + b.cx + ',' + b.cy);
    e.maxHp = e.hp = T.hp('laby', 'boss'); const f = e.fightAs = RL.fight('minotaur', e, z); e.maxHp = e.hp = Math.round(e.maxHp * f.hp); e.mul = null; e.atkBy = f.atk; e.stage = f.step;
    fire(z, b.cx - 3, b.y0 + 5); e.st = 'home'; e.stT = 0; e.face = -1; e.at0 = { x: e.x, y: e.y }; e.fx = e.x; e.fy = e.y; e.keen = 1; look(e); LB.overMarks(z);
    e.hears = (o, zz, x, y, what, by) => {
      if (o.fighting) { if (by !== o) o.ear = { x, y, t: zz.t, what }; return; }
      if (o.st !== 'home' || (zz.t < (o.quiet || 0) && what !== 'vault')) return; o.st = 'bellow'; o.stT = 0; o.goal = { x, y }; console.log('[laby] he hears', what, 'at', x + ',' + y); LB.fx.rings(zz, o.x, o.y, 13, o); fx.shake(zz, 6, 0.8); W.log('Something bellows, and you can feel it in the floor.', 'c-bad'); };
    e.onDamage = (o, n, opts) => struck(o, z, n, opts);
  };
  const fire = (z, x, y) => z.spawn({ kind: 'thing', id: 'laby_pot', x, y, solid: false, glyph: '^', color: '#ff9a3a', light: { radius: 13, color: '#ff9a4a', intensity: 1.1, flicker: 0.25 }, name: 'a fire', desc: 'The fire under the pot.', onStep() {} });

  // ================================================================ getting about
  function straight(z, a, b) { const o = []; let [x, y] = at(a); const [u, v] = at(b), wide = Math.abs(u - x) >= Math.abs(v - y); const run = (dx) => { while (dx ? x !== u : y !== v) { if (dx) x += Math.sign(u - x); else y += Math.sign(v - y); o.push(I(x, y)); } }; run(!wide); run(wide); return o; }   // the short way across first, then the long one, so that the last of it is a straight line at you
  const quietAt = (z, x, y) => { const t = z.tileAt(x, y); return !!(t && t.hush); };
  function step(e, z) { if (z.t - (e.footT || 0) < H.foot * (e.st === 'lap' ? 0.6 : 1)) return; e.footT = z.t; if (quietAt(z, e.x, e.y)) { fx.bits(z, e.x, e.y + 2, { n: 5, glyphs: '.°\'', colors: ['#e58ab4', '#8a7a8a'], speed: 6, life: 0.9, up: 1, w: 10, layer: 'ground' }); return; } LB.fx.rings(z, e.x, e.y + 2, e.fighting ? 5 : 3, e); if (Math.abs(e.x - z.player.x) < 60) fx.shake(z, 1.5, 0.15); }
  function toward(e, x, y, v, dt) { const l = Math.hypot(x - e.fx, (y - e.fy) * A), k = l < 0.01 ? 1 : Math.min(1, v * dt / l); if (Math.abs(x - e.fx) > 0.5) e.face = Math.sign(x - e.fx); e.fx += (x - e.fx) * k; e.fy += (y - e.fy) * k; e.x = Math.round(e.fx); e.y = Math.round(e.fy); return k >= 1; }
  const seesYou = (e, z) => z.los[e.y * z.w + e.x] === 1;
  const raw = (e, k) => T.raw('laby', k) * (e.atkBy || 1), set = (e, st) => { e.st = st; e.stT = 0; };
  // nobody ends up standing inside him: you're put on the nearest free ground beside him
  function unstick(e, z) { const p = z.player; if (!W.occupies(e, p.x, p.y) || RL.carried(z)) return; for (let r = 1; r < 16; r++) for (const [u, v] of [[-r, 0], [r, 0], [0, -Math.ceil(r / 2)], [0, Math.ceil(r / 2)], [-r, -Math.ceil(r / 2)], [r, Math.ceil(r / 2)], [-r, Math.ceil(r / 2)], [r, -Math.ceil(r / 2)]]) { const x = p.x + u, y = p.y + v; if (!z.inside(x, y) || z.tileSolid(x, y) || W.occupies(e, x, y) || z.entityAt(x, y, (q) => q.solid)) continue; p.x = x; p.y = y; W._glide = null; return; } }
  // through a wall from lane a to lane b, with everything that comes of it
  function through(e, z, a, b, c) { const flat = Math.abs(a - b) !== 1, m = mid(a); if (z.lb.open.has(key(a, b))) return false; LB.breakWall(z, a, b, c == null ? (flat ? m.x : m.y) : c, flat ? PX - WX : PY - WY); LB.fx.fallIn(z, a, b, flat ? m.x : m.y, flat ? 14 : 8, true); LB.fx.rings(z, (m.x + mid(b).x) / 2, (m.y + mid(b).y) / 2, 8, e); if (e.spores) spore(z, a, b); return true; }
  const mow = (e, z, lane) => { for (const q of z.entities.slice()) if (q.kind === 'enemy' && q !== e && !q.dead && LB.laneOf(q) === lane) W.damageEnemy(q, q.hp * 10, { src: e }); };

  function him(e, z, dt) {
    const s = z.lb, p = z.player; e.stT += dt; if (e.fx == null) { e.fx = e.x; e.fy = e.y; }
    if (e.fighting) { fight(e, z, dt); look(e); return; }
    look(e); if (e.hp < e.maxHp) { e.hp = Math.min(e.maxHp, e.hp + e.maxHp * dt * 0.2); if (Math.random() < dt * 8) fx.bits(z, e.x, e.y - 3, { n: 2, glyphs: '●°', colors: ['#d83a3a', '#e58ab4'], speed: 4, life: 0.7, up: 2, w: 12 }); }   // red caps push out of the cut and close it
    if (e.st === 'home') { if (seesYou(e, z)) e.face = Math.sign(p.x - e.x) || e.face; return; }
    if (e.st === 'bellow') { if (e.stT < H.bellow) return; e.st = 'come'; const a = LB.laneOf(e), b = L.laneAt(e.goal.x, e.goal.y); e.path = straight(z, a, b); e.from = a; return; }
    if (e.st === 'come') {
      const next = e.path[0], a = e.from;
      if (next != null && !s.open.has(key(a, next))) { if (breach(e, z, dt, a, next, H.wall)) { mow(e, z, next); if (LB.laneOf(p) === next) swing(e, z); } return; }
      if (next == null || (Math.abs(p.x - e.x) < 11 && Math.abs(p.y - e.y) < 6 && seesYou(e, z))) { set(e, 'stand'); swing(e, z); return; }   // up to you, and no nearer
      const c = mid(next); step(e, z); const there = toward(e, c.x, c.y, H.walk, dt); if (Math.abs(p.x - e.x) < 17 && Math.abs(p.y - e.y) < 7 && seesYou(e, z)) swing(e, z); if (there) { e.from = next; e.path.shift(); } return;
    }
    e.pose = e.swingT && z.t - e.swingT < H.tell ? 'raise' : null;
    if (e.st === 'stand') { if (e.stT > H.stands) { const a = LB.laneOf(e); e.path = (L.route(s.open, a, L.laneAt(e.at0.x, e.at0.y)) || []).slice(1); e.st = 'back'; } return; }
    if (e.st === 'back') { step(e, z); if (LB.go(e, dt, H.walk)) { e.fx = e.x = e.at0.x; e.fy = e.y = e.at0.y; set(e, 'home'); e.quiet = z.t + H.quiet; } }
  }
  // up to a wall, cracks, a bulge, and through. true on the frame it goes
  function breach(e, z, dt, a, next, secs) {
    const c = mid(a), d = mid(next), flat = Math.abs(a - next) !== 1; if (Math.abs(e.fx - c.x) > 0.6 || Math.abs(e.fy - c.y) > 0.6) { step(e, z); toward(e, c.x, c.y, e.fighting ? F_.walk : H.walk, dt); return false; }
    if (e.wall !== next) { e.wall = next; e.wallT = 0; crack(z, a, next, secs); } e.wallT += dt; if (d.x !== c.x) e.face = Math.sign(d.x - c.x);
    if (Math.floor(e.wallT / 0.8) !== Math.floor((e.wallT - dt) / 0.8)) { fx.shake(z, 3, 0.2); LB.fx.rings(z, (c.x + d.x) / 2, (c.y + d.y) / 2, 5, e); }
    if (e.wallT < secs) return false; e.wall = null; through(e, z, a, next); return true;
  }
  function swing(e, z) { const p = z.player; if (z.t - (e.blowT || -9) < 2.6 || Math.abs(p.x - e.x) > 24 || Math.abs(p.y - e.y) > 9) return; e.blowT = e.swingT = z.t; if (p.x !== e.x) e.face = Math.sign(p.x - e.x); RL.blow(z, { cells: RL.disc(e.x + e.face * 9, e.y, 26), tell: H.tell, raw: raw(e, 'heavy'), name: 'the minotaur\'s axe', by: e, knock: 8, onLand: () => LB.fx.gash(z, e.x + e.face * 9, e.y, 13) }); }
  // cracks on the far side of a wall he's behind, spreading till it goes
  function crack(z, a, b, secs) { const cells = LB.wallCells(a, b), d = mid(b), c = mid(a), flat = Math.abs(a - b) !== 1, m = flat ? c.x : c.y; LB.far(z, { life: secs, until: () => z.lb.open.has(key(a, b)), draw(pen, t, k) { for (const [x, y] of cells) { const off = Math.abs((flat ? x : y) - m) / (flat ? 7 : 4), h = hash(x, y, 13); if (h * 0.7 + off * 0.5 > k * 1.2) continue; if (z.los[y * z.w + x] !== 1 && !z.seen[y * z.w + x]) continue; pen.put(x, y, '╳/\\<>%'[(h * 6) | 0], k > 0.75 ? [255, 214, 160] : [214, 180, 140]); pen.glow(x, y, [150, 60, 30], 0.35 * k); } } }); }

  // ================================================================ the fight
  const inGround = (z) => z.lb.m.isHis(LB.laneOf(z.player));
  function struck(e, z, n, o) {
    if (e.st === 'end') return 0;
    if (!e.fighting) { if (!inGround(z)) return n * 0.4; begin(e, z); }
    LB.noise(z, z.player.x, z.player.y, 9, 'blow', e.fighting ? null : e); e.ear = { x: z.player.x, y: z.player.y, t: z.t, what: 'blow' };
    // he takes it on the axe if he's watching you and has it in his hands. Open, or without it, or not knowing you were there, is another matter
    if (o && o.wallBlow) { /* already weighed */ } else if ((z.t - (e.sawT || -9) > 1.4 && !['open', 'wall', 'slam', 'gore', 'paw', 'run', 'throw', 'fetch'].includes(e.st))) { n *= F_.ambush; z.float(e.x, e.y - 6, 'unheard', '#ffe9a0', 0.9); } else if (e.axe && !['open', 'wall'].includes(e.st)) { n *= F_.front; LB.fx.lines(z, e.x + e.face * 6, e.y, ['#f4f8ff', '#c09058']); }
    // open is open only when a wall has just been between you: he's come out of one, or you have. After a swing of his own his hide takes most of it
    const full = n; if (!(o && o.wallBlow) && e.st === 'open' && e.openFor < F_.open.burst && z.t - (e.sawT || -9) <= 1.4) { n *= F_.hide; LB.fx.lines(z, e.x, e.y - 2, ['#a8483a', '#6a2a20']); }
    e.borne = (e.borne || 0) + full; if (e.borne >= e.maxHp / 28 * F_.takes * (o && o.wallBlow ? 9 : 1) && ['open', 'listen', 'walk'].includes(e.st) && e.hp - n > 0) goOff(e, z);
    else if (e.st === 'fetch' && e.borne >= e.maxHp / 28 * 2.6 && e.hp - n > 0) { e.borne = 0; e.wall = null; e.path = null; near(e, z); }   // he'll take three on his way to it, and then it's his horns
    e.sawT = z.t;   // and now he knows where you are: the blow he didn't hear coming is one blow, not all of them
    const how = o && o.wallBlow ? 'through a wall' : e.st === 'open' ? (e.openFor >= F_.open.burst ? 'after a wall' : 'after a swing') : e.st, T0 = e.tally = e.tally || {}; T0[how] = Math.round((T0[how] || 0) + n / e.maxHp * 100);
    if (e.hp - n <= 0) { console.log('[laby] where he was hurt, in hundredths of him:', JSON.stringify(T0)); e.hp = 1; lastRun(e, z); return 0; }
    return n;
  }
  function begin(e, z) {
    e.solid = true; e.fighting = true; z.lb.fight = true; e.last = null; e.axe = true; e.lost = 0; e.wall = null; set(e, 'open'); e.openFor = 1.1; e.sawT = z.t; LB.fx.rings(z, e.x, e.y, 13, e); fx.shake(z, 7, 0.9); W.log('The minotaur puts down his ladle.', 'c-bad'); console.log('[laby] the fight begins: hp', e.hp);
    // die, and you wake one lane outside his ground
    const m = z.lb.m, G0 = m.F.ground; let best = null; for (let i = 0; i < N * N; i++) if (m.isHis(i)) for (const j of LB.near(z, i)) if (!m.isHis(j) && !m.roomOf[j]) { const c = mid(j), d = sd(c, z.player); if (!best || d < best.d) best = { d, c }; } if (best) RL.wakeAt(z, best.c.x, best.c.y);
  }
  // your feet, near him, on anything but moss or spores: he knows. Stand still and he doesn't
  G.on('step', (z, x, y) => { if (!z.lb || !z.lb.fight || quietAt(z, x, y)) return; const e = z.find('laby_him'); if (!e || e.dead || !e.fighting) return; const lanes = Math.max(Math.abs(e.x - x) / PX, Math.abs(e.y - y) / PY); if (lanes > F_.steps) return; e.ear = { x, y, t: z.t, what: 'steps' }; if (lanes < 1.3) e.sawT = z.t; if (z.t - (z.lb.padT || -9) > 0.55) { z.lb.padT = z.t; LB.fx.rings(z, x, y, 1.1, z.player); } });
  // left alone, he goes back to his pot, whole, and the slimes put his walls up again behind him
  function calm(e, z) { console.log('[laby] you left his ground: he goes home'); noAxe(z); for (const q of z.rlBlows || []) if (q.by === e && !q.done) q.cancel(); e.solid = true; e.burst = e.twice = e.chained = false; e.fighting = false; z.lb.fight = false; e.hornOff = false; e.spores = false; e.axe = true; e.pose = null; e.wall = null; if (e.axeAt) e.axeAt = null; const a = LB.laneOf(e); clearMark(e, z); e.path = (L.route(z.lb.open, a, L.laneAt(e.at0.x, e.at0.y)) || []).slice(1); set(e, 'back'); W.log('Behind you, the minotaur goes back to stirring his pot.', 'muted'); }
  // the axe out of the air, its mark off the floor, and the one that's stuck in it gone
  function noAxe(z) { const f = z.lb.axe, i = f ? z.telegraphs.indexOf(f.mark) : -1; if (f) f.off = true; if (i >= 0) z.telegraphs.splice(i, 1); z.lb.axe = null; const q = z.find('laby_axe'); if (q) z.remove(q); }
  const clearMark = (e, z) => { if (e.mark) { const i = z.telegraphs.indexOf(e.mark); if (i >= 0) z.telegraphs.splice(i, 1); e.mark = null; } };
  // where he thinks you are: what he sees, or the last thing he heard
  const know = (e, z) => (seesYou(e, z) && sd(e, z.player) < 95 ? z.player : e.ear && z.t - e.ear.t < 9 ? e.ear : null);
  // lanes in a straight line from a toward (dx, dy), walls or none, staying in his ground
  const lineOf = (z, a, dx, dy, n) => { const o = []; let i = a; for (let k = 0; k < n; k++) { const [x, y] = at(i); if (!L.inN(x + dx, y + dy)) break; const j = i + dx + dy * N; if (!z.lb.m.isHis(j)) break; o.push(j); i = j; } return o; };
  // the strip a run takes: his feet, not the whole lane, so there is a step of dry ground along each wall
  const strip = (z, a, list, dx, wide) => { const o = [], s = [a, ...list], c0 = mid(s[0]), c1 = mid(s[s.length - 1]), x0 = Math.min(c0.x, c1.x) - (dx ? 7 : wide), x1 = Math.max(c0.x, c1.x) + (dx ? 6 : wide - 1), y0 = Math.min(c0.y, c1.y) - (dx ? (wide >> 1) : 4), y1 = Math.max(c0.y, c1.y) + (dx ? (wide >> 1) - 1 : 3); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) o.push({ x, y }); return o; };

  function fight(e, z, dt) {
    const p = z.player, s = z.lb, sees = seesYou(e, z); if (sees && sd(e, p) < 95) e.sawT = z.t;
    if (!inGround(z) && e.st !== 'end') { e.lost += dt; if (e.lost > 1.2) return calm(e, z); } else e.lost = 0;
    if (!e.hornOff && e.hp < e.maxHp * 0.5 && ['walk', 'open', 'listen'].includes(e.st)) return halfway(e, z);
    if (!e.spores && e.hp < e.maxHp * 0.25 && ['walk', 'open', 'listen'].includes(e.st)) { e.spores = true; for (const k in z.data.holes) { const [a, b] = k.split(':').map(Number); if (s.m.isHis(a)) spore(z, a, b); } LB.fx.puff(z, e.x, e.y); W.log('The minotaur shakes himself, and a thick pink cloud comes off him and settles where the walls were.', 'c-bad'); console.log('[laby] spores'); }
    ST[e.st](e, z, dt, sees);
  }
  // from step 1: he has his shoulder to one end of it, and the whole run of wall falls lengthways: a lane either side of where he comes through, a moment after him
  function length(e, z, a, b) {
    const flat = Math.abs(a - b) !== 1, [x, y] = at(a), [u, v] = at(b); for (const k of [-1, 1]) { const x1 = x + (flat ? k : 0), y1 = y + (flat ? 0 : k), u1 = u + (flat ? k : 0), v1 = v + (flat ? 0 : k); if (!L.inN(x1, y1) || !L.inN(u1, v1)) continue; const i = I(x1, y1), j = I(u1, v1), m = z.lb.m; if (!m.isHis(i) || !m.isHis(j) || m.roomOf[i] || m.roomOf[j] || z.lb.open.has(key(i, j))) continue;
      const c = mid(i), d = mid(j), sx = Math.sign(d.x - c.x), sy = Math.sign(d.y - c.y), cells = []; for (let q = -7; q < 7; q++) for (let w = -4; w < 4; w++) { const X = d.x + q, Y = d.y + w; if (!z.tileSolid(X, Y) && (sx ? q * sx < 1 : w * sy < 0)) cells.push({ x: X, y: Y }); }
      crack(z, i, j, F_.burst + 0.5); RL.blow(z, { cells, tell: F_.burst + 0.5, raw: raw(e, 'medium'), name: 'the rest of the wall', by: e, knock: 4, onLand: () => { if (!z.lb.open.has(key(i, j))) through(e, z, i, j); } }); }
  }
  const rest = (e, secs) => { set(e, 'open'); e.openFor = secs; e.pose = null; e.borne = 0; };
  // three good ones and he's had enough of you there: off through a wall into the dark, where he stands and listens. You know where he is by his rings,
  // and then by the last of them. This is what the fight turns on: he has to hear you, and you can choose what he hears
  function goOff(e, z) {
    clearMark(e, z); const m = z.lb.m, p = z.player, a = LB.laneOf(e), d = L.flood(z.lb.open, LB.laneOf(p)), [ax, ay] = at(a), [px, py] = at(LB.laneOf(p)), o = []; for (let i = 0; i < N * N; i++) { if (!m.isHis(i)) continue; const [x, y] = at(i), k = Math.abs(x - ax) + Math.abs(y - ay), q = Math.abs(x - px) + Math.abs(y - py); if (k < 2 || k > 4 || q < 2) continue; const w = straight(z, a, i); if (!w.every((j) => m.isHis(j)) || w[0] === LB.laneOf(p)) continue; o.push([(d.get(i) || 0) * 0.4 + Math.random() * 6, i]); }
    if (!o.length) return; o.sort((u, v) => v[0] - u[0]); e.borne = 0; e.path = straight(z, a, o[0][1]); e.from = a; e.ear = null; e.solid = false; e.burst = false; e.wall = null; set(e, 'away'); W.logOnce('laby:away', 'The minotaur turns his back on you and breaks through the wall, and you lose sight of him in the dust.', 'c-bad'); }
  const ST = {
    // caught out: this is when he can be hit for nothing
    open(e, z) { if (e.st === 'open' && e.stT >= e.openFor) { set(e, 'walk'); e.path = null; e.thinkT = 0; } },
    // going to where he heard you, straight, through whatever is in the way; by the lanes only when he can see you
    walk(e, z, dt, sees) {
      const p = z.player, s = z.lb, a = LB.laneOf(e), k = know(e, z), d = sd(e, p); e.thinkT = (e.thinkT || 0) - dt;
      if (sees && d < 26 && e.stT > F_.rest) return near(e, z);
      if (e.axeAt) return set(e, 'fetch');
      if (sees && e.stT > F_.rest && d < 95) { const b = LB.laneOf(p), [x, y] = at(a), [u, v] = at(b); if (a !== b && (x === u || y === v)) return far(e, z, Math.sign(u - x), Math.sign(v - y), Math.max(Math.abs(u - x), Math.abs(v - y))); }
      if (!k) return set(e, 'listen');
      if (!e.path || e.thinkT <= 0) {
        e.thinkT = 0.8; const b = L.laneAt(k.x, k.y); if (b === a) { if (!sees) { e.ear = null; return set(e, 'listen'); } } const w = straight(z, a, b).filter((q) => s.m.isHis(q)), r = L.route(s.open, a, b) || w; e.from = a;
        if (w.length && !sees && w.length <= 7) { e.path = w; e.crash = true; } else { e.path = r.slice(1); e.crash = false; }
      }
      const next = e.path[0]; if (next == null) { e.path = null; if (!sees) { e.ear = null; set(e, 'listen'); } else toward(e, clamp(p.x, mid(a).x - 3, mid(a).x + 3), mid(a).y, F_.walk, dt); return; }
      if (!s.open.has(key(e.from, next)) && next !== LB.laneOf(p) && e.path.length > 1) { e.thinkT = Math.max(e.thinkT, 0.3); if (breach(e, z, dt, e.from, next, F_.crash)) mow(e, z, next); return; }   // the walls on the way are nothing to him: it's the last one he leans on
      if (!s.open.has(key(e.from, next))) { e.next = next; e.last = 'wall'; return set(e, 'wall'); }
      step(e, z); const c = mid(next); if (toward(e, c.x, c.y, F_.walk * (e.hornOff ? 1.15 : 1), dt)) { e.from = next; e.path.shift(); }
      if (e.solid !== false) unstick(e, z);
    },
    // through the wall: 2.4 seconds of cracks on your side, a mark on the floor for the last of them, and then him
    wall(e, z, dt) {
      const a = e.from, b = e.next, c = mid(a), d = mid(b), dx = Math.sign(d.x - c.x), dy = Math.sign(d.y - c.y);
      const secs = e.pickaxe ? H.wall * 0.62 : H.wall; if (e.wall === b && e.wallT > secs - F_.burst && !e.burst) { e.burst = true; if (e.stage >= 1) length(e, z, a, b); const cx = d.x - dx * 2, cy = d.y - dy; e.hitB = RL.blow(z, { cells: RL.disc(cx, cy, 24).filter((q) => (q.x - c.x) * dx > 8 || (q.y - c.y) * dy > 4), tell: F_.burst + 0.12, raw: raw(e, 'heavy'), name: 'the wall, and him behind it', by: e, knock: 6 }); }
      if (!breach(e, z, dt, a, b, secs)) return; e.burst = false; e.fx = e.x = c.x + dx * 9; e.fy = e.y = c.y + dy * 6; e.from = b; mow(e, z, b); unstick(e, z); e.face = dx || e.face; LB.fx.gash(z, d.x, d.y, 12); rest(e, F_.open.burst); e.path = null; e.ear = e.ear && z.t - e.ear.t > 1 ? null : e.ear;
    },
    // head down and through three walls, and on past where you were. He turns round at the end of it straight away
    paw(e, z, dt) { e.pose = e.dir[0] ? 'charge' : null; const c = mid(LB.laneOf(e)); toward(e, e.dir[0] ? e.fx : c.x, e.dir[0] ? c.y : e.fy, F_.walk, dt); if (e.dir[0]) e.face = e.dir[0]; if (Math.random() < dt * 16) LB.fx.sparks(z, e); if (e.stT < F_.paw) return; set(e, 'run'); e.hit = false; e.solid = false; fx.shake(z, 4, 0.3); },
    run(e, z, dt) {
      const [dx, dy] = e.dir, p = z.player, end = mid(e.lanes[e.lanes.length - 1]), was = LB.laneOf(e), done = toward(e, dx ? end.x : e.fx, dy ? end.y : e.fy, F_.run, dt), now = LB.laneOf(e); e.pose = dx ? 'charge' : null; if (dx) e.face = dx; LB.fx.dust(z, e);
      if (now !== was) mow(e, z, now); for (const [a, b] of e.pairs) if (!z.lb.open.has(key(a, b)) && ((mid(b).x - e.x) * dx + (mid(b).y - e.y) * dy) < (dx ? 13 : 8)) through(e, z, a, b);
      e.mark.cells = e.mark.cells.filter((c) => (c.x - e.x) * dx + (c.y - e.y) * dy > -4);
      if (!e.hit && e.strip.has(p.y * z.w + p.x) && Math.abs(p.x - e.x) < 11 && Math.abs(p.y - e.y) < 6) { e.hit = true; RL.hurt(z, { raw: raw(e, 'heavy'), name: 'the minotaur, at a run', by: e, knock: 5, heavy: true }); }
      if (done) { clearMark(e, z); e.solid = true; unstick(e, z); LB.fx.thud(z, e); e.from = now; if (e.twice) { e.twice = false; return hurl(e, z, -dx, -dy); } rest(e, F_.open.run); }
    },
    slam(e, z) { e.pose = 'raise'; if (e.stT >= F_.slam) { fx.shake(z, 9, 0.5); LB.fx.rings(z, e.x, e.y, 6, e); if (e.hornOff && !e.chained && sd(e, z.player) < 30) { e.chained = true; return near(e, z); } e.chained = false; rest(e, F_.open.slam); } },
    throw(e, z, dt) { e.pose = 'raise'; const c = mid(LB.laneOf(e)); toward(e, c.x, c.y, F_.walk, dt); if (e.dir[0]) e.face = e.dir[0]; if (e.stT < F_.throwTell) return; axeOff(e, z); rest(e, F_.open.gore); },
    // no axe: he goes for it straight from where he is, with his head, and has nothing to spare for you
    fetch(e, z, dt) {
      if (!e.axeAt) return set(e, 'walk'); if (e.from == null || e.path == null || e.going !== e.axeAt) { e.going = e.axeAt; e.from = LB.laneOf(e); e.path = straight(z, e.from, L.laneAt(e.axeAt.x, e.axeAt.y)); }
      const next = e.path[0]; if (next == null) { const q = z.find('laby_axe'); if (q) z.remove(q); e.axeAt = null; e.axe = true; e.path = null; fx.shake(z, 3, 0.2); return rest(e, F_.open.axe); }
      if (!z.lb.open.has(key(e.from, next))) { if (breach(e, z, dt, e.from, next, H.wall)) mow(e, z, next); return; } step(e, z); const c = mid(next); if (toward(e, c.x, c.y, F_.walk, dt)) { e.from = next; e.path.shift(); } unstick(e, z);
    },
    gore(e, z) { e.pose = 'charge'; if (e.stT < F_.gore) return; if (e.hornOff && e.axe && !e.chained && sd(e, z.player) < 30) { e.chained = true; return near(e, z); } e.chained = false; rest(e, F_.open.gore); },
    away(e, z, dt) { const next = e.path[0]; e.ear = null; if (next == null) { e.solid = true; unstick(e, z); set(e, 'listen'); e.hark = F_.hark; return; } if (!z.lb.open.has(key(e.from, next))) { if (breach(e, z, dt, e.from, next, F_.crash)) mow(e, z, next); return; } step(e, z); const c = mid(next); if (toward(e, c.x, c.y, F_.away, dt)) { e.from = next; e.path.shift(); } },
    // his rings stop. Then he goes to the last sound there was; if there hasn't been one, he works through the soft beds and the holes
    listen(e, z, dt, sees) {
      e.pose = null; if (sees && sd(e, z.player) < 95 && e.stT > (e.hark ? 1.6 : 0.4)) { e.hark = 0; set(e, 'walk'); e.path = null; return; } if (e.ear && z.t - e.ear.t < 1.2 && e.stT > 0.5) { e.hark = 0; set(e, 'walk'); e.path = null; return; }
      if (e.stT < (e.hark || F_.listen)) return; e.hark = 0; e.guess = (e.guess || 0) + 1; const m = z.lb.m, G0 = m.F.ground, spots = e.spores ? Object.keys(z.data.holes).map((k) => +k.split(':')[0]).filter((i) => m.isHis(i)) : [I(G0.x, G0.y), I(G0.x + G0.w - 1, G0.y), I(G0.x + G0.w - 1, G0.y + G0.h - 1), I(G0.x, G0.y + G0.h - 1)];
      const pl = LB.laneOf(z.player), far = L.flood(z.lb.open, pl), near2 = spots.slice().sort((a, b) => (far.get(a) ?? 99) - (far.get(b) ?? 99)), i = e.guess % 2 === 0 ? pl : e.spores ? near2[Math.floor(Math.random() * Math.min(3, near2.length))] : spots[(e.bed = ((e.bed || 0) + 1) % spots.length)]; if (i == null) return; const c = mid(i); e.ear = { x: c.x, y: c.y, t: z.t, what: 'a guess' }; set(e, 'walk'); e.path = null;
    },
    // a horn down: right round the outside of his ground at a gallop, and you hear him go round you
    lap(e, z, dt) { step(e, z); LB.fx.dust(z, e); e.pose = 'charge'; const next = e.path[0]; if (next == null) { e.solid = true; unstick(e, z); return rest(e, 0.6); } const c = mid(next); if (!z.lb.open.has(key(e.from, next)) && L.inN(...at(next))) through(e, z, e.from, next); if (!e.hit && Math.abs(z.player.x - e.x) < 9 && Math.abs(z.player.y - e.y) < 4) { e.hit = true; RL.hurt(z, { raw: raw(e, 'medium'), name: 'the minotaur, going round', by: e, knock: 5 }); } if (toward(e, c.x, c.y, F_.lapPace, dt)) { e.from = next; e.path.shift(); } },
    end(e, z, dt) { ending(e, z, dt); },
  };
  // beside you: the axe comes down and the shock goes along the lanes, or he puts his head down and you go through the wall behind you
  function near(e, z) {
    const p = z.player, a = LB.laneOf(e), b = LB.laneOf(p); if (p.x !== e.x) e.face = Math.sign(p.x - e.x);
    if (e.axe && e.last !== 'slam' && (e.last === 'gore' || Math.random() < 0.6)) {
      e.last = 'slam'; set(e, 'slam'); const D = shock(z, e.x, e.y, F_.shock), bands = 4; for (let i = 0; i < bands; i++) { const lo = i * F_.shock / bands, hi = (i + 1) * F_.shock / bands, cells = D.filter((c) => c.d >= lo && c.d < hi); if (cells.length) RL.blow(z, { cells, tell: F_.slam + lo / F_.shockPace, raw: raw(e, 'heavy'), name: 'the shock in the floor', by: e, group: 'slam' + Math.round(z.t * 100), knock: 4, onLand: () => LB.fx.heave(z, cells) }); } return;
    }
    e.last = 'gore'; set(e, 'gore'); const dx = Math.abs(p.x - e.x) >= Math.abs(p.y - e.y) * A ? Math.sign(p.x - e.x) || 1 : 0, dy = dx ? 0 : Math.sign(p.y - e.y) || 1; e.dir = [dx, dy];
    RL.blow(z, { cells: RL.disc(e.x + dx * 13, e.y + dy * 7, 20), tell: F_.gore, raw: raw(e, 'medium'), name: 'his horns', by: e, heavy: true, knock: 9, onLand: (zz, how) => { LB.fx.gash(zz, e.x + dx * 13, e.y + dy * 7, 9); if (how !== 'hit') return; const q = LB.laneOf(zz.player), [x, y] = at(q); if (L.inN(x + dx, y + dy) && zz.lb.m.isHis(q + dx + dy * N)) through(e, zz, q, q + dx + dy * N); } });
  }
  // cells the shock reaches: along the floor, round corners and through holes, never through a whole wall
  function shock(z, x, y, R) { const o = [], seen = new Map([[y * z.w + x, 0]]), q = [[x, y, 0]]; for (let n = 0; n < q.length; n++) { const [X, Y, d] = q[n]; if (!z.tileSolid(X, Y)) o.push({ x: X, y: Y, d }); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = X + u, ny = Y + v, k = ny * z.w + nx, nd = d + (u ? 1 : A); if (nd > R || (seen.has(k) && seen.get(k) <= nd) || (z.tileSolid(nx, ny) && z.opaqueAt(nx, ny))) continue; seen.set(k, nd); q.push([nx, ny, nd]); } } const best = new Map(); for (const c of o) { const k = c.y * z.w + c.x; if (!best.has(k) || best.get(k).d > c.d) best.set(k, c); } return [...best.values()].map((c) => Object.assign(c, { d: Math.hypot(c.x - x, (c.y - y) * A) > c.d ? c.d : c.d * 0.8 })); }
  // down a lane from you: the axe, or himself
  function far(e, z, dx, dy, n) {
    if (e.axe && n >= 2 && e.last !== 'throw' && (e.last === 'run' || Math.random() < 0.45)) return hurl(e, z, dx, dy);
    if (e.last === 'run' && Math.random() < 0.5) { e.path = [LB.laneOf(e) + dx + dy * N]; e.from = LB.laneOf(e); e.last = 'walk'; e.thinkT = 0.8; e.stT = -0.8; return; }
    const a = LB.laneOf(e), lanes = lineOf(z, a, dx, dy, Math.min(n + 1, 5)); if (!lanes.length) return near(e, z); e.fx = e.x; e.fy = e.y;
    let walls = 0; const pairs = []; let q = a, cut = lanes.length; lanes.forEach((b, i) => { if (!z.lb.open.has(key(q, b)) && ++walls > 3) cut = Math.min(cut, i); pairs.push([q, b]); q = b; }); e.lanes = lanes.slice(0, cut); e.pairs = pairs.slice(0, cut); if (!e.lanes.length) return near(e, z);
    e.last = 'run'; e.dir = [dx, dy]; set(e, 'paw'); if (dx) e.face = dx; const cells = strip(z, a, e.lanes, dx, dx ? 4 : 5).filter((k) => (k.x - e.x) * dx + (k.y - e.y) * dy > (dx ? 8 : 3)); e.strip = new Set(cells.map((k) => k.y * z.w + k.x)); e.mark = z.telegraph(cells, F_.paw + 6, () => {}, '#7a2418', { style: 'shadow', full: true }); e.twice = e.stage >= 2 && e.axe;
  }
  // the axe, end over end through up to five walls. Then it's over there, and he hasn't got it
  function hurl(e, z, dx, dy) { const a = LB.laneOf(e), lanes = lineOf(z, a, dx, dy, 6); if (!lanes.length) return rest(e, 0.5); e.last = 'throw'; e.dir = [dx, dy]; e.lanes = lanes; if (dx) e.face = dx; set(e, 'throw'); const cells = strip(z, a, lanes, dx, dx ? 4 : 4).filter((k) => (k.x - e.x) * dx + (k.y - e.y) * dy > (dx ? 8 : 3)); e.strip = new Set(cells.map((k) => k.y * z.w + k.x)); e.mark = z.telegraph(cells, F_.throwTell + 6, () => {}, '#7a5a18', { style: 'shadow', full: true }); }
  function axeOff(e, z) {
    const [dx, dy] = e.dir, a = LB.laneOf(e), end = mid(e.lanes[e.lanes.length - 1]), c = mid(a), p = z.player, mark = e.mark, on = e.strip, len = dx ? Math.abs(end.x - c.x) : Math.abs(end.y - c.y) * A; e.mark = null; e.axe = false; e.axeAt = { x: end.x, y: end.y }; let prev = a, hit = false; const todo = e.lanes.map((b) => { const q = [prev, b]; prev = b; return q; });
    const life = len / F_.axe, t0 = z.t; let land = false;
    let fly = null; LB.far(z, { life: life + 0.02, until: () => !!fly && !!fly.off, draw(pen, t) { const k = Math.min(1, t / life), x = c.x + (end.x - c.x) * k, y = c.y + (end.y - c.y) * k, r = Math.floor(t * 14) % 4; for (let i = -4; i <= 4; i++) { const u = [[i, 0], [i, Math.round(i / 2)], [0, Math.round(i / 1.6)], [i, -Math.round(i / 2)]][r]; pen.put(x + u[0], y + u[1], i > 1 ? '█' : '═', i > 1 ? [244, 248, 255] : [192, 144, 88]); pen.glow(x + u[0], y + u[1], [90, 90, 110], 0.6); } } });
    fly = z.lb.axe = (dt) => { const k = Math.min(1, (z.t - t0) / life), x = c.x + (end.x - c.x) * k, y = c.y + (end.y - c.y) * k; mark.cells = mark.cells.filter((q) => (q.x - x) * dx + (q.y - y) * dy > -5); for (const [q, b] of todo) if (!z.lb.open.has(key(q, b)) && ((mid(b).x + mid(q).x) / 2 - x) * dx + ((mid(b).y + mid(q).y) / 2 - y) * dy < 3) through(e, z, q, b); if (!hit && on.has(p.y * z.w + p.x) && Math.abs(p.x - x) < 7 && Math.abs(p.y - y) < 4) { hit = true; RL.hurt(z, { raw: raw(e, 'heavy'), name: 'the minotaur\'s axe', by: e, knock: 5, heavy: true }); }
      if (k >= 1 && !land) { land = true; z.lb.axe = null; const i = z.telegraphs.indexOf(mark); if (i >= 0) z.telegraphs.splice(i, 1); fx.shake(z, 5, 0.3); LB.noise(z, end.x, end.y, 6, 'axe', e); z.spawn({ kind: 'thing', id: 'laby_axe', x: end.x, y: end.y, solid: false, layer: 2, sprite: [' EE ', 'EaaE', 'EaaE', ' ║║ ', ' ║║ '].map((r) => r.replace(/[Ea]/g, '█')), spriteAnchor: { x: 2, y: 2 }, spriteWhole: true, color: '#c09058', spriteColor: (ch, i, j) => (ch !== '█' ? '#c09058' : i === 0 || i === 3 || j === 0 ? '#f4f8ff' : '#8b93a6'), light: { radius: 3, color: '#cfd8f0', intensity: 0.5, flicker: 0 }, name: 'his axe', desc: 'The minotaur\'s axe is stuck deep in the floor, and he\'ll be coming to get it.' }); } }; fly.mark = mark;
  }
  function halfway(e, z) { e.hornOff = true; clearMark(e, z); LB.fx.hornOff(z, e); W.log('One of the minotaur\'s horns falls off. He looks at it, and then he starts to run.', 'c-bad'); console.log('[laby] half: a horn off'); const G0 = z.lb.m.F.ground, a = LB.laneOf(e), ring = []; for (let x = 0; x < G0.w; x++) ring.push(I(G0.x + x, G0.y)); for (let y = 1; y < G0.h; y++) ring.push(I(G0.x + G0.w - 1, G0.y + y)); for (let x = G0.w - 2; x >= 0; x--) ring.push(I(G0.x + x, G0.y + G0.h - 1)); for (let y = G0.h - 2; y > 0; y--) ring.push(I(G0.x, G0.y + y));
    const d = L.flood(z.lb.open, a), k = ring.reduce((b, i, n) => ((d.get(i) ?? 99) < (d.get(ring[b]) ?? 99) ? n : b), 0), to = L.route(z.lb.open, a, ring[k]) || [a]; e.path = to.slice(1).concat(ring.slice(k + 1), ring.slice(0, k + 1)).slice(0, 30); e.from = a; e.hit = false; e.solid = false; set(e, 'lap'); }
  // spores, thick as snow, wherever a wall came down: on them nobody makes a sound, him or you
  const SPORE = (x, y) => { const h = hash(x, y, 31); return { tile: '.', glyph: h < 0.2 ? '°' : h < 0.32 ? '●' : h < 0.55 ? '.' : '\u00a0', color: h < 0.32 ? '#e58ab4' : '#b88aa4', bg: h < 0.5 ? '#3a2434' : '#33202e', name: 'spores', desc: 'Pink spores, as thick as snow. You can\'t hear yourself walk on them.', hush: 1 }; };
  function spore(z, a, b) { const c = mid(a), d = mid(b); const cells = LB.wallCells(a, b).slice(); for (const q of [c, d]) for (let y = -4; y < 4; y++) for (let x = -7; x < 7; x++) if (Math.hypot(q.x + x - (c.x + d.x) / 2, (q.y + y - (c.y + d.y) / 2) * A) < 13 + hash(q.x + x, q.y + y, 3) * 4) cells.push([q.x + x, q.y + y]); for (const [x, y] of cells) if (!z.tileSolid(x, y)) z.setTile(x, y, z.lb.b.ch(SPORE(x, y))); }

  // ================================================================ the end of him: every wall in the line, and the wall of the room, and the side of the hill
  function lastRun(e, z) {
    clearMark(e, z); noAxe(z); e.wall = null; e.solid = false; const p = z.player, a = LB.laneOf(e), dx = p.x < e.x ? -1 : 1, y = mid(a).y; e.fighting = true; e.axeAt = null; e.dir = [dx, 0]; e.face = dx; e.hornOff = true; e.fy = e.y = y; const [, ly] = at(a); e.row = ly; e.goalX = dx < 0 ? 16 : L.W - 17; set(e, 'end'); e.pose = 'charge'; e.hit = false; e.stopAt = 0;
    const cells = []; for (let X = Math.min(e.x, e.goalX); X <= Math.max(e.x, e.goalX); X++) for (let j = -2; j < 2; j++) if ((X - e.x) * dx > 8) cells.push({ x: X, y: y + j }); e.strip = new Set(cells.map((c) => c.y * z.w + c.x)); e.mark = z.telegraph(cells, 60, () => {}, '#7a2418', { style: 'shadow', full: true }); fx.shake(z, 5, 1.2); LB.fx.rings(z, e.x, e.y, 13, e); W.log('The minotaur puts his head down to charge.', 'c-bad'); console.log('[laby] the last run, along row', ly);
    won(e, z, { row: ly, dx, from: Math.round(e.x), x: e.goalX, y });   // it counts from the last blow: whoever walks out during what follows has still beaten him
  }
  const EVE = (x, y) => { const h = hash(x, y, 41); return { tile: '.', glyph: h < 0.12 ? '%' : h < 0.24 ? '°' : h < 0.32 ? '.' : '\u00a0', color: '#d8a070', bg: h < 0.5 ? '#5a3a34' : '#503430', name: 'broken bricks', desc: 'Forty yards of broken bricks. The evening light is coming in along the top.' }; };
  const REED = (x, y) => { const h = hash(x, y, 43); return { tile: '.', glyph: h < 0.45 ? '|' : h < 0.6 ? '/' : h < 0.72 ? '"' : '\u00a0', color: h < 0.3 ? '#c8b070' : '#8a9a58', bg: h < 0.5 ? '#3a3a3e' : '#44403e', name: 'reeds', desc: 'Reeds, growing outside the hill. They smell of mud and mint.' }; };
  // the row he took: open from where he fell to where he lies. kept in the save as the lanes' holes are, and drawn again on every visit
  function openRow(z, row, dx, from, to) { const y0 = row * PY + WY, b = z.lb.b; for (let x = Math.min(from, to); x <= Math.max(from, to); x++) for (let y = y0; y < y0 + PY - WY; y++) { const edge = dx < 0 ? x : L.W - 1 - x, solid = z.tileSolid(x, y); if (edge < 24) z.setTile(x, y, b.ch(REED(x, y))); else if (solid) z.setTile(x, y, b.ch(EVE(x, y))); } for (let x = row * N; x < row * N + N - 1; x++) { const c = mid(x + 1).x; if (c > Math.min(from, to) && mid(x).x < Math.max(from, to)) z.lb.open.add(key(x, x + 1)); } }
  function ending(e, z, dt) {
    const p = z.player, dx = e.dir[0]; e.pose = 'charge'; if (e.stT < 1.4) { if (Math.random() < dt * 20) LB.fx.sparks(z, e); return; }
    if (!e.stopAt) { const x0 = e.x, done = toward(e, e.goalX, e.fy, F_.run * 1.1, dt); openRow(z, e.row, dx, x0 - dx * 4, clamp(e.x + dx * 17, 1, L.W - 2)); LB.fx.dust(z, e); if (Math.floor(e.x / 17) !== Math.floor(x0 / 17)) { fx.shake(z, 8, 0.4); fx.bits(z, e.x + dx * 9, e.y, { n: 40, glyphs: '▪▒.,°%', colors: ['#c89070', '#8a6a5a', '#f0c090'], speed: 55, life: 0.9, up: 5, w: 4, h: 8 }); LB.fx.rings(z, e.x, e.y, 8, e); }
      e.mark.cells = e.mark.cells.filter((c) => (c.x - e.x) * dx > -4); if (!e.hit && e.strip.has(p.y * z.w + p.x) && Math.abs(p.x - e.x) < 11) { e.hit = true; const keep = G.state.hp; RL.hurt(z, { raw: Math.min(raw(e, 'heavy'), keep * 0.8), name: 'the minotaur, going home', by: e, knock: 5, heavy: true }); }
      if (done) { e.stopAt = z.t; clearMark(e, z); fx.shake(z, 10, 1); } return; }
    e.pose = 'down'; if (z.t - e.stopAt > 1.2) { e.onDamage = null; e.deathText = 'The minotaur is lying in the reeds with his chin on the ground, looking at the sky.'; W.damageEnemy(e, e.maxHp * 4, { src: 'end' }); }
  }
  function won(e, z, row) { if (e.won) return; e.won = true; z.lb.fight = false; z.data.lastRow = row; const w = RL.beaten('minotaur', { x: e.x, y: e.y }); if (w.first) { RL.firstPay('laby'); if (G.data.items.labyaxe) G.give('labyaxe'); } console.log('[laby] he is beaten', JSON.stringify(w)); }
  function fallen(e, z) { won(e, z, { row: at(LB.laneOf(e))[1], dx: -1, from: e.x, x: e.x, y: e.y }); Object.assign(z.data.lastRow, { x: e.x, y: e.y }); after(z, true); }
  // afterwards, on every visit: the row stands open to the evening, he lies at the end of it, his pot is there, and the hill has a door in its side
  // (always the whole row, however he fell: if his run was cut short, nobody is shut in with him)
  function after(z, now) {
    const r = z.data.lastRow, s = z.lb; if (!r) return; openRow(z, r.row, r.dx, r.from, r.dx < 0 ? 1 : L.W - 2); const d = art('down', r.dx > 0, true), y = mid(r.row * N).y, back = -r.dx;
    const seatB = seat(s.m); for (let y = seatB.y0; y < seatB.y0 + 8; y++) for (let x = seatB.x0; x < seatB.x1; x++) if (z.tileAt(x, y).name === 'a pot') z.setTile(x, y, s.b.ch({ tile: '.', glyph: (x + y) % 5 ? '\u00a0' : '.', color: '#5e4038', bg: '#1c0f0c', name: 'a burnt ring', desc: 'A burnt ring where the pot used to stand.' }));
    if (!z.find('laby_lies')) z.spawn({ kind: 'thing', id: 'laby_lies', x: r.x + r.dx * 4, y: y, layer: 1, solid: false, sprite: d.rows, spriteAnchor: { x: d.ax, y: 5 }, spriteWhole: true, color: '#a8432e', spriteColor: (c, i, j) => d.fg[j][i], spriteBg: (c, i, j) => d.bg[j][i], name: 'the minotaur', desc: 'The minotaur is looking at the sky, which he hadn\'t seen since the card came.', light: { radius: 14, color: '#f0b080', intensity: 1, flicker: 0 } });
    if (!z.find('laby_stew')) { const q = z.find('laby_pot'); if (q) z.remove(q); z.spawn({ kind: 'thing', id: 'laby_stew', x: r.x + back * 20, y: y + 1, solid: true, layer: 2, sprite: [' ( )  ) ', '.======.', '|\u00a0~\u00a0o~\u00a0|', '\\______/'], spriteAnchor: { x: 4, y: 2 }, footprint: true, spriteWhole: true, color: '#e0b080', spriteBg: (c, i, j) => (c === ' ' ? null : j === 0 ? null : j === 1 ? '#6a4a34' : '#4a3024'), light: { radius: 6, color: '#ffb070', intensity: 0.8, flicker: 0.2 }, name: 'his pot', desc: 'The minotaur\'s stew pot. He carried it all this way on one horn without spilling any.', verb: () => (G.flag('twStew') ? 'have some more' : 'eat out of the ladle'), onBump: () => stew(z) }); }
    if (!z.find('laby_out')) for (let j = -4; j < 4; j++) z.spawn({ kind: 'thing', id: j ? 'laby_out' + j : 'laby_out', x: r.dx < 0 ? 1 : L.W - 2, y: y + j, solid: false, glyph: '\u00a0', color: '#c8b070', name: 'the outside', desc: 'The outside of the hill, and the swamp.', onStep() { LB.outside(); } });
  }
  LB.outside = () => { console.log('[laby] out by the side of the hill'); RL.go('swamp', 'hill'); };
  function stew(z) {
    if (G.flag('twStew')) return void W.log('The stew is still warm, so you have another ladleful.', 'c-good', (G.state.hp = Math.min(G.stats().maxHp, G.state.hp + G.stats().maxHp * 0.3)));
    if (!z.lb.mouth) { z.lb.mouth = true; G.state.hp = Math.max(1, Math.round(G.state.hp * 2 / 3)); LB.fx.red(z); return void W.log('You eat a ladleful of the stew. It\'s so hot that it burns the inside of your mouth, and everything goes red round the edges.', 'c-bad'); }
    G.setFlag('twStew'); G.state.hp = G.stats().maxHp; W.log('The second ladleful doesn\'t hurt at all. Your feet have gone lovely and warm, and you think they\'re going to stay warm.', 'c-good'); console.log('[laby] the stew is eaten');
  }

  // ================================================================ your blow through a wall (LB.bumpWall calls this when the last block goes in)
  // he's in the next lane, level with you: it lands on him, and it's the heaviest there is. If he's already at the wall himself, it only rings
  LB.throughHim = (z, a, b) => { const e = z.find('laby_him'); if (!e || e.dead || LB.laneOf(e) !== b || e.st === 'end') return false; const one = e.maxHp / 28; if (!e.fighting) { if (!inGround(z)) return false; begin(e, z); } console.log('[laby] through the wall, on to him'); clearMark(e, z); for (const q of (z.rlBlows || []).slice()) if (q.by === e) q.cancel(); e.solid = true; e.wall = null; e.burst = false; z.float(e.x, e.y - 7, 'through the wall', '#ffe9a0', 1.2); fx.shake(z, 9, 0.5); if (e.st !== 'end') rest(e, F_.open.through); W.damageEnemy(e, one * F_.through, { src: 'wall', wallBlow: true }); return true; };
  LB.atWall = (z, a, b) => { const e = z.find('laby_him'); return !!(e && !e.dead && e.wall === a && e.wallT > 1.3 && LB.laneOf(e) === b); };   // he has started on it himself: too late
})();
