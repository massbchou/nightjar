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
  const N = L.N = { DRIFT: 6, TELL: 0.95, GAP: [1.3, 2], PAUSE: 1, HELD: 4.5, KEPT: 5, LINE: 44, SINK: 0.3, STOOP: 1.5, FEET: 1.25, NEAR: 12, HAND: 0.9, STAMP: 0.45, SHIELD: 24, SHIELDGAP: 0.35, BLACK: 2.6, RAISE: 6, DRINK: 15, THREAD: 1.7, WINDOW: 5, OWNWINDOW: 2.2, RUN: 18, SPRINT: 21, RALLY: 0.16 };
  // WHAT HIS REMATCHES HOOK INTO (78 section 3). Each round is L.ROUNDS[n] = { name, setup(e, z) }, in a file of its own (lich-again.js, lich-fall.js,
  // lich-flame.js); setup runs inside RL.fight, before he's set up, and may only fill these lists on e:
  //   e.moves   { name, stages: [1, 2], needs: 'flame' | 'none' | undefined, first, every, can(e, z), go(e, z) }: a thing he does on his turn. `first` and
  //             `every` in seconds; which of several that are due goes first: another(). go() calls act(), or does it at once. light: true: it takes
  //             him under a second and isn't aimed at you alone (the wax, the sceptres), so he may do it without a throw since the last one. It comes out of his room
  //             (the candles, the niches): down the tower (lich-fall.js) each floor has a thing of its own instead, and he does the rest there as here
  //   e.each    (e, z, dt) every frame he's up, whatever he's doing.   e.draws  (pen, e, z), under the rest of the fight's pictures
  //   e.onBegin (e, z) when he's set up, the flame lit and the copies out.   e.onStage  (e, z, stage) as stage 2 or 3 begins
  //   e.onEnd   (e, z) -> seconds: at the last blow; what he leaves is left that much later (lich-fall.js: the ride back up)
  //   e.least   (e) -> health: no blow takes him below that (lich-fall.js: each floor has its mark)
  // L.fight has his own moves and tools for them. e.N: the numbers in N as they are in this fight, grown() with his wins: use it and not N.
  L.ROUNDS = {};
  const GROWN = [0, 5, 10, 20], GROW = { THROWLO: [3, 4, 5, 6], THROWHI: [4, 5, 6, 8], TELL: [0.95, 0.85, 0.8, 0.7], RAISE: [6, 5, 4.5, 4], DRINK: [15, 13, 12, 10], COPIES: [2, 3, 4, 5], PAUSE: [1, 0.75, 0.65, 0.55], STOOP: [1.5, 1, 0.85, 0.7], FEET: [1.25, 0.9, 0.75, 0.6], LINE: [44, 54, 60, 66], HELD: [4.5, 2.5, 2, 1.5], KEPT: [5, 1.6, 1.3, 1], ENOUGH: [0.35, 0.16, 0.13, 0.1] };   // HELD: how long he lets somebody of his carry it. KEPT: in the last stage, how long you can stand between him and it.
  // ENOUGH: called back, in stage 2, how much of his health he lets you take at one go before he calls his flame in, whatever he was about. Without it a kit as good as his fifth
  // rematch asks for took him from two thirds to a quarter in two openings, and what he has learnt by then hadn't time to happen
  const grown = L.grown = (n) => { const o = Object.assign({}, N), i = Math.max(0, GROWN.findIndex((q) => q >= Math.min(20, n))), a = Math.max(0, i - 1), u = i === a ? 0 : (Math.min(20, n) - GROWN[a]) / (GROWN[i] - GROWN[a]); for (const k in GROW) { const v = GROW[k][a] + (GROW[k][i] - GROW[k][a]) * u; o[k] = ['TELL', 'RAISE', 'DRINK', 'PAUSE', 'STOOP', 'FEET', 'HELD', 'KEPT', 'ENOUGH'].includes(k) ? v : Math.floor(v + 1e-9); } return o; };
  // What the rounds' own moves do besides: by his fifth rematch your gear has outgrown his blows (a light one was 19% of a health at the first and 13% by then;
  // kit-model.js --lich), so each of these is a fifth heavier for every win after the first, up to the sixth
  L.heft = (e) => 1 + 0.2 * Math.min(5, Math.max(0, (e.fight ? e.fight.wins : 1) - 1));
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
  // along what's in his way at his full pace, whichever way he was heading; and out of it, if a run along the floor ended inside a pillar
  const glide = (e, z, tx, ty, v, dt) => { const u = unit(tx - e.fx, ty - e.fy), s = Math.min(v * dt, dist({ x: e.fx, y: e.fy }, { x: tx, y: ty })), nx = e.fx + u.x * s, ny = e.fy + u.y * s, p = z.player; if (Math.abs(p.x - nx) < 8 && p.y > ny - 12 && p.y <= ny + 1 && Math.hypot(p.x - nx, p.y - ny) < Math.hypot(p.x - e.fx, p.y - e.fy)) return false; if (solidAt(z, nx, ny) && !solidAt(z, e.fx, e.fy)) { const sx = e.fx + (Math.sign(tx - e.fx) || 1) * s, sy = e.fy + (Math.sign(ty - e.fy) || 1) * s / AS; if (!solidAt(z, sx, e.fy)) place(e, sx, e.fy); else if (!solidAt(z, e.fx, sy)) place(e, e.fx, sy); return false; } place(e, nx, ny); return true; };
  const idle = (e, wait = 0.3) => { e.act = null; e.wait = wait; };
  const act = (e, name, tick, more) => { e.act = Object.assign({ name, t: 0, tick }, more); };

  G.registerEnemy({ id: 'lich', name: 'the lich', glyph: 'L', color: '#d8c8f0', hp: 1000, atk: 0, def: 0, speed: 1, sight: 200, boss: true, unique: false, dayOk: true, footprint: true, spriteWhole: true, noSting: true, noReel: true, drops: { fireflies: 0 }, desc: 'A tall, thin scholar in a robe that\'s far too big for him, with a flame burning in his crown.',
    ai: (e, z, dt) => { think(e, z, dt); clip(e); },
    onDamage: (e, n, o, z) => struck(e, n, o, z),
    onFlame: (e, f, z) => meets(e, f, z),
  });
  G.registerEnemy({ id: 'lichcopy', name: 'the lich', glyph: 'L', color: '#d8c8f0', hp: 1, atk: 0, def: 0, speed: 1, sight: 200, unique: false, dayOk: true, footprint: true, spriteWhole: true, noSting: true, drops: { fireflies: 0 }, desc: 'The lich again, in a different part of the room.',
    ai: (e, z, dt) => copyThinks(e, z, dt), onDamage: (e, n, o, z) => { pop(e, z); return 0; }, onFlame: (e, f, z) => { if (f.yours) pop(e, z); return false; } });

  // ---------------------------------------------------------------- setting up
  // Where he and his copies stand, n of them, him first (at `first`, or anywhere): on floor clear of the pillars, 20 columns or more from you (26 in the first fight) and not so far up
  // the room that you can't see his face, and none of their robes over another's (robes: 1 is just clear of it).
  // Up to three of them keep to the first fight's eight spots while they all fit there; more of them have the whole floor.
  const SPOTS = [[-44, 0], [44, 0], [0, -15], [0, 17], [-26, -12], [26, -12], [-30, 9], [30, 9]].map(([a, b]) => clampIn(R0.x + a, R0.y + b)), FLOOR = []; for (let b = -15; b <= 20; b += 5) for (let a = -60; a <= 60; a += 10) FLOOR.push({ x: R0.x + a, y: R0.y + b });
  const robes = (a, b) => Math.max(Math.abs(a.x - b.x) / 17, Math.abs(a.y - b.y) / 15);
  function places(z, n, first) {
    const p = z.player, ok = (q, near) => inside(q.x - 7, q.y) && inside(q.x + 7, q.y) && !solidAt(z, q.x, q.y) && (n < 4 || !L.PILLARS.some((o) => Math.abs(o.x - q.x) < 11 && q.y > o.y - 5 && q.y < o.y + 14)) && dist(q, p) > near && dist(q, p) < 86 && p.y - q.y < reach(), [few, free] = [SPOTS, FLOOR].map((l) => l.filter((q) => ok(q, n > 3 ? 20 : 26))); let best = [];
    for (let go = 0; go < 60 && best.length < n; go++) {   // one after another, each as far from the rest as there is; begun again from another spot if they don't all fit
      const all = (n < 4 && go < 20 ? few : free).slice().sort(() => Math.random() - 0.5), out = [first || all.filter((q) => dist(q, p) > 26 && dist(q, p) < 80 && dist(q, R0) > 20)[0] || clampIn(R0.x, R0.y - 14)];
      while (out.length < n) { const q = all.map((o) => ({ o, d: Math.min(go < 10 ? 1.8 : 1, ...out.map((r) => robes(o, r))) })).sort((a, b) => b.d - a.d)[0]; if (!q || q.d < 1) break; out.push(q.o); }
      if (out.length > best.length) best = out;
    }
    return best;
  }
  // ANOTHER ROOM OF HIS (the round grave in the far cellars, js/content/far/cellars-rares.js). A zone whose def has `lich` is one he is fought in that isn't this one,
  // and it says itself what this file would otherwise ask of the rematch book or do to the tower: { room: its painting, laid out as his is (inRoom, NICHES, PILLARS and WINDOWS hold there
  // too), stands(z): is he there, fight(e, z): what RL.fight gives, won(e, z): at the last blow, left(z, at): when his ending is over, sheet: [ink, ground] of what falls off a niche }
  const own = (z) => z.def.lich || null, painting = (z) => (own(z) || L).room;
  function begin(z) {
    const n = z.player.y < R0.y - 12 ? R0.y : Math.max(R0.y - 16, z.player.y - reach() + 1), e = z.spawn({ kind: 'enemy', enemy: 'lich', id: 'lich', x: R0.x, y: n }); for (const k of ['moves', 'each', 'draws', 'onBegin', 'onStage']) e[k] = []; e.fight = own(z) ? own(z).fight(e, z) : RL.fight('lich', e, z); e.hp = e.maxHp = Math.round(RL.T.hp('lich', 'boss') * e.fight.hp); e.mulA = e.fight.atk; e.N = grown(e.fight.wins); e.limit = e.N.THROWLO; for (const m of e.moves) m.next = z.t + 2 + (m.first == null ? 4 : m.first); e.stage = 1; e.crown = 11; place(e, R0.x, n); e.throws = 0; e.beside = 0; e.next = 1; e.nBlack = 3; e.quiet = 0;
    e.sh = Array.from({ length: 6 }, (_, i) => ({ i, x: e.x, y: e.y, home: true, late: 0 })); e.onHave = (q) => { pose(q, q.stage === 3 ? 'sword' : 'stand'); q.hasF = null; }; e.onLost = () => { e.hasF = null; };
    const f = z.big = F.add(z, { x: e.x, y: e.y, big: true, raw: TR('heavy') * e.mulA, by: e }); F.give(f, e); f.onRest = () => { e.plan = null; }; f.onWall = (ff, x, y) => outWindow(e, ff, x, y, z); pose(e, 'stand');
    // called back, a second time: a third copy (e.more). A third time: their flames shine like his (e.alike)
    const stand = !e.fight.again ? [{ x: R0.x - 30, y: R0.y - 12 }, { x: R0.x + 30, y: R0.y - 12 }] : places(z, 1 + Math.max(e.more ? 3 : 2, e.N.COPIES), { x: e.x, y: e.y }).slice(1);
    e.copies = stand.map((q, i) => { const s = [-1, 1, 0, -2, 2][i], c = z.spawn({ kind: 'enemy', enemy: 'lichcopy', id: 'lichcopy' + s, x: q.x, y: q.y }); c.home = q; L.robe(c, 'stand', true); place(c, c.x, c.y); c.cd = i > 2 ? 2 + i : 2.6 + s * 0.8; return c; });
    z.niches = L.NICHES.map((q) => Object.assign({ full: true }, q)); fx.add(z, { life: 1e9, layer: 'air', still: true, until: () => !z.entities.includes(e), draw: (pen) => { for (const d of e.draws) d(pen, e, z); drawFight(pen, e, z); } }); for (const f of e.onBegin) f(e, z); say('begins', e.maxHp, e.fight.rounds.join('; ')); return e;
  }
  DOES.tw_lich5 = { enter(z) {
    z.def.lightCap = false; const his = own(z) ? own(z).stands(z) : RL.standing('lich'); z._candle = L.candles(R0).map(() => (his ? 0 : 1)); z._scorch = []; z._broken = {};
    const C = L.candles(R0); fx.add(z, { life: 1e9, still: true, layer: 'air', draw(pen) { C.forEach((c, i) => FX.candle(pen, c.x, c.y, z.t, z._candle[i])); } });
    fx.add(z, { life: 1e9, still: true, layer: 'ground', draw(pen) { for (const s of z._scorch) { const age = z.t - s.t, k = Math.max(0, 1 - age / 2.4); if (k > 0 && s.hot) { const h = fx.soft(z.t * 9 + s.x, s.y * 1.7); pen.put(s.x, s.y, h > 0.6 ? '▓' : h > 0.35 ? '▒' : '^', fx.mix([90, 40, 170], [225, 190, 255], h * k), [20 + 50 * k * h, 8, 34 + 60 * k * h]); } else if ((s.x * 7 + s.y * 3) % 4) pen.put(s.x, s.y, '░', [36, 26, 38], [18, 12, 20]); } } });
    if (!own(z)) tenth(z); if (his) { z._start = z.t; } else leave(z);   // each thing by itself: whichever of them you left behind is still there
  }, frame(z, dt) {
    if (z._start != null) { const C = L.candles(R0), t = z.t - z._start; C.forEach((c, i) => { const d = Math.hypot(c.x - R0.x, (c.y - (R0.y - 16)) * AS) / 56; if (z._candle[i] === 0 && t > 0.5 + d * 1.7) { z._candle[i] = 2; fx.bits(z, c.x, c.y - 1, { n: 4, glyphs: '\'*', colors: ['#d8b8ff'], speed: 9, life: 0.5, up: 6 }); } }); if (t > 0.35 && !z._came) { z._came = true; begin(z); boss(z).wait = 1.9; } if (t > 2.6) z._start = null; }
    look(z, boss(z), dt);
    for (const s of z._scorch) if (s.hot && z.t - s.t < 2.2 && s.x === z.player.x && s.y === z.player.y && !(z._hot > z.t)) { z._hot = z.t + 0.7; RL.hurt(z, { raw: TR('chip') * 0.8, name: 'black fire', hazard: true, heavy: false }); }
    if (z._scorch.length > 900) z._scorch.splice(0, 200);
    if (!own(z)) L.wheelRoom(z);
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
  // a blow that did nothing says so where it landed, as the shields' clang does
  const mute = (e, z, at, word, color) => { if (z.t - (e.muted || -9) < 0.5) return; e.muted = z.t; z.float(at.x, at.y - 2, word, color, 0.7); };
  function struck(e, n, o, z) {
    const at = o.at || e;
    if (e.down && e.down.done && !e.ending && z.t - e.down.done > 0.45) { say('the last blow'); const p = z.player, s = Math.sign(e.x - p.x) || 1; for (let i = 0; i < 3; i++) FX.cut(z, e.x + s * (i * 3 - 3), e.y - 3, s, i); fx.wave(z, e.x, e.y - 3, { r: 40, t: 0.6, glyphs: '█▓▒░', color: '#ffe8b0' }); fx.shake(z, 9, 0.5); W.log('You hit the lich, and his empty robe falls on the floor.', 'c-good'); end(e, z); L.after(z, 0.12, () => { e.solid = false; e.sprite = null; e.glyph = '\u00a0'; FX.fold(z, e.x, e.y); fx.bits(z, e.x, e.y - 2, { n: 44, glyphs: ':.\'~', colors: ['#c8c0d8', '#8a8298', '#5a5468'], speed: 20, life: 1.6, up: 5, w: 9, h: 3 }); }); return 0; }
    if (e.down) { fx.bits(z, at.x, at.y, { n: 5, glyphs: '~°', colors: ['#8a8298', '#5a5468'], speed: 8, life: 0.8, up: 5 }); mute(e, z, at, 'puff', '#b8b0c8'); return 0; }   // smoke: there's nothing left of him to hurt
    if (e.gone) return 0;
    if (e.open && L.has(e) && o.src !== 'flash') return e.open(z, at, o);   // one of his shields is out of the ring (lich-again.js)
    if (L.has(e)) { FX.ward(z, at.x, at.y); mute(e, z, at, 'fsst', '#c89cff'); if (e.stage === 3 && o.src !== 'flash' && !(e.firm > z.t)) knockOut(e, z); return 0; }
    if (guarded(e)) { FX.clang(z, at.x, at.y); if (!(z.t - e.clang < 0.5)) { fx.wave(z, e.x, e.y - 5, { r: 15, t: 0.4, glyphs: '═─·', color: '#d6e0fa', from: 7 }); fx.shake(z, 3, 0.12); z.float(at.x, at.y - 2, 'clang', '#d6e0fa', 0.7); } e.clang = z.t; W.logOnce('lich:clang', 'The lich\'s shields snap shut in front of him, and your blow goes CLANG.', 'muted'); return 0; }
    if (o.src === 'flash') return 0;
    if (e.least) { n = Math.min(n, e.hp - e.least(e)); if (n <= 0) { FX.ward(z, at.x, at.y); return 0; } }
    const left = e.hp - n; if (e.stage === 1 && left <= e.maxHp * 2 / 3) stage2(e, z); else if (e.stage === 2 && left <= e.maxHp / 4) stage3(e, z);
    if (left <= 0) { e.hp = 1; goDown(e, z); return 0; } return n;
  }
  // the last of it: a blow sends it right across the floor, and he's nothing till he has it again. It goes to whichever side has the
  // room (never into a wall at his feet); having got it back he holds on to it a moment (e.firm), or blows kept him where he was for ever
  function knockOut(e, z, speed = 66) {
    const p = z.player, a = unit(e.x - p.x || 1, e.y - 2 - p.y), room = (u) => { let n = 0; while (n < 30 && inside(e.x + u.x * n, e.y + u.y * n) && !solidAt(z, e.x + u.x * n, e.y + u.y * n)) n++; return n; };
    const turn = (q) => ({ x: a.x * Math.cos(q) - a.y * AS * Math.sin(q), y: a.x * Math.sin(q) / AS + a.y * Math.cos(q) }), u = [0, 0.5, -0.5, 1, -1, 1.6, -1.6].map(turn).map((q, i) => ({ q, n: Math.min(24, room(q)) - i })).sort((m, n) => n.n - m.n)[0].q;
    F.knock(e.flame, u.x, u.y, speed); e.wait = 0.55; e.act = null; e.line = null; FX.sparks(z, e.x, e.y - 6, 16);
  }
  FX.clang = (z, x, y) => fx.bits(z, x, y, { n: 7, glyphs: '/\\-+', colors: ['#d6e0fa', '#8a96b8', '#ffd66e'], speed: 26, life: 0.35, up: 2 });
  // the flame comes back to him
  function meets(e, f, z) {
    if (!f.yours || e.gone || (L.has(e) && !(e.onMeet && e.onMeet(e, f, z)))) return false;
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
      W.logOnce('lich:caught', 'The lich puts up a hand and catches the flame.', 'c-magic'); say('catches it', t0.toFixed(1)); return true; }
    // the last of it: he hits it back, quicker each time, until one of you misses
    const n = f.bats || 1; if (Math.random() < N.RALLY * (n - 1)) { F.knock(f, f.ux, f.uy, 24); FX.sparks(z, f.x, f.y, 24); W.damageEnemy(e, Math.round(G.stats().atk * (1 + n * 0.5)), { src: 'flame' }); e.wait = 0.4; say('misses it after', n); return true; }
    const p = z.player; e.swing = z.t; F.throwTo(f, p.x - e.x, p.y - e.y + 2, { at: { x: e.x, y: e.y - 2 }, speed: Math.min(105, 62 * (1 + n * 0.13)), from: e, bats: n }); FX.sparks(z, e.x, e.y - 2, 14); fx.shake(z, 2, 0.1); return true;
  }
  // out through a window, whoever threw it: the glass goes, and it drifts round outside and comes in again where it left. He throws
  // at you, so where you stand decides it; what's left of the wait is how bright the hole is (drawFight)
  function outWindow(e, f, x, y, z) {
    if (z._fall && z._fall.n >= 0) return false;   // down the tower there aren't any
    const k = L.WINDOWS.findIndex((w) => (w.dx ? Math.abs(x - w.x) < 5 && Math.abs(y - w.y) < 8 : Math.abs(y - w.y) < 4 && Math.abs(x - w.x) < 9)); if (k < 0 || z._broken[k] || e.stage === 3) return false; const w = L.WINDOWS[k];
    z._broken[k] = true; F.drop(f); f.st = 'away'; f.trail = []; f.win = w; f.back = z.t + (f.yours ? N.WINDOW : N.OWNWINDOW); f.x = w.x; f.y = w.y; e.plan = 'window'; e.act = null; fx.shake(z, 7, 0.4); fx.bits(z, w.x - w.dx * 3, w.y - w.dy * 2, { n: 50, glyphs: '/\\▴◣◢\'', colors: ['#f0a468', '#ffd8b0', '#b8c0e0'], speed: 46, life: 1.3, up: 8 });
    for (let j = -8; j <= 8; j++) for (let i = -9; i <= 9; i++) { const X = w.x + (w.dx ? w.dx * Math.abs(i % 4) : i), Y = w.y + (w.dy ? w.dy * Math.abs(j) : j), o = painting(z).get(X, Y); if (o && /pane$/.test(o.k)) L.lay(z, painting(z), X, Y, { g: fx.hash(X, Y, 2) < 0.2 ? '╲' : ' ', b: '#1a1024' }); } z.invalidate(); say('out of window', k); return true;
  }

  // ---------------------------------------------------------------- the stages
  const sheetsOff = (z, q) => { if (!q.full) return; q.full = false; for (let j = -8; j < 0; j++) for (let i = -3; i <= 3; i++) if (Math.abs(i) < 3 && j > -8) L.lay(z, painting(z), q.x + i, q.y + j, { g: ' ', c: '#2a2238', b: '#0a0712' }); z.invalidate(); const [ink, ground] = (own(z) || {}).sheet || [[190, 184, 214], [110, 104, 136]]; fx.add(z, { life: 0.9, layer: 'air', draw(pen, t, k) { for (let j = 0; j < 5; j++) for (let i = -2; i <= 2; i++) { const y = q.y - 7 + j + k * 7 + (j * k); if (y < q.y + 1) pen.put(q.x + i + Math.round(Math.sin(j + t * 9)), y, '▒', ink, ground); } } }); };
  function stage2(e, z) { e.stage = 2; for (const f of e.onStage) f(e, z, 2); say('stage two'); for (const s of e.sh) fx.bits(z, s.x, s.y, { n: 12, glyphs: '▟▙█◆', colors: ['#d6e0fa', '#7e8aac'], speed: 16, life: 0.9, up: 2 }); e.sh = []; for (const c of e.copies) pop(c, z, true); e.nRaise = z.t + 0.6; e.nDrink = z.t + 8; fx.wave(z, e.x, e.y - 5, { r: 60, t: 0.8, glyphs: '░·', color: '#b684ff' }); fx.shake(z, 6, 0.5); }
  function stage3(e, z) {
    e.stage = 3; e.sink = e.burnt = 0; for (const f of e.onStage) f(e, z, 3); say('stage three: the lights go out'); for (const d of dead(z)) { d.dead = true; if (L.has(d)) F.knock(d.flame, R0.x - d.x, R0.y - d.y, 20); FX.fold(z, d.x, d.y); z.remove(d); } z._candle = z._candle.map(() => 3); z.def.lightCap = true; z.ambient = 0.05; e.crown = 7; e.hasF = null; e.act = null; e.wait = 0.8; pose(e, 'sword');
    fx.bits(z, e.x, e.y - 5, { n: 60, glyphs: '█▓▒/\\', colors: ['#4a3470', '#2c2048', '#6a4a98'], speed: 30, life: 1.4, up: 6, w: 5, h: 5 }); fx.shake(z, 8, 0.6);
  }
  const dead = (z) => z.entities.filter((q) => q.niche && !q.dead);
  function raise(e, z) {
    const free = z.niches.filter((q) => q.full && !q.going); if (!free.length || dead(z).length >= 3) return; const q = free.sort((a, b) => dist(a, z.player) - dist(b, z.player))[Math.floor(free.length / 2)]; e.nRaise = z.t + e.N.RAISE; const s = { x: e.x, y: e.y };
    q.going = true; fx.add(z, { life: 0.7, layer: 'ground', draw(pen, t, k) { for (let i = 0; i < 8; i++) { const u = Math.max(0, k - i * 0.025); pen.put(s.x + (q.x - s.x) * u, s.y + (q.y - s.y) * u, i ? '·' : '✦', [214 - i * 12, 170 - i * 12, 255]); } } });
    L.after(z, 0.7, () => { if (!z.entities.includes(e) || e.stage !== 2) return; sheetsOff(z, q); const c = clampIn(q.x, q.y + 4), who = L.FOLK[q.i], d = L.kept(z, c.x, c.y, who, { flame: false, niche: true, fast: 1.8, awake: true, hp: RL.T.hp('lich', 'light'), small: false }); d.niche = true; d.rest = 1.2; d.fast = 1.8; say('raises', who, z.niches.filter((n) => n.full).length, 'left'); });
  }
  function drink(e, z) {
    const d = dead(z).sort((a, b) => b.hp - a.hp)[0]; if (!d) return false; e.nDrink = z.t + e.N.DRINK; pose(e, L.has(e) ? 'cast' : 'palm');
    const T = { d, k: 0, cut: false }; e.thread = T; act(e, 'drink', (dt) => { T.k = e.act.t / N.THREAD; const p = z.player, a = { x: e.x, y: e.y - 6 }, b = { x: d.x, y: d.y - 2 }, vx = b.x - a.x, vy = (b.y - a.y) * AS, u = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * AS * vy) / (vx * vx + vy * vy || 1))), off = Math.hypot(p.x - a.x - vx * u, (p.y - a.y) * AS - vy * u);
      if (d.dead || (u > 0.08 && u < 0.95 && off < 2.6)) { e.thread = null; if (!d.dead) { FX.sparks(z, p.x, p.y, 24); say('the thread is cut'); } pose(e, 'stand'); return idle(e, 0.8); }
      if (T.k >= 1) { const got = Math.round(d.hp * 0.8); e.hp = Math.min(Math.round(e.maxHp * 0.62), e.hp + got); z.float(e.x, e.y - 12, '+' + got, '#c89cff', 1); if (L.has(d)) F.knock(d.flame, 0, 1, 10); FX.fold(z, d.x, d.y); d.dead = true; z.remove(d); e.thread = null; say('drinks', got); pose(e, 'stand'); idle(e, 0.6); } }); return true;
  }

  // ---------------------------------------------------------------- what he does
  const aim = (e, z) => { const p = z.player; return unit(p.x - e.x, p.y - (e.y - e.crown + 3)); };
  function throwIt(e, z) {
    pose(e, 'cast'); let lock = null; const from = () => ({ x: e.x, y: e.y - 3 });
    act(e, 'throw', () => { const t = e.act.t; if (t > e.N.TELL - 0.22 && !lock) lock = unit(z.player.x - from().x, z.player.y - from().y); e.line = { u: lock || unit(z.player.x - from().x, z.player.y - from().y), k: t / e.N.TELL, from: from() }; if (t < e.N.TELL) return; e.line = null; const f = e.flame; e.throws++; e.thrown = true; F.throwTo(f, lock.x, lock.y, { at: from(), speed: F.S.THROW, from: e }); e.next = G.rand(...N.GAP) * e.N.PAUSE; pose(e, 'stand'); idle(e, 0.35); });
  }
  function hand(e, z) {   // you've been beside him too long: his arm is longer than it was
    pose(e, 'palm'); const s = Math.sign(z.player.x - e.x) || 1, cells = RL.disc(e.x, e.y - 3, 34); e.arm = { t: z.t };
    RL.blow(z, { cells, tell: L.has(e) ? 0.9 : 0.6, raw: TR('medium') * e.mulA, name: 'his hand', by: e, color: MARK, knock: 3, group: 'hand', onLand: (zz, how) => { e.arm = null; fx.wave(z, e.x, e.y - 4, { r: 18, t: 0.3, glyphs: '░▒', color: '#c89cff' }); if (how === 'hit') { e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * 0.01)); if (F.yours(z)) F.give(F.yours(z), e); } } }); act(e, 'hand', () => { if (e.act.t > 1) { pose(e, 'stand'); idle(e, 0.5); } });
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
    e.throws = 0; e.limit = e.N.THROWLO + Math.floor(Math.random() * (e.N.THROWHI - e.N.THROWLO + 1)); act(e, 'vanish', () => { const t = e.act.t; e.burnt = Math.min(1, t / 0.5); if (t < 0.55) return; const p = z.player; if (!e.act.moved) { e.act.moved = true; e.gone = true; const spots = places(z, 1 + e.copies.length), at = spots[0]; place(e, at.x, at.y); for (const s of e.sh) { s.x = at.x; s.y = at.y - 5; s.home = true; } e.copies.forEach((c, i) => { const q = spots[i + 1]; if (!q) return pop(c, z); c.home = q; if (!c.off) fx.bits(z, c.x, c.y - 4, { n: 16, glyphs: '░~', colors: ['#6a6478'], speed: 12, life: 0.8, up: 6 }); place(c, q.x, q.y); }); fx.bits(z, at.x, at.y - 3, { n: 36, glyphs: '▓▒^\'', colors: ['#9a5af0', '#d8b8ff', '#5a2ab0'], speed: 26, life: 0.7, up: 16, w: 5, h: 3 }); }
      if (t > 1) { e.gone = false; e.burnt = 0; idle(e, 0.5); } else e.burnt = Math.max(0, 1 - (t - 0.6) / 0.4); });
  }
  function line(e, z, to, then) {   // into black fire, and across the floor to where it lies
    pose(e, 'stand'); say('burns a line to', to.x + ',' + to.y); act(e, 'line', (dt) => { const t = e.act.t; if (t < N.SINK) { e.sink = t / N.SINK; return; } e.sink = 1; e.gone = true; const u = unit(to.x - e.fx, to.y - e.fy), left = dist({ x: e.fx, y: e.fy }, to), s = Math.min(left, e.N.LINE * dt), n = Math.ceil(s); for (let i = 0; i < n; i++) { place(e, e.fx + u.x * s / n, e.fy + u.y * s / n); const r = RL.rect(e.x - 1, e.y - 1, 3, 2); if (!e.act.last || e.act.last !== e.x + ',' + e.y) { e.act.last = e.x + ',' + e.y; burn(z, r.filter((c) => !z._scorch.some((q) => q.x === c.x && q.y === c.y && z.t - q.t < 0.3))); } }
      if (Math.abs(z.player.x - e.x) < 3 && Math.abs(z.player.y - e.y) < 2 && !e.act.hit) { e.act.hit = true; RL.hurt(z, { raw: TR('light') * e.mulA, name: 'the burning line', by: e, knock: 2 }); }
      if (left < 1.5) { e.gone = false; e.sink = 0; fx.bits(z, e.x, e.y - 2, { n: 24, glyphs: '▓^\'', colors: ['#7a4ac0', '#2a1c3c'], speed: 20, life: 0.6, up: 14, w: 4, h: 2 }); then(); } });
  }
  function stoop(e, z, secs) { pose(e, 'stoop'); act(e, 'stoop', () => { const f = z.big; if (e.act.t < secs) return; if (['lie', 'roll'].includes(f.st) && dist(f, e) < 9) { F.give(f, e); e.next = 0.8; pose(e, e.stage === 3 ? 'sword' : 'stand'); } else pose(e, 'stand'); e.plan = null; idle(e, 0.25); }); }
  function callIt(e, z) { pose(e, 'palm'); act(e, 'call', () => { const f = z.big; if (e.act.t < 0.65) return; if (!e.act.sent) { if (['lie', 'roll', 'beetle', 'on'].includes(f.st) && !(e.two && f.st === 'beetle') && !L.has(e)) { e.act.sent = true; F.call(f, e); say('calls it'); } else return idle(e, 0.2); } if (L.has(e) || f.st !== 'call') { pose(e, 'stand'); e.plan = null; e.next = Math.max(e.next, 0.8); idle(e, 0.3); } }); }

  function shields(e, z, dt) {
    let wait = 0; e.sh.forEach((s, k) => { const a = z.t * 0.9 + s.i * Math.PI / 3, shut = Math.max(0, 1 - (z.t - (e.clang == null ? -9 : e.clang)) / 0.7), ca = Math.cos(a), sa = Math.sin(a), hx = e.x + ca * (15 - 9 * shut), hy = e.y - 5 + sa * (7.5 - 4 * shut), d = dist(s, { x: hx, y: hy }); if (e.gone) { s.home = false; s.late = z.t + 0.75 + k * N.SHIELDGAP; return; } if (s.home) { s.x = hx; s.y = hy; return; } if (z.t < s.late) return; const u = unit(hx - s.x, hy - s.y), v = Math.min(d, N.SHIELD * dt * (d > 40 ? 1.6 : 1)); s.x += u.x * v; s.y += u.y * v; if (d < 2.5) s.home = true; });
  }
  function pop(c, z, forGood) { if (c.off) { if (forGood && !c.dead) { c.dead = true; c.back = Infinity; z.remove(c); } return; } c.off = true; c.back = forGood ? Infinity : z.t + 9; fx.bits(z, c.x, c.y - 5, { n: 24, glyphs: '░~°', colors: ['#6a6478', '#a49cb8'], speed: 16, life: 0.9, up: 6, w: 5, h: 4 }); c.solid = false; c.sprite = null; c.glyph = '\u00a0'; c.at0 = [c.x, c.y]; if (forGood) { c.dead = true; z.remove(c); } }
  const busy = (e) => !!e.act && ['throw', 'shield'].includes(e.act.name);   // something of his own is on its way to you: his copies hold their fire
  function copyThinks(c, z, dt) {
    const e = boss(z), F0 = z.big; if (!e) return pop(c, z, true);
    if (!c.off && !L.has(e) && ((['lie', 'roll'].includes(F0.st) && dist(F0, c) < 17) || (!e.gone && dist(e, c) < 17))) { pop(c, z); c.back = z.t + 4; }   // it's in the way of the real one
    if (c.off) { if (z.t > c.back && dist(c, z.player) > 20 && !e.copies.some((q) => q !== c && !q.off && robes(q, c) < 0.9)) { c.off = false; c.solid = true; L.robe(c, 'stand', true); } return; } c.cd -= dt; if (c.cd > 0.7 || c.cd < 0) c.shown = false; if (c.cd < 0.7 && !c.shown) { c.shown = true; L.robe(c, 'cast', true); } if (c.cd > 0) return; c.cd = G.rand(5, 7.5) * Math.max(1, e.copies.length / 3);   /* four or five of them throw no more between them than three */ L.robe(c, 'stand', true);
    if (busy(e)) { c.cd = 0.6; return; } const p = z.player, q = z.projectile({ x: c.x, y: c.y - 4, dx: Math.sign(p.x - c.x), dy: 0, speed: 44, scaled: false, fromPlayer: false, range: 120, glyph: '♦', color: '#8a78a8', damage: TR('chip') * e.mulA, name: 'a flame with no light in it', by: c, reflect: true }); if (!q.dx) q.dx = 1; RL.turnShot(z, q, p.x - c.x || 0.01, p.y - c.y + 4, { yours: false });
  }

  // His turn, and one or more of the rounds' own moves are due (they pile up: by the fifth rematch there are seven). First one he hasn't done in this fight yet,
  // then the one that's most overdue for how often it should come. While he has his flame he throws it at least once between two of them, or he'd never let go of it.
  function another(e, z, has) {
    const over = (q) => (q.done ? (z.t - q.last) / (q.every || 9) : 1e6 - q.next), m = e.moves.filter((q) => z.t > q.next && (q.light ? !(z._fall && z._fall.n >= 0) : !has || e.thrown !== false) && (!q.stages || q.stages.includes(e.stage)) && (!q.needs || (q.needs === 'flame') === has) && (!q.can || q.can(e, z))).sort((a, b) => over(b) - over(a))[0];
    if (!m) return false; if (has && !m.light) e.thrown = false; m.last = z.t; m.next = z.t + (m.every || 9); m.done = (m.done || 0) + 1; say('does', m.name, m.done); m.go(e, z); return true;
  }
  const UNSEEN = ['line', 'vanish', 'haul', 'drop'];   // the last two: lich-fall.js
  function think(e, z, dt) {
    const f = z.big, p = z.player, has = L.has(e), d = dist({ x: e.x, y: e.y - 3 }, p); shields(e, z, dt); if (z.dying) return;
    if (e.thread && !(e.act && e.act.name === 'drink')) e.thread = null; if (e.line && !(e.act && e.act.name === 'throw')) e.line = null;   // whatever stopped him, what he was holding goes with it
    // under the floor or burnt away only for as long as what took him there goes on. His flame coming in by a window, or batted back into him, ended a line or
    // a vanish in the middle, and he stayed unseen and unhurt, throwing it, until the next one
    if ((e.gone || e.sink || e.burnt) && !(e.act && UNSEEN.includes(e.act.name))) { e.gone = false; e.sink = e.burnt = 0; fx.bits(z, e.x, e.y - 2, { n: 24, glyphs: '▓^\'', colors: ['#7a4ac0', '#2a1c3c'], speed: 20, life: 0.6, up: 14, w: 4, h: 2 }); say('comes up where he is'); }
    if (e.down) return crawl(e, z, dt);
    for (const q of e.each) q(e, z, dt);
    for (const f of F.list(z)) if (f.st === 'away' && z.t > f.back) { const w = f.win, had = has; f.x = w.x - w.dx * 3; f.y = w.y - w.dy * 2; const c = clampIn(f.x, f.y); f.x = c.x; f.y = c.y; f.st = 'fly'; F.throwTo(f, -w.dx || 0.01, -w.dy || 0.01, { at: c, speed: 16, far: 6 }); if (dist(c, e) < 16) F.give(f, e); if (!had) { e.plan = null; e.act = null; pose(e, 'stand'); } say('it comes back in'); }
    if (has || e.stage !== 2 || e.from == null) e.from = e.hp;
    if (e.fight.again && !e.falling && e.from - e.hp > e.N.ENOUGH * e.maxHp && ['lie', 'roll', 'on', 'beetle'].includes(f.st) && !e.gone && (!e.act || ['stoop', 'drink'].includes(e.act.name))) { e.from = e.hp; say('has had enough'); return callIt(e, z); }
    if (e.act) { e.act.t += dt; e.act.tick(dt); return; } if (e.wait > 0) { e.wait -= dt; return; }
    if (e.stage === 3) return last(e, z, dt);
    const near = has || !e.fight.again ? 12 : 17;   // how far his hand reaches. Called back he uses all of it: from over his head you could cut at his crown and he only stood there
    e.beside = d < near ? e.beside + dt : Math.max(0, e.beside - dt * 2); if (e.beside > (has ? N.STAMP : N.HAND)) { e.beside = 0; return has ? stamp(e, z) : hand(e, z); }
    if (e.stage === 2) { if (z.t > e.nRaise) raise(e, z); if (z.t > e.nDrink && e.hp < e.maxHp * 0.5 && drink(e, z)) return; }
    if (z._sees && another(e, z, has)) return;
    if (has) {
      pose(e, 'stand'); e.next -= dt; if (e.throws >= (e.limit || 3)) return vanish(e, z); if (e.next <= 0 && z._sees) return throwIt(e, z);
      if (e.path && e.stage === 1) return void e.path(e, z, dt);   // another way to walk about (lich-again.js)
      if (p.y - e.y >= reach()) return void glide(e, z, e.fx + Math.sign(p.x - e.x), p.y, 16, dt);   // too far up the room to be seen: he comes down it
      const u = unit(p.x - e.x, p.y - e.y), k = d > 48 ? 1 : d < 26 ? -0.7 : 0, side = Math.sin(z.t * 0.5) > 0 ? 1 : -1; glide(e, z, e.fx + (u.x * k - u.y * AS * side * 0.6) * 9, e.fy + (u.y * k + u.x / AS * side * 0.6) * 9, N.DRIFT, dt); return;
    }
    // it's away. Where is it, and who's by it?
    e.nBlack -= dt; if (e.nBlack <= 0 && d > 14) black(e, z);
    if (f.st === 'away') { const w = f.win, c = clampIn(w.x - w.dx * 7, w.y - w.dy * 5); if (dist(e, c) > 6) return line(e, z, c, () => { pose(e, 'palm'); idle(e, 0.1); }); return pose(e, 'palm'); }
    if (f.st === 'you') { pose(e, 'palm'); glide(e, z, p.x, p.y, 17, dt); if (d < (e.fight.again ? near : 13)) hand(e, z); return; }
    if (f.st === 'on') { const q = f.e; e.held = (e.held || 0) + dt; if (e.held > e.N.HELD) { e.held = 0; callIt(e, z); } return; } e.held = 0;
    if (f.st === 'lie' || f.st === 'beetle') { if (!e.plan) { e.plan = dist(f, p) < N.NEAR ? 'call' : 'go'; }
      if (dist(f, e) < 8 && f.st === 'lie') return stoop(e, z, e.N.FEET);
      if (!(e.two && f.st === 'beetle') && (e.plan === 'call' || f.st === 'beetle' && dist(f, p) < N.NEAR)) return callIt(e, z);
      if (e.stage === 2 && dead(z).some((q) => dist(q, f) < 34) && f.t < 5) return;   // one of his is on the way to it
      const to = { x: Math.round(f.x), y: Math.round(f.y) + 1 }; return line(e, z, clampIn(to.x, to.y), () => { if (f.st === 'beetle' && dist(f, e) < 9) F.puff(f, z); stoop(e, z, e.N.STOOP); }); }
  }
  // stage three: bones and a sword, and one light
  function last(e, z, dt) {
    const f = z.big, p = z.player, has = L.has(e), d = dist({ x: e.x, y: e.y - 2 }, p); pose(e, 'sword');
    if (!has && ['lie', 'roll', 'beetle'].includes(f.st)) { if (dist(f, e) < 5) { if (f.st === 'beetle') F.puff(f, z); F.give(f, e); e.firm = z.t + 1.1; e.wait = 0.2; } else if (!glide(e, z, f.x, f.y, N.SPRINT, dt) && f.t > e.N.KEPT) F.call(f, e); return; }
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
    if (e.onDown) e.onDown(e, z);
    const f = z.big; e.down = { t: 0, n: (e.downs = (e.downs || 0) + 1) }; e.act = null; e.line = null; e.thread = null; e.stamp = null; pose(e, 'kneel'); say('goes down', e.downs); if (e.downs > 1) won(e, z); for (const t of (z.rlBlows || []).slice()) t.cancel();
    if (f.st === 'you' || f.st === 'beetle') { F.knock(f, R0.x - f.x || 1, R0.y - f.y, 40); f.no = 1; } if (dist(f, e) < 14 || f.st === 'fly') { F.drop(f); const u = unit(R0.x - e.x || 1, R0.y + 4 - e.y); f.x = e.x + u.x * 4; f.y = e.y + u.y * 4; F.knock(f, u.x, u.y, 58); f.no = 0.8; }
  }
  function crawl(e, z, dt) {
    const f = z.big, D = e.down; D.t += dt; if (e.ending) return; if (D.t < 0.8) return; const lies = ['lie', 'roll', 'you', 'beetle'].includes(f.st), step = (D.t * 1.6) % 1 < 0.55;
    // Down for good: the second time at once; the first if he's kept from it (only the seconds count in which it isn't lying there for
    // him, or somebody is in his way). It has counted already; he kneels there till you hit him (struck), and that is the end of him
    if (D.done) { if (z.t - D.done > 30) end(e, z); return; }
    if (D.n >= 2 || (D.kept || 0) > 3.5 || D.t > 20) { D.done = z.t; pose(e, 'kneel'); won(e, z); W.log('The lich stops reaching for the flame, and kneels there looking at you.', 'c-acc'); say('kneels'); return; }
    if (!lies || f.st === 'you' || f.st === 'beetle') { D.kept = (D.kept || 0) + dt; if (!lies) return; } if (step) { const x = e.fx, y = e.fy; glide(e, z, f.x, f.y + 1, 14, dt); if (e.fx === x && e.fy === y) D.kept = (D.kept || 0) + dt * 1.8; } if (dist(f, e) < 6 && f.st === 'lie') { F.give(f, e); e.down = null; e.hp = Math.round(e.maxHp * 0.2); e.wait = 0.7; e.hasF = null; pose(e, 'sword'); fx.wave(z, e.x, e.y - 3, { r: 30, t: 0.5, glyphs: '░▒', color: '#c89cff' }); say('has it, and stands up'); }
  }
  // It counts from the last blow, whatever happens in the seconds the show takes: you may close the tab, or die of a last bit of fire
  function won(e, z) { if (e.won) return; e.won = z._ending = true; for (const s of z._scorch) s.hot = false; if (own(z)) { own(z).won(e, z); say('beaten'); return; } const first = !RL.dead('lich'); RL.beaten('lich', { x: e.x, y: e.y }); if (first) { e.left = RL.ff('lich', 'boss'); G.gain(e.left); G.give('lichwax', 10); } say('beaten'); }
  function end(e, z) {
    e.ending = true; say('stops'); won(e, z); const f = z.big, at = { x: e.x, y: e.y }; for (let i = 0; i < 5; i++) L.after(z, 0.2 + i * 0.75, () => { fx.bits(z, at.x + (i - 2) * 2, at.y - 2, { n: 22, glyphs: '-,°o\'', colors: ['#efe6d4', '#8a8298', '#6a5e70'], speed: 30, life: 1.1, up: 10 }); fx.shake(z, 3 + i, 0.25); if (i === 4) { e.dead = true; z.remove(e); } });
    L.after(z, 1.4, () => { const s = { x: f.x, y: f.y }; F.out(f, true); fx.add(z, { life: 2.4, layer: 'air', still: true, draw(pen, t, k) { const u = k * k * (3 - 2 * k); FX.flameAt(pen, Math.round(s.x + (R0.x - s.x) * u), Math.round(s.y + (R0.y - s.y) * u - Math.sin(u * Math.PI) * 3), z.t, 2, { gold: k > 0.6 }); } }); });
    L.after(z, 2.4, () => { z.def.lightCap = false; z._candle.forEach((c, i) => L.after(z, i * 0.09, () => { z._candle[i] = 1; })); }); z._dawn = z.t + 2.4;
    L.after(z, 4, () => W.log('The twenty candles light up again one after another, and they burn plain gold.', 'c-good'));
    L.after(z, 4 + (e.onEnd ? e.onEnd(e, z) : 0), () => { z.ambient = z.def.ambient; z._ending = false; leave(z, at); if (e.left) W.log('The lich left you ' + G.fmt(e.left) + ' fireflies and ten lumps of grave wax.' + (L.mem().wheel ? '' : ' There\'s a wheel for candles by the white tree at the bottom of the tower, and that would be enough to start it.'), 'c-ff'); if (e.left) RL.sayGain('lich'); say('dead'); });
  }
  // what he leaves: the flame, gone gold, on a stub in the middle of the wheel; and the crown, where it stopped rolling
  const under = (z, e) => { if (!e.hidden && z.player.x === e.x && z.player.y === e.y) W.kinds.lichleft.onStep(e, z); };   // you were standing there already
  function leave(z, at) {
    if (own(z)) return own(z).left(z, at); after(z); const S0 = { x: 62, y: 45 };
    if (!G.has('lichstick') && !z.find('lich_stick')) { z.spawn({ kind: 'lichleft', id: 'lich_stick', x: S0.x, y: S0.y, item: 'lichstick', name: 'a candlestick', desc: 'A silver candlestick with a handle, standing on the floor.', sprite: [' \' ', '(|)', '\'-\''], spriteAnchor: { x: 1, y: 2 }, spriteColor: (c) => (c === '\'' ? '#ffd890' : '#d8d4e8') }); under(z, z.find('lich_stick')); }
    if (!G.has('undyingcandle') && !z.find('lich_candle')) { z.spawn({ kind: 'lichleft', id: 'lich_candle', x: R0.x, y: R0.y, item: 'undyingcandle', name: 'a candle', desc: 'A stub of black candle in the middle of the wheel, with a gold flame on it.', light: { radius: 5, color: '#ffd68a', intensity: 1, flicker: 0.1 } }); fx.add(z, { life: 1e9, still: true, layer: 'air', until: () => !z.find('lich_candle'), draw(pen) { pen.put(R0.x, R0.y, '█', [30, 24, 34]); FX.flameAt(pen, R0.x, R0.y - 1, z.t, 1, { gold: true }); } }); under(z, z.find('lich_candle')); }
    if (!G.has('lichcrown') && !z.find('lich_crown')) { const b = clampIn(R0.x + 9, R0.y + 4), a = at || b, e = z.spawn({ kind: 'lichleft', id: 'lich_crown', x: b.x, y: b.y, item: 'lichcrown', name: 'a crown', desc: 'The lich\'s crown, lying on the floor where it stopped rolling.', sprite: ['\\.^./'], spriteAnchor: { x: 2, y: 0 }, spriteColor: () => '#ffd870' }); if (at) { const t0 = z.t; e.hidden = true; fx.add(z, { life: 1.8, layer: 'air', draw(pen, t, k) { const u = 1 - (1 - k) * (1 - k), wob = Math.sin(k * 30) * (1 - k); pen.put(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, k > 0.9 ? '─' : wob > 0.3 ? '(' : wob < -0.3 ? ')' : 'O', [255, 216, 112]); } }); L.after(z, 1.8, () => { e.hidden = false; under(z, e); }); } }
  }
  // where his own candle stood: what is left of it, and the great one you pour him, which calls him back (lich-candle.js)
  const after = (z) => { if (!RL.standing('lich')) L.greatCandle(z); };
  // the tenth place in the wall: a shelf, and a card on it
  const card = RL.card({ boss: 'lich', torn: 'burnt', text: 'For the Master of the Tower, and all his household.\n\nWritten under it in ink: I do not go out.' });
  const tenth = (z) => L.bit(z, 'lich_card', L.TENTH.x - 3, L.TENTH.y - 1, 7, 1, { does: 'read it', name: 'a shelf', desc: 'A shelf with a card on it. There are nine tall niches in these walls with a sheeted figure in each, and this is where the tenth would be.', onBump: () => card.onBump() });
  // the rematch: 71, section 6
  RL.rematch({ boss: 'lich', key: 'lich', zone: 'tw_lich5', name: 'the lich', again: { at: 'lich_great', how: 'Build up the great candle in the lich\'s room at the top of the tower, and light it.' },
    // pouring the candle unlocks it; a call takes wax and linen besides (5 and 2, and one more for every win); every win is 1% on all income (71, `unlock`, `takes`, `knob`)
    unlock: { share: 0.6, items: { lichwax: 20 }, how: 'Pour the lich a new candle, in the iron dish in his room at the top of the tower.', free: 'Light the great candle in the lich\'s room at the top of the tower.' }, takes: (n) => ({ lichwax: Math.min(20, 5 + n), lichlinen: Math.min(12, 2 + n) }), knob: 'lichWin',
    from: 'The servants lower down in the tower drop', leaves: 'He leaves', twice: 'That\'s your second one, so you can use it twice between rests.', more: (n) => L.candle.leaves(n), moreOut: ['lichwick'],
    drops: { armour: 'lichshield', weapon: 'lichgilt', rare: 'lichspark', oneoffs: ['lichball', 'lichthread', 'lichward', 'lichhome', 'lichsheet', 'lichchair'], twice: ['lichball', 'lichthread', 'lichward', 'lichhome'] },
    rounds: L.ROUNDS });
  G.registerEntityKind('lichleft', { layer: 2, verb: () => 'take it', defaults: { solid: false, glyph: '\u00a0', color: '#ffd870' }, onStep(e, z) { if (e.hidden) return; z.remove(e); G.give(e.item); say('taken:', e.item); } });

  L.fight = { N, MARK, TR, boss, say, inside, clampIn, solidAt, pose, place, glide, idle, act, burn, reach, guarded, knockOut, line, stoop, callIt, throwIt, stamp, hand, black, vanish, pop, dead, raise, sheetsOff, leave, after, begin, won, end };

  // ---------------------------------------------------------------- the pictures that are always there while he is
  function drawFight(pen, e, z) {
    // the copies' flames: the same shape, and they light nothing
    // as many as he has and at the same side of the head, or his splitting (lich-flame.js) would point him out
    const his = F.list(z).filter((f) => f.big && f.st === 'on' && f.e === e).map((f) => Math.round(f.side || 0));
    if (e.alike) for (const c of e.copies) if (!c.off && !c.dead) for (const q of his.length ? his : [0]) { FX.flameAt(pen, c.x + q, c.y - 12, z.t + c.x + q, 2); for (let j = -6; j <= 6; j += 2) for (let i = -12; i <= 12; i += 2) { const k = 1 - Math.hypot(i, j * 1.86) / 13; if (k > 0) pen.glow(c.x + q + i, c.y - 8 + j, [160, 96, 255], 0.35 * k); } }
    if (!e.alike) for (const c of e.copies) if (!c.off && !c.dead) { const y = c.y - 12; for (const [i, j, g] of [[0, 0, '█'], [-1, 0, '▒'], [1, 0, '▒'], [0, -1, '▓'], [0, -2, '˄']]) pen.put(c.x + i + (j ? Math.round(fx.soft(z.t * 5, j + c.x) - 0.5) : 0), y + j, g, j ? [96, 80, 128] : [140, 124, 170], [44, 34, 60]); }
    // where a copy is about to throw, and the grey flame on its way with a tail to it
    for (const c of e.copies) if (!c.off && !c.dead && c.shown && c.cd > 0 && !busy(e)) { const p = z.player, u = unit(p.x - c.x, p.y - c.y + 4), k = 1 - c.cd / 0.7, n = dist(c, p) * Math.min(1, 0.3 + k); for (let i = 4; i < n; i += 2) { const x = Math.round(c.x + u.x * i), y = Math.round(c.y - 4 + u.y * i); if (!inside(x, y)) break; pen.put(x, y, k > 0.6 ? '═' : '-', fx.mix([128, 118, 156], [236, 230, 250], k)); pen.glow(x, y, [150, 144, 176], 0.18 + 0.2 * k); } }
    for (const q of z.projectiles) if (q.name === 'a flame with no light in it') { const T = q.tail || (q.tail = []); if (!T.length || T[0][0] !== q.x || T[0][1] !== q.y) T.unshift([q.x, q.y]); if (T.length > 7) T.pop(); T.forEach(([x, y], i) => { if (i) pen.put(x, y, '▓▒▒░░·'[i - 1] || '·', fx.mix([190, 180, 214], [70, 62, 92], i / 6)); }); for (const [i, j, g] of [[0, 0, '█'], [-1, 0, '▐'], [1, 0, '▌'], [0, -1, '▄']]) pen.put(q.x + i, q.y + j, g, [206, 198, 226]); }
    // down for good, or kept from it: the robe kneeling, and a ring of what light there is, waiting for you
    if (e.down && e.down.done && !e.ending) { const k = (z.t - e.down.done) % 1.1 / 1.1; for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, r = 16 - 6 * k; pen.put(e.x + Math.cos(a) * r, e.y - 2 + Math.sin(a) * r / AS, k > 0.6 ? '•' : '·', fx.mix([90, 66, 130], [255, 232, 176], k)); } for (let j = -9; j <= 9; j++) for (let i = -17; i <= 17; i++) { const r = Math.hypot(i, j * AS) / 18; if (r < 1) pen.glow(e.x + i, e.y - 2 + j, [255, 214, 140], 0.34 * (1 - r)); } }
    // his robe goes up and his foot comes down: the ring runs in under him while he does it
    if (e.stamp) { const k = Math.min(1, (z.t - e.stamp.t) / e.stamp.tell); for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r = 15 * (1 - k * 0.8); pen.put(e.x + Math.cos(a) * r, e.y - 1 + Math.sin(a) * r / AS, k > 0.75 ? '█' : '▒', fx.mix([120, 70, 200], [250, 236, 255], k)); } for (let i = -2; i <= 2; i++) pen.put(e.x + 3 + i, e.y - 1 - Math.round(5 * Math.sin(Math.min(1, k * 1.15) * Math.PI)), '▀', [236, 226, 206]); }
    // the line he'll throw along, from his hand
    if (e.line) { const { u, k, from } = e.line, n = 100; for (let i = 5; i < n; i += 2) { const x = Math.round(from.x + u.x * i), y = Math.round(from.y + u.y * i); if (!inside(x, y)) break; if (i / n > k * 1.6) break; pen.put(x, y, k > 0.76 ? '═' : (i + Math.floor(z.t * 30)) % 6 < 3 ? '·' : '-', fx.mix([120, 70, 200], [250, 235, 255], k)); pen.glow(x, y, [160, 90, 255], 0.25 + 0.3 * k); } }
    for (const f of F.list(z)) if (f.st === 'away') { const w = f.win, k = 1 - Math.max(0, f.back - z.t) / (f.yours ? N.WINDOW : N.OWNWINDOW), far = 6 + 30 * k; for (let i = 0; i < far; i++) for (let j = -Math.ceil(3 + i * 0.25); j <= 3 + i * 0.25; j++) { const x = Math.round(w.dx ? w.x - w.dx * i : w.x + j * 1.86), y = Math.round(w.dy ? w.y - w.dy * i / 1.86 : w.y + j); if (inside(x, y)) pen.glow(x, y, [170, 100, 255], (0.18 + 0.5 * k) * (1 - i / far) * (0.8 + 0.2 * fx.soft(z.t * 7, i))); }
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
