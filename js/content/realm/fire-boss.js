// The fire swamp and the hydra (65): its boss, and the hall it lies in (zone tw_fire1). Design: docs/wiki/60-realm-spec.md and the page in brackets; how it plugs in: 71-realm-build.md.
// It doesn't stop, and there are two halves to that: a head that falls leaves a stump, and the stump opens into two (three,
// if it was held back by fire); and a wound you leave alone closes. Nothing here may ever cap the number of heads. It ends
// because the FIRE in it runs out: that is the bar (`twhydra`.hp), and it only goes down when a head falls, by as many as
// there were heads up. B is the fight's state, on z.hydra:
//   heads   { kind, seat, x, y, k, base, gen, wound, closing, state, t, rest, ent }   wound: 0..1, at 1 it falls; k: 0 up .. 1 down
//   stumps  { x, y, pts, kind, gen, t, k, held }   trunks: what is left of cut necks on the hill   fallen: necks on the floor
// A head is an entity (`twhydrahead`) only while it is down; pictures are all fire-fx.js.
(function () {
  const W = G.world, AS = W.CELL_ASPECT, RL = G.realm, F = RL.fire, FX = F.fx, H = F.T.HYDRA, A = window.REALM_ANCHORS, fx = W.fx;
  const HW = 180, HH = 54, MID = 90, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), len = (dx, dy) => Math.hypot(dx, dy * AS), hash = fx.hash, beat = fx.beat;
  const NEXT = { bite: 'jet', jet: 'bomb', bomb: 'bite' }, BODY = { x: MID, y: 17, rx: 35, ry: 8 };

  // ---------------------------------------------------------------- the hall
  // A hill with its side cut off, open like a stage. The floor is what has run out of it and set: half rings, one wave after
  // another round its body, cracked across where they cooled, and still red in the cracks. Three big vents stand on the
  // fourth wave, one in front of it and one to either side. 54 rows and not the page's 64, so that the hill and every head on
  // it is in view from anywhere on the floor (the view is 47 rows).
  const foot = (x) => Math.round(21 - 5 * ((x - MID) / 88) ** 2), wave = (x, y) => Math.hypot((x - MID) / 88, (y - 15) / 37.5);
  const VENTS = [{ x: 36, y: 33 }, { x: 90, y: 38 }, { x: 144, y: 33 }], DOOR = { x: 14, y: 33 }, ARRIVE = { x: 19, y: 34 };
  const map = (() => {
    const K = G.mapkit.grid(HW, HH, ' ', 6501);
    for (let y = 0; y < HH; y++) for (let x = 0; x < HW; x++) {
      const q = wave(x, y), f = foot(x), n = fx.soft(x * 0.13, y * 0.3);
      if (y < f) {   // the inside of the hill: rock in layers that sag towards the middle, and stone spikes along the lip
        const arch = Math.hypot((x - MID) / 89, (y - 24) / 26); if (arch > 1.0) { if (arch < 1.05) K.set(x, y, 'R'); continue; }
        const lay = (y + Math.round(3 * ((x - MID) / 88) ** 2) + Math.round(n * 1.3)) % 4 === 0, tip = 24 - 26 * Math.sqrt(Math.max(0, 1 - ((x - MID) / 89) ** 2)), m = x % 9, long = [0.6, 1.6, 3.1, 4.6 + (Math.floor(x / 9) % 3) * 0.8, 3.1, 1.6, 0.6, 0.6, 0.6][m];
        K.set(x, y, y - tip < long ? 's' : lay ? 'l' : 'h');
      } else if (q < 1) K.set(x, y, y === f ? 'g' : n > 0.6 ? 'a' : '.');
      else if (q < 1.045) K.set(x, y, 'R');
    }
    const at = (q, a) => [MID + Math.cos(a) * 88 * q, 15 + Math.sin(a) * 37.5 * q], line = (P, key) => { for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], n = Math.max(1, Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2)); for (let k = 0; k < n; k++) { const x = Math.round(ax + (bx - ax) * k / n), y = Math.round(ay + (by - ay) * k / n); if (wave(x, y) < 0.985 && y > foot(x) + 1) K.set(x, y, key('─│╲╱'.indexOf(fx.strokeOf(bx - ax, by - ay)))); } } };
    // the waves: whole half rings, each with a lit lip and a shadow behind it, bulging a little where it ran further
    for (let w = 0; w < 6; w++) { const q = 0.36 + w * 0.115, out = [], back = []; for (let i = 0; i <= 90; i++) { const a = Math.PI * i / 90, r = q + 0.012 * Math.sin(a * 11 + w * 1.9) + 0.008 * Math.sin(a * 23 + w); out.push(at(r, a)); back.push(at(r - 0.022, a)); } line(back, () => 'v'); line(out, (k) => '1234'[k]); }
    // and nine cracks across them, from its feet to the edge
    for (let c = 0; c < 9; c++) { const a0 = Math.PI * (c + 0.5) / 9, P = []; for (let i = 0; i <= 14; i++) { const q = 0.3 + 0.7 * i / 14; P.push(at(q, a0 + (hash(i, c, 5) - 0.5) * 0.09 / q)); } line(P.slice(0, 9 + (c * 5) % 6), (k) => '5678'[k]); }
    K.disc(BODY.x, BODY.y, BODY.rx + 1, BODY.ry * 0.78, 'B', (c, x, y) => y >= foot(x));
    for (const v of VENTS) { K.disc(v.x, v.y, 10, 3.6, 'u'); K.disc(v.x, v.y, 7, 2.3, 'o'); K.disc(v.x, v.y, 5, 1.5, 'O'); }
    for (let y = DOOR.y - 2; y <= DOOR.y + 2; y++) for (let x = 0; x < ARRIVE.x; x++) if (wave(x, y) >= 0.97 && wave(x, y) < 1.05) K.set(x, y, 'D');
    return K.rows();
  })();
  const onFloor = (x, y) => x > 1 && x < HW - 2 && y > foot(x) && wave(x, y) < 0.97;
  // kinds sit in rows: bombers high, jets in the middle, biters low and never in front of the belly
  const ROW = { bomb: 5, jet: 10, bite: 15 }, seatY = (h) => ROW[h.kind] + 1.6 * ((h.seat - MID) / 80) ** 2;

  // ---------------------------------------------------------------- one head
  const maxBlows = (B) => F.by(H.blows, B.heads.length);   // a wound is kept as a share of this, so it means the same when there are more of them
  function makeHead(B, kind, seat, base, gen) { const h = { kind, seat, base, gen, dir: seat < MID ? 1 : -1, x: base[0], y: base[1], k: 0, grow: 0, wound: 0, closing: 0, state: 'up', t: 0, rest: rnd(0.5, 2), id: ++B.n, last: -99 }; B.heads.push(h); return h; }
  // seats: near where the old head was, and pushed apart until each has its own place in its row
  function settle(B, dt) {
    for (const h of B.heads) { let v = 0; for (const o of B.heads) { if (o === h) continue; const d = h.seat - o.seat, same = o.kind === h.kind ? 15 : 6.5; if (Math.abs(d) < same) v += (d || h.id - o.id > 0 ? Math.sign(d || h.id - o.id) : -1) * (same - Math.abs(d)); }
      if (h.kind === 'bite') { const s = h.seat < MID ? -1 : 1, w = 46 - Math.abs(h.seat - MID); if (w > 0) v += s * w; } h.seat = clamp(h.seat + clamp(v * 2, -14, 14) * dt, 11, HW - 12); }
  }
  const size = (h, pose) => { const S = FX.sprite(h, pose); return { S, w: S[0].length, h: S.length }; };

  // where it will come down: a biter along the floor to one side of you, jaws towards you; the others in front of their own place
  // Never where another head is or is going: it looks for the nearest free place, and stays up if there is none (null)
  function landing(z, B, h) { const p = z.player;
    const q = size(h, 'down'), taken = B.heads.filter((o) => o !== h && o.at && ['lean', 'come', 'down', 'roar'].includes(o.state)).map((o) => Object.assign(size(o, 'down'), o.at));
    const free = (x, y) => !taken.some((o) => Math.abs(o.x - x) < (o.w + q.w) / 2 + 1 && Math.abs(o.y - y) < (o.h + q.h) / 2);
    // somebody has to be able to stand beside the jaw: three clear columns on one side of it at least
    const reach = (x, y) => [-1, 1].some((sd) => { for (let a = 1; a <= 3; a++) for (let b = 0; b <= 3; b++) { const X = Math.round(x + sd * (q.w / 2 + a)), Y = y + b; if (!onFloor(X, Y) || z.tileSolid(X, Y) || taken.some((o) => Math.abs(o.x - X) <= o.w / 2 + 0.5 && Math.abs(o.y - Y) <= o.h / 2 + 0.5)) return false; } return true; });
    if (h.kind === 'bite') {
      // beside you, mouth towards you; if there's no room there, a little further off, then higher or lower
      const side = h.seat <= p.x ? 1 : -1; let best = null;
      for (const d of [side, -side]) for (let gap = 2; gap <= 24; gap += 2) for (let dy = -10; dy <= 10; dy++) { const x = Math.round(p.x - d * (q.w / 2 + gap)), y = p.y + dy; if (y < foot(x) + 7 || y > HH - 9 || !onFloor(x - q.w / 2, y) || !onFloor(x + q.w / 2, y) || !free(x, y)) continue; const c = gap + Math.abs(dy) * 2.5 + (d === side ? 0 : 5); if (!best || c < best.c) best = { c, x, y, d }; }
      if (!best) return null; h.dir = best.d; return { x: best.x, y: best.y };
    }
    // it keeps clear of where the one you've hurt will want to lie
    const hurt = B.heads.find((o) => o !== h && o.wound > 0 && fresh(z, o) && Math.abs(o.seat - p.x) < H.near * 2), away = hurt ? Math.sign(h.seat - p.x) * 12 : 0, x0 = clamp(h.seat + away, 24, HW - 25); for (let n = 0; n < 40; n++) { const x = Math.round(x0 + (n & 1 ? 1 : -1) * Math.ceil(n / 2) * 3), y = foot(x) + (Math.abs(x - MID) < BODY.rx ? 9 : 7); if (x > 20 && x < HW - 21 && Math.abs(x - x0) < 60 && free(x, y) && reach(x, y)) return { x, y }; } return null;
  }
  function toFloor(z, B, h, pose) { const q = size(h, pose); h.ent = z.spawn({ kind: 'enemy', enemy: 'twhydrahead', id: 'tw_hydrahead' + h.id, x: Math.round(h.x), y: Math.round(h.y), sprite: q.S, spriteAnchor: { x: Math.round((q.w - 1) / 2), y: Math.round((q.h - 1) / 2) }, h }); shove(z, h.ent); }
  function offFloor(z, h) { if (h.ent) { z.remove(h.ent); h.ent.dead = true; h.ent = null; } }
  // a head that comes down where you stand pushes you aside; it never hurts (owner's rule for the naga's scales)
  function shove(z, e) { const p = z.player; if (!W.occupies(e, p.x, p.y)) return; for (let r = 1; r < 30; r++) for (const [x, y] of [[p.x, p.y + r], [p.x + r, p.y], [p.x - r, p.y], [p.x, p.y - r]]) if (onFloor(x, y) && !z.blocked(x, y)) return W.teleport(x, y); }

  // ---------------------------------------------------------------- which one comes
  // the nearest to you that has rested; and of those within H.near columns of each other, the one you have hurt the most
  const fresh = (z, h) => z.t - h.last < H.heal.wait;
  const jetting = (h) => (h.kind === 'jet' || h.forced || h.willForce) && ['lean', 'come', 'down'].includes(h.state);
  function pick(z, B) {
    // (with few heads up a jet is at its widest, and two of them crossing leave nowhere to stand: so one at a time)
    const p = z.player, jet = B.heads.length <= 4 && B.heads.some(jetting), ready = B.heads.filter((h) => h.state === 'up' && h.rest <= 0 && h.grow >= 1 && !(jet && h.kind === 'jet')); if (!ready.length) return null;
    ready.sort((a, b) => Math.abs(a.seat - p.x) - Math.abs(b.seat - p.x)); const d = Math.abs(ready[0].seat - p.x), mine = ready.filter((h) => Math.abs(h.seat - p.x) < d + H.near && h.wound > 0).sort((a, b) => b.wound - a.wound); return mine[0] || ready[0];
  }
  const busy = (B) => B.heads.filter((h) => ['lean', 'come', 'down', 'sunk'].includes(h.state)).length;
  // step 1: down through the floor, and up out of a vent after its four pops. If all three are shut it brings the lid up with it
  function under(z, B, h) {
    const L = z.fireVents ? z.fireVents.L.filter((v) => v.st === 'rest' && !B.heads.some((o) => o !== h && o.at && o.k > 0.2 && Math.abs(o.at.x - v.x) < 24)) : []; if (!L.length) return false; const open = L.filter((v) => !F.vents.cover(z, v)), shut = L.filter((v) => F.vents.cover(z, v)), v = (shut.length && B.hatOff !== true ? shut : open.length ? open : L).sort((a, b) => len(a.x - z.player.x, a.y - z.player.y) - len(b.x - z.player.x, b.y - z.player.y))[0], lid = F.vents.cover(z, v); B.hatOff = !!lid;   // a shut one first, and then an open one, by turns
    if (lid) W.logOnce('hydra:rattle', 'One of the stones is rattling on its hole.', 'c-acc');
    h.state = 'sunk'; h.t = 0; h.at = { x: v.x, y: v.y }; h.hole = v; v.st = 'pop'; v.t = 0; v.n = 0; v.wide = false; v.headed = h.id; h.from = { x: h.x, y: h.y }; W.logOnce('hydra:under', 'One of the heads goes down through the floor, and it won\'t be coming up where it went in.', 'c-bad'); console.log('[fire] head', h.id, 'goes under, to', v.id); return true;
  }
  function send(z, B, h) { if (B.f && B.f.step >= 1 && h.kind !== 'jet' && z.t > (B.underT || 0) && !h.wound && under(z, B, h)) { B.underT = z.t + stepOf(B).under; return; } const at = landing(z, B, h); if (!at) { h.rest = 0.5; return; } h.at = at; h.state = 'lean'; h.t = 0; console.log('[fire] head', h.id, h.kind, 'leans out; wound', h.wound.toFixed(2)); }

  // ---------------------------------------------------------------- one step of one head
  const ease = (k) => k * k * (3 - 2 * k);
  function stepHead(z, B, h, dt) {
    const p = z.player, sx = h.seat + Math.sin(z.t * 0.9 + h.id * 1.7) * 1.6, sy = seatY(h) + (B.stoop || 0) + Math.sin(z.t * 0.7 + h.id * 2.3) * 0.5; h.t += dt; h.hitT = Math.max(0, (h.hitT || 0) - dt); h.wet = Math.max(0, (h.wet || 0) - dt);
    // the wound: left alone it closes, from the ends
    if (h.state === 'down' && h.sore > 0) h.last = z.t;   // the clock starts when a head you've cut goes up, not at your last blow: else three quick blows and a dodge have healed before it can be back
    if (h.wound > 0) { const since = z.t - Math.max(h.last, h.keep || -99); h.closing = clamp((since - H.heal.wait) / H.heal.close, 0, 1); if (h.closing >= 1) { console.log('[fire] head', h.id, 'has closed its wounds'); h.wound = h.closing = 0; } }
    if (h.grow < 1) { h.grow = Math.min(1, h.grow + dt / 1.2); const k = ease(h.grow); h.x = h.base[0] + (sx - h.base[0]) * k; h.y = h.base[1] + (sy - h.base[1]) * k; return; }
    if (h.state === 'sleep' || h.state === 'up') { h.k = 0; h.run = null; h.rest -= dt; h.x += (sx - h.x) * Math.min(1, dt * 5); h.y += (sy - h.y) * Math.min(1, dt * 5); h.dir = p.x >= h.x ? 1 : -1; return; }
    if (h.state === 'lean') { h.run = h.t / H.lean; h.x = sx; h.y = sy + 1.5 * ease(Math.min(1, h.t / 0.4)); if (h.t >= H.lean) { h.run = null; h.t = 0; h.at = landing(z, B, h) || h.at; h.state = 'come'; h.from = { x: h.x, y: h.y }; } return; }
    if (h.state === 'come') { const u = Math.min(1, h.t / H.come), k = ease(u); h.k = k; h.x = h.from.x + (h.at.x - h.from.x) * k; h.y = h.from.y + (h.at.y - h.from.y) * k - 3 * Math.sin(u * Math.PI); if (u >= 1) { h.state = 'down'; h.aim = null; if (h.willForce) { h.willForce = false; h.forced = true; } h.sore = 0; h.t = 0; h.k = 1; h.x = h.at.x; h.y = h.at.y; toFloor(z, B, h, 'down'); const hold = H.hold[h.kind]; h.stay = Array.isArray(hold) ? rnd(...hold) : hold; if (FX.landed) FX.landed(z, h); } return; }
    if (h.state === 'stopped') { h.glow = h.t / H.choke; h.x = h.at.x + Math.sin(z.t * 40) * h.glow; if (h.t > H.choke) { fx.shake(z, 7, 0.35); fx.bits(z, h.x, h.y, { n: 50, w: 12, h: 4, speed: 40, glyphs: '*#\'', colors: ['#ffd070', '#ff8a30', '#4a60ba'] }); h.burnt = true; console.log('[fire] head', h.id, 'bursts on a stone'); fall(z, B, h); } return; }
    if (h.state === 'sunk') { const u = Math.min(1, h.t / 0.7), T = F.T.VENT.pops; if (h.wound > 0) h.wound = Math.max(0, h.wound - dt / 6); h.k = u < 1 ? u : 1; if (u < 1) { h.x = h.from.x; h.y = h.from.y + (foot(h.from.x) + 3 - h.from.y) * u; } else { h.x = h.at.x; h.y = h.at.y; } if (h.t >= T) { h.hole.st = 'rest'; h.hole.t = 0; h.hole.headed = null; h.state = 'down'; h.via = h.hole; { const lid = F.vents.cover(z, h.hole); if (lid && lid.kind === 'firelid') { z.remove(lid); h.hat = lid.id; W.log('The head comes up wearing the stone like a hat.', 'c-bad'); console.log('[fire] head', h.id, 'wears', lid.id); } } h.sore = 0; h.t = 0; h.aim = null; toFloor(z, B, h, 'down'); const hold = H.hold[h.kind]; h.stay = Array.isArray(hold) ? rnd(...hold) : hold; fx.shake(z, 7, 0.4); } return; }
    if (h.state === 'peck') { const T = H.peck.tell, u = h.t < T - 0.16 ? 0 : h.t < T ? (h.t - T + 0.16) / 0.16 : Math.max(0, 1 - (h.t - T - 0.1) / 0.45); h.k = u; h.glow = 0; h.x = h.from.x + (h.at.x - h.from.x) * u; h.y = h.from.y - (u ? 0 : 1.5 * Math.min(1, h.t / 0.3)) + (h.at.y - h.from.y) * u; if (h.t > T + 0.55) { h.state = 'up'; h.k = 0; quiet(h); h.rest = Math.max(h.rest, 0.6); } return; }
    if (h.state === 'down') return strike(z, B, h, dt);
    if (h.state === 'roar') { const u = clamp(h.t / 0.5, 0, 1); h.k = Math.max(h.k, ease(u)); if (!h.ent) { h.x += (h.at.x - h.x) * Math.min(1, dt * 9); h.y += (h.at.y - h.y) * Math.min(1, dt * 9); if (u >= 1) { h.x = h.at.x; h.y = h.at.y; toFloor(z, B, h, 'mid'); } } if (h.t >= H.roar + 0.5 && !B.pass) goUp(z, h); return; }
    if (h.state === 'back') { const k = 1 - ease(Math.min(1, h.t / H.back)); h.k = k; h.x = sx + (h.from.x - sx) * k; h.y = sy + (h.from.y - sy) * k; if (h.t >= H.back) { h.state = 'up'; h.k = 0; h.rest = H.rest; } }
  }
  // ---- the ones that are only watching peck at you, one after another, as many as there are heads past the first two
  function pecks(z, B, dt) {
    const n = B.heads.length, K = H.peck; if (n <= K.from) return; if (!B.peck) { B.peckT = (B.peckT == null ? 4 : B.peckT) - dt; if (B.peckT > 0) return; B.peck = { left: n - K.from, t: 0, did: new Set() }; console.log('[fire]', B.peck.left, 'pecks'); }
    const q = B.peck, p = z.player; q.t -= dt; if (q.t > 0) return;
    const L = B.heads.filter((h) => h.state === 'up' && h.grow >= 1).sort((a, b) => (q.did.has(a.id) - q.did.has(b.id)) || Math.abs(a.seat - p.x) - Math.abs(b.seat - p.x)), h = L[0]; if (!h || q.left <= 0) { B.peck = null; B.peckT = K.every * stepOf(B).peck; return; }
    q.left--; q.t = K.gap; q.did.add(h.id); h.state = 'peck'; h.t = 0; const lead = q.left % 2 ? K.ahead : 0, V = B.vel || [0, 0], X = clamp(Math.round(p.x + V[0] * lead), 8, HW - 9), Y = clamp(Math.round(p.y + V[1] * lead), foot(X) + 4, HH - 5); h.at = { x: X, y: Y - 1 }; h.from = { x: h.x, y: h.y };
    h.blow = RL.blow(z, { cells: RL.disc(X, Y, K.wide).filter((c) => onFloor(c.x, c.y)), tell: K.tell, raw: R(B, 'medium'), name: 'a hydra\'s head', by: B.boss, heavy: false, knock: 2, from: { x: X, y: Y - 3 }, until: () => h.state !== 'peck', onLand: () => { h.blow = null; fx.shake(z, 3, 0.12); } });
  }
  // step 1: a head that has come up under a stone has it on. The first blow goes into the stone, which flies off the way you hit it and slides on as if you'd shoved it, into a throat if there's one in the way. Left alone, it drops the stone where it lay
  function hatOff(z, h, dx, dy) {
    if (!h.hat) return; const id = h.hat; h.hat = null; const q = size(h, 'down'), S = F.LID.big, w = S[0].length, px = Math.sign(dx || 0), py = px ? 0 : Math.sign(dy || 0); let at = null;
    const ok = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -(w >> 1); i <= w >> 1; i++) if (!onFloor(x + i, y + j) || z.tileSolid(x + i, y + j) || z.entities.some((e) => e.solid && !e.dead && W.occupies(e, x + i, y + j)) || (z.player.x === x + i && z.player.y === y + j)) return false; return true; };
    for (let r = 0; r < 26 && !at; r++) for (const s of [0, 1, -1, 2, -2, 4, -4, 7, -7]) { const x = Math.round(h.x + (px ? px * (q.w / 2 + 6 + r) : s * 2)), y = Math.round(h.y + (px ? s : (py || 1) * (q.h / 2 + 3 + r / 2))); if (ok(x, y)) { at = { x, y }; break; } }
    if (!at) at = RL.freeNear(z, Math.round(h.x), Math.min(HH - 9, Math.round(h.y) + 9)) || { x: MID, y: HH - 10 }; const e = F.lid(z, id, at.x, at.y, true); if (px || py) (B0(z).slide = B0(z).slide || []).push({ e, dx: px, dy: py, n: 5, t: 0 }); console.log('[fire] head', h.id, 'loses the stone', px || py ? 'to a blow' : 'as it goes up');
  }
  const B0 = (z) => z.hydra;
  function slides(z, B, dt) { for (const q of (B.slide || []).slice()) { q.t -= dt; if (q.t > 0) continue; q.t = 0.05; if (q.n-- <= 0 || q.e.dead || !F.shove(z, q.e, q)) { B.slide.splice(B.slide.indexOf(q), 1); continue; } fx.bits(z, q.e.x, q.e.y + 1, { n: 4, glyphs: '\'·', colors: ['#a89c94', '#ffb050'], speed: 12, life: 0.3 }); } }
  // step 2: a bomb that's rolling about is swatted at you by whichever head is hanging over it. The line is marked from the bomb on; hit the bomb first and there's nothing to swat
  function bat(z, B) {
    const p = z.player, e = z.entities.find((q) => q.enemy === 'twhydrabomb' && !q.dead && !q.fly && !q.batted && !q.mark && q.fuse < H.fuse - 0.5 && q.fuse > 1.3 && Math.hypot(q.x - p.x, (q.y - p.y) * AS) > 9); if (!e) return; const h = B.heads.filter((q) => q.state === 'up' && q.grow >= 1 && Math.abs(q.seat - e.x) < 44).sort((a, b) => Math.abs(a.seat - e.x) - Math.abs(b.seat - e.x))[0]; if (!h) return;
    e.batted = true; e.fuse = 9; const l = Math.hypot(p.x - e.x, (p.y - e.y) * AS), ux = (p.x - e.x) / l, uy = (p.y - e.y) / l, n = Math.min(64, l + 18), cells = []; let far = 0; for (let i = 0; i <= n; i++) if (onFloor(Math.round(e.x + ux * i), Math.round(e.y + uy * i))) far = i; else break;
    for (let y = Math.floor(Math.min(e.y, e.y + uy * far)) - 2; y <= Math.max(e.y, e.y + uy * far) + 2; y++) for (let x = Math.floor(Math.min(e.x, e.x + ux * far)) - 4; x <= Math.max(e.x, e.x + ux * far) + 4; x++) { const a = x - e.x, b = (y - e.y) * AS, k = a * ux + b * uy * AS, m = Math.abs(a * uy * AS - b * ux); if (k >= 2 && k <= far && m <= 3.5 && onFloor(x, y)) cells.push({ x, y }); }
    h.state = 'peck'; h.t = 0; h.at = { x: e.x - ux * 6, y: e.y - 2 }; h.from = { x: h.x, y: h.y }; W.logOnce('hydra:bat', 'Another head has its eye on the bomb.', 'c-bad'); console.log('[fire] head', h.id, 'bats a bomb on');
    h.blow = RL.blow(z, { cells, tell: H.peck.tell, raw: R(B, 'medium'), name: 'a bomb', by: B.boss, heavy: false, knock: 3, from: { x: e.x, y: e.y }, until: () => h.state !== 'peck' || e.dead || !!e.fly, onLand: () => {
      h.blow = null; if (e.dead) return; const x0 = e.x, y0 = e.y; e.x = Math.round(x0 + ux * far); e.y = Math.round(y0 + uy * far); e.fuse = 0.01; fx.add(z, { life: 0.3, layer: 'air', draw(pen, t, k) { for (let q = 0; q < 5; q++) { const u = Math.max(0, k - q * 0.07) * far; BOMB.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ') pen.put(Math.round(x0 + ux * u) - 2 + i, Math.round(y0 + uy * u) - 1 + j, q ? '*' : c, fx.heat(1 - q * 0.15), fx.fade(fx.heat(0.6 - q * 0.1), 0.8)); })); } } }); burst(z, B, e); } });
  }
  // step 2: when the next head falls, every neck still lying there gives one last jerk along its length
  function jerk(z, B) {
    for (const q of B.fallen) { if (q.jerked || q.cells.length < 8) continue; q.jerked = true; const xs = q.cells.map((c) => c[0]), y = q.cells[0][1], x0 = Math.min(...xs), x1 = Math.max(...xs), cells = RL.rect(x0 - 7, y - 3, x1 - x0 + 15, 8).filter((c) => { const X = c.x != null ? c.x : c[0], Y = c.y != null ? c.y : c[1]; return onFloor(X, Y); }); W.logOnce('hydra:jerk', 'The neck on the floor isn\'t quite dead.', 'c-bad'); console.log('[fire] a fallen neck jerks');
      RL.blow(z, { cells, tell: 1.1, raw: R(B, 'medium'), name: 'a neck with nothing on it', by: B.boss, heavy: false, knock: 4, from: { x: (x0 + x1) / 2, y }, until: () => B.over, onLand: () => { fx.shake(z, 6, 0.3); fx.add(z, { life: 0.55, layer: 'air', draw(pen, t, k) { for (let x = x0 - 6; x <= x1 + 6; x++) { const Y = Math.round(y - Math.abs(Math.sin((x - x0) * 0.22 + k * 9)) * 5 * Math.sin(Math.PI * k)); for (let j = 0; j < 3; j++) pen.put(x, Y + j, '(#)'[(x + j) % 3], j ? [96, 122, 206] : [150, 176, 246], [22, 28, 74]); } } }); for (const e of z.entities) if (e.enemy === 'twhydrabomb' && !e.dead && !e.fly && e.x > x0 - 7 && e.x < x1 + 7 && Math.abs(e.y - y) < 4) burst(z, B, e); } }); }
  }
  function goUp(z, h) { h.via = null; offFloor(z, h); hatOff(z, h); quiet(h); h.glow = 0; h.state = 'back'; h.t = 0; h.from = { x: h.x, y: h.y }; }

  // ---------------------------------------------------------------- cutting one off
  function hurtHead(z, B, h, blows, crit) {
    h.wound = Math.min(1, h.wound * (1 - h.closing) + blows / maxBlows(B)); h.last = z.t; h.closing = 0; h.hitT = 0.1; if (h.state === 'roar') h.keep = 1e9; if (h.wound > 0.995) return fall(z, B, h);
    h.sore = (h.sore || 0) + blows; if (h.state === 'roar' && h.sore >= H.roarSore - 0.01) return goUp(z, h); if (h.state === 'down' && h.sore >= H.sore - 0.01) { console.log('[fire] head', h.id, 'pulls away; wound', h.wound.toFixed(2)); goUp(z, h); }
  }
  const resample = (P, n) => { const o = []; for (let i = 0; i < n; i++) o.push(P[Math.round(i / (n - 1) * (P.length - 1))]); return o; };
  function fall(z, B, h) {
    const n = B.heads.length, pts = FX.neck(h), w = FX.thick(h); offFloor(z, h); hatOff(z, h); quiet(h); B.heads = B.heads.filter((o) => o !== h);
    // the stump stands where the neck left the hill: the first part of the way it had when it was up
    const up = Object.assign({}, h, { k: 0, x: h.seat, y: seatY(h) }), P = FX.neck(up), keep = 0.55, trunk = resample(P.slice(0, Math.floor(P.length * keep)), 40), d = { h, pts, keep: 0.4, w, t0: z.t }; B.dying.push(d);
    const s = { x: 0, y: 0, pts: trunk, from: resample(pts.slice(0, Math.floor(pts.length * 0.4)), 40), to: trunk, w, kind: h.kind, gen: h.gen, seat: h.seat, t: -1.1, k: 0, held: 0 }; B.stumps.push(s); s.hidden = true;
    const cost = n + H.cost; B.boss.hp = Math.max(0, B.boss.hp - cost); B.fire = B.boss.hp / B.boss.maxHp; B.falls++; if (B.boss.hp > 0 && B.f && B.f.step >= 2) jerk(z, B); B.loose = B.looseMost = Math.floor(cost * stepOf(B).regrow); B.knitT = -H.knit.wait; B.gape = B.boss.hp > 0 ? H.gape.open : 0; B.gapeLeft = H.gape.most; B.most = Math.max(B.most || 0, n); if (n > (G.state.counters.hydraMost || 0)) G.state.counters.hydraMost = n; W.log(['The head comes off, and the stump closes up like an eye and starts to swell.', 'Another head comes off, and the stump starts to swell.'][B.falls > 1 ? 1 : 0], 'c-good'); if (h.burnt) { s.held = H.held; leak(z, B, s); } else if (B.boss.hp > 0) rush(z, B, s);
    console.log('[fire] head', h.id, h.kind, 'falls with', n, 'up; fire left', B.boss.hp); B.dropAt = { x: Math.round(h.x), y: Math.round(h.y) }; if (B.boss.hp <= 0) { B.over = true; const got = RL.beaten('hydra', { x: MID, y: foot(MID) + 6 }); if (got.first) { RL.firstPay('fire'); G.give('firecinder', 10); } console.log('[fire] beaten;', JSON.stringify(got), 'falls', B.falls + 1); }   // counted at the last blow: leave, die or reload while the hill comes down, and it's still won
  }
  // ---- the fire that was in a cut neck runs back down, and comes up at once out of the vent under that part of the hill (or along
  // from it, if there's a stone on that one). One hole's worth falls short of the stump, and is seen to; with a stone on any other
  // vent it comes up double, reaches, and burns the stump black. That is the way of winning that anybody who knows the story tries
  function rush(z, B, s) {
    const S = z.fireVents; if (!S) return; const L = S.L.filter((v) => !v.off), near = L.slice().sort((a, b) => Math.abs(a.x - s.seat) - Math.abs(b.x - s.seat))[0]; if (!near) return; let v = near; for (let i = 0; i < 3 && F.vents.cover(z, v); i++) v = L.find((q) => q.id === v.to) || v;
    if (F.vents.cover(z, v)) { W.logOnce('hydra:shut', 'There\'s a stone on every hole, so the fire has nowhere to come up, and the heads breathe it instead.', 'c-bad'); return; } if (v.headed) return; const wide = L.some((q) => F.vents.cover(z, q)); s.over = v.id; if (v.st === 'blow') return; v.st = 'pop'; v.t = 0; v.n = 0; v.wide = wide; v.by = null;
    W.log(v !== near ? 'The fire in its neck runs back down, finds the stone, and goes along to the next hole.' : wide ? 'The ground shakes as the fire in its neck runs back down, and it\'s coming up double.' : 'The fire in its neck runs back down, and it\'s coming up out of the floor.', 'c-acc'); console.log('[fire] the neck\'s fire comes up at', v.id, wide ? 'double' : 'single');
  }
  function scorch(z, B) {
    const S = z.fireVents; if (!S) return; for (const v of S.L) { if (v.st !== 'blow') continue; for (const s of B.stumps) { if (s.t < 0 || s.held > H.crack) continue; const d = Math.abs(s.x - v.x), r = v.w0 * (v.wide ? 1 : 0.5) + 16; if (d <= r && v.wide) char(z, B, s, 'the fire under it'); else if (!s.licked && (d <= r || s.over === v.id)) { s.licked = true; W.log(d <= r ? 'The fire falls short of the stump, because there isn\'t enough of it in one hole.' : 'The fire comes up too far along to reach the stump.', 'c-acc'); fx.bits(z, s.x, s.y + 4, { n: 10, glyphs: '\'°', colors: ['#8a7a80', '#ff9a40'], speed: 8, life: 0.8, up: 5 }); } } }
  }
  // a stump burnt black: what the last fall let out can't be got back, and some more runs out after it
  function leak(z, B, s) { B.loose = B.looseMost = 0; if (B.gape > 0) B.gape = Math.max(B.gape, H.gape.black - 4.5); const n = Math.min(H.leak, B.boss.hp - 1); B.boss.hp -= n; B.fire = B.boss.hp / B.boss.maxHp; B.leakT = z.t; B.leakFrom = [s.pts[0][0], s.pts[0][1]]; W.log('The stump burns black. Some of the hydra\'s fire runs out of it and down its side, and that much is gone for good.', 'c-good'); z.float(MID, BODY.y - 2, '-' + n, '#ffd070', 1.2); fx.shake(z, 6, 0.4); console.log('[fire] a black stump lets out', n, 'more; fire left', B.boss.hp); }
  // ---- after a fall its belly hangs open, low down, where you can reach it from the floor: blows go in and what they let out is gone for good. Never the last of it: it's a head that has to end it
  const SLIT = [' ▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄▄ ', '██*****************************████'.slice(0, 2) + '*'.repeat(33) + '██', ' ▀' + '*'.repeat(33) + '▀ '];
  function gapes(z, B, dt) {
    const e = B.slit; if (!(B.gape > 0)) { if (e) { z.remove(e); B.slit = null; } return; } B.gape -= dt;
    if (!e) { let low = foot(MID); while (z.tileSolid(MID, low)) low++; low -= 2; B.slit = z.spawn({ kind: 'enemy', enemy: 'twhydrabelly', id: 'tw_hydrabelly', x: MID, y: low, sprite: SLIT, spriteAnchor: { x: 18, y: 1 } }); W.logOnce('hydra:gape', 'The plates low down on the hydra\'s belly have come apart, and it\'s all fire in there.', 'c-acc'); }
    if (B.gape <= 0 || B.gapeLeft <= 0) { B.gape = 0; if (B.slit) z.remove(B.slit); B.slit = null; B.knitT = Math.min(B.knitT, 0); fx.shake(z, 3, 0.2); }
  }
  G.registerEnemy({ id: 'twhydrabelly', dayOk: true, name: 'its belly', glyph: '*', color: '#ffe8a0', hp: 9999, atk: 0, def: 0, speed: 0, sight: 0, unique: false, footprint: true, spriteOnly: true, spriteWhole: true, spriteBg: '#d8601a', noSting: true, noReel: true, drops: {}, desc: 'The hydra\'s belly, where the plates have come apart. The gap is wide enough to put your arm in, and full of fire.', onFlash: (e) => { e.stun = 0; }, ai: () => {},
    onDamage: (e, amount, o, z) => { const B = z.hydra; if (!B || B.over || !(B.gape > 0)) return 0; const n = Math.min(Math.max(1, Math.round(amount / (A.KIT.branch.atk * (B.f ? B.f.hp : 1)) * H.gape.each)), B.gapeLeft, B.boss.hp - 1); if (n <= 0) return 0; B.gapeLeft -= n; B.boss.hp -= n; B.fire = B.boss.hp / B.boss.maxHp; B.leakT = z.t; const at = o.at || { x: z.player.x, y: e.y }; z.float(at.x, at.y - 2, '-' + n, '#ffd070', 0.8); fx.bits(z, at.x, at.y, { n: 12, glyphs: '*\'', colors: ['#ffd070', '#ff8a30'], speed: 20, life: 0.5 }); console.log('[fire] a blow in the belly lets out', n, '; fire left', B.boss.hp); return 0; } });
  // the plates of its belly draw together again and it gets some of its fire back, never more than its step's `regrow` of what the last fall cost. A black stump holds them open
  function knit(z, B, dt) {
    B.black = B.stumps.some((s) => s.held > 0); if (!B.loose || B.black || B.gape > 0) return; B.knitT += dt; if (B.knitT < H.knit.each) return;
    B.knitT = 0; B.loose--; B.boss.hp = Math.min(B.boss.maxHp, B.boss.hp + 1); B.fire = B.boss.hp / B.boss.maxHp; z.float(MID + rnd(-12, 12), BODY.y - 1, '+1', '#7ff0d8', 0.9); W.logOnce('hydra:knit', 'The plates of the hydra\'s belly are closing again, and it\'s getting some of its fire back.', 'c-bad');
  }
  function stepStumps(z, B, dt) {
    for (const d of B.dying.slice()) if (z.t - d.t0 > 1.1) { B.dying.splice(B.dying.indexOf(d), 1); layNeck(z, B, d); }
    for (const s of B.stumps.slice()) {
      if (s.held > 0 && s.t > 0) { s.held -= dt; if (s.held < H.crack && !s.cracks) { s.cracks = true; W.log('A black stump is starting to crack and glow red, and it needs burning again.', 'c-bad'); } if (s.held > 0) { s.k = Math.min(0.7, s.k + dt * 0.02); continue; } s.held = -1; s.t = H.swell; }   // charred: it waits, and comes with three
      s.t += dt; s.hidden = s.t < 0; const k = ease(clamp(s.t / 0.5, 0, 1)); s.pts = s.from.map((q, i) => [q[0] + (s.to[i][0] - q[0]) * k, q[1] + (s.to[i][1] - q[1]) * k]); const e = s.pts[s.pts.length - 1]; s.x = e[0]; s.y = e[1]; s.k = clamp(s.t / H.swell, 0, 1);
      if (s.t >= H.swell && !B.over) open(z, B, s);
    }
  }
  // two where there was one: the kind it was, and one of the next kind along
  function open(z, B, s) {
    B.stumps.splice(B.stumps.indexOf(s), 1); B.trunks.push({ pts: s.to, w: s.w }); const e = s.to[s.to.length - 1], kinds = s.held ? [s.kind] : [s.kind, NEXT[s.kind]];   // burnt black, it grows back all the same, but one for one: that's what the burning wins
   
    kinds.forEach((k, i) => { const h = makeHead(B, k, clamp(s.seat + (i - (kinds.length - 1) / 2) * 12, 12, HW - 13), e, s.gen + 1); h.wet = 3; h.rest = 0.3 * i; }); W.log(s.held ? 'The black stump breaks open, and only one head comes out of it.' : 'The stump splits in two, and a new head comes out of each half.', 'c-bad'); console.log('[fire] a stump opens:', kinds.join(' and ') + ';', B.heads.length, 'up'); B.roarT = 1.2;
  }
  function roar(z, B) {   // every head it has, low over the floor in a row, wide open
    const L = B.heads.slice().sort((a, b) => a.seat - b.seat), ranks = L.length > 11 ? 2 : 1, per = Math.ceil(L.length / ranks), gap = Math.min(17, 150 / per); L.forEach((h, i) => { if (h.state === 'sunk' && h.hole) { h.hole.headed = null; h.hole.st = 'rest'; h.hole.t = 0; } offFloor(z, h); quiet(h); const c = Math.floor(i / ranks), x = Math.round(MID + (c - (per - 1) / 2) * gap); h.at = { x, y: foot(x) + (Math.abs(x - MID) < BODY.rx + 6 ? 9 : 6) + (i % ranks) * 7 }; h.state = 'roar'; h.sore = 0; h.t = 0; h.run = null; h.glow = 1; h.keep = null; }); B.keep = L; B.gap = gap; if (B.boss.hp <= H.last) B.pass = { t: -H.roar, i: 0, order: L.concat(L.slice().reverse()) }; console.log('[fire] it roars with', L.length, B.pass ? 'and breathes along the hill' : '');
  }
  // what is left of a neck lies across the floor: a low wall. H.necks at most
  // (it lies five rows clear of where the jets rest their jaws, or nobody could get at the mouths; and its gaps are at the same columns in every neck, so that two side by side don't plug each other's)
  const stoneAt = (z, X, Y) => z.entities.some((e) => e.kind === 'firelid' && Math.abs(X - e.x) <= 6 && Math.abs(Y - e.y) <= 2);   // a stone and one cell round it: nothing falls or opens there, or it could never be shoved again
  function layNeck(z, B, d) {
    const x0 = clamp(Math.round(d.h.x) - 18, 4, HW - 40), y = clamp(Math.round(d.h.y) + 11, foot(d.h.x) + 20, HH - 5), q = { cells: [] }; for (let j = 0; j < 2; j++) for (let i = 0; i < 36; i++) { const x = x0 + i, Y = y + j; if (!onFloor(x, Y) || x % 12 > 9 || (Math.abs(x - z.player.x) < 3 && Math.abs(Y - z.player.y) < 2) || 'uoOB'.includes(map[Y][x]) || stoneAt(z, x, Y)) continue; q.cells.push([x, Y, z.tileAt(x, Y).ch]); z.setTile(x, Y, j ? 'n' : 'N'); }
    B.fallen.push(q); if (B.fallen.length > H.necks) for (const [x, Y] of B.fallen.shift().cells) z.setTile(x, Y, map[Y][x]); fx.wave(z, d.h.x, y, { r: 24, t: 0.5, glyphs: '░·', color: '#8a7a80' }); fx.shake(z, 5, 0.3);
  }

  // ---------------------------------------------------------------- what they do to you
  const stepOf = (B) => H.steps[Math.min(H.steps.length - 1, B.f ? B.f.step : 0)];   // what this step adds: fire, pecks, heads down, healing
  const R = (B, how) => A.raw('fire', how) * (B.f ? B.f.atk : 1), few = (B) => (B.shut ? 1 + B.shut / 9 : 1);
  function quiet(h) { h.flame = h.aimed = null; if (h.blow) { h.blow.cancel(); h.blow = null; } h.forced = false; h.spat = 0; }
  function strike(z, B, h, dt) {
    const p = z.player, top = h.y + size(h, 'down').h / 2;
    if (h.forced || h.kind === 'jet') {
      // two seconds of smoke and small flames, then five of fire from the jaw to the edge of the floor, its far end creeping after you
      const far = HH - 7, t = h.t + (h.forced ? 1 : 0), want = (() => { const k = clamp((p.y - top) / (far - top), 0.25, 1); return h.x + clamp((p.x - h.x) / k, -42, 42); })();   // no further than about halfway to lying flat: past that it would be one row thick
     
      if (h.aim == null || t < 1.1) h.aim = clamp(want, 6, HW - 7); else if (h.forced) h.aim = h.x + Math.sin(t * 1.6) * 34; else h.aim += clamp(want - h.aim, -H.jetAim * dt, H.jetAim * dt);
      h.glow = clamp(t / 2, 0, 1); const w = F.by(H.jet, B.heads.length) * few(B) * (stepOf(B).wide || 1), C = [], wide = Math.hypot(1, (h.aim - h.x) / ((far - top) * AS)); let len = 0; for (let y = Math.ceil(top); y < HH; y++) { const k = (y - top) / (far - top), cx = h.x + (h.aim - h.x) * k, half = (3.5 + (w / 2 - 3.5) * Math.min(1, k)) * wide; if (!onFloor(Math.round(cx), y)) break; if (z.tileAt(Math.round(cx), y).name === 'a neck') break; len++; for (let x = Math.ceil(cx - half); x <= cx + half; x++) if (onFloor(x, y)) C.push([x, y, k, Math.abs(x - cx) / half]); }
      h.aimed = t > 1.1 && t < 2 ? C : null; h.flame = t >= 2 ? C : null;
      if (h.flame) { if (h.flame.some((c) => c[0] === p.x && c[1] === p.y) && z.t >= (B.burnT || 0)) { const how = RL.hurt(z, { raw: R(B, 'medium') * few(B), name: 'the hydra\'s fire', by: B.boss, heavy: false }); if (how !== 'none') B.burnT = z.t + H.burn; } }
      if (t >= 7) goUp(z, h); return;
    }
    if (h.kind === 'bite') {   // it lies there with its mouth open, and then it sweeps
      if (h.t >= h.stay - A.MARK && !h.blow) { const q = size(h, 'down'), x0 = h.dir > 0 ? h.x - 4 : h.x - q.w / 2 - 24; h.blow = RL.blow(z, { cells: RL.rect(Math.round(x0), Math.round(h.y) - 4, Math.round(q.w / 2 + 28), 9).filter((c) => { const X = c.x != null ? c.x : c[0], Y = c.y != null ? c.y : c[1]; return onFloor(X, Y); }), tell: A.MARK, raw: R(B, 'worst'), name: 'the hydra\'s jaws', by: B.boss, heavy: true, knock: 5, from: { x: h.x, y: h.y }, until: () => h.state !== 'down', onLand: (zz, how, cells) => { sweep(z, B, h); h.blow = null; if (h.state !== 'down') return; if (B.f && B.f.step >= 2 && how === 'none' && !(B.heads.length <= 4 && B.heads.some((o) => o !== h && jetting(o)))) { console.log('[fire] head', h.id, 'drags round into a jet'); h.forced = true; h.aim = null; h.t = 0.1; return; } goUp(z, h); } }); }
      if (h.t > h.stay + 3 && !h.blow) goUp(z, h); return;
    }
    // bombs: its throat swells once for each
    const n = F.by(H.bombs, B.heads.length); h.glow = 0.4 + 0.6 * Math.max(0, Math.sin(h.t / 0.9 * Math.PI)); if ((h.spat || 0) < n && h.t > 0.9 * (h.spat || 0) + 0.8) { h.spat = (h.spat || 0) + 1; spit(z, B, h, top); } if (h.t >= h.stay) goUp(z, h);
  }
  function sweep(z, B, h) {
    const d = h.dir, x0 = h.x + d * 6, y0 = Math.round(h.y); fx.shake(z, 7, 0.3); fx.add(z, { life: 0.4, layer: 'air', draw(pen, t, k) { const S = FX.HEADS.bite, sp = d < 0 ? S.flip.down : S.down, cx = Math.round(x0 + d * 30 * k); for (let j = 3; j < 10; j++) for (let i = 0; i < 30; i++) { const c = sp[j][i + (d > 0 ? 3 : 0)]; if (c && 'VA_-:><'.includes(c)) pen.put(cx - 15 + i, y0 - 6 + j, c, [255, 240, 220], [120, 20, 26]); } for (let i = 0; i < 26 * k; i++) for (const j of [-3, 3]) pen.put(Math.round(x0 + d * i), y0 + j, '═', [255, 220, 190], null); } });
    for (let i = 0; i < 5; i++) hole(z, B, Math.round(x0 + d * (8 + i * 6)), y0 + (i & 1), 2, 1);   // tooth marks, with gaps you can walk through
  }
  // the crust breaks and stays broken: the oldest holes set again when there are too many. Never under you
  function hole(z, B, x, y, w, h) { for (let b = 0; b < h; b++) for (let a = -w; a <= w; a++) { const X = x + a, Y = y + b, c = z.inside(X, Y) && map[Y][X]; if (!c || !onFloor(X, Y) || 'uoOBD'.includes(c) || z.tileSolid(X, Y) || stoneAt(z, X, Y) || (Math.abs(X - z.player.x) < 3 && Math.abs(Y - z.player.y) < 2)) continue; z.setTile(X, Y, 'p'); B.holes.push([X, Y, z.t]); } while (B.holes.length > 45) { const [X, Y] = B.holes.shift(); if (z.tileAt(X, Y).ch === 'p') z.setTile(X, Y, map[Y][X]); } }

  // ---- bombs: they roll at you and burst when the fuse is out. Hit one and it goes the way you're facing
  const BOMB = [' .o. ', '(@@@)', " '-' "];
  function spit(z, B, h, y) { const x = Math.round(h.x + (z.player.x >= h.x ? 6 : -6)); z.spawn({ kind: 'enemy', enemy: 'twhydrabomb', id: 'tw_hydrabomb' + (++B.n), x, y: Math.min(HH - 9, Math.ceil(y) + 2), sprite: BOMB, spriteAnchor: { x: 2, y: 1 }, fuse: H.fuse, sub: 0 }); }
  function burst(z, B, e) {
    if (e.dead) return; if (e.mark) { e.mark.cancel(); e.mark = null; } z.remove(e); e.dead = true; fx.shake(z, 5, 0.25); fx.wave(z, e.x, e.y, { r: H.burst / 2 + 3, t: 0.35, glyphs: '*^', color: '#ffb040' }); fx.bits(z, e.x, e.y, { n: 26, speed: 34, glyphs: '*\'.', colors: ['#ffd070', '#ff8a30', '#6a5058'] }); hole(z, B, e.x, e.y, 3, 2);
    for (const s of B.stumps) if (Math.abs(s.x - e.x) < 17 && e.y < foot(e.x) + 9) char(z, B, s, 'a bomb');
  }
  G.registerEnemy({ id: 'twhydrabomb', dayOk: true, name: 'a bomb', glyph: '@', color: '#ffb040', hp: 9999, atk: 0, def: 0, speed: 0, sight: 0, unique: false, footprint: true, spriteOnly: true, spriteWhole: true, spriteBg: '#5a1c0c', noSting: true, noReel: true, drops: {}, desc: 'A ball of fire with a crust on it, about to burst.', onFlash: (e) => { e.stun = 0; },
    onDamage: (e, n, o, z) => { const p = z.player, dx = Math.abs(e.x - p.x) > Math.abs(e.y - p.y) * AS ? Math.sign(e.x - p.x) : 0; e.fly = { dx, dy: dx ? 0 : Math.sign(e.y - p.y) || -1 }; e.fuse = 3; if (e.mark) { e.mark.cancel(); e.mark = null; } return 0; },
    ai: (e, z, dt) => {
      const B = z.hydra, p = z.player; if (!B || B.over) return z.remove(e); e.fuse -= dt; e.color = beat(z.t, e.fuse < 1.4 ? 12 : 4) % 2 ? '#fff0b0' : '#ff8a30';
      e.sub += dt * (e.fly ? 52 : 10); while (e.sub >= (e.fly ? (e.fly.dy ? AS : 1) : 1)) {
        let dx, dy; if (e.fly) { dx = e.fly.dx; dy = e.fly.dy; e.sub -= dy ? AS : 1; } else { const ax = p.x - e.x, ay = (p.y - e.y) * AS; dx = Math.abs(ax) >= Math.abs(ay) ? Math.sign(ax) : 0; dy = dx ? 0 : Math.sign(ay); e.sub -= dy ? AS : 1; if (Math.hypot(ax, ay) < 5) break; }
        const X = e.x + dx, Y = e.y + dy, h = B.heads.find((q) => q.ent && W.occupies(q.ent, X, Y)); if (h) { if (e.fly) { const S = h.ent.sprite, i = X - h.ent.x + h.ent.spriteAnchor.x, j = Y - h.ent.y + h.ent.spriteAnchor.y, inn = FX.hit(S, i, j); burst(z, B, e); if (inn) { h.burnt = true; console.log('[fire] a bomb goes into the mouth of', h.id); z.float(h.x, h.y, 'gulp', '#ffd070', 0.8); hurtHead(z, B, h, H.bombBlows); h.burnt = false; } return; } break; }
        if (!onFloor(X, Y) || z.tileAt(X, Y).name === 'a neck') { if (e.fly) return burst(z, B, e); break; } e.x = X; e.y = Y;
      }
      if (e.fly) { if (e.fuse <= 0) burst(z, B, e); return; }
      if (e.fuse < 1.2 && !e.mark) e.mark = RL.blow(z, { cells: RL.disc(e.x, e.y, H.burst), tell: 1.2, raw: R(B, 'medium'), name: 'a bomb', by: B.boss, heavy: false, knock: 3, from: { x: e.x, y: e.y }, onLand: () => { e.mark = null; burst(z, B, e); } });
      if (e.mark) e.sub = 0;
    } });

  // ---- a stump charred over, and a throat stopped
  function char(z, B, s, how) { if (s.held > H.crack || s.t < 0) return; if (s.held > 0) { s.held = H.held; s.cracks = false; W.log('The stump burns over again, and holds.', 'c-good'); console.log('[fire] a black stump is burnt again by', how); return; } s.held = H.held; console.log('[fire] a stump is charred by', how); leak(z, B, s); fx.bits(z, s.x, s.y, { n: 18, glyphs: '*\'', colors: ['#ff9a40', '#4a4048'] }); }
  // a lid shoved against an open jet: its fire comes out of the next head along the hill that is up and shut
  F.hydra = { plug(z, e, dx, dy) {
    const B = z.hydra; if (!B || B.over || e.kind !== 'firelid') return false; const w = e.spriteAnchor, h = B.heads.find((q) => q.ent && q.state === 'down' && (q.kind === 'jet' || q.forced) && [1, 2, 3, 4].some((k) => e.sprite.some((r, j) => Array.from(r).some((c, i) => { if (c === ' ') return false; const X = e.x - w.x + i + dx * k, Y = e.y - w.y + j + dy * k; return W.occupies(q.ent, X, Y) && FX.hit(q.ent.sprite, X - q.ent.x + q.ent.spriteAnchor.x, Y - q.ent.y + q.ent.spriteAnchor.y); }))));
    if (!h) return false; const L = B.heads.slice().sort((a, b) => a.seat - b.seat), i = L.indexOf(h), next = L.slice(i + 1).concat(L.slice(0, i).reverse()).find((q) => q.state === 'up' && q.grow >= 1); quiet(h); h.state = 'stopped'; h.t = 0; h.rest = 0; W.log('The stone goes into the head\'s mouth, and its throat swells up behind it.'); fx.shake(z, 5, 0.3);
    if (next) { const at = landing(z, B, next); if (at) { next.at = at; next.state = 'lean'; next.t = H.lean - 0.5; next.willForce = true; } const a = Math.min(h.seat, next.seat), b = Math.max(h.seat, next.seat); for (const s of B.stumps) if (s.seat > a && s.seat < b) char(z, B, s, 'the next throat along'); console.log('[fire] head', h.id, 'is stopped; its fire goes to', next.id); }
    // the lid goes in with it, and is spat back a little later along a mark
    const id = e.id; z.remove(e); B.spit = B.spit || []; B.spit.push({ id, t: H.lidBack, x: h.x, y: h.y }); return true;
  } };
  function lidsBack(z, B, dt) { for (const q of (B.spit || []).slice()) { q.t -= dt; if (q.t > 0 || q.gone) continue; q.gone = true; const p = z.player, tx = clamp(p.x, 30, HW - 31), ty = clamp(p.y, foot(tx) + 8, HH - 12), cells = [], n = 40; for (let i = 6; i <= n; i++) { const x = Math.round(q.x + (tx - q.x) * i / n), y = Math.round(q.y + (ty - q.y) * i / n); for (let a = -4; a <= 4; a++) if (onFloor(x + a, y)) cells.push({ x: x + a, y }); }
    RL.blow(z, { cells, tell: A.MARK, raw: R(B, 'medium'), name: 'a millstone', by: B.boss, heavy: false, knock: 3, onLand: () => { let y = ty; while (z.player.x > tx - 7 && z.player.x < tx + 7 && Math.abs(z.player.y - y) < 3 && y < HH - 9) y++; F.lid(z, q.id, tx, y, true); fx.shake(z, 5, 0.3); } }); B.spit.splice(B.spit.indexOf(q), 1); } }

  // ---- the last of the fire: after a roar they breathe one after another, along the hill and back. Each is marked; run ahead of it, or go in between two that have stopped
  function passStep(z, B, dt) {
    const q = B.pass; q.t += dt; while (q.i < q.order.length && q.t >= q.i * 0.42) { const h = q.order[q.i++]; if (!B.heads.includes(h) || h.state !== 'roar') continue;   // one you've cut has shut its mouth: there's a gap to stand in where it was
      const w = Math.max(6, Math.round(B.gap - 2)), cells = []; for (let y = h.at.y + 4; y < HH; y++) for (let x = Math.round(h.at.x - w / 2); x <= h.at.x + w / 2; x++) if (onFloor(x, y)) cells.push({ x, y }); RL.blow(z, { cells, tell: 0.9, raw: R(B, 'medium'), name: 'the hydra\'s fire', by: B.boss, heavy: false, until: () => B.over, onLand: () => { const c = cells.map((c) => [c.x, c.y, (c.y - h.at.y) / 30, Math.abs(c.x - h.at.x) / (w / 2)]), t1 = z.t + 0.45; h.flame = c; h.flameT = t1; } }); }
    for (const h of B.heads) if (h.flame && h.flameT && z.t > h.flameT) { h.flame = null; h.flameT = 0; } if (q.i >= q.order.length && q.t > q.order.length * 0.42 + 1.6) { B.pass = null; for (const h of B.heads) { h.flame = null; if (h.state === 'roar') goUp(z, h); } }
  }

  // ---- how it begins and how it ends
  function wake(z, B, dt) {
    const p = z.player; B.wakeT = (B.wakeT || 0) + dt; if (B.wakeT > 1.2) B.heads[0].state = 'up'; if (B.wakeT > 2) B.heads.forEach((h) => { h.state = 'up'; h.rest = Math.max(h.rest, 1); });
    if (B.wakeT > 2.2 && p.x > ARRIVE.x + 8) { B.asleep = false; door(z, 'f'); W.log('Fire shoots up across the way you came in.', 'c-bad'); fx.shake(z, 6, 0.5); console.log('[fire] the fight begins'); }
  }
  // while it's there, only somebody who stays in the way out for a second goes out by it: nobody backs out of the fight by accident
  const goOut = () => { const c = G.data.zones.tw_fire.entries.hill; G.enterZone('tw_fire', c.x, c.y); };
  function leaving(z, B, dt) { const p = z.player; B.out = z.tileAt(p.x, p.y).name === 'the way out' ? (B.out || 0) + dt : 0; if (B.out > 1) { B.out = 0; goOut(); return true; } return false; }
  const door = (z, c) => { for (let y = DOOR.y - 3; y <= DOOR.y + 3; y++) for (let x = 0; x < ARRIVE.x; x++) if (map[y][x] === 'D') z.setTile(x, y, c || 'D'); };
  function ending(z, B, dt) {
    if (B.heap) { if (B.thumb != null) B.thumb += dt; else if (z.t - B.heapT > 4) { B.thumb = 0; W.log('Something about the size of your thumb puts its head out between two stones, looks at you, and goes in again.'); } return; }
    if (B.endT == null) { B.endT = 0; z.telegraphs.length = 0; if (z.fireVents) z.fireVents.cold = true; for (const h of B.heads) { quiet(h); if (h.ent || h.state !== 'up') goUp(z, h); } B.crowd = fx.add(z, { life: 1e9, layer: 'air', until: () => B.heap || B.gone, draw: (pen) => FX.crowd(pen, B, clamp((B.endT - 1.5) / 4.5, 0, 1)) }); W.log('The red goes out of the hydra\'s belly, but the stump swells all the same.'); }
    const was = B.endT, at = (t) => was < t && B.endT >= t; B.endT += dt; for (const h of B.heads) h.rest = 9; for (const t of [2.5, 4, 5, 5.8]) if (at(t)) fx.shake(z, t * 1.4, 0.5); if (at(3)) W.log('New heads keep on coming, all along the hill, but there\'s nothing in any of them except smoke.');
    if (at(6.4)) { fx.shake(z, 14, 1.4); fx.bits(z, MID, 6, { n: 160, w: 130, h: 8, speed: 16, life: 1.5, glyphs: '▒▓▼', colors: ['#6a5058', '#8a7078', '#4a363e'] }); fx.wave(z, MID, 18, { r: 90, t: 1.3, glyphs: '░▒', color: '#8a7a80', thick: 9 }); W.log('The whole hill leans over and comes down on top of the hydra.'); }
    if (B.endT > 7.2) { B.heap = true; B.heapT = z.t; B.heads.length = B.stumps.length = 0; for (const [X, Y] of B.holes) z.setTile(X, Y, map[Y][X]); door(z); B.boss.dead = true; z.remove(B.boss); if (F.after) F.after(z); }
  }

  // ---------------------------------------------------------------- the fight, a step at a time
  function step(z, B, dt) {
    { const p = z.player, w = B.was || [p.x, p.y], v = B.vel || [0, 0], a = Math.min(1, dt * 6); if (dt > 0) B.vel = [v[0] + (clamp((p.x - w[0]) / dt, -40, 40) - v[0]) * a, v[1] + (clamp((p.y - w[1]) / dt, -25, 25) - v[1]) * a]; B.was = [p.x, p.y]; }   // which way you're going, and how fast
    { const top = W.viewFrom(z, z.player.x, z.player.y)[1], want = clamp(top - 6, 0, 11); B.stoop = (B.stoop || 0) + clamp(want - (B.stoop || 0), -6 * dt, 6 * dt); }   // in a short window they lean down to look at you, so that you can see them do it
    if (!B.heap && leaving(z, B, dt)) return;
    if (B.asleep) wake(z, B, dt); if (B.over) { if (B.slit) { z.remove(B.slit); B.slit = null; } ending(z, B, dt); if (B.heap) return; } settle(B, dt); for (const h of B.heads.slice()) stepHead(z, B, h, dt); stepStumps(z, B, dt); if (B.asleep || B.over) return; scorch(z, B); while (B.holes.length && z.t - B.holes[0][2] > 15) { const [X, Y] = B.holes.shift(); if (z.tileAt(X, Y).ch === 'p') z.setTile(X, Y, map[Y][X]); }   // the crust sets again, so the floor by the jaws doesn't go for good
    lidsBack(z, B, dt); slides(z, B, dt); gapes(z, B, dt); if (B.pass) return passStep(z, B, dt);
    if (B.roarT != null) { B.roarT -= dt; if (B.roarT <= 0) { B.roarT = null; roar(z, B); } return; }
    if (B.heads.some((h) => h.state === 'roar')) return; knit(z, B, dt); pecks(z, B, dt); if (B.f && B.f.step >= 2) bat(z, B);
    if ((B.sendT = (B.sendT || 0) - dt) > 0) return;
    const n = busy(B), most = H.down(B.heads.length) + stepOf(B).down; if (n >= most) return; if (!n) for (const h of B.heads) if (h.rest < 30) h.rest = Math.min(h.rest, 0.3);   // never a lull with nothing down
    const h = pick(z, B); if (!h) return;
    // with few heads a place is kept for the one you have hurt, so that it can be back before it heals
    if (n === most - 1 && !h.wound && B.heads.some((o) => o !== h && o.wound > 0 && fresh(z, o) && ['up', 'back'].includes(o.state))) return;
    send(z, B, h); B.sendT = H.send;
  }
  function begin(z, o = {}) {
    const boss = z.find('tw_hydra'), B = z.hydra = { n: 0, heads: [], stumps: [], trunks: [], dying: [], fallen: [], holes: [], falls: 0, fire: 1, boss, body: BODY, asleep: !!o.asleep, gone: false };
    const T = []; for (let i = 0; i <= 150; i++) { const t = i / 150; T.push([MID + 24 + t * 56, foot(MID + 24 + t * 56) - 1.5 - 1.6 * Math.sin(t * 9) - t * 1.5]); } B.tail = T;
    B.f = o.f || null; const st = B.f ? B.f.step : 0; if (B.f) { boss.maxHp = boss.hp = H.fire + stepOf(B).fire + H.more * B.f.extra; } [[38, [MID - 22, 12]], [90, [MID, 11]], [140, [MID + 22, 12]], [116, [MID + 12, 11]], [64, [MID - 12, 11]]].slice(0, 3 + st * H.startStep).forEach(([s, base], i) => { const h = makeHead(B, H.start[i], s, base, 0); h.grow = 1; h.x = s; h.y = seatY(h); h.state = o.asleep ? 'sleep' : 'up'; h.rest = i * 1.2; }); FX.hydra(z, B); return B;
  }
  const byHand = (o) => o.src === 'melee';
  G.registerEnemy({ id: 'twhydra', dayOk: true, name: 'hydra', glyph: 'H', color: '#4a60ba', hp: H.fire, atk: 0, def: 0, speed: 0, sight: 200, boss: true, unique: false, noSting: true, noReel: true, spriteOnly: true, drops: {}, desc: 'A hill of midnight-blue plates, with fire in the cracks of its belly. It never moves from its place, but it can reach a long way.',
    onFlash: (e) => { e.stun = 0; }, onDamage: () => 0, ai: (e, z, dt) => { e.atkCd = 99; if (z.hydra) step(z, z.hydra, dt); } });
  G.registerEnemy({ id: 'twhydrahead', dayOk: true, name: 'hydra\'s head', glyph: 'H', color: '#6a82d6', hp: 9999, atk: 0, def: 0, speed: 0, sight: 0, footprint: true, spriteOnly: true, spriteWhole: true, spriteBg: '#1a2258', noSting: true, noReel: true, drops: {}, desc: 'One of the hydra\'s heads. The others are watching to see how it gets on.',
    onFlash: (e) => { e.stun = 0; }, ai: () => {},
    onDamage: (e, amount, opts, z) => {
      const B = z.hydra, h = e.h; if (!B || !h || h.ent !== e) return 0; if (h.hat) { const p = z.player, side = Math.abs(p.y - e.y) * 2 < Math.abs(p.x - e.x) || !p.dy; h.hitT = 0.1; z.float(e.x, e.y - 6, 'clonk', '#e8dcd0', 0.8); fx.shake(z, 4, 0.2); W.logOnce('hydra:hat', 'You hit the stone, and it flies off the head the way you were facing.', 'c-good'); hatOff(z, h, side ? Math.sign(e.x - p.x) || 1 : 0, side ? 0 : p.dy); return 0; } const at = opts.at, soft = !!at && FX.hit(e.sprite, at.x - e.x + e.spriteAnchor.x, at.y - e.y + e.spriteAnchor.y), blow = amount / (A.KIT.branch.atk * (B.f ? B.f.hp : 1)), n = blow * (soft ? 1 : H.skin);
      if (!soft) W.logOnce('hydra:hard', 'Your blow skids off the hydra\'s plates.', 'muted'); z.float(at ? at.x : e.x, (at ? at.y : e.y) - 1, soft ? Math.round(amount) : '~', soft ? '#f4d35e' : '#8c86a8', 0.55); hurtHead(z, B, h, n, opts.crit); return 0;
    } });

  // ---------------------------------------------------------------- the zone
  const rock = (o) => Object.assign({ tile: '#', opaque: false }, o);
  G.registerZone({
    id: 'tw_fire1', name: 'the hydra\'s hill', scale: 3, camera: () => [0, -(Math.round(W.VIEW_H / 2) - 5)],   // you're low in the view, five rows from the bottom, in any window: what matters is above you
    realm: 'fire', wakes: true, sky: false, ambient: 0.62, ambientColor: '#ffb8a0', music: 'twilight-glade', map, spawn: ARRIVE, entries: { fen: ARRIVE },
    legend: Object.assign({}, ...'─│╲╱'.split('').map((g, i) => ({
      [i + 1]: { tile: '_', glyph: g, color: ['#a07c78', '#94726e', '#aa8682'], bg: ['#2a1c20', '#271a1e'], name: 'the edge of a wave', desc: 'The edge of a wave of lava, which ran out this far and set.' },
      [i + 5]: { tile: '_', glyph: g, color: ['#ff8a3a', '#f0702a', '#ffa850'], bg: ['#5a1c0c', '#4a160a'], name: 'a crack', desc: 'A crack, red at the bottom.' },
    })), {
      R: rock({ glyph: '▓', color: ['#3a2a30', '#33242a', '#42303a'], bg: ['#140c10'], name: 'the hill', desc: 'The hill is black rock, with its whole side cut clean off.' }),
      h: rock({ glyph: '·', color: ['#241826'], bg: ['#1c121d', '#1a111b', '#1e141f'], name: 'the inside of the hill', desc: 'The back of the hill, a long way in.' }),
      l: rock({ glyph: '─', color: ['#4c3340', '#432d3a'], bg: ['#1c121d', '#1e141f'], name: 'the inside of the hill', desc: 'Layers of rock, sagging in the middle where the weight is.' }),
      s: rock({ glyph: '▒', color: ['#5c454e', '#553f48', '#644c55'], bg: ['#2a1c23'], name: 'stone spikes', desc: 'Stone spikes hanging along the lip of the hill, all pointing down.' }),
      B: rock({ glyph: '·', color: ['#1a2258'], bg: ['#10163c'], name: 'the hydra', desc: 'The hydra\'s plates are the size of table tops, and warm to stand near.' }),
      g: { tile: '_', glyph: '▂', color: ['#5a4048', '#523a42'], bg: ['#1d1216'], name: 'the foot of the hill', desc: 'The foot of the hill, where the floor starts.' },
      '.': { tile: '_', glyph: '·', color: ['#4a3a42', '#43343c'], bg: ['#150f13', '#140e12'], name: 'set lava', desc: 'Smooth black lava, warm through your boots.' },
      a: { tile: '_', glyphs: ',.\'', color: ['#5c4a50', '#544248'], bg: ['#150f13'], name: 'cinders', desc: 'Loose cinders that squeak when you walk on them.' },
      v: { tile: '_', glyph: '·', color: ['#3a2c32'], bg: ['#0c080b'], name: 'set lava', desc: 'Smooth black lava, warm through your boots.' },
      u: { tile: '_', glyph: '░', color: ['#8a6a5a', '#7a5c50'], bg: ['#2a1a16'], name: 'scorched stone', desc: 'A wide ring of scorched stone.' },
      o: { tile: '_', glyph: '▒', color: ['#a8887a', '#98786c'], bg: ['#35221c'], name: 'the rim of a vent', desc: 'A rim of melted stone.' },
      O: { tile: '_', glyph: '*', color: ['#ff9a40', '#ff7a2a', '#ffc060'], bg: ['#7a240c', '#8e2e10'], name: 'a vent', desc: 'A vent going down to the fire, with a crust over it that takes your weight.' },
      f: rock({ low: true, glyphs: '^*', color: ['#ffc060', '#ff8a30'], bg: ['#a03408', '#c04a10'], name: 'fire', desc: 'Fire, right across the way you came in.' }),
      p: rock({ low: true, glyphs: '  .', color: ['#d8521e'], bg: ['#050204', '#070305'], name: 'a hole in the floor', desc: 'A hole in the crust. It\'s a long way down to where the light comes from.' }),
      N: rock({ low: true, glyph: '▀', color: ['#9aa6d8', '#8c98cc'], bg: ['#2a3050'], name: 'a neck', desc: 'The neck of a head that was looking at you a minute ago.' }), n: rock({ low: true, glyphs: '=#=', color: ['#4c5688', '#454e7e'], bg: ['#171b34'], name: 'a neck', desc: 'The neck of a head that was looking at you a minute ago.' }),
      D: { tile: ':', glyph: '·', color: ['#c08a70'], bg: ['#22140f'], name: 'the way out', desc: 'The way out to the ash.', onStep: () => { const B = W.zone.hydra; if (B && !B.heap) { W.logOnce('hydra:out', 'That\'s the way out, but the hydra is still looking at you.', 'muted'); return; } goOut(); } },
    }),
    entities: [{ kind: 'enemy', enemy: 'twhydra', id: 'tw_hydra', x: MID, y: 15, unique: false, when: () => RL.standing('hydra') }],
    onEnter(z) {
      fx.clear(z); z.hydra = null; for (const e of z.entities.slice()) if (e.kind === 'firelid') z.remove(e); const shut = F.bigShut ? F.bigShut() : [false, false, false], boss = z.find('tw_hydra');
      if (!boss) { const B = z.hydra = { heads: [], stumps: [], trunks: [], dying: [], body: BODY, tail: [], over: true, heap: true, heapT: -99, gone: false }; FX.hydra(z, B); return; }
      const B = begin(z, { asleep: true, f: RL.fight('hydra', boss, z) }); B.shut = shut.filter(Boolean).length;
      VENTS.forEach((v, i) => { const e = F.lid(z, 'tw_hydralid' + i, shut[i] ? v.x : v.x + (i === 2 ? -17 : 17), shut[i] ? v.y : v.y + 1, true); if (shut[i]) e.seat = 'h' + i; });
      F.vents.start(z, VENTS.map((v, i) => ({ id: 'h' + i, x: v.x, y: v.y, w: H.ventW, to: 'h' + (i + 1) % 3, tallN: 13, tallW: v.y - 8 })), { rest: H.ventRest, raw: () => R(B, 'heavy') }); z.fireVents.L.forEach((v, i) => { v.t = -i * 3; });
    },
    onExit(z) { if (z.hydra) z.hydra.gone = true; },
    onFrame(z, dt) { const B = z.hydra; if (!B || B.gone) return; if (B.heap) { if (B.boss) ending(z, B, dt); return; } if (!B.asleep && !B.over) { F.vents.step(z, dt); if (z.fireVents) B.shut = z.fireVents.L.filter((v) => F.vents.cover(z, v)).length; } },
  });
  Object.assign(F.hydra, { map, foot, wave, VENTS, HW, HH, begin, fall, rush, open, roar, hurtHead, pick, step, makeHead, maxBlows, seatY, goUp, landing, char, burst, fall, roar,
    crowd: (z, B, n) => { while (B.heads.length < n) { const i = B.heads.length, s = 30 + (i * 47) % 120, h = makeHead(B, ['bite', 'jet', 'bomb'][i % 3], s, [MID + (s - MID) * 0.4, 11], 1); h.grow = 1; h.state = 'up'; h.x = s; h.y = seatY(h); } } });   // for the stills: so many heads at once   // for the checks
})();
