// The lich (61): the boss. The drawings and a way to stand them in the room; the fight goes below them.
(function () {
  const W = G.world, L = G.lich, FX = L.fx, fx = W.fx;
  // A crown, a skull in a hood, a robe with nothing much in it. The flame stands on the crown (row 0, column 7)
  const POSE = L.POSE = {
    stand: ['   \\ . ^ . /   ', '   |VVVVVVV|   ', '   /#######\\   ', '  /#( O O )#\\  ', ' /###\\ ^ /###\\ ', '|##/##---##\\##|', '|#/####:####\\#|', ' M |###:###| M ', '   /###:###\\   ', '  /####:####\\  ', ' /#####:#####\\ ', '/__/\\__:__/\\__\\'],
    cast: ['   \\ . ^ . /  W', '   |VVVVVVV| ##', '   /#######\\/#/', '  /#( O O )##/ ', ' /###\\ ^ /##/  ', '|##/##---##|   ', '|#/####:###|   ', ' M |###:###|   ', '   /###:###\\   ', '  /####:####\\  ', ' /#####:#####\\ ', '/__/\\__:__/\\__\\'],
    palm: ['   \\ . ^ . /     ', '   |VVVVVVV|     ', '   /#######\\     ', '  /#( O O )#\\    ', ' /###\\ ^ /####\\_ ', '|##/##---#######E', '|#/####:####--\'  ', ' M |###:###|     ', '   /###:###\\     ', '  /####:####\\    ', ' /#####:#####\\   ', '/__/\\__:__/\\__\\  '],
    stoop: ['      ____     ', '    /######\\   ', '  \\.^./#####\\  ', '  |VVV|######\\ ', ' ( O O )##:###|', '  \\ ^ /###:###|', '   ---/###:###|', '   /##/###:###|', '  /##/####:####\\', ' WW /__/\\_:_/\\__\\'],
    sword: ['  \\.^./      ', '  (O O)      ', '   \\-/       ', '  -#H#-+====>', '   #H#       ', '   / \\       ', '  /   \\      '],
    kneel: ['                 ', '    __...__      ', '  /##H##H##\\__   ', ' /#H####H###(o_o)', '/##/ /##\\   \\.^./', '_\\/_ _\\/_\\___WW  '],
  };
  const OWN = { V: '#ffd870', O: '#ffffff', '(': '#fff4e0', ')': '#fff4e0', '^': '#ffe490', '.': '#ffd870', '-': '#fff4e0', ':': '#e8b860', M: '#fff4e0', W: '#fff4e0', E: '#fff4e0', H: '#fff4e0', '=': '#ffd860', '>': '#fff0b0', '+': '#e0a040' };
  const ROBE = { cloth: '#4a3470', lx: 7, ly: 0, own: OWN, reach: 20, bone: 'MWE' }, BONE = { cloth: '#6a5e70', lx: 4, ly: 0, own: OWN, reach: 12, bone: 'H' };
  L.robe = (e, pose, has) => { e.glyph = '\u00a0';   // or his letter shows on the floor wherever the drawing has a hole
    const small = pose === 'sword' || pose === 'kneel'; L.dress(e, POSE[pose], has, small ? BONE : ROBE); e.spriteAnchor = small ? { x: 4, y: POSE[pose].length - 1 } : { x: 7, y: POSE[pose].length - 1 }; };
  // six shields go round him, close
  const SHIELD = ['▟█▀█▙', '█▌◆▐█', '▝▜█▛▘'];
  L.drawShield = (pen, x, y, cracked) => SHIELD.forEach((r, j) => Array.from(r).forEach((c, i) => pen.put(x - 2 + i, y - 1 + j, cracked && (i + j) % 3 === 0 ? '╱' : c, c === '◆' ? [255, 214, 110] : fx.mix([126, 138, 172], [214, 224, 250], Math.max(0, 1 - Math.hypot(i - 1, j) / 3)), [44, 50, 74])));
  G.registerEntityKind('lichshow', { layer: 3, verb: () => null, defaults: { solid: true, footprint: true, glyph: ' ', color: '#d8c8f0', name: 'the lich' }, init(e) { L.robe(e, e.pose || 'stand', e.has !== false); } });
  // for looking at him: [[x, y, pose, has the flame, shields]]. Used by tools/realm/lich.js
  L.show = (z, list) => list.forEach(([x, y, pose, has, shields]) => {
    z.spawn({ kind: 'lichshow', x, y, pose, has }); const small = pose === 'sword' || pose === 'kneel', top = y - POSE[pose].length;
    if (shields) fx.add(z, { life: 1e9, layer: 'air', draw(pen) { for (let i = 0; i < 6; i++) { const a = z.t * 0.9 + i * Math.PI / 3; L.drawShield(pen, Math.round(x + Math.cos(a) * 15), Math.round(y - 5 + Math.sin(a) * 7.5)); } } });
    if (has) fx.add(z, { life: 1e9, layer: 'air', draw(pen) { FX.flameAt(pen, x - (small ? 0 : 0), top, z.t, small ? 1 : 2); } });
  });

  // ================================================================ THE FIGHT (61, "The lich")
  // One flame. With it nothing hurts him; without it anything does, and he goes to where it is. Stage 1: six shields and two
  // copies. Stage 2 (two thirds): the nine, the drinking. Stage 3 (a quarter): the flame is the only light. Then he crawls.
  // e.act: what he's doing now, { name, t, tick(dt), ... }. Only one at a time; acts end by calling idle().
  const RL = G.realm, AS = W.CELL_ASPECT, F = L.flame, { dist, unit } = L, R0 = L.ROOM, DOES = L.ROOM_DOES;
  const N = L.N = { DRIFT: 6, TELL: 0.95, GAP: [1.3, 2], THROWS: [3, 4], LINE: 44, SINK: 0.3, STOOP: 1.5, FEET: 1.25, NEAR: 12, HAND: 0.9, STAMP: 0.45, SHIELD: 24, SHIELDGAP: 0.35, BLACK: 2.6, RAISE: 6, DRINK: 15, THREAD: 1.7, WINDOW: 5, OWNWINDOW: 2.2, RUN: 18, SPRINT: 21, RALLY: 0.16 };
  const MARK = '#8a52d0';   // his marks are violet: the usual brown is lost on boards and on the wheel
  const TR = (how) => RL.T.raw('lich', how), boss = (z) => z.entities.find((e) => e.enemy === 'lich' && !e.dead) || null, say = (...a) => console.log('[lich]', ...a);
  const inside = (x, y) => L.inRoom(Math.round(x), Math.round(y)), clampIn = (x, y) => { for (let k = 0; k < 40 && !inside(x, y); k++) { x += (R0.x - x) * 0.06; y += (R0.y - y) * 0.06; } return { x: Math.round(x), y: Math.round(y) }; };
  const solidAt = (z, x, y) => z.tileSolid(Math.round(x), Math.round(y), z.player);
  L.preyOf = (z, f) => { const e = boss(z); return e && f.big && !e.down && !e.gone ? e : null; };
  const pose = (e, p) => { if (e.pose === p && e.hasF === L.has(e)) return; e.clipped = -1;   /* drawn whole again: clip() must look at it afresh, and make him solid */  e.pose = p; e.hasF = L.has(e); L.robe(e, p, e.hasF); };
  // e.sink: down into the floor, so the head goes last and lowest. e.burnt: burnt away from the feet up. 0 whole, 1 gone
  const clip = (e) => { const k = e.sink || e.burnt || 0; if (k === (e.clipped || 0)) return; e.clipped = k; e.solid = k < 1; L.robe(e, e.pose, L.has(e)); if (!k) return; const cut = Math.round(e.sprite.length * (1 - k)); if (!cut) { e.sprite = null; e.glyph = '\u00a0'; return; } e.sprite = e.sprite.slice(0, cut); if (e.sink) e.spriteAnchor = { x: e.spriteAnchor.x, y: cut - 1 }; };
  const place = (e, x, y) => { e.fx = x; e.fy = y; e.x = Math.round(x); e.y = Math.round(y); };
  // he floats: anywhere in the room but through pillars, and never on to you
  const glide = (e, z, tx, ty, v, dt) => { const u = unit(tx - e.fx, ty - e.fy), s = Math.min(v * dt, dist({ x: e.fx, y: e.fy }, { x: tx, y: ty })), nx = e.fx + u.x * s, ny = e.fy + u.y * s, p = z.player; if (Math.abs(p.x - nx) < 8 && p.y > ny - 12 && p.y <= ny + 1 && Math.hypot(p.x - nx, p.y - ny) < Math.hypot(p.x - e.fx, p.y - e.fy)) return false; if (solidAt(z, nx, ny)) { if (!solidAt(z, nx, e.fy)) place(e, nx, e.fy); else if (!solidAt(z, e.fx, ny)) place(e, e.fx, ny); return false; } place(e, nx, ny); return true; };
  const idle = (e, wait = 0.3) => { e.act = null; e.wait = wait; };
  const act = (e, name, tick, more) => { e.act = Object.assign({ name, t: 0, tick }, more); };

  G.registerEnemy({ id: 'lich', name: 'the lich', glyph: 'L', color: '#d8c8f0', hp: 1000, atk: 0, def: 0, speed: 1, sight: 200, boss: true, unique: false, dayOk: true, footprint: true, spriteWhole: true, noSting: true, noReel: true, drops: { fireflies: 0 }, desc: 'A robe with a scholar in it, and a crown with a flame in it.',
    ai: (e, z, dt) => { think(e, z, dt); clip(e); },
    onDamage: (e, n, o, z) => struck(e, n, o, z),
    onFlame: (e, f, z) => meets(e, f, z),
  });
  G.registerEnemy({ id: 'lichcopy', name: 'the lich', glyph: 'L', color: '#d8c8f0', hp: 1, atk: 0, def: 0, speed: 1, sight: 200, unique: false, dayOk: true, footprint: true, spriteWhole: true, noSting: true, drops: { fireflies: 0 }, desc: 'Him again, over there.',
    ai: (e, z, dt) => copyThinks(e, z, dt), onDamage: (e, n, o, z) => { pop(e, z); return 0; }, onFlame: (e, f, z) => { if (f.yours) pop(e, z); return false; } });

  // ---------------------------------------------------------------- setting up
  function begin(z) {
    const n = z.player.y < R0.y - 12 ? R0.y : Math.max(R0.y - 16, z.player.y - reach() + 1), e = z.spawn({ kind: 'enemy', enemy: 'lich', id: 'lich', x: R0.x, y: n }); e.fight = RL.fight('lich', e, z); e.hp = e.maxHp = Math.round(RL.T.hp('lich', 'boss') * e.fight.hp); e.mulA = e.fight.atk; e.stage = 1; e.crown = 11; place(e, R0.x, n); e.throws = 0; e.beside = 0; e.next = 1; e.nBlack = 3; e.quiet = 0;
    e.sh = Array.from({ length: 6 }, (_, i) => ({ i, x: e.x, y: e.y, home: true, late: 0 })); e.onHave = (q) => { pose(q, q.stage === 3 ? 'sword' : 'stand'); q.hasF = null; }; e.onLost = () => { e.hasF = null; };
    const f = z.big = F.add(z, { x: e.x, y: e.y, big: true, raw: TR('heavy') * e.mulA, by: e }); F.give(f, e); f.onRest = () => { e.plan = null; }; f.onWall = (ff, x, y) => outWindow(e, ff, x, y, z); pose(e, 'stand');
    // called back, a second time: a third copy (e.more). A third time: their flames shine like his (e.alike)
    e.copies = [-1, 1].concat(e.more ? [0] : []).map((s) => { const c = z.spawn({ kind: 'enemy', enemy: 'lichcopy', id: 'lichcopy' + s, x: R0.x + s * 30, y: s ? R0.y - 12 : R0.y + 15 }); L.robe(c, 'stand', true); place(c, c.x, c.y); c.cd = 2.6 + s * 0.8; return c; });
    z.niches = L.NICHES.map((q) => Object.assign({ full: true }, q)); fx.add(z, { life: 1e9, layer: 'air', still: true, until: () => !z.entities.includes(e), draw: (pen) => drawFight(pen, e, z) }); say('begins', e.maxHp); return e;
  }
  DOES.tw_lich5 = { enter(z) {
    z.def.lightCap = false; z._candle = L.candles(R0).map(() => (RL.dead('lich') && !RL.again('lich') ? 1 : 0)); z._scorch = []; z._broken = {};
    const C = L.candles(R0); fx.add(z, { life: 1e9, still: true, layer: 'air', draw(pen) { C.forEach((c, i) => FX.candle(pen, c.x, c.y, z.t, z._candle[i])); } });
    fx.add(z, { life: 1e9, still: true, layer: 'ground', draw(pen) { for (const s of z._scorch) { const age = z.t - s.t, k = Math.max(0, 1 - age / 2.4); if (k > 0 && s.hot) { const h = fx.soft(z.t * 9 + s.x, s.y * 1.7); pen.put(s.x, s.y, h > 0.6 ? '▓' : h > 0.35 ? '▒' : '^', fx.mix([90, 40, 170], [225, 190, 255], h * k), [20 + 50 * k * h, 8, 34 + 60 * k * h]); } else if ((s.x * 7 + s.y * 3) % 4) pen.put(s.x, s.y, '░', [36, 26, 38], [18, 12, 20]); } } });
    tenth(z); if (RL.standing('lich')) { z._start = z.t; } else leave(z);   // each thing by itself: whichever of them you left behind is still there
  }, frame(z, dt) {
    if (z._start != null) { const C = L.candles(R0), t = z.t - z._start; C.forEach((c, i) => { const d = Math.hypot(c.x - R0.x, (c.y - (R0.y - 16)) * AS) / 56; if (z._candle[i] === 0 && t > 0.5 + d * 1.7) { z._candle[i] = 2; fx.bits(z, c.x, c.y - 1, { n: 4, glyphs: '\'*', colors: ['#d8b8ff'], speed: 9, life: 0.5, up: 6 }); } }); if (t > 0.35 && !z._came) { z._came = true; begin(z); boss(z).wait = 1.9; } if (t > 2.6) z._start = null; }
    look(z, boss(z), dt);
    for (const s of z._scorch) if (s.hot && z.t - s.t < 2.2 && s.x === z.player.x && s.y === z.player.y && !(z._hot > z.t)) { z._hot = z.t + 0.7; RL.hurt(z, { raw: TR('chip') * 0.8, name: 'black fire', hazard: true, heavy: false }); }
    if (z._scorch.length > 900) z._scorch.splice(0, 200);
    L.wheelRoom(z);
  } };
  // The view: both of you, whatever size the window is, and of him his face before his feet; you never leave it. It eases, and lets
  // go when he's dead. z._sees: his face is on the screen. He throws nothing till it is, and comes up nowhere it couldn't be (reach)
  const reach = () => W.VIEW_H - 14;   // rows he can be above you with his eyes still in the picture
  const between = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function look(z, e, dt) {
    const p = z.player, c = z._cam || (z._cam = { x: 0, y: 0 }), V = W.VIEW_W, H = W.VIEW_H, hw = V >> 1, hh = H >> 1, k = Math.min(1, dt * 3.4); let tx = 0, ty = 0;
    if (e) { tx = between((p.x + e.x) / 2, e.x + 10 - hw, e.x - 10 + hw) - p.x; ty = between((p.y + e.y - 5) / 2, e.y + 2 - H + hh, e.y - (e.stage === 3 ? 8 : 13) + hh) - p.y; }
    c.x = between(c.x + (tx - c.x) * k, 8 - hw, hw - 8); c.y = between(c.y + (ty - c.y) * k, 4 - hh, hh - 4);
    if (e) { const [ox, oy] = W.viewFrom(z, p.x, p.y); z._oy = oy; z._sees = e.x - 4 >= ox && e.x + 4 < ox + V && e.y - (e.stage === 3 ? 6 : 10) >= oy && e.y - 5 < oy + H; }
  }
  const burn = (z, cells, hot = true) => { for (const c of cells) if (inside(c.x, c.y) && !solidAt(z, c.x, c.y)) z._scorch.push({ x: c.x, y: c.y, t: z.t, hot }); };

  // ---------------------------------------------------------------- what he takes
  const guarded = (e) => e.stage === 1 && e.sh.length > 0 && e.sh.every((s) => s.home);
  function struck(e, n, o, z) {
    const at = o.at || e;
    if (e.down && e.down.done && !e.ending && z.t - e.down.done > 0.45) { say('the last blow'); const p = z.player, s = Math.sign(e.x - p.x) || 1; for (let i = 0; i < 3; i++) FX.cut(z, e.x + s * (i * 3 - 3), e.y - 3, s, i); fx.wave(z, e.x, e.y - 3, { r: 40, t: 0.6, glyphs: '█▓▒░', color: '#ffe8b0' }); fx.shake(z, 9, 0.5); W.log('You hit the lich, and there\'s nobody in the robe.', 'c-good'); end(e, z); L.after(z, 0.12, () => { e.solid = false; e.sprite = null; e.glyph = '\u00a0'; FX.fold(z, e.x, e.y); fx.bits(z, e.x, e.y - 2, { n: 44, glyphs: ':.\'~', colors: ['#c8c0d8', '#8a8298', '#5a5468'], speed: 20, life: 1.6, up: 5, w: 9, h: 3 }); }); return 0; }
    if (e.down) { fx.bits(z, at.x, at.y, { n: 5, glyphs: '~°', colors: ['#8a8298', '#5a5468'], speed: 8, life: 0.8, up: 5 }); return 0; }   // smoke: there's nothing left of him to hurt
    if (e.gone) return 0;
    if (L.has(e)) { FX.ward(z, at.x, at.y); if (e.stage === 3 && o.src !== 'flash' && !(e.firm > z.t)) knockOut(e, z); return 0; }
    if (guarded(e)) { FX.clang(z, at.x, at.y); if (!(z.t - e.clang < 0.5)) { fx.wave(z, e.x, e.y - 5, { r: 15, t: 0.4, glyphs: '═─·', color: '#d6e0fa', from: 7 }); fx.shake(z, 3, 0.12); z.float(at.x, at.y - 2, 'clang', '#d6e0fa', 0.7); } e.clang = z.t; W.logOnce('lich:clang', 'His shields snap shut in front of him, and ring.', 'muted'); return 0; }
    if (o.src === 'flash') return 0;
    const left = e.hp - n; if (e.stage === 1 && left <= e.maxHp * 2 / 3) stage2(e, z); else if (e.stage === 2 && left <= e.maxHp / 4) stage3(e, z);
    if (left <= 0) { e.hp = 1; goDown(e, z); return 0; } return n;
  }
  // the last of it: a blow sends it right across the floor, and he's nothing till he has it again. It goes to whichever side has the
  // room (never into a wall at his feet); having got it back he holds on to it a moment (e.firm), or blows kept him where he was for ever
  function knockOut(e, z) {
    const p = z.player, a = unit(e.x - p.x || 1, e.y - 2 - p.y), room = (u) => { let n = 0; while (n < 30 && inside(e.x + u.x * n, e.y + u.y * n) && !solidAt(z, e.x + u.x * n, e.y + u.y * n)) n++; return n; };
    const turn = (q) => ({ x: a.x * Math.cos(q) - a.y * AS * Math.sin(q), y: a.x * Math.sin(q) / AS + a.y * Math.cos(q) }), u = [0, 0.5, -0.5, 1, -1, 1.6, -1.6].map(turn).map((q, i) => ({ q, n: Math.min(24, room(q)) - i })).sort((m, n) => n.n - m.n)[0].q;
    F.knock(e.flame, u.x, u.y, 66); e.wait = 0.55; e.act = null; e.line = null; FX.sparks(z, e.x, e.y - 6, 16);
  }
  FX.clang = (z, x, y) => fx.bits(z, x, y, { n: 7, glyphs: '/\\-+', colors: ['#d6e0fa', '#8a96b8', '#ffd66e'], speed: 26, life: 0.35, up: 2 });
  // the flame comes back to him
  function meets(e, f, z) {
    if (!f.yours || e.gone || L.has(e)) return false;
    if (e.down) return false;
    if (e.stage === 1) {
      F.knock(f, -f.ux, -f.uy, 9); f.no = 0.9; FX.sparks(z, f.x, f.y, 26); fx.shake(z, 6, 0.25);
      if (e.sh.length) { const near = e.sh.slice().sort((a, b) => dist(a, f) - dist(b, f)).slice(0, 2); for (const s of near) { e.sh.splice(e.sh.indexOf(s), 1); fx.bits(z, s.x, s.y, { n: 16, glyphs: '▟▙█◆/\\', colors: ['#d6e0fa', '#7e8aac', '#ffd66e'], speed: 40, life: 0.9, up: 9 }); } fx.wave(z, e.x, e.y - 5, { r: 22, t: 0.35, glyphs: '░▒', color: '#d6e0fa' }); say('two shields gone,', e.sh.length, 'left'); if (!e.sh.length) for (const c of e.copies) pop(c, z, true); }
      else W.damageEnemy(e, Math.round(G.stats().atk * 1.5), { src: 'flame' });
      e.act = null; e.wait = 0.15; return true;
    }
    if (e.stage === 2) {   // caught: the hand goes up, the light runs in to him and not out, and it's back in the crown
      F.give(f, e); FX.sparks(z, e.x, e.y - 11, 18); e.next = 0.35; const t0 = z.t; pose(e, 'palm'); act(e, 'caught', () => { if (e.act.t > 0.55) { pose(e, 'stand'); idle(e, 0.1); } });
      fx.add(z, { life: 0.5, layer: 'air', draw(pen, t, k) { for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = 22 * (1 - k) + 2; pen.put(e.x + Math.cos(a) * r, e.y - 9 + Math.sin(a) * r / AS, k < 0.5 ? '•' : '●', fx.mix([110, 60, 190], [240, 220, 255], k)); } } }); z.float(e.x, e.y - 14, 'caught', '#d8b8ff', 0.8);
      W.logOnce('lich:caught', 'He puts up a hand and catches it.', 'c-magic'); say('catches it', t0.toFixed(1)); return true; }
    // the last of it: he hits it back, quicker each time, until one of you misses
    const n = f.bats || 1; if (Math.random() < N.RALLY * (n - 1)) { F.knock(f, f.ux, f.uy, 24); FX.sparks(z, f.x, f.y, 24); W.damageEnemy(e, Math.round(G.stats().atk * (1 + n * 0.5)), { src: 'flame' }); e.wait = 0.4; say('misses it after', n); return true; }
    const p = z.player; e.swing = z.t; F.throwTo(f, p.x - e.x, p.y - e.y + 2, { at: { x: e.x, y: e.y - 2 }, speed: Math.min(105, 62 * (1 + n * 0.13)), from: e, bats: n }); FX.sparks(z, e.x, e.y - 2, 14); fx.shake(z, 2, 0.1); return true;
  }
  // out through a window, whoever threw it: the glass goes, and it drifts round outside and comes in again where it left. He throws
  // at you, so where you stand decides it; what's left of the wait is how bright the hole is (drawFight)
  function outWindow(e, f, x, y, z) {
    const k = L.WINDOWS.findIndex((w) => (w.dx ? Math.abs(x - w.x) < 5 && Math.abs(y - w.y) < 8 : Math.abs(y - w.y) < 4 && Math.abs(x - w.x) < 9)); if (k < 0 || z._broken[k] || e.stage === 3) return false; const w = L.WINDOWS[k];
    z._broken[k] = true; F.drop(f); f.st = 'away'; f.trail = []; f.win = w; f.back = z.t + (f.yours ? N.WINDOW : N.OWNWINDOW); f.x = w.x; f.y = w.y; e.plan = 'window'; e.act = null; fx.shake(z, 7, 0.4); fx.bits(z, w.x - w.dx * 3, w.y - w.dy * 2, { n: 50, glyphs: '/\\▴◣◢\'', colors: ['#f0a468', '#ffd8b0', '#b8c0e0'], speed: 46, life: 1.3, up: 8 });
    for (let j = -8; j <= 8; j++) for (let i = -9; i <= 9; i++) { const X = w.x + (w.dx ? w.dx * Math.abs(i % 4) : i), Y = w.y + (w.dy ? w.dy * Math.abs(j) : j), o = L.room.get(X, Y); if (o && o.k === 'pane') L.lay(z, L.room, X, Y, { g: fx.hash(X, Y, 2) < 0.2 ? '╲' : ' ', b: '#1a1024' }); } z.invalidate(); say('out of window', k); return true;
  }

  // ---------------------------------------------------------------- the stages
  const sheetsOff = (z, q) => { if (!q.full) return; q.full = false; for (let j = -8; j < 0; j++) for (let i = -3; i <= 3; i++) if (Math.abs(i) < 3 && j > -8) L.lay(z, L.room, q.x + i, q.y + j, { k: 'face', g: ' ', c: '#2a2238', b: '#0a0712' }); z.invalidate(); fx.add(z, { life: 0.9, layer: 'air', draw(pen, t, k) { for (let j = 0; j < 5; j++) for (let i = -2; i <= 2; i++) { const y = q.y - 7 + j + k * 7 + (j * k); if (y < q.y + 1) pen.put(q.x + i + Math.round(Math.sin(j + t * 9)), y, '▒', [190, 184, 214], [110, 104, 136]); } } }); };
  function stage2(e, z) { e.stage = 2; say('stage two'); for (const s of e.sh) fx.bits(z, s.x, s.y, { n: 12, glyphs: '▟▙█◆', colors: ['#d6e0fa', '#7e8aac'], speed: 16, life: 0.9, up: 2 }); e.sh = []; for (const c of e.copies) pop(c, z, true); e.nRaise = z.t + 0.6; e.nDrink = z.t + 8; fx.wave(z, e.x, e.y - 5, { r: 60, t: 0.8, glyphs: '░·', color: '#b684ff' }); fx.shake(z, 6, 0.5); }
  function stage3(e, z) {
    e.stage = 3; say('stage three: the lights go out'); for (const d of dead(z)) { d.dead = true; if (L.has(d)) F.knock(d.flame, R0.x - d.x, R0.y - d.y, 20); FX.fold(z, d.x, d.y); z.remove(d); } z._candle = z._candle.map(() => 3); z.def.lightCap = true; z.ambient = 0.05; e.crown = 7; e.hasF = null; e.act = null; e.wait = 0.8; pose(e, 'sword');
    fx.bits(z, e.x, e.y - 5, { n: 60, glyphs: '█▓▒/\\', colors: ['#4a3470', '#2c2048', '#6a4a98'], speed: 30, life: 1.4, up: 6, w: 5, h: 5 }); fx.shake(z, 8, 0.6);
  }
  const dead = (z) => z.entities.filter((q) => q.niche && !q.dead);
  function raise(e, z) {
    const free = z.niches.filter((q) => q.full && !q.going); if (!free.length || dead(z).length >= 3) return; const q = free.sort((a, b) => dist(a, z.player) - dist(b, z.player))[Math.floor(free.length / 2)]; e.nRaise = z.t + N.RAISE; const s = { x: e.x, y: e.y };
    q.going = true; fx.add(z, { life: 0.7, layer: 'ground', draw(pen, t, k) { for (let i = 0; i < 8; i++) { const u = Math.max(0, k - i * 0.025); pen.put(s.x + (q.x - s.x) * u, s.y + (q.y - s.y) * u, i ? '·' : '✦', [214 - i * 12, 170 - i * 12, 255]); } } });
    L.after(z, 0.7, () => { if (!z.entities.includes(e) || e.stage !== 2) return; sheetsOff(z, q); const c = clampIn(q.x, q.y + 4), who = L.FOLK[q.i], d = L.kept(z, c.x, c.y, who, { flame: false, niche: true, fast: 1.8, awake: true, hp: RL.T.hp('lich', 'light'), small: false }); d.niche = true; d.rest = 1.2; d.fast = 1.8; say('raises', who, z.niches.filter((n) => n.full).length, 'left'); });
  }
  function drink(e, z) {
    const d = dead(z).sort((a, b) => b.hp - a.hp)[0]; if (!d) return false; e.nDrink = z.t + N.DRINK; pose(e, L.has(e) ? 'cast' : 'palm');
    const T = { d, k: 0, cut: false }; e.thread = T; act(e, 'drink', (dt) => { T.k = e.act.t / N.THREAD; const p = z.player, a = { x: e.x, y: e.y - 6 }, b = { x: d.x, y: d.y - 2 }, vx = b.x - a.x, vy = (b.y - a.y) * AS, u = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * AS * vy) / (vx * vx + vy * vy || 1))), off = Math.hypot(p.x - a.x - vx * u, (p.y - a.y) * AS - vy * u);
      if (d.dead || (u > 0.08 && u < 0.95 && off < 2.6)) { e.thread = null; if (!d.dead) { FX.sparks(z, p.x, p.y, 24); say('the thread is cut'); } pose(e, 'stand'); return idle(e, 0.8); }
      if (T.k >= 1) { const got = Math.round(d.hp * 0.8); e.hp = Math.min(Math.round(e.maxHp * 0.62), e.hp + got); z.float(e.x, e.y - 12, '+' + got, '#c89cff', 1); if (L.has(d)) F.knock(d.flame, 0, 1, 10); FX.fold(z, d.x, d.y); d.dead = true; z.remove(d); e.thread = null; say('drinks', got); pose(e, 'stand'); idle(e, 0.6); } }); return true;
  }

  // ---------------------------------------------------------------- what he does
  const aim = (e, z) => { const p = z.player; return unit(p.x - e.x, p.y - (e.y - e.crown + 3)); };
  function throwIt(e, z) {
    pose(e, 'cast'); let lock = null; const from = () => ({ x: e.x, y: e.y - 3 });
    act(e, 'throw', () => { const t = e.act.t; if (t > N.TELL - 0.22 && !lock) lock = unit(z.player.x - from().x, z.player.y - from().y); e.line = { u: lock || unit(z.player.x - from().x, z.player.y - from().y), k: t / N.TELL, from: from() }; if (t < N.TELL) return; e.line = null; const f = e.flame; e.throws++; F.throwTo(f, lock.x, lock.y, { at: from(), speed: F.S.THROW, from: e }); e.next = G.rand(...N.GAP); pose(e, 'stand'); idle(e, 0.35); });
  }
  function hand(e, z) {   // you've been beside him too long: his arm is longer than it was
    pose(e, 'palm'); const s = Math.sign(z.player.x - e.x) || 1, cells = RL.disc(e.x, e.y - 3, 34); e.arm = { t: z.t };
    RL.blow(z, { cells, tell: L.has(e) ? 0.9 : 0.6, raw: TR('medium') * e.mulA, name: 'his hand', by: e, color: MARK, knock: 3, group: 'hand', onLand: (zz, how) => { e.arm = null; fx.wave(z, e.x, e.y - 4, { r: 18, t: 0.3, glyphs: '░▒', color: '#c89cff' }); if (how === 'hit') { e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * 0.01)); if (F.yours(z)) F.give(z.big, e); } } }); act(e, 'hand', () => { if (e.act.t > 1) { pose(e, 'stand'); idle(e, 0.5); } });
  }
  // Standing against him while he has the flame: nothing about touching him hurts, but he won't have you there. He lifts a foot and
  // stamps, the boards jump, and you go back the way you came with a ring of black fire between you
  function stamp(e, z) {
    const at = { x: e.x, y: e.y - 1 }, cells = RL.disc(at.x, at.y, 30), tell = 0.62; pose(e, 'cast'); e.stamp = { t: z.t, tell }; say('stamps');
    RL.blow(z, { cells, tell, raw: TR('medium') * e.mulA, name: 'his foot', by: e, color: MARK, knock: 12, from: at, until: () => e.stage === 3 || !!e.down, onLand: () => { e.stamp = null; fx.wave(z, at.x, at.y, { r: 24, t: 0.4, glyphs: '█▓▒', color: '#b684ff' }); fx.shake(z, 8, 0.35); fx.bits(z, at.x, at.y, { n: 34, glyphs: '▬▪▭.', colors: ['#5e4430', '#8a6a4a', '#9a5af0'], speed: 36, life: 0.8, up: 14, w: 8, h: 2 }); burn(z, RL.disc(at.x, at.y, 30).filter((c) => { const r = Math.hypot(c.x - at.x, (c.y - at.y) * AS); return r > 10 && r < 14 && fx.hash(c.x, c.y, 7) < 0.75; })); } });
    act(e, 'stamp', () => { if (e.act.t > tell + 0.35) { e.stamp = null; pose(e, 'stand'); idle(e, 0.15); } });
  }
  function black(e, z) {
    e.nBlack = N.BLACK * (e.stage === 1 ? 1 : 1.3); const p = z.player, at = { x: p.x, y: p.y }, cells = RL.disc(at.x, at.y, 15), s = { x: e.x, y: e.y - 6 };
    fx.add(z, { life: 1, layer: 'air', draw(pen, t, k) { const at2 = (u) => ({ x: s.x + (at.x - s.x) * u, y: s.y + (at.y - s.y) * u - Math.sin(u * Math.PI) * 10 }); for (let i = 7; i >= 0; i--) { const q = at2(Math.max(0, k - i * 0.035)); if (i) pen.put(q.x, q.y, '░▒'[i & 1], [70, 50, 90]); else for (let a = -1; a <= 1; a++) for (let b = -2; b <= 2; b++) if (Math.abs(a) + Math.abs(b) < 3) pen.put(q.x + b, q.y + a, '█', a < 0 ? [70, 40, 110] : [16, 8, 26]); } } });
    RL.blow(z, { cells, tell: 1, raw: TR('medium') * e.mulA, name: 'black fire', by: e, keep: true, color: MARK, onLand: () => { burn(z, cells.filter((c) => fx.hash(c.x, c.y, 5) < 0.8)); fx.wave(z, at.x, at.y, { r: 13, t: 0.35, glyphs: '▓░', color: '#7a4ac0' }); fx.bits(z, at.x, at.y, { n: 26, glyphs: '▪▬.*', colors: ['#5e4430', '#9a5af0', '#2a1c2c'], speed: 34, life: 0.8, up: 10 }); fx.shake(z, 4, 0.2); } });
  }
  function vanish(e, z) {   // from the feet up; and he comes up somewhere else, in flame. The copies in smoke
    e.throws = 0; e.limit = 3 + Math.floor(Math.random() * 2); act(e, 'vanish', () => { const t = e.act.t; e.burnt = Math.min(1, t / 0.5); if (t < 0.55) return; const p = z.player; if (!e.act.moved) { e.act.moved = true; e.gone = true; const spots = [[-44, 0], [44, 0], [0, -15], [0, 17], [-26, -12], [26, -12], [-30, 9], [30, 9]].map(([a, b]) => clampIn(R0.x + a, R0.y + b)).filter((q) => dist(q, p) > 26 && dist(q, p) < 80 && !solidAt(z, q.x, q.y) && p.y - q.y < reach()).sort(() => Math.random() - 0.5); const at = spots[0] || clampIn(R0.x, R0.y - 14); place(e, at.x, at.y); for (const s of e.sh) { s.x = at.x; s.y = at.y - 5; s.home = true; } e.copies.forEach((c, i) => { const q = spots[i + 1]; if (q && !c.off) { fx.bits(z, c.x, c.y - 4, { n: 16, glyphs: '░~', colors: ['#6a6478'], speed: 12, life: 0.8, up: 6 }); place(c, q.x, q.y); } }); fx.bits(z, at.x, at.y - 3, { n: 36, glyphs: '▓▒^\'', colors: ['#9a5af0', '#d8b8ff', '#5a2ab0'], speed: 26, life: 0.7, up: 16, w: 5, h: 3 }); }
      if (t > 1) { e.gone = false; e.burnt = 0; idle(e, 0.5); } else e.burnt = Math.max(0, 1 - (t - 0.6) / 0.4); });
  }
  function line(e, z, to, then) {   // into black fire, and across the floor to where it lies
    pose(e, 'stand'); say('burns a line to', to.x + ',' + to.y); act(e, 'line', (dt) => { const t = e.act.t; if (t < N.SINK) { e.sink = t / N.SINK; return; } e.sink = 1; e.gone = true; const u = unit(to.x - e.fx, to.y - e.fy), left = dist({ x: e.fx, y: e.fy }, to), s = Math.min(left, N.LINE * dt), n = Math.ceil(s); for (let i = 0; i < n; i++) { place(e, e.fx + u.x * s / n, e.fy + u.y * s / n); const r = RL.rect(e.x - 1, e.y - 1, 3, 2); if (!e.act.last || e.act.last !== e.x + ',' + e.y) { e.act.last = e.x + ',' + e.y; burn(z, r.filter((c) => !z._scorch.some((q) => q.x === c.x && q.y === c.y && z.t - q.t < 0.3))); } }
      if (Math.abs(z.player.x - e.x) < 3 && Math.abs(z.player.y - e.y) < 2 && !e.act.hit) { e.act.hit = true; RL.hurt(z, { raw: TR('light') * e.mulA, name: 'the burning line', by: e, knock: 2 }); }
      if (left < 1.5) { e.gone = false; e.sink = 0; fx.bits(z, e.x, e.y - 2, { n: 24, glyphs: '▓^\'', colors: ['#7a4ac0', '#2a1c3c'], speed: 20, life: 0.6, up: 14, w: 4, h: 2 }); then(); } });
  }
  function stoop(e, z, secs) { pose(e, 'stoop'); act(e, 'stoop', () => { const f = z.big; if (e.act.t < secs) return; if (['lie', 'roll'].includes(f.st) && dist(f, e) < 9) { F.give(f, e); e.next = 0.8; pose(e, e.stage === 3 ? 'sword' : 'stand'); } else pose(e, 'stand'); e.plan = null; idle(e, 0.25); }); }
  function callIt(e, z) { pose(e, 'palm'); act(e, 'call', () => { const f = z.big; if (e.act.t < 0.65) return; if (!e.act.sent) { if (['lie', 'roll', 'beetle', 'on'].includes(f.st) && !L.has(e)) { e.act.sent = true; F.call(f, e); say('calls it'); } else return idle(e, 0.2); } if (L.has(e) || f.st !== 'call') { pose(e, 'stand'); e.plan = null; e.next = Math.max(e.next, 0.8); idle(e, 0.3); } }); }

  function shields(e, z, dt) {
    let wait = 0; e.sh.forEach((s, k) => { const a = z.t * 0.9 + s.i * Math.PI / 3, shut = Math.max(0, 1 - (z.t - (e.clang == null ? -9 : e.clang)) / 0.7), ca = Math.cos(a), sa = Math.sin(a), hx = e.x + ca * (15 - 9 * shut), hy = e.y - 5 + sa * (7.5 - 4 * shut), d = dist(s, { x: hx, y: hy }); if (e.gone) { s.home = false; s.late = z.t + 0.75 + k * N.SHIELDGAP; return; } if (s.home) { s.x = hx; s.y = hy; return; } if (z.t < s.late) return; const u = unit(hx - s.x, hy - s.y), v = Math.min(d, N.SHIELD * dt * (d > 40 ? 1.6 : 1)); s.x += u.x * v; s.y += u.y * v; if (d < 2.5) s.home = true; });
  }
  function pop(c, z, forGood) { if (c.off) return; c.off = true; c.back = forGood ? Infinity : z.t + 9; fx.bits(z, c.x, c.y - 5, { n: 24, glyphs: '░~°', colors: ['#6a6478', '#a49cb8'], speed: 16, life: 0.9, up: 6, w: 5, h: 4 }); c.solid = false; c.sprite = null; c.glyph = '\u00a0'; c.at0 = [c.x, c.y]; if (forGood) { c.dead = true; z.remove(c); } }
  function copyThinks(c, z, dt) {
    const e = boss(z), F0 = z.big; if (!e) return pop(c, z, true);
    if (!c.off && !L.has(e) && ((['lie', 'roll'].includes(F0.st) && dist(F0, c) < 17) || (!e.gone && dist(e, c) < 17))) { pop(c, z); c.back = z.t + 4; }   // it's in the way of the real one
    if (c.off) { if (z.t > c.back && dist(c, z.player) > 20) { c.off = false; c.solid = true; L.robe(c, 'stand', true); } return; } c.cd -= dt; if (c.cd > 0.7 || c.cd < 0) c.shown = false; if (c.cd < 0.7 && !c.shown) { c.shown = true; L.robe(c, 'cast', true); } if (c.cd > 0) return; c.cd = G.rand(5, 7.5); L.robe(c, 'stand', true);
    if (e.act && e.act.name === 'throw') { c.cd = 0.6; return; } const p = z.player, q = z.projectile({ x: c.x, y: c.y - 4, dx: Math.sign(p.x - c.x), dy: 0, speed: 44, scaled: false, fromPlayer: false, range: 120, glyph: '♦', color: '#8a78a8', damage: TR('chip') * e.mulA, name: 'a flame with no light in it', by: c, reflect: true }); if (!q.dx) q.dx = 1; RL.turnShot(z, q, p.x - c.x, p.y - c.y + 4, { yours: false });
  }

  function think(e, z, dt) {
    const f = z.big, p = z.player, has = L.has(e), d = dist({ x: e.x, y: e.y - 3 }, p); shields(e, z, dt); if (z.dying) return;
    if (e.down) return crawl(e, z, dt);
    if (f.st === 'away' && z.t > f.back) { const w = f.win; f.x = w.x - w.dx * 3; f.y = w.y - w.dy * 2; const c = clampIn(f.x, f.y); f.x = c.x; f.y = c.y; f.st = 'fly'; F.throwTo(f, -w.dx || 0.01, -w.dy || 0.01, { at: c, speed: 16, far: 6 }); if (dist(c, e) < 16) F.give(f, e); e.plan = null; e.act = null; pose(e, 'stand'); say('it comes back in'); }
    if (e.act) { e.act.t += dt; e.act.tick(dt); return; } if (e.wait > 0) { e.wait -= dt; return; }
    if (e.stage === 3) return last(e, z, dt);
    e.beside = d < 12 ? e.beside + dt : Math.max(0, e.beside - dt * 2); if (e.beside > (has ? N.STAMP : N.HAND)) { e.beside = 0; return has ? stamp(e, z) : hand(e, z); }
    if (e.stage === 2) { if (z.t > e.nRaise) raise(e, z); if (z.t > e.nDrink && e.hp < e.maxHp * 0.5 && drink(e, z)) return; }
    if (has) {
      pose(e, 'stand'); e.next -= dt; if (e.throws >= (e.limit || 3)) return vanish(e, z); if (e.next <= 0 && z._sees) return throwIt(e, z);
      if (p.y - e.y >= reach()) return void glide(e, z, e.fx + Math.sign(p.x - e.x), p.y, 16, dt);   // too far up the room to be seen: he comes down it
      const u = unit(p.x - e.x, p.y - e.y), k = d > 48 ? 1 : d < 26 ? -0.7 : 0, side = Math.sin(z.t * 0.5) > 0 ? 1 : -1; glide(e, z, e.fx + (u.x * k - u.y * AS * side * 0.6) * 9, e.fy + (u.y * k + u.x / AS * side * 0.6) * 9, N.DRIFT, dt); return;
    }
    // it's away. Where is it, and who's by it?
    e.nBlack -= dt; if (e.nBlack <= 0 && d > 14) black(e, z);
    if (f.st === 'away') { const w = f.win, c = clampIn(w.x - w.dx * 7, w.y - w.dy * 5); if (dist(e, c) > 6) return line(e, z, c, () => { pose(e, 'palm'); idle(e, 0.1); }); return pose(e, 'palm'); }
    if (f.st === 'you') { pose(e, 'palm'); glide(e, z, p.x, p.y, 17, dt); if (d < 13) hand(e, z); return; }
    if (f.st === 'on') { const q = f.e; e.held = (e.held || 0) + dt; if (e.held > 4.5) { e.held = 0; callIt(e, z); } return; } e.held = 0;
    if (f.st === 'lie' || f.st === 'beetle') { if (!e.plan) { e.plan = dist(f, p) < N.NEAR ? 'call' : 'go'; }
      if (dist(f, e) < 8 && f.st === 'lie') return stoop(e, z, N.FEET);
      if (e.plan === 'call' || f.st === 'beetle' && dist(f, p) < N.NEAR) return callIt(e, z);
      if (e.stage === 2 && dead(z).some((q) => dist(q, f) < 34) && f.t < 5) return;   // one of his is on the way to it
      const to = { x: Math.round(f.x), y: Math.round(f.y) + 1 }; return line(e, z, clampIn(to.x, to.y), () => { if (f.st === 'beetle' && dist(f, e) < 9) F.puff(f, z); stoop(e, z, N.STOOP); }); }
  }
  // stage three: bones and a sword, and one light
  function last(e, z, dt) {
    const f = z.big, p = z.player, has = L.has(e), d = dist({ x: e.x, y: e.y - 2 }, p); pose(e, 'sword');
    if (!has && ['lie', 'roll', 'beetle'].includes(f.st)) { if (dist(f, e) < 5) { if (f.st === 'beetle') F.puff(f, z); F.give(f, e); e.firm = z.t + 1.1; e.wait = 0.2; } else if (!glide(e, z, f.x, f.y, N.SPRINT, dt) && f.t > 5) F.call(f, e); return; }
    if (!has && f.st !== 'you') return;   // it is in the air between you
    if (has && d > 34 && z._sees && z.t > (e.nThrow || 0)) { e.nThrow = z.t + 5; return throwIt3(e, z); }
    if (d > 11) return glide(e, z, p.x, p.y, N.RUN, dt); cuts(e, z);
  }
  function throwIt3(e, z) { act(e, 'throw', () => { const from = { x: e.x, y: e.y - 3 }, u = unit(z.player.x - from.x, z.player.y - from.y); e.line = { u, k: e.act.t / 0.9, from }; if (e.act.t < 0.9) return; e.line = null; F.throwTo(e.flame, u.x, u.y, { at: from, speed: 66, from: e }); idle(e, 0.2); }); }
  function cuts(e, z) {
    let n = 0, at = 0; act(e, 'cuts', () => { if (e.act.t < at) return; if (n === 3) return idle(e, 1.15); const p = z.player, first = n === 0, tell = first ? 0.62 : 0.42, u = unit(p.x - e.x, p.y - e.y), side = Math.abs(u.x) >= Math.abs(u.y * AS), s = side ? Math.sign(u.x) || 1 : Math.sign(u.y) || 1; if (!first) glide(e, z, p.x, p.y, 7, 1); const cells = side ? RL.rect(s > 0 ? e.x : e.x - 13, e.y - 5, 14, 7) : RL.rect(e.x - 7, s > 0 ? e.y - 1 : e.y - 9, 15, 7); n++; at = e.act.t + tell + 0.08; e.cut = { t: z.t, tell, s: side ? s : 0, v: side ? 0 : s };
      RL.blow(z, { cells, tell, raw: TR('light') * e.mulA, name: 'the gold sword', by: e, color: MARK, heavy: false, until: () => e.stage !== 3 || e.down || !e.act || e.act.name !== 'cuts', onLand: () => FX.cut(z, e.x + (side ? s * 6 : 0), e.y - 2 + (side ? 0 : s * 3), side ? s : 0, n) }); });
  }
  FX.cut = (z, x, y, s, n) => fx.add(z, { life: 0.2, layer: 'air', draw(pen, t, k) { for (let i = 0; i <= 14; i++) { const a = -1.2 + 2.4 * i / 14, u = n & 1 ? a : -a; if (i / 14 > k * 2.2 || i / 14 < k * 1.6 - 0.8) continue; const c = fx.mix([255, 246, 200], [200, 120, 40], k); if (s) pen.put(x + s * (Math.cos(a) * 7 - 2), y + Math.sin(u) * 4, '█', c); else pen.put(x + Math.sin(u) * 8, y + Math.cos(a) * 2, '▀', c); } } });

  // ---------------------------------------------------------------- the end
  function goDown(e, z) {
    const f = z.big; e.down = { t: 0, n: (e.downs = (e.downs || 0) + 1) }; e.act = null; e.line = null; e.thread = null; e.stamp = null; pose(e, 'kneel'); say('goes down', e.downs); if (e.downs > 1) won(e, z); for (const t of (z.rlBlows || []).slice()) t.cancel();
    if (f.st === 'you' || f.st === 'beetle') { F.knock(f, R0.x - f.x || 1, R0.y - f.y, 40); f.no = 1; } if (dist(f, e) < 14 || f.st === 'fly') { F.drop(f); const u = unit(R0.x - e.x || 1, R0.y + 4 - e.y); f.x = e.x + u.x * 4; f.y = e.y + u.y * 4; F.knock(f, u.x, u.y, 58); f.no = 0.8; }
  }
  function crawl(e, z, dt) {
    const f = z.big, D = e.down; D.t += dt; if (e.ending) return; if (D.t < 0.8) return; const lies = ['lie', 'roll', 'you', 'beetle'].includes(f.st), step = (D.t * 1.6) % 1 < 0.55;
    // Down for good: the second time at once; the first if he's kept from it (only the seconds count in which it isn't lying there for
    // him, or somebody is in his way). It has counted already; he kneels there till you hit him (struck), and that is the end of him
    if (D.done) { if (z.t - D.done > 30) end(e, z); return; }
    if (D.n >= 2 || (D.kept || 0) > 3.5 || D.t > 20) { D.done = z.t; pose(e, 'kneel'); won(e, z); W.log('He stops reaching for it. He kneels there and looks at you.', 'c-acc'); say('kneels'); return; }
    if (!lies || f.st === 'you' || f.st === 'beetle') { D.kept = (D.kept || 0) + dt; if (!lies) return; } if (step) { const x = e.fx, y = e.fy; glide(e, z, f.x, f.y + 1, 14, dt); if (e.fx === x && e.fy === y) D.kept = (D.kept || 0) + dt * 1.8; } if (dist(f, e) < 6 && f.st === 'lie') { F.give(f, e); e.down = null; e.hp = Math.round(e.maxHp * 0.2); e.wait = 0.7; e.hasF = null; pose(e, 'sword'); fx.wave(z, e.x, e.y - 3, { r: 30, t: 0.5, glyphs: '░▒', color: '#c89cff' }); say('has it, and stands up'); }
  }
  // It counts from the last blow, whatever happens in the seconds the show takes: you may close the tab, or die of a last bit of fire
  function won(e, z) { if (e.won) return; e.won = z._ending = true; for (const s of z._scorch) s.hot = false; const first = !RL.dead('lich'); RL.beaten('lich', { x: e.x, y: e.y }); if (first) { G.gain(RL.ff('lich', 'boss')); G.give('lichwax', 10); } say('beaten'); }
  function end(e, z) {
    e.ending = true; say('stops'); won(e, z); const f = z.big, at = { x: e.x, y: e.y }; for (let i = 0; i < 5; i++) L.after(z, 0.2 + i * 0.75, () => { fx.bits(z, at.x + (i - 2) * 2, at.y - 2, { n: 22, glyphs: '-,°o\'', colors: ['#efe6d4', '#8a8298', '#6a5e70'], speed: 30, life: 1.1, up: 10 }); fx.shake(z, 3 + i, 0.25); if (i === 4) { e.dead = true; z.remove(e); } });
    L.after(z, 1.4, () => { const s = { x: f.x, y: f.y }; F.out(f, true); fx.add(z, { life: 2.4, layer: 'air', still: true, draw(pen, t, k) { const u = k * k * (3 - 2 * k); FX.flameAt(pen, Math.round(s.x + (R0.x - s.x) * u), Math.round(s.y + (R0.y - s.y) * u - Math.sin(u * Math.PI) * 3), z.t, 2, { gold: k > 0.6 }); } }); });
    L.after(z, 2.4, () => { z.def.lightCap = false; z._candle.forEach((c, i) => L.after(z, i * 0.09, () => { z._candle[i] = 1; })); }); z._dawn = z.t + 2.4;
    L.after(z, 4, () => { z.ambient = z.def.ambient; z._ending = false; leave(z, at); W.log('Twenty candles come up one after another, and they\'re only candles.', 'c-good'); say('dead'); });
  }
  // what he leaves: the flame, gone gold, on a stub in the middle of the wheel; and the crown, where it stopped rolling
  const under = (z, e) => { if (!e.hidden && z.player.x === e.x && z.player.y === e.y) W.kinds.lichleft.onStep(e, z); };   // you were standing there already
  function leave(z, at) {
    after(z); const S0 = { x: 62, y: 45 };
    if (!G.has('lichstick') && !z.find('lich_stick')) { z.spawn({ kind: 'lichleft', id: 'lich_stick', x: S0.x, y: S0.y, item: 'lichstick', name: 'a candlestick', desc: 'A silver candlestick with a handle, standing on the floor where he can\'t have needed it.', sprite: [' \' ', '(|)', '\'-\''], spriteAnchor: { x: 1, y: 2 }, spriteColor: (c) => (c === '\'' ? '#ffd890' : '#d8d4e8') }); under(z, z.find('lich_stick')); }
    if (!G.has('undyingcandle') && !z.find('lich_candle')) { z.spawn({ kind: 'lichleft', id: 'lich_candle', x: R0.x, y: R0.y, item: 'undyingcandle', name: 'a candle', desc: 'A stub of black candle in the middle of the wheel, with a gold flame on it.', light: { radius: 5, color: '#ffd68a', intensity: 1, flicker: 0.1 } }); fx.add(z, { life: 1e9, still: true, layer: 'air', until: () => !z.find('lich_candle'), draw(pen) { pen.put(R0.x, R0.y, '█', [30, 24, 34]); FX.flameAt(pen, R0.x, R0.y - 1, z.t, 1, { gold: true }); } }); under(z, z.find('lich_candle')); }
    if (!G.has('lichcrown') && !z.find('lich_crown')) { const b = clampIn(R0.x + 9, R0.y + 4), a = at || b, e = z.spawn({ kind: 'lichleft', id: 'lich_crown', x: b.x, y: b.y, item: 'lichcrown', name: 'a crown', desc: 'It fell last, and it was a long time lying down.', sprite: ['\\.^./'], spriteAnchor: { x: 2, y: 0 }, spriteColor: () => '#ffd870' }); if (at) { const t0 = z.t; e.hidden = true; fx.add(z, { life: 1.8, layer: 'air', draw(pen, t, k) { const u = 1 - (1 - k) * (1 - k), wob = Math.sin(k * 30) * (1 - k); pen.put(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, k > 0.9 ? '─' : wob > 0.3 ? '(' : wob < -0.3 ? ')' : 'O', [255, 216, 112]); } }); L.after(z, 1.8, () => { e.hidden = false; under(z, e); }); } }
  }
  // under the far window: his lid, and a black wick on it. Light that and he comes back up out of it
  const LID = { x: R0.x - 5, y: L.WINDOWS[0].y + 1 };
  function after(z) {
    if (z.find('lich_lid') || RL.standing('lich')) return;
    z.spawn({ kind: 'thing', id: 'lich_lid', x: LID.x, y: LID.y, solid: true, footprint: true, glyph: '▬', color: '#a8a2bc', sprite: ['.---------.', '|    ¡    |', "'---------'"], spriteAnchor: { x: 0, y: 0 }, spriteColor: (c) => (c === '¡' ? '#c89cff' : null), spriteBg: '#3a3648', name: 'a stone lid', verb: () => 'light the wick', desc: 'The lid of a grave, laid flat under the window. There\'s a black wick standing up out of the middle of it.',
      onBump: () => RL.call('lich', { text: 'A wick as black as a beetle, coming up through a crack in the stone. You can feel through your boots that there\'s something on the other end of it.', label: 'light it', no: 'leave it alone', onCall: (zz) => { const p = zz.player; say('called'); W.goto('tw_lich5', p.x, p.y); W.log('It catches. Then every candle in the room catches off it, and they\'re violet.', 'c-magic'); } }) });
  }
  // the tenth place in the wall: a shelf, and a card on it
  const card = RL.card({ boss: 'lich', torn: 'burnt', text: 'For the Master of the Tower, and all his household.\n\nWritten under it in ink: I do not go out.' });
  const tenth = (z) => L.bit(z, 'lich_card', L.TENTH.x - 3, L.TENTH.y - 1, 7, 1, { does: 'read it', name: 'a shelf', desc: 'There are nine tall places in these walls with somebody in a sheet in each. This would be the tenth. It has a shelf in it instead, and a card.', onBump: () => card.onBump() });
  // the rematch: 71, section 6
  RL.rematch({ boss: 'lich', key: 'lich', zone: 'tw_lich5', name: 'the lich', drops: { armour: 'lichshield', weapon: 'lichgilt', rare: 'lichspark', oneoffs: ['lichball', 'lichthread', 'lichward', 'lichhome'] },
    rounds: { 1: { name: 'a third one of him', setup: (e) => { e.more = true; } }, 2: { name: 'flames you can\'t tell apart', setup: (e) => { e.more = e.alike = true; } } } });
  G.registerEntityKind('lichleft', { layer: 2, verb: () => 'take it', defaults: { solid: false, glyph: '\u00a0', color: '#ffd870' }, onStep(e, z) { if (e.hidden) return; z.remove(e); G.give(e.item); say('taken:', e.item); } });

  // ---------------------------------------------------------------- the pictures that are always there while he is
  function drawFight(pen, e, z) {
    // the copies' flames: the same shape, and they light nothing
    if (e.alike) for (const c of e.copies) if (!c.off && !c.dead) { FX.flameAt(pen, c.x, c.y - 12, z.t + c.x, 2); for (let j = -6; j <= 6; j += 2) for (let i = -12; i <= 12; i += 2) { const k = 1 - Math.hypot(i, j * 1.86) / 13; if (k > 0) pen.glow(c.x + i, c.y - 8 + j, [160, 96, 255], 0.35 * k); } }
    if (!e.alike) for (const c of e.copies) if (!c.off && !c.dead) { const y = c.y - 12; for (const [i, j, g] of [[0, 0, '█'], [-1, 0, '▒'], [1, 0, '▒'], [0, -1, '▓'], [0, -2, '˄']]) pen.put(c.x + i + (j ? Math.round(fx.soft(z.t * 5, j + c.x) - 0.5) : 0), y + j, g, j ? [96, 80, 128] : [140, 124, 170], [44, 34, 60]); }
    // where a copy is about to throw, and the grey flame on its way with a tail to it
    for (const c of e.copies) if (!c.off && !c.dead && c.shown && c.cd > 0 && !(e.act && e.act.name === 'throw')) { const p = z.player, u = unit(p.x - c.x, p.y - c.y + 4), k = 1 - c.cd / 0.7, n = dist(c, p) * Math.min(1, 0.3 + k); for (let i = 4; i < n; i += 2) { const x = Math.round(c.x + u.x * i), y = Math.round(c.y - 4 + u.y * i); if (!inside(x, y)) break; pen.put(x, y, k > 0.6 ? '═' : '-', fx.mix([128, 118, 156], [236, 230, 250], k)); pen.glow(x, y, [150, 144, 176], 0.18 + 0.2 * k); } }
    for (const q of z.projectiles) if (q.name === 'a flame with no light in it') { const T = q.tail || (q.tail = []); if (!T.length || T[0][0] !== q.x || T[0][1] !== q.y) T.unshift([q.x, q.y]); if (T.length > 7) T.pop(); T.forEach(([x, y], i) => { if (i) pen.put(x, y, '▓▒▒░░·'[i - 1] || '·', fx.mix([190, 180, 214], [70, 62, 92], i / 6)); }); for (const [i, j, g] of [[0, 0, '█'], [-1, 0, '▐'], [1, 0, '▌'], [0, -1, '▄']]) pen.put(q.x + i, q.y + j, g, [206, 198, 226]); }
    // down for good, or kept from it: the robe kneeling, and a ring of what light there is, waiting for you
    if (e.down && e.down.done && !e.ending) { const k = (z.t - e.down.done) % 1.1 / 1.1; for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, r = 16 - 6 * k; pen.put(e.x + Math.cos(a) * r, e.y - 2 + Math.sin(a) * r / AS, k > 0.6 ? '•' : '·', fx.mix([90, 66, 130], [255, 232, 176], k)); } for (let j = -9; j <= 9; j++) for (let i = -17; i <= 17; i++) { const r = Math.hypot(i, j * AS) / 18; if (r < 1) pen.glow(e.x + i, e.y - 2 + j, [255, 214, 140], 0.34 * (1 - r)); } }
    // his robe goes up and his foot comes down: the ring runs in under him while he does it
    if (e.stamp) { const k = Math.min(1, (z.t - e.stamp.t) / e.stamp.tell); for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r = 15 * (1 - k * 0.8); pen.put(e.x + Math.cos(a) * r, e.y - 1 + Math.sin(a) * r / AS, k > 0.75 ? '█' : '▒', fx.mix([120, 70, 200], [250, 236, 255], k)); } for (let i = -2; i <= 2; i++) pen.put(e.x + 3 + i, e.y - 1 - Math.round(5 * Math.sin(Math.min(1, k * 1.15) * Math.PI)), '▀', [236, 226, 206]); }
    // the line he'll throw along, from his hand
    if (e.line) { const { u, k, from } = e.line, n = 100; for (let i = 5; i < n; i += 2) { const x = Math.round(from.x + u.x * i), y = Math.round(from.y + u.y * i); if (!inside(x, y)) break; if (i / n > k * 1.6) break; pen.put(x, y, k > 0.76 ? '═' : (i + Math.floor(z.t * 30)) % 6 < 3 ? '·' : '-', fx.mix([120, 70, 200], [250, 235, 255], k)); pen.glow(x, y, [160, 90, 255], 0.25 + 0.3 * k); } }
    if (z.big.st === 'away') { const w = z.big.win, k = 1 - Math.max(0, z.big.back - z.t) / (z.big.yours ? N.WINDOW : N.OWNWINDOW), far = 6 + 30 * k; for (let i = 0; i < far; i++) for (let j = -Math.ceil(3 + i * 0.25); j <= 3 + i * 0.25; j++) { const x = Math.round(w.dx ? w.x - w.dx * i : w.x + j * 1.86), y = Math.round(w.dy ? w.y - w.dy * i / 1.86 : w.y + j); if (inside(x, y)) pen.glow(x, y, [170, 100, 255], (0.18 + 0.5 * k) * (1 - i / far) * (0.8 + 0.2 * fx.soft(z.t * 7, i))); }
      const off = Math.sin(z.t * 2.2) * 5 * (1 - k); FX.flameAt(pen, Math.round(w.x + (w.dy ? off * 1.6 : 0)), Math.round(w.y + (w.dx ? off : 0) + (w.dy < 0 ? -2 : 1)), z.t, k > 0.6 ? 2 : 1); }
    if (e.thread) { const { d, k } = e.thread, a = { x: e.x + 8, y: e.y - 6 }, b = { x: d.x, y: d.y - 2 }, n = Math.max(1, Math.round(dist(a, b))); for (let i = 0; i <= n; i++) { const u = i / n, x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u + Math.sin(u * 9 + z.t * 8) * 0.7; pen.put(x, y, (i - Math.floor(z.t * 30)) % 7 === 0 ? '●' : '~', fx.mix([150, 80, 240], [255, 230, 255], k)); pen.glow(x, y, [160, 90, 255], 0.4); } }
    // the fire he goes into; clip() cuts his drawing off at it
    const gone = e.sink || e.burnt || 0; if (gone > 0) for (let i = -6; i <= 6; i++) pen.put(e.x + i, e.y - (e.sink ? 0 : gone * 10), fx.soft(z.t * 12, i) > 0.5 ? '▓' : '^', [110, 60, 180], [24, 10, 40]);
    if (!(e.gone && e.sink !== 1)) for (const s of e.sh) if (!(s.home && gone > 0.5)) L.drawShield(pen, Math.round(s.x), Math.round(s.y), !s.home);
    if (e.arm) { const p = z.player, k = Math.min(1, (z.t - e.arm.t) / 0.7), a = { x: e.x + (p.x > e.x ? 8 : -8), y: e.y - 5 }; const s = Math.sign(p.x - e.x) || 1, tip = { x: a.x + (p.x - a.x) * k, y: a.y + (p.y - a.y) * k }; for (let i = 0; i <= 20; i++) { const u = i / 20; for (const j of [0, 1]) pen.put(a.x + (tip.x - a.x) * u, a.y + (tip.y - a.y) * u + j, j ? '▀' : '▄', j ? [74, 52, 112] : [126, 96, 178]); } for (const [i, j, g] of [[0, 0, '█'], [1, 0, '█'], [2, -1, '▬'], [3, 0, '▬'], [2, 1, '▬'], [0, 1, '▀']]) pen.put(tip.x + s * i, tip.y + j, g, [255, 244, 224]); }
    if (e.stage === 3 && e.cut && z.t - e.cut.t < e.cut.tell) { const k = (z.t - e.cut.t) / e.cut.tell; for (let i = 0; i < 6; i++) pen.put(e.x - (e.cut.s || 1) * (3 + i * 0.9), e.y - 4 - i * 0.7 * (1 - k), '▬', [255, 230, 130]); }
    if (e.stage === 3 && z.def.lightCap && L.has(e)) for (let j = -8; j <= 4; j++) for (let i = -16; i <= 16; i++) { const r = Math.hypot(i, j * AS) / 18; if (r < 1 && (Math.abs(i) > 4 || j > 2 || j < -5)) pen.glow(e.x + i, e.y - 3 + j, [140, 80, 240], 0.3 * (1 - r)); }
    // without it, in the dark: only his eyes
    if (z.def.lightCap && !L.has(e) && !e.ending && e.sprite) { const k = e.down ? [13, 3] : [3, 1], top = e.y - e.sprite.length + 1, ax = e.x - e.spriteAnchor.x; for (const i of [0, 2]) { pen.put(ax + k[0] + i, top + k[1], 'o', [236, 224, 255]); pen.glow(ax + k[0] + i, top + k[1], [150, 110, 230], 0.6); } }
  }
})();
