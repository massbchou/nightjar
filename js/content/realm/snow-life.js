// THE SNOWY FOREST (66): who lives there. How they look and stand; what they do comes with the second look (71, "The three
// looks"). Design: docs/wiki/66-snow-forest.md, 70-realm-creatures.md.
(function () {
  const S = G.realmSnow;

  // ---------------------------------------------------------------- the yeti: 13 x 6, white on white
  // Two blue hands, a blue mouth and three small lights in its fur are all there is to see at a distance. In the drawings
  // `#` is a hand, `v` its mouth, `*` a beetle, `:` plain fur. Every pose faces right or front; `flip` turns it round.
  const Y = S.YETI = {
    stand: ['   .-"""-.   ', '  /:o:::o:\\  ', ' {:*vvvvv:*} ', '##:::::::::##', '## \\:*:::/ ##', '   |:| |:|   '],
    run1: ['    .-"""-.  ', '   /::::o:o\\ ', '  {:*::vvvv::##', ' {:::"::::=::##', '  \\:*:":::/  ', '  _/:/ \\:\\_  '],
    run2: ['    .-"""-.  ', '   /::::o:o\\ ', '  {:*::vvvv::##', ' {:::"::::=::##', '  \\:*:":::/  ', '    \\:\\/:/_  '],
    grab: ['   .-"""-.   ', '  /::::o:o\\  ', ' {:*::vvvv}##', ' {::":::::::##', '  \\:*::"::##', '   |:| |:|   '],
    hold: ['##         ##', '##\\.-"""-./##', '  /:o:::o:\\  ', ' {:*vvvvv:*} ', '  \\::":*:"/  ', '   |:| |:|   '],
    toss: ['      .-"""-.  ##', '     /::::o:o\\::##', '   {:*:::vvvv::##', '  {:::":::"}  ', ' /::*:"::/   ', '_/:/  |:|    '],
    sit: ['   .-"""-.   ', '  /:o:::o:\\  ', ' {:*vvvvv:*} ', ' {:\\##:##/:} ', '(__):":":(__)'],
    sulk: ['   .-"""-.   ', '  /:"::":"\\  ', ' {:::"::"::} ', ' {:":::":::} ', ' ##:":::"##  ', ' `---------\'  '],
  };
  const FLIP = { '/': '\\', '\\': '/', '(': ')', ')': '(', '{': '}', '}': '{', '`': '\'', '\'': '`', '<': '>', '>': '<' };
  S.flip = (rows) => { const w = Math.max(...rows.map((r) => r.length)); return rows.map((r) => Array.from(r.padEnd(w)).reverse().map((c) => FLIP[c] || c).join('')); };
  const LEFT = {}; for (const k in Y) LEFT[k] = S.flip(Y[k]);
  // three blanks: ':' fur and '#' a hand are a figure space and an en space (a hard space would let the ground show through)
  const shown = (rows) => rows.map((r) => r.replace(/[:#v]/g, (c) => (c === ':' ? '\u2007' : c === '#' ? '\u2002' : '▾')));   // what a drawing's marks are drawn as
  const SHOWN = {}; for (const k in Y) SHOWN[k] = [shown(Y[k]), shown(LEFT[k])];
  S.yetiPose = (e, pose, left) => { e.sprite = SHOWN[pose][left ? 1 : 0]; e.spriteAnchor = { x: left ? e.sprite[0].length - 7 : 6, y: 3 }; };
  const isHand = (c) => c === '\u2002', mid = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  S.yetiColor = (c) => (c === '▾' ? '#d8f0ff' : c === '*' ? '#ffe090' : c === 'o' ? '#0c1220' : '#ffffff');
  S.yetiBg = (c, i, j) => (isHand(c) ? '#2f8ada' : c === '▾' ? '#1f62b0' : c === '*' ? '#a08a58' : mid('#a9b7d0', '#7d8ca9', Math.min(1, i / 16 + j / 9)));
  // one drawn by an effect: carried, thrown, or on its way in
  S.drawYeti = (pen, x, y, pose, left) => { const a = SHOWN[pose][left ? 1 : 0], X = Math.round(x) - (left ? a[0].length - 7 : 6), Y = Math.round(y) - 3; a.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ') pen.put(X + i, Y + j, c, G.world.rgb(S.yetiColor(c, i, j)), G.world.rgb(S.yetiBg(c, i, j))); })); };
  S.yetiSpec = (x, y, pose, left, more) => { const e = Object.assign({ kind: 'thing', x, y, glyph: 'Y', color: '#ffffff', name: 'a yeti', verb: null, spriteOnly: true, footprint: true, spriteBg: S.yetiBg, spriteColor: S.yetiColor, spriteWhole: true }, more || {}); S.yetiPose(e, pose, left); return e; };

  // ---------------------------------------------------------------- the white wolf, 11 x 4
  const WOLF = shown(['       /|/|', ' __.--"::o:\\_', '/:::::::::__▪', '`||"--"||"  ']);
  S.WOLF = [WOLF, S.flip(WOLF)];
  // [drawing, column of its anchor, row of its anchor]; every one is drawn facing right, and turned over for the left
  const POSES = {
    stand: [WOLF, 6, 2], step: [['       /|/|', ' __.--"::o:\\_', '/:::::::::__▪', ' \\\\"--"//   '], 6, 2],
    nose: [['   _____     ', ' _/:::::"-/|/|', '/:::::::::::o\\', '`||"-"||" "--▪'], 6, 2],
    crouch: [[' .-"""-._ /|/|', '/::::::::"::o:\\_', '`==""--""==---▪'], 7, 1],
    leap: [['              /|/|', ' ___.---"""":::o:\\_', '`"::::::::::::::___▼', '=="  `"---""==     '], 9, 2],
    bite: [['        /|/|  ', ' __.--""::o:\\__', '/:::::::::::vv▪', '`:::::::::::__ ', ' /_/"--"/_/  ""'], 6, 3],
    howl: [['          _▪  ', '      /|_/:/  ', ' __.--"::o/   ', '/::::::::/    ', '`||"--"||     '], 6, 3],
  };
  const POSED = {}; for (const k in POSES) { const a = shown(POSES[k][0]); POSED[k] = [a, S.flip(a)]; }
  S.wolfPose = (e, pose, left) => { const [, ax, ay] = POSES[pose], a = POSED[pose][left ? 1 : 0], w = a[0].length; e.sprite = a; e.spriteAnchor = { x: left ? w - 1 - ax : ax, y: ay }; };
  S.wolfSpec = (x, y, left, more) => Object.assign({ kind: 'thing', x, y, glyph: 'w', color: '#f4f8ff', name: 'a white wolf', verb: null, spriteOnly: true, footprint: true, spriteBg: (c, i, j) => (j === 0 ? '#8a98b4' : j === 3 ? '#6c7a96' : '#9dabc6'), spriteColor: (c) => (c === '▪' ? '#10141f' : c === 'o' ? '#ffd070' : '#ffffff'), sprite: S.WOLF[left ? 1 : 0], spriteAnchor: { x: 6, y: 2 } }, more || {});

  // ---------------------------------------------------------------- what a yeti does (first version: the run, the hold, the throw)
  // It draws its arms up, picks its line, and from then on goes dead straight. Whatever it catches it carries on that way, and
  // throws that way. Lengths are columns as you see them (a row counts 1.86).
  const W = G.world, AS = W.CELL_ASPECT, RL = G.realm, FX = () => S.fx;
  const YT = S.YT = { see: 46, draw: 0.75, run: 40, far: 64, hold: 0.95, carry: 17, throw: 45, fly: 0.95, high: 9, short: 0.34, rest: 5 };
  const gap = (e, p) => W.screenDist(p.x - e.x, p.y - e.y);
  // arms and legs round your letter while you turn over
  const LIMBS = [['\\o/', ' " '], [' _/', '\\ '], [' " ', '/o\\'], [' \\', '/_ ']];
  const tumble = (pen, x, y, turn) => { const L = LIMBS[Math.floor(turn) % 4], X = Math.round(x), Y = Math.round(y); L.forEach((row, j) => Array.from(row).forEach((c, i) => { if (c !== ' ' && c !== 'o') pen.put(X + i - 1, Y + (j ? 1 : L[0].includes('o') ? 0 : -1), c, [255, 236, 190]); })); };
  S.tumble = tumble;
  S.landing = (z, x, y) => { if ((z.bare || []).some((b) => W.screenDist(b.x - x, b.y - y) < 7)) return 'hard'; const t = z.tileAt(x, y), shut = t.solid === true; return t.fir || (shut && !t.drift) ? 'tree' : t.bare || shut ? 'hard' : 'soft'; };
  // thrown from where you are along (ux, uy), a unit vector in columns as seen
  S.throwYou = (z, ux, uy, far, by, o = {}) => {
    const p = z.player, x0 = p.x, y0 = p.y, x1 = Math.round(x0 + ux * far), y1 = Math.round(y0 + uy * far / AS), how = z.inside(x1, y1) ? S.landing(z, x1, y1) : 'tree', secs = YT.fly * Math.max(0.5, far / YT.throw), t0 = z.t, from = o.from || 0, high = YT.high * Math.max(0.5, far / YT.throw), lift = (k) => from * (1 - k) + high * 4 * k * (1 - k);   // from: how high up you were held
    W.fx.add(z, { life: secs + 0.5, layer: 'air', draw(pen, t) { FX().trail(pen, x0, y0, x1, y1, lift, Math.min(1.4, t / secs)); } });
    RL.carry(z, { path: [[x1, y1]], secs, height: lift, by, thud: false,
      view: (pen, x, y) => tumble(pen, x, y, (z.t - t0) * 11),
      onEnd() { const q = z.player; z.noGrab = z.t + 3; G.twilight.rfx.later(z, 0.8, () => G.discover('n_snowyetis')); if (S.landed) S.landed(z, q); if (o.onEnd && o.onEnd(z, how, q)) return; if (how === 'soft') { FX().powder(z, q.x, q.y); FX().hole(z, q.x, q.y); return; } FX().thud(z, q.x, q.y); RL.hurt(z, { raw: RL.T.raw('snow', how === 'tree' ? 'heavy' : 'light'), name: how === 'tree' ? 'a tree you were thrown at' : 'a hard landing', by, down: how === 'tree' ? 0.8 : 0 }); } });
  };
  // From the first step on they work in twos: one throws, and another runs to where you're coming down and throws you on the same way
  function partner(z, e, x, y) {
    if (z.def.id !== 'tw_snow' || !(z.step >= 1)) return null; let on = null; for (const a of [0, 0.5, -0.5, 1, -1, 1.57, -1.57]) for (const f of [1, 0.6]) { if (on) break; const ux = e.ux * Math.cos(a) - e.uy * Math.sin(a), uy = e.ux * Math.sin(a) + e.uy * Math.cos(a), X = Math.round(x + ux * YT.throw * f), Y = Math.round(y + uy * YT.throw * f / AS); if (z.inside(X, Y) && S.landing(z, X, Y) === 'soft') on = { f, ux, uy }; } if (!on) return null;   // never on into the trees
    let b = null, bd = 34; for (const q of z.entities) if (q !== e && q.enemy === 'snowyeti' && !q.dead && q.st === 'stand' && !(q.stun > 0)) { const d = W.screenDist(q.x - x, q.y - y); if (d < bd) { bd = d; b = q; } }
    if (b) { b.on = on; b.goal = { x: Math.round(x) + (b.x < x ? -5 : 5), y: Math.round(y) - 1 }; b.st = 'catch'; b.sT = 0; z.float(b.x, b.y - 5, 'here!', '#ffffff', 0.9); } return b;
  }
  function pass(z, b, e, q) {
    if (b.dead || b.st !== 'catch' || W.screenDist(b.x - q.x, b.y - q.y) > 13) { if (b.st === 'catch') { b.st = 'stand'; b.sT = 0; b.cool = 2; } return false; }
    z.float(b.x, b.y - 5, 'hup', '#9ad1ff', 0.8); FX().powder(z, q.x, q.y); b.relay = true; b.ux = b.on ? b.on.ux : e.ux; b.uy = b.on ? b.on.uy : e.uy; b.short = false; b.st = 'hold'; b.sT = 0; b.from = [b.fx, b.fy]; b.to = [b.fx, b.fy]; b.engaged = true;
    RL.carry(z, { path: [[Math.round(b.fx), Math.round(b.fy) + 3]], secs: YT.hold * 0.8, height: (k) => 7 * Math.min(1, k * 5), by: b, thud: false, onBlow: () => { if (!b.short) { b.short = true; z.float(b.x, b.y - 4, '!', '#9ad1ff', 0.7); } }, view: (pen, x, y, k) => tumble(pen, x, y, Math.floor(k * 6) % 2 ? 0 : 2),
      onEnd: (zz, dropped) => { z.noGrab = z.t + 3; if (dropped) { b.short = b.relay = false; b.cool = YT.rest; b.st = 'stand'; b.sT = 0; return; } const far = YT.throw * (b.short ? YT.short : b.on ? b.on.f : 1); b.short = b.relay = false; b.st = 'toss'; b.sT = 0; S.throwYou(z, b.ux, b.uy, far, b, { from: 7 }); } }); return true;
  }
  function bump(e, z) { W.fx.shake(z, 4, 0.2); z.float(e.x, e.y - 5, 'donk', '#ffd0a0', 0.9); e.stun = Math.max(e.stun || 0, 1.6); if (S.knockLog) S.knockLog(z, e.x + Math.round(e.ux * 8), e.y); }
  function yetiAI(e, z, dt) {
    const p = z.player, go = (st) => { e.st = st; e.sT = 0; }, left = () => (e.ux || 0) < -0.05; if (!e.st) { go('stand'); e.cool = 0; e.fx = e.x; e.fy = e.y; } e.sT += dt; e.cool = Math.max(0, e.cool - dt);
    const shut = (X, Y) => { X = Math.round(X); Y = Math.round(Y); return !z.inside(X, Y) || z.tileSolid(X, Y) || z.steep(e.x, e.y, X, Y); }, put = () => { e.x = Math.round(e.fx); e.y = Math.round(e.fy); }, bug = e.bug && !e.bug.dead ? e.bug : (e.bug = null), aim = () => { const to = e.bug || p, dx = to.x - e.x, dy = (to.y - e.y) * AS, L = Math.hypot(dx, dy) || 1; e.ux = dx / L; e.uy = dy / L; };
    if (e.st === 'stand') { S.yetiPose(e, 'stand', false); 
      if (!e.cool && !RL.carried(z)) {   // a beetle on the ground before anything else; then you, once you've had time to get up
        let best = null; for (const b of RL.beetle.out(z)) if (gap(e, b) < 74 && (!best || gap(e, b) < gap(e, best))) best = b; if (best) { e.bug = best; aim(); go('draw'); return; }
        if (gap(e, p) < (z.t < (e.heard || 0) ? 78 : e.see || YT.see) && z.t > (z.noGrab || 0) && !(e.see === 16 && z.entities.some((q) => q !== e && q.enemy === 'snowyeti' && (q.st === 'draw' || q.st === 'run') && gap(e, q) < 60))) { aim(); go('draw'); return; }   // the second of two leaves you to the first, and catches
      }
      if (e.home) { const hx = e.home.x - e.fx, hy = (e.home.y - e.fy) * AS, L = Math.hypot(hx, hy); if (L > 2) { const n = Math.min(L, 15 * dt), X = e.fx + hx / L * n, Y = e.fy + hy / L * n / AS; if (!shut(X, Y)) { e.fx = X; e.fy = Y; put(); S.yetiPose(e, Math.floor(e.sT * 5) % 2 ? 'run1' : 'run2', hx < 0); } } }
      return;
    }
    if (e.st === 'draw') { if (e.sT < YT.draw * 0.6) aim(); S.yetiPose(e, 'grab', left()); e.engaged = true; if (e.sT >= YT.draw) { e.gone = 0; go('run'); } return; }
    if (e.st === 'run') {
      const n = YT.run * dt, X = e.fx + e.ux * n, Y = e.fy + e.uy * n / AS; e.gone += n; S.yetiPose(e, Math.floor(e.sT * 8) % 2 ? 'run1' : 'run2', left());
      if ((e.puff = (e.puff || 0) - dt) <= 0) { e.puff = 0.09; FX().spray(z, e.x, e.y + 2, e.ux, e.uy); }
      if (bug && Math.abs(bug.x - e.x) < 6 && Math.abs(bug.y - e.y) < 3) { z.remove(bug); e.bug = null; e.got = (e.got || 0) + 1; z.float(e.x, e.y - 4, 'mm', '#a8c8ff', 0.8); e.cool = YT.rest; go('stand'); return; }
      if (shut(X, Y) || e.gone > YT.far) { if (shut(X, Y) && z.inside(Math.round(X), Math.round(Y)) && [0, 4, 8].some((n) => { const x = Math.round(X + e.ux * n), y = Math.round(Y + e.uy * n / AS); return z.inside(x, y) && z.tileAt(x, y).fir; })) bump(e, z); e.cool = YT.rest * 0.4; go('stand'); return; } e.fx = X; e.fy = Y; put();
      if (!RL.carried(z) && Math.abs(p.x - e.x) < 7 && Math.abs(p.y - e.y) < 3) { go('hold'); const x1 = e.fx + e.ux * YT.carry, y1 = e.fy + e.uy * YT.carry / AS; let k = 0; while (k < 1 && !shut(e.fx + (x1 - e.fx) * (k + 0.1), e.fy + (y1 - e.fy) * (k + 0.1))) k += 0.1; e.from = [e.fx, e.fy]; e.to = [e.fx + (x1 - e.fx) * Math.max(0, k), e.fy + (y1 - e.fy) * Math.max(0, k)];
        RL.carry(z, { path: [[Math.round(e.fx), Math.round(e.fy) + 3], [Math.round(e.to[0]), Math.round(e.to[1]) + 3]], secs: YT.hold, height: (q) => 7 * Math.min(1, q * 5), by: e, thud: false, onBlow: () => { if (!e.short) { e.short = true; z.float(e.x, e.y - 4, '!', '#9ad1ff', 0.7); } }, view: (pen, x, y, q) => tumble(pen, x, y, Math.floor(q * 6) % 2 ? 0 : 2), onEnd: (zz, dropped) => { z.noGrab = z.t + 3; e.bug = null; if (dropped) { FX().powder(zz, p.x, p.y); e.short = false; e.cool = YT.rest; go('stand'); return; } go('toss'); const far = YT.throw * (e.short ? YT.short : 1); const mate = e.short || e.relay ? null : partner(z, e, p.x + e.ux * far, p.y + e.uy * far / AS); e.short = false; e.relay = false; S.throwYou(z, e.ux, e.uy, far, e, { from: 7, onEnd: mate ? (zz, how, q) => pass(zz, mate, e, q) : null }); } }); }
      return;
    }
    if (e.st === 'hold') { const k = Math.min(1, e.sT / YT.hold); e.fx = e.from[0] + (e.to[0] - e.from[0]) * k; e.fy = e.from[1] + (e.to[1] - e.from[1]) * k; put(); S.yetiPose(e, 'hold', left()); if (!RL.carried(z)) { e.cool = YT.rest; go('stand'); } return; }
    if (e.st === 'catch') { const g = e.goal, dx = g.x - e.fx, dy = (g.y - e.fy) * AS, L = Math.hypot(dx, dy), n = Math.min(L, YT.run * dt); if (L > 1) { const X = e.fx + dx / L * n, Y = e.fy + dy / L * n / AS; if (!shut(X, Y)) { e.fx = X; e.fy = Y; put(); } } S.yetiPose(e, L > 1 ? (Math.floor(e.sT * 8) % 2 ? 'run1' : 'run2') : 'grab', dx < 0); if (e.sT > 1.8) { e.cool = 2; go('stand'); } return; }
    if (e.st === 'toss') { S.yetiPose(e, 'toss', left()); if (e.sT > 0.6) { e.cool = YT.rest; go('stand'); } }
  }
  G.registerEnemy({ id: 'snowyeti', dayOk: true, name: 'yeti', glyph: 'Y', color: '#ffffff', hp: RL.T.hp('snow', 'medium'), atk: RL.T.raw('snow', 'light'), def: 0, speed: 1, sight: 30, scaled: false, drops: {}, spriteOnly: true, spriteWhole: true, footprint: true, sprite: SHOWN.stand[0], spriteAnchor: { x: 6, y: 3 }, spriteBg: S.yetiBg, spriteColor: S.yetiColor, desc: 'A big white yeti with blue hands and a blue mouth. There are little lights shining in its fur.', ai: yetiAI, heeds: (e) => !!e.st && e.st !== 'stand',
    onDeath: (e, z) => { z.float(e.x, e.y - 4, 'hmf', '#a8c8ff', 1); for (let n = 0; n < (e.got || 0); n++) RL.beetle.release(z, e.x + n * 2 - 2, e.y + 2, n % 2 ? 1 : -1, 0); FX().powder(z, e.x, e.y); if (e.paid) return; const n = RL.ff('snow', 'creature'); G.gain(n); z.float(e.x, e.y - 2, '+' + G.fmt(n), '#f4d35e', 1.2); } });

  // ================================================================ the wood, alive
  // Everything below runs from S.life(z) (once, on the way in) and S.woodFrame(z, dt).
  const AT = S.AT, fx = W.fx, BUG = 'gloambeetle', near = (a, b, d) => W.screenDist(a.x - b.x, a.y - b.y) < d, note = (t) => ({ who: '', text: t });
  // the second of each two, from the first step on: near where the first one's throw comes down
  const PAIRS = [{ x: 60, y: 97, see: 16 }, { x: 40, y: 70, see: 16 }, { x: 96, y: 98, see: 16 }];
  const HOMES = [   // where each yeti stands, and how near you have to come. There's soft snow over the drift for each to throw you into
    { x: 47, y: 111, see: 30 }, { x: 78, y: 86, see: 30 }, { x: 20, y: 85, see: 26 }, { x: 64, y: 61, see: 26 }, { x: 112, y: 110, see: 24 },
  ];
  // -- cold. With the candle in your hand it only ever slows you, and a chimney with a fire under it (or the breath from the mound)
  // puts it right. Away from the candle's round it comes four times as fast, and at the end of that you do sit down
  const COLD = S.COLD = { full: 60, away: 15, bare: 2.6, sit: 1.5, slow: 0.62, warm: 13 };
  const warmAt = (z, p) => z.entities.some((e) => e.kind === 'snowchimney' && e.isLit && (RL.candle.have() || near(e, AT.chimneys[0], 4)) && near(e, p, COLD.warm)) || RL.candle.have() && Object.values(AT.mouths).some((m) => near(m, p, COLD.warm));
  function cold(z, dt) {
    const p = z.player, c = RL.candle.where(z), mine = !!c && RL.candle.lit(z, p.x, p.y); let k = z.cold || 0;
    if (warmAt(z, p)) { if (k > 0.5 && !z.warming) z.float(p.x, p.y - 2, 'warm', '#ffc070', 0.8); z.warming = true; k = Math.max(0, k - dt * 1.2); } else { if (z.warming) W.logOnce('snow:border', 'You\'ve walked out of the chimney\'s warmth. The cold will get to you slowly while you carry the candle, and fast if you put it down.', 'c-acc'); z.warming = false; k = Math.min(mine ? 0.9 : 1, k + dt / (mine ? COLD.full : RL.candle.have() ? COLD.away : COLD.bare)); }
    z.cold = k; if (k > COLD.slow && !z.rlCarry) { W.status.add('slowed', { s: 0.3 }); W.logOnce('snow:cold', 'You\'re so cold that your steps are getting shorter. You can warm up again next to a lit chimney.', 'c-bad'); }
    S.coldWas = k; if (RL.candle.have()) { RL.wear(z, dt, k >= 1 && !mine, { name: 'the cold' }); return; }
    // nobody gets past the first chimney on a lantern alone: your steps get shorter until there are two side by side, and you sit down
    if (k < 1 || z.rlCarry || z.dying) { z.sat = 0; return; } if (!z.sat) { W.log('You\'re too cold to take another step, and you sit down in the snow.', 'c-bad'); W.status.add('down', { s: COLD.sit + 0.5 }); } z.sat = (z.sat || 0) + dt;
    if (z.sat > COLD.sit) { z.sat = 0; z.cold = 0; W.log('You wake up at the edge of the trees, with your lantern beside you. It\'s still lit, but it isn\'t strong enough to keep this sort of cold away.', 'c-warn'); console.log('[snow] sat down in the cold without the undying candle'); W.goto('tw_snow', AT.arrive.x, AT.arrive.y); }
  }
  // frost that grows in from the edges of what you see
  const frost = (z) => fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen) {
    const k = ((z.cold || 0) - 0.35) / 0.65; if (k <= 0) return; const p = z.player, hw = W.VIEW_W >> 1, hh = W.VIEW_H >> 1, cx = Math.max(hw, Math.min(z.w - 1 - hw, p.x)), cy = Math.max(hh, Math.min(z.h - 1 - hh, p.y));
    for (let j = -hh; j <= hh; j++) for (let i = -hw; i <= hw; i++) { const d = Math.min(hw - Math.abs(i), (hh - Math.abs(j)) * AS), m = k * 13 * (0.35 + fx.hash((i >> 2) + 90, (j >> 1) + 40, 6)); if (d < m) pen.glow(cx + i, cy + j, [190, 214, 246], 0.42 * (1 - d / m)); }
  } });
  // -- your own prints behind you: the colder you are, the closer together. A left boot, a right boot, in a dip as wide as you are, and the
  // snow fills them: in the open in twenty seconds, under trees or beside a drift in a minute and a half. `hold` is how long one lasts
  const sheltered = (z, x, y) => { let n = 0; for (let j = -4; j <= 4; j += 2) for (let i = -8; i <= 8; i += 2) { const t = z.inside(x + i, y + j) && z.tileAt(x + i, y + j); if (t && (t.fir || t.drift)) n++; } return Math.min(1, n / 9); };
  function steps(z) { const p = z.player, L = z.steps = z.steps || [], l = L[L.length - 1], t = z.tileAt(p.x, p.y); if (z.rlCarry || t.bare || t.solid === true) return; if (l && W.screenDist(l.x - p.x, l.y - p.y) <= 4.2 - 2.4 * (z.cold || 0)) return;
    L.push({ x: p.x, y: p.y, t: z.t, side: l ? -l.side : 1, dx: l ? Math.sign(p.x - l.x) : 0, dy: l ? Math.sign(p.y - l.y) : 1, hold: 20 + 70 * sheltered(z, p.x, p.y) }); if (L.length > 130) L.shift(); }
  const stepLook = (z) => fx.add(z, { life: 1e9, still: true, draw(pen) { const p = z.player, put = (x, y, c, a, dark) => { const t = z.inside(x, y) && z.tileAt(x, y); if (t && t._bg && !t.solid && !(x === p.x && y === p.y)) pen.put(x, y, c, fx.mix(t._bg[0], [24, 32, 52], dark * a), fx.mix(t._bg[0], [44, 56, 88], 0.42 * a)); };
    for (const q of z.steps || []) { const a = 1 - (z.t - q.t) / q.hold; if (a <= 0 || Math.abs(q.x - p.x) > 80) continue; const up = Math.abs(q.dy) >= Math.abs(q.dx), X = q.x + (up ? q.side : 0), Y = q.y;   // sharp for the first half; then the edges go, and last of all the dip
      for (const i of [-3, -2, -1, 0, 1, 2]) put(q.x + i, q.y, '\u00a0', Math.min(1, a * 1.6), 0); put(X, Y, a > 0.55 ? (up ? '█' : '▬') : a > 0.25 ? '▪' : '·', Math.min(1, a * 1.8), 0.8); if (a > 0.55 && !up) put(X + q.dx, Y, '▪', a, 0.6); } } });
  // -- stand still and your candle melts you in: up to the chest, and in the end down to bare ground, which is a hard place to land
  function melting(z, dt) {
    const p = z.player, t = z.tileAt(p.x, p.y), c = RL.candle.where(z), m = z.melt = z.melt || { x: 0, y: 0, t: 0 };
    if (!c || !c.held || z.rlCarry || t.bare || t.name === 'the mark' || p.x !== m.x || p.y !== m.y) { if (m.t > 3.5) W.status.add('slowed', { s: 1.4 }); m.x = p.x; m.y = p.y; m.t = 0; return; }
    m.t += dt; if (m.t > 3.5) W.logOnce('snow:melt', 'You\'ve stood still for so long that your candle has melted the snow, and you\'ve sunk in up to your chest.', 'muted');
    if (m.t > 9 && !(z.bare = z.bare || []).some((b) => near(b, p, 4))) { z.bare.push({ x: p.x, y: p.y, t: z.t }); if (z.bare.length > 8) z.bare.shift(); }
  }
  const meltLook = (z) => fx.add(z, { life: 1e9, still: true, draw(pen) {
    const dip = (x, y, r, to, a, grass) => { for (let j = -4; j <= 4; j++) for (let i = -8; i <= 8; i++) { const d = Math.hypot(i, j * AS) / r, t = z.inside(x + i, y + j) && z.tileAt(x + i, y + j); if (d < 1 && t && t._bg && !t.solid) pen.put(x + i, y + j, grass && fx.hash(x + i, y + j, 4) < 0.3 ? ',' : '\u00a0', [118, 128, 106], fx.mix(t._bg[0], to, a * Math.min(1, (1 - d) * 2.5))); } }, m = z.melt;
    for (const b of z.bare || []) dip(b.x, b.y, 7, [38, 44, 44], 1, true); if (m && m.t > 1.5) dip(m.x, m.y, 3 + Math.min(4, m.t * 0.8), [30, 38, 58], Math.min(0.85, (m.t - 1.5) / 3));
  } });
  // -- stepping off the front of a drift: a short drop, and you're on the shelf below
  S.offEdge = (z, x, y) => { if (z.rlCarry || z.dying) return; let to = null; for (let j = 1; j <= 9 && !to; j++) if (z.inside(x, y + j) && !z.tileSolid(x, y + j) && !z.tileAt(x, y + j).up) to = { x, y: y + j }; if (!to) return; RL.carry(z, { path: [[to.x, to.y]], secs: 0.4, height: (k) => 3 * (1 - k), thud: false, onEnd: () => FX().powder(z, to.x, to.y) }); };

  // ---------------------------------------------------------------- the pond: you are the stone
  // Stand on the mark and one of them picks you up and throws you at the rings. Its throw is always the same; the wind isn't.
  // Where you stop = where you stood + the throw + the wind. One blow in the air above its head and it's the short throw.
  const GAME = S.GAME = { full: 44, short: 32, slide: 14, lift: 0.9, wind: 4, pays: 4, sweep: 12 }, PEN = { x: 184, y: 60 }, gd = (d) => (d.rink = d.rink || { row: 0, best: 0, wind: 0, n: 0 });
  function rink(z, dt) {
    const p = z.player, g = z.game || (z.game = { st: 'wait', t: 0 }), y = z.find('snow_thrower'), on = z.tileAt(p.x, p.y).name === 'the mark'; if (!y) return; g.t += dt;
    const go = (st) => { g.st = st; g.t = 0; }, to = (k) => { y.x = Math.round(PEN.x + (g.x - 7 - PEN.x) * k); y.y = Math.round(PEN.y + (g.y - 1 - PEN.y) * k); };
    if (g.st === 'wait') { if (on && !z.rlCarry && g.t > 0.8) { g.x = p.x; g.y = p.y; go('come'); } return; }
    if (g.st === 'come') {   // it comes up behind you; walk along the mark and it follows, until it has you
      if (!on) { go('back'); return; } g.x = p.x; g.y = p.y; const k = Math.min(1, g.t / 1.1); to(k); S.yetiPose(y, k < 0.6 ? (Math.floor(g.t * 8) % 2 ? 'run1' : 'run2') : 'grab', false); if (k < 1) return;
      go('hold'); g.cut = false; S.yetiPose(y, 'hold', false);
      RL.carry(z, { path: [[g.x, g.y]], secs: GAME.lift, height: (q) => 7 * Math.min(1, q * 4), thud: false, onBlow: () => { if (!g.cut) { g.cut = true; z.float(y.x, y.y - 5, 'oof', '#9ad1ff', 0.7); } }, view: (pen, X, Y, q) => tumble(pen, X, Y, Math.floor(q * 6) % 2 ? 0 : 2), onEnd: () => { go('gone'); S.yetiPose(y, 'toss', false); away(z, g); } }); return;
    }
    if (g.st === 'gone' && g.t > 0.8) go('back');
    if (g.st === 'back') { const k = Math.max(0, 1 - g.t / 1.2); to(k); S.yetiPose(y, k > 0 ? (Math.floor(g.t * 6) % 2 ? 'run1' : 'run2') : 'stand', k > 0); if (k <= 0) go('wait'); }
  }
  function away(z, g) {
    const d = gd(z.data), all = (g.cut ? GAME.short : GAME.full) + d.wind, x1 = g.x + all - GAME.slide, x2 = Math.min(262, g.x + all), t0 = z.t, up = (k) => 7 * (1 - k) + 36 * k * (1 - k);
    fx.add(z, { life: 1.3, layer: 'air', draw(pen, t) { FX().trail(pen, g.x, g.y, x1, g.y, up, Math.min(1.4, t / 0.85)); } });
    RL.carry(z, { path: [[x1, g.y]], secs: 0.85, height: up, thud: false, view: (pen, X, Y) => tumble(pen, X, Y, (z.t - t0) * 11), onEnd: () => {
      const from = z.player.x; fx.bits(z, from, g.y, { n: 18, glyphs: '·\'*', colors: ['#dff2ff', '#9cc8e4'], speed: 30, life: 0.5, dir: 0, spread: 0.7 }); fx.shake(z, 3, 0.15); if (!z.tileAt(from, z.player.y).ice) { stopped(z, d); return; }
      RL.carry(z, { path: [[Math.min(262, x2 + (G.has('snowbroom') ? GAME.sweep : 0)), g.y]], secs: 1, height: 0, thud: false, sweep: x2, ease: (k) => 1 - (1 - k) * (1 - k), onEnd: () => stopped(z, d) });
      fx.add(z, { life: 2.6, still: true, draw(pen, t, k) { for (let X = from; X < z.player.x; X++) if (z.tileAt(X, g.y).ice) pen.put(X, g.y, '─', fx.mix([210, 236, 250], z.tileAt(X, g.y)._bg[0], k)); } });
    } });
  }
  G.on('rested', () => { const d = G.zoneData('tw_snow').rink; if (d) d.paid = 0; });
  function stopped(z, d) {
    const p = z.player, far = W.screenDist(p.x - AT.rings.x, p.y - AT.rings.y), mid = far <= 4.2, how = mid ? 'You stop in the middle ring.' : far <= 7.6 ? 'You stop in the second ring.' : far <= 13.2 ? 'You stop in the outside ring.' : p.x < AT.rings.x ? 'You stop short of the rings.' : 'You slide right through the rings.'; d.n++; d.row = mid ? d.row + 1 : 0; d.best = Math.max(d.best, d.row);
    for (const e of z.entities) if (e.crowd && near(e, AT.rink, 62)) { S.yetiPose(e, mid ? 'grab' : 'sulk', false); e.till = z.t + 2.4; }
    const pays = mid && (d.paid || 0) < GAME.pays; if (pays) { d.paid = (d.paid || 0) + 1; G.give(BUG, 1); } if (mid) { z.float(p.x, p.y - 2, '●', '#8ab0ff', 1.4); fx.wave(z, AT.rings.x, AT.rings.y, { r: 18, t: 0.6, glyphs: '·•', color: '#e8f4ff', thick: 2 }); }
    W.log(how + (mid ? ' That\'s ' + (d.row === 1 ? 'one' : (['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][d.row] || d.row) + ' in a row') + (pays ? ', and you get a gloaming beetle for it.' : '. The yetis have run out of beetles and clap instead.') : d.n === 1 ? ' The rag on the pole shows how much the wind will add to your throw.' : ''), mid ? 'c-good' : 'muted');
    if (d.row === 3 && !d.plate) { d.plate = true; G.twilight.plates.win('cyan', 'Every yeti on the bank throws up its hands, and one of them slides a cyan plate across the ice to you.'); }
    d.wind = Math.round((Math.random() * 2 - 1) * GAME.wind);
  }
  // the rag on the pole: as many columns long as the wind will carry you, and pointing the way it will
  const rag = (z) => fx.add(z, { life: 1e9, still: true, draw(pen, t) { const w = gd(z.data).wind, n = Math.abs(w), s = Math.sign(w), X = 205, Y = 52, red = [236, 92, 80]; for (let j = 0; j < 5; j++) pen.put(X, Y + j, '│', [200, 170, 130]); if (!n) { pen.put(X + 1, Y, '▌', red); pen.put(X + 1, Y + 1, '▌', red); return; } for (let i = 1; i <= n; i++) pen.put(X + s * i, Y + (i > 2 && Math.sin(t * 7 - i) > 0.4 ? 1 : 0), i === n ? (s > 0 ? '▶' : '◀') : '▬', red); } });

  // ---------------------------------------------------------------- wolves: they leave you alone until you hurt one, or you're down
  const WF = { run: 34, near: 15, rest: 2.2, mad: 7 };
  // Your own trail is what gives you away. One of them at a time comes over to your prints, puts its nose down and goes from
  // one to the next, slower than you walk. When it comes in sight of you it sits down and howls, and the nearest yeti looks
  // round. Bare ice holds no prints and neither does the air: a throw or the pond is where it loses you.
  const TR = { near: 34, run: 23, lose: 30, sight: 24, old: 3, hear: 78, rest: 26 };
  function track(e, z, dt) {
    if (z.def.id !== 'tw_snow' || z.t < (z.howlT || 0) || (z.nose && z.nose !== e && !z.nose.dead)) return false; const p = z.player, L = (z.steps || []).filter((q) => z.t - q.t < 40);
    if (!e.scent) { let b = null, bd = TR.near; for (const q of L) { const g = near2(e, q); if (z.t - q.t > TR.old && g < bd) { bd = g; b = q; } } if (!b) return false; e.scent = b; z.nose = e; }
    const drop = () => { e.scent = null; z.nose = null; z.howlT = z.t + 6; return false; }, i = L.indexOf(e.scent); if (i < 0) return drop();
    if (e.howl) { S.wolfPose(e, 'howl', p.x < e.x); if (z.t > e.howl) { e.howl = 0; drop(); z.howlT = z.t + TR.rest; } return true; }
    if (near2(e, p) < TR.sight) {
      e.howl = z.t + 1.7; S.wolfPose(e, 'howl', p.x < e.x); z.float(e.x, e.y - 5, 'aooooo', '#dce8ff', 1.4); const x = e.x, y = e.y - 4; for (let n = 0; n < 3; n++) fx.wave(z, x, y, { r: 26 + n * 14, t: 0.8 + n * 0.25, glyphs: '·', color: '#c4d6f4', thick: 1 });
      let best = null, bd = TR.hear; for (const q of z.entities) if (q.enemy === 'snowyeti' && !q.dead) { const g = near2(q, p); if (g < bd) { bd = g; best = q; } } if (best) { best.heard = z.t + 6; best.cool = 0; z.float(best.x, best.y - 5, '?', '#9ad1ff', 1.2); }
      W.logOnce('snow:howl', 'A white wolf has followed your footprints with its nose in the snow. It sits down and howls to tell everybody where you are.', 'c-warn'); console.log('[snow] a wolf found you by your prints; a yeti heard:', !!best); return true;
    }
    const to = e.scent, dx = to.x - e.fx, dy = (to.y - e.fy) * AS, d = Math.hypot(dx, dy), n = Math.min(d, TR.run * dt); if (d < 1.5) { const q = L[i + 1]; if (q && near2(q, to) < TR.lose) e.scent = q; else if (q || z.t - to.t > 8) return drop(); return true; }
    const X = e.fx + dx / d * n, Y = e.fy + dy / d * n / AS; if (z.tileSolid(Math.round(X), Math.round(Y)) || z.steep(e.x, e.y, Math.round(X), Math.round(Y))) return drop(); e.fx = X; e.fy = Y; e.x = Math.round(X); e.y = Math.round(Y); S.wolfPose(e, 'nose', dx < 0); return true;
  }
  const near2 = (a, b) => W.screenDist(a.x - b.x, a.y - b.y);
  function wolfAI(e, z, dt) {
    const p = z.player; if (!e.den) { e.den = { x: e.x, y: e.y }; e.fx = e.x; e.fy = e.y; e.cool = 0; e.was = e.hp; } e.cool = Math.max(0, e.cool - dt); if (W.status.has('down') && near(e, p, 62)) e.mad = z.t + WF.mad; if (e.hp < e.was) for (const q of z.entities) if (q.enemy === 'snowwolf' && near(q, e, 40)) q.mad = z.t + WF.mad * 2; e.was = e.hp;
    const mad = (e.mad || 0) > z.t && !z.dying, to = mad ? p : e.den, dx = to.x - e.fx, dy = (to.y - e.fy) * AS, d = Math.hypot(dx, dy) || 1, left = (mad || d > 3 ? dx : p.x - e.x) < 0; e.engaged = mad;
    // the spring: crouched while its mark is on the ground, then through the air to where you were
    if (e.act) {
      const A = e.act, u = z.t - A.t, L = A.left; if (u < A.tell) { S.wolfPose(e, A.breath && u > A.tell * 0.45 ? 'bite' : 'crouch', L); return; }
      if (!A.breath && u < A.tell + 0.2) { const k = (u - A.tell) / 0.2, X = Math.round(A.x + (A.to[0] - A.x) * k), Y = Math.round(A.y + (A.to[1] - A.y) * k); if (!z.tileSolid(X, Y) && !z.steep(e.x, e.y, X, Y) && !(X === p.x && Y === p.y)) { e.x = X; e.y = Y; } S.wolfPose(e, 'leap', L); return; }
      if (u < A.tell + (A.breath ? 0.5 : 0.55)) { S.wolfPose(e, 'bite', L); return; } e.fx = e.x; e.fy = e.y; e.act = null;
    }
    S.wolfPose(e, 'stand', left); if (z.rlCarry) return; if (!mad && !z.dying && track(e, z, dt)) return;
    if (d > (mad ? WF.near : 2) && Math.floor(z.t * 7) % 2) S.wolfPose(e, 'step', left);
    if (d > (mad ? WF.near : 2)) { const n = Math.min(d, (mad ? WF.run : 14) * dt), fx1 = e.fx + dx / d * n, fy1 = e.fy + dy / d * n / AS; if (!z.tileSolid(Math.round(fx1), Math.round(fy1)) && !z.steep(e.x, e.y, Math.round(fx1), Math.round(fy1))) { e.fx = fx1; e.fy = fy1; e.x = Math.round(fx1); e.y = Math.round(fy1); } return; }
    if (!mad || e.cool) return; if (z.entities.filter((q) => q.enemy === 'snowwolf' && !q.dead && q.busy > z.t).length > 1 || z.t < (z.wolfNext || 0)) return; z.wolfNext = z.t + 0.55; e.cool = WF.rest + Math.random(); e.turn = !e.turn; const a = Math.atan2(dy, dx), cells = [], breath = e.turn, R = breath ? 26 : 17, wide = breath ? 0.42 : 0.7; e.busy = z.t + (breath ? 1.1 : 0.75); if (e.scent) { e.scent = null; z.nose = null; } { const go = Math.max(0, Math.min(d - 7, 11)); e.act = { t: z.t, tell: breath ? 0.95 : 0.6, breath, left: dx < 0, x: e.x, y: e.y, to: [e.x + Math.cos(a) * go, e.y + Math.sin(a) * go / AS] }; }
    for (let j = -14; j <= 14; j++) for (let i = -R; i <= R; i++) { const D = Math.hypot(i, j * AS), q = Math.atan2(j * AS, i) - a; if (D < R && D > 2 && Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) < wide) cells.push({ x: e.x + i, y: e.y + j }); }
    RL.blow(z, { cells, tell: breath ? 0.95 : 0.6, raw: RL.T.raw('snow', breath ? 'chip' : 'light'), name: breath ? 'a white wolf\'s breath' : 'a white wolf', by: e, color: breath ? '#46659f' : undefined, onLand: (zz, how) => { if (!breath) { fx.bits(z, p.x, p.y, { n: 8, glyphs: '\\/|', colors: ['#ffffff'], speed: 20, life: 0.25 }); return; } fx.add(z, { life: 0.6, layer: 'air', still: true, draw(pen, t, k) { for (const c of cells) if (fx.hash(c.x, c.y, 3) > k) pen.glow(c.x, c.y, [214, 232, 255], 0.55 * (1 - k)); } }); if (how === 'hit') W.status.add('slowed', { s: 2 }); } });
  }
  G.registerEnemy({ id: 'snowwolf', dayOk: true, name: 'white wolf', glyph: 'w', color: '#f4f8ff', hp: RL.T.hp('snow', 'light'), atk: RL.T.raw('snow', 'chip'), def: 0, speed: 1, sight: 30, scaled: false, drops: {}, spriteOnly: true, spriteWhole: true, footprint: true, sprite: S.WOLF[0], spriteAnchor: { x: 6, y: 2 }, spriteBg: S.wolfSpec(0, 0).spriteBg, spriteColor: S.wolfSpec(0, 0).spriteColor, desc: 'A white wolf, standing very still and watching your feet.', ai: wolfAI, heeds: (e, z) => (e.mad || 0) > z.t || !!e.scent, onDeath: () => { G.gain(RL.ff('snow', 'creature')); } });

  // ---------------------------------------------------------------- the bear under the drift
  const HUMP = ['   ▁▂▃▃▃▂▁   ', ' ▂▆███████▆▂ ', '▟███████████▙'], BEAR = ['  ▟▙     ▟▙  ', ' ▟█████████▙ ', ' ██ ●   ● ██ ', '▐███▖ ▄ ▗███▌', '▐████▅▅▅████▌'];
  const hump = (e) => { e.up = false; e.sprite = HUMP; e.spriteAnchor = { x: 6, y: 2 }; e.spriteBg = null; e.spriteColor = (c, i, j) => ['#aab8d0', '#c0cde2', '#9aa8c4'][j]; e.name = 'a hump in the snow'; };
  G.registerEntityKind('snowbear', { layer: 2, verb: () => null, defaults: { solid: true, glyph: 'n', color: '#ffffff', name: 'a hump in the snow', desc: 'A hump in the snow that goes slowly up and down, with steam coming out of a hole at one end.' }, init(e) { e.footprint = true; e.spriteOnly = true; hump(e); }, onBump(e, z) { wakeBear(z, e); } });
  function wakeBear(z, e) { if (e.up) { e.till = z.t + 5; return; } e.up = true; e.till = z.t + 6; e.next = z.t + 0.5; e.sprite = BEAR; e.spriteAnchor = { x: 6, y: 4 }; e.spriteBg = '#5a4a44'; e.spriteColor = (c) => (c === '●' ? '#ffd070' : c === '▄' ? '#1a1418' : c === '▅' ? '#e8dcc8' : '#8a7468'); e.name = 'a bear'; FX().powder(z, e.x, e.y); fx.shake(z, 6, 0.4); z.float(e.x, e.y - 5, 'WHAT', '#ffd0a0', 1.2); W.log('The hump turns out to be a bear, and you\'ve just woken it up.', 'c-bad'); }
  function bear(z) {
    const e = z.find('snow_bear'), p = z.player; if (!e || !e.up) return; if (z.t > e.till) { hump(e); FX().powder(z, e.x, e.y); return; } if (z.t < e.next || !near(e, p, 34) || z.rlCarry) return; e.next = z.t + 1.7; const s = p.x < e.x ? -1 : 1;
    const cells = []; for (let j = -7; j <= 6; j++) for (let i = 0; i <= 27; i++) { const d = Math.hypot(i, j * AS * 1.5); if (d < 27 && d > 5) cells.push({ x: e.x + s * i, y: e.y - 1 + j }); }
    RL.blow(z, { cells, tell: 0.95, raw: RL.T.raw('snow', 'heavy'), name: 'a bear you woke up', hazard: true, heavy: true, knock: 3, from: { x: e.x, y: e.y }, onLand: () => { for (let n = 0; n < 4; n++) fx.bits(z, e.x + s * (8 + n * 5), e.y - 4 + n * 2, { n: 6, glyphs: '╲╲/', colors: ['#fff0dc'], speed: 24, life: 0.25 }); } });
  }
  const steam = (z) => fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen, t) { const e = z.find('snow_bear'); if (!e || e.up) return; const u = (t % 3.4) / 3.4; for (let n = 0; n < 5; n++) { const v = u - n * 0.07; if (v > 0 && v < 0.6) pen.glow(e.x + 5 + v * 9, e.y - 2 - v * 9, [225, 232, 246], 0.6 * (1 - v / 0.6)); } } });
  // wherever you come down from a throw
  S.landed = (z, q) => { if (z.step >= 2) { let w = null, bd = 44; for (const e of z.entities) if (e.enemy === 'snowwolf' && !e.dead) { const d = W.screenDist(e.x - q.x, e.y - q.y); if (d < bd) { bd = d; w = e; } } if (w) { w.mad = z.t + 3; w.turn = false; w.cool = 0.4; z.wolfNext = 0; } } const b = z.find('snow_bear'); if (b && near(b, q, 15)) wakeBear(z, b); };

  // ---------------------------------------------------------------- the lip of snow, and leaving your candle under it
  // the right of it fills the ravine and is a way to the mound; the left fills the crack with a chest behind it. Both stay filled
  const LIP = { right: { x0: 70, x1: 112, crack: [106, 130], rows: [20, 31] }, left: { x0: 14, x1: 58, crack: [24, 43], rows: [21, 33] } }, SAG = 5.5;
  const fill = (z, side) => { const L = LIP[side]; for (let y = L.rows[0]; y <= L.rows[1]; y++) for (let x = L.crack[0]; x <= L.crack[1]; x++) if (/ravine|lip of snow/.test(z.tileAt(x, y).name)) z.cells[y * z.w + x] = z.resolveTile(fx.hash(x, y, 5) < 0.2 ? 'S' : 's');
    for (let x = L.x0 + 1; x < L.x1; x++) { const n = Math.min(6, Math.round(Math.min(x - L.x0, L.x1 - x) / 2.5 + fx.hash(x >> 2, 3, 9) * 1.6)); let b = 0; for (let y = 8; y < 20; y++) if (z.tileAt(x, y).name === 'the edge of the cornice') b = y; if (!b || b < 12) continue; for (let y = b - n + 1; y <= b; y++) z.cells[y * z.w + x] = z.resolveTile('s'); z.cells[(b - n) * z.w + x] = z.resolveTile('x'); }   // the bite it leaves in the lip
    z.invalidate(); };
  function lip(z) {
    const c = RL.candle.where(z), fell = z.data.fell || {}; if (!c || c.held || z.lipping || c.y > 34 || c.y < 12) return; const side = Object.keys(LIP).find((k) => c.x >= LIP[k].x0 && c.x <= LIP[k].x1); if (!side || fell[side]) return; const L = LIP[side];
    if (c.t > 1.5 && z.t > (z.chipT || 0)) { z.chipT = z.t + 0.5 - 0.05 * c.t; fx.bits(z, c.x + (Math.random() - 0.5) * 30, 16, { n: 3 + Math.floor(c.t), glyphs: '·•▪', colors: ['#eef4ff'], speed: 8, life: 0.9, w: 10 }); if (c.t > 4) fx.shake(z, 2, 0.15); }
    if (c.t < SAG) return; z.lipping = true; W.log('The lip of snow sags in the middle and starts to crack.', 'c-bad'); const mid = (L.x0 + L.x1) / 2, half = (L.x1 - L.x0) / 2, cells = RL.rect(L.x0, 10, L.x1 - L.x0 + 1, 25).filter((q) => (!z.tileSolid(q.x, q.y) || z.tileAt(q.x, q.y).cornice) && Math.abs(q.x - mid) < half - 1 - (q.y - 12) * 0.35 + fx.hash(q.x >> 2, q.y, 7) * 4 && q.y < 32 + fx.hash(q.x >> 2, 1, 7) * 4);
    RL.blow(z, { cells, tell: 2, raw: RL.T.raw('snow', 'worst'), name: 'the lip of snow', hazard: true, heavy: true, onLand: () => {
      z.lipping = false; (z.data.fell = z.data.fell || {})[side] = true; fill(z, side); fx.shake(z, 14, 1); for (let n = 0; n < 9; n++) FX().powder(z, L.x0 + n * 5, 18 + (n * 7) % 14);
      fx.add(z, { life: 1.1, layer: 'air', still: true, draw(pen, t, k) { for (const q of cells) if (fx.hash(q.x, q.y - Math.floor(t * 26), 8) > 0.25 + k * 0.75) pen.put(q.x, q.y, k < 0.4 ? '█' : '▒', [244, 249, 255]); } });
      W.log((side === 'right' ? 'The whole lip comes down at once and fills up the ravine. Your candle is under there, glowing through the snow.' : 'The whole lip comes down at once and fills up the narrow crack on the left. Your candle is under there, glowing through the snow.').replace(/ Your candle.*$/, (t) => { const q = RL.candle.where(z); return q && q.held ? '' : t; }), 'c-good'); } });
  }

  // ---------------------------------------------------------------- the white field: a chest that walks about, and only its prints show
  const shyAt = (t) => ({ x: 244 + Math.sin(t * 0.31) * 20 + Math.sin(t * 0.83) * 5, y: 21 + Math.sin(t * 0.43 + 1) * 8 + Math.sin(t * 0.97) * 2 });
  function shy(z, dt) {
    if (z.data.shy) return; const q = z.shy = z.shy || { t: 0, L: [], x: 0, y: 0 }; q.t += dt * (near(q, z.player, 24) ? 2.6 : 1); const a = shyAt(q.t), l = q.L[q.L.length - 1]; q.x = Math.round(a.x); q.y = Math.round(a.y); if (!l || W.screenDist(l.x - q.x, l.y - q.y) > 3) { q.L.push({ x: q.x, y: q.y, t: z.t }); if (q.L.length > 40) q.L.shift(); }
    const c = RL.candle.where(z); if (c && !c.held && c.t > 1.5 && near(c, q, 7)) { z.data.shy = { x: q.x, y: q.y }; chestAt(z); FX().powder(z, q.x, q.y); z.float(q.x, q.y - 2, 'eep', '#ffffff', 1); W.log('A chest walks into the soft snow round your candle and sinks in up to its lid.', 'c-good'); }
  }
  const shyLook = (z) => fx.add(z, { life: 1e9, still: true, draw(pen) { if (z.data.shy || !z.shy) return; for (const q of z.shy.L) { const k = 1 - (z.t - q.t) / 16; if (k > 0) for (const i of [-1, 1]) { const t = z.tileAt(q.x + i, q.y); if (t._bg) pen.put(q.x + i, q.y, ':', fx.mix(t._bg[0], [18, 24, 42], k)); } } } });
  const LID = ['▁▂▃▃▂▁', '▐█▀▀█▌', '▐█▣▣█▌'];
  const box = (id, x, y, name, text, n, bugs) => ({ kind: 'chest', id, x, y, glyph: '▣', color: '#d8a860', sprite: LID, spriteAnchor: { x: 3, y: 2 }, footprint: true, spriteOnly: true, spriteColor: (c, i, j) => (j === 0 ? '#e6eefb' : c === '▣' ? '#ffd070' : c === '▀' ? '#5a3a24' : '#a8744a'), spriteBg: (c, i, j) => (j === 0 || i === 0 || i === 5 ? null : '#6e4630'), name, text, emptyText: 'The chest is empty now, except for some snow.', fireflies: Math.round(RL.ffBase('snow', 'creature') * n), items: [{ id: BUG, q: bugs }] });
  const chestAt = (z) => { const q = z.data.shy; if (q && !z.find('snow_shybox')) z.spawn(box('snow_shybox', q.x, q.y, 'the chest that walks', 'The chest holds its breath while you lift the lid.', 8, 5)); };

  // ---------------------------------------------------------------- how it changes when other branches are finished
  // First step: one more drift, somewhere else each time you come, always on open ground with room to walk round both ends.
  function wander(z) {
    const d = z.data, n = d.visit = (d.visit || 0) + 1, keep = [AT.arrive, ...Object.values(AT.mouths), ...AT.chimneys, AT.ledges, PEN], plain = (x, y) => { if (!z.inside(x, y)) return false; const t = z.tileAt(x, y); return !t.solid && !t.up && !t.ice && !t.slope && !t.bare && !t.onStep && t._bg && t.name === z.resolveTile('s').name; };
    for (let k = 0; k < 2500; k++) {
      const x = 24 + Math.floor(fx.hash(n, k, 3) * (z.w - 48)), y = 18 + Math.floor(fx.hash(n, k, 8) * (z.h - 34)), w = 13; if (keep.some((c) => W.screenDist(c.x - x, c.y - y) < 25) || HOMES.some((h) => Math.abs(h.x - x) < 24 && Math.abs(h.y - 3 - y) < 11)) continue; let ok = true, m = 0, all = 0; for (let j = -8; j <= 6 && ok; j++) for (let i = -w - 8; i <= w + 8; i++) { const t = z.inside(x + i, y + j) && z.tileAt(x + i, y + j); if (!t || t.solid || t.up || t.ice || t.slope || t.onStep || z.entityAt(x + i, y + j, (e) => e.solid)) { ok = false; break; } all++; if (plain(x + i, y + j)) m++; } if (!ok || m < all * 0.5) continue;
      const set = (i, j, c) => { z.cells[(y + j) * z.w + x + i] = z.resolveTile(c); }; for (let i = -w; i <= w; i++) { const tp = Math.sqrt(Math.min(1, (w - Math.abs(i) + 1) / 9)), run = Math.round(Math.sin(i / 7 + n) * 0.9), up = Math.max(1, Math.round(2.6 * tp)), dn = Math.max(1, Math.round(3 * tp)); if (tp > 0.55) { set(i, run - up - 1, 'A'); set(i, run - up - 2, 'a'); } for (let j = up; j >= 1; j--) set(i, run - j, 'D'); set(i, run, 'c'); for (let j = 1; j <= dn; j++) set(i, run + j, j === dn && dn > 1 ? 'e' : 'd'); }
      z.invalidate(); z.wander = { x, y }; console.log('[snow] the drift that moves is at', x, y); return;
    }
    console.log('[snow] no room for the drift that moves');
  }
  // Second step: it never stops snowing. You see half as far, and a yeti out there is three small lights
  const FAR2 = 38;
  function blizzard(z) {
    S.snowfall(z, 160); fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen, t) {
      const p = z.player, [x0, y0] = W.viewFrom(z, p.x, p.y);
      for (let j = 0; j < W.VIEW_H; j++) for (let i = 0; i < W.VIEW_W; i++) { const x = x0 + i, y = y0 + j, d = Math.hypot(x - p.x, (y - p.y) * AS) + Math.sin(x / 9 + t * 0.7) * 3 + Math.sin(y / 4 - t * 0.5) * 2; if (d < FAR2 || !z.inside(x, y)) continue; const k = Math.min(1, (d - FAR2) / 12); if (k < 1 && fx.hash(x, y, Math.floor(t * 3)) > k) continue; const g = 84 + Math.sin(x / 17 + y / 6 + t * 0.4) * 7; pen.put(x, y, (x * 7 + y * 13 + Math.floor(t * 9)) % 23 ? '\u00a0' : '\'', [170, 184, 210], [g, g + 9, g + 28]); }
      for (const e of z.entities) if (e.enemy === 'snowyeti' && !e.dead && Math.hypot(e.x - p.x, (e.y - p.y) * AS) > FAR2) for (const [i, j] of [[-3, -1], [3, -1], [0, 1]]) { const w = Math.sin(t * 2 + i + e.x) > -0.8; if (w) { pen.put(e.x + i, e.y + j, '*', [255, 226, 140]); pen.glow(e.x + i, e.y + j, [255, 214, 120], 0.5); } }
    } });
  }

  // ---------------------------------------------------------------- the ledges, at the foot of the frozen falls
  // Shut, the wind pours down over them and there's ice on every step. With the fur in your coat it goes past on both sides,
  // and the steps are bare and bright, one above the other, all the way up
  const windLook = (z) => fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen, t) {
    const X = AT.ledges.x, open = !!G.flag('twYetiFur'); if (Math.abs(z.player.x - X) > 90 || z.player.y > 50) return;
    for (let y = 1; y <= 8; y++) for (let x = -4; x <= 4; x++) if (open) pen.put(X + x, y, y % 2 ? '▀' : Math.abs(x) < 3 ? '\u2007' : '▪', y % 2 ? [255, 244, 214] : [216, 236, 250], y % 2 ? [96, 138, 170] : [70, 112, 146]); else if (y >= 5 && fx.hash(x, y, 4) < 0.45) pen.put(X + x, y, fx.hash(x, y, 6) < 0.5 ? '▒' : '░', [196, 222, 240]);
    for (let n = 0; n < 40; n++) { const v = (t * (0.9 + fx.hash(n, 1, 7) * 0.5) + fx.hash(n, 2, 7)) % 1, y = 1 + v * 17, u = fx.hash(n, 3, 7) * 2 - 1, x = X + u * (5 + v * 9) + (open ? Math.sign(u) * (7 + v * 5) : 0) + Math.sin(t * 3 + n) * 0.8; for (let k = 0; k < 3; k++) if (y - k > 0) pen.put(x, y - k, k ? '│' : '·', fx.mix([236, 244, 255], [110, 134, 172], Math.min(1, v * 0.8 + k * 0.2))); }
  } });
  // the first time you come out after it, some of them are waiting
  function cheer(z) {
    const p = z.player; if (!RL.dead('yeti') || z.data.cheered || !Object.values(AT.mouths).some((m) => near(m, p, 26))) return; z.data.cheered = true;
    [[-24, 1], [24, 1], [-15, 7], [16, 8]].forEach(([i, j], n) => { const c = RL.freeNear(z, p.x + i, p.y + j); if (!c || z.entities.some((o) => Math.abs(o.x - c.x) < 15 && Math.abs(o.y - c.y) < 7 && (o.seat || /yeti/.test(o.enemy || o.name || '')))) return; const q = z.spawn(S.yetiSpec(c.x, c.y, 'hold', false, { id: 'snow_cheer' + n, solid: true, desc: 'This yeti has been waiting for you to come out.', verb: null })); G.twilight.rfx.later(z, 3 + n * 0.4, () => S.yetiPose(q, 'sit', c.x > p.x)); z.float(c.x, c.y - 5, 'HAH', '#a8d4ff', 1.6); });
    W.log('Some of the yetis have been waiting outside for you. They throw up their hands when they see you, and then they sit down in the snow just like the alpha yeti.', 'c-good');
  }
  function ledges(z) {
    const p = z.player; if (z.rlCarry || z.t < 0.5 || z.tileAt(p.x, p.y).name !== 'ledges') { z.ledge = false; return; } if (z.ledge) return; if (!RL.dead('yeti')) { z.ledge = true; W.log('The wind coming down the falls goes straight through your coat, and you can\'t even get a foot on the first ledge. There\'s white fur frozen into the ice on every ledge.', 'c-warn'); return; }
    if (p.y > 7) return; z.ledge = true; if (RL.PLACES.ice) { W.log(G.flag('twYetiFur') ? 'You climb the ledges up the falls with your back to the wind, and none of it gets through the fur.' : 'The wind goes straight through your coat, but you climb the ledges anyway, bent double.', 'c-acc'); RL.go('ice'); } else W.log('The ledges go up into the wind until you can\'t see them any more.', 'muted');
  }

  // ---------------------------------------------------------------- the quiet parts: what isn't a fight
  // He sheds. Here and there a gloaming beetle has dropped out of his fur and been snowed over: a blue light down in the snow. Stand by it
  // and your candle lets it up. It sits a moment, and then it goes home, low over the snow, toward the nearest of his mouths
  const LOST = [[262, 17], [232, 34], [96, 20], [48, 24], [22, 100], [80, 104], [150, 18]];
  const lostLook = (z) => fx.add(z, { life: 1e9, still: true, draw(pen, t) { for (const q of z.lost || []) { if (q.out || Math.abs(q.x - z.player.x) > 80) continue; const a = 0.45 + 0.35 * Math.sin(t * 1.7 + q.x) + 0.5 * (q.up || 0);
    for (let j = -3; j <= 3; j++) for (let i = -6; i <= 6; i++) { const d = Math.hypot(i, j * AS) / 6, c = z.inside(q.x + i, q.y + j) && z.tileAt(q.x + i, q.y + j); if (d < 1 && c && c._bg && !c.solid) pen.put(q.x + i, q.y + j, d < 0.2 ? '•' : d < 0.55 && fx.hash(q.x + i, q.y + j, 3) < 0.3 ? '·' : '\u00a0', [226, 240, 255], fx.mix(c._bg[0], [70, 128, 240], Math.max(0, Math.min(0.9, a * (1 - d))))); } } } });
  function lost(z, dt) {
    if (z.rlCarry) return; for (const q of z.lost || []) { if (q.out) continue; q.up = Math.max(0, Math.min(1, (q.up || 0) + (near(q, z.player, 5) && RL.candle.have() ? dt / 0.9 : -dt))); if (q.up < 1) continue; q.out = true; (z.data.lost = z.data.lost || []).push(q.n);
      const m = Object.values(AT.mouths).reduce((a, b) => (W.screenDist(a.x - q.x, a.y - q.y) < W.screenDist(b.x - q.x, b.y - q.y) ? a : b)), D = Math.hypot(m.x - q.x, m.y - q.y) || 1, dx = (m.x - q.x) / D, dy = (m.y - q.y) / D;
      FX().powder(z, q.x, q.y); W.log('A gloaming beetle climbs out of the snow, shakes itself, and flies off low over the drifts. It must have fallen out of a yeti\'s fur. There\'s another one asleep underneath it, and you put that one in your pocket.', 'c-good'); G.give(BUG, 1);
      fx.add(z, { life: 4.2, layer: 'air', still: true, draw(pen, t) { const f = Math.max(0, t - 1.2), g = f * 19, wob = Math.sin(t * 7) * Math.min(1, f) * 1.6; for (let n = 6; n >= 0; n--) { const b = Math.max(0, g - n * 1.6), x = q.x + dx * b, y = q.y + dy * b - Math.min(3, f * 5) + wob * (1 - n * 0.1); if (n) pen.glow(x, y, [110, 160, 255], 0.5 - n * 0.06); else pen.put(x, y, Math.floor(t * 12) % 2 ? '%' : '*', [190, 214, 255], [38, 66, 150]); } } });
    }
  }
  // A fir lets go of its snow when you come by underneath, and whatever prints were there are gone
  function flump(z) {
    if (z.rlCarry || z.t < (z.flumpT || 4)) return; const p = z.player, l = z.flumpAt; z.flumpT = z.t + 0.4; if (l && near(l, p, 30)) return; let at = null, bd = 13; for (let j = -6; j <= 3; j++) for (let i = -12; i <= 12; i++) { const d = W.screenDist(i, j), c = z.inside(p.x + i, p.y + j) && z.tileAt(p.x + i, p.y + j); if (d > 3 && d < bd && c && c.fir) { const b = z.inside(p.x + i, p.y + j + 1) && z.tileAt(p.x + i, p.y + j + 1); if (b && !b.solid) { bd = d; at = { x: p.x + i, y: p.y + j + 1 }; } } }
    if (!at) return; z.flumpAt = { x: p.x, y: p.y }; z.flumpT = z.t + 7 + Math.random() * 8;
    fx.add(z, { life: 0.45, layer: 'air', draw(pen, t, k) { for (let i = -3; i <= 3; i++) for (let n = 0; n < 3; n++) if (fx.hash(at.x + i, n, 6) > 0.25) pen.put(at.x + i, at.y - 7 + k * 7 - n, k < 0.6 ? '█' : '▓', [246, 250, 255]); } });
    G.twilight.rfx.later(z, 0.42, () => { fx.bits(z, at.x, at.y, { n: 26, glyphs: '·•°*', colors: ['#ffffff', '#dfe8f6'], speed: 18, life: 0.7, up: 5, w: 7, h: 2 }); z.float(at.x, at.y - 2, 'flump', '#eef4ff', 0.9); z.steps = (z.steps || []).filter((q) => !near(q, at, 4)); });
  }
  // While he's still about: now and then a thump behind you, and across your own prints there's one of his that wasn't there before
  const THUMP = ['  ▗ ▄ ▖  ', ' ▟█████▙ ', '▐███████▌', ' ▜█████▛ '];
  const thumpLook = (z) => fx.add(z, { life: 1e9, still: true, draw(pen) { for (const q of z.thumps || []) { const a = 1 - (z.t - q.t) / 70; if (a > 0) THUMP.forEach((r, j) => Array.from(r).forEach((c, i) => { const X = q.x + i - 4, Y = q.y + j - 2, t = c !== ' ' && z.inside(X, Y) && z.tileAt(X, Y); if (t && t._bg && !t.solid) pen.put(X, Y, c, fx.mix(t._bg[0], [22, 29, 46], 0.85 * a)); })); } } });
  function thump(z) {
    if (z.rlCarry || !RL.standing('yeti')) return; if (!z.thumpT) z.thumpT = z.t + 45; if (z.t < z.thumpT) return; const p = z.player, q = (z.steps || []).filter((o) => { const d = W.screenDist(o.x - p.x, o.y - p.y); return d > 12 && d < 24; }).pop(); if (!q) return;
    z.thumpT = z.t + 55 + Math.random() * 25; (z.thumps = (z.thumps || []).slice(-3)).push({ x: q.x, y: q.y, t: z.t }); fx.shake(z, 7, 0.35); fx.bits(z, q.x, q.y, { n: 34, glyphs: '·•°', colors: ['#ffffff', '#c4d1e6'], speed: 24, life: 0.8, up: 5, w: 9, h: 3 }); z.float(q.x, q.y - 3, 'THUMP', '#dfe8f6', 1.1); W.logOnce('snow:thump', G.pick(['You hear a THUMP behind you. When you look round, there\'s a footprint on top of one of yours, and it\'s seven times as long.', 'Something very heavy puts one foot down behind you, but when you look round there\'s only the footprint.']), 'c-warn');
  }

  // ---------------------------------------------------------------- setting it all going
  const BOXES = [['snow_box1', 30, 74, 3, 2], ['snow_box2', 84, 47, 4, 2], ['snow_box3', 64, 33, 7, 4], ['snow_box4', 18, 28, 7, 4], ['snow_box5', 12, 104, 2, 2]];
  S.life = (z) => {
    if (S.cameUp > 0 && !RL.candle.have()) z.cold = S.coldWas || 0; S.cameUp = null;   // on a lantern alone only the first cottage warms you: coming up out of another, you're as cold as you went down
    z.step = RL.step ? RL.step('snow') : 0; for (const f of [stepLook, meltLook, frost, rag, shyLook, steam, windLook, lostLook, thumpLook]) f(z); z.lost = LOST.map(([x, y], n) => { const c = (z.data.lost || []).includes(n) ? null : RL.freeNear(z, x, y); return c && { x: c.x, y: c.y, n }; }).filter(Boolean); z.homes = HOMES.concat(z.step >= 1 ? PAIRS : []).map((h) => ({ h, e: null, at: 0 }));
    for (const [id, x, y, n, b] of BOXES) z.spawn(box(id, x, y, 'a chest with snow on it', 'You brush the snow off and lift the lid.', n, b));
    for (const side in z.data.fell || {}) fill(z, side); chestAt(z);
    z.spawn(S.yetiSpec(PEN.x, PEN.y, 'stand', false, { id: 'snow_thrower', name: 'a yeti by the mark', desc: 'A yeti waiting for you to stand on the mark.' }));
    for (const [x, y] of [[203, 43], [262, 45], [264, 76]]) z.spawn(S.yetiSpec(x, y, 'stand', x > 230, { id: 'snow_crowd' + x, crowd: true, desc: 'This yeti has come to watch.' }));
    for (const [x, y] of [[104, 52], [106, 70], [170, 53], [172, 70]]) { const c = RL.freeNear(z, x, y); if (c) z.spawn({ kind: 'enemy', enemy: 'snowwolf', x: c.x, y: c.y }); }
    if (z.step >= 1) wander(z); if (z.step >= 2) blizzard(z);
    z.spawn({ kind: 'snowbear', id: 'snow_bear', x: 32, y: 52 });
    if ([1, 3, 4].every((n) => (z.data.stoves || {})[n])) for (const c of AT.chimneys) for (const s of [-1, 1]) { const q = RL.freeNear(z, c.x + s * 12, c.y + 1); if (q) z.spawn(S.yetiSpec(q.x, q.y, 'sulk', s > 0, { id: 'snow_warm' + c.x + s, desc: 'A yeti warming its hands at the chimney.' })); }
    cheer(z);
  };
  S.woodFrame = (z, dt) => {
    if (z.dying) return; cold(z, dt); if (W.zone !== z) return; steps(z); lost(z, dt); flump(z); thump(z); melting(z, dt); rink(z, dt); bear(z); lip(z); shy(z, dt); ledges(z); if (W.zone !== z) return;
    for (const q of z.homes || []) { if (q.e && !q.e.dead) continue; if (q.e) { q.e = null; q.at = z.t + 30; q.paid = true; } if (z.t >= q.at && !(q.at && near(q.h, z.player, 40))) { q.e = z.spawn({ kind: 'enemy', enemy: 'snowyeti', x: q.h.x, y: q.h.y }); Object.assign(q.e, { home: q.h, see: q.h.see, paid: q.paid }); } }
    for (const e of z.entities) if (e.crowd && e.till && z.t > e.till) { e.till = 0; S.yetiPose(e, 'stand', e.x > 230); }
    if (z.bare) z.bare = z.bare.filter((b) => z.t - b.t < 60);
  };

  // ================================================================ a stove, and Winnie
  const stovePrice = () => ({ fireflies: Math.round(RL.ffBase('snow', 'creature') * 5), items: { [BUG]: 3 } }), BLANK = ['\u00a0'.repeat(13)];
  G.registerEntityKind('snowstove', { layer: 3, verb: (e) => (e.lit ? 'warm your hands' : 'light the stove'), defaults: { solid: true, glyph: '\u00a0', color: '#ffb050', name: 'a stove', desc: 'A stove with a small window in it, for looking at the fire.' }, init(e, z) { e.sprite = BLANK; e.spriteAnchor = { x: 6, y: 0 }; e.footprint = true; e.spriteOnly = true; },
    onBump(e, z) {
      if (!e.lit && !RL.candle.have()) { W.log('You hold your lantern to the wood, but the wood\'s so cold that the flame leans away from it. You\'d need a better flame than that one.', 'c-warn'); return; }
      if (e.lit) { RL.wakeAt(z, z.player.x, z.player.y); if (!(e.saidT > z.t)) W.log('You warm your hands at the stove for a while.', 'c-acc'); e.saidT = z.t + 30; return; } const c = stovePrice();
      G.ui.dialog([note('The stove is cold. To make a fire that will last in here you\'d need fireflies, and a few gloaming beetles to keep them awake.')], [{ label: 'light it (' + G.costText(c) + ')', cls: G.canPay(c) ? 'ffbtn' : 'cant', fn: () => { const miss = G.missingFor(c); if (miss.length) { G.ui.dialog([note(G.missingText(miss))]); return; } G.pay(c); const d = G.zoneData('tw_snow'); (d.stoves = d.stoves || {})[e.n] = true; burn(z, e); RL.wakeAt(z, z.player.x, z.player.y); W.log('The fire catches with a roar, and up in the snow one more chimney starts to smoke.', 'c-good'); if ([1, 3, 4].every((n) => d.stoves[n])) W.log('All five chimneys are smoking now.', 'c-good'); } }, { label: 'leave it', esc: true, fn: () => {} }]);
    } });
  function burn(z, e) { e.lit = true; z.spawn({ kind: 'snowglow', id: 'glow2', x: e.x, y: e.y + 2, light: { radius: 9, color: '#ffa050', intensity: 0.95, flicker: 0.12 } }); fx.add(z, { life: 1e9, still: true, draw(pen, t) { for (let i = -2; i <= 2; i++) { const h = fx.hash(i, Math.floor(t * 7), 2); pen.put(e.x + i, e.y - 2, h < 0.5 ? '^' : '*', h < 0.5 ? [255, 138, 58] : [255, 208, 112]); } } }); }
  G.registerCast({ id: 'winnie', name: 'Winnie Stroud', role: 'taught the yetis to throw straight', line: 'Mind the draught.' });
  const win = (t) => ({ who: 'Winnie', text: t });
  const HELLO = [win('Come in, come in, and mind the draught! I\'m Winnie Stroud. I\'m ninety, and I\'ve been snowed in since the evening stopped. It\'s lovely to see somebody!'), win('I taught those yetis to throw, you know! Now they send you off the mark the same way every time, and it\'s only the wind that moves you about. If you give one a smack while you\'re up there he\'ll drop you early.')];
  function winnie() {
    const d = gd(G.zoneData('tw_snow')), w = G.zoneData('tw_snowcot3'), L = [], seen = G.zoneData('tw_snowcot5').seen, dead = RL.dead('yeti'), old = !!w.met; G.meet('winnie'); G.discover('n_snowwinnie');
    if (!w.met) { w.met = true; L.push(...HELLO.map((q) => Object.assign({}, q))); }
    else if (dead && !w.won) { w.won = true; L.push(win('It\'s gone ever so quiet under the mound! Did you get him to sit down? Oh, good, he does get himself worked up.'), win('Is that his fur you\'ve got? Bring it here and I\'ll sew it into the back of your coat. The wind on the falls would go through a barn door!')); }
    else if (!w.asked) { w.asked = true; L.push(win('Somebody has been burning my logs, and there are four gone. If you find out who it was, I\'d like a word with them.')); }
    else if (seen && !w.told) { w.told = true; L.push(win('So he\'s going to send a man with more logs, is he? And you say he folded up the blanket as well?'), win('If he does send a man, I hope it\'s a tall one. There\'s a shelf I can\'t reach.')); }
    else if (d.plate && !w.plate) { w.plate = true; L.push(win('Three in a row! I heard them all shouting. I did eleven once, but I was only sixty then, and the ice was better.')); }
    else L.push(win(d.best ? 'Your best is ' + d.best + ' so far. I\'ve cut you a notched stick of your own, but it\'s only a short one.' : 'Go on, have a go on the pond! You just stand on the mark, and landing on the ice doesn\'t hurt a bit.'));
    const C = G.twilight.askFor('winnie'); if (old) C.push({ label: 'ask how they throw', fn: () => G.ui.dialog(HELLO.slice(1).map((q) => Object.assign({}, q))) }); if (C.length) G.ui.dialog(L, C.concat({ label: 'say goodnight', esc: true, fn: () => {} })); else G.ui.dialog(L);
  }

  // ================================================================ the buried cottages
  // Five rooms, one each, in by the chimney and out by it. Each is drawn whole, in the black, with the snow packed round it.
  // art: [x, y, rows, { ink: { char: colour }, bg, solid, name, desc }], from the room's inside corner.
  const ZW = 133, ZH = 47, INK = { '║': '#8a6a4c', '═': '#8a6a4c', '─': '#7a5c44', '│': '#7a5c44', '*': '#ffb050' };
  const hard = { solid: true }, LOG = '#3a2a22', FLOORS = ['#2a201c', '#2c221d', '#281e1a'];
  const STOVE = (lit) => [['   ▐█▌       ', '   ▐█▌       ', ' ▄▟███████▄  ', ' █ ┌─────┐ █ ', lit ? ' █ │*^*^*│ █ ' : ' █ │     │ █ ', ' █ └─────┘ █ ', ' ▀█▀▀▀▀▀▀▀█▀ '], { ink: { '█': '#4a4852', '▐': '#4a4852', '▌': '#4a4852', '▄': '#6a6874', '▟': '#6a6874', '▀': '#34323c', '┌': '#8a8894', '─': '#8a8894', '┐': '#8a8894', '│': '#8a8894', '└': '#8a8894', '┘': '#8a8894', '*': '#ffd070', '^': '#ff8a3a' }, bg: '#1c1a20', name: 'a stove', desc: lit ? 'The stove is lit, and there\'s a fresh log in it.' : 'The stove is cold. There\'s ash in it, and room for a fire.' }];
  const BED = (quilt, desc) => [['▄▄▄▄▄▄▄▄▄▄▄▄▄▄', '▌    ▐▒░▒░▒░▒▐', '▌    ▐░▒░▒░▒░▐', '▌    ▐▒░▒░▒░▒▐', '▀▀▀▀▀▀▀▀▀▀▀▀▀▀'], { ink: { '▄': '#7a5c44', '▀': '#4e3a2c', '▌': '#7a5c44', '▐': '#7a5c44', '▒': quilt, '░': quilt, ' ': '#fff' }, bg: '#5a5664', name: 'a bed', desc }];
  const TABLE = (top, desc) => [['╔═══════════╗', '║' + top + '║', '║           ║', '╚═══════════╝', ' ▌         ▐ '], { bg: '#4a3628', ink: { '╔': '#9a7854', '╗': '#9a7854', '╚': '#9a7854', '╝': '#9a7854', '═': '#9a7854', '║': '#9a7854', '▌': '#5a4232', '▐': '#5a4232', o: '#dfe8f0', u: '#dfe8f0', '¤': '#d8a860', '@': '#e0d8c0' }, name: 'a table', desc }];
  const SHELF = (row, ink, name, desc) => [[row, '▀'.repeat(row.length)], { ink: Object.assign({ '▀': '#7a5c44' }, ink), bg: '#2e211b', name, desc }];
  const RUG = (w, h, a, b) => [Array.from({ length: h }, (_, j) => Array.from({ length: w }, (_, i) => (i === 0 || i === w - 1 ? '┊' : (i + j) % 4 ? ' ' : '◆')).join('')), { ink: { '◆': b, '┊': b, ' ': b }, bg: a, solid: false, name: 'a rug', desc: 'A rag rug, without a crumb on it.' }];
  const CHAIR = [['┌─┐', '│ │', '╘═╛'], { ink: { '┌': '#9a7854', '─': '#9a7854', '┐': '#9a7854', '│': '#9a7854', '╘': '#9a7854', '═': '#9a7854', '╛': '#9a7854' }, bg: '#3a2a20', name: 'a chair', desc: 'A chair, pushed back from the table.' }];
  const ROOMS = [
    { name: 'the first cottage', w: 58, h: 21, lit: true, stove: 16, ladder: 36, win: [29], art: [[1, -3, ...SHELF('o  u o  oo u  o', { o: '#b8c8d8', u: '#d0a070' }, 'a shelf of cups', 'A shelf with seven clean cups on it, all different.')], [42, 6, ...BED('#a04a44', 'A bed with the covers turned back.')], [25, 11, ...RUG(16, 5, '#4a2430', '#b06a5a')], [6, 11, ...TABLE('  o  ¤  o  ', 'Two bowls of soup and half a loaf are on the table, and the soup is still warm.')], [2, 12, ...CHAIR], [20, 12, ...CHAIR], [46, -3, ['¶  ¶  ¶  ¶'], { ink: { '¶': '#8a94b0' }, bg: LOG, name: 'coats on pegs', desc: 'Four coats on pegs, from a big one down to a very small one.' }], [44, 18, ['▟▖▟▖ ▗▖▗▖ ..'], { ink: { '▟': '#6a4a38', '▖': '#6a4a38', '▗': '#7a5a44', '.': '#7a5a44' }, bg: '#241b18', name: 'a row of boots', desc: 'A row of boots, lined up in order of size.' }]] },
    { name: 'the bee cottage', w: 66, h: 19, stove: 51, ladder: 41, win: [10, 28], art: [...[3, 12, 21, 30].map((x) => [x, 2, ['  ▄▄▄  ', ' ▟▒▒▒▙ ', '▟▒▒▒▒▒▙', '█▒▒▒▒▒█', '▀▀▀▄▀▀▀'], { ink: { '▄': '#d8b060', '▟': '#c89a4a', '▙': '#a87c38', '▒': '#e8c878', '█': '#b88a40', '▀': '#6a4a30' }, bg: '#7a5a2c', name: 'a straw hive', desc: 'A straw hive full of snoring bees, who have been asleep for a year.' }]), [6, 12, ...BED('#c8a048', 'A bed with a beehive at the foot of it, where you\'d expect a cat.')], [30, 11, ...TABLE(' u u u ¤ u ', 'The table is covered in jars of honey, all labelled with the same evening\'s date.')], [50, 11, ...RUG(12, 5, '#4a3a18', '#c8a048')], [45, 13, ...CHAIR]] },
    { name: 'Winnie Stroud\'s', w: 62, h: 23, lit: true, stove: 4, ladder: 52, win: [18], art: [[25, -4, ['╽ ╽ ╽ ╽ ╽ ╽ ╽ ╽ ╽ ╽ ╽ ╽', '┿ ┿ ╿ ┿ ┿ ╿ ┿ ╿ ┿ ┿ ┿ ╿', '┿ ╿ ┿ ┿ ╿ ┿ ┿ ┿ ╿ ┿ ╿ ┿'], { ink: { '╽': '#d8b888', '┿': '#e8cc9c', '╿': '#b89468' }, bg: LOG, name: 'notched sticks', desc: 'Winnie\'s notched sticks. There\'s one for every winter, with a notch for every stone that stopped in the middle ring.' }], [5, 11, ...RUG(20, 6, '#24384a', '#6aa0c0')], [10, 12, ['▗▄▄▄▖ ', '▐▒▒▒▌ ', '▐▒▒▒▙▖', '╰━━━━╯'], { ink: { '▗': '#8a6a4c', '▄': '#8a6a4c', '▖': '#8a6a4c', '▐': '#8a6a4c', '▌': '#8a6a4c', '▙': '#8a6a4c', '▒': '#7a8ab0', '╰': '#b08a60', '━': '#b08a60', '╯': '#b08a60' }, bg: '#3a3446', name: 'a rocking chair', desc: 'A rocking chair that\'s still rocking.' }], [44, 9, ...BED('#6a7ab8', 'A bed with a patchwork quilt, made out of pieces of old coats.')], [30, 17, ['(▒) (▒) (▒) (▒)', ' ▀   ▀   ▀   ▀ '], { ink: { '(': '#8a90a0', ')': '#8a90a0', '▒': '#b0b8c8', '▀': '#3a3a44' }, bg: '#4a4e5c', name: 'curling stones', desc: 'Four curling stones with handles, polished like apples.' }], [51, 17, ['  ▗▖  ', ' ▗▟▙▖ '], { ink: { '▗': '#9a7048', '▖': '#9a7048', '▟': '#b08454', '▙': '#b08454' }, bg: '#3a281c', name: 'what\'s left of the log pile', desc: 'There are three logs left, and a clean patch on the floor beside them where four more used to be.' }], [28, 8, ...TABLE('  u  @  u  ', 'A table with a pot of tea on it, two cups, and a list of curling scores in very small writing.')]] },
    { name: 'the schoolroom', w: 60, h: 20, stove: 45, ladder: 36, win: [55], art: [[8, -4, ['┌──────────────────────┐', '│  1 yeti + 1 yeti =   │', '│   (o,o)  (o,o)  run  │', '└──────────────────────┘'], { ink: { '┌': '#9a7854', '─': '#9a7854', '┐': '#9a7854', '│': '#9a7854', '└': '#9a7854', '┘': '#9a7854' }, other: '#d8e0d8', bg: '#1c2a26', name: 'a blackboard', desc: 'A blackboard with a sum on it. One yeti plus one yeti equals run.' }], ...[8, 14].flatMap((y) => [5, 18, 31].map((x) => [x, y, ['▄▄▄▄▄▄▄▄▄', '█ ▭   ▭ █', '▀▀▀▀▀▀▀▀▀'], { ink: { '▄': '#a8825c', '█': '#8a6a4c', '▀': '#4e3a2c', '▭': '#d8d0b8' }, bg: '#5a4432', name: 'a desk for two', desc: 'This desk has initials carved in it, and a very good drawing of a teacher being thrown over a wall.' }])), [50, 13, [' ▄▄▄ ', '▐▒░▒▌', ' ▀▀▀ '], { ink: { '▄': '#8a6a4c', '▐': '#8a6a4c', '▌': '#8a6a4c', '▀': '#4e3a2c', '▒': '#6ab0d8', '░': '#8ac078' }, bg: '#2a3a4a', name: 'a globe', desc: 'A globe with the whole top half coloured in white.' }]] },
    { name: 'the last cottage', w: 54, h: 20, embers: true, stove: 3, ladder: 36, win: [48], art: [[17, -3, [' . o . o . . o  ', '▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀'], { ink: { '▀': '#8a6a4c', o: '#b8bcc8', '.': '#8a90a0' }, bg: LOG, name: 'a row of pebbles', desc: 'There\'s a row of seven pebbles on the mantelpiece, in order of size and all facing the same way. The note under the last one says: "I have used four of your logs and will send a man with more."' }], [36, 6, ...BED('#5a5a6a', 'A neatly made bed. The corners are folded under like an envelope.')], [6, 12, ...TABLE('     u     ', 'There\'s one clean cup on the table, upside down on a folded cloth.')], [22, 13, ...CHAIR], [30, 14, ['▤▤▤▤▤', '▀▀▀▀▀'], { ink: { '▤': '#7a5a40', '▀': '#4a3424' }, bg: '#2c1f18', name: 'an empty log box', desc: 'An empty log box, swept clean.' }]] },
  ];
  ROOMS.forEach((R, n) => {
    const K = G.mapkit.grid(ZW, ZH, 'V', 1), leg = {}, keys = {}, NBSP = '\u00a0', X0 = (ZW - R.w) >> 1, Y0 = 4 + ((ZH - R.h) >> 1);
    const key = (o) => { const id = JSON.stringify(o); if (!keys[id]) { keys[id] = String.fromCharCode(0xE000 + Object.keys(keys).length); leg[keys[id]] = o; } return keys[id]; };
    const V = (g, col, bg, name, desc) => ({ tile: '#', solid: true, opaque: true, glyph: g, color: col, bg, name, desc });
    leg.V = V(NBSP, '#0a0c14', '#07080d', 'snow', 'Snow, packed solid.');
    // snow packed round it, darker the further from the wall; then the logs; then the boards
    for (let y = 0; y < ZH; y++) for (let x = 0; x < ZW; x++) { const dx = Math.max(X0 - 3 - x, x - (X0 + R.w + 2), 0), dy = Math.max(Y0 - 6 - y, y - (Y0 + R.h), 0) * AS, d = Math.max(0, Math.hypot(dx, dy) + (W.fx.hash(x >> 1, y, 3) - 0.5) * 1.6); if (d < 9) { const k = 1 - d / 9; K.set(x, y, key(V(NBSP, '#fff', mid('#07080d', '#5a6a88', Math.round(k * 6) / 6 * 0.75), 'snow', 'Snow, packed solid right up against the wall.'))); } }
    for (let y = -5; y <= R.h; y++) for (let x = -3; x < R.w + 3; x++) { const side = x < 0 || x >= R.w, top = y < 0, foot = y === R.h; if (!side && !top && !foot) { K.set(X0 + x, Y0 + y, key({ tile: '.', glyphs: '─' + NBSP + NBSP + NBSP + '─' + NBSP + '╴', color: ['#3e2f28'], bg: [FLOORS[y % 3]], name: 'floorboards', desc: 'Bare floorboards, cold even through your boots.' })); continue; }
      const win = top && !side && y >= -4 && y <= -2 && R.win.some((c) => Math.abs(x - c) < 5); K.set(X0 + x, Y0 + y, win ? key(V((x + y) % 5 ? NBSP : '·', '#c8d8ee', '#8a9cbc', 'a window', 'A window with nothing to see out of it but snow, right up to the top.')) : key(V(y === -5 || foot ? '▀' : side ? '║' : W.fx.hash(x, y, 2) < 0.12 ? '•' : '═', y === -5 || foot ? '#a08468' : '#5e4636', y === -5 || foot ? '#241a16' : LOG, 'a log wall', 'The gaps in the wall are stuffed with moss.'))); }
    const draw = (x, y, rows, o) => rows.forEach((row, j) => Array.from(row).forEach((c, i) => { const edge = c === ' ' && (row.slice(0, i).trim() === '' || row.slice(i).trim() === ''); if (edge && o.solid !== false) return; K.set(X0 + x + i, Y0 + y + j, key({ tile: o.solid === false ? '.' : '^', solid: o.solid !== false, glyph: c === ' ' ? NBSP : c, color: (o.ink && o.ink[c]) || o.other || INK[c] || '#c8b8a0', bg: o.bg, name: o.name, desc: o.desc })); }));
    // the way out: a ladder up the chimney, and the grey light that comes down it
    const lx = R.ladder; for (let j = 0; j < 3; j++) for (let i = -2 - j; i < 7 + j; i++) K.set(X0 + lx + i, Y0 + j, key({ tile: '.', glyph: NBSP, color: '#fff', bg: ['#6a7486', '#545c6e', '#403f4a'][j], name: 'grey light', desc: 'Grey light coming down the chimney, with a few snowflakes in it.' }));
    for (let j = -4; j <= 0; j++) for (let i = 0; i < 5; i++) K.set(X0 + lx + i, Y0 + j, key({ tile: j < 0 ? '^' : '.', solid: j < 0, glyph: i === 0 || i === 4 ? '┃' : '━', color: '#c8a070', bg: j < 0 ? '#3c4456' : '#6a7486', name: 'a ladder', desc: 'A ladder up the chimney, back to the snow.'}));
    const st = STOVE(R.lit); if (R.embers) { st[0][4] = ' █ │.,.,.│ █ '; st[1].ink['.'] = '#a04428'; st[1].ink[','] = '#803020'; st[1].desc = 'This stove is still warm, and the embers have been banked up properly.'; }
    draw(R.stove, -2, st[0], st[1]); for (const a of R.art) draw(a[0], a[1], a[2], a[3]);
    const id = 'tw_snowcot' + (n + 1), way = { x: X0 + lx + 2, y: Y0 }, sx = X0 + R.stove + 6, warm = { radius: R.lit ? 9 : 4, color: '#ffa050', intensity: R.lit ? 0.95 : 0.35, flicker: 0.12 };
    G.registerZone({ id, name: R.name, scale: 3, realm: 'snow', wakes: true, sky: false, music: 'twilight-glade', ambient: R.lit ? 0.62 : 0.5, ambientColor: '#c8c4dc', map: K.rows(), legend: leg, spawn: { x: way.x, y: way.y + 3 }, noBeetles: true,
      onEnter(z) { z.data.seen = true; S.cameUp = n; const e = z.find('stove'); if (!e.lit && (G.zoneData('tw_snow').stoves || {})[n]) burn(z, e); },
      entities: [{ kind: 'snowstove', id: 'stove', n, lit: !!R.lit, x: sx, y: Y0 + 4 }].concat(n === 2 ? [{ kind: 'npc', id: 'snow_winnie', x: X0 + 22, y: Y0 + 14, name: 'Winnie Stroud', glyph: '☻', color: '#c8b8d8', sprite: [' ☻ ', '/▓\\', ' ▀ '], spriteAnchor: { x: 1, y: 1 }, footprint: true, footprintBox: true, desc: 'A very small old woman in a very large number of cardigans.', talk: winnie }] : [], R.lit || R.embers ? [{ kind: 'snowglow', id: 'glow', x: sx, y: Y0 + 5, light: warm }] : []).concat([{ kind: 'snowglow', id: 'sky', x: way.x, y: way.y + 1, light: { radius: 5, color: '#b8c8e8', intensity: 0.6 } }]),
      onFrame(z) { const p = z.player, C = S.AT.chimneys[n]; if (p.x >= way.x - 2 && p.x <= way.x + 2 && p.y === way.y && z.t > 0.6) W.goto('tw_snow', C.x + 6, C.y + 2);   /* beside it: with `w` still held you'd walk straight back in */ } });
  });
  G.registerEntityKind('snowglow', { layer: 0, verb: () => null, defaults: { solid: false, glyph: '', color: '#000000', name: '' } });
  RL.place({ key: 'snow', name: 'the snowy forest', zone: 'tw_snow', arrive: S.AT.arrive, inside: ['tw_snowcave', 'tw_snowtop'].concat(ROOMS.map((_, n) => 'tw_snowcot' + (n + 1))) });
})();
