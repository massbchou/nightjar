// The glacier, the ice palace and the snow queen (67): who lives there. Design: docs/wiki/67-ice-palace.md and 70; how it plugs in: 71-realm-build.md.
//
// icearmour   a suit in odd pieces with nobody in it. Floats, goes where you can't, and shoves you off what you stand on
// iceurchin   a blue ball of spikes on a ledge: a snowball at you every second and a half, and the push matters, not the harm
// icecracked  a clear one. Beaten, it ticks for three seconds: kick it somewhere (icebomb), because then it goes off
// icepenguin  slides from one patch of snow to the next: a line a penguin takes is a line that works
// Who is where is at the bottom (I.PEOPLE). On the palace's one map each keeps to its own room.
(function () {
  const W = G.world, AS = W.CELL_ASPECT, I = G.ice, RL = G.realm, { hash, fade } = W.fx, at = I.at;
  const N = I.LIFE = {
    armour: { speed: 16, see: 46, near: 13, tell: 0.62, every: 1.5, push: 4.6, open: 0.7, fall: 1.7 },
    urchin: { see: 70, tell: 0.45, every: 1.6, ball: 46, push: 1.4 },
    cracked: { speed: 10, see: 40, prick: 1.3, ticks: 3, kick: 44, wide: 20 },
    penguin: { speed: 52, rest: [1.2, 4] },
  };
  const hp = (role) => RL.T.hp('ice', role), raw = (how) => RL.T.raw('ice', how), palace = (z) => z.id === 'tw_ice1';
  // is it anybody's business that you're here: the same room, and not in the air
  const here = (z, e, d) => { const p = z.player; if (z.dying || z.falling || (palace(z) && I.roomAt(p.y) !== I.roomAt(e.y))) return false; return I.far(p.x - e.x, p.y - e.y) <= d; };
  const pose = (e, rows, x, y) => { if (e.sprite !== rows) { e.sprite = rows; e.spriteAnchor = { x, y }; } };
  const settle = (e, z) => { e.x = Math.round(e.x); e.y = Math.round(e.y); };
  // so many columns a second towards a place; it goes round what it can by trying the other axis
  function walk(e, z, dt, speed, tx, ty) {
    for (e.go = Math.min(3, (e.go || 0) + dt * speed); e.go >= 1;) {
      const dx = Math.sign(tx - e.x), dy = Math.sign(ty - e.y); if (!dx && !dy) { e.go = 0; return false; }
      const far = Math.abs(tx - e.x) > Math.abs(ty - e.y) * AS, way = [[dx, dy], far ? [dx, 0] : [0, dy], far ? [0, dy] : [dx, 0]].find(([a, b]) => (a || b) && W.ai.canStep(e, z, a, b)); if (!way) { e.go = 0; return false; }
      e.x += way[0]; e.y += way[1]; e.go -= way[1] ? AS : 1;
    }
    return true;
  }

  // ---------------------------------------------------------------- empty armour
  const HELM = [' .-^-. ', ' .-T-. ', ' /=|=\\ '], ARM = HELM.map((h) => [h, ' [o o] ', '(|###|)', ' \\_:_/ ']), SHOVE = [' .-^-. ', ' [O O] ', '[##]##|', ' \\_:_/ '], DOWN = ['       ', ' .-^-. ', '_[- -]_', '(#\\:/#)'];
  G.registerEnemy({ id: 'icearmour', heeds: (e) => !!e.engaged, dayOk: true, spriteWhole: true, noSting: true, footprint: true, flies: true, grounded: true, name: 'an empty suit of armour', glyph: 'A', color: '#b8c4dc', hp: Math.round(hp('medium') * 1.7), atk: 0, def: 8, speed: 1, sight: 0, drops: { fireflies: RL.ffBase('ice', 'creature') },
    desc: 'An empty suit of armour, floating just off the ground. The helmet and the breastplate are from two different suits, and there\'s a gap between them as wide as your hand.', deathText: 'The helmet and the breastplate clatter to the floor and stay there.',
    onFlash: (e) => { e.stun = Math.max(e.stun || 0, 0.6); },
    onDamage(e, n, o, z) {
      if (o && o.last) return n; if (e.down) return 0; if (n < e.hp) return n;
      e.down = N.armour.fall; e.st = 'down'; e.cd = 0.35; if (e.blow) e.blow.cancel(); W.logOnce('ice:armourfall', 'The suit of armour sinks slowly down, still turning to look at you.', 'c-acc'); return e.hp - 1;   // it fights until it's on the floor
    },
    ai(e, z, dt) {
      if (e.stopped) return; if (!e.down && I.fighting && I.fighting(z)) { if (e.blow) e.blow.cancel(); e.st = null; e.cd = 1; e.engaged = false; pose(e, ARM[e.k || 0], 3, 2); return; }   // while she's fighting they keep out of it: nobody can watch two things
      const p = z.player, A = N.armour; settle(e, z); e.cd = Math.max(0, (e.cd == null ? 1 : e.cd) - dt);
      if (e.down) { e.down -= dt; pose(e, e.down < 0.7 ? DOWN : ARM[e.k || 0], 3, 2); if (e.down <= 0) { if (e.key) { G.setFlag('iceBeltKey'); W.log('There\'s a key on its belt.', 'c-good'); } W.damageEnemy(e, 1e6, { src: 'melee', last: true }); return; } if (e.cd <= 0 && here(z, e, A.near + 4)) { e.cd = 9; shove(e, z, 0.6); } return; }
      const on = here(z, e, A.see) && (!e.round || I.inBox({ x: I.X0 + I.WING.x, y: at(2, 0, I.WING.y).y, w: I.WING.w, h: I.WING.h }, p.x, p.y)); e.engaged = on;
      if (!on) { if (e.round) beat(e, z, dt); else if (e.home) walk(e, z, dt, 5, e.home.x, e.home.y); pose(e, ARM[e.k || 0], 3, 2); return; }
      if (e.st === 'push') { if ((e.t -= dt) <= 0) { e.st = 'open'; e.t = A.open; } pose(e, SHOVE, 3, 2); return; }
      if (e.st === 'open') { pose(e, ARM[e.k || 0], 3, 2); if ((e.t -= dt) <= 0) e.st = null; return; }
      pose(e, ARM[e.k || 0], 3, 2); const d = I.far(p.x - e.x, p.y - e.y);
      if (d <= A.near && e.cd <= 0) { shove(e, z, A.tell); return; }
      if (d > 8) walk(e, z, dt, A.speed, p.x, p.y);
    } });
  function shove(e, z, tell) {
    const p = z.player, side = Math.abs(p.x - e.x) >= Math.abs(p.y - e.y) * AS, dx = side ? Math.sign(p.x - e.x) || 1 : 0, dy = side ? 0 : Math.sign(p.y - e.y) || 1;
    const cells = side ? RL.rect(dx > 0 ? e.x + 4 : e.x - 17, e.y - 3, 14, 6) : RL.rect(e.x - 6, dy > 0 ? e.y + 2 : e.y - 9, 13, 7);
    if (!e.down) { e.st = 'push'; e.t = tell + 0.12; } e.cd = N.armour.every;
    e.blow = RL.blow(z, { cells, tell, raw: raw('light'), name: 'a shove', by: e, color: '#c8d8f8', knock: { dx, dy, n: N.armour.push }, onLand() {
      W.fx.add(z, { life: 0.28, layer: 'air', draw(pen, t, k) { for (let i = -2; i <= 2; i++) { const l = 2 + k * 12; pen.put(Math.round(e.x + dx * (3 + l) + (dy ? i * 2 : 0)), Math.round(e.y + dy * (1 + l / AS) + (dx ? i : 0)), dx ? (dx > 0 ? ')' : '(') : '─', fade([232, 240, 255], 1 - k * 0.6)); } } });
    } });
  }
  // the one in the room with no door walks its round
  const ROUND = () => { const o = at(2, I.WING.x, I.WING.y), w = I.WING.w, h = I.WING.h; return [[o.x + 7, o.y + 4], [o.x + w - 8, o.y + 4], [o.x + w - 8, o.y + h - 4], [o.x + 7, o.y + h - 4]]; };
  function beat(e, z, dt) { const r = ROUND(), c = r[e.leg || 0]; if (!walk(e, z, dt, 8, c[0], c[1])) e.leg = ((e.leg || 0) + 1) % 4; }

  // ---------------------------------------------------------------- ice urchins
  const URCHIN = ['\\\\|//', '-(#)-', '//|\\\\'], URCH2 = ['\\\\|//', '=(O)=', '//|\\\\'];
  G.registerEnemy({ id: 'iceurchin', heeds: (e, z, d, sees) => sees && here(z, e, N.urchin.see), dayOk: true, spriteWhole: true, noSting: true, footprint: true, name: 'an ice urchin', glyph: '*', color: '#6aa8f0', hp: hp('light'), atk: 0, def: 4, speed: 0, sight: 0, drops: { fireflies: RL.ffBase('ice', 'creature'), items: [{ id: 'iceclear', chance: 0.3 }] },
    desc: 'An ice urchin, a blue ball of spikes sitting on its ledge.', deathText: 'The urchin rolls off its ledge and breaks.',
    onDeath(e, z) { W.fx.bits(z, e.x, e.y, { n: 26, glyphs: '◆▪.', colors: ['#6aa8f0', '#d8ecff'], speed: 40, life: 0.6, up: 6 }); },
    ai(e, z, dt) {
      const p = z.player, U = N.urchin; e.cd = (e.cd == null ? 0.5 + hash(e.x, e.y, 1) : e.cd) - dt; const on = here(z, e, U.see) && z.los[e.y * z.w + e.x] === 1; e.engaged = on && I.far(p.x - e.x, p.y - e.y) < 30;
      if (!on) { pose(e, URCHIN, 2, 1); e.color = '#6aa8f0'; e.cd = Math.max(e.cd, 0.6); return; }
      const ready = e.cd <= U.tell; pose(e, ready ? URCH2 : URCHIN, 2, 1); const c = ready ? '#ffffff' : '#6aa8f0'; if (c !== e.color) { e.color = c; e._rgb = W.rgb(c); }
      if (e.cd > 0) return; e.cd = U.every; const dx = p.x - e.x, dy = p.y - e.y, side = Math.abs(dx) >= Math.abs(dy) * AS;
      const s = z.projectile({ x: e.x + Math.sign(dx) * (side ? 3 : 0), y: e.y + (side ? 0 : Math.sign(dy) * 2), dx: 0, dy: 0, speed: U.ball, range: 90, scaled: false, fromPlayer: false, by: e, damage: raw('chip') * 0.75 * (e.mul || 1), name: 'a snowball', glyph: 'o', color: '#ffffff', reflect: true, reflectTo: e,
        knock: { dx: side ? Math.sign(dx) : 0, dy: side ? 0 : Math.sign(dy), n: U.push }, onHit() { W.fx.bits(z, p.x, p.y, { n: 12, glyphs: '*.', colors: ['#ffffff'], speed: 22, life: 0.4, up: 3 }); W.logOnce('ice:ball', 'The urchin\'s snowball hits you in the ear and knocks you back a step.', 'c-warn'); }, onReflect: (zz, q) => { q.damage = G.stats().atk * 2; } });
      RL.turnShot(z, s, dx, dy, { yours: false });
    } });

  // ---------------------------------------------------------------- cracked urchins, and what is left when one is beaten
  const CRACK = [['\\ | /', '-{:}-', '/ | \\'], ['/ | \\', '-{:}-', '\\ | /']], TICK = [['.,|,.', '({3})', '\'\'|\'\''], ['.,|,.', '({2})', '\'\'|\'\''], ['.,|,.', '({1})', '\'\'|\'\'']];
  G.registerEnemy({ id: 'icecracked', heeds: (e, z) => here(z, e, N.cracked.see), dayOk: true, spriteWhole: true, noSting: true, footprint: true, name: 'a cracked urchin', glyph: 'o', color: '#d4f0f0', hp: hp('light'), atk: 0, def: 0, speed: 1, sight: 0, drops: { fireflies: RL.ffBase('ice', 'creature') },
    desc: 'This urchin is see-through, it\'s cracked all the way round, and it\'s ticking.', deathText: 'The urchin stops rolling, but it keeps on ticking.',
    onDeath(e, z) { z.spawn({ kind: 'icebomb', id: 'icebomb' + (z.bombN = (z.bombN || 0) + 1), x: e.x, y: e.y }); },
    ai(e, z, dt) {
      const p = z.player, C = N.cracked, on = here(z, e, C.see); e.engaged = on; settle(e, z); e.rT = (e.rT || 0) + (on ? dt : 0); pose(e, CRACK[Math.floor(e.rT * 5) % 2], 2, 1); if (!on) return;
      e.cd = Math.max(0, (e.cd || 0) - dt); const gap = Math.max(Math.abs(p.x - e.x) - 2, (Math.abs(p.y - e.y) - 1)); if (gap <= 1) { if (e.cd <= 0) { e.cd = C.prick; RL.blow(z, { cells: RL.rect(e.x - 4, e.y - 2, 9, 5), tell: 0.5, raw: raw('chip'), name: 'a cracked urchin\'s spikes', by: e, color: '#a8d8e0' }); } } else walk(e, z, dt, C.speed, p.x, p.y);
    } });
  G.registerEntityKind('icebomb', { layer: 3, verb: () => 'kick it', defaults: { solid: true, footprint: true, spriteWhole: true, glyph: 'o', color: '#ffffff', name: 'a ticking urchin', desc: 'A ticking urchin that\'s about to go off. It\'s round, and it\'s sitting on slippery ice.' },
    init(e) { e.t = N.cracked.ticks; },
    onBump(e, z) { const p = z.player; if (e.roll) return; const dx = p.dx, dy = dx ? 0 : p.dy; if (!dx && !dy) return; e.roll = { dx, dy }; e.go = 0; z.float(e.x, e.y - 2, 'tok', '#ffffff', 0.6); },
    onTick(e, dt, z) {
      e.t -= dt; const n = Math.max(0, Math.min(2, 3 - Math.ceil(e.t))); if (e.n !== n) { e.n = n; e.sprite = TICK[n]; e.spriteAnchor = { x: 2, y: 1 }; z.float(e.x, e.y - 2, String(3 - n), '#ffd0c0', 0.7); }
      if (e.roll) for (e.go += dt * N.cracked.kick; e.go >= 1; e.go -= e.roll.dy ? AS : 1) { if (!W.ai.canStep(e, z, e.roll.dx, e.roll.dy)) { e.roll = null; break; } e.x += e.roll.dx; e.y += e.roll.dy; }
      if (e.t <= 0) burst(z, e);
    } });
  function burst(z, e) {
    const C = N.cracked, cells = RL.disc(e.x, e.y, C.wide), L = I.landingNear(z, e.x, e.y, C.wide / 2 + 1), p = z.player; z.remove(e);
    W.fx.wave(z, e.x, e.y, { r: C.wide / 2 + 3, from: 2, t: 0.35, glyphs: '▓▒░', color: '#d8fbff' }); W.fx.bits(z, e.x, e.y, { n: 40, glyphs: '◆▪.\'', colors: ['#ffffff', '#b8f0f0', '#6ac0d0'], speed: 48, life: 0.7, up: 7 }); W.fx.shake(z, 5, 0.25); z.float(e.x, e.y, 'KRSSH', '#e8ffff', 0.8);
    if (!(palace(z) && I.roomAt(p.y) !== I.roomAt(e.y)) && !z.falling && cells.some((c) => c.x === p.x && c.y === p.y)) RL.hurt(z, { raw: raw('medium'), name: 'a bursting urchin', hazard: true, knock: { dx: Math.sign(p.x - e.x), dy: Math.sign(p.y - e.y), n: 1.5 } });
    const set = new Set(cells.map((c) => c.y * z.w + c.x)); for (const o of z.entities.slice()) if (o.kind === 'enemy' && !o.dead && W.spriteCells(o).some((c) => set.has(c.y * z.w + c.x))) { if (o.onBurst) o.onBurst(o, z); else W.damageEnemy(o, G.stats().atk * 2.5, { src: 'spell' }); }
    if (L) I.bringDown(z, L); if (palace(z)) { const thin = new Set([...set].filter((i) => { const q = I.local(i % z.w, Math.floor(i / z.w)); return z.cells[i].thin && I.inBand(z, q.s, q.x, q.y) < 0 && I.far(i % z.w - e.x, Math.floor(i / z.w) - e.y) < C.wide / 2 - 2 * hash(i, 1, 1); })); if (thin.size) I.crack(z, thin, 0.9, I.NUM.hole); }   // it cracks from end to end first, and you have that long to be off it
    console.log('[ice] an urchin goes off at', e.x + ',' + e.y, L ? 'and brings down ' + L.id : '');
  }
  I.burst = burst;

  // ---------------------------------------------------------------- penguins
  const PEN = { r: ['.o> ', '(_) '], l: [' <o.', ' (_)'], rs: ['    ', '=(_o>'], ls: ['     ', '<o_)='], v: ['.o. ', '(_) '] };
  G.registerEntityKind('icepenguin', { layer: 3, verb: () => 'talk', defaults: { solid: false, spriteWhole: true, glyph: 'o', color: '#e8ecf8', name: 'a penguin', desc: 'A penguin that\'s in a race, and seems to be losing.' },
    init(e) { e.t = N.penguin.rest[0] + hash(e.x, e.y, 7) * 3; e.sprite = PEN.r; e.spriteAnchor = { x: 1, y: 1 }; },
    onBump(e) { W.logOnce('ice:pen', 'The penguin looks at your feet and then at its own, and politely says nothing.', 'muted'); },
    onTick(e, dt, z) {
      const p = z.player; if (e.stay) return;
      if (!e.run) {
        if ((e.t -= dt) > 0) return; const ways = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ dx, dy, n: reachSnow(z, e.x, e.y, dx, dy) })).filter((w) => w.n); e.t = 1; if (!ways.length) { hop(e, z); return; }
        const back = e.last && ways.length > 1 ? ways.filter((w) => w.dx !== -e.last.dx || w.dy !== -e.last.dy) : ways, w = back[Math.floor(Math.random() * back.length)] || ways[0]; e.run = w; e.last = w; e.go = 0; e.sprite = w.dx > 0 ? PEN.rs : w.dx < 0 ? PEN.ls : PEN.v; return;
      }
      for (e.go += dt * N.penguin.speed; e.go >= 1; e.go -= e.run.dy ? AS : 1) {
        e.x += e.run.dx; e.y += e.run.dy; e.run.n--;
        // one that hits you while you stand on clear ice sets you off its way
        if (Math.abs(e.x - p.x) <= 2 && Math.abs(e.y - p.y) <= 1 && !z.sliding && z.tileAt(p.x, p.y).slip && !(e.hitT > z.t) && !(I.fighting && I.fighting(z))) { e.hitT = z.t + 3; if (W.slide(z, e.run.dx, e.run.dy)) { z.float(p.x, p.y - 2, 'whump', '#ffffff', 0.7); W.logOnce('ice:whump', 'A penguin slides into the back of your knees, and you go sliding off the way it was going.', 'c-acc'); } }
        if (e.run.n <= 0) { e.sprite = e.run.dx < 0 ? PEN.l : PEN.r; e.run = null; e.t = N.penguin.rest[0] + Math.random() * (N.penguin.rest[1] - N.penguin.rest[0]); return; }
      }
    } });
  // how far to slide that way until snow stops you; 0 if something else would, or if you would go nowhere
  function reachSnow(z, x, y, dx, dy) { let left = false; for (let n = 1; n < 160; n++) { const X = x + dx * n, Y = y + dy * n; if (!z.inside(X, Y) || z.tileSolid(X, Y)) return 0; const t = z.tileAt(X, Y); if (t.rift || (!t.snow && !t.slip)) return 0; if (t.slip) left = true; else if (left) return n + (dx ? 2 : 1); } return 0; }
  function hop(e, z) { const a = Math.random() < 0.5 ? 1 : -1, b = Math.floor(Math.random() * 3) - 1; if (z.tileAt(e.x + a * 2, e.y + b).snow) { e.x += a * 2; e.y += b; e.sprite = a > 0 ? PEN.r : PEN.l; } }

  // ---------------------------------------------------------------- the bolt on the door of the room with no door
  G.registerEntityKind('icebolt', { layer: 2, remember: true, verb: (e) => (G.world.zone.player.x < e.x ? 'draw the bolt' : null), defaults: { solid: true, footprint: true, spriteWhole: true, sprite: ['▒', '▒', '╪', '▒', '▒'], spriteAnchor: { x: 0, y: 2 }, glyph: '╪', color: '#c8d4f0', name: 'a door', desc: 'A door made of ice, with the bolt on the inside.' },
    init(e, z) { return !z.data.bolt; },
    onBump(e, z) { if (z.player.x > e.x) { W.logOnce('ice:bolt', 'The door is bolted on the other side.', 'muted'); return; } z.data.bolt = true; z.remove(e); W.log('The bolt squeals, and the door swings open.', 'c-good'); } });

  // ---------------------------------------------------------------- who is where
  const P = I.PEOPLE, put = (list, enemy, id, x, y, more) => list.push(Object.assign({ kind: 'enemy', enemy, id: 'ice:' + id, x, y }, more)), inRoom = (enemy, id, s, x, y, more) => { const c = at(s, x, y); put(P.tw_ice1, enemy, id, c.x, c.y, more); };
  // the hall: two suits by the stair. The pillars: a cracked one by the hanging landing, a thrower high up. The lights: one suit, out in the dark
  inRoom('icearmour', 'hallA', 4, 34, 22, { k: 0 }); inRoom('icearmour', 'hallB', 4, 116, 22, { k: 1 });
  inRoom('icecracked', 'crackA', 3, 30, 34); inRoom('icecracked', 'crackB', 3, 26, 48); inRoom('iceurchin', 'pillU', 3, 75, 41);
  inRoom('icearmour', 'lightsA', 2, 75, 26, { k: 2 });
  inRoom('iceurchin', 'slideA', 1, 53, 28); inRoom('iceurchin', 'slideB', 1, 97, 28);
  inRoom('icearmour', 'keeper', 2, I.WING.x + 10, I.WING.y + 4, { k: 1, round: true, key: true, unique: true });
  { const c = at(1, 28, 5); P.tw_ice1.push({ kind: 'icepenguin', id: 'ice:penS', x: c.x, y: c.y }); }
  { const c = at(2, -1, 28); P.tw_ice1.push({ kind: 'icebolt', id: 'ice:bolt', x: c.x, y: c.y }); }
  const chest = (list, id, x, y, name, text, ff, items, more) => list.push(Object.assign({ kind: 'chest', id: 'ice:' + id, x, y, glyph: '▣', color: '#cfe8ff', name, text, fireflies: ff, items }, more)), ff = (k) => Math.round(RL.price('ice') * k);
  { const c = at(2, I.WING.x + 22, I.WING.y + 10); chest(P.tw_ice1, 'chestRoom', c.x, c.y, 'an iron-bound chest', 'The key turns in the dripping lock.', ff(0.05), [{ id: 'iceclear', q: 6 }, { id: 'icepearl', q: 1 }], { requires: () => G.flag('iceBeltKey'), lockedText: 'The chest is locked. The key for it must be about the size you\'d hang on a belt.' }); }
  { const c = at(3, 138, 12); chest(P.tw_ice1, 'chestBeam', c.x, c.y, 'a chest on a beam', 'This chest has slid right to the end of the beam and stopped there.', ff(0.03), [{ id: 'iceclear', q: 4 }]); }
  // the store
  put(P.tw_ice3, 'icecracked', 'storeA', 60, 44); put(P.tw_ice3, 'icecracked', 'storeB', 100, 40); put(P.tw_ice3, 'icecracked', 'storeC', 40, 30); put(P.tw_ice3, 'iceurchin', 'storeU', 66, 53);
  // the outside: on the highest ledge, above the last window, the one who got there first
  P.tw_ice4.push({ kind: 'icepenguin', id: 'ice:penTop', x: 38, y: 27, stay: true, name: 'a penguin', desc: 'A penguin sitting with its back to the wall and its feet out over the edge. It moves over to make room for you.' });
  chest(P.tw_ice4, 'chestTop', 32, 27, 'a tin box', 'A tin box with a big dent in the lid, where the penguin has been sitting on it.', ff(0.02), [{ id: 'icepearl', q: 1 }, { id: 'iceclear', q: 2 }]);
  // the glacier: a race on nearly every tongue
  I.glacier.tongues.forEach(([x, y], k) => { if (k % 2 === 0 || k < 3) P.tw_ice.push({ kind: 'icepenguin', id: 'ice:pen' + k, x, y }); });
  P.tw_ice.push({ kind: 'icepenguin', id: 'ice:penBig', x: 230, y: 42 });
  // the queue at the hole
  for (const [k, dx, dy] of [[0, -11, 1], [1, -16, 1], [2, -21, 2]]) I.PEOPLE.tw_ice.push({ kind: 'icepenguin', id: 'ice:queue' + k, x: I.chute.hole.x + dx, y: I.chute.hole.y + dy, stay: true, desc: 'A penguin waiting its turn in the queue. It seems to think that you\'ve pushed in.' });
})();
