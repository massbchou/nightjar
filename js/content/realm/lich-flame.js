// The lich called back, rematches 4 and 5 (docs/wiki/78-lich-extension.md section 3): the rug, the split flame, the flame that starts with you, falling sceptres.
//
// WHO HAS WHICH FLAME. There may be two big flames (f.big) in z.flames. e.two says so, and both are 'on' him when he has both; e.flame is always one he holds.
//   z.big: the one he's concerned with. With neither in hand it is the one he goes after, and may change between his acts (choose()).
//   Two become one again: when he has held both for a moment after SPLIT seconds; when they lie side by side; and at once in the last stage, when he
//   goes down, and while the wheel falls (oneFlame). Everything that ends a fight or starts its last stage may count on there being one.
// f.long: the one in your lantern is the one that burns down (L.flame.take). Nothing hurts you while you hold it. The ordinary four seconds of a flame you
//   caught are not that, and a blow knocks those out of you as ever.
// Two states of a flame are ours: 'leap' (out of his crown and through the air to you) and 'join' (across the floor to the other one).
(function () {
  const G = window.G, W = G.world, L = G.lich, RL = G.realm, F = L.flame, B = L.fight, FX = L.fx, fx = W.fx, AS = W.CELL_ASPECT, { dist, unit } = L, { act, idle, pose, say, inside, solidAt, clampIn } = B;
  const N = L.FL = {
    OUT: 0.6, LIE: 0.5, HAUL: 90, WIDE: 6.5, NEARRUG: 22, FARRUG: 80, OPEN: 0.45,                  // the carpet: rolls out, lies there, comes back at so many columns a second. OPEN: from running into him to his hand
    PART: 0.9, SPLIT: 8, LONGEST: 22, SIDE: 7, CALLAFTER: 0.6, KEEP: 3.5, KEEPPARKED: 1.5,          // two flames: how long he sits on the last one while the other is on its way back, and while it can't come
    FIRST: 8, HOLD: 6, BLOW: 2, SINGE: 0.5, LEAN: 1, LEAP: 0.6, RUSH: 2.8, RUSHFAR: 24,             // in your lantern: seconds, and what a blow or a hot floor burns away of them. RUSH: between his runs at you
    RODS: 6, RODMAX: 8, FALL: 1, APART: 0.24, STAND: 13, REFILL: 4, TRIP: 1.1 };                     // sceptres
  const bigs = (z) => F.list(z).filter((f) => f.big), RED = [150, 40, 54], DARK = [96, 22, 36], GOLD = [226, 180, 92], VIO = [182, 132, 255];
  const his = (e) => !e.falling && !e.gone;
  const calmly = (e) => e.act && !['throw', 'shield', 'call'].includes(e.act.name);

  // ================================================================ the rug
  // A carpet rolls out from under his robe, over you and past you; it lies there; he hauls it in with everything on it. If that's you, you run
  // into him: what he holds is knocked off him and his shields are thrown wide, and then you are standing beside him, and his hand is next.
  const onRug = (r, x, y) => { const dx = x - r.o.x, dy = (y - r.o.y) * AS, a = dx * r.u.x + dy * r.u.y * AS, b = dx * r.u.y * AS - dy * r.u.x; return a >= 0 && a <= r.len && Math.abs(b) <= N.WIDE ? { a, b } : null; };
  const reachTo = (z, o, u, far) => { let n = 0; while (n < far && inside(o.x + u.x * n, o.y + u.y * n) && !solidAt(z, o.x + u.x * n, o.y + u.y * n)) n++; return n; };
  const rugMay = (e, z) => { const p = z.player, o = { x: e.x, y: e.y }, d = dist(p, o); return his(e) && !RL.carried(z) && d > N.NEARRUG && d < N.FARRUG && !bigs(z).some((f) => ['fly', 'call', 'leap', 'join'].includes(f.st)) && reachTo(z, o, unit(p.x - o.x, p.y - o.y), d) >= d - 1; };
  function rug(e, z) {
    const p = z.player, o = { x: e.x, y: e.y }, u = unit(p.x - o.x, p.y - o.y), d = dist(p, o), r = e.rug = { o, u, len: reachTo(z, o, u, d + 18), st: 'out', t0: z.t, cells: [] };
    for (let y = Math.floor(o.y - r.len / AS) - 4; y <= o.y + r.len / AS + 4; y++) for (let x = Math.floor(o.x - r.len) - 6; x <= o.x + r.len + 6; x++) { const q = onRug(r, x, y); if (q && inside(x, y) && !solidAt(z, x, y)) r.cells.push({ x, y, a: q.a, b: q.b }); }
    pose(e, 'cast'); e.line = null; let rode = null;
    act(e, 'rug', () => {
      const t = e.act.t;
      if (r.st === 'out' && t >= N.OUT) { r.st = 'lie'; r.t0 = z.t; pose(e, 'palm'); }
      if (r.st === 'lie' && t >= N.OUT + N.LIE) {
        r.st = 'haul'; r.h0 = t; r.k = 0; r.secs = Math.max(0.4, r.len / N.HAUL); fx.shake(z, 5, 0.3); const on = onRug(r, p.x, p.y);
        if (on && !RL.carried(z) && !z.dying) { const c = clampIn(o.x + u.x * 10, o.y + u.y * 10); rode = { d: on.a }; if (!RL.carry(z, { path: [[p.x, p.y], [c.x, c.y]], secs: r.secs, over: false, ease: (k) => k * k * (3 - 2 * k), thud: false, onEnd: (zz, short) => { if (!short) rode.there = true; } })) rode = null; else { say('the rug has you'); W.logOnce('lich:rug', 'The lich pulls in the carpet, and you slide across the room on it.', 'c-bad'); } }
        for (const f of bigs(z)) if (['lie', 'roll'].includes(f.st) && onRug(r, f.x, f.y)) { F.call(f, e); say('the rug brings the flame'); }
        for (const q of rods(z)) if (onRug(r, q.x, q.y)) fall(q, z);
      }
      if (r.st === 'haul') r.k = (t - r.h0) / r.secs;   // his own time, which the hourglass slows as it does your ride
      if (r.st === 'haul' && r.k >= 1) { if (rode && !rode.there && RL.carried(z) && t - r.h0 < r.secs + 0.5) return; r.st = 'heap'; r.t0 = z.t; if (rode && rode.there && dist(p, e) < 24) crash(e, z, u); else { pose(e, 'stand'); idle(e, 0.5); } }
    });
  }
  function crash(e, z, u) {   // you, into his legs
    const at = { x: e.x, y: e.y - 4 }; let i = 0; for (const f of bigs(z)) if (f.st === 'on' && f.e === e) { const a = i++ ? -0.9 : 0.5, v = { x: -u.x * Math.cos(a) + u.y * AS * Math.sin(a), y: (-u.y * AS * Math.cos(a) - u.x * Math.sin(a)) / AS }; f.side = 0; F.knock(f, v.x || 0.01, v.y || 0.01, 66); f.no = 0.8; }
    e.sh.forEach((s, k) => { const a = k / 6 * Math.PI * 2 + 0.4; s.home = false; s.late = z.t + 1.3 + k * 0.35; s.x = e.x + Math.cos(a) * 25; s.y = e.y - 4 + Math.sin(a) * 11; });
    fx.wave(z, at.x, at.y, { r: 26, t: 0.35, glyphs: '█▓▒', color: '#e0808c' }); fx.bits(z, e.x + u.x * 7, e.y + u.y * 7, { n: 36, glyphs: '▪▬▟▙\'', colors: ['#96283a', '#e2b45c', '#4a3470', '#d6e0fa'], speed: 40, life: 0.8, up: 12, w: 5 }); fx.shake(z, 8, 0.35); say('the rug: you run into him,', i, 'knocked off');
    RL.hurt(z, { raw: B.TR('light') * e.mulA * L.heft(e), name: 'his carpet', by: e, heavy: false });
    e.plan = null; e.hasF = null; pose(e, 'stoop'); act(e, 'bumped', () => { if (e.act.t < N.OPEN) return; B.hand(e, z); });
  }
  const CARPET = (c) => { const b = Math.abs(c.b), a = c.a; if (b > N.WIDE - 1.1) return ['▪', GOLD, [120, 74, 38]]; if (b > N.WIDE - 2.2) return [' ', RED, DARK]; const m = Math.abs((a % 12) - 6) + b * 1.5; return m < 1.6 ? ['◆', GOLD, RED] : m > 4 && m < 5.2 ? ['∙', GOLD, RED] : [' ', GOLD, RED]; };
  function drawRug(pen, e, z) {
    const r = e.rug; if (!r) return; const t = z.t - r.t0; if (r.st === 'heap' && t > 3.5) { e.rug = null; return; }
    let far = r.len, k = 0; if (r.st === 'out') far = r.len * Math.min(1, t / N.OUT); if (r.st === 'haul') { k = Math.min(1, r.k); far = 11 + (r.len - 11) * (1 - k * k * (3 - 2 * k)); } if (r.st === 'heap') { far = 11 * Math.min(1, (3.5 - t) * 1.5); k = 1; }
    const pull = r.st === 'lie' ? Math.max(0, t / N.LIE - 0.45) / 0.55 : 0;   // it goes taut just before it goes: ripples run along it to him
    for (const c of r.cells) {
      if (c.a > far) { if (r.st === 'haul') pen.glow(c.x, c.y, [120, 90, 70], 0.12); continue; } const [g, ink, bg] = CARPET(c), roll = r.st === 'out' && far < r.len && c.a > far - 3.2; let l = 1;
      if (roll) { const u = (far - c.a) / 3.2; pen.put(c.x, c.y, u < 0.35 ? '█' : u < 0.7 ? '▓' : '▒', [236 - 90 * u, 120 - 50 * u, 120 - 50 * u], [60, 14, 24]); continue; }
      if (r.st === 'haul' || r.st === 'heap') { const w = Math.sin(c.a * (0.55 + 0.9 * k) + (r.st === 'haul' ? t * 26 : 0) + c.b * 0.16); l = 0.92 + 0.38 * w; if (w > 0.72) { pen.put(c.x, c.y, '▀', [240, 130, 130], fx.fade(bg, 0.8)); continue; } }
      else if (pull) l = 1 + 0.45 * pull * Math.sin(c.a * 0.5 + t * 34);
      pen.put(c.x, c.y, g, fx.fade(ink, Math.min(1.1, l)), fx.fade(bg, l)); if (c.a > far - 1.6 && r.st !== 'out') pen.put(c.x, c.y, '≡', GOLD, DARK);
    }
    if (r.st === 'haul' && RL.carried(z)) { const p = RL.drawnAt(z); for (let i = -4; i <= 4; i++) for (let j = 0; j < 2; j++) if (Math.abs(i) > 0) pen.put(p.x + i - r.u.x * 3, p.y + j, '~', [250, 170, 160], RED); }
  }

  // ================================================================ two flames
  function split(e, z) {
    const f = z.big; pose(e, 'cast'); say('his flame splits'); W.logOnce('lich:split', 'The lich\'s flame splits into two.', 'c-magic');
    const g = F.add(z, { x: f.x, y: f.y, big: true, raw: f.raw, by: e }); g.onRest = f.onRest; g.onWall = f.onWall; F.give(g, e); pose(e, 'cast'); f.side = g.side = 0; f.way = -1; g.way = 1; e.split = z.t; e.two = true; e.alone = 0;
    act(e, 'split', () => { if (e.act.t < N.PART) return; for (const q of [f, g]) FX.sparks(z, q.x, q.y - 2, 16); fx.wave(z, e.x, e.y - 12, { r: 24, t: 0.4, glyphs: '░·', color: '#d8b8ff' }); pose(e, 'stand'); idle(e, 0.2); e.next = Math.min(e.next, 0.6); });
  }
  function merge(e, z, keep, go) {
    fx.wave(z, keep.x, keep.y, { r: 16, t: 0.35, glyphs: '▓▒░', color: '#d8b8ff' }); FX.sparks(z, keep.x, keep.y - 1, 26); F.out(go, true); if (z.big !== keep) { z.big = keep; e.plan = null; } e.two = bigs(z).length > 1; say('one flame again'); W.logOnce('lich:join', 'The two flames run together, and there\'s only one again.', 'c-magic');
  }
  // now, whatever is going on: the last stage has one light in it, and so has the end. Yours stays yours; else the one nearest to being had
  const KEEPS = ['you', 'on', 'lie', 'roll', 'fly', 'call', 'leap', 'join', 'beetle', 'away'];
  function oneFlame(e, z) {
    const q = bigs(z).sort((a, b) => KEEPS.indexOf(a.st) - KEEPS.indexOf(b.st)); if (q.length < 2) return; const keep = q[0];
    for (const go of q.slice(1)) { const s = { x: go.x, y: go.y }; fx.add(z, { life: 0.45, layer: 'air', draw(pen, t, k) { for (let i = 0; i < 12; i++) { const u = Math.max(0, Math.min(1, k * 1.5 - i * 0.045)); pen.put(s.x + (keep.x - s.x) * u, s.y + (keep.y - s.y) * u, '█▓▓▒▒░░··'[i] || '·', fx.mix([240, 220, 255], [90, 40, 170], i / 12)); } } }); merge(e, z, keep, go); }
  }
  // with neither of them, he goes after the one he can get: not the one in the air, and one that's parked or out of a window last
  const RANK = { lie: 0, roll: 0, on: 1, you: 2, beetle: 3, fly: 4, call: 4, leap: 4, join: 4, away: 5 };
  function choose(e, z) { const q = bigs(z).sort((a, b) => RANK[a.st] - RANK[b.st] || dist(a, e) - dist(b, e))[0]; if (q && q !== z.big) { z.big = q; e.plan = null; } }
  function twoFlames(e, z, dt) {
    const Q = bigs(z), had = Q.filter((f) => f.st === 'on' && f.e === e), other = Q.find((f) => !had.includes(f)), free = !e.act && !(e.wait > 0) && !e.gone, old = z.t - e.split;
    if (!had.length) { e.alone = 0; if (!e.act) choose(e, z); return; }
    if (had.length === 2) { e.alone = 0; if (free && old > N.SPLIT) join(e, z, had); return; }
    // one of them is out. He's safe with the other and knows it: he sits on it while the first can still be called home, and throws it when it can't.
    // Every second time he throws one straight after the other, so somebody who only steps aside gets at him too
    if (!e.alone && other.from === e && ++e.pairs % 2 === 0) e.both = true; else if (!e.alone) e.both = false; e.alone += dt;
    if (e.both) { e.next = Math.min(e.next, 0.1); if (free) return; } else if (e.alone < (['beetle', 'away', 'you'].includes(other.st) ? N.KEEPPARKED : N.KEEP)) e.next = Math.max(e.next, 0.35);
    if (free && (['lie'].includes(other.st) && other.t > N.CALLAFTER || other.st === 'on' && other.t > 4)) { pose(e, 'palm'); act(e, 'fetch', () => { if (e.act.t < 0.65) return; if (['lie', 'roll', 'on'].includes(other.st) && other.e !== e) { F.call(other, e); say('calls the other one'); } pose(e, 'stand'); idle(e, 0.2); }); }
  }
  function join(e, z, q) { pose(e, 'cast'); act(e, 'join', () => { const t = e.act.t; for (const f of q) f.side = f.way * N.SIDE * Math.max(0, 1 - t / 0.6); if (t < 0.6) return; if (q.every((f) => f.st === 'on' && f.e === e)) merge(e, z, q[0], q[1]); pose(e, 'stand'); idle(e, 0.3); }); }

  // ================================================================ the flame that is with you
  F.take = (f, secs) => { F.catch(f); f.long = true; f.whole = f.left = secs; f.side = 0; };
  const goesHome = (f, e, z) => { F.call(f, e); f.long = false; FX.sparks(z, f.x, f.y, 24); say('burnt down, and home'); W.logOnce('lich:burntdown', 'The flame in your lantern burns right down, and what\'s left of it goes back to the lich.', 'c-bad'); };
  function leap(e, z) {   // it leans to you, streaming; he puts a hand up for it; and it's gone out of the crown
    const f = z.big; pose(e, 'cast'); act(e, 'leap', () => {
      const t = e.act.t, p = z.player; if (!L.has(e)) { e.pull = null; pose(e, 'stand'); return idle(e); } e.pull = { k: Math.min(1, t / N.LEAN) }; if (t < N.LEAN) return; e.pull = null;
      f.s = { x: f.x, y: f.y }; F.drop(f); f.st = 'leap'; f.t = 0; f.trail = []; FX.sparks(z, f.x, f.y, 24, Math.atan2((p.y - f.y) * AS, p.x - f.x)); fx.shake(z, 3, 0.2); say('the flame leaps to you'); W.logOnce('lich:leap', 'The flame jumps out of the lich\'s crown and into your lantern.', 'c-magic'); pose(e, 'palm'); idle(e, 0.9);
    });
  }
  // what he does about it: he comes along the floor at you, in fire, and comes up with his hand out. His shields are left behind
  function wantsIt(e, z) {
    const f = F.yours(z), p = z.player; if (!f || !f.long || e.act || e.wait > 0 || e.gone || z.t < (e.nRush || 0) || dist(p, e) < N.RUSHFAR) return;
    e.nRush = z.t + N.RUSH; const u = unit(e.x - p.x, e.y - p.y); say('comes for it'); B.line(e, z, clampIn(p.x + u.x * 9, p.y + u.y * 9), () => { if (F.yours(z)) B.hand(e, z); else { pose(e, 'stand'); idle(e, 0.2); } });
  }
  G.on('playerHurt', (info) => {
    const z = W.zone, f = z && z.big && F.yours(z); if (!f || !f.long || !(info.amount > 0)) return; info.amount = 0; const e = info.by, p = z.player;
    if (info.hit && e && e.enemy === 'lich' && e.arm) { F.give(f, e); f.long = false; e.next = Math.max(e.next, 1); FX.sparks(z, p.x, p.y, 26); fx.shake(z, 5, 0.25); say('takes it back out of your hands'); W.logOnce('lich:taken', 'The lich puts his hand in your lantern and takes his flame back.', 'c-bad'); return; }
    f.left -= info.hit ? N.BLOW : N.SINGE; FX.ward(z, p.x, p.y - 1); if (info.hit) { fx.bits(z, p.x, p.y - 3, { n: 14, glyphs: '˄\'*', colors: ['#d8b8ff', '#9a5af0'], speed: 26, life: 0.6, up: 10 }); fx.shake(z, 3, 0.15); }
  });
  function drawHeld(pen, z) {
    for (const f of F.list(z)) {
      if (f.long && f.st === 'you') {   // it shrinks as it burns, and so does the round of light you're standing in
        const k = Math.max(0, f.left / f.whole), x = Math.round(f.x), y = Math.round(f.y), R = 5 + 7 * k, low = k < 0.3 && Math.floor(z.t * 7) % 2 && !fx.calm();
        FX.flameAt(pen, x, y - 1, z.t, k > 0.45 ? 2 : 1, { out: k > 0.45 ? (1 - k) * 0.5 : (0.45 - k) * 0.8 }); const n = 28; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 - Math.PI / 2, on = i / n < k; pen.put(x + Math.cos(a) * R, y - 1 + Math.sin(a) * R / AS, on ? '●' : '·', on ? (low ? [255, 150, 130] : [226, 200, 255]) : [96, 78, 130]); }
        for (let j = -7; j <= 7; j++) for (let i = -13; i <= 13; i++) { const d = Math.hypot(i, j * AS) / R; if (d < 1) pen.glow(x + i, y - 1 + j, VIO, 0.22 * (1 - d) + 0.05); }
      }
      if (f.st === 'leap') FX.flameAt(pen, Math.round(f.x), Math.round(f.y), z.t, 2);
      if (f.st === 'leap' || f.st === 'join') f.trail.forEach(([a, b], i) => { if (!i) return; const w = i < 4 ? 1 : 0; for (let j = -w; j <= w; j++) pen.put(a + j, b, '█▓▓▒▒░░·'[i - 1] || '·', fx.mix([230, 196, 255], [60, 24, 120], i / 9)); pen.glow(a, b, [150, 90, 255], 0.4 * (1 - i / 9)); });
    }
  }
  function drawPull(pen, e, z) {
    if (!e.pull || !e.flame) return; const p = z.player, f = e.flame, k = e.pull.k, dx = p.x - f.x, dy = p.y - f.y, n = Math.max(1, Math.round(Math.hypot(dx, dy * AS)));
    for (let i = 3; i < n * (0.25 + 0.75 * k); i++) { const u = i / n, w = Math.sin(u * 14 - z.t * 16) * 1.4 * (1 - u) * k; if ((i - Math.floor(z.t * 40)) % 3 === 0) continue; for (const o of i < n * 0.55 * k ? [-1, 0, 1] : [0]) pen.put(f.x + dx * u + (Math.abs(dy) * AS > Math.abs(dx) ? o * 1 : 0), f.y + dy * u + w + (Math.abs(dy) * AS > Math.abs(dx) ? 0 : o * 0.6), o ? '░' : i < 9 * k ? '▓' : i < 18 * k ? '▒' : '~', fx.mix([236, 214, 255], [110, 60, 200], u)); pen.glow(f.x + dx * u, f.y + dy * u + w, [160, 90, 255], 0.35 * k); }
  }

  // ================================================================ sceptres out of the niches
  const rods = (z) => z.entities.filter((q) => q.kind === 'lichrod' && !q.dead), NICHE = L.NICHES;
  function sceptres(e, z) {
    const p = z.player, ready = NICHE.map((q, i) => i).filter((i) => z.t > (e.rodAt[i] || 0) && !rods(z).some((q) => q.slot === i)).sort(() => Math.random() - 0.5), n = Math.min(ready.length, N.RODS + Math.floor(Math.max(0, e.fight.wins - 5) / 5), N.RODMAX), spots = [];
    pose(e, 'cast'); say('sceptres,', n); act(e, 'sceptres', () => { if (e.act.t > 0.6) { pose(e, L.has(e) ? 'stand' : 'palm'); idle(e, 0.3); } });
    // one after another: at you, where you're going, between you and him, and then again at you and ahead of you by turns, so that they come down along the way you
    // run. Where there's one already, somewhere near
    const where = (j) => (j === 2 ? { x: p.x + (e.x - p.x) * 0.45, y: p.y + (e.y - p.y) * 0.45 } : j === 0 || (j > 2 && j & 1) ? { x: p.x, y: p.y } : { x: p.x + e.goes.x * N.FALL, y: p.y + e.goes.y * N.FALL }), about = () => { const a = Math.random() * Math.PI * 2, r = 13 + Math.random() * 14; return { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r / AS }; };
    for (let j = 0; j < n; j++) { const i = ready[j]; e.rodAt[i] = Infinity; L.after(z, j * N.APART, () => { if (e.dead || e.down || e.falling || e.stage === 3) { e.rodAt[i] = 0; return; } let c = null; for (let k = 0; k < 14; k++) { const q = k < 1 ? where(j) : about(), a = clampIn(q.x, q.y); if (!solidAt(z, a.x, a.y) && spots.concat(rods(z)).every((s) => dist(s, a) > 7)) { c = a; break; } } if (!c) { e.rodAt[i] = z.t + N.REFILL; return; } spots.push(c); drop(e, z, i, c); }); }
  }
  function drop(e, z, i, c) {
    const q = NICHE[i], s = { x: q.x, y: q.y - 4 }; fx.bits(z, s.x, s.y, { n: 8, glyphs: '\'*·', colors: ['#ffd870', '#fff4c8'], speed: 14, life: 0.4 });
    fx.add(z, { life: N.FALL, layer: 'air', draw(pen, t, k) {   // up out of the niche end over end, and down point first with its shadow under it
      const u = Math.min(1, k * 1.05), x = s.x + (c.x - s.x) * u, h = Math.sin(Math.min(1, u) * Math.PI) * 9 + 5 * u * (1 - u), y = s.y + (c.y - 2 - s.y) * u - h, spin = k > 0.6 ? 0 : k * 16, vx = Math.sin(spin), vy = Math.cos(spin);
      for (let a = -3; a <= 3; a++) pen.put(x + vx * a * 1.6, y + vy * a, a === -3 ? '◆' : Math.abs(vx) > 0.7 ? '━' : '┃', a === -3 ? [220, 170, 255] : [255, 220, 120], [70, 48, 20]); for (let a = -2; a <= 2; a++) pen.mix(c.x + a * (0.6 + k), c.y, [0, 0, 0], 0.25 + 0.4 * k);
    } });
    RL.blow(z, { cells: RL.disc(c.x, c.y, 12), tell: N.FALL, raw: B.TR('light') * e.mulA * L.heft(e), name: 'a falling sceptre', by: e, heavy: false, keep: true, color: B.MARK, group: 'sceptres', knock: 1, until: () => !!(e.falling || e.down || e.stage === 3), onLand: () => stand(z, c.x, c.y, i) });
    L.after(z, N.FALL + 0.3, () => { if (e.rodAt[i] === Infinity && !rods(z).some((r) => r.slot === i)) e.rodAt[i] = z.t + N.REFILL; });   // called off on its way
  }
  function stand(z, x, y, i) {
    const p = z.player; if (z.blocked(x, y) || (p.x === x && p.y === y)) { const c = [[2, 0], [-2, 0], [0, 1], [0, -1], [3, 1], [-3, 1]].map(([a, b]) => ({ x: x + a, y: y + b })).find((q) => inside(q.x, q.y) && !z.blocked(q.x, q.y) && (q.x !== p.x || q.y !== p.y)); if (!c) return null; x = c.x; y = c.y; }
    fx.wave(z, x, y, { r: 9, t: 0.28, glyphs: '▓▒·', color: '#ffd870' }); fx.bits(z, x, y, { n: 16, glyphs: '▪▬.,', colors: ['#5e4430', '#8a6a4a', '#ffd870'], speed: 24, life: 0.6, up: 9 }); fx.shake(z, 3, 0.15);
    return z.spawn({ kind: 'lichrod', id: 'lichrod' + i, slot: i, x, y, t0: z.t });
  }
  function fall(q, z, dir) {
    if (q.dead) return; const s = dir || (q.slot & 1 ? 1 : -1), at = { x: q.x, y: q.y }, e = z.entities.find((o) => o.enemy === 'lich'); if (e && e.rodAt) e.rodAt[q.slot] = z.t + N.REFILL; z.remove(q);
    fx.add(z, { life: 1.3, layer: 'ground', draw(pen, t, k) { const a = Math.min(1, t / 0.22) * Math.PI / 2, l = k > 0.7 ? (1 - k) / 0.3 : 1; for (let i = 0; i < 6; i++) pen.put(at.x + s * Math.sin(a) * i * 1.5, at.y - Math.cos(a) * i, i === 5 ? '◆' : a > 0.9 ? '━' : '┃', fx.fade(i === 5 ? [220, 170, 255] : [255, 216, 112], 0.25 + 0.75 * l)); } }); fx.bits(z, at.x, at.y, { n: 9, glyphs: '.,\'', colors: ['#ffd870', '#8a6a4a'], speed: 16, life: 0.5, up: 5 });
  }
  L.rods = { fall, stand, drop, all: rods };
  const ROD = [' ◆ ', '╲┃╱', ' ┃ ', ' ┃ ', ' ▼ '];
  G.registerEntityKind('lichrod', { layer: 3, verb: () => null, defaults: { solid: true, glyph: '┃', color: '#ffd870', sprite: ROD, spriteAnchor: { x: 1, y: 4 }, name: 'a sceptre', desc: 'A gold sceptre, stuck in the floor by its point.' }, init(q) { q.spriteColor = (c) => (c === '◆' ? '#dcaaff' : c === '▼' ? '#b08040' : '#ffd870'); q.light = { radius: 2, color: '#ffd870', intensity: 0.5 }; },
    onTick(q, dt, z) {
      if (z.t - q.t0 > N.STAND) return fall(q, z);
      for (const f of F.list(z)) if ((f.st === 'fly' || f.st === 'call') && !(f.st === 'fly' && f.gone < 3) && Math.abs(f.x - q.x) < 2.2 && f.y > q.y - 4 && f.y < q.y + 1.3) { const { ux, uy } = f; say('a sceptre stops the flame'); f.x = q.x - ux * 2.4; f.y = q.y - uy * 2.4; F.knock(f, -ux || 0.01, -uy + (Math.random() - 0.5) * 0.3, 13); f.home = null; fx.wave(z, q.x, q.y - 2, { r: 10, t: 0.25, glyphs: '*·', color: '#fff0b0' }); return fall(q, z, Math.sign(ux)); }
      const e = z.entities.find((o) => o.enemy === 'lich' && !o.dead); if (!e || e.down) return;
      if (e.act && e.act.name === 'line' && e.gone && e.sink === 1 && dist(e, q) < 3.4) {   // along the floor and into it
        say('trips over a sceptre'); e.gone = false; e.sink = 0; pose(e, 'stoop'); fx.wave(z, e.x, e.y - 2, { r: 18, t: 0.35, glyphs: '▓░', color: '#ffd870' }); fx.bits(z, e.x, e.y - 1, { n: 26, glyphs: '▓^\'', colors: ['#7a4ac0', '#ffd870'], speed: 26, life: 0.7, up: 12, w: 4 }); fx.shake(z, 6, 0.3); fall(q, z, Math.sign(q.x - e.x)); act(e, 'tripped', () => { if (e.act.t > N.TRIP) { pose(e, 'stand'); idle(e, 0.1); } });
      } else if (!e.gone && Math.abs(e.x - q.x) < 6 && q.y > e.y - 3 && q.y <= e.y + 1) fall(q, z, Math.sign(q.x - e.x));   // he walks through it
    } });
  function drawNiches(pen, e, z) { NICHE.forEach((q, i) => { if (z.t < (e.rodAt[i] || 0) || rods(z).some((r) => r.slot === i)) return; for (let j = 0; j < 6; j++) pen.put(q.x + 3, q.y - 6 + j, j ? '┃' : '◆', j ? [214, 172, 84] : [200, 150, 250], [38, 26, 20]); }); }

  // ================================================================ every frame, whatever he's doing (after the flame's own tick)
  const tick = F.tick, draw = F.draw;
  F.tick = (z, dt) => {
    const e = z.big && z.entities.find((q) => q.enemy === 'lich' && !q.dead), up = e && !e.down && !e.ending;
    for (const f of F.list(z)) if (f.long) { if (f.st !== 'you') f.long = false; else if (up && e.stage < 3 && f.left - dt <= 0) goesHome(f, e, z); }
    tick(z, dt); if (!e) return;
    for (const f of bigs(z)) {
      if (f.st === 'leap') { const p = z.player, k = Math.min(1, f.t / N.LEAP); f.x = f.s.x + (p.x - f.s.x) * k; f.y = f.s.y + (p.y - f.s.y) * k - Math.sin(k * Math.PI) * 7; if (k === 1) { if (z.dying || F.yours(z)) { f.st = 'lie'; f.t = 0; } else F.take(f, N.HOLD); e.nRush = z.t + 0.8; } }
      if (f.st === 'join') { const o = bigs(z).find((q) => q !== f); if (!o) { f.st = 'lie'; f.t = 0; } else { const u = unit(o.x - f.x, o.y - f.y); f.x += u.x * 40 * dt; f.y += u.y * 40 * dt; if (dist(f, o) < 3) merge(e, z, o, f); } }
      const w = e.two && f.st === 'on' && f.e === e ? f.way * N.SIDE : 0; if (!(e.act && e.act.name === 'join')) f.side = (f.side || 0) + (w - (f.side || 0)) * Math.min(1, dt * 7);
    }
    const Q = bigs(z); e.two = Q.length > 1; if (Q.length && !Q.includes(z.big)) z.big = Q[0];
    if (e.two) {
      if (e.stage === 3 || !up || e.falling) oneFlame(e, z);
      else if (z.t - e.split > 3 && Q.every((f) => f.st === 'lie' || f.st === 'roll') && dist(Q[0], Q[1]) < 5) merge(e, z, Q[0], Q[1]);
      else if (z.t - e.split > N.LONGEST) { const go = Q.find((f) => ['lie', 'roll', 'on'].includes(f.st) && f.e !== e); if (go) { F.drop(go); go.st = 'join'; go.t = 0; } }
    }
    if (e.falling || e.stage === 3 || !up) { for (const q of rods(z)) fall(q, z); for (const f of Q) if (f.long) { f.long = false; f.left = Math.min(f.left, F.S.GLASS); } }
    if (e.rug && e.rug.st !== 'heap' && !(e.act && e.act.name === 'rug')) { e.rug.st = 'heap'; e.rug.t0 = z.t; }   // something else came first
    if (up && !e.gone && !e.sink && !e.burnt && e.pose && e.hasF !== L.has(e)) pose(e, e.pose);   // solid with one, dots without, the moment it changes
    if (e.pull && !(e.act && e.act.name === 'leap')) e.pull = null;
  };
  F.draw = (pen, z) => { draw(pen, z); if (z.big) drawHeld(pen, z); };

  // ================================================================ the two rounds
  L.ROUNDS[4] = { name: 'a carpet he can pull, and two flames', setup(e) {
    e.split = -99; e.alone = 0; e.pairs = 0;
    // twice in his first stage and no more: nothing hurts him while there are two, and it made that stage as long as 198 s
    e.moves.push({ name: 'rug', stages: [1, 2], first: 5, every: 13, can: rugMay, go: rug }, { name: 'split', stages: [1, 2], needs: 'flame', first: 8, every: 26, can: (q, z) => his(q) && !(q.stage === 1 && q.moves.find((m) => m.name === 'split').done >= 2) && !q.two && !F.yours(z) && z.big.e === q, go: split });
    e.each.push((q, z, dt) => { if (q.two && q.stage < 3 && !q.falling) twoFlames(q, z, dt); });
    (e.onFall = e.onFall || []).push((q) => { q.rug = null; });
    e.onStage.push((q, z, n) => { if (n === 3) oneFlame(q, z); }); e.onDown = (q, z) => oneFlame(q, z);
    // one of them hit back into him while he has the other: his shields go as ever and it takes the other one off him. Once they're gone he catches it
    e.onMeet = (q, f, z) => { if (!q.two) return false; if (q.stage === 1) for (const g of bigs(z)) if (g !== f && g.st === 'on' && g.e === q) { g.side = 0; F.knock(g, f.ux || 0.01, (f.uy || 0.01) + 0.25, 58); g.no = 0.6; } return true; };
    e.onBegin.push((q, z) => { const have = q.onHave; q.onHave = (o, f, zz) => { if (o.two && calmly(o) === false) { o.hasF = null; pose(o, o.pose); } else have(o, f, zz); }; fx.add(z, { life: 1e9, layer: 'ground', still: () => !q.rug, until: () => !z.entities.includes(q), draw: (pen) => drawRug(pen, q, z) }); });
  } };
  L.ROUNDS[5] = { name: 'the flame starts in your lantern, and falling sceptres', setup(e) {
    e.rodAt = {}; e.goes = { x: 0, y: 0 }; e.nRush = 0;
    e.moves.push({ name: 'leap', stages: [1, 2], needs: 'flame', first: 14, every: 11, can: (q, z) => his(q) && !q.two && !RL.carried(z), go: leap }, { name: 'sceptres', light: true, stages: [1, 2], first: 11, every: 14, can: (q, z) => his(q) && !q.boiling && !(F.yours(z) && F.yours(z).long), go: sceptres });
    e.each.push((q, z, dt) => { const p = z.player, w = q.was || p, k = Math.min(1, dt * 5); if (dt > 0 && !RL.carried(z)) { q.goes.x += ((p.x - w.x) / dt - q.goes.x) * k; q.goes.y += ((p.y - w.y) / dt - q.goes.y) * k; } q.was = { x: p.x, y: p.y }; if (q.stage < 3 && !q.falling) wantsIt(q, z); });
    e.onBegin.push((q, z) => { if (!q.falling) { F.take(z.big, N.FIRST); q.hasF = null; pose(q, 'palm'); W.log('The lich comes back without his flame, because it\'s burning in your lantern.', 'c-magic'); } fx.add(z, { life: 1e9, layer: 'ground', still: true, until: () => !z.entities.includes(q), draw: (pen) => { if (q.stage < 3) drawNiches(pen, q, z); } }); });
    e.draws.push(drawPull);
  } };
})();
