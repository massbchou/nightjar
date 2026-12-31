// The lich called back, rematches 1 and 2 (docs/wiki/78-lich-extension.md section 3): a third copy, the thrown shield, flames you can't tell apart, hot wax.
// What a round may hook into: lich-boss.js, "WHAT HIS REMATCHES HOOK INTO".
//
// THE THROWN SHIELD (rematch 1 and after). Stage 1: one shield leaves the ring, skims along the floor through where you stand and 24 columns on, turns, and
// comes back through where you stand THEN and home to its place. He stands with his arm out until it's home. What the gap is worth: from the
// moment it leaves the ring one blow, from any side, goes through and knocks the flame out of his crown, though he had it (e.open, asked by struck() in
// lich-boss.js). It falls about eight columns off, so whoever is quicker has it: he stoops for it or calls it, or you pick it up and throw it into him, and that breaks
// two shields. The shield you slipped past turns for home at once, and until it's there your blows hurt him: one or two, not a way through stage 1 by itself.
// If it hits you it glances off and goes straight home, so the gap is there for somebody who has stepped off its line and not for somebody who took it in the chest.
// So it's a run at him past the thing he has thrown, against standing back and stepping off it twice.
// Stage 2: every shield that has broken lies on the floor as half a shield (e.shards), and he calls one up and sends it at you the same way, from where it lies.
// It stops where the second pass ends, and lies there. Either way it goes through his copies (they burst) and cuts down his own dead.
//
// HOT WAX (rematch 2 and after). The twenty candles on the wheel boil over one after another, and each throws its wax over the floor behind it, from the wheel to
// the wall: a twentieth of the room at a time, once round in LAP seconds. On the wheel you're safe, and close round it you can keep in front of it. It hurts as it
// lands and for HOT seconds, then it's only pale floor for STAYS seconds, and HE LEAVES FOOTPRINTS IN IT. From this rematch on nothing else tells him from
// his copies while he stands there: they have his flame (e.alike), shields round them and his slow walk. They never leave a print.
(function () {
  const G = window.G, W = G.world, L = G.lich, RL = G.realm, B = L.fight, fx = W.fx, AS = W.CELL_ASPECT, R0 = L.ROOM, { dist, unit } = L, { mix, hash, soft } = fx;
  const S = { SPEED: 66, PAST: 24, WIDE: 2.7, NEAR: 16, LOCK: 0.32, TURN: 0.85, OUT: 12, RAW: 0.13, LATER: 1.6 }, X = { LAP: 8.8, TELL: 1.15, HOT: 0.9, STAYS: 20, FLY: 0.45, STRIDE: 3.5, SHIFT: 0.8, GRACE: 0.45 }; L.AGAIN = { S, X };

  // ================================================================ the thrown shield
  // the cells within WIDE columns of the way along pts, each with how far along it is: what is marked is what it hits
  const lane = (z, pts) => {
    const out = new Map(); let gone = 0;
    for (let n = 1; n < pts.length; n++) { const a = pts[n - 1], b = pts[n], len = dist(a, b), u = unit(b.x - a.x, b.y - a.y); for (let s = 0; s <= len; s += 1) { const cx = a.x + u.x * s, cy = a.y + u.y * s; for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) { const x = Math.round(cx) + i, y = Math.round(cy) + j; if (Math.hypot(x - cx, (y - cy) * AS) > S.WIDE || !B.inside(x, y) || B.solidAt(z, x, y)) continue; const k = y * z.w + x, c = out.get(k); if (!c) out.set(k, { x, y, from: gone + s, to: gone + s }); else c.to = gone + s; } } gone += len; }
    return [...out.values()];
  };
  // from a through b, and PAST columns on, stopping at a wall or a pillar
  const through = (z, a, b) => { const u = unit(b.x - a.x || 0.01, b.y - a.y), far = dist(a, b) + S.PAST; let s = 0, q = { x: a.x, y: a.y }; while (s < far) { const n = { x: a.x + u.x * (s + 1), y: a.y + u.y * (s + 1) }; if (s > 6 && (!B.inside(n.x, n.y) || B.solidAt(z, n.x, n.y))) break; q = n; s++; } return [{ x: a.x, y: a.y }, q]; };
  const unmark = (z, A) => { const i = A.tg ? z.telegraphs.indexOf(A.tg) : -1; if (i >= 0) z.telegraphs.splice(i, 1); A.tg = null; };
  const mark = (z, A, pts, secs) => { unmark(z, A); A.pts = pts; A.len = pts.slice(1).reduce((n, q, i) => n + dist(pts[i], q), 0); A.cells = lane(z, pts); A.tg = z.telegraph(A.cells, secs + A.len / S.SPEED + 0.2, () => {}, B.MARK, { style: 'shadow', full: true }); A.gone = 0; A.hit = false; };
  const at = (A) => { let left = A.gone; for (let n = 1; n < A.pts.length; n++) { const a = A.pts[n - 1], b = A.pts[n], len = dist(a, b); if (left <= len || n === A.pts.length - 1) { const u = unit(b.x - a.x, b.y - a.y), s = Math.min(left, len); return { x: a.x + u.x * s, y: a.y + u.y * s, u }; } left -= len; } };
  const land = (z, q, n) => { fx.bits(z, q.x, q.y, { n, glyphs: '*+/\\-', colors: ['#ffd66e', '#d6e0fa', '#8a96b8'], speed: 40, life: 0.45, up: 6 }); fx.wave(z, q.x, q.y, { r: 9, t: 0.25, glyphs: '─·', color: '#d6e0fa' }); fx.shake(z, 3, 0.12); };

  // one frame of its way along A.pts. True when it's at the end
  function skim(e, z, A, dt) {
    const p = z.player, was = A.gone; A.gone = Math.min(A.len, A.gone + S.SPEED * dt); const q = at(A); A.x = q.x; A.y = q.y; A.u = q.u;
    if (!(A.said > z.t)) { A.said = z.t + 0.05; z._grooves = z._grooves.filter((g) => z.t - g.t < 7); z._grooves.push({ x: q.x, y: q.y, t: z.t, u: q.u }); if (hash(Math.round(q.x), Math.round(q.y), 3) < 0.6) fx.bits(z, q.x, q.y + 1, { n: 2, glyphs: '*\'', colors: ['#ffd66e', '#fff2c8'], speed: 18, life: 0.25, up: 3 }); }
    if (!A.hit && A.cells.some((c) => c.x === p.x && c.y === p.y && c.to >= was - 1 && c.from <= A.gone + 1)) { A.hit = true; B.say('the shield meets you', A.st, A.half ? 'half' : 'whole', p.x + ',' + p.y, 'from', Math.round(A.pts[0].x) + ',' + Math.round(A.pts[0].y), z._waxTells && z._waxTells.some((w) => w.cells.some((c) => c.x === p.x && c.y === p.y)) ? 'in the wax' : '', RL.hurt(z, { raw: B.TR(S.RAW) * e.mulA * L.heft(e), name: 'his shield', by: e, knock: 2, heavy: false, from: { x: q.x - q.u.x * 6, y: q.y - q.u.y * 6 } })); land(z, p, 16); if (A.s) { A.st = 'home'; unmark(z, A); return false; } }
    for (const c of e.copies) if (!c.off && !c.dead && Math.abs(c.x - q.x) < 7 && q.y <= c.y + 1 && q.y > c.y - 9) B.pop(c, z);
    for (const d of B.dead(z)) if (dist(d, q) < 5 && !(A.cut || (A.cut = new Set())).has(d)) { A.cut.add(d); land(z, d, 10); W.damageEnemy(d, Math.ceil(d.maxHp * 0.6), { src: 'shield', at: { x: d.x, y: d.y } }); }
    if (A.tg) A.tg.cells = A.cells.filter((c) => c.to > A.gone - 1); return A.gone >= A.len;
  }
  // A: { s: one of e.sh, or half: one of e.shards; st: 'lift' 'out' 'turn' 'back' 'home' }. It runs by itself (e.each), whatever becomes of him; the act is only him, standing there
  function fling(e, z, s, half) {
    const o = s || half, A = e.flung = { s, half, st: 'lift', t: 0, x: o.x, y: o.y, from: { x: o.x, y: o.y } }; if (half) e.shards.splice(e.shards.indexOf(half), 1);
    if (s) e.open = (zz, q) => { e.open = null; land(zz, q, 26); zz.float(q.x, q.y - 2, 'through the gap', '#ffe8b0', 0.9); W.logOnce('lich:gap', 'You hit the lich through the gap in his shields, and the flame falls out of his crown.', 'c-good'); B.say('hit through the gap'); for (const f of L.flame.list(zz)) if (f.big && f !== e.flame && f.st === 'on' && f.e === e) { f.side = 0; L.flame.knock(f, q.x < e.x ? 1 : -1, 0.4, S.OUT * 2); }   /* he may have two of them */ B.knockOut(e, zz, S.OUT); unmark(zz, A); if (A.st !== 'lift') A.st = 'home'; return 0; };
    B.pose(e, half ? 'palm' : 'cast'); B.act(e, 'shield', () => { if (e.flung !== A) { B.pose(e, L.has(e) ? 'stand' : 'palm'); B.idle(e, 0.4); } });
  }
  // where half a shield comes to rest: on floor, or the nearest there is (its way can begin beside a wall and end in it)
  const lay = (e, z, x, y, i) => { const q = B.clampIn(x, y), c = B.solidAt(z, q.x, q.y) ? RL.freeNear(z, q.x, q.y, 8) : q; if (c) e.shards.push({ x: c.x, y: c.y, i }); };
  const over = (e, z, A) => { unmark(z, A); if (e.flung === A) { e.flung = null; e.open = null; } };
  function flying(e, z, dt) {
    const A = e.flung, p = z.player; if (!A) return; A.t += dt; const tell = e.N.TELL, s = A.s;
    if (e.stage === 3 || e.down || (s && !e.sh.includes(s))) return over(e, z, A);   // his ring has broken, or the lights are out: if it was a shield it falls with the rest
    if (s && !e.open && A.st === 'lift') A.st = 'home';   // hit before it had even gone
    if (A.st === 'lift') {   // out of the ring and down to the floor on the side you're on; or up off the floor
      const k = Math.min(1, A.t / (tell * S.LOCK)); if (s) { const u = unit(p.x - e.x, p.y - e.y); if (!A.tg) A.to = { x: e.x + u.x * 12, y: e.y + u.y * 9 }; A.x = A.from.x + (A.to.x - A.from.x) * k; A.y = A.from.y + (A.to.y - A.from.y) * k; }
      if (k >= 1 && !A.tg) mark(z, A, through(z, A, p), tell - A.t); if (A.t >= tell) { A.st = 'out'; land(z, A, 8); }
    } else if (A.st === 'out') { if (skim(e, z, A, dt)) { A.st = 'turn'; A.t = 0; unmark(z, A); land(z, A, 12); } }
    else if (A.st === 'turn') { if (!A.tg && A.t > 0.18 * tell) { const c = { x: p.x, y: p.y }; mark(z, A, s ? [{ x: A.x, y: A.y }, c, { x: e.x, y: e.y - 1 }] : through(z, A, c), S.TURN * tell - A.t); } if (A.t >= S.TURN * tell) A.st = 'back'; }
    else if (A.st === 'back') { if (skim(e, z, A, dt)) { if (A.half) { lay(e, z, A.x, A.y, A.half.i); land(z, A, 12); return over(e, z, A); } A.st = 'home'; unmark(z, A); } }
    if (A.st === 'home') { const a = z.t * 0.9 + s.i * Math.PI / 3, hx = e.x + Math.cos(a) * 15, hy = e.y - 5 + Math.sin(a) * 7.5, d = dist(A, { x: hx, y: hy }), u = unit(hx - A.x, hy - A.y), v = Math.min(d, S.SPEED * 0.8 * dt); A.x += u.x * v; A.y += u.y * v; if (d < 2.5 && !e.gone) { over(e, z, A); s.home = true; fx.wave(z, hx, hy, { r: 6, t: 0.2, glyphs: '─·', color: '#d6e0fa' }); return; } }
    if (s) { s.home = false; s.late = Infinity; s.x = A.x; s.y = A.y; }   // shields() leaves one that's late alone, and he moves them all when he goes somewhere
  }
  // half a shield lies where each one broke
  const keep = (e, z) => { const now = new Set(e.sh); for (const s of e.ring) if (!now.has(s)) lay(e, z, s.x, s.y + 4, s.i); e.ring = e.sh.slice(); if (e.stage === 3) e.shards.length = 0; };
  // the wheel has come down a floor (lich-fall.js), and the halves with it: they lie round the rim of it, where there's floor
  const strew = (e, z) => { const n = Math.min(3, e.shards.length), a0 = Math.random() * 6; e.shards = e.shards.slice(0, n).map((s, i) => { const a = a0 + i * 2.1, c = RL.freeNear(z, Math.round(R0.x + Math.cos(a) * 27), Math.round(R0.y + Math.sin(a) * 13), 10); return c && { x: c.x, y: c.y, i: s.i }; }).filter(Boolean); };
  const seen = (z, q) => { const [ox, oy] = W.viewFrom(z, z.player.x, z.player.y); return q.x > ox + 3 && q.x < ox + W.VIEW_W - 3 && q.y > oy + 2 && q.y < oy + W.VIEW_H - 2; };
  const halves = (e, z) => e.shards.filter((q) => { const d = dist(q, z.player); return d > S.NEAR && d < 80 && seen(z, q); }).sort((a, b) => dist(a, z.player) - dist(b, z.player));

  const HALF = [['▟█▀╲ ', '▝█◆ ╲'], [' ╱▀█▙', '╱ ◆█▘']];
  const drawHalf = (pen, q, up, t) => { const r = HALF[q.i & 1], sh = up && t ? Math.round(Math.sin(t * 60)) : 0; for (let i = -2; i <= 2; i++) pen.mix(q.x + i, q.y + (up ? 1 : 0), [0, 0, 0], 0.45, true); r.forEach((row, j) => Array.from(row).forEach((c, i) => { if (c !== ' ') pen.put(q.x - 2 + i + sh, q.y - 1 + j - (up ? 1 : 0), c, c === '◆' ? [255, 214, 110] : up ? [226, 234, 255] : [150, 162, 196]); })); };
  // on the floor: grooves, the broken halves, and which way the marked lane will be run
  const floor = (e, z) => fx.add(z, { life: 1e9, still: true, layer: 'ground', until: () => !z.entities.includes(e), draw(pen) {
    for (const g of z._grooves) { const k = 1 - (z.t - g.t) / 7; if (k > 0) for (const o of [-1, 1]) pen.put(g.x - g.u.y * AS * o * 1.6, g.y + g.u.x / AS * o * 1.6, Math.abs(g.u.x) > 0.8 ? '─' : Math.abs(g.u.x) < 0.35 ? '│' : g.u.x * g.u.y > 0 ? '╲' : '╱', mix([54, 40, 52], [168, 176, 206], k)); }
    if (!e.shards.fell) for (const q of e.shards) drawHalf(pen, q, false, 0);
    const A = e.flung; if (A && A.tg) for (let s = 4 + (z.t * 40) % 8; s < A.len; s += 8) { if (s < A.gone) continue; const q = at({ pts: A.pts, gone: s }); pen.put(q.x, q.y, Math.abs(q.u.x) > 0.6 ? (q.u.x > 0 ? '»' : '«') : q.u.y > 0 ? 'v' : '^', [238, 242, 255]); }
  } });
  // over the floor: it goes with a tail and its rim on fire; a half is held by a thread from his palm while it gets up
  const shieldAir = (pen, e, z) => {
    const A = e.flung; if (!A) return;
    if ((A.st === 'out' || A.st === 'back') && A.u) for (let i = 9; i > 1; i--) { const a = A.x - A.u.x * i * 1.6, b = A.y - A.u.y * i * 1.6; for (const o of [-1, 0, 1]) pen.put(a - A.u.y * AS * o * 1.5, b + A.u.x / AS * o * 1.5, '█▓▓▒▒░░··'[i - 1], mix([236, 242, 255], [74, 82, 116], i / 9)); }
    if (A.st !== 'home') { const k = (z.t * 14) % (Math.PI * 2); for (let i = 0; i < 4; i++) { const a = k + i * Math.PI / 2; pen.put(A.x + Math.cos(a) * 4.2, A.y + Math.sin(a) * 2.3, '*', [255, 224, 140]); } }
    if (!A.half) return; if (A.st === 'lift' || A.st === 'turn') { const f = { x: e.x + 9, y: e.y - 6 }, n = Math.max(1, Math.round(dist(f, A))); for (let i = 0; i < n; i += 2) { const u = i / n; pen.put(f.x + (A.x - f.x) * u, f.y + (A.y - f.y) * u + Math.sin(u * 8 + z.t * 9) * 0.6, '·', [190, 150, 255]); } }
    drawHalf(pen, { x: Math.round(A.x), y: Math.round(A.y), i: A.half.i + (A.st === 'out' || A.st === 'back' ? Math.floor(z.t * 16) : 0) }, true, A.st === 'lift' ? z.t : 0);
  };

  // ================================================================ hot wax
  const C = L.candles(R0), WH = L.WHEEL, TAU = Math.PI * 2, turn = (x, y) => ((Math.atan2((y - R0.y) / WH.ry, (x - R0.x) / WH.rx) + TAU) % TAU) / TAU * 20;   // which candle's part of the room that is, 0 to 20
  // the floor behind each candle, from the rim of the wheel to the wall: worked out once
  let FAN = null; const fan = (z) => { if (FAN) return FAN; FAN = C.map(() => []); for (let y = 0; y < R0.h; y++) for (let x = 0; x < R0.w; x++) if (B.inside(x, y) && !z.tileSolid(x, y) && Math.hypot((x - R0.x) / WH.rx, (y - R0.y) / WH.ry) >= 1.12) FAN[Math.floor(turn(x, y)) % 20].push({ x, y }); return FAN; };
  function boil(e, z) {   // it starts on the far side of the wheel from you
    const p = z.player; e.boiling = { t: 0, side: Math.random() < 0.5 ? 1 : -1, first: Math.floor(turn(p.x, p.y) + 10) % 20, next: 0 };
    B.pose(e, 'cast'); B.act(e, 'wax', () => { if (e.act.t > 0.8) { B.pose(e, 'stand'); B.idle(e, 0.3); } });
  }
  function burnt(e, z) {   // however much of it is about, one burn in 0.9 s
    const p = z.player; if (z.t < (z._waxed || 0)) return; z._waxed = z.t + 0.9; B.say('the wax burns you', RL.hurt(z, { raw: B.TR('light') * e.mulA * L.heft(e), name: 'hot wax', by: e, heavy: false, hazard: true })); fx.bits(z, p.x, p.y, { n: 10, glyphs: '°o.', colors: ['#fff4d8', '#ffc070'], speed: 14, life: 0.5, up: 8 });
  }
  function dripping(e, z, dt) {   // D.t and the tells go by the time he and his marks go by (the hourglass, a stun), not z.t
    const D = e.boiling, on = (w) => !z.dying && w.at.has(z.player.y * z.w + z.player.x);
    // his carpet and his shield can throw you on to it: then it waits GRACE seconds, or both would land on one frame
    if (z._hpWas - G.state.hp > G.stats().maxHp * 0.1) z._waxed = Math.max(z._waxed || 0, z.t + X.GRACE); z._hpWas = G.state.hp;
    if (e.stage === 3) { for (const q of z._waxTells) { const i = z.telegraphs.indexOf(q.tg); if (i >= 0) z.telegraphs.splice(i, 1); } z._waxTells = []; z._wax = []; z._prints = []; e.boiling = null; return; }
    z._waxTells = z._waxTells.filter((q) => z.telegraphs.includes(q.tg)); if (D) D.t += dt;
    while (D && D.next < 20 && D.t > D.next * X.LAP / 20) {
      const i = (D.first + D.side * D.next + 400) % 20, cells = fan(z)[i], q = { i, cells }; D.next++; z._waxTells.push(q);
      q.tg = z.telegraph(cells, X.TELL, () => { const w = { i, t: z.t, cells, at: new Set(cells.map((c) => c.y * z.w + c.x)) }; z._wax = z._wax.filter((o) => o.i !== i).concat(w); if (on(w)) burnt(e, z); }, B.MARK, { style: 'shadow', full: true });
    }
    if (D && D.next >= 20) e.boiling = null;
    for (const w of z._wax) if (z.t - w.t < X.HOT && on(w)) burnt(e, z);
    z._wax = z._wax.filter((w) => z.t - w.t < X.STAYS); z._prints = z._prints.filter((q) => z._wax.includes(q.w));
  }
  // Below his hem: a print for every STRIDE columns he goes, left and right by turns; a pair where he comes up, or where new wax has covered the last ones; and
  // another beside them every SHIFT seconds that he stands there, up to six, so that wherever he has stood on wax the floor under him is trodden
  function walks(e, z) {
    if (e.gone) { e.trod = null; return; } const t = e.trod || (e.trod = { x: e.fx, y: e.fy, foot: 1, t: z.t }), put = (x, y) => { const w = z._wax.find((o) => o.at.has(y * z.w + x)); if (!w || z.t - w.t < 0.2 || z._prints.some((q) => q.y === y && Math.abs(q.x - x) < 2)) return false; z._prints.push({ x, y, w, t: z.t }); return true; };
    const under = z._prints.filter((q) => Math.abs(q.x - e.x) < 10 && Math.abs(q.y - e.y - 3) < 3).length, far = dist({ x: e.fx, y: e.fy }, t);
    if (!under) { put(e.x - 4, e.y + 3); put(e.x + 4, e.y + 3); } else if (far >= X.STRIDE) put(e.x + t.foot * 4, e.y + 3); else if (z.t - t.t > X.SHIFT && under < 6) put(e.x + t.foot * (3 + Math.floor(Math.random() * 7)), e.y + 3 + Math.floor(Math.random() * 3)); else return;
    t.foot = -t.foot; t.x = e.fx; t.y = e.fy; t.t = z.t;
  }
  // He walks round the wheel and not over it, so that his feet are on waxed floor; the other way when you or a copy are near and he'd be coming nearer. He stands
  // still rather than cross it. Too far up the room for you to see him, he comes straight down it; out of sight in any other way he comes towards you; and off the wheel he goes by the nearest side: all of that quicker
  function round(e, z, dt) {
    const p = z.player, a = Math.atan2((e.y - R0.y) / WH.ry, (e.x - R0.x) / WH.rx), up = p.y - B.reach() + 3; if (e.fy < up - 1) {
      // you're a long way down the room and he'd be off the top of the view: down to you, and round the wheel rather than over it, where there's no wax to tread in
      const over = Math.abs(e.fx - R0.x) < WH.rx * 1.4 && e.fy + 3 < R0.y + WH.ry * 1.12, side = e.fx === R0.x ? e.way || 1 : Math.sign(e.fx - R0.x);
      return void (over ? B.glide(e, z, R0.x + side * WH.rx * 1.5, Math.max(e.fy, Math.min(up, R0.y)), 20, dt) : B.glide(e, z, e.fx + Math.sign(p.x - e.x), p.y, 20, dt));
    } e.unseen = z._sees ? 0 : (e.unseen || 0) + dt; if (e.unseen > 1.2) return void B.glide(e, z, p.x, p.y, 20, dt);
    const late = Math.hypot((e.fx - R0.x) / WH.rx, (e.fy + 3 - R0.y) / WH.ry) < 1.25;
    const to = (way) => { for (let s = 0.35; s < Math.PI; s += 0.15) { const q = { x: R0.x + Math.cos(a + way * s) * WH.rx * 1.6, y: R0.y + Math.sin(a + way * s) * WH.ry * 1.6 - 1, s }; if (q.y >= up) return q; } return { x: e.fx, y: e.fy, s: 9 }; };
    const both = [1, -1].map((w) => ({ w, q: to(w) })), near = (o, n, q) => dist(e, o) < n && dist(q, o) < dist(e, o), free = both.filter(({ q }) => q.s < 1.3 && !near(p, 30, q) && !e.copies.some((c) => !c.off && near(c, 27, q)));
    e.way = e.way || (Math.random() < 0.5 ? 1 : -1); const go = late ? both.sort((m, n) => m.q.s - n.q.s || (m.w === e.way ? -1 : 1))[0] : free.find((m) => m.w === e.way) || free[0]; if (!go) return; e.way = go.w; B.glide(e, z, go.q.x, go.q.y, late ? 20 : B.N.DRIFT, dt);
  }
  // his copies go to and fro where they stand, about as slowly as he does, so that moving doesn't tell him from them
  function wander(e, z, dt) { for (const c of e.copies) if (!c.off && !c.dead) { const h = c.home || { x: c.x, y: c.y }, a = z.t * 0.55 + h.x; B.glide(c, z, h.x + Math.sin(a) * 8, h.y + Math.cos(a * 0.7) * 1.6, B.N.DRIFT, dt); } }

  const waxFloor = (e, z) => fx.add(z, { life: 1e9, still: true, layer: 'ground', clearOf: true, until: () => !z.entities.includes(e), draw(pen) {
    for (const w of z._wax) { const age = z.t - w.t, hot = Math.max(0, 1 - age / X.HOT), k = Math.min(1, (X.STAYS - age) / 2.5); for (const c of w.cells) { const n = soft(c.x * 0.22, c.y * 0.42) * 0.7 + hash(c.x, c.y, 5) * 0.3; if (n < 0.13 || n * 0.9 > k + 0.15) continue; const h = hash(c.x, c.y, 8); pen.put(c.x, c.y, hot > 0.1 ? (h < 0.3 ? '●' : h < 0.55 ? '°' : ' ') : h < 0.05 ? '°' : h < 0.09 ? '.' : ' ', hot > 0.1 ? [255, 246, 214] : [232, 222, 200]); pen.mix(c.x, c.y, mix([206, 194, 170], [255, 214, 130], hot), 0.5 + 0.12 * n + 0.3 * hot, true); } }
    for (const q of z._prints) for (const [i, j, g] of [[-1, -2, '▖'], [0, -2, '▖'], [1, -2, '▖'], [-1, -1, '█'], [0, -1, '█'], [1, -1, '█'], [-1, 0, '▝'], [0, 0, '█'], [1, 0, '▘']]) pen.put(q.x + i, q.y + j, g, [26, 16, 24]);
  } });
  const waxAir = (pen, e, z) => {
    for (const q of z._waxTells) {   // the candle swells and burns high; then what was in it goes over the floor behind it, in lumps
      const k = q.tg.t / X.TELL, c = C[q.i]; if (k > 1.02) continue; const h = Math.round(1 + 3 * Math.min(1, k * 1.5)); for (let j = 0; j <= h; j++) for (let i = -1; i <= 1; i++) if (j < h || !i) pen.put(c.x + i, c.y - j, j === h ? '▲' : i ? '▓' : '█', j === h ? [255, 250, 220] : mix([214, 198, 166], [255, 236, 190], j / h)); for (let i = -5; i <= 5; i++) for (let j = -3; j <= 2; j++) { const r = Math.hypot(i, j * AS) / 7; if (r < 1) pen.glow(c.x + i, c.y - 2 + j, [255, 190, 110], 0.5 * k * (1 - r)); }
      const u = (k - 1 + X.FLY / X.TELL) / (X.FLY / X.TELL); if (u <= 0 || u > 1 || !q.cells.length) continue; for (let n = 0; n < 16; n++) { const t = q.cells[Math.floor(hash(n, q.i, 4) * q.cells.length)]; for (let b = 0; b < 3; b++) { const v = Math.max(0, u - b * 0.05), x = c.x + (t.x - c.x) * v, y = c.y - 3 + (t.y - c.y + 3) * v - Math.sin(v * Math.PI) * 7; pen.put(x, y, b ? '•' : '●', b ? [230, 200, 150] : [255, 244, 210]); } }
    }
    // the copies' shields: as many as he has, and theirs never leave the ring
    if (e.stage === 1) for (const c of e.copies) if (!c.off && !c.dead) for (const s of e.sh) { const a = z.t * 0.9 + (c.home ? c.home.x : 0) + s.i * Math.PI / 3; L.drawShield(pen, Math.round(c.x + Math.cos(a) * 15), Math.round(c.y - 5 + Math.sin(a) * 7.5)); }
  };

  // from the fourth rematch on he has a carpet and two flames to use as well, and a shield is one of four such things
  const later = (e) => { if (e.fight.wins >= 4) for (const m of e.moves) if (m.shield) m.every *= S.LATER; };
  L.ROUNDS[1] = { name: 'a third one of him, and he throws a shield', setup: (e) => {
    e.more = true; e.shards = [];
    e.moves.push({ name: 'the thrown shield', stages: [1], shield: true, needs: 'flame', first: -0.2, every: 6.5, can: (q, z) => !q.flung && !q.falling && q.sh.some((s) => s.home) && dist(q, z.player) > S.NEAR, go: (q, z) => { const p = z.player, s = q.sh.filter((o) => o.home).sort((a, b) => dist(a, p) - dist(b, p))[0]; fling(q, z, s, null); } });
    e.moves.push({ name: 'half a shield', stages: [2], shield: true, needs: 'flame', first: 0, every: 7, can: (q, z) => !q.flung && !q.falling && halves(q, z).length > 0, go: (q, z) => fling(q, z, null, halves(q, z)[0]) });
    e.onBegin.push((q, z) => { later(q); q.ring = q.sh.slice(); z._grooves = []; floor(q, z); }); e.each.push((q, z, dt) => { flying(q, z, dt); keep(q, z); if (q.shards.fell && (!q.falling || z._fall.phase === 'race')) strew(q, z);   /* as soon as there's a floor again */ }); e.draws.push(shieldAir);
    (e.onFall = e.onFall || []).push((q) => { q.shards.fell = true; });
  } };
  L.ROUNDS[2] = { name: 'flames you can\'t tell apart, and hot wax', setup: (e) => {
    e.more = e.alike = true; e.path = round;
    e.moves.push({ name: 'hot wax', light: true, stages: [1, 2], first: -0.3, every: 18, can: (q) => !q.boiling && !q.falling, go: boil });
    e.onBegin.push((q, z) => { z._wax = []; z._prints = []; z._waxTells = []; waxFloor(q, z); }); e.each.push((q, z, dt) => { dripping(q, z, dt); walks(q, z); if (q.stage === 1) wander(q, z, dt); }); e.draws.push(waxAir);
  } };
})();
