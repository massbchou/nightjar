// The dark forest's big ones and its ways up (62 part 1): the king spider and her rider, the old wolf Hang, the kobolds' ladder,
// the chain, the dead tree, falling back in through the leaves, the tower's own dark, and the wood after the knights.
// Everything here is called from the zones in forest.js: G.darkwood.enter, .frame, .lidEnter, .lidFrame, .thin.
// Kept in the save (zoneData('tw_dark'), G.darkwood.mem()): stolen, ladder, hang ('gone'), shafts [[x, y]], fruit, caps, sock.
(function () {
  const W = G.world, RL = G.realm, DW = G.darkwood, { AT, T, SPIDER, HANG, st, mem, cand, hyp, go, mode, act, foe, roomFor, log } = DW, fx = W.fx, A = W.CELL_ASPECT;
  Object.assign(T, {
    spider: { walk: 10, hunt: 16, sees: 66, stop: 0.95, rush: 74, winded: 1.8, sniff: 2.4, rope: 7, down: 3.4, trip: 0.45, stamp: 0.95, soft: 0.6, rides: 40, rider: RL.T.hp('forest', 'medium') * 1.3, lanes: [90, 104, 117], from: 26, to: 176 },
    hang: { round: 21, pace: 27, wait: [2.6, 4], tell: 0.95, wide: 17, here: 1.2, bite: 0.45, earth: 37, lead: 0.62, gutter: 1.6 },   // earth: how wide the ground it throws up flies; lead: a second lunge goes where you'll be in this long; gutter: how long the wind of it holds your flame down
  });

  // ================================================================ up through the leaves
  const LIDOK = '01234567yq';
  const near = (rows, x, y, chars) => { for (let r = 0; r < 60; r++) for (let j = -r; j <= r; j++) for (let i = -r * 2; i <= r * 2; i++) { if (Math.abs(j) !== r && Math.abs(i) < r * 2 - 1) continue; const row = rows[y + j]; if (row && chars.includes(row[x + i])) return { x: x + i, y: y + j }; } return null; };
  // up you go, holding on to something: view draws it. You come out on the lid over the same spot
  // The first time, every way up but the spider's wants both your hands, so the candle has to stand on the ground a moment; and that is when they have it.
  const FIRST = { 'ladder': 'the ladder', 'chain': 'the chain', 'dead tree': 'the shelves' };
  function handsFull(z, how) {
    const c = cand(z), S = st(z), p = z.player; if (mem().stolen || !FIRST[how] || !c) return false; if (c.ride) return true;
    if (c.held) { const q = RL.freeNear(z, p.x - 3, p.y + 1, 8) || p; RL.candle.down(z, q.x, q.y); W.log('You need both hands for ' + FIRST[how] + ', so you stand the candle on the ground and look up to see where it goes.'); }
    else W.log('The candle\'s still on the ground. You can\'t go without it.', 'muted');
    mem().knocked = true; mem().downs = 2; if (!S.band || S.band.kind !== 'kobolds') { S.band = null; DW.sendKobolds(z, true); } if (S.band) S.band.wait = 0.4; log('both hands for the', how, '- the theft'); return true;
  }
  function up(z, how, secs, view) {
    if (!RL.candle.have()) return W.log('You look up, but it\'s pitch black over your head. You\'d need a light that stays lit up there.', 'muted');
    if (handsFull(z, how)) return;
    const p = { x: z.player.x, y: z.player.y }, c = cand(z); if (c && !c.held) RL.candle.up(z); st(z).busy = true; log('up by the', how); mem().up = how;
    RL.carry(z, { path: [[p.x, p.y]], secs, shadow: false, height: (k) => k * k * 24, thud: false, view, onEnd(zz, short) { st(zz).busy = false; if (short) return; const at = near(G.data.zones.tw_darklid.map, p.x, p.y, LIDOK); W.goto('tw_darklid', at.x, at.y); } });
  }
  // the ladder, when it's up, is two rungs hanging out of the leaves
  const LADDER = { up: ['|=|', '|=|', ' \' '], down: ['|=|', '|=|', '|=|', '|=|', '|=|', '|=|'] };
  DW.ladder = (z, k) => {
    DW.noLadder(z); const at = RL.freeNear(z, k.x - 20, k.y + 3, 14), on = () => !!mem().ladder; if (!at) throw new Error('[forest] nowhere for the ladder at the ' + k.id);
    st(z).lad = z.spawn({ kind: 'thing', id: 'dw-ladder', x: at.x, y: at.y, solid: true, glyph: '=', color: '#c8a870', name: 'the kobolds\' ladder', sprite: on() ? LADDER.down : LADDER.up, spriteAnchor: { x: 1, y: on() ? 5 : 2 }, spriteWhole: true, footprint: on(), footprintBox: on(), verb: () => (on() ? 'climb' : null), desc: 'A ladder made of whatever was lying about.',
      onBump(e, zz) { if (!on()) return W.logOnce('dw:ladder', 'The bottom of a ladder hangs out of the leaves, but it\'s been pulled up a long way over your head.'); up(zz, 'ladder', 1.8, (pen) => { for (let j = 6; j < 32; j++) for (const [i, ch] of [[-1, '|'], [0, '='], [1, '|']]) pen.put(at.x + i, at.y - j, ch, [200, 168, 112]); }); } }); DW.clearOf(z, st(z).lad);
  };
  DW.noLadder = (z) => { const e = st(z).lad; if (e) z.remove(e); st(z).lad = null; };
  // the one in the paper hat takes bread for the lot of them. It never says a word
  const WHOLE = [['loaf', 1], ['honeycake', 1], ['lamppie', 1], ['bun', 3], ['palecap', 6]];
  const NEWHAT = ['.n.', '<ö>', '/"\\'];
  DW.newHat = (e) => { e.sprite = NEWHAT; e.name = 'the one in the hat'; e.spriteColor = (ch, i, j) => (j === 0 ? '#a8744a' : RL.kobold.spriteColor(ch, i, j, e)); e.desc = 'A kobold in a brown felt hat with a green band. It has to duck in doorways now.'; };
  DW.hatTalk = (e, z) => {
    const ask = G.twilight.askFor('paperhat');
    const S = st(z), M = mem(), some = WHOLE.filter(([id, n]) => G.qty(id) >= n), name = ([id, n]) => (n === 1 ? G.item(id).name : n + ' ' + (G.item(id).plural || G.item(id).name));
    if (S.terms) return G.ui.dialog([{ who: '', text: 'The kobold pats its stomach and then the ladder, and goes back to counting crumbs.' }], ask.length ? ask.concat([{ label: 'leave it to it', esc: true, fn: () => {} }]) : null);
    G.ui.dialog([{ who: '', text: some.length ? 'The kobold in the hat is sitting on an upturned bucket with its hands folded. It looks at your satchel, and then up into the leaves' + (M.ladder ? ', where the ladder is.' : ', where the bottom of a ladder is hanging, and then at your satchel again.') : 'The kobold in the hat is sitting on an upturned bucket with its hands folded. ' + (G.qty('palecap') ? 'It counts your pale mushrooms with one finger, and holds up ' + ['no', 'one', 'two', 'three', 'four', 'five', 'six'][6 - Math.min(6, G.qty('palecap'))] + ' more.' : 'It nods at a small pale mushroom growing by its foot, and holds up six fingers. Then it draws a big round loaf in the air with both arms, and holds up one.') + ' Then it looks up into the leaves, where the bottom of a ladder is hanging.' }],
      some.map((q) => ({ label: 'give it ' + name(q), fn: () => {
        G.take(q[0], q[1]); S.terms = true; M.ladder = true; DW.ladder(z, DW.camp(z)); log('terms with the kobolds for', q.join(' x '));
        G.ui.dialog([{ who: '', text: 'The kobold breaks everything into twenty pieces, all different sizes, and keeps the biggest. While the others argue about theirs it unhooks a string, and the ladder comes down.' + (DW.guarding(z) || !cand(z).held ? ' Nobody is looking at your candle any more.' : '') }]); } })).concat(ask, [{ label: some.length ? 'keep it' : 'leave it to its counting', esc: true, fn: () => {} }]));
  };
  // the chain on the third side of the tower
  DW.chain = (z) => { if (z.rlCarry) return; if (!RL.candle.have()) return W.logOnce('dw:chainless', 'A chain goes up into the leaves, but it\'s so dark that you can\'t even see the second link. You\'d need a light that stays lit in here.'); W.log('The chain is freezing cold, but it holds.', 'c-good'); up(z, 'chain', 2.2, (pen, x, y) => { for (let j = -12; j < 12; j++) pen.put(x + 1, Math.round(y) + j, '8', [138, 138, 152]); }); };
  DW.door = (z) => { if (RL.dead('knights')) return RL.go('tower'); W.logOnce('dw:door', 'A door with no handle. There are four round marks on it, cold to the touch, and the draught from under it smells of sawdust.'); };

  // ================================================================ down through them
  const standOn = (x, y) => { const d = G.data.zones.tw_dark; for (let r = 0; r < 30; r++) for (let j = -r; j <= r; j++) for (let i = -r * 2; i <= r * 2; i++) if ((Math.abs(j) === r || Math.abs(i) >= r * 2 - 1) && W.standable(d, x + i, y + j)) return { x: x + i, y: y + j }; return DW.ENTER; };
  // thin leaves: they sag under the first step, and on the third you're through
  DW.thin = (z, x, y) => {
    if (z.rlCarry) return; z.dwThin = z.t - (z.dwThinT == null ? -9 : z.dwThinT) < 2 ? z.dwThin + 1 : 1; z.dwThinT = z.t; fx.bits(z, x, y, { n: 5, glyphs: '\',.', colors: ['#5a5236', '#7e8a48'], speed: 8, life: 0.5 });
    if (z.dwThin === 1) W.logOnce('dw:thin', 'The leaves sag under you, and there\'s nothing below them but the dark.', 'c-bad'); if (z.dwThin < 3) return;
    const at = standOn(x, y); mem().drop = true; log('through the leaves at', x + ',' + y); W.log('The leaves give way and you fall through.', 'c-bad'); W.goto('tw_dark', at.x, at.y);
  };
  G.registerEntityKind('dwshaft', { layer: 0, verb: () => null, defaults: { glyph: ' ', color: '#ffd8b0', solid: false, name: 'a shaft of evening', desc: 'A shaft of evening light, coming down through the hole you made in the leaves.', ownLight: true },
    init(e) { e.light = { radius: 9, color: '#ffc49a', intensity: 1.25, flicker: 0.02, scaled: false, ownLight: true }; } });
  function shaft(z, x, y, fresh) {
    z.spawn({ kind: 'dwshaft', id: 'dw-shaft' + x + ',' + y, x, y }); for (const c of RL.disc(x, y, 13)) if (z.inside(c.x, c.y) && 'lpbor'.includes((z.def.map[c.y] || '')[c.x])) z.cells[c.y * z.w + c.x] = z.resolveTile('s', c.x, c.y); z.invalidate();
    fx.add(z, { life: 1e9, still: true, draw(pen, t, k) { const n = fresh ? Math.min(1, t / 1.2) : 1; for (let j = 0; j < 15; j++) for (let i = -5; i <= 5; i++) { const q = 1 - Math.abs(i) / 6; pen.glow(x + i + j * 1.1, y - j + 1, [255, 176, 128], 0.2 * q * (1 - j / 17) * n); } if (!fx.calm()) for (let i = 0; i < 5; i++) { const q = (t * 0.07 + i * 0.21) % 1; pen.put(x + 10 * (1 - q) + Math.sin(t + i * 2) * 3, y - 11 * (1 - q), '·', [255, 220, 180]); } } });
  }
  const opened = (z, x, y) => { const M = mem(); if (M.shafts.some(([a, b]) => hyp({ x: a, y: b }, { x, y }) < 16)) return; M.shafts.push([x, y]); shaft(z, x, y, true); log('a shaft of evening at', x + ',' + y); };

  // ================================================================ the king spider
  // She paces the middle lane of the avenue with her rider up. In a lane with her: stick up, all eight feet stop, and she comes
  // the length of it. e.mode: walk, stop, rush, winded; without the rider: seek, sniff, home, rope
  const poseS = (e, still) => { const k = still ? 0 : (e.legs || 0) % 8 < 4, r = e.rider > 0; if (!r && e.mode === 'stop') { e.sprite = Math.floor(e.mt * 14) % 2 ? SPIDER.aloneA : SPIDER.aloneB; return; } e.sprite = r ? (e.mode === 'stop' ? SPIDER.stop : k ? SPIDER.a : SPIDER.b) : k ? SPIDER.aloneA : SPIDER.aloneB; };
  // the kobolds' cords across her lanes: the first one between her and where she'd run to, or null
  const cordAt = (z, x, y) => { const t = z.cells[y * z.w + x]; return !!t && t.name === 'a cord'; }, cordOn = (z, x0, y, dir, far) => { for (let i = 10; i < far; i++) if (cordAt(z, x0 + dir * i, y)) return x0 + dir * i; return null; };
  function trip(z, e, x) {   // over she goes, rider and all, and the cord with her
    for (let j = -8; j <= 8; j++) if (cordAt(z, x, e.y + j)) z.cells[(e.y + j) * z.w + x] = z.resolveTile('m', x, e.y + j); z.invalidate(); e.tripped = true; mem().tripped = true; mode(e, 'winded'); e.acc = 0; e.spill = z.t; fx.shake(z, 7, 0.45);
    fx.bits(z, e.x + e.dir * 6, e.y + 1, { n: 46, glyphs: '.,\':°', colors: ['#5e5040', '#8a7a60', '#b8f070'], speed: 38, life: 0.9, up: 5, h: 4, dir: e.dir > 0 ? 0 : Math.PI, spread: 0.8 }); const X = x, Y = e.y; fx.add(z, { life: 0.7, layer: 'air', draw(pen, t, k) { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) pen.put(X + Math.sin(i * 0.8 + t * 20) * 3 * (1 - k), Y + s * (2 + i * 0.7 + k * 3), '~', fx.fade([184, 240, 112], 1 - k)); } });
    W.logOnce('dw:trip', 'The spider trips over the cord with all eight legs and comes down with a CRASH.', 'c-good'); log('she trips over a cord at', x + ',' + e.y);
    if (e.rider > 0) G.data.enemies.twkingspider.onDamage(e, Math.round(T.spider.rider * T.spider.trip), {}, z);
  }
  const thinAve = AT.thin.find((c) => c.id === 'ave');
  act('twkingspider', (e, z, dt) => {
    const p = z.player, Q = T.spider, c = cand(z), S = st(z); e.mt = (e.mt || 0) + dt; if (e.rider == null) { e.rider = Q.rider; mode(e, 'walk'); e.dir = 1; } const inAve = p.x > Q.from - 6 && p.x < Q.to + 6 && p.y > 82 && p.y < 126;
    if (e.mode === 'stop') return poseS(e, true);
    if (e.mode === 'stamp') { e.sprite = SPIDER.up; if (e.mt > Q.stamp + 0.6) mode(e, 'walk'); return; }
    if (e.mode === 'rush') {
      e.acc = (e.acc || 0) + Q.rush * dt; const ok = roomFor(z, 'spider');
      while (e.acc >= 1) {
        e.acc -= 1; e.legs = (e.legs || 0) + 1; if (!e.struck && Math.abs(p.x - e.x - e.dir * 4) <= 5 && Math.abs(p.y - e.y) <= 2) { e.struck = true; RL.hurt(z, { raw: RL.T.raw('forest', 'heavy'), name: 'the king spider', by: e, heavy: true, knock: { dx: 0, dy: p.y < e.y ? -1 : 1, n: 2 } }); if (W.zone !== z || z.dying) return; }
        const x = e.x + e.dir; if (!e.tripped && cordAt(z, x + e.dir * 3, e.y)) { trip(z, e, x + e.dir * 3); break; } if (Math.abs(x - e.x0) > e.far || x < Q.from - 4 || x > Q.to + 2 || !ok[e.y * z.w + x]) { mode(e, 'winded'); e.acc = 0; fx.bits(z, e.x + e.dir * 8, e.y + 2, { n: 34, glyphs: '.,\':°', colors: ['#5e5040', '#8a7a60'], speed: 34, life: 0.8, up: 3, h: 4, dir: e.dir > 0 ? 0 : Math.PI, spread: 0.9 }); fx.shake(z, 5, 0.3); break; }
        if (Math.abs(x - p.x) >= 7 || Math.abs(e.y - p.y) > 2) e.x = x; else { mode(e, 'winded'); e.acc = 0; break; }
      }
      if (Math.floor(e.x / 3) !== e.dust) { e.dust = Math.floor(e.x / 3); fx.bits(z, e.x - e.dir * 6, e.y + 2, { n: 5, glyphs: '.,\'', colors: ['#5e5040'], speed: 10, life: 0.5, up: 2, h: 3 }); } return poseS(e);
    }
    if (e.mode === 'winded') { poseS(e, true); if (e.mt > (e.tripped ? Q.down : Q.winded)) { e.tripped = false; mode(e, e.rider > 0 || e.fury ? 'walk' : 'seek'); } return; }
    if (e.mode === 'walk') {
      if (e.fury && !inAve) { e.fury = false; mode(e, 'home'); return; }
      if (inAve) e.waited = (e.waited || 0) + dt;   // her very first run at you is across one of the cords, if there's one to be had
      const lane = Q.lanes.reduce((a, b) => (Math.abs(b - p.y) < Math.abs(a - p.y) ? b : a)), l = Math.abs(p.x - e.x); poseS(e);
      if (inAve && Math.abs(e.y - p.y) <= 4 && Math.abs(e.y - lane) <= 1 && l < Q.sees && l > 10 && e.mt > 1.4 && (mem().tripped || e.waited > 16 || cordOn(z, e.x, e.y, Math.sign(p.x - e.x), l + 12) != null) && !DW.safeAt(z, p.x, p.y) && W.lineClear(z, e.x, e.y, p.x, e.y)) {
        e.dir = p.x < e.x ? -1 : 1; mode(e, 'stop'); e.struck = false; e.tripped = false; e.x0 = e.x; e.far = Math.min(l + 24, 92); e.left = e.dir < 0; const cells = RL.rect(e.dir > 0 ? e.x + 9 : e.x - 9 - e.far, e.y - 2, e.far, 5); if (e.rider > 0) W.logOnce('dw:spider', 'The rider puts its stick up, and the spider stops with all eight feet at once.', 'c-bad'); else W.logOnce('dw:spiderself', 'The spider stops by herself, with all eight feet at once.', 'c-bad');
        z.telegraph(cells.filter((q) => z.inside(q.x, q.y) && !z.tileSolid(q.x, q.y)), Q.stop, () => { if (!e.dead && e.mode === 'stop') mode(e, 'rush'); }, '#8a2a22', { style: 'lane', full: true }); return;
      }
      // to your lane if you're among the trunks, or up and down her own
      if (inAve && Math.abs(e.y - lane) > 1) { go(e, z, { x: G.clamp(e.x, Q.from + 8, Q.to - 8), y: lane }, Q.hunt, dt, { kind: 'spider', near: 1 }); e.mt = Math.min(e.mt, 1); return; }
      if (e.fury && e.mt > 0.5 && hyp(e, p) < 14) {   // by herself and close to: she comes up on her back legs and comes down again
        mode(e, 'stamp'); e.left = p.x < e.x; W.logOnce('dw:stamp', 'The spider rears up on her back four legs, with the front four over your head.', 'c-bad');
        RL.blow(z, { cells: RL.disc(e.x, e.y, 30), tell: Q.stamp, raw: RL.T.raw('forest', 'medium'), name: 'the king spider', by: e, onLand() { if (e.dead) return; fx.shake(z, 5, 0.3); fx.wave(z, e.x, e.y + 2, { r: 17, t: 0.35, glyphs: '.,:', color: '#8a7a60' }); fx.bits(z, e.x, e.y + 2, { n: 26, glyphs: '.,\'°', colors: ['#5e5040', '#8a7a60'], speed: 26, life: 0.7, up: 5, h: 3 }); mode(e, 'winded'); poseS(e, true); } }); return;
      }
      if (inAve && l <= 10) { go(e, z, { x: G.clamp(p.x + (e.x > p.x ? 30 : -30), Q.from, Q.to), y: lane }, Q.hunt, dt, { kind: 'spider', near: 2 }); return; }
      if (!e.goal || Math.abs(e.goal.x - e.x) < 4) e.goal = { x: e.x < 100 ? Q.to - 12 : Q.from + 10, y: 104 }; if (go(e, z, e.goal, Q.walk, dt, { kind: 'spider', near: 3 }) === 'stuck') e.goal = null; return;
    }
    poseS(e);
    if (e.mode === 'seek') {   // the brightest thing she can see
      if (!c || c.held || (c.ride && c.ride.carried)) { if (e.mt > 5) mode(e, 'home'); poseS(e, true); return; }
      if (go(e, z, c, Q.hunt, dt, { kind: 'spider', near: 9 }) !== false) { mode(e, 'sniff'); W.logOnce('dw:sniff', 'The spider feels all round your candle with her front feet, but she can\'t find anything on it to eat.'); } return;
    }
    if (e.mode === 'sniff') { e.legs = Math.floor(e.mt * 6); if (e.mt > Q.sniff) mode(e, 'home'); return; }
    if (e.mode === 'home') { if (go(e, z, { x: thinAve.x, y: thinAve.y }, Q.hunt, dt, { kind: 'spider', near: 2 }) !== false) { mode(e, 'rope'); rope(z, e); W.logOnce('dw:rope', 'The spider stops under a thin place in the leaves, where her own rope hangs down, and starts to gather it in.', 'c-good'); } return; }
    if (e.mode === 'rope') { poseS(e, true); if (e.mt > Q.rope) { log('the king spider goes home by herself'); rise(z, e); } }
  });
  const rope = (z, e) => fx.add(z, { life: 60, layer: 'air', until: () => e.dead || e.mode !== 'rope', draw(pen, t) { for (let j = 5; j < 26; j++) pen.put(e.x + Math.sin(t * 2 + j * 0.2) * 0.5, e.y - j, '│', [216, 208, 232]); } });
  const spiderUp = (pen, x, y) => { SPIDER.aloneA.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== ' ') pen.put(x - 8 + i, y - 9 + j, ch, ch === 'o' || ch === 'O' ? [255, 90, 58] : [138, 106, 132], i > 4 && i < 12 ? [26, 18, 28] : null); })); for (let j = 9; j < 24; j++) pen.put(x, y - j, '│', [216, 208, 232]); };
  function rise(z, e) { const x = e.x, y = e.y; z.remove(e); fx.add(z, { life: 1.6, layer: 'air', draw(pen, t, k) { spiderUp(pen, x, y + 5 - k * k * 26); } }); st(z).later.push({ t: z.t + 1.2, fn: () => opened(z, thinAve.x, thinAve.y) }); }
  const roped = DW.roped = (z) => z.entities.find((e) => e.enemy === 'twkingspider' && !e.dead && e.mode === 'rope' && hyp(e, z.player) < 17);
  // the empty saddle. Get up in it while she's down, or while she's going about her business, and she takes you home along the avenue at a gallop
  const saddle = (z) => z.entities.find((e) => e.enemy === 'twkingspider' && !e.dead && !(e.rider > 0) && ['winded', 'seek', 'sniff', 'home'].includes(e.mode) && hyp(e, z.player) < 14);
  DW.saddle = (z) => !!saddle(z);
  RL.hand({ id: 'dwsaddle', name: 'the empty saddle', color: '#d8b070', auto: true, verb: 'get up in the empty saddle', can: (z) => z.id === 'tw_dark' && RL.candle.have() && !z.rlCarry && !!saddle(z), use(z) {
    const e = saddle(z); if (!e) return false; const f = DW.field(z, 'spider', thinAve.x, thinAve.y).d, path = [[z.player.x, z.player.y]]; let x = e.x, y = e.y; if (f[y * z.w + x] >= 1e9) return false;
    for (let n = 0; n < 900 && hyp({ x, y }, thinAve) > 2; n++) { path.push([x, y]); let b = f[y * z.w + x], q = null; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const v = f[(y + j) * z.w + x + i]; if (v < b) { b = v; q = [x + i, y + j]; } } if (!q) break; [x, y] = q; }
    path.push([thinAve.x, thinAve.y]); let far = 0; for (let i = 1; i < path.length; i++) far += Math.hypot(path[i][0] - path[i - 1][0], (path[i][1] - path[i - 1][1]) * A); const secs = Math.max(1.2, far / T.spider.rides); z.remove(e); st(z).busy = true; log('up in the saddle,', Math.round(far), 'columns to her rope'); G.discover('n_dwspider');
    W.log('You put a foot on her knee and swing yourself up. The spider waits politely until you\'ve sat down, and then she sets off.', 'c-good'); let px = e.x, L = e.left;
    RL.carry(z, { path, secs, shadow: false, thud: false, height: () => 3, view(pen, X, Y) { if (Math.abs(X - px) > 0.3) L = X < px; px = X; const rows = Math.floor(z.t * 9) % 2 ? SPIDER.aloneA : SPIDER.aloneB; rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== ' ' && !(i === 8 && j === 0)) pen.put(Math.round(X) - 8 + i, Math.round(Y) + 1 + j, ch, ch === 'o' || ch === 'O' ? [255, 90, 58] : [138, 106, 132], i > 4 && i < 12 ? [26, 18, 28] : null); })); if (Math.floor(z.t * 12) % 2) fx.bits(z, X + (L ? 7 : -7), Y + 8, { n: 2, glyphs: '.,', colors: ['#5e5040'], speed: 9, life: 0.4, up: 3 }); },
      onEnd(zz, short) { st(zz).busy = false; if (short || zz !== W.zone) return; W.logOnce('dw:ridden', 'The spider stops under a thin place in the leaves, takes hold of a rope and climbs up it with you on her back.', 'c-good'); up(zz, 'spider', 2, spiderUp); } }); return true; } });
  RL.hand({ id: 'dwleg', name: 'her back leg', color: '#d8d0e8', auto: true, verb: 'take hold of her back leg', can: (z) => z.id === 'tw_dark' && RL.candle.have() && !!roped(z), use(z) { const e = roped(z); if (!e) return false; z.remove(e); W.log('You take hold of a back leg, and the spider doesn\'t seem to mind.', 'c-good'); up(z, 'spider', 2, spiderUp); return true; } });
  G.data.enemies.twkingspider.onDamage = (e, n, opts, z) => {
    if (!(e.rider > 0)) {   // strike her, and she'll fight for herself. She's only soft underneath, when she's down or getting her breath
      if (e.mode === 'winded' && z.t - (e.spilt == null ? -9 : e.spilt) < 1.6) return 0;   // the rest of the blow that had the rider off
      if (!e.fury) { e.fury = true; W.log('The spider turns round to see who hit her.', 'c-bad'); log('she fights for herself'); mode(e, 'walk'); e.mt = 1; }
      if (e.mode === 'winded') return Math.round(n * T.spider.soft); W.logOnce('dw:hide', 'Your blow rings off the spider\'s back like a dropped pan and hardly hurts her, so she must be softer underneath.'); return Math.max(1, Math.round(n * 0.2)); }
    e.rider -= n; e.hitT = 0.14; z.float(e.x, e.y - 4, Math.round(n), '#f4d35e', 0.55); if (e.rider > 0) return 0; mode(e, 'winded'); e.spilt = z.t; poseS(e, true); log('the rider is off');
    W.log('The rider falls off and runs away between the trunks without its stick. The spider doesn\'t even look round.', 'c-good'); const x = e.x, y = e.y - 3, s = e.dir > 0 ? -1 : 1;
    fx.add(z, { life: 2.4, layer: 'air', draw(pen, t) { const X = x + s * t * 24, Y = y + Math.min(5, t * 9); pen.put(X, Y, 'ö', [200, 255, 176]); pen.put(X, Y + 1, Math.floor(t * 9) % 2 ? 'A' : '^', [106, 154, 74]); } }); fx.bits(z, x, y, { n: 14, glyphs: '/|\'', colors: ['#d8b070'], speed: 18, life: 0.7, up: 5 }); return 0;
  };
  G.data.enemies.twkingspider.onDeath = (e, z) => { const x = e.x, y = e.y; fx.add(z, { life: 5, draw(pen, t, k) { ['  \\ | | /  ', '   \\\\|//   ', '  (;:;:)   '].forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== ' ') pen.put(x - 5 + i, y - 1 + j, ch, fx.fade([138, 106, 132], 1 - k)); })); } }); W.log('The spider\'s legs fold up like an umbrella.', 'c-good'); };

  // ================================================================ Hang
  // The old wolf of the black heart. You never see it: you see which of your lights it is standing in front of. It comes when the
  // candle is in your hand and stays out while the candle stands. e.mode: round, bite (at a beetle), glint, here, out
  const H = AT.heart, clearing = (x, y) => DW.inE(x, y, H, H.cx, H.cy);
  function hangComes(z) {
    const S = st(z); if (mem().hang === 'gone' || S.hang || !cand(z)) return; const p = z.player, a = Math.atan2((p.y - H.y) * A, p.x - H.x) + 2.4, q = RL.freeNear(z, H.x + Math.cos(a) * 20, H.y + Math.sin(a) * 9, 12); if (!q) return;
    S.hang = foe(z, 'twhang', q.x, q.y, { mode: 'round', a, next: 3, hp: 3, footprint: false, solid: false, drops: {} }); S.hang.solid = false; S.hang.hp = S.hang.maxHp = 3; W.log('Something breathes out, quite close to you.', 'c-bad'); log('Hang comes');
  }
  act('twhang', (e, z, dt) => {
    const p = z.player, Q = T.hang, c = cand(z), S = st(z); e.mt = (e.mt || 0) + dt; e.engaged = e.mode !== 'out';
    const light = DW.stands(z) && RL.candle.lit(z, e.x, e.y), pose = () => { e.sprite = HANG[e.left ? 'l' : 'r']; }, at = (x, y) => { const d = hyp(e, { x, y }), n = Math.min(d, Q.pace * dt); if (d < 0.6) return true; e.fxp = e.fxp || { x: e.x, y: e.y }; e.fxp.x += (x - e.fxp.x) / d * n; e.fxp.y += (y - e.fxp.y) / d * n; if (Math.abs(x - e.x) > 1) e.left = x < e.x; e.x = Math.round(e.fxp.x); e.y = Math.round(e.fxp.y); pose(); return d < 1.5; };
    if (clearing(p.x, p.y) > 2.6) { if ((e.far = (e.far || 0) + dt) > 4) { z.remove(e); S.hang = null; for (const b of RL.beetle.out(z)) b.hidden = !!b.snuffed; } return; } e.far = 0;
    if (DW.stands(z) && clearing(c.x, c.y) < 2) { if (e.mode !== 'out' && e.mode !== 'glint') { mode(e, 'out'); W.logOnce('dw:hangout', 'Whatever it is won\'t come near while the candle is standing there, and it lies down close by to wait.'); } }
    else if (e.mode === 'out') { mode(e, 'round'); e.next = 2.2; }
    if (e.mode === 'out') { const a = e.a; at(H.x + Math.cos(a) * 46, H.y + Math.sin(a) * 21); return; }
    // once it's hurt it lunges twice running, and only the second leaves it standing there. It's only there to be hit while its feet are on the ground: biting, or landed. Never solid on top of you, so it can't hold you
    e.footprint = e.solid = (e.mode === 'here' && (e.hp > 2 || !!e.twice)) || e.mode === 'bite'; if (e.solid && W.spriteCells(e).some((q) => q.x === p.x && q.y === p.y)) e.solid = false;
    if (e.mode === 'here') { if (e.hp < 3 && !e.twice) { if (e.mt > 0.35) { e.twice = true; lunge(z, e); } return; } if (e.mt > Q.here) { e.twice = false; mode(e, 'round'); e.next = G.rand(Q.wait[0], Q.wait[1]); } return; }
    if (e.mode === 'glint') return;
    if (e.mode === 'bite') {
      const b = e.prey; if (!b || b.dead) { lunge(z, e); return; } if (!at(b.x + (e.left ? 8 : -8), b.y) && e.mt < 2.5) return; e.chomp = (e.chomp || 0) + dt; if (e.chomp < Q.bite) return; e.chomp = 0;
      z.remove(b); z.data.rlBeetles = RL.beetle.out(z).map((q) => [q.x, q.y]); fx.bits(z, b.x, b.y, { n: 8, glyphs: '·\'', colors: ['#8ab0ff', '#e890c8'], speed: 14, life: 0.5 }); W.logOnce('dw:snap', 'There\'s a snap, and one of your lights goes out for good.', 'c-bad'); log('Hang bites a light out'); lunge(z, e); return;
    }
    e.a += dt * 1.15 * (e.turn || 1); at(p.x + Math.cos(e.a) * Q.round, p.y + Math.sin(e.a) * Q.round / A); if (e.mt < e.next) return;
    const L = RL.beetle.out(z).filter((b) => clearing(b.x, b.y) < 1.8 && hyp(b, p) > 7), b = L[Math.floor(Math.random() * L.length)]; e.bitten = !e.bitten; if (b && e.bitten) { mode(e, 'bite'); e.prey = b; } else lunge(z, e);
  });
  function lunge(z, e) {
    const Q = T.hang, p = z.player, v = st(z).pace || [0, 0], to = { x: p.x, y: p.y };
    // the second of two is for where you're running to: turn, or stop
    if (e.twice) { let n = 0; for (let i = 1; i <= 12; i++) { const x = Math.round(p.x + v[0] * Q.lead * i / 12), y = Math.round(p.y + v[1] * Q.lead * i / 12); if (!z.inside(x, y) || z.tileSolid(x, y)) break; to.x = x; to.y = y; n = i; } if (n) log('it leads you by', to.x - p.x, to.y - p.y); }
    mode(e, 'glint'); e.left = p.x < e.x; e.sprite = HANG[e.left ? 'l' : 'r']; e.turn = Math.random() < 0.5 ? 1 : -1;
    // round where it comes down the ground flies up: get right away from it, or have that
    const near = new Set(RL.disc(to.x, to.y, Q.wide).map((c) => c.y * z.w + c.x)); RL.blow(z, { cells: RL.disc(to.x, to.y, Q.earth).filter((c) => !near.has(c.y * z.w + c.x) && z.inside(c.x, c.y) && !z.tileSolid(c.x, c.y)), tell: Q.tell, raw: RL.T.raw('forest', 'chip'), name: 'a faceful of earth', by: e, heavy: false, color: '#5a4a34', onLand(zz) { const c = cand(zz); if (c && c.held) { st(zz).gutter = Q.gutter; fx.bits(zz, to.x, to.y, { n: 34, glyphs: '.,:\'', colors: ['#6e5a40', '#8a7a60'], speed: 46, life: 0.55, up: 6, w: 14, h: 6 }); } } });
    RL.blow(z, { cells: RL.disc(to.x, to.y, Q.wide), tell: Q.tell, raw: RL.T.raw('forest', 'heavy'), name: 'something in the dark', by: e, heavy: true, knock: 2, onLand(zz, how) {
      if (e.dead) return; const s = e.x < to.x ? -1 : 1, q = { x: to.x + s * (how === 'hit' ? 12 : 5), y: to.y }; e.x = q.x; e.y = q.y; e.fxp = null; mode(e, 'here'); fx.bits(zz, to.x, to.y, { n: 30, glyphs: '.,\':', colors: ['#45414e', '#5a5464'], speed: 26, life: 0.7, up: 3, w: 10, h: 2 }); fx.shake(zz, 5, 0.25);
    } });
  }
  G.data.enemies.twhang.onDamage = (e, n, opts, z) => {
    if (!(z.t - (e.hurtT == null ? -9 : e.hurtT) > 0.6)) return 0; e.hurtT = z.t; e.hp -= 1; e.hitT = 0.2; fx.bits(z, e.x, e.y, { n: 16, glyphs: '\'`,', colors: ['#5a5464', '#8a8494'], speed: 20, life: 0.6, up: 2 }); log('Hang struck,', e.hp, 'left');
    if (e.hp > 0) { W.log(e.hp === 2 ? 'You hit something big and solid, and it grunts.' : 'You hit it hard, and it yelps.', 'c-good'); mode(e, 'round'); e.twice = false; e.next = 2.4; e.a += Math.PI; return 0; }
    const S = st(z); z.remove(e); S.hang = null; mem().hang = 'gone'; for (const b of RL.beetle.out(z)) b.hidden = !!b.snuffed; W.log('You hear claws run up the far side of the dead tree and away over the leaves above your head.', 'c-good');
    fx.add(z, { life: 1.6, layer: 'air', draw(pen, t, k) { const q = fx.fade([230, 236, 210], 1 - k * 0.6); pen.put(H.x + 9, H.y - k * 18, '°', q); pen.put(H.x + 11, H.y - k * 18, '°', q); } }); return 0;
  };
  G.data.enemies.twhang.desc = 'You can\'t see anything there.';
  // what it is standing in front of is dark: beetles, and any ground your own flame reaches
  function hangFrame(z) {
    const e = st(z).hang, L = RL.beetle.out(z); if (!e || e.dead) return; const on = new Set(e.mode === 'out' ? [] : W.spriteCells(e).map((c) => c.y * z.w + c.x)); for (const b of L) b.hidden = !!b.snuffed || on.has(b.y * z.w + b.x);
  }
  const hangPicture = (z) => fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen) {
    const e = st(z).hang; if (!e || e.dead || e.mode === 'out') return; const eye = e.mode === 'glint' || e.mode === 'here', s = e.left ? -1 : 1;
    for (const c of W.spriteCells(e)) if (z.inside(c.x, c.y) && RL.beetle.out(z).some((b) => b.hidden && Math.abs(b.x - c.x) <= 1 && b.y === c.y)) pen.put(c.x, c.y, ' ', [5, 4, 7], [5, 4, 7]);
    if (eye) { pen.put(e.x + s * 9, e.y - 1, '°', [230, 236, 210]); pen.put(e.x + s * 11, e.y - 1, '°', [230, 236, 210]); }
  } });
  function stairs(z) {
    z.spawn({ kind: 'thing', id: 'dw-stairs', x: H.x - 10, y: H.y - 1, solid: true, glyph: '=', color: '#a89a78', name: 'shelves of fungus', sprite: ['__ ', ' __'], spriteAnchor: { x: 1, y: 1 }, verb: () => 'climb', desc: 'Shelves of fungus that go up the dead tree like stairs.', onBump(e, zz) {
      const c = cand(zz); if (!c || !c.held) return W.logOnce('dw:stairs', 'The fungus goes up the dead tree like stairs, but you\'d need a light in your hand to see where the next one is.');
      if (mem().hang !== 'gone') { if (!st(zz).hang) hangComes(zz); return W.logOnce('dw:hangstairs', 'You put your foot on the first shelf, and something growls right behind you. You can\'t climb with your back to it.', 'c-bad'); } up(zz, 'dead tree', 2.2);
    } });
  }

  // ================================================================ the tower's foot, the old wall, small things
  const KEYID = 'boxkey';
  G.registerItem({ id: KEYID, name: 'a key out of a burst box', carried: true, color: '#d8c890', desc: 'An iron key on a wooden tag. The tag says 1ST DOOR, UP THERE, with an arrow.', meta: { cat: 'carried', art: '\n   .--.\n  ( () )======#=#\n   \'--\'       # #' } });
  G.registerItem({ id: 'loaf', name: 'a loaf of bread', plural: 'loaves of bread', heal: 90, color: '#e0b070', desc: 'A dark, heavy loaf of bread. There\'s enough for twenty, if they don\'t mind small pieces. (heals 90)', meta: { cat: 'food', art: ['    ______', '  .\'/ / / \'.', '  / / / / / \\', ' (___________)', '  \'---------\''].join('\n') } });
  G.registerItem({ id: 'palecap', name: 'a pale mushroom', plural: 'pale mushrooms', heal: 12, color: '#e4e4cc', desc: 'A pale mushroom that tastes of cellars. It still glows a little in your satchel. (heals 12)', meta: { cat: 'food', art: ['     .--.', '   .\'    \'.', '  (__.--.__)', '     |  |', '     (__)'].join('\n') } });
  G.registerItem({ id: 'druidpear', name: 'a druid\'s pear', plural: 'druid\'s pears', heal: 130, color: '#ff9a5a', desc: 'A small orange pear, picked off a druid. (heals 130)', meta: { cat: 'food', art: ['       \\,', '       |', '      .-.', '     /   \\', '    (     )', '     \'---\''].join('\n') } });
  G.registerItem({ id: 'bramblebread', name: 'bramble bread', plural: 'bramble breads', heal: 160, color: '#8a5a8a', desc: 'Black kobold bread with blackberries in it. There\'s one thorn in every loaf, and you always get it. (heals 160)', meta: { cat: 'food', art: ['    .-~~~-.', '   / * o * \\', '  | o * . o |', '  (_*__o__*_)<', '   \'-------\''].join('\n') } });
  G.registerItem({ id: 'oddsock', name: 'your own left sock', carried: true, color: '#c87a5a', desc: 'Your own left sock. You were wearing it this morning.', meta: { cat: 'carried', art: ['   .----.', '   |====|', '   |    |', '   |    \'--.', '   \'.  o    )', '     \'-----\''].join('\n') } });
  G.registerEntityKind('dwcap', { layer: 1, verb: () => 'pick it', defaults: { glyph: '♠', color: '#f0f0d8', solid: false, name: 'a mushroom', desc: 'A mushroom small enough to pick.', light: { radius: 1.2, color: '#c8d8c0', intensity: 0.7 } },
    onStep(e, z) { z.remove(e); (mem().caps = mem().caps || {})[e.id] = G.state.playTime; G.give('palecap', 1); z.float(e.x, e.y, '+1', '#e4e4cc', 0.8); } });
  function towerFrame(z, dt) {   // the planks shake twice a minute, and all the way round something high up is crying
    const S = st(z), p = z.player, k = DW.inDark(p.x, p.y); if (k > 1) return; S.cry = (S.cry == null ? 3 : S.cry) - dt; S.quake = (S.quake == null ? 9 : S.quake) - dt; W.logOnce('dw:dark', 'It gets much darker here. The candle shrinks to a tiny bead of light, and when you look round you can\'t see the way you came.', 'c-bad');
    if (S.cry <= 0) { S.cry = 14; fx.add(z, { life: 2.6, layer: 'air', anywhere: true, draw(pen, t, q) { const X = AT.tower.x, n = Math.floor(t * 5); for (let i = 0; i < 5; i++) if (i < n) pen.put(X - 4 + i * 2 + Math.sin(t * 2 + i), Math.max(p.y - 20, AT.tower.y - 30) + Math.sin(i + t), i % 2 ? 'o' : 'O', fx.fade([150, 140, 176], (1 - q) * 0.8)); } }); W.logOnce('dw:cry', 'High up over your head, something is crying.'); }
    if (S.quake <= 0) { S.quake = 30; if (p.y < AT.tower.y - 6 && Math.abs(p.x - AT.tower.x) < 26) { fx.shake(z, 4, 0.7); W.logOnce('dw:quake', 'The planks have just shaken from top to bottom, and there\'s heat coming through them.'); } }
  }
  function wallFrame(z, dt) {   // something large on the other side of the old wall. It stops when you stop
    const S = st(z), p = z.player, by = p.x < 34 && p.y > 58 && p.y < 96; if (!by) return; const moving = W._stillT < 0.35; S.breath = (S.breath || 0) + (moving ? dt : 0); if (S.breath > 1.5) { S.breath = 0; const x = G.clamp(p.x - 5, 2, 330); fx.add(z, { life: 1.1, layer: 'air', anywhere: true, draw(pen, t, k) { for (let i = 0; i < 4; i++) pen.put(x - i - t * 3, p.y - 1 - Math.sin(i + t * 3) * 0.7, '~', fx.fade([126, 122, 140], (1 - k) * (1 - i * 0.18))); } }); W.logOnce('dw:breath', 'Something large is breathing on the other side of the wall, and it goes along when you do.'); S.told = true; }
    if (!moving && S.told) { S.told = false; W.logOnce('dw:stopped', 'You stop, and the breathing stops too.'); }
  }

  // ================================================================ after the knights
  const GHOST = [' .-. ', '/o o\\', '\\_=_/', ' )#( ', ' /|\\ '], GCOL = '#a8c8ff';
  G.registerEntityKind('dwghost', { layer: 2, verb: () => null, defaults: { glyph: 'i', color: GCOL, solid: true, name: 'a knight\'s ghost', desc: 'The ghost of one of the six knights, still doing the job he was posted here to do. He\'s holding a light that never flickers.', sprite: GHOST, spriteAnchor: { x: 2, y: 4 }, spriteWhole: true, spriteColor: (ch) => (ch === 'o' ? '#ffffff' : ch === '#' ? '#ffffff' : GCOL), ownLight: true },
    init(e) { e.light = { radius: 11, color: '#9ab8ff', intensity: 1.2, flicker: 0.04, scaled: false, ownLight: true }; } });
  const STALL = ['.===========.', '|~~~~~~~~~~~|', '|o ` & ` o &|', '|___________|'];
  const WARES = [   // paid in bread. once: one ever; daily: so many a visit
    { at: 0.24, name: 'a kobold with a lot of bread', list: [{ id: 'bramblebread', buns: 2, n: 6 }] },
    { at: 0.5, name: 'a kobold with a jar', list: [{ id: 'gloambeetle', q: 2, buns: 3, n: 1, cost: () => RL.costFor('forest', 'use') }, { id: 'palecap', q: 4, buns: 1, n: 3 }] },
    { at: 0.76, name: 'a kobold who won\'t meet your eye', list: [{ id: 'oddsock', buns: 3, once: 'sock' }, { id: 'healpotion', buns: 3, n: 2, cost: () => RL.costFor('forest', 'use') }] },
    { at: 0.38, pale: true, if: () => G.wants.met('paperhat1') > 0 && !mem().gloves && !!G.data.items.holdiron, name: 'the pale kobold', list: [{ id: 'dwgloves', buns: 6, once: 'gloves', cost: () => RL.costOf('dwgloves') }] }];
  function market(z) {
    const R = DW.ROAD, M = mem(); if (M.soldAt == null || G.state.playTime - M.soldAt > 1500) { M.sold = {}; M.soldAt = G.state.playTime; }   // new goods every 25 minutes, whoever comes and goes
    for (let i = 0; i < 6; i++) { const [x, y] = R[Math.round((i + 0.5) / 6 * (R.length - 1))], q = RL.freeNear(z, Math.round(x), Math.round(y) - 4, 8); if (q) DW.clearOf(z, z.spawn({ kind: 'dwghost', id: 'dw-ghost' + i, x: q.x, y: q.y })); }
    WARES.forEach((s, i) => {
      if (s.if && !s.if()) return;
      const [x, y] = R[Math.round(s.at * (R.length - 1))], clear = (q) => q && z.entities.every((e) => e.kind !== 'dwghost' || Math.abs(e.x - q.x) > 11 || Math.abs(e.y - q.y) > 6), q = [[0, 5], [13, 0], [-13, 0], [0, -6], [13, 7], [-13, 7]].map(([a, b]) => RL.freeNear(z, Math.round(x) + a, Math.round(y) + b, 5)).find(clear) || RL.freeNear(z, Math.round(x), Math.round(y) + 5, 12); if (!q) return;   // beside the road, and never in front of a ghost
      const table = DW.clearOf(z, z.spawn({ kind: 'thing', id: 'dw-stall' + i, x: q.x, y: q.y, solid: true, ownLight: true, light: { radius: 6, color: '#ff9a40', intensity: 0.9, flicker: 0.12, ownLight: true }, name: 'a stall', color: '#b08a5a', sprite: STALL, spriteAnchor: { x: 6, y: 1 }, footprint: true, spriteColor: (ch) => ({ '~': i === 1 ? '#7a8ac8' : i ? '#a87a9a' : '#c87a5a', o: '#e8c078', '&': '#9ad1a0', '`': '#d8d0b0' }[ch] || '#a07c50'), desc: 'A door laid on two pumpkins, with a cloth over it.' }));
      DW.clearOf(z, z.spawn({ kind: 'npc', id: 'dw-seller' + i, x: table.x, y: table.y - 2, name: s.name, glyph: 'k', color: '#c8a070', sprite: s.pale ? RL.kobold.poses.pale : RL.kobold.poses.stand, spriteAnchor: RL.kobold.anchor, spriteColor: s.pale ? G.data.enemies.twkoboldpale.spriteColor : RL.kobold.spriteColor, spriteBg: RL.kobold.spriteBg, spriteOnly: true, spriteWhole: true, footprint: true, desc: s.pale ? 'The pale kobold is holding a pair of grey gloves by the fingertips and looking at its bare paws.' : 'A kobold with a stall, who has laid everything out in order of how shiny it is.', talk: (e, zz) => sell(zz, s, i) }));
    });
  }
  function sell(z, s, i) {
    const M = mem(), rows = s.list.filter((w) => !(w.once && M[w.once])), left = (w) => (w.once ? 1 : w.n - (M.sold[i + w.id] || 0)), what = (w) => (w.q > 1 ? w.q + ' ' + (G.item(w.id).plural || G.item(w.id).name) : G.item(w.id).name);
    const pays = (w) => (w.cost ? (() => { const c = w.cost(); return { fireflies: c.fireflies, items: Object.assign({}, c.items, { bun: w.buns }) }; })() : { fireflies: 0, items: { bun: w.buns } }), can = (w) => G.canPay(pays(w));
    G.ui.dialog([{ who: '', text: s.pale ? (rows.length ? 'The pale kobold lays the gloves on the cloth, one across the other. They\'re the cleanest thing in the wood. It would like iron for them, and something to eat.' : 'The pale kobold is full of buns, and it\'s keeping its paws warm in its armpits.') : rows.some((w) => w.once) ? 'The kobold pushes your left sock across the stall with one finger, and looks the other way while it does it.' : 'The kobold holds up as many fingers as it wants buns.' }], rows.filter((w) => left(w) > 0).map((w) => ({ label: what(w) + ' (' + (w.cost ? G.costText(pays(w)) : w.buns + ' sticky buns') + ')', cls: can(w) ? 'ffbtn' : 'cant', fn: () => {
      if (!can(w)) return G.ui.dialog([{ who: '', text: w.cost ? 'The kobold looks at what you\'ve got, and puts its paws back on the gloves. ' + G.missingText(G.missingFor(pays(w))) : 'The kobold counts your buns, then its fingers, and shakes its ears.' }]); G.pay(pays(w)); G.give(w.id, w.q || 1); if (w.once) M[w.once] = true; M.sold[i + w.id] = (M.sold[i + w.id] || 0) + 1; log('market sold', w.id); sell(z, s, i); } })).concat([{ label: 'nothing, thanks', fn: () => {} }]));
  }
  function road(z) {   // the lit road, and the west side of the fist, open
    const set = (x, y, ch) => { z.cells[y * z.w + x] = z.resolveTile(ch, x, y); }, { x: X, y: Y, rx } = AT.ruin; for (const [x, y] of DW.ROAD) for (let a = -3; a <= 3; a++) for (let b = -1; b <= 1; b++) { const q = Math.round(x) + a, w = Math.round(y) + b; if (z.inside(q, w) && !z.tileSolid(q, w)) set(q, w, 'r'); }
    for (let x = X - rx - 6; x < X - 8; x++) for (let y = Y - 1; y <= Y + 2; y++) set(x, y, x > X - 13 ? '<' : 'r'); st(z).epoch++; z.invalidate();
  }

  // ================================================================ coming in, and every frame
  DW.enter = (z) => {
    const M = mem(), S = st(z), has = RL.candle.have(), after = RL.dead('knights'); for (const [x, y] of M.shafts) shaft(z, x, y); stairs(z); hangPicture(z); DW.pictures(z); DW.runPicture(z); if (after) { road(z); market(z); }
    DW.lighterIn(z); for (const e of z.entities) if (e.kind === 'twround' && !e.isLit) { if (e.x > 80 && e.x < 104 && e.y < 70 && has) G.twilight.beetles.lightRound(e, z, true); else { e.color = '#e8d8a8'; e._rgb = W.rgb(e.color); e.light = W.prepLight({ radius: 2.2, _scaled: true, color: '#b8c0ff', intensity: 0.7, flicker: 0.05 }); e.light.ownLight = true; e.ownLight = true; } }   // the round's first lantern in here is burning already; the others have a bit of blue left in them
    M.up = null;   // a climb that was broken off by leaving the game
    AT.rings.forEach((r, i) => { const q = RL.freeNear(z, r.x, r.y + 2, 10); if (M.fruit[i] != null) DW.plantDruid(z, i, r.x, r.y + 2); else foe(z, 'twdruid', q.x, q.y, { seat: i, home: { x: r.x, y: r.y + 2 }, mode: 'tree' }); });
    if (has) foe(z, 'twkingspider', 100, 104, { drops: { fireflies: RL.ffBase('forest', 'creature') * 4 } });
    DW.caps.forEach(([x, y], i) => { const id = 'dw-cap' + i, t = (M.caps || {})[id]; if (t == null || G.state.playTime - t > 1500) z.spawn({ kind: 'dwcap', id, x, y }); });
    if (!has) S.later.push({ t: z.t + 0.1, fn: () => {} }); if (M.drop) { M.drop = false; const p = z.player; S.later.push({ t: z.t, fn: () => { opened(z, p.x, p.y); fx.bits(z, p.x, p.y - 6, { n: 40, glyphs: '\',.♣', colors: ['#7e8a48', '#56683e', '#c0a85c'], speed: 16, life: 1.6, w: 12, h: 8 }); RL.carry(z, { path: [[p.x, p.y]], secs: 0.55, height: (k) => 17 * (1 - k * k) }); } }); }
  };
  DW.frame = (z, dt) => {
    DW.lifeFrame(z, dt); if (W.zone !== z || z.dying) return; const p = z.player, S = st(z), c = cand(z);
    if (!c && p.x > 17) W.logOnce('dw:out', 'Your lantern goes out, and nothing you do will light it again.', 'c-bad');
    if (!RL.dead('knights')) towerFrame(z, dt); wallFrame(z, dt); hangFrame(z); S.gutter = Math.max(0, (S.gutter || 0) - dt);
    // a lit round lantern holds a small round here
    for (const e of z.entities) if (e.kind === 'twround' && e.isLit && e.light && !e.light.ownLight) { e.light = W.prepLight({ radius: 7, _scaled: true, color: '#ffc880', flicker: 0.1, intensity: 1.2 }); e.light.ownLight = true; e.ownLight = true; }
  };
  DW.onUp = (c, z) => { DW.upNow(c, z); if (clearing(z.player.x, z.player.y) < 1) hangComes(z); };
  DW.width = (w, c, z) => { const S = st(z); if (S.sat) return 2; if (S.gutter > 0 && c.held) return 6; if (RL.dead('knights')) return w; const k = DW.inDark(c.x, c.y); return k < 1 ? 2 : k < 1.35 ? 2 + (w - 2) * (k - 1) / 0.35 : w; };
  DW.lidEnter = (z) => {
    const R = AT.ruin; fx.add(z, { life: 1e9, layer: 'air', draw(pen, t) { const b = 0.75 + 0.25 * Math.sin(t * 1.3); for (let j = -3; j <= 3; j++) for (let i = -8; i <= 8; i++) { const d = Math.hypot(i / 8, j / 3.4); if (d < 1) pen.glow(R.x + i, R.y + j, [255, 110, 50], 0.4 * b * (1 - d)); } for (let i = 0; i < 9; i++) { const q = (t * 0.16 + i * 0.111) % 1; pen.put(R.x + Math.sin(i * 5 + t * 0.9) * (2 + q * 6), R.y - q * 15, i % 3 ? '·' : '*', fx.fade([255, 170, 90], 1 - q)); } } });   // sparks and a red glow over the way down, to be seen from across the leaves
    const p = z.player, how = mem().up; if (!how) return; mem().up = null; z.dwUp = true; fx.bits(z, p.x, p.y, { n: 36, glyphs: '\',.♣', colors: ['#7e8a48', '#56683e', '#c0a85c'], speed: 24, life: 0.9, up: 5 }); W.logOnce('dw:lid', 'You put your head out of the leaves into evening light.', 'c-good'); };
})();
