// THE CASTLE: the keep's evening (docs/wiki/69-castle.md 2, "Its rule: it goes round").
//
// Every room has its own round of R seconds, started by the doorway you come in by. Where anybody is at second t is a pure
// function, at(t), so going back is that function run the other way in 1.3 s: people slide back along the way they came.
// What you did in a round (somebody falls at second f) goes back with it. What you broke doesn't: z.data.broke, kept for good.
// z.K is the room you're in: { r: its definition, t: the second, back: seconds of going back left, n: rounds seen, men }.
// The hand of the clock: a shadow that sweeps every room once a round, and the writing on the wall, lit as far as the round has got.
(function () {
  const W = G.world, A = window.REALM_ANCHORS, RL = G.realm, CA = RL.castle, fx = W.fx, raw = String.raw, Y = CA.Y;
  const KP = CA.keep = { rooms: [], BACK: 1.3 };
  const clamp = G.clamp, ease = (k) => k * k * (3 - 2 * k), lerp = (a, b, k) => a + (b - a) * k, leg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const hurt = (z, how, name, more) => W.hurtPlayer(W.afterDef(A.raw('castle', how)), name, Object.assign({ hit: true }, more));
  const put = (z, x, y) => { const p = z.player; p.x = x; p.y = y; z.losKey = ''; W._glide = null; G.state.pos = { x, y }; };

  // ================================================================ a suit with nobody in it, and what it carries
  const SUIT = {
    l: [[raw`≡≡   `, raw`==(_)`, raw`  /#\ `.slice(0, 5)], [raw`≡≡   `, raw`==(_)`, raw`  |#/`]],
    r: [[raw`   ≡≡`, raw`(_)==`, raw`/#\  `], [raw`   ≡≡`, raw`(_)==`, raw`\#|  `]],
    free: [[raw` (_) `, raw` /#\ `, raw` | | `], [raw` (_) `, raw` \#/ `, raw` |/  `]],
    lie: [[raw`     `, raw`  o ,`, raw`(_)##`]],
  };
  const tint = (c) => ('≡o,'.includes(c) ? '#ffffff' : c === '=' ? '#f0c060' : c === '#' ? '#b04a50' : '#e6eaf8');
  const back = (c) => ('≡'.includes(c) ? '#8a88a8' : c === '#' ? '#5a2430' : c === '=' ? '#6a4a20' : ' ' === c ? null : '#34304a');
  G.registerEnemy({ id: 'twsuit', name: 'a suit of armour', glyph: 'S', color: '#e6eaf8', hp: 100, atk: 1, dayOk: true, solid: true, ai: () => {}, sight: 1, noReel: true, desc: 'An empty suit of armour, busy laying the table.' });
  function suit(z, K, k, at, more) {
    const hp = A.hp('castle', 'light'), m = { k, at, fall: null, broke: !!K.broke[k] }, p = at(0);
    m.e = z.spawn({ kind: 'enemy', enemy: 'twsuit', id: 'twsuit' + k + '-' + Math.round(z.t * 100), name: 'a suit of armour', x: Math.round(p.x), y: Math.round(p.y), hp, maxHp: hp, footprint: true, footprintBox: true, spriteWhole: true, sprite: SUIT.l[0], spriteAnchor: { x: 2, y: 1 }, spriteColor: tint, spriteBg: back,
      onDamage: (e, n) => { if (m.fall || m.broke || K.back > 0) return 0; if (!K.r.felled) { z.float(e.x, e.y - 2, 'clank', '#c8d0e8', 0.5); return 0; } if (e.hp - n > 0) return n; K.r.felled(z, K, m); return 0; } });
    Object.assign(m, more); K.men.push(m); return m;
  }
  // everybody to where they are at second K.t
  function stand(z, K) {
    for (const m of K.men) {
      const down = m.fall && K.t >= m.fall, p = m.at(down ? m.fall : K.t), e = m.e; m.p = p; let y = p.y;
      if (m.broke && !down) { const q = z.player, d = q.y - p.y, near = Math.abs(q.x - p.x) < 11 && Math.abs(d) < 4; m.aside = lerp(m.aside || 0, near ? (d > 0 || (d === 0 && m.k & 1) ? -3 : 3) : 0, 0.2); y += m.aside; }
      e.x = Math.round(p.x); e.y = Math.round(y); const f = p.go ? Math.floor(K.t * 9 + m.k) & 1 : 0;
      e.sprite = p.pose ? SUIT[p.pose][f] || SUIT[p.pose][0] : down ? SUIT.lie[0] : m.broke ? SUIT.free[f] : SUIT[p.d < 0 ? 'l' : 'r'][f]; e.solid = !down && !m.broke && !(K.back > 0); e.footprint = e.solid;
      if (e.solid && K === z.K && (K.r.id === 'lamp' || K.r.id === 'window' || K.r.id === 'boar') && Math.abs(z.player.x - e.x) <= 2 && Math.abs(z.player.y - e.y) <= 1 && !RL.carried(z)) { const q = RL.freeNear(z, z.player.x, z.player.y); if (q) put(z, q.x, q.y); }   // he has moved to where you are: you're beside him
    }
  }

  // ================================================================ the rounds
  const roomAt = (z) => { const p = z.player; return KP.rooms.find((r) => r.zone === z.id && p.x >= r.box[0] && p.x <= r.box[2] && p.y >= r.box[1] && p.y <= r.box[3]) || null; };
  // z.KS: every room you can see something of, by id. The one you're in is z.K and runs; one you've left goes back; one you
  // haven't come into yet waits at its first second.
  function gone(z, K) { for (const m of K.men) z.remove(m.e); for (const e of K.things) z.remove(e); delete z.KS[K.r.id]; }
  function open(z, r) {
    const all = z.data.broke || (z.data.broke = {}), K = { r, t: 0, back: 0, n: 0, men: [], broke: all[r.id] || (all[r.id] = {}), hurtT: 0, things: [], done: {} }; z.KS[r.id] = K; r.come(z, K); stand(z, K); if (r.after) r.after(z, K); return K;
  }
  const far = (r, p) => Math.max(r.box[0] - p.x, p.x - r.box[2], (r.box[1] - p.y) * 1.86, (p.y - r.box[3]) * 1.86);
  // The first two times you see it happen it takes twice as long, with the clock striking, so that you can watch
  function goBack(z, K, seen) { const n = seen ? (z.data.wentBack = (z.data.wentBack || 0) + 1) : 9; K.len = n <= 2 ? 2.8 : KP.BACK; if (n <= 2) { const [x0, y0, x1, y1] = K.r.box; fx.shake(z, 6, 0.5); fx.wave(z, x1, y0 - 3, { from: 2, r: 46, t: 0.7, glyphs: '♪·', color: '#fff0b0', thick: 3 }); z.float(Math.min(x1 - 4, z.player.x + 40), Math.max(y0, z.player.y - 12), 'DO...', '#fff0b0', 1.2); } K.from = K.t; K.back = K.len; if (K.r.goes) K.r.goes(z, K); }
  function backing(z, K, dt) {
    K.back -= dt; K.t = K.from * ease(clamp(K.back / K.len, 0, 1)); stand(z, K); if (K.r.after) K.r.after(z, K);
    if (K.back <= 0) { K.t = 0; K.n++; K.done = {}; for (const m of K.men) { m.fall = null; m.broke = !!K.broke[m.k]; m.e.hp = m.e.maxHp; } if (K.r.again) K.r.again(z, K); stand(z, K); }
  }
  KP.frame = (z, dt) => {
    if (!(dt > 0) || z.dying) return; for (const f of KP.always) f(z, dt); if (W.zone !== z) return; const r = roomAt(z), p = z.player;
    for (const q of KP.rooms) if (q.zone === z.id) { const K = z.KS[q.id], d = far(q, p); if (!K && d < 58) open(z, q); else if (K && d > 76) gone(z, K); }
    for (const id in z.KS) { const K = z.KS[id]; if (K.back > 0) backing(z, K, dt); else if (K.r !== r && K.t > 0) goBack(z, K); else if (K.r !== r && K.r.idle) K.r.idle(z, K); }
    const was = z.K, K = z.K = r ? z.KS[r.id] : null; if (K && K !== was) { K.hurtT = 0; console.log('[castle] round starts', r.id); if (r.id === 'chests' && z.loot) K.t = z.loot.t; }
    if (!K || K.back > 0) return; K.hurtT -= dt; K.t += dt * (K.fast || 1); stand(z, K); if (K.r.frame) K.r.frame(z, K, dt); if (z.K !== K || W.zone !== z) return;
    if (K.t >= K.r.R) {
      K.t = K.r.R;   // the first two are to be watched: they wait for you to be on your feet and well into the room, three seconds at the most
      if ((z.data.wentBack || 0) < 2 && (K.late = (K.late || 0) + dt) < 3 && (RL.carried(z) || W.hurtT > 0 || K.hurtT > 0 || W.status.has('down') || p.x < r.box[0] + 7 || p.x > r.box[2] - 7)) return;
      K.late = 0; goBack(z, K, true); fx.shake(z, 2, 0.3); if ((z.data.wentBack || 0) <= 2) W.log('The writing gets to the end of the wall, and a clock starts to strike and then stops. Everything in the room slides back to where it was when you came in.', 'c-acc');
    }
  };
  KP.enter = (z) => {
    z.K = null; z.KS = {}; if (KP.into[z.id]) KP.into[z.id](z); if (z.id === 'tw_castle1') { CA.fx.dress(z); helmet(z); }
    // the writing, the shadow of the hand, and what lies broken: under everybody
    fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen, t) { for (const id in z.KS) if (z.KS[id].r.air) z.KS[id].r.air(z, z.KS[id], pen, t); } });
    fx.add(z, { life: 1e9, layer: 'ground', still: true, draw(pen, time) {
      for (const id in z.KS) { const K = z.KS[id], [x0, y0, x1, y1] = K.r.box, k = K.t / K.r.R, len = x1 - x0 + 1, back = K.back > 0;
      if (K.r.write) K.r.write(z, K, pen, k, back); else for (let l = 0; l < 2; l++) { const wl = len - 11, to = (k * 2 - l) * wl; for (let x = 0; x < Math.min(wl, to); x++) pen.mix(x0 + x, y0 - 4 + l * 2, back ? [255, 250, 230] : [255, 190, 60], x > to - 3 ? 0.95 : 0.55, true); if (to > 0 && to < wl && !back) for (let q = -2; q <= 2; q++) { pen.glow(x0 + to, y0 - 4 + l * 2 + q, [255, 220, 130], 0.5); if (!q) pen.put(x0 + to, y0 - 4 + l * 2, '/', [30, 16, 40], [255, 250, 220]); } }
      if (!K.r.write) { // the writing ends in a little bell, and runs into it
        const u = K.t - K.r.R, near1 = !back && u > -1.6, sw = back ? Math.round(Math.sin(time * 22) * 2) : near1 ? Math.round(Math.sin(time * 30) * 0.8) : 0, lit = back || near1;
for (let y = y0 - 5; y < y0; y++) for (let x = x1 - 10; x <= x1; x++) pen.put(x, y, '\u00a0', [0, 0, 0], x === x1 - 10 || x === x1 || y === y0 - 5 ? [110, 96, 130] : [44, 32, 56]);
        ['   ▄   ', '  ███  ', ' ▟███▙ ', '   ●   '].forEach((l, j) => Array.from(l).forEach((c, i) => { if (c !== ' ') pen.put(x1 - 8 + i + (j === 3 ? -sw : j ? sw : 0), y0 - 4 + j, c, lit ? [255, 236, 150] : [200, 150, 60], [44, 32, 56]); })); }
      // going back, a bar of light goes across the whole room with it, from the end of the writing to the beginning
      if (back && !K.r.nohand) { const X = x0 + (((k * 2) % 1.0001) * len); for (let y = y0; y <= y1; y++) for (let q = 0; q < 7; q++) pen.mix(X + q, y, [255, 236, 180], 0.5 * (1 - q / 7)); }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, a = k * Math.PI * 2 - Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
      if (!K.r.nohand) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const dx = x - cx, dy = (y - cy) * 1.86, u = dx * ca + dy * sa, w = Math.abs(dy * ca - dx * sa); if (u > -7 && u < 62 && w < (u > 48 ? (62 - u) * 0.42 : 2.2)) pen.mix(x, y, [16, 8, 20], back ? 0.2 : 0.36); }
      if (K.r.floor) K.r.floor(z, K, pen, time);
      if (back) for (const m of K.men) for (let i = 1; i < 5; i++) { const p = m.at(Math.min(K.from, K.t + i * 0.35)); if (Math.abs(p.x - m.p.x) > 1) pen.put(p.x, p.y, '·:░'[i % 3], [240, 220, 170]); }
    } } });
  };
  // The stair up to the first room has a round of its own, twelve seconds, and nothing in it can hurt you: a helmet comes down it
  // from the top, one step at a time, lies at the bottom, and goes all the way back up. The writing along the parapet keeps time.
  function helmet(z) {
    let T = -1; const at = (t) => { const k = clamp(t / 5.4, 0, 1), u = 1 - k, hop = Math.abs(Math.sin(k * 16 * Math.PI)); return { x: 80 + u * 104, y: 84.4 - u * 104 * 0.29 + (z.player.y > 0 ? 1 : 0), h: k < 1 ? hop * 3.2 : 0, n: Math.floor(k * 16) }; }; let step = -1, last = z.t;
    fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen) {
      const p = z.player, dt = Math.max(0, z.t - last); last = z.t; if (p.x > 40 && p.x < 200 && p.y > 44) T = T < 0 ? 0 : T + dt; else if (T < 0) return; if (T > 12) T %= 12;
      const back = T > 8.6 && T < 10.2, t = back ? 5.4 * (1 - ease((T - 8.6) / 1.6)) : T < 8.6 ? Math.min(T, 5.4) : 0, q = at(t); if (q.n !== step && Math.abs(p.x - q.x) < 60) { step = q.n; if (t > 0 && t < 5.4) fx.bits(z, q.x, q.y, { n: 3, glyphs: '\'.', colors: ['#ffffff'], speed: 9, life: 0.25 }); }
      const lit = back ? t / 5.4 : clamp(T / 8.6, 0, 1); for (let i = 0; i < 108; i += 1) if (i % 6 !== 5) { const x = 78 + i, y = Math.round(85 - i * 0.29) - 5, on = i / 108 < lit; pen.put(x, y, i % 6 === 4 ? '/' : 'ı', on ? [90, 50, 0] : [120, 114, 140], on ? (back ? [255, 250, 220] : [255, 196, 80]) : [154, 150, 176]); }
      if (T >= 8.4 && T < 8.5) fx.shake(z, 1, 0.1); const y = Math.round(q.y - q.h); if (T < 10.2) { if (back) for (let i = 1; i < 5; i++) { const g = at(Math.min(5.4, t + i * 0.12)); pen.put(g.x, g.y - g.h, '·', [240, 220, 170]); } Array.from(q.n % 2 ? '(=_)' : '(_=)').forEach((c, i) => pen.put(q.x - 2 + i, y, c, [240, 242, 252], [52, 48, 74])); pen.put(q.x - 1, y - 1, '^', [232, 195, 90]); }
    } });
  }
  KP.exit = (z) => { const C = z.id === 'tw_castle3' && z.KS && z.KS.clock; if (C && !G.flag('twCastleWound')) { KP.keepRec(C); mem = C.pales; } z.K = null; z.KS = {}; };
  // what a wall or a chair has to say, it says once in a round
  const once0 = W.logOnce; W.logOnce = (key, msg, cls) => { const z = W.zone; if (z && z.def.realm === 'castle' && String(key).startsWith('wall:')) { const S = z.saidT || (z.saidT = {}), at = z.K ? z.K.r.id + z.K.n : 'x'; if (S[key] === at) return; S[key] = at; } return once0(key, msg, cls); };
  KP.fxAdd = (z, draw) => fx.add(z, { life: 1e9, layer: 'air', still: true, draw });
  KP.into = {};   // by zone: what else happens on coming in

  // ================================================================ yellow 1: the plates
  // Four lines of ten suits, wall to wall but for one gap, go from the right to the left, one after another, and come back with
  // the gap somewhere else. In the way of a line you're walked along in front of it. Two blows and a suit goes over, against the
  // next, and so on down to the gap. Its plates are broken for good: from then on it walks with nothing in its hands, and
  // makes room for you.
  const RX = CA.roomX, V = 21, X0 = RX(0), P = { R: 20, slots: 11, gapTo: [1, 8, 2, 9], gapFro: [8, 3, 9, 4] };
  const plateAt = (l, i) => {
    const xr = X0 + 78 + l * 6, far = X0 + 14 + l * 6, go = 0.5 + l * 1.7, secs = (xr - far) / V, fro = 10.6 + (3 - l) * 1.7;
    const slot = (g) => (i < g ? i : i + 1), a = slot(P.gapTo[l]), b = slot(P.gapFro[l]);
    return (t) => { const u = leg(t, go, go + secs), v = leg(t, fro, fro + secs), s = lerp(a, b, ease(leg(t, 8.6, 10.2))); return { x: lerp(lerp(xr, far, u), xr, v), y: 40 + s * 3, d: t < 9.4 ? -1 : 1, go: (u > 0 && u < 1) || (v > 0 && v < 1) }; };
  };
  const mine = (z) => z.data.china || (z.data.china = {});   // where whose plates were broken
  KP.rooms.push({
    id: 'plates', zone: 'tw_castle1', R: P.R, box: [X0 + 3, Y.top + 7, X0 + 108, Y.bot - 2],
    come(z, K) { for (let l = 0; l < 4; l++) for (let i = 0; i < 10; i++) suit(z, K, l * 10 + i, plateAt(l, i)); K.hold = z.data.trays ? 0 : 2.2; },
    felled(z, K, m) {
      const l = Math.floor(m.k / 10), c = mine(z), line = K.men.filter((q) => Math.floor(q.k / 10) === l && !q.broke && !q.fall); let n = 0;
      const down = (q, t) => { q.fall = t; K.broke[q.k] = 1; n++; }; down(m, K.t);
      for (const s of [-1, 1]) { let y = m.p.y, t = K.t; for (;;) { const q = line.find((o) => !o.fall && Math.abs(o.p.y - y - s * 3) < 0.6); if (!q) break; t += 0.085; down(q, t); y = q.p.y; } }
      for (const q of line) if (q.fall) { const p = q.at(q.fall); q.smash = true; c[q.k] = [Math.round(p.x), Math.round(p.y)]; }
      W.logOnce('tw:plates', 'One suit falls against the next, and they all go down with their plates.', 'c-good'); console.log('[castle] plates broken', n);
    },
    frame(z, K, dt) {
      if (K.hold > 0) { K.hold -= dt; K.t = Math.min(K.t, 0.3); if (K.hold <= 0) z.data.trays = 1; }   // the first time you come in they let you look at them
      const p = z.player; for (const m of K.men) {
        if (m.smash && K.t >= m.fall) { m.smash = false; const e = m.p; fx.bits(z, e.x + e.d * 3, e.y - 1, { n: 12, glyphs: 'oO°,\'', colors: ['#ffffff', '#dcd8f0', '#f0c060'], speed: 34, life: 0.55, up: 4, dir: e.d < 0 ? Math.PI : 0, spread: 0.9 }); fx.shake(z, 2, 0.12); if (Math.abs(p.x - e.x) < 7 && Math.abs(p.y - e.y) < 2 && K.hurtT <= 0) { K.hurtT = 0.7; hurt(z, 'light', 'the plates'); } }
        if (m.fall || m.broke || !m.p.go) continue; const e = m.e; if (Math.abs(p.x - e.x) > 2 || Math.abs(p.y - e.y) > 1) continue;
        const x = e.x + m.p.d * 3; if (z.inside(x, p.y) && !z.tileSolid(x, p.y)) put(z, x, p.y); if (K.hurtT <= 0) { K.hurtT = 0.8; hurt(z, 'chip', 'the trays'); }
      }
    },
    floor(z, K, pen) {
      // where the trays are going: the candles in them shine on the floor in front of each, and there's no light where the gap will come
      if (!(K.back > 0)) for (const m of K.men) { if (m.broke || m.fall) continue; const n = m.p.go ? m.p : m.at(K.t + 1.5); if (!n.go) continue; const soon = m.p.go ? 1 : K.hold > 0 ? clamp((2.4 - K.hold) * 1.4 - (m.k / 10 | 0) * 0.4, 0, 1) : 0.7, len = 44 * soon, x0 = Math.round(m.p.x) + n.d * 4;
        for (let i = 0; i < len; i++) for (let j = -1; j <= 1; j++) { const X = x0 + n.d * i; if (X < X0 + 1 || X > X0 + 108) continue; pen.mix(X, m.p.y + j, [255, 222, 150], (1 - i / 46) * 0.5); if (!j && (((i - Math.floor(z.t * 16)) % 9) + 9) % 9 === 0) pen.put(x0 + n.d * i, m.p.y, n.d < 0 ? '‹' : '›', [120, 70, 20]); } }
      const c = mine(z); for (const k in c) { if (K.men[k] && K.men[k].fall && K.t < K.men[k].fall) continue; const [x, y] = c[k]; for (let i = 0; i < 7; i++) pen.put(x - 5 + fx.hash(k, i, 1) * 10, y - 1 + fx.hash(k, i, 2) * 3, 'o,°\'.◦'[i % 6], [225, 222, 240]); } },
  });

  // ================================================================ shared bits for the rooms below
  const once = (K, key, t, f) => { if (K.t >= t && !K.done[key]) { K.done[key] = 1; f(); } };
  const thing = (z, K, o) => { const e = z.spawn(Object.assign({ kind: 'thing', solid: true, footprint: true, spriteAlways: true, spriteWhole: true }, o)); K.things.push(e); return e; };
  const near = (a, x, y) => Math.hypot(a.x - x, (a.y - y) * 1.86);
  Object.assign(SUIT, { sit: [[raw`     `, raw` (_) `, raw` ╚#╝ `]], toast: [[raw`  Y  `, raw` (_)/`, raw` /#\ `]], polish: [[raw` (_) `, raw` /#\~`, raw` | | `], [raw` (_) `, raw` /#\_`, raw` | | `]] });
  const shove = (z, dx, dy, n) => { for (let i = 0; i < n; i++) { const p = z.player, x = p.x + dx, y = p.y + dy; if (z.tileSolid(x, y)) return; put(z, x, y); } };

  // ================================================================ yellow 2: the chandelier
  // One chandelier for two hooks. It comes down on the first carpet as fast as it can fall, stands, goes up, crosses over, and
  // comes down on the second; then back. Its shadow goes along the floor under it, and is what to look at. While it stands you
  // can get on, and be taken across. Three blows at the cleat between the hooks and it comes down for good, wherever it is.
  const X1 = RX(1), MY = Y.mid, HOOK = [X1 + 33, X1 + 78], CR = 17;
  const lampAt = (t) => {   // h: 0 on the floor, 1 under the ceiling
    const drop = (a) => { const k = leg(t, a, a + 0.32); return 1 - k * k; }, rise = (a) => ease(leg(t, a, a + 0.8)), x = lerp(HOOK[0], HOOK[1], ease(leg(t, 4, 5.3)) - ease(leg(t, 10.2, 11.6)));
    const h = t < 3.2 ? drop(1) : t < 6 ? rise(3.2) : t < 9.4 ? drop(6) : rise(9.4); return { x, h };
  };
  const lamp = (z, K) => (z.data.lamp && !(K.fell && K.t < K.fell) ? { x: z.data.lamp, h: 0, dead: true } : lampAt(K.t));
  function boardLamp(z, K) {
    const to = K.t < 5.3 ? 6.32 : null, L = lampAt(K.t); if (!to || z.data.lamp || K.back > 0 || RL.carried(z)) return; K.rode = true;   // it comes down with you on it, not on you
    const t0 = K.t, secs = to - t0, p = { x: z.player.x, y: z.player.y }, d0 = near(p, L.x, MY), all = d0 + HOOK[1] - HOOK[0];
    RL.carry(z, { path: [[L.x, MY], [HOOK[1], MY]], secs, thud: false, ease: (k) => (Math.min(1, k * secs / 0.3) * d0 + lampAt(t0 + k * secs).x - HOOK[0]) / all, height: (k) => lampAt(t0 + k * secs).h * 14, onEnd: () => shove(z, 1, 0, 0) });
    W.logOnce('tw:lampride', 'You step up between the candles and hold on to the chain.', 'c-good');
  }
  SUIT.dance = [[raw`\(_) `, raw` /#\_`, raw` / \ `], [raw` (_)/`, raw`_/#\ `, raw` / \ `]];
  const DR = 12.4, danceAt = (c, t) => { const a = t / DR * Math.PI * 2 + c * Math.PI - Math.PI / 2; const u = Math.cos(a), v = Math.sin(a); return { a, x: X1 + 55 + 46 * Math.sign(u) * Math.pow(Math.abs(u), 0.6), y: MY + 14.5 * Math.sign(v) * Math.pow(Math.abs(v), 0.5) }; };
  // in the way of a couple you're taken along with them, for a sixth of the way round. It doesn't hurt
  function dance(z, K, dt) {
    K.rest = (K.rest || 0) - dt; if (K.rest > 0 || RL.carried(z)) return; const p = z.player;
    for (let c = 0; c < 2; c++) { const q = danceAt(c, K.t); if (Math.abs(p.x - q.x) > 7 || Math.abs(p.y - q.y) > 2.6) continue; const path = []; for (let i = 1; i <= 8; i++) { const f = danceAt(c, K.t + i * 0.26); path.push([Math.round(f.x), Math.round(f.y)]); } K.rest = 3.5; RL.carry(z, { path, secs: 2.08, height: 0, thud: false }); fx.bits(z, p.x, p.y - 2, { n: 8, glyphs: '♪·', colors: ['#fff0b0', '#ffb0c8'], speed: 14, life: 0.8, up: 4 }); W.logOnce('tw:waltz', 'One glove takes your hand and another takes your waist, and you get danced halfway down the room before they let go.', 'c-acc'); return; }
  }
  KP.rooms.push({
    id: 'lamp', zone: 'tw_castle1', R: 12.4, box: [X1 + 3, Y.top + 7, X1 + 108, Y.bot - 2],
    come(z, K) {
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, hx = i % 2, o = Math.floor(i / 2) * Math.PI / 2 + 0.78; void a; suit(z, K, i, (t) => { const c = hx ? HOOK[1] : HOOK[0], [a0, a1] = hx ? [6.4, 9.4] : [1.4, 3.2], on = t > a0 && t < a1, r = 25 - 3.5 * (leg(t, a0, a0 + 0.35) - leg(t, a1, a1 + 0.35)); return { x: c + Math.cos(o) * r, y: MY + Math.sin(o) * r / 1.86, d: Math.cos(o) > 0 ? -1 : 1, go: on, pose: 'polish' }; }); }
      // two couples waltz round the walls, once round to the evening: to the right along the top, to the left along the bottom
      for (let c = 0; c < 2; c++) for (const s of [-1, 1]) suit(z, K, 20 + c * 2 + (s > 0 ? 1 : 0), (t) => { const q = danceAt(c, t); return { x: q.x + s * 3.2 * Math.cos(t * 3), y: q.y + s * 0.8 * Math.sin(t * 3), d: s * Math.cos(t * 3) > 0 ? -1 : 1, go: true, pose: 'dance' }; });
      if (!z.data.lamp) K.cleat = thing(z, K, { id: 'twcleat', x: X1 + 55, y: MY - 7, sprite: ['╔╬╗', '╚╬╝'], spriteAnchor: { x: 1, y: 0 }, color: '#ffd070', spriteBg: '#5a3a18', name: 'a cleat with a chain made fast to it', verb: 'strike', desc: 'The chain goes from this cleat up to the ceiling and along it, and there\'s a chandelier on the other end.', onBump(e) {
        if (W.cd.attack > 0 || z.data.lamp) return; W.cd.attack = W.attackTime(); K.hits = (K.hits || 0) + 1; e.hitT = 0.12; fx.bits(z, e.x, e.y, { n: 8, glyphs: '*\'·', colors: ['#fff0b0', '#ffb040'], speed: 22, life: 0.3 }); z.float(e.x, e.y - 2, 'clank', '#ffe0a0', 0.5);
        if (K.hits >= 3) { const L = lampAt(K.t); z.data.lamp = Math.round(L.x) || HOOK[0]; K.fell = K.t; K.land = L.h > 0.05; z.remove(e); if (!K.land) crash(z, K); W.log('The chain runs out through the ceiling, and the chandelier comes down for good.', 'c-good'); console.log('[castle] the chandelier is down at', z.data.lamp); } } });
    },
    again(z, K) { K.fell = 0; K.land = K.rode = false; },
    frame(z, K, dt) {
      if (K.hold == null) K.hold = z.data.lampSeen ? 0 : 1.3; if (K.hold > 0) { K.hold -= dt; K.t = Math.min(K.t, 0.35); if (K.hold <= 0) z.data.lampSeen = 1; }   // the first time, the ring is on the floor a good while before anything comes down on it
      dance(z, K, dt); const p = z.player, L = lamp(z, K), rid = RL.carried(z);
      if (L.dead) { if (K.land) { K.land = false; crash(z, K); } return; }
      for (const [i, a] of [[0, 1.32], [1, 6.32]]) once(K, 'drop' + i, a, () => { fx.shake(z, 7, 0.35); fx.wave(z, HOOK[i], MY, { from: CR - 4, r: CR + 12, t: 0.35, glyphs: '░·', color: '#e8c890', thick: 2 }); fx.bits(z, HOOK[i], MY, { n: 26, glyphs: '*\'.,', colors: ['#ffd070', '#fff0c0'], speed: 40, life: 0.5, up: 4, w: 14, h: 5 }); if (near(p, HOOK[i], MY) < CR + 1 && !rid && !(i && K.rode)) { hurt(z, 'heavy', 'the chandelier', { down: 0.5 }); out(z, HOOK[i]); } });
      if (L.h < 0.03 && !rid && K.t > (K.t < 5 ? 1.9 : 6.9) && near(p, L.x, MY) < CR - 1) boardLamp(z, K);
    },
    floor(z, K, pen) {
      const L = lamp(z, K), s = L.dead ? 0 : L.h, r = CR * (1 - s * 0.35);
      if (!L.dead) for (let y = -10; y <= 10; y++) for (let x = -CR - 1; x <= CR + 1; x++) { const d = Math.hypot(x, y * 1.86); if (d <= r) pen.mix(L.x + x, MY + y, [12, 6, 16], 0.3 + 0.4 * (1 - s), true); }
      const to = L.dead ? -1 : K.t < 1.3 ? 0 : K.t > 5 && K.t < 6.3 ? 1 : -1;   // where it's about to come down: a ring of falling wax and candlelight that closes in
      if (to >= 0) { const c = HOOK[to], k = clamp(to ? (K.t - 5) / 1.3 : K.hold > 0 ? 0.3 : K.t / 1.3, 0, 1), n = Math.floor(z.t * 7); for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2; for (const q of [CR, CR + 1, CR + 5 - 4 * k]) { const x = c + Math.cos(a) * q, y = MY + Math.sin(a) * q / 1.86; if (q <= CR + 1) pen.put(x, y, i + n & 1 ? '×' : ' ', [255, 240, 190], n & 1 ? [214, 84, 40] : [160, 44, 30]); else if (i % 4 === 0) pen.put(x, y, '\'', [255, 220, 130]); } } for (let i = 0; i < 18; i++) pen.put(c - 14 + fx.hash(i, n, 5) * 28, MY - 7 + fx.hash(i, n, 6) * 14, '\'', [255, 226, 150]); }
      if (L.dead) for (let i = 0; i < 40; i++) pen.put(L.x - 21 + fx.hash(i, 1, 3) * 42, MY - 11 + fx.hash(i, 2, 3) * 22, 'ı.,\''[i & 3], [220, 200, 160]);
    },
    air(z, K, pen, t) {
      const L = lamp(z, K), up = L.h * 24, y0 = MY - up, on = !L.dead; if (L.dead) { const x = HOOK[L.x < (HOOK[0] + HOOK[1]) / 2 ? 1 : 0]; for (let y = Y.top + 7; y < MY - 9; y++) pen.put(x, y, '┆', [200, 170, 110]); pen.put(x, MY - 9, 'J', [240, 210, 130], [70, 50, 30]); }   // the other hook, with nothing on it
      if (up > 23) return;
      for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, x = L.x + Math.cos(a) * CR, y = y0 + Math.sin(a) * CR / 1.86; pen.put(x, y, '═', [255, 214, 110], [122, 84, 24]); }
      for (let q = -CR; q <= CR; q++) { pen.put(L.x + q, y0, '─', [240, 196, 96]); if (Math.abs(q) < CR / 1.86) pen.put(L.x, y0 + q, '│', [240, 196, 96]); }
      for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, x = L.x + Math.cos(a) * CR, y = y0 + Math.sin(a) * CR / 1.86 - 1; pen.put(x, y, on ? (Math.floor(t * 7 + i * 3) % 3 ? '*' : '\'') : 'ı', on ? [255, 246, 200] : [150, 140, 120], on ? [150, 96, 24] : null); if (on) for (let j = -1; j <= 1; j++) for (let q = -3; q <= 3; q++) pen.glow(x + q, y + j, [255, 170, 70], 0.16); }
      if (on) for (let y = 0; y < 40; y++) if (y0 - 2 - y > Y.top) pen.put(L.x, y0 - 2 - y, '┆', [200, 170, 110]);
      if (!z.data.lamp) for (let y = Y.top + 7; y < MY - 8; y++) pen.put(X1 + 55, y, '┆', [200, 170, 110]);
    },
  });
  const out = (z, cx) => { const p = z.player, d = near(p, cx, MY) || 1, ux = (p.x - cx) / d || -1, uy = (p.y - MY) * 1.86 / d; for (let r = CR + 4; r < 40; r++) { const x = Math.round(cx + ux * r), y = Math.round(MY + uy * r / 1.86); if (z.inside(x, y) && !z.tileSolid(x, y)) { RL.carry(z, { path: [[x, y]], secs: 0.35, height: 4, thud: false }); return; } } };
  function crash(z, K) { const x = z.data.lamp; fx.shake(z, 10, 0.6); fx.bits(z, x, MY, { n: 60, glyphs: '*\'.,ı°', colors: ['#ffd070', '#fff0c0', '#c88a30'], speed: 55, life: 0.9, up: 7, w: 24, h: 8 }); fx.wave(z, x, MY, { from: 5, r: 34, t: 0.5, glyphs: '░·', color: '#e8c890', thick: 3 }); if (near(z.player, x, MY) < CR + 1) { hurt(z, 'heavy', 'the chandelier', { down: 0.5 }); out(z, x); } }

  // ================================================================ yellow 3: the boar
  // Out of the kitchen, round the table twice, and out by the way up to the chests, which is only open for him. There's a ham on
  // each side of the table: knock it off, and that's where he stops to eat, every round from then on.
  const X2 = RX(2), BX = X2 + 56, BA = 45, BB = 10, SPEED = 46, LAP = (() => { let d = 0; for (let i = 0; i < 360; i++) { const a = i / 180 * Math.PI, b = (i + 1) / 180 * Math.PI; d += Math.hypot((Math.cos(b) - Math.cos(a)) * BA, (Math.sin(b) - Math.sin(a)) * BB * 1.86); } return d; })();
  const TRACK = (() => { const T = [[0, 90]]; let d = 0; for (let i = 0; i < 360; i++) { const p = (q) => { const a = (90 - q) / 180 * Math.PI; return [Math.cos(a) * BA, Math.sin(a) * BB * 1.86]; }, [x0, y0] = p(i), [x1, y1] = p(i + 1); d += Math.hypot(x1 - x0, y1 - y0); T.push([d, 90 - i - 1]); } return T; })();
  const onTrack = (d) => { const u = ((d % LAP) + LAP) % LAP; let i = 1; while (i < TRACK.length - 1 && TRACK[i][0] < u) i++; const [a, b] = [TRACK[i - 1], TRACK[i]], deg = lerp(a[1], b[1], (u - a[0]) / (b[0] - a[0] || 1)) / 180 * Math.PI; return { x: BX + Math.cos(deg) * BA, y: MY + Math.sin(deg) * BB }; };   // from the kitchen, to the right, along the top to the left
  const HAMS = [{ k: 's', x: BX + 15, y: MY + 4, d: LAP * 0.09, tx: BX + 25, ty: MY + 8 }, { k: 'n', x: BX - 15, y: MY - 4, d: LAP * 0.59, tx: BX - 25, ty: MY - 8 }], EAT = 3.6, OUT = 1;
  const boarAt = (broke) => (t) => {
    let d = 0, u = Math.max(0, t - OUT), eat = false; const stops = HAMS.filter((h) => broke[h.k]).map((h) => h.d), end = LAP * 2.5;
    for (const s of stops) { const need = (s - d) / SPEED; if (u < need) break; u -= need; d = s; if (u < EAT) { eat = true; u = 0; break; } u -= EAT; }
    if (!eat) d += u * SPEED; const late = stops.length * EAT, gone = OUT + end / SPEED + late, over = (d - end) / SPEED;
    if (d >= end) { const p = onTrack(end), k = Math.min(1, over / 0.7); return { x: p.x, y: lerp(p.y, Y.top - 6, k), d: 1, go: k < 1, gone: k >= 1, door: over < 1.6, at: gone }; }
    const p = onTrack(d), q = onTrack(d + 2), from = t < OUT ? 1 : 0; return { x: from ? BX : p.x, y: from ? Y.bot + 3 : lerp(Y.bot + 2, p.y, Math.min(1, (t - OUT) * 4)), d: q.x < p.x ? -1 : 1, go: !eat && !from, eat, gone: !!from, door: d > end - SPEED * 0.8, at: gone };
  };
  const BOAR = { l: [[raw`   .::::::::.  `, raw`  /'########\~ `, raw`<(o  #########)`, raw` \_>-#######/  `, raw`    /| |\ /|   `], [raw`   .::::::::.  `, raw`  /'########\_~`, raw`<(o  #########)`, raw` \_>-#######/  `, raw`    \ \ /  |\  `]], up: [[raw` ,::::. `, raw`/######\ `, raw`|##~~##|`, raw`\######/`, raw` |/ \|  `]] };
  const FL = { '/': '\\', '\\': '/', '(': ')', ')': '(', '<': '>', '>': '<' }; BOAR.r = BOAR.l.map((f) => f.map((r) => Array.from(r).reverse().map((c) => FL[c] || c).join('')));
  KP.rooms.push({
    id: 'boar', zone: 'tw_castle1', R: 20, box: [X2 + 3, Y.top + 7, X2 + 108, Y.bot - 2],
    come(z, K) {
      const b = K.boar = z.spawn({ kind: 'enemy', enemy: 'twboar', id: 'twboar', name: 'the boar', x: BX, y: MY + 14, hp: 9999, maxHp: 9999, spriteAlways: true, spriteWhole: true, footprint: true, footprintBox: true, sprite: BOAR.r[0], spriteAnchor: { x: 7, y: 2 }, spriteColor: (c) => (c === ':' ? '#e0a070' : c === 'o' ? '#ffffff' : c === '#' ? '#a8643e' : '#f0c8a0'), spriteBg: (c) => (c === '#' || c === ':' ? '#5a2e1c' : '#3a1e14'), onDamage: (e) => { z.float(e.x, e.y - 3, 'snort', '#ffc0a0', 0.5); return 0; } }); K.things.push(b);
      K.shut = thing(z, K, { id: 'twshut', x: BX, y: Y.top + 3, sprite: Array.from({ length: 7 }, (_, j) => (j % 3 === 1 ? '╪══╪══╪╪' : '║▒▒║▒▒║║')), spriteAnchor: { x: 4, y: 3 }, color: '#b08a50', spriteBg: '#4a3420', name: 'a shut door', desc: 'A shut door with tusk marks on it. The handle is on the other side.', onBump: (e) => { if (z.player.y < e.y) { K.handle = z.t + 3; W.logOnce('tw:handle', 'The door has a handle on this side.', 'muted'); } else W.logOnce('tw:shut', 'The door won\'t open for you.', 'muted'); } });
      for (const h of HAMS) if (!K.broke[h.k]) K.things.push(z.spawn({ kind: 'thing', id: 'twham' + h.k, x: h.x, y: h.y, solid: true, footprint: true, sprite: ['(%%%)='], spriteAnchor: { x: 3, y: 0 }, spriteAlways: true, spriteColor: (c) => (c === '=' ? '#fff4e0' : '#ffb090'), spriteBg: '#a04838', name: 'a ham', verb: 'push', desc: 'A ham that has been hot for a very long time.', onBump(e) { if (K.broke[h.k] || K.back > 0) return; K.broke[h.k] = 1; z.remove(e); K.ham = K.ham || {};  K.ham[h.k] = K.t; fx.bits(z, h.tx, h.ty, { n: 14, glyphs: '%.,\'', colors: ['#ffb090', '#ffe0c0'], speed: 24, life: 0.5, up: 3 }); W.logOnce('tw:ham', 'The ham falls off the edge of the table and rolls out on to the boards.', 'c-good'); K.later = true; } }));
      // somebody has been sent to see about the boar. He comes to the door with a tray, knocks, looks at you, looks at the door, and goes away again
      suit(z, K, 60, (t) => { const c = leg(t, 2.2, 6), g = leg(t, 10, 13.4), x = lerp(X2 + 8, BX - 8, c) - (BX - 16 - X2) * g; return { x, y: Y.top + 9, d: t > 7.6 && t < 8.6 ? -1 : g > 0 ? -1 : 1, go: (c > 0 && c < 1) || (g > 0 && g < 1) }; });
      K.with = Object.assign({}, K.broke); K.path = boarAt(K.with);
    },
    again(z, K) { K.with = Object.assign({}, K.broke); K.path = boarAt(K.with); K.ham = null; },
    frame(z, K, dt) {
      if (K.later) {   // a ham knocked down in this round counts from now if he has yet to come past it
        const at = K.path(K.t); K.later = false; const w = Object.assign({}, K.broke), now = boarAt(w), q = now(K.t); if (Math.abs(q.x - at.x) < 2 && Math.abs(q.y - at.y) < 1.5) { K.path = now; K.with = w; }
      }
      const e = K.boar, b = K.path(K.t), p = z.player; seat(z, K, b, dt);
      { const m = K.men[0], by = near(p, m.e.x, m.e.y) < 24, say = (t, w, c) => z.float(m.e.x, m.e.y - 3, t, w || '#e6eaf8', c || 0.8);
        for (const t of [6.4, 6.8, 8.9]) once(K, 'k' + t, t, () => { if (by) { say('knock'); m.e.hitT = 0.08; } }); once(K, 'look', 7.6, () => { if (!by) return; say('?', '#ffe0a0', 0.9); W.logOnce('tw:tray', 'A suit of armour with a tray knocks at the door and waits. It looks at you, and then back at the door.', 'muted'); });
        once(K, 'go', 9.8, () => { if (by) W.logOnce('tw:tray2', 'The suit of armour leaves a fork by the door and goes away.', 'muted'); }); }
      if (b.eat && Math.random() < dt * 8) fx.bits(z, e.x + b.d * 7, e.y + 1, { n: 3, glyphs: '%.\'', colors: ['#ffb090'], speed: 14, life: 0.4, up: 2 });
      if (b.go && !b.gone) { if (Math.random() < dt * 16) fx.bits(z, e.x - b.d * 7, e.y + 2, { n: 2, glyphs: '.,°', colors: ['#c8a070', '#8a6a48'], speed: 12, life: 0.4, up: 2 }); if (Math.abs(p.x - e.x) < 8 && Math.abs(p.y - e.y) < 3 && K.hurtT <= 0 && !RL.carried(z)) { K.hurtT = 1.2; hurt(z, 'heavy', 'the boar', { down: 0.4 }); fx.shake(z, 6, 0.3); const to = RL.freeNear(z, G.clamp(e.x + b.d * 26, X2 + 6, X2 + 104), e.y + (p.y < MY ? -1 : 1) * 1) || p; RL.carry(z, { path: [[to.x, to.y]], secs: 0.6, height: 9 }); } }
    },
    after(z, K) { seat(z, K, K.path(K.t), 0); }, idle(z, K) { seat(z, K, K.path(K.t), 0); },
    floor(z, K, pen, time) {
      // where he'll be in the next second, on the boards, before he's there
      if (!(K.back > 0)) for (let s = 1; s < 34; s++) { const q = K.path(K.t + s * 0.03); if (q.gone || !q.go) continue; const n = Math.floor(time * 10), a = 1 - s / 38, up = q.door && q.y < MY - BB - 0.5; for (let j = -2; j <= 2; j++) { const x = up ? q.x + j * 2 : q.x, y = up ? q.y : q.y + j; pen.mix(x, y, [255, 110, 50], 0.42 * a, true); if (Math.abs(j) === 1 && s % 4 === 0) pen.put(x, y, s + n & 4 ? '"' : ':', [255, 226, 170]); } }
      if (K.t > 9.8 && !(K.back > 0)) pen.put(BX - 5, Y.top + 8, 'ψ', [230, 236, 250]);
      for (const h of HAMS) if (K.broke[h.k] && !(K.ham && K.ham[h.k] > K.t)) { const first = h.k === 's' || !K.with.s, left = !(K.with[h.k] && K.t > OUT + h.d / SPEED + EAT * (first ? 1 : 2)), r = K.ham && K.ham[h.k] != null ? clamp((K.t - K.ham[h.k]) / 0.6, 0, 1) : 1; if (left && r < 1) { const x = lerp(h.x, h.tx, r), y = lerp(h.y, h.ty, r) - Math.sin(r * Math.PI) * 2; Array.from(Math.floor(r * 8) & 1 ? '=(%%%)' : '(%%%)=').forEach((c, i) => pen.put(x - 3 + i, y, c, [255, 226, 200], [190, 84, 60])); } else if (left) Array.from('(%%%)=').forEach((c, i) => pen.put(h.tx - 3 + i, h.ty, c, [255, 176, 144], [150, 66, 50])); else for (let i = 0; i < 5; i++) pen.put(h.tx - 4 + i * 2, h.ty + (i & 1), '.\','[i % 3], [230, 190, 160]); } },
  });
  G.registerEnemy({ id: 'twboar', name: 'the boar', glyph: 'B', color: '#e0a070', hp: 100, atk: 1, dayOk: true, solid: true, ai: () => {}, sight: 1, noReel: true, desc: 'The boar was meant to be dinner, and he\'s been getting away with it for a long time.' });
  function seat(z, K, b) { const e = K.boar; e.x = Math.round(b.x); e.y = Math.round(b.y); e.hidden = !!b.gone; e.solid = !b.gone && !(K.back > 0); e.footprint = e.solid; e.sprite = b.door && !b.gone && b.y < MY - BB - 0.5 ? BOAR.up[0] : (b.d < 0 ? BOAR.l : BOAR.r)[b.go ? Math.floor(K.t * 10) & 1 : 0]; e.spriteAnchor.x = e.sprite === BOAR.up[0] ? 4 : 7; const q = z.player, within = Math.abs(q.x - BX) <= 5 && Math.abs(q.y - (Y.top + 3)) <= 4 && !z.tileSolid(q.x, q.y) && (K.shut && (K.shut.hidden || Math.abs(q.x - BX) <= 4 && Math.abs(q.y - (Y.top + 3)) <= 3)), open = !!b.door || K.handle > z.t || within;   // it stays open while you're in it
    if (K.shut) { K.shut.hidden = open; K.shut.solid = !open; K.shut.footprint = !open; } }

  // ================================================================ yellow 4: the toast
  // Everybody stands, and all the chairs go back against the wall behind them: nobody gets by on the floor, and the table is a
  // road. Then they all sit down, with knives and forks. Somebody whose plate you've trodden on has nothing to drink out of,
  // and doesn't get up again: his place on the floor stays open.
  const X3 = RX(3), SEATS = Array.from({ length: 13 }, (_, i) => X3 + 15 + i * 7), UP = [[0.7, 7.6], [12.4, 99]], upAt = (t) => { for (const [a, b] of UP) if (t >= a && t < b + 0.5) return Math.min(ease(leg(t, a, a + 0.5)), 1 - ease(leg(t, b, b + 0.5))); return 0; };
  KP.rooms.push({
    id: 'toast', zone: 'tw_castle1', R: 15, box: [X3 + 3, Y.top + 7, X3 + 108, Y.bot - 2], up: upAt,
    come(z, K) {
      SEATS.forEach((x, i) => { for (const s of [-1, 1]) for (const r of [0, 1]) { const k = i * 4 + (s > 0 ? 2 : 0) + r, y0 = r ? MY + s * 5.0 : MY + s * 14; if (r === 0 && i % 2) continue; K.broke[k] = K.broke[k] || 0; suit(z, K, k, (t) => { const u = r && z.data.toast && z.data.toast[k] && !(K.trod && K.trod[k] > t) ? 0 : upAt(t); return { x, y: r ? y0 + s * u * 3 : y0 - s * u * 3, d: 1, go: u > 0 && u < 1, pose: u > 0.5 ? 'toast' : 'sit' }; }, { r }); } });
      z.data.toast = z.data.toast || {};
    },
    again(z, K) { K.trod = null; },
    frame(z, K, dt) {
      const p = z.player, u = upAt(K.t), T = z.data.toast, onTable = p.y >= MY - 3 && p.y <= MY + 3 && p.x >= X3 + 10 && p.x <= X3 + 101;
      for (const [i, a] of [[0, 0.7], [1, 12.4]]) once(K, 'up' + i, a, () => fx.shake(z, 3, 0.25)); once(K, 'sit', 7.9, () => fx.shake(z, 5, 0.3));
      if (onTable) SEATS.forEach((x, i) => { if (Math.abs(p.x - x) < 3) { const k = i * 4 + (p.y > MY ? 2 : 0) + 1; if (!T[k]) { T[k] = 1; (K.trod = K.trod || {})[k] = K.t; fx.bits(z, x, p.y, { n: 10, glyphs: 'oO°,\'', colors: ['#ffffff', '#e0dcf0'], speed: 26, life: 0.5, up: 3 }); z.float(x, p.y - 2, 'crash', '#ffffff', 0.4); } } });
      if (onTable && u < 0.4 && K.t > 7.9 && K.hurtT <= 0 && SEATS.some((x) => Math.abs(p.x - x) < 5)) { K.hurtT = 0.55; hurt(z, 'light', 'the knives and forks'); W.logOnce('tw:forks', 'They\'ve all started eating, and you\'re standing in the middle of the table.', 'c-bad'); fx.bits(z, p.x, p.y, { n: 8, glyphs: 'ψ|/\\', colors: ['#ffffff', '#c8d0e8'], speed: 20, life: 0.35 }); }
      for (const m of K.men) { const e = m.e; if (!m.p.go || Math.abs(p.x - e.x) > 2 || Math.abs(p.y - e.y) > 1) continue; const s = Math.sign(e.y - MY) * (m.r ? 1 : -1) * (u > 0.5 || upAt(K.t - 0.05) < u ? 1 : -1); shove(z, 0, s, 3); if (K.hurtT <= 0) { K.hurtT = 0.7; hurt(z, 'light', 'a chair'); } if (Math.abs(p.y - e.y) <= 1 && Math.abs(p.x - e.x) <= 2) { RL.carry(z, { path: [[p.x, MY]], secs: 0.25, height: 3, thud: false }); } }
    },
    floor(z, K, pen, time) { const T = z.data.toast || {}, soon = K.t > 6.3 && K.t < 8.1, now = K.t >= 7.9 && K.t < 12.6 && !(K.back > 0);   // before they sit down the knives and forks come out along both edges; while they're down, they're at it all over the table
      if (soon || now) { const n = Math.floor(time * 6); for (const [i, x] of SEATS.entries()) for (const s of [-1, 1]) for (let q = -2; q <= 2; q += 2) { const y = MY + s * (now ? (i + q + n) % 3 : 3); pen.put(x + q, y, 'ψ|ψ'[(q + 2) / 2], [70, 30, 40], (i + n) & 1 ? [240, 150, 120] : [226, 110, 90]); } }
      for (const m of K.men) for (const i of [-1, 0, 1]) pen.put(m.p.x + i, m.p.y + (Math.sign(m.p.y - MY) * (m.r ? 1 : 1)) + 0, '╥', [200, 144, 90], [74, 50, 38]); for (const k in T) if (T[k] && !(K.trod && K.trod[k] > K.t)) { const x = SEATS[k >> 2], y = MY + (k & 2 ? 2 : -3); for (let i = 0; i < 5; i++) pen.put(x - 3 + i * 1.5, y + (i & 1), i === 0 ? '\u00a0' : '°,\'.'[i & 3], [150, 144, 170]); } },
  });

  const ink0 = W.playerColor, CLOTHS = { 'a long table': 1, 'a candlestick': 1, 'a plate': 1, 'the edge of the table': 1 }; W.playerColor = () => { const z = W.zone; return z && z.id === 'tw_castle1' && !(W.hurtT > 0) && z.inside(z.player.x, z.player.y) && CLOTHS[z.tileAt(z.player.x, z.player.y).name] ? '#18121c' : ink0(); };   // a pale @ is lost on a white cloth

  // ================================================================ yellow 5: the window
  // Nothing happens in here. Something with scales goes past the window for a long time, and every suit stops until it has gone.
  const X4 = RX(4), PASS = [2.2, 11.5], EYE = 13, eyeAt = (t) => { const x = X4 - 28 + (t - PASS[0]) / (PASS[1] - PASS[0]) * 460; return t > PASS[0] && t < PASS[1] && x > X4 - 8 && x < X4 + 120 ? x : null; };
  KP.rooms.push({
    id: 'window', zone: 'tw_castle1', R: 20, box: [X4 + 3, Y.top + 7, X4 + 108, Y.bot - 2],
    come(z, K) { for (let i = 0; i < 9; i++) suit(z, K, i, (t) => { const u = t - Math.max(0, Math.min(t, PASS[1]) - PASS[0]), w = Math.sin(u * 0.8 + i * 0.7) * 5, still = t > PASS[0] && t < PASS[1]; return { x: X4 + 14 + i * 10 + w, y: MY + (i & 1 ? 9 : -9), d: Math.cos(u * 0.8 + i * 0.7) > 0 ? 1 : -1, go: !still, pose: still ? 'free' : 'polish' }; }); },
    frame(z, K, dt) { once(K, 'pass', PASS[0], () => { W.logOnce('tw:passes', 'Every suit of armour in the room stops what it\'s doing.', 'c-acc'); }); if (K.t > PASS[0] && K.t < PASS[1] && !(K.rum > K.t)) { K.rum = K.t + 0.9; fx.shake(z, 2, 0.5); }
      // the light of its eye goes down the room with its head. Whoever is moving when it gets to them is seen; whoever stands still is furniture
      const p = z.player, go = K.px !== p.x || K.py !== p.y; K.px = p.x; K.py = p.y; K.mv = go ? 0.16 : Math.max(0, (K.mv || 0) - dt); const x = eyeAt(K.t); if (K.eyed || x == null || RL.carried(z)) return;
      if (Math.hypot(p.x - x, (p.y - MY) * 1.86) < EYE - 1) { K.inEye = (K.inEye || 0) + dt; if (K.mv > 0 && K.inEye > 0.12) { K.eyed = 1; fx.shake(z, 5, 0.4); fx.wave(z, p.x, Y.top + 7, { from: 2, r: 34, t: 0.45, glyphs: '░·', color: '#fff0d0', thick: 5 }); RL.carry(z, { path: [[Math.max(X4 + 6, p.x - 18), Math.min(MY + 6, p.y + 4)]], secs: 0.5, height: 3 }); W.logOnce('tw:eyed', 'Something outside sees you move and blows on the window, and you end up sitting on the floor a good way back.', 'c-bad'); } }
      else if (K.inEye > 0) { K.eyed = 1; if (K.inEye > 0.25) { z.float(p.x, p.y - 3, '...', '#ffe0a0', 1); W.logOnce('tw:furniture', 'Something outside looks straight at you and takes you for furniture.', 'c-good'); } } },
    again(z, K) { K.eyed = 0; K.inEye = 0; },
    floor(z, K, pen, t) {
      const ex = eyeAt(K.t); if (ex != null) for (let y = -7; y <= 7; y++) for (let x = -EYE; x <= EYE; x++) { const X = Math.round(ex) + x, d = Math.hypot(x, y * 1.86); if (d > EYE || X < X4 + 3 || X > X4 + 108) continue; pen.mix(X, MY + y, Math.abs(x) < 2.6 * (1 - y * y / 40) ? [40, 24, 8] : [255, 220, 90], d > EYE - 1.6 ? 0.8 : 0.5, true); }
      const y0 = Y.top + 1, y1 = Y.top + 7, a = X4 + 6, b = X4 + 105, k = (K.t - PASS[0]) / (PASS[1] - PASS[0]); if (k < 0 || k > 1) return;
      const L = 330, head = a - 20 + k * (L + 130);   // it goes from left to right: a head, a neck, a long side, a tail
      for (let x = a; x <= b; x++) { if ((x - X4) % 12 === 6) continue; const u = head - x; if (u < 0 || u > L) continue; const th = u < 26 ? 2.2 + u * 0.08 : u < 60 ? 2.4 : u < 90 ? lerp(2.4, 6, (u - 60) / 30) : u < 230 ? 6 : lerp(6, 0.6, (u - 230) / 100), cy = y0 + 3 + Math.sin(u * 0.045 + 1) * 0.8;
        for (let y = y0; y <= y1; y++) { const d = Math.abs(y - cy); if (d > th) continue; const s = Math.floor(u), e = u > 12 && u < 17 && Math.abs(y - cy + 0.6) < 0.9, r = (s + y * 3) % 6; pen.put(x, y, e ? (u > 13.6 && u < 15.4 ? '█' : '▒') : ')(︶ )'[r % 2] || ')', e ? [255, 214, 80] : r < 2 ? [214, 200, 96] : [120, 150, 72], e ? [80, 50, 10] : d > th - 1 ? [34, 48, 30] : [58, 80, 44]); } }
      for (let j = 0; j < 9; j++) for (let x = a + 2; x < b + 5; x++) if (((x - (j >> 1) - X4 - 8) % 12 + 12) % 12 < 9) { const u = head - x + (j >> 1); if (u > 0 && u < L) pen.mix(x, Y.top + 9 + j, [40, 34, 30], 0.62, true); }
    },
  });

  // ================================================================ the chests
  // Everything you take goes back when this room's round does, forty seconds after you came in, wherever you are with it by then;
  // over the doorstep of the landing it's yours.
  const C = CA.CHESTS, L1 = CA.LAND1;
  KP.rooms.push({ id: 'chests', zone: 'tw_castle1', R: 40, box: [C.x0, 8, C.x1, 29],
    // the writer: robed, black, at the wall over the chests. While it writes, the round runs nearly twice as fast
    come(z, K) {
      K.pen = z.spawn({ kind: 'thing', id: 'twwriter', x: C.x - 4, y: 10, solid: true, footprint: true, sprite: [' ,_, ', '(   )', '/|||\\', '|||||', '\'\'\'\'\''], spriteAnchor: { x: 2, y: 4 }, spriteWhole: true, color: '#6a90ff', spriteColor: (c) => (c === '|' ? '#4a6ae0' : '#9ab4ff'), spriteBg: '#0c0c1c', nearBg: '#1a1a38', name: 'the writer', verb: 'tap it on the shoulder', desc: 'The writer has its back to you, and it\'s writing the evening down as fast as it happens.', onBump(e) {
        if (W.cd.attack > 0 || K.back > 0) return; W.cd.attack = W.attackTime(); e.hitT = 0.12; K.pokes = (K.pokes || 0) + 1; fx.bits(z, e.x, e.y - 2, { n: 9, glyphs: '.,*', colors: ['#2a3a80', '#6a90ff'], speed: 22, life: 0.5 }); if (K.pokes < 3) { W.log(K.pokes === 1 ? '"One moment, please," it says, without turning round.' : '"I\'ve nearly finished," says the writer, and writes a bit faster.', 'muted'); return; }
        K.fast = 1; e.hidden = true; e.solid = e.footprint = false; W.logOnce('tw:writer', 'The writer puts its pen behind its ear and leaves through the wall. The line it was on carries on by itself, more slowly.', 'c-good'); } }); K.things.push(K.pen); K.fast = 1.8;
    },
    // a chest you've had the gold out of is empty: the dark lining, till the gold goes back
    floor(z, K, pen) { const had = Object.assign({}, z.loot && z.loot.took, z.data.banked); for (const q in had) { const [i, j] = q.split(',').map(Number), x0 = C.x - 41 + i * 9, y0 = 10 + j * 5; for (let y = y0; y < y0 + 5; y++) for (let x = x0; x < x0 + 9; x++) { const t = z.inside(x, y) && z.tileAt(x, y); if (t && t.name === 'an open chest' && t.glyph !== '▬') pen.put(x, y, '\u00a0', [40, 24, 14], [34, 20, 12]); } } },
    again(z, K) { K.pokes = 0; K.fast = 1.8; Object.assign(K.pen, { hidden: false, solid: true, footprint: true }); },
    frame(z, K, dt) { const e = K.pen; if (e.hidden) return; const len = C.x1 - C.x0 - 14, u = (K.t / 20) % 1; e.x = Math.round(C.x0 + 5 + u * len); if (near(z.player, e.x, e.y - 2) < 4 && z.player.y >= 9) shove(z, 0, 1, 2); if (Math.random() < dt * 12) fx.bits(z, e.x + 3, 6 + (K.t > 20 ? 2 : 0), { n: 1, glyphs: 'ı/', colors: ['#ffffff'], speed: 5, life: 0.3 }); } });
  KP.chest = (z, x, y) => {
    if (W.cd.attack > 0) return; W.cd.attack = 0.25; const K = z.K; if (!K || K.r.id !== 'chests') return; const q = Math.floor((x - (C.x - 41)) / 9) + ',' + Math.floor((y - 10) / 5), L = z.loot || (z.loot = { t: K.t, n: 0, took: {} }); if (L.took[q] || (z.data.banked || {})[q]) return;
    L.took[q] = [x, y]; L.n++; { const each = '+' + G.fmt(Math.round(RL.ff('castle', 'find') / 32)); z.float(x, y - 1, each, '#ffe07a', 0.8); W.log('You take ' + each.slice(1) + ' fireflies\' worth of gold.', 'c-good'); } fx.bits(z, x, y, { n: 8, glyphs: '$*•', colors: ['#ffe07a', '#fff0b0'], speed: 16, life: 0.5, up: 3 });
    W.logOnce('tw:chests', 'Your pockets are getting heavy, and the writing on the wall goes on by another line.', 'c-acc');
  };
  // `e` at a chest takes what's in it. Walking into one only looks: nobody robs a room by brushing past it
  const chestBy = (z) => { if (z.id !== 'tw_castle1' || !z.K || z.K.r.id !== 'chests' || z.K.back > 0) return null; const p = z.player; for (const [dx, dy] of [[p.dx || 0, p.dy || 0], [0, -1], [0, 1], [-1, 0], [1, 0], [0, 2], [0, -2]]) { const x = p.x + dx, y = p.y + dy; if (!z.inside(x, y) || z.tileAt(x, y).name !== 'an open chest') continue; const Y0 = z.tileAt(x, y).glyph === '▬' ? y - 1 : y, q = Math.floor((x - (C.x - 41)) / 9) + ',' + Math.floor((Y0 - 10) / 5); if (!(z.loot && z.loot.took[q]) && !(z.data.banked || {})[q]) return [x, Y0]; } return null; };
  RL.hand({ id: 'castle_chest', name: 'an open chest', verb: 'take the gold', auto: true, can: (z) => !!chestBy(z), use: (z) => { const c = chestBy(z); if (!c) return false; W.cd.attack = 0; KP.chest(z, c[0], c[1]); return true; } });
  function loot(z, dt) {
    const L = z.loot; if (!L) return; L.t += dt * (z.K && z.K.r.id === 'chests' && z.K.fast || 1); const p = z.player;
    if (near(p, L1.x, L1.y) < 31) {
      const n = L.n * Math.round(RL.ff('castle', 'find') / 32), b = z.data.banked || (z.data.banked = {}); for (const q in L.took) b[q] = 1; z.loot = null; fx.wave(z, p.x, p.y, { r: 14, t: 0.4, glyphs: '$·', color: '#ffe07a', thick: 2 }); console.log('[castle] gold kept', L.n, L.plate ? 'and the yellow plate' : '');
      if (n) { G.gain(n); W.log('You\'ve got it over the doorstep, so you can keep ' + G.fmt(n) + ' fireflies\' worth of gold.', 'c-good'); } if (L.plate) G.twilight.plates.win('yellow', 'You\'re over the doorstep, and you\'ve still got the yellow plate under your arm.'); return;
    }
    if (L.t >= 40) { z.loot = null; if (L.plate) KP.plate(z); W.log(L.n ? 'The writing goes back to the beginning, and the gold flies out of your pockets and into the chests.' : 'The writing goes back to the beginning, and the yellow plate goes back to its stand.', 'c-bad'); const from = { x: p.x, y: p.y }, to = Object.values(L.took); fx.add(z, { life: 1.4, layer: 'air', anywhere: true, draw(pen, t, k) { to.forEach(([x, y], i) => { for (let q = 0; q < 6; q++) { const u = clamp(k * 1.5 - q * 0.05 - i * 0.02, 0, 1); pen.put(lerp(from.x, x, u), lerp(from.y, y, u) - Math.sin(u * Math.PI) * 6, '$*•'[q % 3], [255, 224, 122]); } }); } }); }
  }
  KP.always = [loot];

  // ================================================================ blue: the bridges
  // One round of forty seconds for the whole wing. The captain comes out of the middle tower, backing away along the long bridge
  // from a thing made of thorns, and at the twenty-second second he steps back into the bite. Bare brick has no writing on it:
  // what you put in the bite stays there, and the next time he puts his foot down there's something under it.
  const CAP = { on: 4, step: 22, off: 27, home: 29, R: 40 }, BT = CA.BITE, BB2 = CA.B;
  const capAt = (fixed) => (t) => {
    const u = leg(t, CAP.on, CAP.step), dance = Math.sin(t * 2.6) * 1.8 * (u > 0 && u < 1 ? 1 : 0), x = lerp(174, BT.x0 - 2, u) + dance;
    if (t < CAP.on) return { x: 174, y: 56, d: -1, th: 156, fight: false };
    if (t < CAP.step) return { x, y: 56, d: -1, th: x - 11 - Math.sin(t * 2.6 + 0.8) * 1.6, fight: true };
    if (!fixed) { const k = t - CAP.step; return { x: lerp(BT.x0 - 2, BT.x0 + 4, Math.min(1, k * 3)), y: 56 + Math.max(0, k - 0.3) * Math.max(0, k - 0.3) * 9, d: -1, fall: Math.max(0, k - 0.3), th: lerp(BT.x0 - 13, 150, leg(k, 1.5, 6)), fight: false }; }
    if (t < CAP.off) { const k = t - CAP.step; return { x: lerp(BT.x0 - 2, BT.x0 + 5, Math.min(1, k * 3)) - leg(k, 1.6, 4.4) * 7, y: 56, d: -1, th: BT.x0 - 11, fight: true, wins: k > 1.6 }; }
    if (t < CAP.home) return { x: BT.x0 - 2, y: 56, d: 1, th: null };
    return { x: lerp(BT.x0 - 2, 14, leg(t, CAP.home, 39)), y: 56, d: -1, th: null, go: true, away: t > 38.9 };
  };
  const CAPT = { l: [[raw`  ~~^  `, raw`  (=_) `, raw`-+-##\ `, raw`   / \ `], [raw`  ~~^  `, raw` \(=_) `, raw`  \##\ `, raw`   \|\ `]] }; CAPT.r = CAPT.l.map((f) => f.map((q) => Array.from(q).reverse().map((c) => FL[c] || c).join('')));
  G.registerEnemy({ id: 'twthorn', name: 'the thorns', glyph: '%', color: '#9aa860', hp: 100, atk: 1, dayOk: true, solid: true, ai: () => {}, sight: 1, noReel: true, desc: 'The thorns have climbed up over the side of the bridge, and they\'re only interested in one man.' });
  KP.rooms.push({
    id: 'bridges', zone: 'tw_castle2', R: CAP.R, box: [5, 1, BB2.W - 6, BB2.H - 2], nohand: true,
    write(z, K, pen, k, back) { for (const [a, b] of [[58, 118], [164, 236]]) for (let x = a; x < a + (b - a) * k; x++) for (const y of [51, 61]) pen.mix(x, y, back ? [255, 255, 255] : [90, 150, 255], 0.75, true); },
    come(z, K) {
      K.path = capAt(!!z.data.bite); if (!G.flag('twCaptainSaved') && !CA.after()) {
        K.cap = z.spawn({ kind: 'npc', id: 'twcaptain', x: 174, y: 56, glyph: 'C', solid: true, footprint: true, sprite: CAPT.l[0], spriteAnchor: { x: 3, y: 2 }, spriteAlways: true, spriteWhole: true, name: 'a captain in a plume', nearBg: '#2c3350', color: '#e6eaf8', spriteColor: (c) => (c === '~' || c === '^' ? '#ff6a5a' : c === '#' ? '#6a9aff' : '#eef2ff'), spriteBg: (c) => (c === '#' ? '#1c3474' : c === '~' || c === '^' ? null : '#2c3350'), desc: 'The captain is a very good fighter.', talk: () => {
          const c = K.path(K.t), n = K.said = (K.said || 0) + 1; if (n > 1 && K.t - (K.saidT || -9) < 1) return; K.saidT = K.t;
          W.log(c.fight && !c.wins ? ['"I\'m so sorry, not now," says the captain.', '"I\'m supposed to be guarding a door," says the captain, "but I never get as far as the door."', '"It\'s only ever one step back," says the captain, "but it gets me every time."'][n % 3] : G.flag('twCaptainSaved') || c.wins ? ['"There\'s a bridge there!" says the captain. "There\'s never been a bridge there before."', '"I must run," says the captain. "I should have been at the violet door hours ago, down at the bottom of the last stair. Come and say hello when you get to the landing!"'][n % 2] : 'The captain is listening for something behind him, and he doesn\'t turn round.', 'c-acc'); } }); K.things.push(K.cap);
        K.th = z.spawn({ kind: 'enemy', enemy: 'twthorn', id: 'twthorn', name: 'the thorns', x: 156, y: 56, hp: 9999, maxHp: 9999, footprint: true, sprite: ['  %#%}  ', '%{#%#%#>', '#%%#{%%>', '%#}%#%%>', '  #%{%  '], spriteAnchor: { x: 4, y: 2 }, spriteAlways: true, spriteWhole: true, spriteColor: (c, i, j) => (c === '>' ? '#ffe8d0' : (i + j) % 3 ? '#a8b860' : '#d87a70'), spriteBg: '#2c3420', onDamage: (e) => { z.float(e.x, e.y - 4, 'snick', '#c8d880', 0.4); return 0; } }); K.things.push(K.th);
      }
      if (!z.data.bite) K.things.push(z.spawn({ kind: 'thing', id: 'twbrick', x: 143, y: 67, solid: true, footprint: true, sprite: ['▟▀▙▟▀▙', '▜▄▛▜▄▛'], spriteAnchor: { x: 3, y: 0 }, spriteAlways: true, color: '#e8b890', spriteBg: '#8a5a40', name: 'a lump of bare brick', verb: 'pick up', desc: 'A lump of brick that fell off where the tower\'s been bitten. The bitten side is bare, without any writing on it.', onBump(e) { if (K.back > 0) return; z.lump = true; z.remove(e); W.logOnce('tw:lump', 'You get the lump of brick up on your shoulder. The rest of the wall has writing on it, but this bit doesn\'t.', 'c-good'); } }));
      // a man at a run on the first bridge, over and back
      K.run = z.spawn({ kind: 'enemy', enemy: 'twknight', id: 'twrunner', name: 'a knight at a run', x: 118, y: 56, hp: 9999, maxHp: 9999, footprint: true, spriteAlways: true, spriteWhole: true, sprite: CA.lawn.ART[0].run.l[0], spriteAnchor: { x: 6, y: 3 }, spriteColor: (c, i, j) => CA.lawn.tint(0, c, i, j, 0), spriteBg: (c, i, j) => CA.lawn.back(0, c, i, j), onDamage: (e) => { z.float(e.x, e.y - 4, 'clang', '#c8d0e8', 0.4); return 0; } }); K.things.push(K.run);
    },
    again(z, K) { K.path = capAt(!!z.data.bite); K.end = false; },
    after(z, K) { if (K.path) blueStand(z, K); },
    frame(z, K, dt) {
      blueStand(z, K); const p = z.player, c = K.path(K.t), e = K.th; if (K.hurtT <= 0 && !RL.carried(z)) {
        if (e && !e.hidden && Math.abs(p.x - e.x) < 5 && Math.abs(p.y - e.y) < 3) { K.hurtT = 0.9; hurt(z, 'medium', 'the thorns'); RL.carry(z, { path: [[G.clamp(p.x - 9, 120, 290), p.y]], secs: 0.3, height: 2, over: false, thud: false }); }
        const q = K.run; if (!q.hidden && Math.abs(p.x - q.x) < 7 && Math.abs(p.y - q.y) < 3) { K.hurtT = 4; hurt(z, 'medium', 'the man at a run'); const d = q._d; RL.carry(z, { path: [[G.clamp(p.x + d * 26, 52, 124), 56], [G.clamp(p.x + d * 34, 48, 128), 52]], secs: 0.6, height: 1.5 }); }
      }
      if (K.cap && c.fight && Math.random() < dt * 9) fx.bits(z, c.x - 5, 55 + G.rand(-1, 1), { n: 4, glyphs: '*\'%', colors: ['#ffffff', '#c8d880', '#ffe0a0'], speed: 18, life: 0.3 });
      if (K.cap && !z.data.bite) once(K, 'falls', CAP.step + 0.3, () => { if (Math.abs(p.x - 200) < 70) W.logOnce('tw:falls', 'The captain steps back where there isn\'t any bridge, and falls.', 'c-bad'); });
      if (K.cap && z.data.bite && K.path(CAP.off - 1).wins) {
        once(K, 'foot', CAP.step + 0.4, () => { W.log('The captain steps back on to bare brick. He looks down at it, and then up again.', 'c-good'); });
        once(K, 'wins', CAP.off - 0.5, () => { G.setFlag('twCaptainSaved'); console.log('[castle] the captain is saved'); hatch(z); fx.wave(z, 248, 65, { from: 2, r: 20, t: 0.6, glyphs: '░·', color: '#ffe08a', thick: 3 }); W.log('Somewhere under the bell, a hatch that\'s been stuck all evening falls open.', 'c-good'); fx.bits(z, BT.x0 - 11, 56, { n: 40, glyphs: '%#}{\'', colors: ['#a8b860', '#d87a70'], speed: 40, life: 0.8, up: 5, w: 8, h: 4 }); fx.shake(z, 5, 0.3); });
        once(K, 'home', 38.8, () => { W.log('The captain goes in at the landing to see to his violet door.', 'c-good'); });
      }
    },
    floor(z, K, pen) {
      const c = K.path(K.t); if (K.cap && c.fall > 0.3 && c.fall < 2.2) for (let i = 0; i < 5; i++) pen.put(c.x - 3 + i * 1.5, 62 + c.fall * 9 - i % 2, '~', [255, 106, 90].map((v) => v * (1 - c.fall / 2.4)));
      for (let i = 0; i < 26; i++) { const u = (K.t * (16 + i % 5 * 3) + i * 37) % BB2.W, y = (i * 29) % BB2.H, q = z.inside(Math.round(u), y) && z.tileAt(Math.round(u), y); if (q && q.name === 'the air') for (let j = 0; j < 4; j++) pen.put(u - j, y, '─', [70, 60, 110]); }   // the wind
    },
    air(z, K, pen) { if (z.lump) { const p = z.player; ['▟▀▙▟▀▙', '▜▄▛▜▄▛'].forEach((q, j) => Array.from(q).forEach((c, i) => pen.put(p.x - 3 + i, p.y - 3 + j, c, [232, 184, 144], [138, 90, 64]))); } },
  });
  function blueStand(z, K) {
    for (const e of [K.th, K.run]) if (e) e.engaged = false;   // no health bar for what can't be hurt
    const c = K.path(K.t); if (K.cap) { const e = K.cap; e.x = Math.round(c.x); e.y = Math.round(Math.min(108, c.y)); e.hidden = c.fall > 1.4 || !!c.away || (G.flag('twCaptainSaved') && !K.done.wins); e.fade = c.fall ? Math.max(0.1, 1 - c.fall * 0.7) : 1; e.sprite = CAPT[c.d < 0 ? 'l' : 'r'][(c.fight || c.go) ? Math.floor(K.t * (c.go ? 7 : 4)) & 1 : 0]; e.solid = e.footprint = !e.hidden && !c.fall && !(K.back > 0); if (e.solid && !RL.carried(z) && Math.abs(z.player.x - e.x) <= 4 && Math.abs(z.player.y - e.y) <= 2) { const w = RL.freeNear(z, z.player.x, z.player.y + (z.player.y < e.y ? -1 : 1)); if (w) put(z, w.x, w.y); } }
    if (K.th) { const e = K.th; e.hidden = c.th == null || (G.flag('twCaptainSaved') && !K.done.wins) || (c.wins && K.t > CAP.off - 0.5); if (c.th != null) e.x = Math.round(c.th); e.solid = !e.hidden && !(K.back > 0); e.footprint = e.solid; }
    const q = K.run, legs = [[2.2, 5.4, 126, 48], [12, 15.2, 48, 126], [22, 25.2, 126, 48], [32, 35.2, 48, 126]], l = legs.find(([a, b]) => K.t >= a && K.t < b); q.hidden = !l; q.solid = !!l && !(K.back > 0); q.footprint = q.solid; if (l) { q._d = l[3] > l[2] ? 1 : -1; q.x = Math.round(lerp(l[2], l[3], leg(K.t, l[0], l[1]))); q.y = 56; const a = CA.lawn.ART[0].run[q._d < 0 ? 'l' : 'r']; q.sprite = a[Math.floor(K.t * 7) % a.length]; }
  }
  const mend = (z) => { for (let y = BT.y0 + 1; y < BT.y1; y++) for (let x = BT.x0; x <= BT.x1; x++) z.setTile(x, y, 'β'); };
  KP.air = (z, x, y) => {
    if (z.id === 'tw_castle2' && z.lump && x >= BT.x0 - 1 && x <= BT.x1 + 1 && y >= BT.y0 && y <= BT.y1) {
      z.lump = false; z.data.bite = 1; mend(z); if (z.K && z.K.path && z.K.t < CAP.step) z.K.path = capAt(true); fx.shake(z, 6, 0.4); fx.bits(z, 200, 56, { n: 34, glyphs: '.,°▪', colors: ['#e8b890', '#a87858'], speed: 30, life: 0.7, up: 3, w: 8, h: 8 }); W.log('You heave the brick off your shoulder, and it fits the hole exactly.', 'c-good'); console.log('[castle] the bite is filled at', z.K && z.K.t.toFixed(1)); return;
    }
    W.logOnce('tw:air', 'It\'s a long way down, and there are thorns at the bottom.', 'muted');
  };
  // once he's across, there's a short way back from the bell: a hatch in its floor that comes out on the landing
  const hatch = (z) => { for (let y = 64; y <= 66; y++) for (let x = 245; x <= 251; x++) z.setTile(x, y, '1'); };
  KP.into.tw_castle2 = (z) => { if (z.data.bite) mend(z); if (G.flag('twCaptainSaved')) hatch(z); };

  // ================================================================ pink: under the clock
  // A capstan with three long bars. The nearer the end you push, the faster it goes, and the nearer you are to the weights. It
  // runs back when nobody pushes. When the round goes back, what you did in it is done again beside you by a pale you, bar and
  // all; the last two of them stay.
  const PK = CA.K, BAR = 30, RATE = 0.036, SLIP = 0.05, HZ = 20;
  const weightAt = (i, t) => ({ x: PK.slots[i], y: PK.cy + 32 * Math.sin(t * Math.PI * 2 / [5, 6.25, 6.25, 5][i] + [0.6, 2.2, 5.3, 3.4][i]) });
  const barAt = (K, b, r) => { const a = (K.q * 1 + b / 3) * Math.PI * 2 - Math.PI / 2; return { x: PK.cx + Math.cos(a) * r, y: PK.cy + Math.sin(a) * r / 1.86, a }; };
  const behind = (K, b, r) => { const a = barAt(K, b, r).a - 2.6 / r; return { x: PK.cx + Math.cos(a) * r, y: PK.cy + Math.sin(a) * r / 1.86 }; };
  // the clock's wheels, as shadows on the floor: the great one is the ring you walk in, with teeth, and six stand round it and are
  // turned by it. [degrees, radius, teeth]
  const GREAT = 41, NT = 40, WHEELS = [[0, 14, 14], [60, 10, 10], [120, 14, 14], [180, 10, 10], [240, 14, 14], [300, 10, 10]].map(([d, R, n]) => { const a = d * Math.PI / 180, q = GREAT + 2.5 + R; return { x: PK.cx + Math.cos(a) * q, y: PK.cy + Math.sin(a) * q / 1.86, a, R, n }; });
  const WT = ['.-###-.', '|#####|', '|##O##|', '|#####|', '\'-###-\''];
  const pressed = () => { const o = W.held.size > 0; return o; };
  function paleDraw(pen, S, i, k) {
    if (RL.pale) return RL.pale.draw(pen, S, i, k); const s = S[Math.min(S.length - 1, i)]; if (!s) return;
    [' .-. ', '( @ )', ' \'-\' '].forEach((q, j) => Array.from(q).forEach((c, u) => { if (c !== ' ' || j === 1) pen.put(s.x + u - 2, s.y + j - 1, c, [200, 216, 240].map((v) => v * k), [12, 14, 24]); }));
  }
  let mem = [];
  // Whoever you were goes to the bar and leans on it, even if you only looked round: then you see what one pair of hands does.
  // Only one of those: looking in twice mustn't wind it for you
  const LEAN = Array.from({ length: 25 * HZ }, (_, i) => { const t = i / HZ, u = clamp((t - 0.4) / 1.3, 0, 1); return { x: PK.cx - 2 * Math.sin(u * Math.PI), y: Math.round(lerp(22, 35, u)), dx: 0, dy: 1, act: u < 1 ? 'walk' : 'push', t, bar: u < 1 ? null : 0, r: 26 }; });
  KP.keepRec = (K) => { if (!K || !K.rec || K.rec.length <= 40) return; const pushed = K.rec.filter((q) => q.bar != null).length > 60; if (!pushed && K.pales.includes(LEAN)) return; K.pales.push(pushed ? K.rec : LEAN); while (K.pales.length > 2) K.pales.shift(); };
  const ONE = 0.2;   // how far round one pair of hands gets it
  const move1 = W.move; W.move = (dx, dy) => { const z = W.zone; if (z && z.id === 'tw_castle3') z.tapT = z.t + 0.25; return move1(dx, dy); };   // a tap leans on the bar as well as a key held down
  KP.rooms.push({
    id: 'clock', zone: 'tw_castle3', R: 25, box: [5, 9, PK.W - 6, PK.H - 5], nohand: true,
    // who you were last time comes in a second after you, if you went out by the door in the middle of it
    come(z, K) { K.q = 0; K.rec = []; K.acc = 0; K.pales = G.flag('twCastleWound') ? [] : mem; mem = []; K.lag = K.pales.length ? 1 : 0; K.bar = null; if (G.flag('twCastleWound')) K.q = 1; },
    goes(z, K) { KP.keepRec(K); K.lag = 0; K.rec = []; K.q0 = K.q; K.bar = null; },
    after(z, K) { if (K.back > 0 && !G.flag('twCastleWound')) K.q = (K.q0 || 0) * clamp(K.back / (K.len || KP.BACK), 0, 1); },
    frame(z, K, dt) {
      const p = z.player, done = G.flag('twCastleWound'), i = Math.floor((K.t - (K.lag || 0)) * HZ), out = K.now = []; let force = 0; const taken = new Set();
      if (i >= 0) for (const P of K.pales) { const s = P[Math.min(P.length - 1, i)]; if (!s) continue; let bar = null; if (s.bar != null && i < P.length) { bar = s.bar; while (taken.has(bar) && taken.size < 3) bar = (bar + 1) % 3; taken.add(bar); force += s.r / 28; } out.push({ P, i, s, bar }); }
      if (out.some((g) => Math.abs(g.s.x - p.x) < 40 && Math.abs(g.s.y - p.y) < 15)) W.logOnce('tw:pale', 'You see yourself come in at the door.', 'c-acc');
      // you: near a bar, holding any key that isn't away from it, you've got hold of it until you let go
      const dx = p.x - PK.cx, dy = (p.y - PK.cy) * 1.86, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), hold = pressed() || z.t < (z.tapT || 0); K.off = Math.max(0, (K.off || 0) - dt);
      if (K.bar != null && (!hold || RL.carried(z) || z.dying)) K.bar = null;
      // a key you've just put down that points out along the bar, or back against it, lets go of it
      const held = new Set(W.held.keys()), fresh = [...held].filter((k) => !(K.held && K.held.has(k))); K.held = held;
      if (K.bar != null) for (const k of fresh) { const [ux, uy] = { d: [1, 0], arrowright: [1, 0], a: [-1, 0], arrowleft: [-1, 0], w: [0, -1], arrowup: [0, -1], s: [0, 1], arrowdown: [0, 1] }[k] || [0, 0], g = barAt(K, K.bar, 10).a; const on = uy * Math.cos(g) - ux * Math.sin(g); if ((ux * Math.cos(g) + uy * Math.sin(g) > 0.6 && on < 0.5) || on < -0.5) { K.bar = null; K.off = 0.6; W.logOnce('tw:letgo', 'You let go of the bar.', 'muted'); break; } }
      if (K.bar == null && hold && !done && !K.off && !RL.carried(z) && r > 6 && r < BAR + 1) for (let b = 0; b < 3; b++) { if (taken.has(b)) continue; let d = a - barAt(K, b, 10).a; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) * r < 4.5) { K.bar = b; K.r2 = clamp(r, 9, 28); W.logOnce('tw:bar', 'You lean on the bar, and it starts to go round.', 'c-acc'); break; } }
      if (K.bar != null) { force += K.r2 / 28; const key = [...W.held.keys()][0], q = behind(K, K.bar, K.r2); void key; put(z, Math.round(q.x), Math.round(q.y)); p.dx = 0; }
      if (!done) { const was = K.q; const hands = taken.size + (K.bar != null ? 1 : 0); K.q = clamp(K.q + (force ? force * RATE : -SLIP) * dt, 0, hands === 1 ? Math.max(was, ONE) : 1); K.force = force;
        const stuck = hands === 1 && K.q >= ONE; if (stuck && (K.creak = (K.creak || 0) - dt) <= 0) { K.creak = 1.4; fx.shake(z, 1.5, 0.2); const g = out.find((q) => q.bar != null), at = K.bar != null ? p : behind(K, g.bar, g.s.r); z.float(Math.round(at.x), Math.round(at.y) - 3, 'creak', '#ffb0d8', 0.8); fx.bits(z, at.x, at.y - 1, { n: 6, glyphs: '\',', colors: ['#e0f0ff', '#ffd0e8'], speed: 14, life: 0.4, up: 3 }); W.logOnce('tw:one', K.bar != null ? 'The bar gives a little and then stops. You keep pushing, but it only creaks.' : 'The bar gives a little and then stops. The other you goes on pushing.', 'muted'); }
        if (hands > 1 && K.bar != null) W.logOnce('tw:two', 'With both of you pushing, the bar goes round.', 'c-good'); if (Math.floor(K.q * 24) !== Math.floor(was * 24)) { fx.shake(z, force ? 1.5 : 1, 0.12); fx.bits(z, PK.cx, PK.cy, { n: 5, glyphs: '\'.', colors: ['#ffb0d8'], speed: 14, life: 0.3 }); }
        if (K.q >= 1) { G.setFlag('twCastleWound'); K.bar = null; fx.shake(z, 14, 1.2); fx.wave(z, PK.cx, PK.cy, { from: 6, r: 70, t: 0.9, glyphs: '░·', color: '#ffb0d8', thick: 4 }); W.log('The bar goes right round and catches. Somewhere over your head, a whole staircase comes down with a THUMP.', 'c-good'); console.log('[castle] the stair is wound down in round', K.n + 1); } }
      for (let w = 0; w < 4; w++) { const q = weightAt(w, K.t); if (K.hurtT <= 0 && !RL.carried(z) && Math.abs(p.x - q.x) < 5 && Math.abs(p.y - q.y) < 3) { K.hurtT = 1; K.bar = null; K.off = 0.8; hurt(z, 'heavy', 'the weight', { down: 0.3 }); fx.shake(z, 7, 0.3); const s = Math.sign(q.x - PK.cx) || 1; RL.carry(z, { path: [[G.clamp(p.x - s * 13, 8, PK.W - 9), p.y]], secs: 0.45, height: 5 }); } }
      K.acc += dt; while (K.acc >= 1 / HZ) { K.acc -= 1 / HZ; const l = K.rec[K.rec.length - 1]; K.rec.push({ x: p.x, y: p.y, dx: p.dx || 0, dy: p.dy || 0, act: K.bar != null ? 'push' : l && (l.x !== p.x || l.y !== p.y) ? 'walk' : 'still', t: z.t, bar: K.bar, r: K.r2 }); }
    },
    floor(z, K, pen, t) {
      // the shadows of the clock's wheels, let down through the ceiling with the pink light. They go round with the capstan, and a tooth at a time when nobody is pushing
      const tick = Math.floor(K.t * 2) / 2 * 0.05 + K.q * 6.283, [bx0, by0, bx1, by1] = K.r.box;
      const gear = (gx, gy, R, n, turn, rim, hub) => { for (let y = Math.max(by0, Math.ceil(gy - (R + 3) / 1.86)); y <= Math.min(by1, gy + (R + 3) / 1.86); y++) for (let x = Math.max(bx0, Math.ceil(gx - R - 3)); x <= Math.min(bx1, gx + R + 3); x++) { const dx = x - gx, dy = (y - gy) * 1.86, r = Math.hypot(dx, dy); if (r > R + 3) continue; const a = Math.atan2(dy, dx) - turn;
        if (r > R ? Math.cos(a * n) > 0.1 : r > R - rim) pen.mix(x, y, [255, 130, 190], 0.4); else if (hub && (r < 3.4 || Math.abs(Math.sin(a * 2)) * r < 1.3)) pen.mix(x, y, [255, 130, 190], r < 3.4 ? 0.4 : 0.26); } };
      gear(PK.cx, PK.cy, GREAT, NT, tick, 0, false); for (const g of WHEELS) gear(g.x, g.y, g.R, g.n, g.a + Math.PI + Math.PI / g.n - (tick - g.a) * NT / g.n, 3, true);
      for (let w = 0; w < 4; w++) { const q = weightAt(w, K.t); for (let y = -3; y <= 3; y++) for (let x = -5; x <= 5; x++) if (Math.hypot(x, y * 1.86) < 6) pen.mix(q.x + x + 2, q.y + y + 2, [0, 0, 0], 0.6, true);
        // where it'll be in the next second
        for (let s = 24; s > 0; s--) { const f = weightAt(w, K.t + s * 0.045), a = 1 - s / 27; for (let x = -4; x <= 4; x++) pen.mix(f.x + x, f.y, [255, 110, 60], 0.34 * a, true); if (s % 4 === 0) for (const x of [-4, 4]) pen.put(f.x + x, f.y, f.y > q.y ? 'v' : '^', [255, 226, 170]); } }
      const lit = Math.round(K.q * 120); for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2 - Math.PI / 2; for (let r = 33; r < 36; r++) pen.mix(PK.cx + Math.cos(a) * r, PK.cy + Math.sin(a) * r / 1.86, i < lit ? [255, 120, 180] : [90, 50, 76], i < lit ? 0.8 : 0.5, true); }   // how far round it has gone
    },
    air(z, K, pen, t) {
      for (let b = 0; b < 3; b++) for (let r = 5; r <= BAR; r += 0.5) { const q = barAt(K, b, r); pen.put(q.x, q.y, r > BAR - 3 ? '▓' : '▒', [255, 214, 150], [122, 78, 44]); }
      for (let y = -2; y <= 2; y++) for (let x = -5; x <= 5; x++) if (Math.hypot(x, y * 1.86) < 5.4) pen.put(PK.cx + x, PK.cy + y, x || y ? '●' : '╬', [255, 214, 150], [110, 70, 50]);
      for (const g of K.now || []) { const S = g.P.slice(Math.max(0, g.i - 9), g.i + 1).map((s) => Object.assign({}, s)); if (!S.length) continue; if (g.bar != null) { const q = behind(K, g.bar, g.s.r); for (const s of S) if (s.bar != null) { s.x = Math.round(q.x); s.y = Math.round(q.y); } } paleDraw(pen, S, S.length - 1, K.back > 0 ? 0.4 : g.i < g.P.length ? 1 : 0.4); }
      for (let w = 0; w < 4; w++) { const q = weightAt(w, K.t); WT.forEach((l, j) => Array.from(l).forEach((c, i) => pen.put(q.x - 3 + i, q.y - 2 + j, c, c === 'O' ? [255, 200, 120] : [210, 206, 226], [66, 60, 84]))); }
    },
  });

  // ================================================================ the last stair: the captain's door, or the ledge and the star
  const S4 = CA.S4, VD = CA.ringAt(17.5, 48);
  KP.into.tw_castle4 = (z) => {
    z.star4 = null; if (!G.flag('twCaptainSaved')) return;
    for (let y = 0; y < z.h; y++) for (let x = 0; x < z.w; x++) if (z.def.map[y][x] === 'U') z.setTile(x, y, 'F');
    z.spawn({ kind: 'npc', id: 'twcaptain', x: CA.ringAt(17, 57).x, y: CA.ringAt(17, 57).y, glyph: 'C', solid: true, footprint: true, sprite: CAPT.r[0], spriteAnchor: { x: 3, y: 2 }, spriteAlways: true, spriteWhole: true, name: 'the captain', nearBg: '#2c3350', color: '#e6eaf8', spriteColor: (c) => (c === '~' || c === '^' ? '#ff6a5a' : c === '#' ? '#6a9aff' : '#eef2ff'), spriteBg: (c) => (c === '#' ? '#1c3474' : c === '~' || c === '^' ? null : '#2c3350'), desc: 'The captain is holding a violet door open with his back.',
      talk: () => G.ui.dialog([{ who: 'the captain', text: 'I made it, thanks to you! All I have to do is say the word and stand here, and the door stays open. I hadn\'t got to it once all evening.' }, { who: 'the captain', text: 'You go on up. The wall gets warm after the second landing, so please don\'t lean on it.' }]) });
  };
  // Out on the ledge the star keeps level with you, out in the air. It stops, shows the line it's going to come down (to where
  // you'll be if you go on as you are), and comes down it.
  const STAR = { wait: 1.5, tell: 0.95, v: 92, r: 100, back: 55 };
  KP.always.push((z, dt) => {
    if (z.id !== 'tw_castle4') return; const p = z.player, r = Math.hypot(p.x - S4.cx, (p.y - S4.cy) * 1.86), on = r > 65.5 && !RL.carried(z), a = CA.ang(p.x, p.y); let s = z.star4;
    if (on) { const w = z.was4 || (z.was4 = []); w.push([z.t, a]); while (w.length > 1 && z.t - w[0][0] > 0.35) w.shift(); } else z.was4 = null;
    if (!s) { if (!on) return; const q = CA.ringAt(a + 30, STAR.r); s = z.star4 = { x: q.x, y: q.y, st: 'wait', t: 0 }; W.logOnce('tw:star4', 'The star has seen you.', 'c-bad'); }
    s.t += dt; const go = (x, y, v) => { const d = Math.hypot(x - s.x, (y - s.y) * 1.86) || 1, k = Math.min(1, v * dt / d); s.x += (x - s.x) * k; s.y += (y - s.y) * k; return d; };
    if (s.st === 'wait') { const q = CA.ringAt(a + 16, STAR.r), d = go(q.x, q.y, on ? 62 : 26); if (!on && s.t > 4) { z.star4 = null; return; } if (on && s.t > STAR.wait && d < 12) { const w = z.was4, v = w.length > 1 ? (w[w.length - 1][1] - w[0][1]) / Math.max(0.1, w[w.length - 1][0] - w[0][0]) : 0, to = CA.ringAt(G.clamp(a + v * (STAR.tell + 0.3), 6, 209), 70), n = Math.hypot(to.x - s.x, (to.y - s.y) * 1.86) || 1; Object.assign(s, { st: 'tell', t: 0, x0: s.x, y0: s.y, ux: (to.x - s.x) / n, uy: (to.y - s.y) / n, long: n + 22, tx: to.x, ty: to.y }); } }
    else if (s.st === 'tell') { if (s.t > STAR.tell) { s.st = 'dive'; s.t = 0; } }
    else { const k = Math.min(s.long, s.t * STAR.v); s.x = s.x0 + s.ux * k; s.y = s.y0 + s.uy * k; if (Math.random() < dt * 60) fx.bits(z, s.x, s.y, { n: 2, glyphs: '·*', colors: ['#fff6c0', '#ffffff'], speed: 8, life: 0.5 });
      if (on && !s.hit && Math.hypot(p.x - s.x, (p.y - s.y) * 1.86) < 6) { s.hit = true; fx.wave(z, p.x, p.y, { r: 16, t: 0.4, glyphs: '*·', color: '#ffffff', thick: 2 }); hurt(z, 'light', 'the star'); const path = []; for (let b = a - 8; b > Math.max(8, a - STAR.back); b -= 8) { const q = CA.ringAt(b, 70); path.push([q.x, q.y]); } if (path.length) RL.carry(z, { path, secs: 0.3 + path.length * 0.07, height: 5 }); W.logOnce('tw:star4b', 'The star knocks you a good way back along the ledge and keeps going.', 'c-bad'); }
      if (k >= s.long) { fx.wave(z, s.tx, s.ty, { r: 8, t: 0.25, glyphs: '·', color: '#fff6c0', thick: 1 }); s.st = 'wait'; s.t = 0; s.hit = false; } }
  });
  // The grey guest comes down the stair as you go up it. It takes half of whatever health you've got, and never the last of it.
  const GREY = [' .--. ', '( oo )', '|    |', '\'^\'^\'^'];
  KP.always.push((z, dt) => {
    if (z.id !== 'tw_castle4') return; const p = z.player, r = Math.hypot(p.x - S4.cx, (p.y - S4.cy) * 1.86), a = CA.ang(p.x, p.y), g = z.guest || (z.guest = { a: 215, r: 48, off: 0 }); g.t = (g.t || 0) + dt; g.off -= dt; const inside = r < 61 && r > 36;
    if (g.off > 0) return; if (g.off < 0 && g.wait) { g.wait = false; g.a = Math.min(318, a + 110); } if (!inside) return;
    g.a -= dt * 13; g.r += clamp(r - g.r, -1, 1) * dt * 2.5; g.r = clamp(g.r, 43, 54); if (g.a < 24) { g.off = 4; g.wait = true; return; } if (g.a - a > 150 || a < 19) return; const q = CA.ringAt(g.a, g.r); g.x = q.x; g.y = q.y;
    if (Math.hypot(p.x - q.x, (p.y - q.y) * 1.86) < 4.2 && !RL.carried(z)) { const lost = Math.floor(G.state.hp / 2); if (lost > 0) { G.state.hp -= lost; z.float(p.x, p.y - 2, '-' + lost, '#b0b8d0', 0.9); W.hurtT = 0.25; } g.off = 9; g.wait = true; fx.wave(z, p.x, p.y, { r: 12, t: 0.5, glyphs: '░·', color: '#8890a8', thick: 3 }); W.logOnce('tw:grey', 'A grey guest walks right through you on its way down the stair and takes half of your health.', 'c-bad'); }
  });
  const beat = (t) => Math.floor(t * 20);
  const enter0 = KP.enter; KP.enter = (z) => { enter0(z); if (z.id === 'tw_castle4') fx.add(z, { life: 1e9, layer: 'air', still: true, anywhere: true, draw(pen, t) { const g = z.guest; if (g && g.x && !(g.off > 0)) GREY.forEach((l, j) => Array.from(l).forEach((c, i) => { const x = g.x - 3 + i, y = g.y - 2 + j; if (!pen.sees(x, y)) return; if (c !== ' ' || (j && j < 3)) { pen.mix(x, y, [44, 46, 70], 0.8, true); if (c !== ' ') pen.put(x, y, j === 3 && beat(t / 4) & 1 ? '^\''[i & 1] : c, c === 'o' ? [255, 255, 255] : [190, 198, 226]); } })); const s = z.star4; if (!s) return; if (s.st === 'tell') { const n = beat(t); for (let q = 0; q < s.long; q++) { const x = s.x0 + s.ux * q, y = s.y0 + s.uy * q; pen.glow(x, y, [255, 230, 140], 0.3); if ((q - n + 600) % 5 < 2) pen.put(x, y, '*', [255, 246, 190]); } for (let j = -3; j <= 3; j++) for (let i = -6; i <= 6; i++) if (Math.hypot(i, j * 1.86) < 6) pen.glow(s.tx + i, s.ty + j, [255, 230, 140], 0.1 + 0.2 * Math.min(1, s.t / STAR.tell)); } for (let j = -4; j <= 4; j++) for (let i = -8; i <= 8; i++) { const d = Math.hypot(i, j * 1.86) / 8; if (d < 1) pen.glow(s.x + i, s.y + j, [240, 236, 255], 0.6 * (1 - d)); } [raw` \ | / `, raw`-- * --`, raw` / | \ `].forEach((l, j) => Array.from(l).forEach((c, i) => { if (c !== ' ') pen.put(s.x - 3 + i, s.y - 1 + j, c, c === '*' || Math.floor(t * 6) & 1 ? [255, 255, 255] : [255, 236, 160]); })); } }); };
})();
