// The hollow hill (60, "Two small places"): who lives there, and its rules. The places: small.js. What it all looks like:
// small-fx.js. The well: small-boss.js.
//
// Forty redcaps and one pair of boots. Whoever has the boots on leads (z.hl.lead: a redcap, you, or nobody while the boots
// stand by the bed), and all the others do what the boots do: they march four abreast along the cells the boots walked
// (hl.trail), gather round when the boots stand still, dig what the boots kick, lie down when the boots are taken off.
//   A turn: the one in the boots has an idea (IDEAS), carries it out, goes to the good bed and dozes with one eye open (hl.bed).
//   The eye watches one side of the room (small-fx.js draws where); a beetle let go draws it. Step on the boots and they're
//   yours for T.TURN seconds, or win them at skittles. Kick a wall (walk at it) and all forty dig there; `e` stamps.
//   Before bed the one in the boots yawns, and all the others copy it down the line (hl.yawn): that is the warning.
//   Whoever you had them off hops after you barefoot, nearer all the time: that is the clock. Then somebody else has them.
// Saved in zoneData('tw_hill1'): dug {pocket: true}, took {id: true}, roof (it has come down), stair (the same: it comes down as a slope), seen (you've been in: the front door is your size), met (the old one).
(function () {
  const W = G.world, SM = G.realmSmall, RL = G.realm, AS = W.CELL_ASPECT, fx = W.fx, CAVE = SM.CAVE;
  const T = SM.T = {
    N: 40, FILES: 4, FIRST: 7, RANK: 4.4, FILE: 4,        // four abreast; distances in columns (a row is AS of them)
    PACE: 22, CATCH: 38, SETTLE: 0.45,                    // the leader's pace, theirs at most; how long the boots stand before they crowd round
    BEAT: 7,                                              // footfalls a second: all forty on the same foot
    TURN: 30, LACE: 10, ORE: 1200, HEAR: 34, NEAR: 19, DIG: 8, FEW: 10,                            // seconds the boots are yours; to dig one pocket; how many have to be there to dig
    DOZE: 11, TURNOVER: 5.5, EYE: { half: 1.0, far: 34, wake: 0.6 },   // in bed: seconds, when they turn over; the eye: half its width, how far, how long until it is sure
    STAMP: 0.42, ROOF: 3, BALL: 46, SWEEP: 1.9, ROOM: 5.6,
  };
  const D = (ax, ay, bx, by) => Math.hypot(ax - bx, (ay - by) * AS), once = (k, t, c) => W.logOnce('small:' + k, t, c || 'muted'), mem = () => G.zoneData('tw_hill1'), ORE = 'twcapore';

  // ---------------------------------------------------------------- finding the way: walking distance from one cell to all
  const NB = [[1, 0, 10], [-1, 0, 10], [0, 1, 19], [0, -1, 19], [1, 1, 21], [1, -1, 21], [-1, 1, 21], [-1, -1, 21]];
  function field(z, x0, y0, free = isFree) {
    const w = z.w, d = new Int32Array(w * z.h).fill(1e9), B = [[y0 * w + x0]]; d[y0 * w + x0] = 0;
    for (let c = 0; c < B.length; c++) { if (!B[c]) continue; for (const i of B[c]) { if (d[i] !== c) continue; const x = i % w, y = (i - x) / w; for (const [a, b, k] of NB) { const X = x + a, Y = y + b; if (!free(z, X, Y) || (a && b && (!free(z, x + a, y) || !free(z, x, y + b)))) continue; const j = Y * w + X, n = c + k; if (n < d[j]) { d[j] = n; (B[n] = B[n] || []).push(j); } } } }
    return d;
  }
  const isFree = (z, x, y) => z.inside(x, y) && !z.tileSolid(x, y, { kind: 'enemy' }) && !(z.shutCells && z.shutCells.has(y * z.w + x));
  const free = isFree, down = (z, f, x, y, free = isFree) => { let best = null, bd = f[y * z.w + x]; for (const [a, b] of NB) { if (!free(z, x + a, y + b) || (a && b && (!free(z, x + a, y) || !free(z, x, y + b)))) continue; const v = f[(y + b) * z.w + x + a]; if (v < bd) { bd = v; best = { x: x + a, y: y + b }; } } return best; };
  const clear = (z, x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 1; i <= n; i++) if (!free(z, Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n))) return false; return true; };
  const shutCells = (z) => { z.shutCells = new Set(); for (const e of z.entities) if (e.solid) for (const c of (e.sprite ? W.spriteCells(e) : [e])) z.shutCells.add(c.y * z.w + c.x); };

  // ---------------------------------------------------------------- a redcap
  const CAPS = ['#e04040', '#d03636', '#ec5048'], COATS = ['#8a9a6a', '#7a8aa8', '#a88a5a', '#9a7aa0', '#8a8478'];
  const POSE = {
    stand: [' ▲ ', '(ö)'], l: [' ▲ ', '\\ö)'], r: [' ▲ ', '(ö/'], jump: ['\\▲/', '(ö)'], land: [' ▲ ', '_ö_'],
    look1: [' ▲/', ' (ö'], 'look-1': ['\\▲ ', 'ö) '], up1: [' ▲/', '(ö)'], down1: [' ▲ ', '(ö\\'], 'up-1': ['\\▲ ', '(ö)'], 'down-1': [' ▲ ', '/ö)'], doze: ['  z', '(-)▲'], doze2: ['   ', '(-)▲'], cross: ['\\▲/', '(ò)'], cross2: [' ▲ ', '/ò\\'], yawn: ['\\▲/', '(O)'],
  };
  const SHOD = {}, shod = (k, left) => { const id = k + (left ? '<' : '>'); return SHOD[id] || (SHOD[id] = POSE[k].map((r) => r.padEnd(3)).concat(left ? '▟ ▟' : '▙ ▙')); };
  G.registerEntityKind('smallcap', { layer: 3, verb: () => null, defaults: { solid: false, spriteOnly: true, glyph: '▲', color: '#e04040', name: 'a redcap' },
    init(e) { e.fx = e.x; e.fy = e.y; e.cap = CAPS[e.k % 3]; e.coat = COATS[(e.k * 7) % 5]; e.gait = 0.97 + ((e.k * 37) % 7) / 100; e.turn = 1; e.spriteAnchor = { x: 1, y: 1 }; e.spriteColor = (c) => (c === '▲' ? e.cap : 'öòO-'.includes(c) ? '#f0c8a0' : '▙▟'.includes(c) ? '#ffc84a' : c === 'z' ? '#8a94c8' : e.coat); pose(e, 'stand'); },
    descExtra: (e) => (e.shod ? 'A redcap as high as your boot, and wearing boots. The others can\'t take their eyes off them.' : e.owner ? 'A redcap who was wearing the boots a minute ago, and is hopping mad.' : 'A barefoot redcap, no higher than your boot.') });
  function pose(e, k) { if (e.posed === k && e.wasShod === e.shod && e.wasTurn === e.turn) return; e.posed = k; e.wasShod = e.shod; e.wasTurn = e.turn; e.sprite = e.shod ? shod(k, e.turn < 0) : POSE[k]; e.spriteAnchor = { x: 1, y: 1 }; }
  G.registerEntityKind('smallboots', { layer: 4, verb: () => 'put them on', defaults: { solid: false, glyph: '▙', color: '#ffc84a', name: 'the boots', desc: 'One good pair of boots, two sizes too small for you. All round the room, sleeping redcaps have their faces turned towards them.', light: { radius: 2, color: '#ffd070', intensity: 1.1, flicker: 0.15 } },
    init(e) { e.sprite = ['▙ ▙']; e.spriteAnchor = { x: 1, y: 0 }; }, onStep: (e, z) => yours(z, 'You put the boots on, and all over the hill forty redcaps sit up.') });

  // ---------------------------------------------------------------- the boots change feet
  function takeLead(z, who) {
    const L = z.hl, was = L.lead; if (was && was.kind) { was.shod = false; was.light = null; }
    for (const e of L.men) { e.job = null; e.owner = false; e.hidden = false; } const b = z.find('small_boots'); if (b) z.remove(b); if (L.bed) { L.bed = null; SM.bedLook(z, 0); }
    L.lead = who; L.trail = [{ x: who.x, y: who.y, s: 0 }]; L.still = 0; L.crowd = null; L.act = null; L.gf = null; L.wait = 0; L.yawn = null;
    if (!who.kind) SM.shoes(z); else { who.shod = true; who.light = W.light({ radius: 1.6, color: '#ffd070', intensity: 0.9, flicker: 0.1 }); }
    const f = L.f = field(z, who.x, who.y); L.fAt = z.t; L.order = L.men.filter((e) => e !== who).sort((a, b) => f[a.y * z.w + a.x] - f[b.y * z.w + b.x]);
  }
  function yours(z, line) {
    const L = z.hl, from = L.lead && L.lead.kind ? L.lead : L.chief; takeLead(z, z.player); L.until = z.t + T.TURN + (G.qty('twbootlace') ? T.LACE : 0); L.chief = from; if (from) from.owner = true; L.stamps = 0;
    W.log(line, 'c-good'); fx.wave(z, z.player.x, z.player.y, { r: 16, t: 0.6, glyphs: '·°', color: '#ffd070', thick: 2 }); console.log('[small] you have the boots');
  }
  // somebody has them back: whoever is nearest, and it is never the one who lost them
  function theirs(z, line) {
    const L = z.hl, p = z.player, who = L.men.filter((e) => !e.owner).sort((a, b) => D(a.x, a.y, p.x, p.y) - D(b.x, b.y, p.x, p.y))[0]; takeLead(z, who); L.chief = who;
    if (line) W.log(line, 'c-acc'); fx.bits(z, p.x, p.y, { n: 16, glyphs: '▙▟*\'', colors: ['#ffc84a', '#e04040'], speed: 18, life: 0.6, up: 8 });
    const half = CAVE.pockets.find((q) => !mem().dug[q.id] && L.dig[q.id].n > 5); idea(z, half ? 'fill' : null, half); console.log('[small] the boots go back; next idea:', L.idea);
  }

  // ---------------------------------------------------------------- what the one in the boots wants to do next
  const { cx, cy, ring } = CAVE, on = (deg) => { const a = deg * Math.PI / 180; return { x: Math.round(cx + Math.cos(a) * ring.rx), y: Math.round(cy + Math.sin(a) * ring.ry) }; }, BED = { x: cx + 9, y: cy, bed: true };
  const IDEAS = {
    round: () => [45, 90, 135, 180, 225, 270, 315, 360].map(on).concat(BED),
    face: () => [on(225), { x: cx - 6, y: 16 }, { x: cx - 6, y: 9, go: (z) => stamp(z, 12, 0, -1) }, { x: cx + 6, y: 16 }, on(315), on(360), BED],
    skittles: () => [on(180), { x: 30, y: cy, go: (z) => allBowl(z) }, { x: 34, y: cy }, on(135), on(90), on(45), BED],
    fill: (z, q) => [{ x: q.mouth.x + Math.sign(cx - q.mouth.x) * 3, y: q.mouth.y + Math.sign(cy - q.mouth.y), go: (zz) => fill(zz, q) }, BED],
    again: () => [on(25), BED],
  }, TURNS = ['round', 'face', 'round', 'skittles'];
  function idea(z, name, q) { const L = z.hl; L.idea = name || TURNS[L.turns++ % TURNS.length]; L.legs = IDEAS[L.idea](z, q); L.leg = 0; L.gf = null; }
  function chief(z, dt) {
    const L = z.hl, e = L.lead; if (!e || !e.kind || L.act) return;
    const g = L.legs[L.leg]; if (!g) return idea(z);
    // the last leg is to bed: a yawn first, standing still, so that you can see it coming
    if (g.bed && L.yawnFor !== L.legs) { L.yawnFor = L.legs; L.yawn = z.t; SM.told('yawn', 'The redcap in the boots yawns, and thirty-nine others catch it.'); } if (L.yawn != null && z.t - L.yawn < 1.3) { pose(e, z.t - L.yawn < 1 ? 'yawn' : 'stand'); return; }
    if (!L.gf || L.gfLeg !== g) { L.gf = field(z, g.x, g.y); L.gfLeg = g; }
    const left = L.gf[e.y * z.w + e.x];
    if (left < (g.go || g.bed ? 20 : 45) || left > 1e8) {
      if (left > 1e8) { L.leg++; return; }
      if (g.bed) return toBed(z); if (g.go) { pose(e, 'stand'); if (L.still < 1.4) return; g.go(z); }
      L.leg++; return;
    }
    L.wait -= dt; if (L.wait > 0) return; const n = down(z, L.gf, e.x, e.y); if (!n) return;
    if (n.x !== e.x) e.turn = Math.sign(n.x - e.x); L.wait = Math.max(0, L.wait + D(n.x, n.y, e.x, e.y) / T.PACE); e.x = n.x; e.y = n.y; e.fx = n.x; e.fy = n.y; pose(e, Math.floor(z.t * T.BEAT) & 1 ? 'l' : 'r');
    const p = z.player; if (Math.abs(p.x - e.x) <= 2 && Math.abs(p.y - e.y) <= 1) { W.knock(Math.sign(p.x - e.x) || 1, Math.sign(p.y - e.y), 3); SM.told('aside', 'The redcap shoulders you aside, at about ankle height.'); }
  }

  // ---------------------------------------------------------------- bed: the boots come off, and one eye stays open
  function toBed(z) {
    const L = z.hl, e = L.lead; e.shod = false; e.light = null; e.hidden = true; L.chief = e; L.lead = null; L.crowd = null; L.act = null; L.beds = null;
    const side = L.side = -(L.side || (z.player.y < cy ? 1 : -1)); L.bed = { t: 0, side, ang: side * Math.PI / 2, seen: 0 }; SM.bedLook(z, side); SM.gaze(z); z.spawn({ kind: 'smallboots', id: 'small_boots', x: BED.x + 1, y: BED.y }); console.log('[small] to bed, one eye on the', side < 0 ? 'north' : 'south');
  }
  function inBed(z, dt) {
    const L = z.hl, b = L.bed, p = z.player, out = RL.beetle.out(z).filter((q) => q.t < 7 && D(q.x, q.y, cx, cy) < 50)[0]; b.t += dt;
    if (b.t > T.TURNOVER && !b.over) { b.over = true; b.side = -b.side; SM.bedLook(z, b.side); }
    let want = b.side * Math.PI / 2; if (out) { want = Math.atan2((out.y - cy) * AS, out.x - cx); b.beetle = z.t; }
    let d = want - b.ang; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; b.ang += Math.sign(d) * Math.min(Math.abs(d), 4 * dt);
    const sees = SM.sees(z, p.x, p.y); b.seen = Math.max(0, b.seen + (sees ? dt : -dt)); if (sees && !b.said) { b.said = true; z.float(cx - 4, cy - 2, '?', '#ffd060', 0.8); }
    if (b.seen > T.EYE.wake) { z.float(cx - 4, cy - 2, '!', '#ff6040', 1); once('seen', 'The open eye has seen you, and the boots are back on before you\'ve taken a step.'); return up(z); }
    if (b.t > T.DOZE) up(z);
  }
  function up(z) { const L = z.hl, e = L.chief; e.x = e.fx = BED.x + 1; e.y = e.fy = BED.y; takeLead(z, e); L.naps = (L.naps || 0) + 1; idea(z, L.naps % 3 ? 'again' : null); }   // twice out of three straight back to bed, so that a try costs seconds
  // is that cell where the open eye is looking
  SM.sees = (z, x, y) => { const b = z.hl.bed; if (!b) return false; const dx = x - (cx - 4), dy = (y - cy) * AS, r = Math.hypot(dx, dy); if (r > T.EYE.far) return false; let d = Math.atan2(dy, dx) - b.ang; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d) < T.EYE.half; };
  // a beetle let go in here trundles about where it was let go, in the eye's way, for a few seconds and then sits
  function beetleIn(b, z, dt) { if (b.sat || b.t < 0.4) return false; if (b.t > 7) { RL.beetle.sit(b); return true; } b.wob = (b.wob || 0) - dt; if (b.wob <= 0) { b.wob = 0.5; const a = b.t * 2.4; RL.beetle.go(b, Math.round(Math.cos(a) * 1.4), Math.round(Math.sin(a))); } return false; }

  // ---------------------------------------------------------------- the forty
  // where rank r stands: that far back along the way the boots came, and how the way was running there
  function ranks(z) {
    const tr = z.hl.trail, n = Math.ceil(T.N / T.FILES), top = tr[tr.length - 1].s, out = []; let i = tr.length - 1;
    const at = (s, from) => { let j = from; while (j > 0 && tr[j].s > s) j--; return j; };
    for (let r = 0; r < n; r++) { const s = top - T.FIRST - r * T.RANK; i = at(s, i); const a = tr[at(s - 7, i)], b = tr[Math.min(tr.length - 1, at(s + 7, tr.length - 1))]; let tx = b.x - a.x, ty = (b.y - a.y) * AS; const m = Math.hypot(tx, ty) || 1; out.push({ x: tr[i].x, y: tr[i].y, tx: tx / m || 1, ty: ty / m || 0, short: s < 0 ? -s : 0 }); }
    return out;
  }
  function follow(z, dt) {
    const L = z.hl, b = L.lead;
    if (!b) { if (!L.beds) L.beds = bedsFor(z); L.order.forEach((e, i) => { const q = L.beds.get(e), far = q && L.bed.t < 4 ? walk(z, e, q.x, q.y, dt) : 0; if (far > 1.2) { e.lay = 0; e.job = null; return pose(e, Math.floor(z.t * T.BEAT + e.k * 0.3) & 1 ? 'l' : 'r'); } const t = e.lay = (e.lay || 0) + dt; e.job = null; pose(e, t < 0.1 ? 'stand' : t < 0.35 ? 'land' : (Math.floor(z.t * 0.8 + e.k * 0.37) & 1 ? 'doze' : 'doze2')); }); return; }
    const t = L.trail[L.trail.length - 1];
    if (b.x !== t.x || b.y !== t.y) { L.trail.push({ x: b.x, y: b.y, s: t.s + D(b.x, b.y, t.x, t.y) }); L.still = 0; L.crowd = null; if (L.trail.length > 260) L.trail.splice(0, 60); } else L.still += dt;
    const going = L.still < 0.2, foot = Math.floor(z.t * T.BEAT) & 1, R = ranks(z);
    if (L.act) act(z, dt); else if (L.still > T.SETTLE && !L.crowd) L.crowd = crowd(z);
    if (!b.kind) { const left = (L.until - z.t) / T.TURN, o = L.chief, i = L.order.indexOf(o), j = Math.round(Math.max(0, left - 0.08) * (T.N - 1)); if (i > j) { L.order.splice(i, 1); L.order.splice(j, 0, o); } }   // the one you had them off gets nearer
    L.order.forEach((e, i) => {
      const r = Math.floor(i / T.FILES), q = R[Math.min(r, R.length - 1)]; let gx, gy;
      if (L.act && e.job) { gx = e.job.x; gy = e.job.y; }
      else if (L.crowd) { const c = L.crowd.get(e) || e; gx = c.x; gy = c.y; }
      else {   // on parade
        const off = (i % T.FILES - (T.FILES - 1) / 2) * T.FILE; gx = q.x; gy = q.y;
        for (const k of [1, 0.7, 0.4]) { const X = Math.round(q.x - q.ty * off * k), Y = Math.round(q.y + q.tx * off * k / AS); if (free(z, X, Y) && clear(z, q.x, q.y, X, Y)) { gx = X; gy = Y; break; } }
        if (q.short) { gx = Math.round(e.fx); gy = Math.round(e.fy); if (D(gx, gy, b.x, b.y) > 22 + r * 3) { gx = b.x; gy = b.y; } }   // the boots haven't gone far enough yet for this rank to have a place
      }
      const d = walk(z, e, gx, gy, dt); if (Math.abs(b.x - e.x) > 1 && !e.job) e.turn = Math.sign(b.x - e.x);
      const ya = L.yawn == null ? -1 : z.t - L.yawn - 0.35 - i * 0.025; if (ya > 0 && ya < 0.8 && !L.act) pose(e, 'yawn'); else if (e.owner && !(L.act && e.job && d < 2)) pose(e, Math.floor(z.t * 5) & 1 ? 'cross' : 'cross2'); else if (L.act && L.act.pose) L.act.pose(e, d, foot); else if (L.call && !L.act && (foot || !going)) { const g = front(z, L.call); pose(e, 'look' + (g.x < e.x ? -1 : 1)); } else if (d > 0.9 || (going && !L.crowd)) pose(e, foot ? 'l' : 'r'); else pose(e, 'stand');
    });
    // nearer the front of the picture is drawn later, and the boots over all of them
    if ((L.sortT -= dt) <= 0) { L.sortT = 0.12; const c = new Set(L.men), at = z.entities.filter((e) => c.has(e)).sort((p, q) => p.y - q.y); if (b.kind) { at.splice(at.indexOf(b), 1); at.push(b); } let j = 0; z.entities = z.entities.map((e) => (c.has(e) ? at[j++] : e)); }
  }
  function bedsFor(z) {
    const S = []; for (const [n, r] of [[14, 21], [18, 27], [22, 33], [26, 39]]) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 2 * Math.PI, g = Math.abs(((a / (Math.PI / 2)) % 1 + 1.5) % 1 - 0.5); if (g * Math.PI / 2 * r < 3.4) continue; const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r / AS); if (free(z, x, y) && free(z, x + 2, y) && free(z, x - 2, y) && !S.some((s) => Math.abs(s.x - x) < 5 && Math.abs(s.y - y) < 1)) S.push({ x, y }); }
    return share(z.hl, S.slice(0, z.hl.order.length));
  }
  // one of them towards a cell; how far it still has to go. Nobody stands on you, or on the boots' toes
  function walk(z, e, gx, gy, dt) {
    const L = z.hl, d = D(e.fx, e.fy, gx, gy), b = L.lead; let X = e.fx, Y = e.fy;
    if (d >= 0.6) {
      const v = Math.min(T.CATCH, 12 + d * 7) * e.gait * dt; let tx = gx, ty = gy;
      if (d > 3 && !clear(z, e.x, e.y, gx, gy)) { if (!b) { if ((!e.bf || e.bf.x !== gx || e.bf.y !== gy) && z.t - L.fAt > 0.03) { e.bf = { x: gx, y: gy, f: field(z, gx, gy) }; L.fAt = z.t; } } else if (z.t - L.fAt > 0.25) { L.f = field(z, b.x, b.y); L.fAt = z.t; } const f = b ? L.f : e.bf && e.bf.f, n = f && down(z, f, e.x, e.y);   // to bed: each by its own way
      if (n) { tx = n.x; ty = n.y; } }   // round something: down the field that leads to the boots
      const dx = tx - e.fx, dy = (ty - e.fy) * AS, m = Math.hypot(dx, dy) || 1, k = Math.min(1, v / m); X += dx * k; Y += dy * k / AS; if (Math.abs(dx) > 0.5 && d > 2) e.turn = Math.sign(dx);
    }
    for (const c of !b || b === z.player ? [z.player] : [b, z.player]) { const ax = X - c.x, ay = (Y + 0.3 - c.y) * AS, m = Math.hypot(ax, ay); if (m < T.ROOM) { const a = m > 0.3 ? Math.atan2(ay, ax) + (e.k & 1 ? 0.25 : -0.25) : e.k, step = Math.min(T.ROOM - m, 40 * dt); X += Math.cos(a) * step; Y += Math.sin(a) * step / AS; } }
    if (free(z, Math.round(X), Math.round(Y))) { e.fx = X; e.fy = Y; } else if (free(z, Math.round(X), e.y)) e.fx = X; else if (free(z, e.x, Math.round(Y))) e.fy = Y;
    e.x = Math.round(e.fx); e.y = Math.round(e.fy); return d;
  }
  // each takes the nearest place going; the places in the order they are to be filled
  function share(L, spots) { const out = new Map(), left = new Set(L.order); for (const s of spots) { let who = null, bd = 1e9; for (const e of left) { const d = D(e.fx, e.fy, s.x, s.y); if (d < bd) { bd = d; who = e; } } if (!who) break; out.set(who, s); left.delete(who); } return out; }
  function spotsBy(z, x, y, room) {
    const S = [], b = z.hl.lead; for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) { const X = Math.round(x) + i * 4 + (j & 1 ? 2 : 0), Y = Math.round(y) + j * 2, d = D(X, Y, x, y); if (free(z, X, Y) && D(X, Y, b.x, b.y) > room && z.hl.f[Y * z.w + X] < d * 14 + 160) S.push({ x: X, y: Y, d }); }
    return S.sort((p, q) => p.d - q.d).slice(0, z.hl.order.length);
  }
  function crowd(z) { const L = z.hl, b = L.lead; L.f = field(z, b.x, b.y); L.fAt = z.t; const m = share(L, spotsBy(z, b.x, b.y, T.ROOM + 0.8)); for (const e of L.order) if (!m.has(e)) m.set(e, { x: e.x, y: e.y }); return m; }

  // ---------------------------------------------------------------- things all forty do at once: hl.act = { t, secs, pose(e, d, foot), beat() }
  const swing = (L, z, face) => (e, d, foot) => {
    if (d > 2.5) return pose(e, foot ? 'l' : 'r'); const u = L.act.t / T.STAMP + (e.k % 4) * 0.06, k = Math.floor(u), half = u % 1 < 0.45, g = face(e), s = Math.sign(g.x - e.x) || 1; e.turn = s; pose(e, (half ? 'up' : 'down') + s);
    if (!half && e.struck !== k) { e.struck = k; if ((e.k + k) % 4 === 0 && D(e.x, e.y, g.x, g.y) < 14) fx.bits(z, e.x + s * 2, e.y - 0.5, { n: 3, glyphs: '.,\'°', colors: ['#a08060', '#d0a868', '#ffd060'], speed: 9, life: 0.4, up: 3 }); }
  };
  // everybody along the wall that way, n blows
  function stamp(z, n, dx, dy) {
    const L = z.hl, b = L.lead, spots = []; for (let j = -8; j <= 8; j++) for (let i = -16; i <= 16; i++) { const x = b.x + i * 2, y = b.y + j; if (!free(z, x, y) || D(x, y, b.x, b.y) < T.ROOM + 0.8) continue; let k = 1; while (k < 8 && free(z, x + dx * k, y + dy * k)) k++; if (k > 7 || spots.some((s) => Math.abs(s.x - x) < 4 && Math.abs(s.y - y) < 2)) continue; spots.push({ x, y, d: D(x, y, b.x, b.y) + k * 3 }); }
    const m = share(L, spots.sort((p, q) => p.d - q.d)); for (const e of L.order) e.job = m.get(e) || { x: e.x, y: e.y };
    L.act = { t: 0, secs: n * T.STAMP, beat: beats(z) }; L.act.pose = swing(L, z, (e) => ({ x: e.x + (dx || (e.x < b.x ? -1 : 1)) * 2, y: e.y + dy * 2 }));
  }
  const beats = (z) => { let last = -1; return () => { const L = z.hl, b = L.lead, k = Math.floor(L.act.t / T.STAMP); if (k === last) return; last = k; fx.wave(z, b.x, b.y, { r: 9, t: 0.3, glyphs: '·°', color: '#ffd070', thick: 1.4 }); if (b.kind) pose(b, k & 1 ? 'land' : 'jump'); }; };
  function act(z, dt) { const L = z.hl; L.act.t += dt; if (L.act.beat) L.act.beat(); if (L.act.each) L.act.each(dt); if (L.act && L.act.t >= L.act.secs) { const o = L.act; for (const e of L.order) e.job = null; L.act = null; L.crowd = null; if (o.end) o.end(); } }
  // all round one place, for as long as the boots keep at it
  function gather(z, at, o) {
    const L = z.hl; L.act = Object.assign({ t: 0, secs: 0.9, jobT: 0, beat: beats(z) }, o); L.act.pose = swing(L, z, () => at());
    const each = o.each; L.act.each = (dt) => { L.act.jobT -= dt; if (L.act.jobT <= 0) { L.act.jobT = 0.7; const g = at(); L.f = field(z, L.lead.x, L.lead.y); L.fAt = z.t; const m = share(L, spotsBy(z, g.x, g.y, T.ROOM)); for (const e of L.order) e.job = m.get(e) || { x: e.x, y: e.y }; } if (each) each(dt); };
    L.act.near = () => { const g = at(); return L.order.filter((e) => D(e.x, e.y, g.x, g.y) < 22).length; };
  }

  // ---------------------------------------------------------------- the ground: what is dug stays dug if it goes right through
  const put = (z, x, y, c) => { z.hl.map[y][x] = c; z.cells[y * z.w + x] = z.resolveTile(c); };
  const skin = (z, x0, y0, x1, y1) => { const M = z.hl.map; SM.skin((x, y) => (M[y] ? M[y][x] : null), (x, y, c) => put(z, x, y, c), Math.max(0, x0), Math.max(0, y0), Math.min(z.w - 1, x1), Math.min(z.h - 1, y1)); };
  // hl.dig[pocket] = { cells: from the mouth inwards, n: how many are out }
  function dig(z, q, n) {
    const g = z.hl.dig[q.id], from = Math.floor(g.n); g.n = Math.max(0, Math.min(g.cells.length, n)); const to = Math.floor(g.n); if (to === from) return; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
    for (let i = Math.min(from, to); i < Math.max(from, to); i++) { const c = g.cells[i]; put(z, c.x, c.y, to > from ? ',' : q.ch); x0 = Math.min(x0, c.x); x1 = Math.max(x1, c.x); y0 = Math.min(y0, c.y); y1 = Math.max(y1, c.y); }
    skin(z, x0 - 3, y0 - 3, x1 + 3, y1 + 3); z.hl.stale = true;
  }
  const again = (at) => at != null && G.state.playTime - at < T.ORE;
  // how many have to be out before one cell of a way in is open: from then on it counts as dug, so nobody can be shut in
  function need(z, q) {
    const c = z.hl.dig[q.id].cells, M = z.hl.map, on = new Map(c.map((k, i) => [k.y * z.w + k.x, i])), best = new Map(), ok = (x, y) => { let m = 0; for (const a of [0]) { const i = on.get(y * z.w + x + a); if (i != null) m = Math.max(m, i + 1); else if (SM.isRock((M[y] || [])[x + a] || 'R')) return 1e9; } return m; };
    const todo = [[q.mouth.x, q.mouth.y, 0]]; let far = 1e9; best.set(q.mouth.y * z.w + q.mouth.x, 0);   // the way in whose worst cell is out soonest
    while (todo.length) { todo.sort((a, b) => a[2] - b[2]); const [x, y, m] = todo.shift(); if (Math.hypot((x - q.x) / q.rx, (y - q.y) / q.ry) < 0.6) { far = m; break; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, v = Math.max(m, ok(X, Y)), k = Y * z.w + X; if (v < 1e9 && !(best.get(k) <= v)) { best.set(k, v); todo.push([X, Y, v]); } } }
    return Math.min(c.length, far);
  }
  const front = (z, q) => { const g = z.hl.dig[q.id]; return g.cells[Math.min(g.cells.length - 1, Math.floor(g.n) + 4)]; };
  // you walked at a wall with the boots on (or off)
  function kick(z, x, y) {
    const L = z.hl, mine = L.lead === z.player; let c = L.map[y][x]; if (mine && 'RFG'.includes(c)) { const p = z.player, s = (a, b) => (L.map[y + b] || [])[x + a]; for (let r = 1; r <= 4 && 'RFG'.includes(c); r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if ('1234'.includes(s(a, b) || '-') && (a * p.dx > 0 || b * p.dy > 0)) c = s(a, b); }   // the side of the hole counts as the hole
    const q = CAVE.pockets.find((k) => k.ch === c); if (!mine) { if (q || c === 'O') SM.told('rock' + c, W.txt(z.tileAt(x, y).desc)); return; }
    if (L.act && L.act.on === c) { L.act.secs = L.act.t + 0.9; return; } if (L.act && L.act.hold) return;
    if (q) return digAt(z, q);
    gather(z, () => ({ x, y }), { on: c, each(dt) { if (c !== 'O' || L.act.near() < T.FEW || (mem().chips >= 3 && again(mem().chipAt))) return; L.chipT = (L.chipT || 0) + dt; if (L.chipT > 1.4) { L.chipT = 0; const d = mem(); d.chips = d.chips >= 3 ? 1 : (d.chips || 0) + 1; d.chipAt = G.state.playTime; G.give(ORE, 1); z.float(z.player.x, z.player.y - 2, '+1', '#ffd060', 0.9); } } });
  }
  // the forty at one of the coloured walls. It goes on for as long as the boots are near it, pushing or not
  const reach = (z, q) => { const p = z.player, g = front(z, q); return Math.min(D(p.x, p.y, g.x, g.y), D(p.x, p.y, q.mouth.x, q.mouth.y)); };
  function digAt(z, q) {
    const L = z.hl; if (L.act && L.act.on === q.ch) { L.act.secs = L.act.t + 0.9; return; }
    gather(z, () => front(z, q), { on: q.ch, each(dt) { if (reach(z, q) < T.NEAR) L.act.secs = Math.max(L.act.secs, L.act.t + 0.6); if (L.act.near() < T.FEW) return; const g = L.dig[q.id]; dig(z, q, g.n + g.cells.length / T.DIG * dt); if (g.n >= g.need) { mem().dug[q.id] = true; L.act.secs = 0; fx.shake(z, 5, 0.3); W.log('The last of the rock comes down, and forty redcaps stand back to look at what they\'ve done.', 'c-good'); console.log('[small] through to', q.id); } } });
  }
  // WHAT THE FORTY ARE FOR: with the boots on you, a coloured wall calls. They turn their heads to it and put their picks up,
  // it glows, and a chip comes off it. The first time it calls from right across the room. Near it the first crumbs come out,
  // and if you stop there they start digging
  function call(z, dt) {
    const L = z.hl; if (L.lead !== z.player) { L.call = null; return; } const d = mem().dug; let best = null, bd = 1e9;
    for (const q of CAVE.pockets) if (!d[q.id]) { const r = reach(z, q) - (L.call === q ? 6 : 0); if (r < bd) { bd = r; best = q; } }
    L.call = best && (bd < T.HEAR || !Object.keys(d).length) ? best : null; if (!L.call || L.act) return; const q = L.call, g = L.dig[q.id], f = front(z, q);
    if ((L.callT = (L.callT || 0) - dt) <= 0) { L.callT = 1.5; SM.chip(z, q, f); }
    if (bd < T.NEAR) { if (g.n < 3) dig(z, q, 3); if (L.still > 0.7) digAt(z, q); }
  }
  const within = (z, q) => { const p = z.player; return Math.hypot((p.x - q.x) / (q.rx + 1), (p.y - q.y) / (q.ry + 1)) < 1; }, inHole = (z, q) => within(z, q) || z.hl.dig[q.id].cells.some((c) => c.x === z.player.x && c.y === z.player.y);
  function fill(z, q) {
    const L = z.hl; gather(z, () => front(z, q), { on: 'fill', secs: 5, each(dt) { const g = L.dig[q.id], c = g.cells[Math.max(0, Math.floor(g.n) - 1)], p = z.player; if (inHole(z, q) || D(c.x, c.y, p.x, p.y) < 9) { L.act.secs = 0; return; } dig(z, q, g.n - g.cells.length / 4.5 * dt); if (g.n <= 0) L.act.secs = Math.min(L.act.secs, L.act.t + 0.3); } });
    once('fill', 'The new redcap in the boots wants to know who made this hole, and has it filled in.', 'c-acc');
  }

  // ---------------------------------------------------------------- the roof. It comes in as a slope you can walk up, from the floor to the grass
  const under = (x, y) => Math.hypot((x - cx) / 6.4, (y - 13) / 2.5) < 1;
  const SLOPE = { y0: 10, y1: 18 }, wide = (y) => Math.round(4 + (y - SLOPE.y0) * 0.55);
  function rubble(z) { for (let y = SLOPE.y0; y <= SLOPE.y1; y++) for (let x = cx - wide(y); x <= cx + wide(y); x++) if (!SM.isRock(z.hl.map[y][x]) && z.hl.map[y][x] !== 'T') put(z, x, y, y <= SLOPE.y0 + 1 ? 'U' : y < 15 ? 'M' : 'm'); z.hl.stale = true; SM.skylight(z, SLOPE, wide); }
  function hop(z) {   // `e` with the boots on: a stamp, and forty more
    const L = z.hl, p = z.player; if (L.act && (L.act.hold || L.act.hop)) return false; for (const e of L.order) e.job = null; const roof = under(p.x, p.y) && !mem().roof;
    L.act = { hop: true, t: 0, secs: 0.6, pose(e, d) { const u = L.act.t - 0.08 - D(e.x, e.y, p.x, p.y) * 0.004; pose(e, u > 0 && u < 0.22 ? 'jump' : u >= 0.22 ? 'land' : 'stand'); }, end() {
      const n = L.order.filter((e) => D(e.x, e.y, p.x, p.y) < 26).length; fx.shake(z, 2 + n / 10, 0.25); fx.wave(z, p.x, p.y, { r: 20, t: 0.4, glyphs: '·°', color: '#ffd070', thick: 2 }); for (const e of PINS(z)) { const d = D(e.x, e.y, p.x, p.y); if (d < 24) L.later.push({ t: d * 0.012, fn: () => foot(z, e) }); } if (L.call && reach(z, L.call) < T.NEAR + 6) { const q = L.call, g = L.dig[q.id]; dig(z, q, Math.min(g.need - 1, g.n + g.cells.length * 0.07)); SM.chip(z, q, front(z, q)); return digAt(z, q); } if (!roof || n < T.FEW * 2) return;
      L.stamps++; fx.bits(z, cx, 12, { n: 10 * L.stamps, glyphs: '.,:\'', colors: ['#8a7a68', '#5aa05a'], speed: 6, life: 0.9, up: -4, w: 12, h: 3 }); if (L.stamps >= T.ROOF) fall(z); } };
    fx.wave(z, p.x, p.y, { r: 7, t: 0.25, glyphs: '·°', color: '#ffd070', thick: 1.4 }); return true;
  }
  function fall(z) {
    if (z.hl.falling) return; z.hl.falling = true; const cells = []; for (let y = 10; y <= 16; y++) for (let x = cx - 7; x <= cx + 7; x++) if (under(x, y)) cells.push({ x, y });
    SM.roofFalls(z, cells, 1.5); RL.blow(z, { cells, tell: 1.5, raw: RL.T.raw('small', 'light'), name: 'the roof', hazard: true, onLand() {
      mem().roof = mem().stair = true; const p = z.player, n = under(p.x, p.y) || p.y < 13 ? RL.freeNear(z, cx, 20) : null; rubble(z); if (n) RL.carry(z, { path: [[p.x, p.y], [n.x, n.y]], secs: 0.35, height: 1 });
      W.log('The roof falls in with a WHUMP, and the evening light comes in after it. The rubble makes a slope all the way up to the grass.', 'c-good'); console.log('[small] the roof is down'); } });
  }

  // ---------------------------------------------------------------- skittles. The hand goes up and down over the line; `e` lets the ball go. Two balls, nine pins, and the boots are the stake
  const A = CAVE.alley, LINE = A.x1 - 5, atLine = (z) => z.player.x >= LINE - 1 && z.player.x <= LINE + 5 && Math.abs(z.player.y - cy) <= 4, hand = SM.hand = (z) => { const u = (z.t / T.SWEEP) % 1; return cy + Math.round((u < 0.5 ? u * 4 - 1 : 3 - u * 4) * 2.4); };
  const PINS = (z) => z.entities.filter((e) => e.kind === 'smallpin');
  const setUp = (z) => { for (const e of PINS(z)) { e.down = false; e.glyph = '¡'; e.x = e.x0; e.y = e.y0; } };
  function knock(z, e, byPin) { if (!e || e.down) return; e.down = true; e.glyph = '╌'; fx.bits(z, e.x, e.y, { n: 5, glyphs: '\'*', colors: ['#ffc060', '#f0e8d8'], speed: 16, life: 0.4, up: 5 }); fx.bits(z, e.x, e.y, { n: 3, glyphs: '°·', colors: ['#8a8a92'], speed: 3, life: 1.1, up: 5 }); z.hl.balls.push({ pin: e, t: 0.09, byPin }); }
  // A skittle goes down for anybody who comes by: your feet, theirs, a vault, a stamp. That's never part of a game: once
  // nobody is standing among them they're all stood up again, and a game you had going starts over, with the same ore
  function foot(z, e) { const L = z.hl; if (e.down || z.t < L.theirs || (L.game && L.game.wait) || L.balls.some((b) => b.mine)) return; knock(z, e); L.feet = 1.4; if (SM.told('feet', 'You walk into the skittles, and they go down like skittles.', 'c-acc')) console.log('[small] a skittle kicked over'); }
  function feet(z, dt) {
    const L = z.hl, p = z.player, w = L.was || (L.was = { x: p.x, y: p.y }), n = Math.max(Math.abs(p.x - w.x), Math.abs(p.y - w.y)), P = PINS(z), by = (x, y, r) => { for (const e of P) if (!e.down && Math.abs(e.x - x) <= r * 2 + 1 && Math.abs(e.y - y) <= r) foot(z, e); };
    if (n && n < 30) for (let i = 1; i <= n; i++) by(Math.round(w.x + (p.x - w.x) * i / n), Math.round(w.y + (p.y - w.y) * i / n), n > 2 && i === n ? 1 : 0); L.was = { x: p.x, y: p.y };
    const near = (x, y) => x < A.x0 + 16 && Math.abs(y - cy) < 4; let busy = near(p.x, p.y); for (const e of L.men) if (near(e.x, e.y)) { busy = true; if (e.px !== e.x || e.py !== e.y) by(e.x, e.y, 0); e.px = e.x; e.py = e.y; }
    if (L.feet > 0 && !busy && !(L.game && L.game.wait)) { L.feet -= dt; if (L.feet <= 0) { setUp(z); if (L.game) L.game.n = 0; SM.told('again', L.game ? 'The skittles are all stood up again, and your game starts over.' : 'The skittles are all stood up again behind you, and lit.'); } }
  }
  function roll(z, y, o) { z.hl.balls.push(Object.assign({ x: LINE - 1, y }, o)); }
  function balls(z, dt) {
    const L = z.hl; for (const b of L.balls.slice()) {
      if (b.pin) { b.t -= dt; if (b.t <= 0) { b.gone = true; const P = PINS(z), hit = (dy) => knock(z, P.find((e) => e.x0 === b.pin.x0 - 2 && e.y0 === b.pin.y0 + dy), true); if (!b.byPin) { hit(-1); hit(1); } else hit(b.pin.y0 < cy ? -1 : b.pin.y0 > cy ? 1 : 0); } continue; }
      b.x -= T.BALL * dt; if (!b.show) for (const e of PINS(z)) if (!e.down && e.y0 === b.y && e.x0 >= b.x && e.x0 - b.x < 3) knock(z, e);
      if (b.x < A.x0 + 2) { b.gone = true; if (b.last) b.last(); }
    } L.balls = L.balls.filter((b) => !b.gone);
  }
  function bowl(z) {
    const L = z.hl, g = L.game; if (g && g.wait) return false; if (L.feet > 0) { L.feet = 0; setUp(z); if (g) g.n = 0; }   // what you kicked over doesn't count
    if (!g) { if (!G.qty(ORE)) { once('noore', 'The redcaps play for ore, and you haven\'t got any.'); return false; } G.take(ORE, 1); setUp(z); L.game = { n: 0 }; once('game', 'You put a lump of ore on the line, and every redcap who can see it stops singing.', 'c-acc'); }
    const G1 = L.game; G1.n++; G1.wait = true; roll(z, hand(z), { mine: true, last() { L.after = { t: 0.5, fn() { const left = PINS(z).filter((e) => !e.down).length; G1.wait = false; console.log('[small] ball', G1.n, 'pins left', left); if (!left) { L.game = null; return won(z); } if (G1.n >= 2) { L.game = null; W.log(left === 1 ? 'There\'s one left standing. The redcaps are nice about it, but they keep the ore.' : left + ' left standing. The redcaps are nice about it, but they keep the ore.', 'muted'); setUp(z); } } }; } }); return true;
  }
  function won(z) { const L = z.hl, e = L.lead && L.lead.kind ? L.lead : L.chief; SM.thrown(z, e, 0.7); L.after = { t: 0.7, fn() { setUp(z); yours(z, 'You\'ve knocked down all nine! The boots come across the room to you, one after the other, with forty redcaps behind them.'); } }; }
  function allBowl(z) { const L = z.hl; if (L.game) return; setUp(z); L.feet = 0; L.theirs = z.t + 4.6;   // never over a game of yours
    L.act = { hold: true, t: 0, secs: 2.4, beat: beats(z), pose: (e, d, foot) => pose(e, L.act.t < 0.6 ? 'up-1' : L.act.t < 1.1 ? 'down-1' : foot ? 'jump' : 'stand') }; for (let k = 0; k < 40; k++) L.later.push({ t: 0.6 + k * 0.03, fn: () => roll(z, cy - 2 + (k * 3) % 5, { show: k > 0 && k % 5 !== 0 }) }); L.later.push({ t: 4.5, fn: () => { if (!L.game) setUp(z); } }); }

  // ---------------------------------------------------------------- what there is to find
  const took = (id) => mem().took[id];
  const gone = (z, e) => { mem().took[e.id] = true; z.remove(e); shutCells(z); };
  Object.assign(SM, {
    hoard(e, z) { G.give(ORE, 6); fx.bits(z, e.x, e.y, { n: 20, glyphs: '*°', colors: [e.color, '#fff0c0'], speed: 20, life: 0.7, up: 8 }); W.log('You take as much ore as you can carry, and there\'s none left.', 'c-good'); gone(z, e); },
    magenta(e, z) { gone(z, e); G.twilight.plates.win('magenta', 'You pull the magenta plate out of the rock, and the singing stops. Then it starts again a third higher, and it sounds much better.'); fx.wave(z, e.x, e.y, { r: 30, t: 1, glyphs: '♪♫·', color: '#ff90e0', thick: 3 }); },
    old(e, z) {
      const say = (t) => ({ who: 'a very old redcap', text: t }), d = mem(); if (d.met) return G.ui.dialog([say(d.met++ % 2 ? 'Hello again! I still knock on the wall now and then, to be sociable.' : 'Hello! Has anybody else had a turn with the boots yet, or is it still the same one?')]);
      d.met = 1; G.give(ORE, 3); G.give('twsmall', 1); G.ui.dialog([say('Oh, hello! You\'ve come through the wall! I was dug in by mistake, when the boots went the other way.'), say('I don\'t mind it. It\'s the only room in the hill where nobody has any ideas. Please have these. I\'ve had them in my pocket since before there was a wall.')], [{ label: 'thank them', esc: true, fn: () => {} }]);
    },
    lump(z) { const L = z.hl; const d = mem(); if (again(d.heapAt)) return once('lump', 'They don\'t mind if you take one lump, but two would be stealing.'); d.heapAt = G.state.playTime; G.give(ORE, 1); W.log('You take a lump of ore off the heap, and nobody looks up.', 'muted'); },
    crown(e, z) { const d = mem(); if (d.crown) return W.logOnce('small:crown', 'The chest is empty, except for a list of the forty redcaps who have climbed up here.', 'muted'); d.crown = true; e.sprite = SM.CROWN.map((r) => r.replace('[_]', '\\_/')); G.give(ORE, 8); G.gain(RL.ff('small', 'find')); W.log('The chest is full of ore, with a jar of fireflies underneath.', 'c-good'); },
    // off the crown on your behind, whichever way you were going
    slide(z) { const p = z.player, H = SM.HILL; if (Math.hypot((p.x - H.cx) / (H.rx * 0.32), (p.y - H.cy) / (H.ry * 0.32)) > 1) return once('steep', 'The hill\'s too steep and too wet to climb, and it hums at you while you try.'); const [dx, dy] = W.facing(), to = dx ? { x: H.cx + dx * (H.rx + 3), y: H.cy } : { x: H.cx, y: dy < 0 ? 7 : 48 }; SM.skid(z); RL.carry(z, { path: [[p.x, p.y], [to.x, to.y]], secs: 0.9, height: 0, ease: (k) => k * k }); SM.told('slid', 'You slide down the hill on your bottom.', 'c-acc'); },
  });

  // ---------------------------------------------------------------- going in and coming out
  RL.hand({ id: 'small_stamp', name: 'the boots', verb: 'stamp', auto: true, can: (z) => !!z.hl && z.hl.lead === z.player, use: (z) => hop(z) });
  RL.hand({ id: 'small_bowl', name: 'a ball', verb: 'bowl', auto: true, can: (z) => !!z.hl && z.hl.lead !== z.player && atLine(z), use: (z) => SM.bowling(z) && bowl(z) });
  SM.bowling = (z) => !(z.t < z.hl.theirs) && z.hl.lead !== z.player && atLine(z) && !(z.hl.game && z.hl.game.wait) && !z.hl.balls.some((b) => !b.pin);
  function enterCave(z) {
    fx.clear(z); z.let = false; z.from = null; const d = mem(); d.dug = d.dug || {}; d.took = d.took || {}; for (const e of z.entities.slice()) if (d.took[e.id]) z.remove(e); if (d.stair || d.roof) d.stair = d.roof = true;
    const L = z.hl = { men: [], lead: null, trail: [], still: 0, crowd: null, act: null, order: [], sortT: 0, leg: 0, legs: [], wait: 0, fAt: 0, turns: 0, balls: [], later: [], stamps: 0, map: z.def.map.map((r) => Array.from(r)), dig: {} };
    shutCells(z); for (const e of PINS(z)) { e.x0 = e.x; e.y0 = e.y; }
    for (const q of CAVE.pockets) { const cells = []; L.map.forEach((r, y) => r.forEach((c, x) => { if (c === q.ch) cells.push({ x, y, d: D(x, y, q.mouth.x, q.mouth.y) }); })); L.dig[q.id] = { cells: cells.sort((a, b) => a.d - b.d), n: 0 }; L.dig[q.id].need = need(z, q); if (within(z, q)) d.dug[q.id] = true; if (d.dug[q.id]) dig(z, q, cells.length); }
    if (d.roof) rubble(z); if (L.stale) { L.stale = false; z.invalidate(); }
    for (let k = 0; k < T.N; k++) { const q = SM.ring[Math.floor(k * SM.ring.length / T.N / 3)]; L.men.push(z.spawn({ kind: 'smallcap', id: 'small_cap' + k, k, x: q.x - 2 + (k % 3) * 2, y: q.y - 1 + (k % 2) * 2 })); }
    takeLead(z, L.men[0]); L.chief = L.men[0]; idea(z); SM.caveLook(z); if (!d.seen) { d.seen = true; W.log('The hill is one big round room, full of singing. There are forty redcaps in it, and only one pair of boots.', 'c-acc'); } console.log('[small] into the hill:', L.men.length, 'redcaps, one pair of boots');
  }
  function frameCave(z, dt) {
    const L = z.hl; if (!L || z.dying) return; letGo(z); L.inv = (L.inv || 0) - dt;
    if (L.after) { L.after.t -= dt; if (L.after.t <= 0) { const f = L.after.fn; L.after = null; f(); } } for (const q of L.later) q.t -= dt; const due = L.later.filter((q) => q.t <= 0); if (due.length) { L.later = L.later.filter((q) => q.t > 0); due.forEach((q) => q.fn()); }
    for (const q of CAVE.pockets) { const g = L.dig[q.id]; if (!mem().dug[q.id] && within(z, q)) mem().dug[q.id] = true; if (mem().dug[q.id] && g.n < g.cells.length) dig(z, q, g.n + g.cells.length * dt); }   // once through, the rest of it falls in
    balls(z, dt); feet(z, dt); if (L.lead === z.player && L.until - z.t < 5) SM.told('hot', 'The boots are getting hot.', 'c-acc'); if (L.bed) inBed(z, dt); else if (L.lead === z.player && z.t > L.until) theirs(z, 'Lots of small hands lift you out of the boots and put you down next to them, because another redcap has had an idea.'); else chief(z, dt);
    if (W.zone !== z) return; call(z, dt); follow(z, dt); if (L.stale && L.inv <= 0) { L.stale = false; L.inv = 0.12; z.invalidate(); }
  }
  // out by the door, the slab or the roof. The boots don't come: they turn round and go in again past you
  function leave(z, by) { if (z.hl.lead === z.player) mem().wore = by; const q = { door: [76, 47], slab: [76, 6], roof: [76, 29] }[by]; W.goto('tw_hill', q[0], q[1]); }
  // the way back in is shut until you've let go of the key that brought you out, or walked off
  function letGo(z) { const p = z.player; if (!z.from) z.from = { x: p.x, y: p.y }; if (!z.let && ((!W.held.size && W._stillT > 0.12) || D(p.x, p.y, z.from.x, z.from.y) > 9)) z.let = true; }
  const small = () => G.buff('small') > 0;
  function came(line) { const bk = G.zoneData('tw_back'); if (bk.cameIn) { W.log(line, 'c-ff'); bk.cameIn = null; } }
  Object.assign(SM, { leave, D, field, free, down, clear, shutCells, pose, takeLead, yours, theirs, toBed, idea, stamp, kick, hop, bowl, beetleIn, enterCave, frameCave, came,
    enterHill(z) { came('You took a wrong turning, and it has brought you out in front of a round green hill that hums.'); SM.hillLook(z); z.let = false; z.from = null; const d = mem(), e = z.find('small_crown'); if (d.crown && e) e.sprite = SM.CROWN.map((r) => r.replace('[_]', '\\_/'));
      const H = SM.HILL, to = (x, y, c) => { z.cells[y * z.w + x] = z.resolveTile(c); }; if (d.seen) for (let y = H.cy + H.ry - 2; y <= H.cy + H.ry; y++) for (let x = H.cx - 4; x <= H.cx + 4; x++) to(x, y, 'E');   // your size now
      if (d.stair || d.roof) { const h = H.hole; for (let y = h.y - 3; y <= h.y + 3; y++) for (let x = h.x - 8; x <= h.x + 8; x++) { const r = Math.hypot((x - h.x) / h.rx, (y - h.y) / h.ry); if (r < 1) to(x, y, 'o'); else if (r < 1.45) to(x, y, 'O'); } SM.holeLook(z); } z.invalidate();
      if (d.wore) { SM.bootsHome(z, d.wore); d.wore = null; } }, frameHill: letGo,
    goIn() { if (mem().seen && !small()) SM.told('in', 'The redcaps have moved the door frame further apart for you. You can go in at the front now, like everybody else.', 'c-acc'); else if (!small()) return once('door', 'The door\'s the size of a cat flap, so you can only get one arm in. Somebody very small shakes hands with your finger.', 'c-acc'); W.goto('tw_hill1', CAVE.door.x, CAVE.door.y - 3); }, goDown: () => W.goto('tw_hill1', cx, 21), goInBack: () => W.goto('tw_hill1', CAVE.slab.x, CAVE.slab.y - 5), outOfHill: (z) => G.twilight.out(z, 'back') });
})();
