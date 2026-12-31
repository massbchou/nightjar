// THE CLIPPED PEACOCK of the far hedges (docs/wiki/74-far-ground.md, "What is in it"). The one creature here where what matters is which side of it you're on.
// It keeps its distance. Then it plants its feet and opens its tail towards you, and the eyes on it light up one after another: when the last is lit, everything
// in the wide fan before it is hit. It can't turn while the tail is open, and the tail is a shield: from the front most of a blow is lost, from behind it's worth
// more. So you run round it, which is what a hog or hounds in the same room make hard. Dazzle it and it shuts the tail at once.
// Its tail shines like a beetle, so gloaming beetles follow it about: yours when it's dead, and so is any wild one that comes to it on the way.
// States: graze (hasn't seen you), walk, fan (opening; e.t left), open (struck; e.t left). Numbers: T.N.peacock (hedges-life.js).
(function () {
  const FAR = G.farground, W = G.world, L = G.twilight.life, fx = W.fx, AS = W.CELL_ASPECT, T = FAR.themes.hedges, P = T.N.peacock, BUG = 'gloambeetle', EYES = 7;
  const BIRD = { r: [' .♣♣_^ ', '(%♣♣♣°>', '  \'|\'  '], l: [' ^_♣♣. ', '<°♣♣♣%)', '  \'|\'  '] };
  const ang = (e, c) => Math.atan2((c.y - e.y) * AS, c.x - e.x), turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const spread = (e) => (e.st === 'fan' || e.st === 'open'), front = (e, p) => turn(ang(e, p), e.aim) < P.shield;
  const unmark = (z, e) => { const i = z.telegraphs.indexOf(e.mark); if (i >= 0) z.telegraphs.splice(i, 1); e.mark = null; }, shut = (z, e) => { unmark(z, e); e.st = 'walk'; e.cd = P.every; e.helpless = null; };
  // the fan: open ground within reach on that side that it can see, so nothing of it is ever past a hedge
  function fan(z, e, a) {
    const o = [], clear = (x, y) => { const n = Math.max(Math.abs(x - e.x), Math.abs(y - e.y)); for (let k = 1; k <= n; k++) if (z.tileSolid(Math.round(e.x + (x - e.x) * k / n), Math.round(e.y + (y - e.y) * k / n))) return false; return true; };
    for (let y = e.y - Math.ceil(P.reach / AS); y <= e.y + P.reach / AS; y++) for (let x = e.x - P.reach; x <= e.x + P.reach; x++) { const c = { x, y }, d = L.sd(e, c); if (d >= 2 && d <= P.reach && turn(ang(e, c), a) <= P.wide && L.open(z, x, y) && clear(x, y)) o.push(c); }
    return o;
  }
  G.registerEnemy({ id: 'farpeacock', heeds: (e) => !!e.engaged, name: 'clipped peacock', hp: P.hp, def: P.def, atk: 0, speed: 1, sight: 12, drops: {}, dayOk: true, spriteWhole: true, noSting: true, glyph: 'p', color: '#5fae8a',
    desc: 'A peacock clipped out of a hedge, with a tail that shines like a beetle. It can\'t turn round while its tail is open.', spriteColor: (c) => (c === '♣' ? '#5ac8c0' : c === '%' ? '#8ab0ff' : c === '°' ? '#fff4c0' : c === '^' ? '#8ab0ff' : null),
    onFlash: (e) => { if (spread(e)) { shut(W.zone, e); W.logOnce('farpeacock:flash', 'The peacock shuts its tail against the light.', 'c-good'); } e.stun = P.dazed; },
    onDamage: (e, n, o, z) => { if (e.st === 'graze' || !e.st) e.st = 'walk'; if (!spread(e) || e.stun > 0) return n; if (front(e, z.player)) { z.float(e.x, e.y, 'fwap', '#a8e0d0', 0.5); W.logOnce('farpeacock:front', 'The peacock\'s open tail is in the way, so most of your blow goes into the leaves.', 'muted'); return n * P.front; } return n * P.back; },
    onDeath: (e, z) => { unmark(z, e); if (!e.bugs || !FAR.trip()) return; for (const u of e.came || []) FAR.trip().used[u] = true; FAR.find(z, BUG, e.bugs, e); W.log(e.bugs > 1 ? 'You catch the beetles that were following it.' : 'You catch the beetle that was following it.', 'c-good'); }, ai });
  function ai(e, z, dt) {
    const p = z.player, d = L.sd(e, p), see = z.los[e.y * z.w + e.x] === 1; if (!e.st) e.st = 'graze'; if (!e.drawn) { e.drawn = true; e.bugs = e.risen ? 0 : fx.hash(e.x, e.y, 5) < P.beetle ? 1 : 0; show(z, e); } e.cd = Math.max(0, (e.cd == null ? P.first : e.cd) - dt); gather(e, z);
    if (!spread(e)) L.pose(e, BIRD[p.x >= e.x ? 'r' : 'l'], 3, 1);
    if (e.st === 'graze') { e.engaged = false; if (e.rung || (see && d < P.notice * G.tune('seen', 1))) { e.st = 'walk'; z.float(e.x, e.y - 2, 'kee-ow', '#a8e0d0', 0.9); } return; }
    e.engaged = true;
    if (e.st === 'fan') { if ((e.t -= dt) < P.warn) z.mz.hogT = Math.max(z.mz.hogT || 0, e.t + 0.25); if (e.t < -0.3) shut(z, e); return; }   // the others may start a blow while the tail opens, but not at the end of it: one lands at a time
    if (e.st === 'open') { e.helpless = 'can\'t turn'; if ((e.t -= dt) <= 0) shut(z, e); return; }
    const lost = !see && (z.dmap[e.y * z.w + e.x] < 0 || z.dmap[e.y * z.w + e.x] > 70); e.away = lost ? (e.away || 0) + dt : 0; if (e.away > 2) { e.st = 'graze'; e.away = 0; e.rung = false; return; }
    const other = () => z.entities.some((o) => o !== e && o.enemy === 'farpeacock' && !o.dead && o.st === 'fan');
    if (see && d <= P.from && e.cd <= 0 && L.mayHit(z) && !(z.mz.hogT > 0) && !other()) return open(e, z);
    if (!see || d > P.from - 4) L.walk(e, z, dt, L.you() * P.pace); else if (d < P.near) back(e, z, dt);
  }
  function open(e, z) {
    e.aim = ang(e, z.player); e.st = 'fan'; e.t = P.tell; const cells = fan(z, e, e.aim); z.float(e.x, e.y - 2, 'frrrp', '#a8e0d0', 0.7);
    e.mark = z.telegraph(cells, P.tell, () => { if (e.dead || e.st !== 'fan') return; if (e.stun > 0) return shut(z, e); e.st = 'open'; e.t = P.open;
      fx.wave(z, e.x, e.y, { r: P.reach, t: 0.35, glyphs: '·*°', color: '#8ae0ff', thick: 3 }); for (const k of [0.4, 0.7, 1]) { const c = cells[Math.floor(k * (cells.length - 1))]; if (c) fx.bits(z, c.x, c.y, { n: 8, glyphs: ',;°', colors: ['#8ae0ff', '#7ac8b0'], speed: 24, life: 0.5, up: 4 }); }
      if (L.onYou(z, cells) && L.mayHit(z) && L.hurt(P.hit, 'a clipped peacock', e) > 0) { fx.shake(z, 3, 0.25); W.logOnce('farpeacock:hit', 'The last eye on the peacock\'s tail lights up, and the flash hits you.', 'c-bad'); } }, '#5ac8d8');
  }
  // away from you by whatever way is longest, slower than you walk; in a corner it stands there
  function back(e, z, dt) { e.bk = Math.min(2, (e.bk || 0) + L.you() * P.off * (e.pace || 1) * dt); while (e.bk >= 1) { const at = (x, y) => z.dmap[y * z.w + x], here = at(e.x, e.y), n = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => L.open(z, e.x + a, e.y + b) && at(e.x + a, e.y + b) > here).sort((a, b) => L.sd({ x: e.x + b[0], y: e.y + b[1] }, z.player) - L.sd({ x: e.x + a[0], y: e.y + a[1] }, z.player))[0]; if (!n) { e.bk = 0; return; } e.x += n[0]; e.y += n[1]; e.bk -= n[1] ? AS : 1; } }
  // a wild beetle within `call` columns that could walk to it comes to it and stays
  function gather(e, z) { if ((e.look = (e.look || 0) - 1) > 0) return; e.look = 20; for (const b of z.entities.slice()) { const u = /^far_(g\d+)$/.exec(b.id || ''); if (b.kind !== 'twguide' || !u || L.sd(b, e) > P.call || z.dmap[b.y * z.w + b.x] < 0) continue; z.remove(b); (e.came = e.came || []).push(u[1]); e.bugs++; e.flew = { x: b.x, y: b.y, t: z.t }; } }
  // the tail (before it, across the way it faces) and the beetles going round it
  const LEAF = [96, 206, 190], EDGE = [60, 150, 170], DIM = [110, 150, 190], CORE = [255, 226, 130];
  function show(z, e) {
    fx.add(z, { life: 1e9, layer: 'air', until: () => e.dead || !z.entities.includes(e), draw(pen, t) {
      for (let i = 0; i < (e.bugs || 0); i++) { const a = t * 1.7 + i * 2.4, f = e.flew && i === e.bugs - 1 ? Math.min(1, (z.t - e.flew.t) / 1.2) : 1, X = e.x + Math.cos(a) * 6, Y = e.y - 1 + Math.sin(a) * 2, x = f < 1 ? e.flew.x + (X - e.flew.x) * f : X, y = f < 1 ? e.flew.y + (Y - e.flew.y) * f : Y, c = i % 2 ? [232, 144, 200] : [138, 176, 255]; if (!pen.free(Math.round(x), Math.round(y))) continue; pen.put(x, y, '•', c); pen.glow(x, y, c, 0.35); }
      if (!spread(e)) return; const done = e.st === 'open', up = done ? 1 : Math.min(1, (P.tell - e.t) / 0.25), lit = done ? EYES : Math.floor((P.tell - e.t) / P.tell * (EYES + 0.5));
      // one solid fan, so it reads as a wall between you and the bird: ribs of leaf, and the row of eyes near its edge
      const R = 9 * up; for (let y = Math.floor(e.y - R / AS); y <= e.y + R / AS; y++) for (let x = Math.floor(e.x - R); x <= e.x + R; x++) { const c = { x, y }, r = L.sd(e, c); if (r < 3.4 || r > R || !pen.free(x, y)) continue; const a = turn(ang(e, c), e.aim); if (a > P.shield) continue; const rib = Math.floor((ang(e, c) + 9) * 5) % 2; pen.put(x, y, r > R - 1.4 ? '♣' : rib ? '/' : '\u00a0', rib ? LEAF : EDGE, rib ? [16, 62, 70] : [12, 46, 62]); }
      for (let i = 0; i < EYES; i++) { const a = e.aim + (i / (EYES - 1) - 0.5) * 1.8 * P.shield, x = Math.round(e.x + Math.cos(a) * R * 0.74), y = Math.round(e.y + Math.sin(a) * R * 0.74 / AS), on = i < lit && !done; if (!pen.free(x, y)) continue; for (const d of [-1, 0, 1]) pen.put(x + d, y, d ? (d < 0 ? '(' : ')') : on ? '@' : 'o', on ? CORE : DIM, on ? [70, 50, 110] : [20, 40, 70]); if (on) pen.glow(x, y, CORE, 0.6); }
    } });
  }
})();
