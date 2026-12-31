// THE CROWN: cuttings grafted on the dead top of the long log, which are the skill tree (G.registerSkill, js/core/craft.js).
// docs/wiki/47-long-log.md 5. Three parts: the grafts and what they do; the drawn tree (TWL.crown.open); the boughs in the
// street. The drawing lays itself out: a bough takes the next place in the fan (SLOTS), and a skill's `at: [along 0..1,
// side -1..1]` is measured along its own bough, so a later area adds a bough and its skills and draws nothing.
(function () {
  const W = G.world, fx = W.fx, TWL = G.twilight, RFX = TWL.rfx, L = TWL.log, P = window.REALM_TUNING.PRICE, rgb = W.rgb, AS = W.CELL_ASPECT, { mix, fade, hash } = fx;

  // ---------------------------------------------------------------- the grafts
  G.registerBough({ id: 'arm', name: 'the arm', color: '#f0705a', order: 1, desc: 'For hitting things.' });
  G.registerBough({ id: 'lamp', name: 'the lamp', color: '#ffc850', order: 2, desc: 'For your lantern and your spells.' });
  G.registerBough({ id: 'leg', name: 'the leg', color: '#7ad070', order: 3, desc: 'For vaulting, running and standing your ground.' });
  const price = (k) => () => (k !== 'prune' && !Object.keys(G.state.skills).length ? { items: { twcutting: 1 } }   // Clement's treat
    : { fireflies: (P.graft[k] || P.prune)[0], items: { twcutting: P.cuttings[k], gloambeetle: (P.graft[k] || P.prune)[1] } });
  const S1 = (bough, id, kind, at, after, name, desc, o) => G.registerSkill(Object.assign({ id: bough + '_' + id, bough, kind, at, after: after.map((a) => bough + '_' + a), name, desc, cost: price(kind) }, kind === 'fork' ? { fork: bough, swap: price('prune') } : {}, o));
  // each bough: one bud, then two ways round, each to its own flower; they meet again before the fork
  const bough = (b, d) => {
    S1(b, 'a', 'bud', [0, 0], [], ...d.a); S1(b, 'b', 'bud', [0.24, 1], ['a'], ...d.b); S1(b, 'c', 'bud', [0.24, -1], ['a'], ...d.c);
    S1(b, 'f1', 'flower', [0.52, 1.1], ['b'], ...d.f1); S1(b, 'f2', 'flower', [0.52, -1.1], ['c'], ...d.f2); S1(b, 'd', 'bud', [0.74, 0], ['f1', 'f2'], ...d.d);
    S1(b, 'x', 'fork', [1, 0.8], ['d'], ...d.x); S1(b, 'y', 'fork', [1, -0.8], ['d'], ...d.y);
  };
  bough('arm', {
    a: ['quince', 'You hit harder. (attack +2)', { stats: { atk: 2 } }], b: ['hornbeam', 'You can take more hits before you drop. (max hp +15)', { stats: { hp: 15 } }], c: ['blackthorn', 'You find the soft places more often. (good hits +4%)', { stats: { crit: 0.04 } }],
    f1: ['follow through', 'When you kill something, your next blow within three seconds swings right round and hits everything beside you.'],
    f2: ['third time', 'Every third blow in a row on the same creature lands twice as hard, and knocks it back unless it\'s too big to knock.'],
    d: ['yew', 'You hit harder. (attack +2)', { stats: { atk: 2 } }],
    x: ['heavy', 'Your blows come a third slower and land half as hard again. A blow stops an ordinary creature in the middle of whatever it was about to do. (each creature once in 4 seconds)', { tune: { attackTime: (v) => v * 4 / 3 } }],
    y: ['quick', 'Your blows come a quarter faster, and you can move off the moment one lands.', { tune: { attackTime: (v) => v * 0.75, attackRoot: () => 0 } }] });
  bough('lamp', {
    a: ['honesty', 'Your spells are ready again a tenth sooner.', { tune: { spellWait: (v) => v * 0.9 } }], b: ['witch hazel', 'Your spells are stronger. (+8%)', { tune: { spellPower: (v) => v * 1.08 } }], c: ['moonwort', 'Your spells take a tenth fewer fireflies.', { tune: { spellCost: (v) => v * 0.9 } }],
    f1: ['kindling', 'A spark that hits something splits in two, and the halves fly at whatever else is near.'],
    f2: ['shown up', 'Your flash marks whatever is hiding near you, and a creature that was hiding can\'t move for a second.'],
    d: ['broom', 'Your spells are ready again a tenth sooner.', { tune: { spellWait: (v) => v * 0.9 } }],
    x: ['the ward bites', 'When your ward catches a blow it bursts, and everything near you is hurt and thrown back.'],
    y: ['the ward holds', 'Your ward stays up for longer and catches two blows.', { tune: { wardBlows: () => 2, wardTime: (v) => v * 1.6 } }] });
  bough('leg', {
    a: ['willow', 'You\'re ready to vault again a fifth sooner.', { tune: { 'cd.vault': (v) => v * 0.8 } }], b: ['medlar', 'You can take more hits before you drop. (max hp +15)', { stats: { hp: 15 } }], c: ['bramble', 'When something knocks you down you\'re up again a third sooner.', { tune: { downTime: (v) => v * 0.67 } }],
    f1: ['landing', 'When you vault you come down hard, and everything near where you land is hurt.'],
    f2: ['second leap', 'After you vault you can vault again straight away, once.'],
    d: ['holly', 'Your skin\'s a bit thicker. (defence +1)', { stats: { def: 1 } }],
    x: ['wind', 'When a blow lands on you, you run a third faster for a second and a half.'],
    y: ['root', 'Stand still for a second and the next blow does up to 40 less, and doesn\'t move you.'] });

  // ---------------------------------------------------------------- what they do
  const has = (id) => G.skills.has(id), foe = (e) => e.kind === 'enemy' && !e.dead && !e.gone && !e._blinkGone, dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS), ordinary = (e) => !e.boss && !(G.data.enemies[e.enemy] || {}).noReel;
  const near = (e, p) => (e.sprite ? Math.min(...W.spriteCells(e).map((c) => dist(c, p))) : dist(e, p));
  const now = { follow: -1, third: null, n: 0, leap: 0, wind: 0, still: 0, at: null, marks: [] };
  function round(z, c, R, dmg, src, skip) {   // everything near c: at most two rings of a long creature
    let rings = 0, n = 0; for (const e of z.entities.slice()) { if (!foe(e) || e === skip || e.hidden || near(e, c) > R) continue; if (e.enemy === 'twnagabody' && ++rings > 2) continue; W.damageEnemy(e, Math.max(1, Math.round(dmg - (e.def || 0) * 0.5)), { src, pierce: true, at: { x: e.x, y: e.y } }); n++; } return n;
  }
  function shove(z, e, p, n) {
    if (!ordinary(e) || !(e.speed > 0) || e.dead) return; const dx = Math.sign(e.x - p.x), dy = Math.abs(e.y - p.y) * AS > Math.abs(e.x - p.x) ? Math.sign(e.y - p.y) : 0, sx = dy ? 0 : dx;
    for (let i = 0; i < n; i++) { const x = e.x + sx, y = e.y + dy; if (!z.inside(x, y) || z.tileSolid(x, y) || z.entityAt(x, y, (o) => o !== e && o.solid) || (x === p.x && y === p.y)) return; e.x = x; e.y = y; e.fx = e.fy = null; }
  }
  const sweep = (z, p, color) => { const c = rgb(color), R = W.S(1.6); fx.add(z, { life: 0.34, layer: 'air', draw(pen, t, k) { for (let i = 0; i < 40; i++) { const u = i / 40; if (u > k * 1.5 || u < k * 1.5 - 0.7) continue; const a = u * Math.PI * 2 - 1.2; for (const r of [R, R - 1.4]) pen.put(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r / AS, Math.abs(Math.sin(a)) > 0.7 ? '─' : Math.sin(a) * Math.cos(a) > 0 ? '╲' : '╱', fade(c, 1 - (k * 1.5 - u))); } } }); };
  G.on('kill', (e, z) => { if (has('arm_f1')) { now.follow = z.t + 3; } });
  G.on('meleeHit', (info) => {
    now.armed = now.follow >= info.z.t;   // earned by an earlier kill: the blow that kills doesn't use up what it earns
    if (!(info.amount > 0)) return; if (has('arm_x')) info.amount = Math.round(info.amount * 1.5);
    if (has('arm_f2')) { if (now.third === info.e) now.n++; else { now.third = info.e; now.n = 1; } if (now.n % 3 === 0) { info.amount *= 2; info.third = true; const { x, y } = info.at || info.e; fx.bits(info.z, x, y, { n: 14, glyphs: '*╳+', colors: ['#ff8a60', '#ffe0a0'], speed: 34, life: 0.45, up: 2 }); fx.shake(info.z, 3, 0.12); now.push = info.e; } }
  });
  G.on('meleeDealt', ({ e, z, dealt, at }) => {
    const p = z.player; if (now.push === e) { now.push = null; shove(z, e, p, W.S(1)); }
    if (has('arm_x') && ordinary(e) && !e.dead && !(e.brokeT > z.t)) { e.brokeT = z.t + 4; const d = G.data.enemies[e.enemy] || {}; if (d.onBroken) d.onBroken(e, z); else W.daze(e, 0.7); fx.wave(z, e.x, e.y, { r: 7, t: 0.25, glyphs: '*', color: '#ffb080', thick: 1 }); }
    if (now.armed && has('arm_f1')) { now.armed = false; if (!e.dead) now.follow = -1; sweep(z, { x: p.x, y: p.y }, '#ffb070'); round(z, p, W.S(2.4), dealt * 0.8, 'melee', e); }
  });
  G.on('boltHit', (e, z, p) => {
    if (p.name !== 'a spark' || !has('lamp_f1')) return; const at = { x: e.x, y: e.y }, others = z.entities.filter((o) => foe(o) && o !== e && !o.hidden && dist(o, at) < W.S(7) && !(o.enemy === 'twnagabody' && e.enemy === 'twnagabody')).sort((a, b) => dist(a, at) - dist(b, at)).slice(0, 2);
    [0, 1].forEach((i) => { const o = others[i] || others[0], to = o ? { x: o.x, y: o.y } : { x: at.x + (i ? 7 : -7), y: at.y + 3 }; RFX.toss(z, at, to, '*', i ? '#ffd060' : '#fff0b0', 0.22 + i * 0.05, () => { if (o && !o.dead) W.damageEnemy(o, Math.max(1, Math.round(p.damage * 0.6)), { src: 'spell', pierce: true, at: { x: o.x, y: o.y } }); else fx.bits(z, to.x, to.y, { n: 5, glyphs: '.\'', colors: ['#ffd060'], speed: 8, life: 0.4 }); }); });
  });
  G.on('flash', (z) => {
    if (!has('lamp_f2')) return; const p = z.player, R = W.flashRadius();
    for (const e of z.entities) { const lurk = foe(e) && (e.st === 'hide' || e.hidden || (e.enemy === 'twhound' && !e.up)), sec = (e.secret || e.small) && !e.found && !e.open; if ((!lurk && !sec) || dist(e, p) > R) continue; if (lurk && !e.boss) e.stun = Math.max(e.stun || 0, 1); now.marks.push({ e, z, until: z.t + (sec ? 5 : 3) }); }
  });
  G.on('wardCaught', (who, z) => { if (!z || !has('lamp_x')) return; const p = z.player; fx.wave(z, p.x, p.y, { r: W.S(3), t: 0.4, glyphs: '*°·', color: '#a8dcff', thick: 3 }); fx.shake(z, 4, 0.18); round(z, p, W.S(3), 12 + G.stats().atk, 'spell'); for (const e of z.entities) if (foe(e) && near(e, p) < W.S(3)) shove(z, e, p, W.S(1)); });
  G.on('verb', (id, z) => {
    if (id !== 'vault') return; const p = z.player;
    if (has('leg_f1')) { fx.wave(z, p.x, p.y, { r: W.S(2.4), t: 0.3, glyphs: '=~-', color: '#c8e090', thick: 2 }); fx.bits(z, p.x, p.y, { n: 18, glyphs: '.,\'', colors: ['#b8a078', '#8ac070'], speed: 24, life: 0.5, up: 3 }); fx.shake(z, 3, 0.14); round(z, p, W.S(2.4), 10 + G.stats().atk * 0.8, 'thorns'); }
    if (has('leg_f2')) { if (now.leap > z.t && now.lz === z) now.leap = 0; else { now.leap = z.t + 1; now.lz = z; now.full = W.cd.verbs.vault; W.cd.verbs.vault = 0.12; } }
  });
  G.on('playerHurt', (info) => {
    const z = W.zone; if (!z || !info.hit || !(info.amount > 0)) return;
    if (has('leg_y') && now.still >= 1) { const w = info.amount; info.amount = Math.max(0, w - 40); info.rooted = true; now.still = 0; fx.bits(z, z.player.x, z.player.y, { n: 10, glyphs: '\'"%', colors: ['#7ad070', '#a88858'], speed: 14, life: 0.5, up: 4 }); }
    if (has('leg_x') && info.amount > 0) now.wind = z.t + 1.5;
  });
  G.on('stats', (st) => { const z = W.zone; if (z && now.wind > z.t && has('leg_x')) st.speed = (st.speed || 1) * 1.33; });
  G.on('zone', () => { Object.assign(now, { follow: -1, third: null, n: 0, leap: 0, wind: 0, still: 0, at: null, marks: [] }); });
  G.on('worldframe', (z, dt) => {
    const p = z.player; if (now.at && now.at.x === p.x && now.at.y === p.y) now.still += dt; else { now.still = 0; now.at = { x: p.x, y: p.y }; }
    if (now.leap && z.t > now.leap) { now.leap = 0; W.cd.verbs.vault = Math.max(W.cd.verbs.vault || 0, (now.full || 1.5) - 1); } now.marks = now.marks.filter((m) => m.until > z.t && !m.e.dead);
  });
  TWL.gearDraw.push((pen, t, z, p) => {
    if (now.follow >= z.t) { const a = t * 9; pen.put(p.x + Math.cos(a) * 2.2, p.y + Math.sin(a) * 2.2 / AS, '\'', rgb('#ffb070')); pen.glow(p.x, p.y, [255, 150, 90], 0.2); }
    if (has('leg_y') && now.still >= 1) { const c = rgb('#8ab868'); pen.put(p.x - 1, p.y, '╱', c); pen.put(p.x + 1, p.y, '╲', c); pen.put(p.x, p.y + 1, 'ı', c); }
    if (now.wind > z.t) for (let i = 1; i < 4; i++) { const [a, b] = W.facing(); pen.put(p.x - a * i * 1.6, p.y - b * i, b ? '│' : '─', fade(rgb('#c8f0d8'), 1 - i * 0.25)); }
    for (const m of now.marks) { const q = 0.6 + 0.4 * Math.sin(t * 8), c = fade(rgb('#ffe080'), q); pen.put(m.e.x - 2, m.e.y, '[', c); pen.put(m.e.x + 2, m.e.y, ']', c); pen.glow(m.e.x, m.e.y, [255, 220, 120], 0.3 * q); }
  });

  // ---------------------------------------------------------------- the drawn tree
  // Limbs are solid wood with a lit side, thinner the farther out; what has taken is in leaf, in its bough's colour.
  const CW = 118, CH = 40, HX = 59, HY = 34, R0 = 17, SLOTS = [150, 90, 30, 110, 70, 130, 50, 170, 10];
  const BARK = rgb('#96704e'), DEAD = rgb('#7c7480'), INK = rgb('#efe6d4'), LEAF = rgb('#5fb058'), TAU = Math.PI * 2;
  const slot = (b) => (b.slot != null ? b.slot : SLOTS[G.skills.boughs().indexOf(b)]), R1 = (a) => 46 + 17 * Math.sin(a / 57.3);
  const spread = (b) => { const a = slot(b), g = Math.min(60, ...G.skills.boughs().filter((o) => o !== b).map((o) => Math.abs(slot(o) - a))); return g * 0.3; };   // a bough opens out as far as its neighbours leave room
  const polar = (deg, r) => { const a = deg / 57.3; return { x: HX + Math.cos(a) * r, y: HY - Math.sin(a) * r / 2 }; };
  const sway = (b, u) => slot(b) + (2 + 6 * Math.abs(Math.cos(slot(b) / 57.3))) * Math.sin(u * Math.PI * 1.1) * (slot(b) > 90 ? -1 : 1);
  const pos = (d) => { const b = G.data.boughs[d.bough], [u, s] = d.at, q = polar(sway(b, u) + s * spread(b) * (1 - u * 0.35), R0 + (R1(slot(b)) - R0) * u); return { x: Math.round(q.x), y: Math.round(q.y) }; };
  const curve = (a, b, bend) => { const mx = (a.x + b.x) / 2 - (b.y - a.y) * 2 * bend, my = (a.y + b.y) / 2 + (b.x - a.x) * bend / 2, o = []; for (let i = 0; i <= 14; i++) { const t = i / 14; o.push({ x: a.x * (1 - t) * (1 - t) + 2 * mx * t * (1 - t) + b.x * t * t, y: a.y * (1 - t) * (1 - t) + 2 * my * t * (1 - t) + b.y * t * t }); } return o; };
  const from = (d) => { const live = (d.after || []).filter((a) => has(a)); return (d.after || []).length ? (has(d.id) && live.length ? live : d.after).map((a) => G.data.skills[a]) : [null]; };
  const root = (a) => ({ x: HX + Math.cos(a / 57.3) * 5, y: HY + 1 }), girth = (d) => 1.75 - d.at[0] * 0.95;
  const limbs = () => {
    const out = [], taken = G.skills.boughs().map(slot);
    for (const a of SLOTS) if (!taken.some((t) => Math.abs(t - a) < 5)) out.push({ at: curve(root(a), polar(a, 14 + hash(a, 1, 2) * 6), (hash(a, 3, 3) - 0.5) * 0.3), w0: 1.9, w1: 1.2, col: DEAD, cut: true });
    for (const d of G.skills.all()) { const b = G.data.boughs[d.bough], live = has(d.id); for (const p of from(d)) out.push({ d, at: curve(p ? pos(p) : root(slot(b)), pos(d), (p ? 0.1 : 0.07) * Math.sign(d.at[1] || (slot(b) > 90 ? -0.1 : 0.1))), w0: p ? girth(p) : 2.7, w1: girth(d), col: live ? mix(BARK, rgb(b.color), 0.16) : G.skills.open(d) ? mix(DEAD, BARK, 0.55) : DEAD, live }); }
    return out.sort((a, b) => !!a.live - !!b.live);
  };
  let ui0 = null, base = null;   // ui0, the open screen: { el, pre, side, sel, look, anim, fresh }. base: sky and wood, redrawn when something takes
  function drawBase() {
    const g = [], ls = limbs(); for (let y = 0; y < CH; y++) { const row = []; for (let x = 0; x < CW; x++) { const k = y / CH, far = Math.hypot((x - HX) / 58, (y - 24) / 25), bg = mix(mix([13, 13, 27], [58, 33, 48], Math.pow(k, 1.6)), [10, 9, 12], Math.min(1, far * far * far)), h = hash(x, y, 77); row.push(h > 0.988 && y < 30 ? [h > 0.995 ? '*' : '.', mix([90, 88, 130], [190, 170, 190], hash(x, y, 5)), bg] : [' ', [0, 0, 0], bg]); } g.push(row); }
    const wood = (x, y, side, col, vert) => { if (x < 0 || y < 0 || x >= CW || y >= CH) return; const lit = 0.72 - side * 0.38 + (hash(x, y, 14) - 0.5) * 0.12, h = hash(x, y, 15); g[y][x] = [h < 0.45 ? (vert > 1.2 ? '|:' : vert < 0.35 ? '-~' : '~:')[h < 0.2 ? 0 : 1] : ' ', fade(col, lit * 1.15), fade(col, lit * 0.62)]; };
    for (const l of ls) { const n = l.at.length - 1; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { let bd = 1e9, bi = 0, bs = 0, bv = 0; for (let i = 0; i < n; i++) { const a = l.at[i], b = l.at[i + 1], vx = b.x - a.x, vy = (b.y - a.y) * 2, L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * 2 * vy) / L2)), ex = x - a.x - vx * t, ey = (y - a.y) * 2 - vy * t, q = Math.hypot(ex, ey); if (q < bd) { bd = q; bi = (i + t) / n; bs = (ex * 0.45 + ey * 0.9) / Math.max(0.5, q); bv = Math.abs(vy / (vx || 0.01)); } } const w = l.w0 + (l.w1 - l.w0) * bi + 0.12; if (bd <= w) wood(x, y, bs * bd / w, l.col, bv); } if (l.cut) { const e = l.at[n]; const X = Math.round(e.x), Y = Math.round(e.y); if (g[Y] && g[Y][X]) g[Y][X] = ['O', [150, 138, 140], g[Y][X][2]]; } }
    for (let y = HY; y < CH; y++) { const w = 6.5 + Math.pow(y - HY, 1.5) * 1.1; for (let x = -Math.round(w); x <= w; x++) wood(HX + x, y, x / w * 0.9, BARK, 2); }
    return g;
  }
  function paint() {
    const o = ui0; if (!o) return; const T = (performance.now() - o.t0) / 1000; if (!base) base = drawBase();
    const g = base.map((r) => r.slice()), put = (x, y, c, col, bg) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < CW && y < CH) g[y][x] = [c, col, bg || g[y][x][2]]; }, text = (x, y, s, col, bg) => Array.from(s).forEach((c, i) => put(x + i, y, c, col, bg));
    const all = G.skills.all(), sel = G.data.skills[o.sel], age = (d) => (o.anim && o.anim.id === d.id ? Math.max(0, (T - o.anim.at - 0.7) / 0.8) : 9);
    // leaf: round everything that has taken, thinning towards the edge, moving slightly
    for (const d of all) { if (!has(d.id)) continue; const q = pos(d), col = rgb(G.data.boughs[d.bough].color), an = Math.min(1, age(d)), R = (d.kind === 'bud' ? 5.5 : d.kind === 'flower' ? 8.5 : 10.5) * an; if (R < 1) continue;
      for (let y = -Math.ceil(R / 2); y <= R / 2; y++) for (let x = -Math.ceil(R); x <= R; x++) { const u = Math.hypot(x, y * 2) / R, X = q.x + x, Y = q.y + y, h = hash(X, Y, 41); if (u > 1 || h < u * u * 0.95 - 0.12 || Y < 0 || Y >= CH || X < 0 || X >= CW) continue; const wind = 0.5 + 0.5 * Math.sin(T * 1.3 + X * 0.35 + Y * 0.8), k = hash(X, Y, 42), c = mix(LEAF, col, k > 0.55 ? 0.75 : 0.22), lum = 0.55 + 0.35 * hash(X, Y, 43) + 0.18 * wind - y / R * 0.25; put(X, Y, '♣%&*",\'♣'[Math.floor(k * 8)], fade(c, lum), mix(g[Y][X][2], fade(c, 0.34), 0.75)); } }
    // sap: light running up the limb to what was just grafted
    if (o.anim) { const d = G.data.skills[o.anim.id], k = (T - o.anim.at) / 0.7; if (k < 1.2) for (const p of from(d)) { const c = curve(p ? pos(p) : root(slot(G.data.boughs[d.bough])), pos(d), (p ? 0.1 : 0.07) * Math.sign(d.at[1] || (slot(G.data.boughs[d.bough]) > 90 ? -0.1 : 0.1))); for (let i = 0; i < 40; i++) { const u = i / 40, a = 1 - Math.abs(u - k) * 5; if (a <= 0) continue; const f = u * 14, m = Math.min(13, Math.floor(f)), x = c[m].x + (c[m + 1].x - c[m].x) * (f - m), y = c[m].y + (c[m + 1].y - c[m].y) * (f - m); put(x, y, a > 0.6 ? '*' : '~', fade([255, 246, 200], 0.4 + a * 0.6), fade(rgb(G.data.boughs[d.bough].color), 0.5 * a)); } } }
    for (const d of all) {
      const q = pos(d), col = rgb(G.data.boughs[d.bough].color), an = age(d), on = has(d.id) && an > 0, open = G.skills.open(d), can = open && !on && !G.skills.why(d), riv = G.skills.rival(d), me = d.id === o.sel, dark = [20, 17, 22], bg = me ? [122, 96, 44] : d.id === o.over ? [66, 56, 42] : on ? fade(col, 0.32) : dark;
      const c = on ? mix(col, [255, 255, 255], 0.45 + 0.15 * Math.sin(T * 2 + q.x)) : riv ? [96, 90, 98] : can ? mix(INK, col, 0.5 + 0.5 * Math.sin(T * 4)) : open ? INK : [126, 118, 128];
      if (on && d.kind !== 'bud' && an > 0.3) { const big = d.kind === 'fork', pet = big ? [[-4, 0, '<'], [4, 0, '>'], [-3, 0, '«'], [3, 0, '»'], [-3, -1, '('], [-1, -1, '\\'], [0, -1, '|'], [1, -1, '/'], [3, -1, ')'], [-3, 1, '('], [-1, 1, '/'], [0, 1, '|'], [1, 1, '\\'], [3, 1, ')'], [-1, -2, '.'], [0, -2, '^'], [1, -2, '.'], [-1, 2, '\''], [0, 2, 'v'], [1, 2, '\'']] : [[-3, 0, '-'], [3, 0, '-'], [-2, 0, '='], [2, 0, '='], [-2, -1, '\\'], [0, -1, '|'], [2, -1, '/'], [-2, 1, '/'], [0, 1, '|'], [2, 1, '\\']]; pet.forEach(([i, j, ch]) => put(q.x + i, q.y + j, ch, mix(col, [255, 240, 220], 0.25 + 0.25 * Math.sin(T * 2 + i + j)), fade(col, 0.3))); }
      if (d.id === o.over && d.id !== o.sel) o.tip = { q, s: ' ' + d.name + ' ', col };
      const [l, r] = d.kind === 'bud' ? '()' : d.kind === 'flower' ? '{}' : '<>'; text(q.x - 1, q.y, l + (on ? (d.kind === 'bud' ? '•' : '@') : riv ? '×' : open ? 'o' : '·') + r, c, bg);
      if (an > 0 && an < 1.6) for (let i = 0; i < 30; i++) { const a = i * 2.4, w = an * (6 + hash(i, 1, 1) * 14); put(q.x + Math.cos(a) * w, q.y + Math.sin(a) * w / 2 + an * an * 1.5, '*·\'°'[i % 4], fade(i % 3 ? col : [255, 245, 210], 1.4 - an * 0.85)); }
      if (sel && d.bough === sel.bough && d.kind !== 'bud' && !me) { const up = q.y > 4 ? -1 : 1, s = ' ' + d.name + ' ', x = Math.max(0, Math.min(CW - s.length, q.x - (s.length >> 1))); text(x, q.y + up * (on ? (d.kind === 'fork' ? 3 : 2) : 1), s, on ? mix(col, INK, 0.4) : [168, 160, 160], [14, 12, 16]); }
    }
    if (o.tip) { const { q, s, col } = o.tip, x = Math.max(0, Math.min(CW - s.length, q.x - (s.length >> 1))); text(x, q.y + (q.y > 4 ? -1 : 1), s, mix(col, [255, 255, 255], 0.5), [46, 38, 30]); o.tip = null; }   // the name of the one under the pointer
    const css = (c) => 'rgb(' + c.map((v) => Math.max(0, Math.min(255, Math.round(v / 3) * 3))).join(',') + ')'; let html = '';
    for (const row of g) { let k = null, run = ''; const end = () => { if (run) html += '<span style="color:' + k[0] + ';background:' + k[1] + '">' + G.esc(run) + '</span>'; run = ''; }; for (const c of row) { const b = css(c[2]), n = [c[0] === ' ' && k ? k[0] : css(c[1]), b]; if (!k || n[0] !== k[0] || n[1] !== k[1]) { end(); k = n; } run += c[0]; } end(); html += '\n'; }
    o.pre.innerHTML = html;
  }
  function side() {
    const o = ui0, d = G.data.skills[o.sel], b = G.data.boughs[d.bough], why = G.skills.why(d), riv = G.skills.rival(d), c = G.skills.cost(d), el = o.side, add = (cls, t) => { const x = G.ui.el('div', { class: cls }); x.textContent = t; el.appendChild(x); return x; };
    el.innerHTML = ''; const n = G.skills.of(b.id); add('cr-bough', b.name + ', ' + n.filter((s) => has(s.id)).length + ' of ' + n.length).style.color = b.color; add('cr-name', d.name); add('cr-desc', d.desc);
    if (why === 'has') add('muted', 'You have this one.'); else {
      if (riv) add('cr-desc', 'It grows on the same end as ' + riv.name + ', so that has to be pruned back first. You can change them round again.');
      add('cr-cost', '').innerHTML = G.costHtml(c, true); if (why === 'shut') add('muted', 'It needs one before it on the bough to grow from.'); else if (why === 'poor') add('muted', G.missingText(G.missingFor(c)));
      if (!o.look && !why) { const bt = G.ui.btn(riv ? 'prune, and graft this' : 'graft it', () => graft(), 'btn ffbtn'); el.appendChild(bt); } else if (o.look) add('muted', b.where || 'Clement does the grafting, in the crown of the long log.');
    }
    if (d.fork && !riv && why !== 'has' && G.state.twice !== d.bough) { const o2 = G.skills.all().find((q) => q.fork === d.fork && q.id !== d.id); add('cr-desc', 'It grows on the same end as ' + o2.name + ', and only one of the two can bear at a time.'); }
    add('muted cr-keys', '[click] or [arrows] choose one'); if (!o.look) add('muted', '[enter] graft'); add('muted', '[esc] leave'); el.appendChild(G.ui.btn('leave', close, 'btn'));
    add('muted cr-have', 'You have ' + [...new Set(n.flatMap((s) => Object.keys((typeof s.cost === 'function' ? s.cost() : s.cost).items || {})))].map((i) => G.qtyName(i, G.qty(i))).join(', ') + ' and ' + G.fmt(G.ff()) + ' fireflies.');
  }
  function graft() { const o = ui0; if (!o || o.look || (o.anim && (performance.now() - o.t0) / 1000 < o.anim.at + 0.12)) return; const id = o.sel; if (!G.skills.learn(id)) return; o.anim = { id, at: (performance.now() - o.t0) / 1000 }; o.fresh.push(id); base = null; side(); }
  function move(dx, dy) { const o = ui0, a = pos(G.data.skills[o.sel]); let best = null, bs = 1e9; for (const d of G.skills.all()) { if (d.id === o.sel) continue; const q = pos(d), x = q.x - a.x, y = (q.y - a.y) * 2, f = x * dx + y * dy, s = Math.abs(x * dy) + Math.abs(y * dx); if (f <= 0.5 || s > f * 2.2) continue; const v = f + s * 1.6 + (d.bough === G.data.skills[o.sel].bough ? 0 : 14);   /* stay on the bough you are on while there is more of it that way */ if (v < bs) { bs = v; best = d; } } if (best) { o.sel = best.id; side(); } }
  function under(ev) { const o = ui0, r = o.pre.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * CW, y = (ev.clientY - r.top) / r.height * CH; let b = null, bd = 9; for (const d of G.skills.all()) { const q = pos(d), k = Math.hypot(q.x + 0.5 - x, (q.y + 0.5 - y) * 2); if (k < bd) { bd = k; b = d; } } return b; }
  function pick(ev) { if (ev.button) return; const b = under(ev); if (b && b.id !== ui0.sel) { ui0.sel = b.id; console.log('[crown] picked', b.id); side(); paint(); } }
  function hover(ev) { const b = under(ev), id = b ? b.id : null; if (id !== ui0.over) { ui0.over = id; ui0.pre.style.cursor = id ? 'pointer' : 'default'; paint(); } }
  const keys = (e) => {
    if (!ui0) return; const k = e.key.toLowerCase(), D = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] }[k]; if (e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (D) move(...D); else if (k === 'enter' && !e.repeat) graft(); else if (k === 'escape' || k === 'q') close();
  };
  window.addEventListener('keydown', keys, true);
  function open(b, look) {
    if (ui0) return; const el = G.ui.el('div', { class: 'crown', id: 'crown' }), pre = G.ui.el('pre', { class: 'cr-tree' }), sd = G.ui.el('div', { class: 'cr-side' }), first = G.skills.all().filter((d) => !b || d.bough === b), sel = (first.find((d) => !has(d.id) && G.skills.open(d) && !G.skills.rival(d)) || first[0]).id;
    el.appendChild(pre); el.appendChild(sd); document.body.appendChild(el); ui0 = { el, pre, side: sd, sel, look: !!look, t0: performance.now(), anim: null, fresh: [], was: W.frozen }; W.frozen = true; pre.addEventListener('mousedown', pick); pre.addEventListener('mousemove', hover); pre.addEventListener('mouseleave', () => { if (ui0) ui0.over = null; });   /* mousedown, not click: the drawing is rewritten several times a second, and a click is lost when that falls between press and release (owner, 2026-12-28) */ console.log('[crown] open', look ? '(looking)' : '', 'learnt', Object.keys(G.state.skills).join(' '));
    base = null; side(); let last = 0; const loop = (t) => { if (!ui0 || ui0.el !== el) return; if (t - last > (ui0.anim && (t - ui0.t0) / 1000 < ui0.anim.at + 2 ? 33 : 125)) { last = t; paint(); } requestAnimationFrame(loop); }; paint(); requestAnimationFrame(loop);
  }
  function close() { const o = ui0; if (!o) return; ui0 = null; o.el.remove(); W.frozen = o.was; const z = W.zone; if (o.fresh.length && z && z.id === 'tw_log') { const bs = [...new Set(o.fresh.map((i) => G.data.skills[i].bough))]; bs.forEach((b) => grow(z, b)); } }
  G.on('reset', () => { if (ui0) { ui0.el.remove(); ui0 = null; W.frozen = false; } });

  // ---------------------------------------------------------------- the boughs in the street
  const HUB = L.HUB, SPOTS = L.BOUGHS, along = (b) => { const q = SPOTS[b], o = []; if (!q) return o; for (let u = 0.2; u <= 1; u += 0.025) o.push([HUB.x + (q.x - HUB.x) * u, HUB.y + (q.y - HUB.y) * (0.5 - Math.cos(u * Math.PI) / 2)]); return o; };
  const share = (b) => { const a = G.skills.of(b); return a.filter((s) => has(s.id)).length / a.length; };
  function grow(z, b) { const c = along(b).map(([x, y]) => [Math.round(x), Math.round(y)]), col = G.data.boughs[b].color; if (!c.length) return; RFX.sap(z, c, 1.1, col); RFX.later(z, 1, () => { const [x, y] = c[Math.min(c.length - 1, Math.floor(c.length * Math.max(0.3, share(b) + 0.1)))]; RFX.done(z, x, y, col); }); }
  TWL.logEnter.push((z) => {
    for (const [b, q] of Object.entries(SPOTS)) { const d = G.data.boughs[b]; z.spawn({ kind: 'thing', id: 'tw_bough_' + b, x: q.x, y: q.y, solid: true, glyph: '¥', color: '#9a90a0', sprite: ['\\|/', '-O-', '/|\\'], spriteAnchor: { x: 1, y: 1 }, footprint: true, footprintBox: true, name: 'the end of ' + d.name, verb: () => (G.wants.met('clement1') ? 'graft' : 'look'),
      desc: 'The end of a dead bough, cut off clean and waxed over to keep the wet out.', onBump: () => { if (G.wants.met('clement1')) open(b); else G.ui.say('a dead bough', 'The end of a dead bough, cut off clean and waxed over, ready for something new to be grafted on to it.'); } }); }
    const cs = Object.keys(SPOTS).map((b) => ({ b, c: rgb(G.data.boughs[b].color), at: along(b) }));
    fx.add(z, { life: 1e9, still: true, layer: 'ground', draw(pen) { for (const { b, c, at } of cs) { const u = share(b); if (!u) continue; at.forEach(([x, y], i) => { if (i / at.length > u) return; for (let k = 0; k < 5; k++) { const h = hash(i, k, 31); if (h > 0.62) continue; const X = Math.round(x + (hash(i, k, 32) - 0.5) * 7), Y = Math.round(y + (hash(i, k, 33) - 0.5) * 4); pen.put(X, Y, ',\'"%♣*'[Math.floor(h * 9)], mix(c, rgb('#5aa850'), 0.25 + 0.5 * hash(i, k, 34))); } pen.glow(x, y, c, 0.08 + 0.04 * Math.sin(z.t * 1.5 - i * 0.3)); }); } } });
  });
  G.registerNote({ id: 'n_twcrown', cat: 'places', title: 'the crown', text: 'The dead top of the long log, with three boughs left on it. Clement grafts cuttings on to them, and every one that takes makes me stronger.' });
  (G.satchelLinks = G.satchelLinks || []).push({ label: 'the crown', if: () => G.wants.met('clement1') > 0, fn: () => open(null, !(W.zone && W.zone.id === 'tw_log')) });
  TWL.crown = { open, close, grow, pos, now, state: () => ui0, move, graft };
})();
