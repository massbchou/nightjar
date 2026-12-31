// The highlands (68): who lives there and what each does; then what each layer does by itself (rain, slabs, stalk, round, down).
(function () {
  const W = G.world, H = G.high;
  const TROLL = H.TROLL = {
    stand: ['     .-----.     ', '   .\'  ___  \'.   ', '  /  ( o_o )  \\  ', ' |  .\'\\___/\'.  | ', '/|  |   .   |  |\\', '|\\__|  :    |__/|', '(__)|_______|(__)', '   (___) (___)   '],
    tear: ['     .-----.     ', '   .\'       \'. ##', '  /         __\\##', ' |   .---.-\'__##', '/|  |     \'-\' |##', '|\\__|  :    | |  ', '(__)|_______|    ', '   (___) (___)   '],
    stone: ['      ____ ___   ', '     /   / __\\  ', '  .-~ _ / /  |  ', ' /  (-_-)/   |  ', '|  .\' _ \'.   |  ', '|  | (_) |   /  ', ' \\_|_____|__/   ', '  (___)(___)    '],
  };
  const POINTER = H.POINTER = ['  .-.   ', '  |_|___', '  | |---', '  | |   ', '  | |   ', '  /_\\   '];
  const BOAR = ['   ,^-----.  ', '<oo_       )~', '   |/|--|/|  '], RAVEN = [',_\\>', ' "" '], VOLE = ['(")~'];
  const still = (z, id, x, y, sprite, color, bg, name, desc, more) => { if (!z.find(id)) z.spawn(Object.assign({ kind: 'highblock', id, x, y, sprite: sprite.slice(), color, spriteBg: bg, name, desc }, more)); };
  H.still = still; H.BOAR = BOAR; H.RAVEN = RAVEN; H.VOLE = VOLE;
  G.registerEntityKind('highfire', { layer: 2, remember: true, verb: () => null, defaults: { solid: true, footprint: true, glyph: '^', color: '#ff9a4a', light: { radius: 16, color: '#ff9a50', intensity: 1.3, flicker: 0.12 } },
    init(e) { e.spriteAnchor = { x: 7, y: 4 }; e.f = 0; e.foot = e.y; e.sprite = FIRE[0]; e.spriteColor = (c, i, j) => (c === '=' || c === 'O' ? '#8a5a3a' : j < 2 ? '#ff7a30' : j < 3 ? '#ffb040' : '#ffe080'); },
    onTick(e, dt, z) { const f = Math.floor(z.t * (W.fx.calm() ? 1.5 : 6)) % FIRE.length; if (f !== e.f) { e.f = f; e.sprite = FIRE[f]; } } });
  const FIRE = [['     (   )     ', '   ( )\\ /(  )  ', '  (\\/ ) (\\/ )  ', ' (O======O)==O ', '(O==O)=======O)'], ['   )     (     ', '  ( \\ ) / )(   ', '  ( )\\/( )/ )  ', ' (O======O)==O ', '(O==O)=======O)'], ['      ) (  )   ', '    (/ ) \\(    ', '   ( \\(  )\\ )  ', ' (O======O)==O ', '(O==O)=======O)']];
})();

// ================================================================ the trolls, and what they throw
(function () {
  const W = G.world, H = G.high, RL = G.realm, T = RL.T, AS = W.CELL_ASPECT, log = (...a) => console.log('[high]', ...a), { TROLL, POINTER, still } = H;
  const st = () => (G.state.high = G.state.high || {}); H.st = st;   // what lasts between visits: { planted, path, spent, door, slab }
  const far = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS), once = (k, t, c) => W.logOnce('high:' + k, t, c);
  const FX = () => H.fx, SLABW = 9, SLABH = 5, SIGHT = 66;

  // ---- light: a troll sees what stands in it. Your own lantern doesn't count: they've had lanterns waved at them for centuries
  // what shows you to a troll is warm light that stands about: ripe berries, a lantern post. The mushrooms and the glow of the gorge
  // are cold, are there for the player to see by, and he looks straight through them (chapter: where one dies is where the light is)
  const inLight = (z, x, y) => z.entities.some((e) => e.light && !e.light.cold && !e.enemy && e.ripe !== false && e.kind !== 'twbeetle' && far({ x: e.x, y: e.y }, { x, y }) < e.light.radius * 0.85 && W.lineClear(z, e.x, e.y, x, y));
  H.inLight = inLight;
  // once a visit (W.logOnce says it again after four seconds)
  H.say1 = (z, k, t, c) => { const S = z.said1 = z.said1 || {}; if (!S[k]) { S[k] = true; W.log(t, c); } };
  const pointerOn = (z, e) => z.entities.find((q) => q.enemy === 'highpointer' && !q.dead && q.on && far(q, e) < 130) || null;
  const mid = (e) => ({ x: e.x, y: e.y });
  const sees = (e, z) => { const p = z.player, c = mid(e), d = far(c, p); if (d > 110) return false; if (pointerOn(z, e)) return true; return d < SIGHT && (d < 24 || inLight(z, p.x, p.y)) && W.lineClear(z, e.x, e.y, p.x, p.y); };
  // a troll is a lump of rock with the light on one side of it: warm on the left, the cave's violet in the middle, dark on the right
  const side = (i, j) => i + (j < 2 ? 1 : 0) - Math.max(0, 2 - j) * 1.5, PAINT = (c, i, j) => (c === 'o' ? '#fff0b0' : c === '#' ? '#a89cc0' : side(i, j) < 5 ? '#ffd8a0' : side(i, j) < 11 ? '#d8cce4' : '#9a90b0');
  const BODY = (c, i, j) => (c === '#' ? '#4a4460' : 'o'.includes(c) ? '#241c2c' : j > 6 ? (i < 8 ? '#54443c' : '#322c40') : side(i, j) < 4 ? '#806a58' : side(i, j) < 7 ? '#685a62' : side(i, j) < 12 ? '#544c64' : '#383248');
  H.trollLook = { spriteColor: PAINT, spriteBg: BODY };
  G.registerEnemy({ id: 'hightroll', name: 'a troll', glyph: 'T', color: '#a8a0b4', atk: 0, def: 0, hp: T.hp('high', 'heavy'), speed: 9, dayOk: true, unique: false, drops: [],
    desc: 'A troll the same colour as the cave wall, which he keeps patting.', deathText: 'The troll sits down against the wall and turns into part of it.', ai: troll, heeds: (e, z) => !!e.woke || sees(e, z),
    // He's rock while he's standing there: three in ten of a blow gets in. All of it does when he has just thrown or swung and his arms are
    // down, when he's dazzled, when it's another troll's slab, and in the light of ripe berries: so where one has died the next goes quicker
    onDamage(e, n, o, z) { const soft = e.st === 'throw' || (e.st === 'fist' && e.t > 0.95) || (o && o.src === 'slab') || (e.dazedT || 0) > z.t || inLight(z, e.x, e.y); if (soft) { if (inLight(z, e.x, e.y)) H.say1(z, 'softlight', 'The troll feels that one, because he\'s standing in the light.', 'c-good'); return n; } z.float(e.x + 2, e.y - 3, 'tk', '#a8a0b4', 0.6); H.say1(z, 'hide', 'Your blow goes CLONK on the troll, who\'s nearly as hard as the wall.', 'muted'); return Math.max(1, Math.round(n * 0.3)); },
    onFlash(e, z) { e.dazedT = z.t + 3; e.tearCd = Math.max(e.tearCd, 3); }, onDeath(e, z) { ripen(z, e.x, e.y); log('a troll dies at', e.x + ',' + e.y, 'the berries ripen'); if (e.blow) e.blow.cancel(); } });
  G.registerEnemy({ id: 'highpointer', name: 'a thin grey thing', glyph: '!', color: '#c0c4d0', atk: 0, def: 0, hp: T.hp('high', 'light'), speed: 1, dayOk: true, unique: false, drops: [],
    desc: 'A thin grey thing with one very long arm, which it\'s pointing at you.', deathText: 'The thin grey thing folds up, still pointing.', ai: pointer, heeds: (e, z, d, sees1) => sees1 && d < 80 });
  const dress = (e, art) => { e.sprite = H.filled(art); e.footprint = true; e.spriteBg = BODY; e.spriteColor = PAINT; e.spriteAnchor = { x: e.sprite[0].length >> 1, y: e.sprite.length - 2 }; };
  H.troll = (z, id, x, y) => { if (z.find(id)) return null; const e = z.spawn({ kind: 'enemy', enemy: 'hightroll', id, x: x + 8, y: y + 6, spriteWhole: true }); if (!e) return null; dress(e, TROLL.stand); e.foot = null; e.home = { x: e.x, y: e.y }; e.tearCd = 7; e.st = 'stand'; return e; };
  function pointer(e, z, dt) {
    const p = z.player, d = far(e, p); e.on = d < 78 && z.canSee(e.x, e.y); const flip = p.x < e.x; if (flip !== e.flip) { e.flip = flip; e.sprite = H.filled(flip ? POINTER.map((r) => Array.from(r.padEnd(8)).reverse().join('')) : POINTER); }
    if (e.on && !(e.saidT > z.t)) { e.saidT = z.t + 5; z.float(e.x, e.y - 5, 'eeeeeee', '#c0c4d0', 1.1); once('pointer', 'A thin grey thing points at you and makes one thin note. Further off, something else turns its head.', 'c-bad'); }
  }
  function setPose(e, p) { if (e.pose === p) return; e.pose = p; const a = TROLL[p]; e.sprite = H.filled(a); }
  function troll(e, z, dt) {
    const p = z.player; e.t = (e.t || 0) + dt; if (e.foot !== e.y + 1) e.foot = e.y + 1;
    if (e.st === 'tear') { if (e.t > 1.3) { setPose(e, 'stand'); e.st = 'throw'; e.t = 0; throwSlab(e, z); } return; }
    if (e.st === 'throw') { if (e.t > 1.4) { e.st = 'stand'; e.t = 0; } return; }
    if (e.st === 'fist') { if (e.t > 1.5) { e.st = 'stand'; e.t = 0; } return; }
    const on = sees(e, z); if (on) { e.woke = true; e.lastSaw = z.t; } if (!e.woke) return; e.tearCd -= dt; e.fistCd = (e.fistCd || 0) - dt;
    if (!on && z.t - (e.lastSaw || 0) > 9) { e.woke = false; return; }
    const dx = p.x - e.x, dy = p.y - (e.y - 2), gap = Math.max(Math.abs(dx) - 8, (Math.abs(dy) - 4) * AS);
    if (gap < 6 && e.fistCd <= 0) return fist(e, z, Math.abs(dx) >= Math.abs(dy) * AS ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dy) || 1]);
    if (on && e.tearCd <= 0 && gap > 3) { e.st = 'tear'; e.t = 0; setPose(e, 'tear'); FX().slabTorn(z, e.x + 7, e.y - 4); return; }
    if (gap > 2 && far(e, e.home) < 34 && !(z.id === 'tw_highcave' && !onSide(e, p))) { const a = Math.abs(dx) > 3 ? Math.sign(dx) : 0, b = Math.abs(dy) > 2 ? Math.sign(dy) : 0; if (e.moveCd <= 0 && !(W.ai.step(e, z, a, b) || W.ai.step(e, z, a, 0) || W.ai.step(e, z, 0, b))) e.moveCd = 0.3; }
    else if (gap > 34 && far(e, e.home) > 4 && e.moveCd <= 0) { if (!W.ai.step(e, z, Math.sign(e.home.x - e.x), Math.sign(e.home.y - e.y))) e.moveCd = 0.3; }
  }
  const onSide = (e, p) => (e.x > H.GORGE.x1) === (p.x > H.GORGE.x0);
  function fist(e, z, d) {
    e.st = 'fist'; e.t = 0; e.fistCd = 2.6; const r = d[0] ? { x: d[0] > 0 ? e.x + 8 : e.x - 8 - 16, y: G.clamp(z.player.y - 3, e.y - 6, e.y - 1), w: 16, h: 7 } : { x: e.x - 10, y: d[1] > 0 ? e.y + 2 : e.y - 6 - 6, w: 20, h: 6 };
    FX().armUp(z, e, d); e.blow = RL.blow(z, { cells: RL.rect(r.x, r.y, r.w, r.h), tell: 0.95, raw: T.raw('high', 'heavy'), by: e, name: 'the back of a troll\'s hand', knock: { dx: d[0], dy: d[1], n: 5 }, onLand(zz) { FX().sweep(zz, r, d, '#b0a8bc'); } });
  }
  // ---- the slab. Where it comes down it stays. At the edge of the gorge it goes over, and wedges
  function throwSlab(e, z) {
    const p = z.player, b = z.id === 'tw_highcave' ? bridgeAt(z, p) : null; e.tearCd = 4.4; const box = { x: Math.round(p.x) - 4, y: Math.round(p.y) - 2, w: SLABW, h: SLABH };
    let cells = RL.rect(box.x, box.y, box.w, box.h); if (b) cells = cells.concat(RL.rect(b.x, b.y, b.w, b.h).map((c) => c)); const far0 = b && p.x > EDGE() + 6, to = b && !far0 ? { x: b.x + b.w / 2, y: b.y + 2 } : { x: p.x, y: p.y }, secs = 1.25;
    FX().slabFly(z, { x: e.x + 7, y: e.y - 5 }, to, secs); if (b) FX().gapMark(z, b, secs);
    RL.blow(z, { cells, tell: secs, raw: T.raw('high', 'heavy'), by: e, keep: true, name: 'a slab of rock', knock: b && p.x <= EDGE() + 11 ? { dx: 1, dy: 0, n: 3 } : 4, onLand(zz, how) { if (b) wedge(zz, b, how); else land(zz, box, e); } });
  }
  // the thrown ones are things you can stand behind, and pick up
  function land(z, box, by) {
    const p = z.player; FX().slabDown(z, box.x + 4, box.y + 2); let ok = true;
    for (let j = 0; j < SLABH && ok; j++) for (let i = 0; i < SLABW; i++) { const o = z.entityAt(box.x + i, box.y + j, (q) => q.solid || q.kind === 'exit'); if (!z.inside(box.x + i, box.y + j) || z.tileSolid(box.x + i, box.y + j) || o) { ok = false; if (o && o.kind === 'enemy' && o !== by && !o.dead) { W.damageEnemy(o, Math.round(o.maxHp * 0.35), { src: 'slab' }); once('slabtroll', 'The slab misses you and smashes into the other one.', 'c-good'); } break; } }
    if (!ok) { log('slab breaks at', box.x + ',' + box.y); return; }
    H.putSlab(z, box.x, box.y); if (p.x >= box.x && p.x < box.x + SLABW && p.y >= box.y && p.y < box.y + SLABH) { const c = RL.freeNear(z, p.x, p.y, 14); if (c) W.teleport(c.x, c.y); }
    const mine = z.entities.filter((q) => q.thrown); if (mine.length > 14) z.remove(mine[0]); log('slab lands at', box.x + ',' + box.y);
  }
  let sn = 0; H.putSlab = (z, x, y) => z.spawn({ kind: 'highblock', id: 'high_thrown' + (++sn), thrown: true, x, y, sprite: H.THROWN.slice(), color: '#9a92a8', spriteBg: '#2c2836', name: 'a slab of rock', desc: 'A slab of rock with a troll\'s finger marks along the edge.', act: (e, z) => H.takeSlab(e, z) });
  function putDown() { if (st().slab2) { st().slab2 = false; return; } st().slab = false; RL.drop('highslab'); }
  function takeSlab(e, z) { if (st().slab && (!H.two() || st().slab2)) return once('twoslabs', 'You\'ve already got a slab in your arms.', 'muted'); if (st().slab) st().slab2 = true; st().slab = true; z.remove(e); RL.hold('highslab'); W.log('You pick up the slab in both arms, and now you can\'t see where you\'re going.', 'c-acc'); log('picks up a slab'); }
  RL.hand({ id: 'highslab', name: 'a slab of rock', glyph: '▪', color: '#a8a0b4', verb: 'put the slab down', can: (z) => z.def.realm === 'high', use(z, dx, dy) {
    const p = z.player, x = p.x + (dx > 0 ? 1 : dx < 0 ? -SLABW : -4), y = p.y + (dy > 0 ? 1 : dy < 0 ? -SLABH : -2), old = z.find('high_oldtroll');
    if (old && !st().table && far({ x: x + 4, y: y + 2 }, { x: old.x + 8, y: old.y + 5 }) < 32) { putDown(); st().table = true; table(z, old); return true; }
    const b = z.id === 'tw_highcave' ? layAt(z, p) : null; if (b) { putDown(); wedge(z, b, 'laid'); return true; }
    // as near as it will go to where you're facing, up to eight cells off
    const fits = (X, Y) => { for (let j = 0; j < SLABH; j++) for (let i = 0; i < SLABW; i++) if (!z.inside(X + i, Y + j) || z.blocked(X + i, Y + j, p) || (p.x === X + i && p.y === Y + j)) return false; return true; };
    let at = null, best = 1e9; for (let j = -5; j <= 5; j++) for (let i = -10; i <= 10; i++) { const d = Math.hypot(i, j * AS); if (d < best && fits(x + i, y + j)) { best = d; at = [x + i, y + j]; } }
    if (!at) { W.log('There\'s no room to put a slab down here.', 'muted'); return false; }
    putDown(); H.putSlab(z, at[0], at[1]); FX().slabDown(z, at[0] + 4, at[1] + 2); return true; } });
  H.takeSlab = (e, z) => (e.table ? W.logOnce('high:mytable', '"That\'s my table," says the old troll, and he leans on it a bit harder.', 'c-acc') : takeSlab(e, z));
  // ---- the gorge: three slabs wide. b: the next piece missing on the row you're standing on
  const GAP = [[111, 122], [101, 110], [91, 100]];
  const EDGE = () => H.GORGE.x1;
  // Any slab that comes down within thirty cells of the edge, on rows 56 to 97, skids over it and wedges: you don't have to stand on the lip.
  // The far side is open on rows 63 to 88 and on no others, so that's where the bridge goes, level with you as near as it can
  function piece(z, y) { const w = z.data.wedge, n = (w && w.n) || 0; return n >= 3 ? null : { x: GAP[n][0], y: w ? w.y : G.clamp(y - 2, 63, 88), w: GAP[n][1] - GAP[n][0] + 1, h: SLABH, n }; }
  function bridgeAt(z, p) { const b = piece(z, p.y); return b && p.y >= 56 && p.y <= 97 && p.x >= (b.n ? GAP[b.n - 1][0] - 1 : EDGE() - 4) && p.x <= EDGE() + 30 ? b : null; }
  // and your own, put down at the edge of what isn't there yet
  function layAt(z, p) { const b = piece(z, p.y); if (!b || p.x < b.x || p.x > b.x + b.w + 9) return null; if (b.n ? p.y < b.y - 3 || p.y > b.y + SLABH + 2 : p.y < 56 || p.y > 97) return null; return b; }
  function wedge(z, b, how) {
    const p = z.player; if (how !== 'laid' && p.x > EDGE() + 6) FX().skid(z, p.x, p.y, b.x + b.w / 2, b.y + 2);
    z.data.wedge = { y: b.y, n: b.n + 1 }; H.layBridge(z, z.data.wedge); FX().slabDown(z, b.x + 5, b.y + 2, 11); log('a slab wedges', b.n + 1, 'of 3'); st().wedge = z.data.wedge;
    W.log([how === 'laid' ? 'You let go of the slab at the edge. It tips over and jams tight between the sides of the gorge.' : 'The slab goes over the edge and jams tight between the sides of the gorge.', 'That\'s two slabs. This one creaks, and it\'s lower at the far end.', 'The third slab goes in, and you hear small stones falling for a long time.'][b.n], 'c-acc');
    if (how === 'hit' && b.n > 0 && !z.dying && p.x <= EDGE()) { W.log('The slab catches you on its way past and knocks you into the gorge.', 'c-bad'); log('falls into the gorge'); setTimeout0(z, () => W.goto('tw_highgorge', 88, 40)); }
  }
  // The wind up the gorge, for as long as you're out on a slab: it leans on you, up or down the drawing by turns. The two rows on the side it
  // blows to are marked; whoever is on them goes over, and anybody else is moved two rows. Never while a slab is in the air
  const GUST = { first: 1.4, every: 3.6, tell: 1.1 };
  function gustFrame(z, dt) {
    const p = z.player, w = z.data.wedge, on = w && !z.dying && p.x <= EDGE() && p.x >= 91 && z.tileAt(p.x, p.y).name === 'a slab, wedged'; const S = z.gust = z.gust || { t: 0, d: 1 };
    if (!on) { S.t = Math.min(S.t, 0) || 0; S.next = GUST.first; if (S.blow && !S.blow.done) S.blow.cancel(); S.blow = null; return; }
    if ((S.creak = (S.creak || 0) - dt) <= 0) { S.creak = 0.5; W.fx.bits(z, p.x, w.y + SLABH - 1, { n: 2, w: 6, glyphs: '.\'', colors: ['#a8a0b4', '#6a6478'], speed: 4, life: 0.9, up: 0 }); }
    if (S.blow) return; S.t += dt; if (S.t < S.next || (z.rlBlows || []).some((b) => !b.done && b.o.name === 'a slab of rock')) return;
    S.t = 0; S.next = GUST.every; S.d = -S.d; const d = S.d, x0 = GAP[w.n - 1][0]; H.fx.gust(z, x0, EDGE(), w.y, SLABH, d, GUST.tell); H.say1(z, 'gust', 'The wind comes up the gorge and pushes at you.', 'c-bad');
    S.blow = RL.blow(z, { cells: RL.rect(x0, d > 0 ? w.y + SLABH - 2 : w.y, EDGE() - x0 + 1, 2), tell: GUST.tell, raw: T.raw('high', 'light') * 0.5, hazard: true, name: 'the wind up the gorge', onLand(zz, how) {
      S.blow = null; if (zz !== W.zone || zz.dying) return; const q = zz.player; if (zz.tileAt(q.x, q.y).name !== 'a slab, wedged' || q.x > EDGE()) return;
      if (how === 'hit') { W.log('The wind catches your coat and blows you off the slab.', 'c-bad'); log('blown into the gorge'); return setTimeout0(zz, () => W.goto('tw_highgorge', 88, 40)); }
      for (let k = 0; k < 2; k++) if (!zz.blocked(q.x, q.y + d, q)) W.teleport(q.x, q.y + d); log('a gust'); } });
  }
  H.gustFrame = gustFrame;
  const setTimeout0 = (z, fn) => { z.soon = fn; };
  H.layBridge = (z, w) => { for (let k = 0; k < w.n; k++) for (let y = w.y; y < w.y + SLABH; y++) for (let x = GAP[k][0]; x <= GAP[k][1] + (k ? 0 : 3); x++) if (z.tileAt(x, y).name === 'the gorge' || z.tileAt(x, y).name === 'the edge of the gorge') z.setTile(x, y, H.WEDGE); if (w.n === 3) for (let y = w.y; y < w.y + SLABH; y++) for (let x = 86; x < 92; x++) if (z.tileAt(x, y).name === 'the edge of the gorge') z.setTile(x, y, H.WEDGE); };
  // ---- a death ripens every berry for a screen around
  function ripen(z, x, y) { let n = 0; for (const e of z.entities) if (e.kind === 'highberry' && !e.ripe && Math.abs(e.x - x) < 70 && Math.abs(e.y - y) < 26) { H.ripe(e, true); if (e.light) e.light = Object.assign({}, e.light, { radius: e.light.radius * (e._S || 3) }); n++; } z.invalidate(); FX().berries(z, x, y, 70); if (n) once('ripe', 'All along the roof, the berries turn from black to cream and light up.', 'c-good'); }
  H.ripen = ripen;
  H.oldTable = (z, old) => { const e = H.putSlab(z, old.x + 4, old.y + 9); if (e) { e.table = true; e.thrown = false; e.name = 'the old troll\'s table'; e.desc = 'The old troll\'s table is only a slab of rock, but he\'s very pleased with it.'; } };
  function table(z, old) { H.oldTable(z, old); FX().slabDown(z, old.x + 8, old.y + 11); const n = RL.ffBase('high', 'creature', 2); G.gain(n); W.log('The old troll looks at his new table for a long time, and then he puts both elbows on it.', 'c-good'); W.log('"Stand at the edge, in the light, with a troll behind you," he says. "He\'s sure to throw a slab at you, and then you can stand on it." He gives you ' + G.fmt(n) + ' fireflies that he\'d been sitting on.', 'c-acc'); log('the old troll has a table'); }
  H.oldTroll = (e, z) => { if (st().table) return once('old2', '"Stand at the edge, in the light," says the old troll, leaning on his table.', 'muted'); W.logOnce('high:old', '"Don\'t worry, I don\'t tear my walls up any more," says the old troll. "It took me three hundred years to get this one comfortable. I would like a table, though."', 'c-acc'); };
})();

// ================================================================ boar, ravens, and each layer's own weather
(function () {
  const W = G.world, H = G.high, RL = G.realm, T = RL.T, AS = W.CELL_ASPECT, log = (...a) => console.log('[high]', ...a), st = H.st, { still, BOAR, RAVEN, VOLE, TROLL } = H, fx = W.fx, BT = RL.beetle;
  const far = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS), once = (k, t, c) => W.logOnce('high:' + k, t, c);

  // ---- the boar. Leave it alone and it takes you somewhere. way: where it goes, a stop at a time
  const WAYS = { tw_high: [[80, 76], [100, 84], [132, 92], [170, 96], [196, 92]], tw_highcave: [[288, 88], [258, 112], [240, 119], [212, 118], [182, 112], [159, 108], [146, 101], [133, 101]] };
  G.registerEnemy({ id: 'highboar', name: 'a boar', glyph: 'b', color: '#b08a70', atk: 0, def: 0, hp: T.hp('high', 'medium'), speed: 20, dayOk: true, unique: false, drops: [], desc: 'A boar with its nose in the ground, sniffing for something.', deathText: 'The boar lies down with a sigh.',
    onDamage(e, n, o, z) { if (o && o.src === 'slab') return 1; if (!e.cross) { e.cross = true; e.chargeT = 0.4; W.log('You\'ve spoilt the boar\'s good mood, and it turns round to face you.', 'c-bad'); log('boar hit: no way shown today'); } return n; }, ai: boar, heeds: (e) => !!e.cross });
  function boar(e, z, dt) {
    const p = z.player, way = WAYS[z.id], d = far(e, p), look = (dx) => { if (!dx || dx === e.dx) return; e.dx = dx; e.sprite = H.filled(dx > 0 ? BOAR.map((r) => Array.from(r).reverse().join('').replace(/[<>()\/\\]/g, (c) => ({ '<': '>', '>': '<', '(': ')', ')': '(', '/': '\\', '\\': '/' }[c]))) : BOAR); };
    if (e.cross) {   // a rush, straight across or straight up, marked
      if (e.run) { if ((e.run.wait -= dt) > 0) return; e.run.acc += dt * 60; while (e.run.acc >= 1 && e.run.n > 0) { e.run.acc--; e.run.n--; const [a, b] = e.run.d; if (W.ai.canStep(e, z, a, b)) { e.x += a; e.y += b; } else { e.run.n = 0; } } if (e.run.n <= 0) { e.run = null; e.chargeT = 1.5; } return; }
      e.chargeT -= dt; if (e.chargeT > 0) { if (d > 24 && e.moveCd <= 0) { look(Math.sign(p.x - e.x)); W.ai.step(e, z, Math.sign(p.x - e.x), Math.abs(p.y - e.y) > 1 ? Math.sign(p.y - e.y) : 0); } return; }
      if (d < 44) { const dir = Math.abs(p.x - e.x) >= Math.abs(p.y - e.y) * AS ? [Math.sign(p.x - e.x) || 1, 0] : [0, Math.sign(p.y - e.y) || 1], n = dir[0] ? 34 : 14; look(dir[0]); const c = dir[0] ? RL.rect(dir[0] > 0 ? e.x + 6 : e.x - 6 - n, e.y - 1, n, 4) : RL.rect(e.x - 7, dir[1] > 0 ? e.y + 2 : e.y - 1 - n, 14, n); e.chargeT = 9; e.run = { d: dir, n, acc: 0, wait: Math.max(0.3, 0.85 - Math.min(0.4, Math.max(0, d - 8) / 60)) };   // it sets off so as to be on you when the mark lands
        RL.blow(z, { cells: c, tell: 0.85, raw: T.raw('high', 'medium'), by: e, name: 'a boar', knock: { dx: dir[0], dy: dir[1], n: 4 }, onLand(zz) { fx.bits(zz, e.x, e.y + 1, { n: 10, glyphs: '.,\'', colors: ['#7a6a50'], speed: 12, life: 0.5, up: 3 }); } }); }
      return;
    }
    if (!way || e.at >= way.length) return; const t = way[e.at || 0];
    if (e.rootT > 0) { e.rootT -= dt; if (Math.floor(e.rootT * 4) !== e.rk) { e.rk = Math.floor(e.rootT * 4); fx.bits(z, e.x - 4 * (e.dx < 0 ? 1 : -1), e.y + 1, { n: 3, glyphs: '.,', colors: ['#7a5c42'], speed: 6, life: 0.4, up: 4 }); } return; }
    // as near as it can get, for a second, is there
    const left = Math.hypot(t[0] - e.x, (t[1] - e.y) * AS); if (e.best == null || left < e.best - 1) { e.best = left; e.bestT = z.t; } else if (d >= 34) e.bestT = z.t;
    if ((Math.abs(t[0] - e.x) < 3 && Math.abs(t[1] - e.y) < 2) || z.t - e.bestT > 1.1) { e.bestT = z.t; if (d < 40) { e.at = (e.at || 0) + 1; e.rootT = 1.1; e.best = null; if (e.at >= way.length) dig(e, z); } return; }
    if (d < 34 && e.moveCd <= 0) { const a = Math.abs(t[0] - e.x) > 2 ? Math.sign(t[0] - e.x) : 0, b = Math.abs(t[1] - e.y) > 0 ? Math.sign(t[1] - e.y) : 0; look(a); if (!(W.ai.step(e, z, a, b) || W.ai.step(e, z, a, 0) || W.ai.step(e, z, 0, b) || W.ai.step(e, z, 0, 1) || W.ai.step(e, z, 0, -1))) e.moveCd = 0.2; }
  }
  function dig(e, z) {
    if (z.id === 'tw_highcave') { once('boarpath', 'The boar trots over the edge as if it does it every day, and you hear small hooves going down and down.', 'c-acc'); z.remove(e); log('the boar shows the way down'); return; }
    if (z.data.boarDug) return; z.data.boarDug = true; const n = RL.ff('high', 'creature', 2); G.gain(n); fx.bits(z, e.x, e.y, { n: 26, glyphs: '*·', colors: ['#ffd070'], speed: 14, life: 0.9, up: 6 }); W.log('The boar heaves a biscuit tin out of the ground with its nose. There are ' + G.fmt(n) + ' fireflies in it, but the boar was hoping for biscuits.', 'c-ff'); log('the boar digs up a tin');
  }
  H.boar = (z, x, y) => { if (z.find('high_boar')) return; const e = z.spawn({ kind: 'enemy', enemy: 'highboar', id: 'high_boar', x, y, spriteWhole: true }); if (!e) return; e.sprite = H.filled(BOAR); e.spriteAnchor = { x: 6, y: 1 }; e.footprint = true; e.footprintBox = true; e.spriteBg = '#2c1f1a'; e.at = 0; e.dx = -1; };

  // ---- ravens: they take beetles out of the air, and drop the lot when they go
  G.registerEnemy({ id: 'highraven', name: 'a raven', glyph: 'v', color: '#8a86a0', atk: 0, def: 0, hp: Math.round(T.hp('high', 'light') / 2), speed: 30, flies: true, dayOk: true, unique: false, drops: [], desc: 'The raven tilts its head at your lantern.', deathText: 'The raven flaps away, and leaves a lot of feathers behind.',
    onDeath(e, z) { for (let k = 0; k < (e.got || 0); k++) { const c = RL.freeNear(z, e.x + k * 2 - 2, e.y + 1) || e, b = BT.release(z, c.x, c.y, 0, 0); BT.sit(b); } if (e.got) log('raven drops', e.got); }, ai: raven });
  function raven(e, z, dt) {
    const b = BT.out(z).filter((q) => !q.taken && (!q.sat || z.id === 'tw_highstalk')).sort((a, c) => far(a, e) - far(c, e))[0], home = e.home; let to = home; const full = (e.got || 0) >= 2; if (!full && b && far(b, home) < 46) to = b; /* two each, and then it has its hands full */ e.acc = (e.acc || 0) + dt * (to === home ? 18 : 30);
    while (e.acc >= 1) { e.acc--; const dx = to.x - e.x, dy = to.y - e.y; if (!dx && !dy) break; if (Math.abs(dx) >= Math.abs(dy) * AS || !dy) e.x += Math.sign(dx); else { e.y += Math.sign(dy); e.acc -= AS - 1; } }
    const up = to !== home || e.x !== home.x; e.sprite = up && Math.floor(z.t * 8) % 2 ? ['\\^/', ' " '] : up ? ['_^_', ' " '] : RAVEN;
    if (!full && b && far(b, e) < 2) { z.remove(b); e.got = (e.got || 0) + 1; z.float(e.x, e.y - 1, 'caw', '#c8c4e0', 0.8); once('ravens', 'A raven has caught your beetle, and it\'s looking round for another one.', 'c-bad'); log('raven takes a beetle'); }
  }
  const ravens = (z, L) => L.forEach(([x, y], k) => { const e = z.spawn({ kind: 'enemy', enemy: 'highraven', id: 'high_raven' + k, x, y, home: { x, y }, spriteWhole: true }); if (e) { e.sprite = RAVEN; e.spriteAnchor = { x: 1, y: 1 }; e.home = { x, y }; e.footprint = true; } });

  // ================================================================ who is where
  // The rain in one solid sheet, which nobody gets through, however fast (with the pole and the spring you were across the moor before the
  // drain had begun). Across the cave's mouth with fewer than two branches done; across the way up to the hall, and across the top of
  // the moor, until all three are
  function sheet(z, x0, y0, x1, y1, tile) { const L = z.sheets = z.sheets || []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (z.inside(x, y) && !z.tileSolid(x, y)) { z.setTile(x, y, tile); L.push([x, y]); } }
  const lift = (z) => { for (const [x, y] of z.sheets || []) z.setTile(x, y, z.def.map[y][x]); z.sheets = null; z.invalidate(); };
  function people(z) {
    if (z.id === 'tw_high') {
      if (H.k() > 0) { sheet(z, 0, 10, z.w - 1, 11, H.SHEET2); if (RL.finished() < 2) sheet(z, 236, 81, z.w - 1, 88, H.SHEET2); }
      still(z, 'high_stonetroll', 196, 80, TROLL.stone, '#a8a4b0', '#2a2932', 'a troll', 'A troll who was still out when the sun came up, and turned to stone in the middle of a wave.', { spriteColor: (c, i, j) => (i + j * 0.6 < 7 ? '#dcd8e4' : '#8a8696'), spriteBg: (c, i, j) => (i + j * 0.6 < 6 ? '#565462' : i < 11 ? '#3c3a48' : '#2a2932') });
      still(z, 'high_vole1', 136, 47, VOLE, '#c8a888', null, 'a vole', 'A vole with crumbs on its whiskers, from eating the wall of its house.'); still(z, 'high_vole2', 141, 50, VOLE, '#b89878', null, 'a vole', 'A smaller vole that keeps looking up at the sky.');
      if (G.flag('twRainStopped')) { H.boar(z, 86, 77); ravens(z, [[172, 50], [180, 50]]); }
    }
    if (z.id === 'tw_highcave') {
      const T2 = (k, x, y) => { if (H.died && far(z.player, { x: x + 8, y: y + 6 }) < 60) { (z.later = z.later || []).push([k, x, y]); return; } H.troll(z, 'high_troll' + k, x, y); }, P = (k, x, y) => { const e = z.spawn({ kind: 'enemy', enemy: 'highpointer', id: 'high_pointer' + k, x: x + 3, y: y + 4, spriteWhole: true }); if (e) { e.sprite = H.filled(H.POINTER); e.spriteAnchor = { x: 3, y: 4 }; e.footprint = true; e.spriteBg = '#22242c'; } };
      T2('way', 330, 112); T2('lard1', 336, 27); T2('lard2', 350, 36); T2('hall1', 270, 108); T2('hall2', 178, 52); T2('brink1', 150, 66); T2('brink2', 154, 90); T2('far', 66, 70); P(1, 172, 80); P(2, 290, 74);
      still(z, 'high_oldtroll', 159, 9, TROLL.stand, '#8a9080', '#262a24', 'an old troll', 'An old troll, sitting in a hollow in the wall that fits him perfectly.', { act: H.oldTroll, spriteColor: H.trollLook.spriteColor, spriteBg: H.trollLook.spriteBg });
      if (st().table) H.oldTable(z, z.find('high_oldtroll'));
      // while any of the three is alive the rain comes down the gully as one sheet, and that shuts the hall
      if (H.k() > 0) { sheet(z, 319, 80, 357, 88, H.SHEET); W.fx.add(z, { life: 1e6, layer: 'ground', until: () => z !== W.zone, draw(pen) { for (let y = 80; y <= 88; y++) for (let x = 319; x < 358; x++) if (z.tileAt(x, y).name === 'the burning rain' && W.fx.hash(x, y - Math.floor(z.t * 14), 3) > 0.72) pen.put(x, y, '|', [232, 255, 176], [70, 96, 32]); } }); }
      H.boar(z, H.HALLWAY.x - 8, H.HALLWAY.y); const w = z.data.wedge || st().wedge; if (w) { z.data.wedge = w; H.layBridge(z, w); }
      z.spawn({ kind: 'highbed', id: 'high_bed', x: H.PATCH.x, y: H.PATCH.y }); if (!st().planted && !G.has('highbean')) z.spawn({ kind: 'highbeanlying', id: 'high_beanlying', x: 62, y: 60 });
      gather(z, 3, [[30, 86], [42, 89], [54, 86]]);
    }
    if (z.id === 'tw_highstalk') { gather(z, 8, [[58, 160], [64, 158], [78, 160], [84, 158], [52, 157], [90, 160], [61, 163], [81, 163]]); const L = H.LEDGES[2]; ravens(z, [[L.x + 8, L.y - 1], [L.x + 18, L.y - 1]]); }
    if (z.id === 'tw_giants') round(z);
    if (z.id === 'tw_high') z.spawn({ kind: 'highthin', id: 'high_cairnthin', x: H.RING.x, y: H.RING.y, say: 'The grass is thin in the middle of the stones. There\'s something black under it, and it rings when you tap it.', to: ['tw_highcave', 226, 56] });
    if (z.id === 'tw_giants1' && !RL.standing('giant')) H.thinRug(z);
    if (z.id === 'tw_highcave' && !G.has('lampcinders')) z.spawn({ kind: 'highthin', id: 'high_topthin', x: 226, y: 54, say: 'There\'s an orange light deep down inside the black glass.', lamp: true });
    if (z.id === 'tw_giants') H.THINS.forEach(([x, y], k) => k && z.spawn({ kind: 'highthin', id: 'high_thin' + k, x, y, say: 'The cloud\'s so thin here that you can see the moor through it, far below.', to: ['tw_high', H.RING.x, H.RING.y + 2] }));
  }
  H.thinRug = (z) => { if (!z.find('high_rugthin')) z.spawn({ kind: 'highthin', id: 'high_rugthin', x: H.RUG.x, y: H.RUG.y, say: 'The middle of the rug is worn so thin that you can see cloud through it.', to: ['tw_high', H.RING.x, H.RING.y + 2] }); const e = z.find('high_rugthin'), p = z.player; if (e && W.occupies(e, p.x, p.y)) { const c = RL.freeNear(z, p.x, p.y + 4); if (c) W.teleport(c.x, c.y); } };

  G.on('flash', (z) => { if (!z || !z.player || G.has('giantpick')) return; const e = z.entities.find((q) => q.kind === 'highthin' && far(q, z.player) < 26); if (e) W.log('Your light shines down through the thin place, on to something with four straight sides.', 'muted'); });
  // ================================================================ down: a square bite, and what's under it
  G.registerEntityKind('highthin', { layer: 2, remember: true, verb: (e) => (e && e.holed ? 'go down through the hole' : G.has('giantpick') ? 'cut a hole with the pick' : null), defaults: { solid: true, footprint: true, glyph: '#', color: '#a8e0c0', name: 'a thin place', desc: 'You can feel air coming up through the thin place.' },
    init(e) { e.sprite = ['.---.', '|: :|', '\'---\'']; e.spriteAnchor = { x: 2, y: 1 }; e.foot = 0; },
    onTick(e, dt, z) { const b = BT.out(z).find((q) => far(q, e) < 9); if (b && e.saw !== b) { e.saw = b; W.log('The beetle walks round the edge of the thin place, looking in.', 'muted'); } },
    onBump(e, z) {
      if (!G.has('giantpick') && !e.holed) { const T3 = [e.say, 'You stamp on it, and it rings, and something a long way down rings back.', 'You hit it as hard as you can. You\'ve made a square dent the size of a pinhead, and hurt your wrist.', 'You put your ear to it, and hear wind blowing on the other side.']; if ((e.saidT || 0) > z.t) return; e.saidT = z.t + 0.8; e.tries = e.tries || 0; W.log(T3[e.tries++ % T3.length], 'muted'); fx.wave(z, e.x, e.y, { r: 8, t: 0.4, glyphs: '·-', color: e.color }); return; } if (z.duel || z.falling || z.t < 0.9) return;   // a key still held down from the last fall doesn't bite
      fx.bits(z, e.x, e.y, { n: 24, w: 5, h: 3, glyphs: '▪▫\'', colors: ['#e8d8a0', e.color, '#8a80b0'], speed: 15, life: 0.6, up: 6 }); fx.shake(z, 4, 0.2);
      if (e.lamp) { z.remove(e); z.spawn({ kind: 'highlamp', id: 'high_lamp', x: e.x, y: e.y }); W.log('You cut a square hole in the black glass with the giant\'s pick, and orange light comes up out of it.', 'c-acc'); return; }
      W.log(e.holed ? 'You sit on the edge and let go.' : { tw_giants1: 'You hit the worn rug with the giant\'s pick. The rug, the floor and the cloud all give way at once.', tw_giants: 'You cut a square hole in the thin cloud with the giant\'s pick, and you fall through it.', tw_high: 'You cut a square hole with the giant\'s pick, through the thin grass and the black stuff under it, and you fall in.' }[z.id], 'c-acc'); z.falling = { t: 0, to: e.to, x: e.x, y: e.y }; H.fx.hole(z, e.x, e.y); log('bites through', z.id, 'to', e.to[0]); } });
  G.registerEntityKind('highlamp', { layer: 2, remember: true, verb: () => 'take it', defaults: { solid: true, glyph: '&', color: '#ff9a4a', light: { radius: 7, color: '#ff8a3a', intensity: 1.2, flicker: 0.15 }, name: 'the lamp of cinders', desc: 'A black iron lamp, burning without a wick or any oil.' }, onBump(e, z) { z.remove(e); G.give('lampcinders'); W.log('You lift the lamp of cinders out of the black glass. It\'s warm, and it starts to hum when you turn it north.', 'c-good'); log('has the lamp of cinders'); } });
  G.registerEntityKind('highlip', { layer: 1, verb: () => null, defaults: { solid: false, hidden: true, glyph: '_', color: '#a89cd0', name: 'the front edge of the cube', desc: 'The front edge of the black cube. It drops straight down to a flat floor.' }, onStep(e, z) { if (z.rlCarry) return; RL.carry(z, { path: [[e.x, e.y], [e.x, 82], [e.x, 104]], secs: 1.1, height: 3 }); log('slides down the front of the cube'); } });
  G.registerEntityKind('highcastle', { layer: 1, verb: () => null, defaults: { solid: false, hidden: true, glyph: ',', color: '#8ad08a', name: 'mown grass', desc: 'Mown grass, rolled flat.' }, onStep(e, z) { if (z.t - (z.castleT || -9) < 2) return; z.castleT = z.t; RL.go('castle'); } });
  G.registerEntityKind('highheap', { layer: 2, remember: true, verb: (e) => (st().heap ? null : 'look through it'), defaults: { solid: true, footprint: true, glyph: '$', color: '#ffd070', light: { radius: 3, color: '#ffd080', intensity: 0.9, flicker: 0.1 }, name: 'what else fell', desc: 'Everything else that\'s fallen through the cloud in a few hundred years: buttons, a thimble, crumbs and a purse.' }, init(e) { e.sprite = ['  .oO,. ', '.(o)$Oo.', '\'O._(_)\'']; e.spriteAnchor = { x: 4, y: 2 }; e.foot = e.y; },
    onBump(e, z) { if (st().heap) return once('heap2', 'The rest of the pile is mostly buttons. One of them has "GRANDMA\'S, PUT BACK" scratched on it.', 'muted'); st().heap = true; const n = RL.ffBase('high', 'find', 1 / 2); G.gain(n); fx.bits(z, e.x, e.y, { n: 30, glyphs: '*·', colors: ['#ffd070', '#fff0b0'], speed: 14, life: 1, up: 7 }); W.log('You look through the pile of things in the round end of the enormous key. They\'ve all fallen through the cloud: buttons, crumbs, a thimble, and a purse with ' + G.fmt(n) + ' fireflies in it.', 'c-ff'); log('finds the purse in the gorge'); } });

  // ================================================================ the bean, the patch and the stalk
  G.registerEntityKind('highbeanlying', { layer: 2, remember: true, verb: () => 'pick it up', defaults: { solid: true, glyph: '●', color: '#8af0a0', light: { radius: 2.4, color: '#7af090', intensity: 0.9, flicker: 0.1 }, name: 'a bean', desc: 'A green bean as big as your fist. It fell out of a pocket, a long way up.' }, onBump(e, z) { z.remove(e); G.give('highbean'); W.log('You pick up the bean, and a patch of earth over by the light starts to sparkle.', 'c-good'); log('has the bean'); } });
  G.registerEntityKind('highbed', { layer: 2, remember: true, verb: () => (st().planted ? 'climb' : G.has('highbean') ? 'plant the bean' : null), defaults: { solid: true, glyph: '*', color: '#7ae89a', name: 'a patch of earth', desc: 'A patch of bright green earth.' },
    init(e) { bed(e); }, onBump(e, z) {
      if (st().planted) return W.goto('tw_highstalk', 70, 164); if (!G.has('highbean')) return once('bed', 'The green earth has been dug over, but there\'s nothing planted in it.', 'muted');
      G.take('highbean', 1); st().planted = true; bed(e); fx.wave(z, e.x, e.y, { r: 26, t: 0.8, glyphs: '\'"', color: '#7ae89a' }); fx.shake(z, 5, 0.5); W.log('You push the bean in with your thumb. The ground shakes, and a stalk as wide as a door shoots up past you and out through the hole in the roof.', 'c-good'); log('plants the bean'); } });
  const bed = (e) => { if (st().planted) { e.sprite = ['  }|{  ', '  {|}  ', ' ~}|{~ ', '  {|}  ', ' /}|{\\ ']; e.spriteAnchor = { x: 3, y: 4 }; e.spriteBg = '#1e4a24'; e.color = '#8ad87a'; e.footprint = true; e.name = 'the stalk'; e.desc = 'The stalk goes up through the hole in the roof.'; e.foot = e.y; e.light = W.light({ radius: 4, color: '#7ae89a', intensity: 0.8 }); } };
  // the tip: grows a cell at a time after the nearest beetle ahead of it; with nothing to follow it leans, and then comes down
  const GROW = { v: 9, see: 140, wait: 5 };
  // what stops the tip, and a beetle: rock hanging over it anywhere, and the open sky at the sides, but not above the last overhang
  // (the crag narrows there, and a stalk that was off to one side ran into nothing you could see and came down)
  const TOP = 27, barred = (z, x, y) => { const n = z.tileAt(x, y).name || ''; return /overhang|underside of an/.test(n) || (y > TOP && /lilac sky/.test(n)); };
  function stalkStart(z) {
    const s = st(); let path = s.path && s.path.length ? s.path.slice() : []; if (!path.length) for (let y = 160; y > 152; y--) path.push([70, y]); z.stalk = { path, acc: 0, lone: 0, done: path[path.length - 1][1] <= 9 }; H.growAll(z, path); H.shove(z, path); s.path = path;
    if (!z.stalk.done) once('stalkhint', 'The tip of the stalk swings about over your head, looking for a light to grow towards, but it isn\'t interested in yours.', 'c-acc');
  }
  function stalkFrame(z, dt) {
    const S = z.stalk; if (!S || S.done) return; const tip = S.path[S.path.length - 1], T1 = { x: tip[0], y: tip[1] }, L = BT.out(z).filter((b) => (b.sat ? b.y <= T1.y + 1 : b.y < T1.y - 4) && far(b, T1) < GROW.see && !b.taken).sort((a, b) => far(a, T1) - far(b, T1))[0];
    if (!L) { if (BT.out(z).some((b) => !b.sat)) return; S.lone += dt; if (S.lone > GROW.wait) flop(z); return; }
    S.lone = 0; S.acc += dt * GROW.v; while (S.acc >= 1) {
      S.acc--; const t = S.path[S.path.length - 1], dx = L.x - t[0], free = (x, y) => !barred(z, x, y) && x > 3 && x < z.w - 4; if (t[1] - L.y < 2 && Math.abs(dx) < 4) { caught(z, L); return; }
      const up = t[1] > L.y ? 1 : 0, sx = G.clamp(Math.round(dx / Math.max(1, t[1] - L.y)), -2, 2), opt = [[sx, up], [Math.sign(dx), up], [0, up], [Math.sign(dx) * 2, 0], [Math.sign(dx), 0]].filter(([a, b]) => a || b); const o = opt.find(([a, b]) => free(t[0] + a, t[1] - b) && free(t[0] + a + 1, t[1] - b)); if (!o) { S.bang = (S.bang || 0) + 0.12; if (S.bang > 2.4) { S.bang = 0; once('bang', 'The tip of the stalk keeps bumping against the rock.', 'c-bad'); L.taken = true; } return; } S.bang = 0;
      const nx = t[0] + o[0], ny = t[1] - o[1]; if (Math.abs(o[0]) > 1) { S.path.push([t[0] + Math.sign(o[0]), t[1]]); H.growCell(z, t[0] + Math.sign(o[0]), t[1], S.path.length); } S.path.push([nx, ny]); H.growCell(z, nx, ny, S.path.length); H.shove(z, S.path);
      if (ny <= 9) { S.done = true; W.log('The tip of the stalk goes up through the cloud and stays there.', 'c-good'); log('the stalk reaches the cloud'); fx.shake(z, 3, 0.4); return; }
    }
  }
  function caught(z, b) { z.remove(b); st().spent = (st().spent || 0) + 1; fx.bits(z, b.x, b.y, { n: 8, glyphs: '·*', colors: ['#8ab0ff', '#e890c8'], speed: 6, life: 1, up: 12 }); once('spent', 'The leaves close on the beetle. It flies straight up out of them, and soon it\'s too far away to see.', 'c-acc'); }
  // Nobody is left on a ledge with an empty bag: five beetles are sitting on the stalk, just under the tip. The stalk doesn't go after
  // these (`taken`), and neither do the ravens; it does once you've caught one and let it go yourself
  function spare(z) {
    if ((G.state.inv.gloambeetle || 0) > 0 || BT.out(z).some((b) => b.taken)) return; const P = z.stalk.path; let n = 0;
    for (let k = 0; k < 5; k++) { const q = P[Math.max(0, P.length - 4 - k * 4)]; if (!q) continue; const b = BT.release(z, q[0], q[1], 0, 0); if (!b) continue; BT.sit(b); b.taken = true; n++; }
    if (n) { once('spare', 'Some beetles have settled on the stalk, just under the tip.', 'c-acc'); log('beetles on the ledge:', n); }
  }
  // it comes down to the last ledge it had got past, and brings you with it, gently
  function flop(z) {
    const S = z.stalk, p = z.player, tip = S.path[S.path.length - 1]; S.lone = 0; const L = H.LEDGES.map((l) => l.y).filter((y) => y > tip[1] + 6).sort((a, b) => a - b)[0]; let keep = 8; if (L) { const k = S.path.findIndex((q) => q[1] <= L); if (k > 0) keep = k + 1; }
    // a ledge holds whoever is standing on it, and the stalk as far up as that ledge
    const at = (z.tileAt(p.x, p.y) || {}).name || '', on = /ledge/.test(at) && H.LEDGES.find((l) => p.x >= l.x - 2 && p.x <= l.x + l.w + 1 && p.y <= l.y + 1 && p.y >= l.y - 6); if (on) S.path.forEach((q, k) => { if (q[0] >= on.x - 3 && q[0] <= on.x + on.w + 2 && q[1] <= on.y + 1 && q[1] >= on.y - 6) keep = Math.max(keep, k + 1); });
    if (S.path.length - keep < 3) return spare(z); const cut = S.path.slice(keep), to = S.path[keep - 1], down = !on && p.y < to[1] - 1; S.path = st().path = S.path.slice(0, keep); H.ungrow(z, S.path); fx.bits(z, tip[0], tip[1], { n: 20, glyphs: '~\'', colors: ['#8ad87a', '#a8e88a'], speed: 9, life: 0.8, up: 3 }); once('flop', 'With nothing to follow, the stalk slowly leans over and comes down, ' + (on ? 'but only as far as this ledge.' : 'and you come down gently with it.'), 'c-bad'); log('the stalk flops back', cut.length, 'cells'); spare(z); if (down || z.tileSolid(p.x, p.y)) RL.carry(z, { path: [[p.x, p.y], [to[0], to[1]]], secs: 1.2, height: 2 });
  }
  function stalkBeetle(b, z, dt) {   // goes up over bare rock, a good way, and then waits there with its light on
    const S = z.stalk, tip = S && S.path[S.path.length - 1]; if (b.sat) { if (tip && !b.up && b.dir && (b.dir[0] || b.dir[1]) && b.y > tip[1] - 7) { b.up = true; b.sat = false; b.gone = 0; b.dir = [0, -1]; } return true; }   // sitting: it stays where it is, unless it stopped below the tip
    b.acc = (b.acc || 0) + dt * 30; const [a, c] = b.dir[0] || b.dir[1] ? b.dir : [0, -1]; while (b.acc >= 1) { b.acc -= c ? (a ? Math.hypot(1, AS) : AS) : 1; const x = b.x + a, y = b.y + c, t = z.inside(x, y) ? z.tileAt(x, y) : null; if (!t || x < 5 || x > z.w - 6 || y < 5 || y > z.h - 4 || barred(z, x, y)) { b.sat = true; if (t && /lilac sky/.test(t.name || '')) W.log('The beetle stops at the edge of the rock and won\'t go out over the sky, where there\'s nothing for the stalk to lean on.', 'muted'); break; } b.x = x; b.y = y; b.gone = (b.gone || 0) + (c ? AS : 1); if (b.gone > (c ? 62 : 30)) { b.sat = true; break; } }
    // one that went off to the side and stopped below the tip goes on up till it's ahead of it: the stalk never looks down
    if (b.up && !b.sat && tip && b.y <= tip[1] - 9) b.sat = true; return true;
  }
  G.data.zones.tw_giants.onBeetleBack = (b) => { if (b.fromStalk) st().spent = Math.max(0, (st().spent || 0) - 1); };
  H.beetleOut = (b, z, dt) => (z.id === 'tw_highstalk' ? stalkBeetle(b, z, dt) : false);

  // ================================================================ the round of the cloud
  const HITS = 3, PER = { bush: 1, chest: 0, tree: 0 };
  function round(z) {
    const N = H.ROUND.length, open = st().door || RL.dead('giant'); z.men = []; for (const b of BT.out(z)) if (b.fromStalk) z.remove(b); if (st().spent > 0) for (let k = 0; k < Math.min(12, st().spent); k++) { const t = H.THINS[k % H.THINS.length], b = BT.release(z, Math.round(t[0] + (k % 3) * 3 - 3), Math.round(t[1] + 2 + (k % 2)), 0, 0); BT.sit(b); b.fromStalk = true; }
    for (let i = 0; i < 6; i++) { const e = z.spawn({ kind: 'highman', id: 'high_man' + i, x: 150, y: 20, size: 1, pose: i % 2 ? 'bag' : 'stand', armed: false, spriteWhole: true, name: 'a giant', desc: 'A giant who hasn\'t seen you. You only come up to his bootlaces, which are the same as yours.' }); e.solid = false; e.u = i * N / 6; e.wait = 0; e.next = 0; z.men.push(e); }
    z.job = { k: 0, hits: 0, n: 0, first: null }; doorTo(z, open); H.STOPS.forEach((q, k) => { const t = z.find(q.thing); if (t) t.act = (e, zz) => hitStop(zz, k, e); });
  }
  const stopU = (() => { let c; return () => (c = c || H.STOPS.map((q) => { let b = 0, d = 1e9; H.ROUND.forEach(([x, y], i) => { const v = far({ x, y }, q); if (v < d) { d = v; b = i; } }); return b; })); })();
  function doorTo(z, open) { for (const e of z.entities) if (/^high_door\d/.test(e.id)) { e.hidden = !open; e.shut = !open; } z.doorOpen = open; if (!open && !z.find('high_doorshut')) for (let k = 0; k < 18; k++) z.spawn({ kind: 'thing', id: k ? 'high_doorshut' + k : 'high_doorshut', x: H.DOOR.x + 1 + k, y: H.COTTAGE.y + H.COTTAGE.h, solid: true, glyph: '=', color: '#b08a50', name: 'the front door', desc: 'The front door\'s shut. There\'s a sign on it, as high up as a church clock: "NO HAWKERS. HOME WITH A FULL BAG, OR NOT AT ALL."', onBump0: true }); if (open) for (const e of z.entities.filter((q) => /^high_doorshut/.test(q.id))) z.remove(e); }
  // you do what they do: the same number of blows, and wait for a look in the bag. In order, starting anywhere
  function hitStop(z, k, e) {
    const J = z.job, q = H.STOPS[k]; if (st().door || RL.dead('giant')) { if (q.at !== 'bush') return once('done', 'You give it a whack for old times\' sake.', 'muted'); const n = (z.knocks || (z.knocks = {})); if ((z.shaken || {})[k]) return; n[k] = (n[k] || 0) + 1; fx.bits(z, z.player.x, z.player.y - 2, { n: 8, glyphs: '%\'*', colors: ['#9ad098', '#f0d060'], speed: 10, life: 0.6, up: 5 }); fx.shake(z, 1, 0.1); if (n[k] >= HITS) H.shake(z, k); return; } if (J.pause > 0) return;
    if (J.first != null && k !== J.k) { if (k === (J.k + H.STOPS.length - 1) % H.STOPS.length) return; return missed(z); }
    if (J.first == null) { J.first = J.k = k; J.n = 0; } J.hits++; fx.bits(z, z.player.x, z.player.y - 2, { n: 8, glyphs: '%\'*', colors: q.at === 'chest' ? ['#e0b060'] : ['#9ad098', '#f0d060'], speed: 10, life: 0.6, up: 5 }); z.float(z.player.x, z.player.y - 1, String(J.hits), '#fff4d8', 0.6); fx.shake(z, 1, 0.1);
    if (J.hits < HITS) return; J.hits = 0; J.n++; J.pause = 1.2; J.k = (k + 1) % H.STOPS.length; if (q.at === 'bush') H.shake(z, k); W.log({ bush: 'Something falls out of the bush. You put it in your bag and look in the bag.', chest: 'You open the chest, look at the bottom of it and shut it again.', tree: 'You hit the tree and nothing falls out, so you nod and get ready to move on.' }[q.at], 'c-acc'); log('the round', J.n, 'of', H.STOPS.length);
    if (J.n === 3) once('round3', 'You\'re very good at this, as if you\'d been doing it for ages.', 'c-acc');
    if (J.n >= H.STOPS.length) { st().door = true; doorTo(z, true); W.log('The front door opens by itself, the way it does for somebody coming home with a full bag.', 'c-good'); log('the door opens'); }
  }
  function missed(z) {
    const p = z.player; z.job = { k: 0, hits: 0, n: 0, first: null, pause: 2 }; z.halt = 3; W.log('You\'ve missed one out. The whole line of giants stops and looks about, high over your head.', 'c-bad'); log('a step missed'); foot(z, p.x, p.y, null);
  }
  const foot = (z, x, y, by) => { const b = { x: Math.round(x) - 4, y: Math.round(y) - 1 }; H.fx.boot(z, b.x, b.y, 1.05); RL.blow(z, { cells: RL.rect(b.x, b.y, 9, 4), tell: 1.05, raw: T.raw('high', 'medium'), hazard: true, color: '#8a2a22', name: 'somebody\'s boot, by accident', knock: 4, onLand(zz) { H.fx.dust(zz, b.x + 4, b.y + 2, 2); } }); void by; };
  // His boots are something you can hit while he stands still (a bump, as with everything here). He pulls the foot back, looks about for what stung him, and treads on it, twice
  G.registerEntityKind('highboots', { layer: 1, remember: false, verb: () => 'hit it', defaults: { solid: false, spriteOnly: true, glyph: '\u00a0', sprite: ['_'.repeat(17)], spriteColor: () => '#000000', name: 'a boot', desc: 'A boot just like yours, but long enough to sleep in.' }, onBump(e, z) { sting(e.of, z); } });
  function boots(e, z) {
    let b = e.boots; if (!b) { b = e.boots = z.spawn({ kind: 'highboots', id: e.id + '_boots', x: e.x, y: e.y, spriteAnchor: { x: 8, y: 0 }, hidden: true }); b.of = e; }
    b.x = e.x; b.y = e.y; const p = z.player, still = e.peer > 0 || e.wait > 0 || z.halt > 0 || !!e.sting; b.solid = still && !(p.y === b.y && Math.abs(p.x - b.x) <= 9);
  }
  const OWS = ['He says "Ow!" in your voice, snatches his foot back and looks about for whatever stung him.', 'He says "Ow!" again, louder.'];
  function sting(e, z) {
    const p = z.player; z.float(p.x + p.dx * 2, p.y + p.dy, '*', '#fff4d8', 0.4); if (e.sting && e.sting.t < 1.7) return; fx.bits(z, p.x + p.dx, p.y + p.dy, { n: 8, glyphs: '*\'', colors: ['#e0c8a0', '#fff4d8'], speed: 8, life: 0.5, up: 4 }); fx.shake(z, 2, 0.2);
    e.peer = 0; e.lure = null; e.land = 0; e.sting = { t: 0, trod: 0, x: e.sting ? e.sting.x : e.x, away: p.x < e.x ? 1 : -1 }; z.float(e.x, e.y - 14, 'OW', '#f0d060', 1); W.log(OWS[Math.min(OWS.length - 1, z.ows || 0)], 'c-acc'); z.ows = (z.ows || 0) + 1; log('a giant is stung');
  }
  function stung(e, z, dt) {
    const S = e.sting; if (!S) return false; S.t += dt; const p = z.player, t = S.t, back = t < 0.25 ? t / 0.25 : t < 4.6 ? 1 : Math.max(0, 1 - (t - 4.6) / 0.4); e.x = Math.round(S.x + S.away * 6 * back);
    const flip = t < 1.7 ? Math.floor(t / 0.4) % 2 === 1 : p.x < e.x; if (flip !== e.flip || e.pose !== 'stand') { e.flip = flip; H.dress(e, 1, 'stand'); } if (t > 0.6 && !S.asked) { S.asked = true; z.float(e.x, e.y - 14, '?', '#fff4d8', 0.9); }
    if (t > 1.7 + S.trod * 1.5 && S.trod < 2) { S.trod++; if (far(p, e) < 70) { H.say1(z, 'wasp', 'He thinks you\'re a wasp, and he\'s trying to tread on you.', 'c-bad'); foot(z, p.x, p.y, e); log('a giant treads at you'); } }
    if (t >= 5) { e.x = S.x; e.sting = null; e.free = z.t + 6; } return true;
  }
  // Under his feet: he stops with one foot up and looks to see what that was. He isn't an enemy, and he isn't scenery
  const SAYS = ['He stops with one foot in the air and bends down to look at you. Then he puts the foot down next to you, very carefully.', 'He lifts his boot to check that you aren\'t stuck to the bottom.', 'He says "Mind out," in a slow, deep version of your voice.'];
  function noticed(e, z, dt) {
    const p = z.player; if (e.peer > 0) { e.peer -= dt; if (e.peer < 1.5 && !e.said) { e.said = true; z.float(e.x, e.y - 14, '?', '#fff4d8', 1.2); } if (e.peer <= 0) { e.free = z.t + 9; H.dress(e, 1, 'stand'); } return true; }
    if ((e.free || 0) > z.t || Math.abs(p.x - e.x) > 11 || p.y > e.y + 1 || p.y < e.y - 6) return false;
    e.peer = 2; e.said = false; e.flip = p.x < e.x; H.dress(e, 1, 'stand'); H.fx.dust(z, e.x, e.y, 2); const n = z.peers = (z.peers || 0) + 1; W.log(SAYS[(n - 1) % SAYS.length], 'c-acc'); log('a giant looks down'); return true;
  }
  // A beetle let go on the cloud: the nearest of them leaves the round to have a look, and treads on it to see. If the cloud's thin there, his foot goes through
  function lured(e, z, dt) {
    const Q = e.lure; if (!Q) { const b = BT.out(z).find((q) => !q.trod && far(q, e) < 80 && !z.men.some((o) => o.lure && o.lure.b === q) && !z.men.some((o) => o !== e && !o.lure && far(o, q) < far(e, q)));
      if (!b || e.wait > 0) return false; e.lure = { b, back: false }; H.say1(z, 'lure', 'One of the giants sees the beetle, says "Ooh!" and steps off the path.', 'c-acc'); log('a giant goes after a beetle'); return true; }
    if (Q.tread > 0) { Q.tread -= dt; if (Q.tread <= 0) { Q.back = true; const T1 = z.entities.find((q) => q.kind === 'highthin' && !q.holed && far(q, { x: Q.x, y: Q.y }) < 16); if (T1) { T1.holed = true; T1.sprite = ['.---.', '|   |', '\'---\'']; T1.spriteBg = '#0a0a14'; T1.name = 'a hole in the cloud'; T1.desc = 'The hole\'s the shape of the front of a boot. You can see the moor through it.'; H.fx.dust(z, T1.x, T1.y, 4); fx.shake(z, 5, 0.4); z.invalidate(); W.log('His foot goes straight through the thin place. He pulls it out, checks that none of the others saw, and goes back to the path.', 'c-good'); log('a giant opens', T1.id); } } return true; }
    const home = H.ROUND[Math.floor(e.u) % H.ROUND.length], to = Q.back ? { x: home[0], y: home[1] + 3 } : z.entities.includes(Q.b) ? { x: Q.b.x, y: Q.b.y + 2 } : null; if (!to) { Q.back = true; return true; }
    const dx = to.x - (Q.px == null ? e.x : Q.px), dy = to.y - (Q.py == null ? e.y : Q.py), m = Math.hypot(dx, dy * AS), v = Math.min(m, 20 * dt); Q.px = (Q.px == null ? e.x : Q.px) + (m ? dx / m * v : 0); Q.py = (Q.py == null ? e.y : Q.py) + (m ? dy / m * v : 0); e.x = Math.round(Q.px); e.y = Math.round(Q.py); e.foot = e.y; const flip = dx < -1; if (Math.abs(dx) > 1 && flip !== e.flip) { e.flip = flip; H.dress(e, 1, 'stand'); }
    if (m < 1.5) { if (Q.back) { e.lure = null; e.free = z.t + 2; } else { Q.b.trod = true; Q.x = Q.b.x; Q.y = Q.b.y; Q.tread = 1.15; foot(z, Q.x, Q.y, e); } } return true;
  }
  function roundFrame(z, dt) {
    const N = H.ROUND.length, J = z.job, U = stopU(); if (J.pause > 0) J.pause -= dt; if (z.halt > 0) z.halt -= dt;
    for (const e of z.men) {
      boots(e, z); if (stung(e, z, dt)) continue;
      if (noticed(e, z, dt) || lured(e, z, dt)) continue;
      const at = Math.floor(e.u) % N; if (z.halt > 0) { if (e.pose !== 'peer0') { H.dress(e, 1, 'stand'); } continue; }
      if (e.wait > 0) { e.wait -= dt; const hit = e.wait > 2.2, S = H.STOPS[e.stop], bx = Math.round(S.tx), by = Math.round(S.ty); if (hit && e.flip !== bx < e.x) { e.flip = bx < e.x; } H.dress(e, 1, hit ? 'stand' : 'bag');
        if (hit && S.at !== 'chest' && Math.floor(e.wait * 1.1) !== e.wk) { e.wk = Math.floor(e.wait * 1.1); e.land = 0.42; H.fx.mitten(z, e, bx, by, 0.42); }
        if (e.land > 0 && (e.land -= dt) <= 0) { fx.bits(z, bx, by, { n: 14, w: 16, h: 4, glyphs: '%\'', colors: ['#9ad098', '#f0d060'], speed: 11, life: 0.6, up: 6 }); z.float(bx, by - 5, 'WHACK', '#f0d060', 0.7); if (far(S, z.player) < 90) { fx.shake(z, 1, 0.12); H.say1(z, 'whack', 'He hits the bush four times, looks in his bag and goes on to the next thing, all without looking down.', 'c-acc'); } } continue; }
      const ahead = z.men.some((o) => o !== e && ((o.u - e.u + N) % N) < 34); if (ahead) continue;
      const was = at; e.u = (e.u + dt * 11) % N; const now = Math.floor(e.u) % N, s = was === now ? -1 : U.findIndex((u) => (was < now ? u > was && u <= now : u > was || u <= now)); if (s >= 0) { e.wait = 5; e.stop = s; e.wk = -1; }
      const [x, y] = H.ROUND[now], b = H.ROUND[(now + 6) % N]; e.x = Math.round(x); e.y = Math.round(y) + 3; e.foot = e.y; const pose = Math.floor(e.u / 7) % 2 ? 'stand' : 'bag', flip = b[0] < x; if (e.pose !== 'stand' || e.flip !== flip) { e.flip = flip; H.dress(e, 1, 'stand'); } void pose;
      const stride = Math.floor(e.u / 13); if (stride !== e.stride) { e.stride = stride; const c = H.ROUND[(now + 12) % N], sx = stride % 2 ? 4 : -4, fx0 = c[0] + sx, fy = c[1] + 2; if (far({ x: fx0, y: fy }, z.player) < 60) { foot(z, fx0, fy, e); } }
    }
  }

  // ================================================================ the burning rain, until the third of them is dead
  const RAIN = 'the burning rain';
  H.k = () => (G.flag('twRainStopped') ? 0 : (3 - Math.min(2, RL.finished())) / 3);
  const gully = (x, y) => x > 318 && x < 358 && y > 62 && y < 109;
  // dry: under a drawing you can walk in under, inside a boulder's lee (just south of something tall and solid), in at the hole
  H.dry = (z, x, y) => {
    if (z.id === 'tw_highcave') return !gully(x, y); if (y < 12 || (x > 240 && y < 88 && y > 78) || (y > 97 && x > 14 && x < 44)) return true;   // the lawn's end, the cave's mouth, and the end of the road where you come in and wake
    for (const e of z.entities) if (e.kind === 'highroof' && ((x >= e.x && x < e.x + e.w && y >= e.y && y < e.y + e.h) || (e.under && x >= e.under.x && x < e.under.x + e.under.w && y >= e.under.y && y < e.under.y + e.under.h))) return true;
    for (const e of z.entities) if (e.solid && e.sprite && e.sprite.length >= 4 && e.kind === 'highblock' && x >= e.x - e.spriteAnchor.x && x < e.x - e.spriteAnchor.x + e.sprite[0].length && y > e.y - e.spriteAnchor.y && y <= e.y - e.spriteAnchor.y + e.sprite.length + 1) return true;
    return false;
  };
  function rainFrame(z, dt) {
    const k = H.k(); if (z.id !== 'tw_high' && z.id !== 'tw_highcave') return; if (k > 0 && !z.raining) { z.raining = true; let memo = new Map(), n0 = z.entities.length; H.fx.rain(z, () => (z === W.zone ? H.k() : 0), (x, y) => { if (n0 !== z.entities.length) { memo = new Map(); n0 = z.entities.length; } const i = y * z.w + x; let v = memo.get(i); if (v == null) { v = H.dry(z, x, y); memo.set(i, v); } return v; }); if (z.id === 'tw_high') once('rain', 'The rain hisses where it lands on the grass, but the ground under the boulders is dry.', 'c-bad'); }
    if (k > 0) { const p = z.player, w = RL.wear(z, dt, !H.dry(z, p.x, p.y), { name: RAIN, first: 0.05 * k + 0.01, more: 0.022 * k }); if (w.on && Math.random() < dt * (3 + 9 * w.k)) fx.bits(z, p.x, p.y - 1, { n: 2, glyphs: '~\'', colors: ['#b8e070', '#e8ffc0'], speed: 4, life: 0.4, up: 5 }); }
    else if (z.raining) { z.raining = false; lift(z); W.log('The rain gets thinner and thinner while you watch, and then it stops.', 'c-good'); }
  }

  // ================================================================ the first look up the track (once; any key ends it)
  const easeIO = (v) => v * v * (3 - 2 * v), lookAt = (t) => (t < 1.8 ? easeIO(t / 1.8) : t < 3.4 ? 1 : t < 4.8 ? 1 - easeIO((t - 3.4) / 1.4) : 0);
  H.camera = (z) => { const q = z.lookUp; if (!q) return [0, 0]; const k = q.cut == null ? lookAt(q.t) : q.from * (1 - easeIO(Math.min(1, q.cut / 0.3))); return [58 * k, -84 * k, true]; };   // true: a look away on purpose (11-world-engine.md, camera)
  // so many beetles about, for whoever has come without: never more than makes MOST of them with the ones you carry, so there's nothing to farm
  const MOST = 12; function gather(z, n, at) { if ((st().path || []).length && RL.been('high') && G.has('giantpick')) return; const out = BT.out(z), want = Math.min(n - out.length, MOST - out.length - ((G.state.inv || {}).gloambeetle || 0)); for (let k = 0; k < want; k++) BT.sit(BT.release(z, at[k][0], at[k][1], 0, 0)); if (want > 0) log('beetles put about:', want); }
  H.enter = (z) => {
    if (H.landing) { H.landing = false; H.fx.dust(z, z.player.x, z.player.y, 2); }
    people(z); H.died = false; H.sort(z); if (z.id === 'tw_highstalk') stalkStart(z);
    z.lookWait = z.id === 'tw_high' && !G.flag('twHighLook') && z.player.y > 90;
    if (z.id === 'tw_thorn' && H.thornStart) H.thornStart(z);
  };
  H.leave = () => {};
  H.frame = (z, dt) => {
    if (z.dying) H.died = true;
    if (z.later && !z.dying) { const p = z.player, go = z.later.filter(([, x, y]) => far(p, { x: x + 8, y: y + 6 }) > 70); if (go.length) { z.later = z.later.filter((q) => !go.includes(q)); for (const [k, x, y] of go) H.troll(z, 'high_troll' + k, x, y); } }   // nobody is standing over you where you wake
    if (z.id === 'tw_highcave') for (const [n, x, y] of [['hall', H.HALLWAY.x, H.HALLWAY.y], ['brink', 128, 80]]) if (!(st().woke || {})[n] && !z.dying && far(z.player, { x, y }) < 14) { (st().woke = st().woke || {})[n] = true; RL.wakeAt(z, z.player.x, z.player.y); }   // so that nobody walks the caves again from the door
    if (st().slab && !z.slabPic) { z.slabPic = true; H.fx.carried(z, () => H.st().slab); } else if (!st().slab) z.slabPic = false;
    if (z.soon) { const f = z.soon; z.soon = null; f(); return; }
    // the first look up the track waits till every key is up, so nobody walks unseen; any key then ends it at once
    if (z.lookWait && !W.held.size && !z.dying) { z.lookWait = false; G.setFlag('twHighLook'); z.lookUp = { t: 0 }; W.log('The track goes up over the moor towards something white, a long way off.', 'c-acc'); }
    if (z.lookUp) { const q = z.lookUp; if (q.cut != null) q.cut += dt; else { q.t += dt; if (W.held.size) { q.from = lookAt(q.t); q.cut = 0; } } if (q.t >= 4.8 || q.cut >= 0.3) z.lookUp = null; }
    if (z.falling) { z.falling.t += dt; if (z.falling.t > 0.55) { const to = z.falling.to; z.falling = null; H.landing = true; W.goto(...to); } return; }
    if (z.id === 'tw_highcave') H.gustFrame(z, dt);
    rainFrame(z, dt); if (z.stalk) stalkFrame(z, dt); if (z.men) roundFrame(z, dt); if (z.id === 'tw_thorn' && H.thornFrame) H.thornFrame(z, dt);
  };
})();

// ================================================================ the thorns: burn your way, and be quicker than it grows back
(function () {
  const W = G.world, H = G.high, RL = G.realm, T = RL.T, AS = W.CELL_ASPECT, fx = W.fx, log = (...a) => console.log('[high]', ...a), once = (k, t, c) => W.logOnce('high:' + k, t, c);
  // RUN: cells a second the fire goes along a cane, both ways; LEFT: seconds ash stands before green comes up in it, and GROW after that until it's a cane again
  const RUN = 34, FLAME = 0.6, LEFT = 4.6, GROW = 1.6, REACH = 3, BURIED = 9, SLOW = 6, DRY = 20;   // BURIED: it goes on under others for so many leaves them lying across your way
  // green wood doesn't burn: SLOW seconds of the lamp for one bite of it. What grows back is green, and is dry again DRY seconds later  // z.thorn.dead: "cane at cell" -> when it burnt. A cell is open when nothing in its heap is still standing
  const key = (n, k) => n * 100000 + k;
  H.thornStart = (z) => { H.plateStart(z); z.thorn = { dead: new Map(), fires: [], ash: new Map(), burns: 0, green: new Map(), slow: null }; if (!G.has('lampcinders')) once('nolamp', 'The hooks catch hold of your sleeve, one after another. You get an arm\'s length in, and it takes a while to pull yourself out.', 'c-bad'); else { RL.hold('lampcinders'); once('lamp', 'The lamp of cinders starts to hum.', 'c-acc'); } };   // in hand as you come in: with something from another place in hand, [e] did that instead, and the canes just stood there
  const topOf = (z, k) => { const h = H.HEAP[k]; for (let i = h.length - 1; i >= 0; i--) if (!z.thorn.dead.has(key(h[i].n, k))) return h[i]; return null; };
  const isLive = (z, q, k) => !!q && (q.live || z.t - (z.thorn.green.has(k) ? z.thorn.green.get(k) : -99) < DRY), greenTile = (q, k) => q.live ? q.tile : H.GREEN['0x12x'[(k * 7 + q.n) % 5]];
  const show = (z, k) => { const x = k % z.w, y = (k - x) / z.w, q = topOf(z, k); z.cells[k] = z.resolveTile(q ? (isLive(z, q, k) ? greenTile(q, k) : H.caneTile(q)) : z.thorn.ash.has(k) ? (z.t - z.thorn.ash.get(k) < FLAME ? H.FLAME : z.t - z.thorn.ash.get(k) > LEFT ? H.SHOOT : H.ASH) : H.BURNT, x, y); };
  function light(z, x, y, all) { const k = y * z.w + x, q = topOf(z, k); if (!q) return false; if (!isLive(z, q, k)) { z.thorn.fires.push({ n: q.n, a: q.d, b: q.d, lo: q.d, hi: q.d, up: true, down: true }); burnAt(z, H.CANES[q.n], q.d); }
    // whatever is right in front of the lamp goes, however much lies over it: the lamp never does nothing
    const TH = z.thorn, hot = []; for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) { const X = x + i, Y = y + j, c = Y * z.w + X; if (!z.inside(X, Y) || !topOf(z, c) || (!all && isLive(z, topOf(z, c), c))) continue; for (const h of H.HEAP[c]) TH.dead.set(key(h.n, c), z.t); TH.ash.set(c, z.t); show(z, c); hot.push({ k: c, t: z.t }); } TH.hot = (TH.hot || []).concat(hot); z.invalidate(); TH.burns++; return true; }
  // everything of this cane at that place along it; and what lies under it there goes too, just as wide. Returns false where another lies over it: that one goes on lying there
  const spans = new Map(), span = (C) => { let m = spans.get(C.n); if (!m) { m = new Map(); for (const [k, d] of C.cells) { if (!H.HEAP[k].length) continue; if (!m.has(d)) m.set(d, []); m.get(d).push(k); } spans.set(C.n, m); } return m; };
  function burnAt(z, C, d) {
    const L = span(C).get(d) || [], TH = z.thorn; let over = 0; for (const k of L) { const q = topOf(z, k); if (q && (q.n > C.n || isLive(z, q, k))) over++; } if (L.length && over > L.length * 0.6) return false;
    for (const k of L) { const o = topOf(z, k); if (o && o.n <= C.n && isLive(z, o, k) && !o.live) continue; for (const q of H.HEAP[k]) if (q.n <= C.n) TH.dead.set(key(q.n, k), z.t); TH.ash.set(k, z.t); show(z, k); } if (L.length) TH.hot = (TH.hot || []).concat(L.map((k) => ({ k, t: z.t }))); return true;
  }
  H.thornFrame = (z, dt) => {
    const TH = z.thorn, p = z.player; if (!TH) return; let changed = false; H.plateFrame(z);
    for (const f of TH.fires) { f.lo -= RUN * dt; f.hi += RUN * dt; const C = H.CANES[f.n]; while (f.down && f.a - 1 >= f.lo) { f.a--; changed = true; if (f.a < 0) f.down = false; else if (burnAt(z, C, f.a)) f.under1 = 0; else if ((f.under1 = (f.under1 || 0) + 1) > BURIED) f.down = false; } while (f.up && f.b + 1 <= f.hi) { f.b++; changed = true; if (f.b >= C.pts.length) f.up = false; else if (burnAt(z, C, f.b)) f.under2 = 0; else if ((f.under2 = (f.under2 || 0) + 1) > BURIED) f.up = false; } }
    TH.fires = TH.fires.filter((f) => f.up || f.down); if (TH.hot) { const out = TH.hot.filter((h) => z.t - h.t >= FLAME); if (out.length) { TH.hot = TH.hot.filter((h) => z.t - h.t < FLAME); for (const h of out) show(z, h.k); changed = true; } }   // you go through when the flames are out, and not before
    if (TH.hot && TH.hot.length && !TH.pic) { TH.pic = true; fx.add(z, { life: 1e6, layer: 'air', until: () => !TH.hot || !TH.hot.length, draw(pen) { for (const h of TH.hot) { const x = h.k % z.w, y = (h.k - x) / z.w, a = (z.t - h.t) / FLAME, g = fx.hash(x, y, fx.beat(z.t, 14)); pen.put(x, y - (g > 0.8 ? 1 : 0), '^*\'"'[Math.floor(g * 4)], [255, 210 - 120 * a, 120 - 100 * a], [150 * (1 - a), 60 * (1 - a), 12]); } } }); } else if (!TH.hot || !TH.hot.length) TH.pic = false;
    // it grows back, in the order it burnt: green first, and then a cane. Not on you: but it has you by the sleeve, and you're moved on
    if ((TH.tick = (TH.tick || 0) + dt) > 0.12) { TH.tick = 0; for (const [k, t] of TH.ash) { const age = z.t - t; if (age < LEFT) continue; const x = k % z.w, y = (k - x) / z.w; if (age < LEFT + GROW) { if (z.tileAt(x, y).name !== 'green shoots' && !topOf(z, k)) { show(z, k); changed = true; } continue; } if (Math.abs(x - p.x) < 3 && Math.abs(y - p.y) < 2) { if (x === p.x && y === p.y && z.t > (TH.prick || 0)) { TH.prick = z.t + 1.6; W.hurtPlayer(Math.ceil(G.stats().maxHp * 0.045), 'a thorn, coming up'); once('prick', 'Green thorns are coming up again, right where you\'re standing.', 'c-bad'); } continue; } TH.ash.delete(k); for (const q of H.HEAP[k]) TH.dead.delete(key(q.n, k)); TH.green.set(k, z.t); show(z, k); if (Math.abs(x - p.x) < 12 && Math.abs(y - p.y) < 7) once('two', 'Where there was one thorn there are now two green ones.', 'c-bad'); changed = true; } }
    if (TH.green.size && (TH.gt = (TH.gt || 0) + dt) > 0.5) { TH.gt = 0; for (const [k, t] of TH.green) if (z.t - t >= DRY) { TH.green.delete(k); show(z, k); changed = true; } }
    // the lamp held to a green one: steam, and in the end a bite out of it
    if (TH.slow) { const q = TH.slow; if (Math.abs(p.x - q.px) > 2 || Math.abs(p.y - q.py) > 1) TH.slow = null; else { if ((q.s = (q.s || 0) + dt) > 0.25) { q.s = 0; fx.bits(z, q.x, q.y, { n: 3, glyphs: '~\'.', colors: ['#d8e8d8', '#a8b8a8'], speed: 5, life: 0.7, up: 6 }); } if (z.t - q.t >= SLOW) { TH.slow = null; light(z, q.x, q.y, true); log('a bite out of a green one'); } } }
    // ash stands until you walk into it
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, -1]]) { const x = p.x + a, y = p.y + b; if (z.inside(x, y) && z.tileAt(x, y).name === 'ash') { z.cells[y * z.w + x] = z.resolveTile(H.BURNT, x, y); if (!a && !b) fx.bits(z, x, y, { n: 4, glyphs: '.\'', colors: ['#a8a4a6', '#6a6668'], speed: 7, life: 0.5, up: 3 }); changed = true; } }
    if (changed) z.invalidate();
  };
  RL.hand({ id: 'lampcinders', name: 'the lamp of cinders', glyph: '&', color: '#ff9a4a', verb: 'burn what\'s ahead', auto: true, can: (z) => z.id === 'tw_thorn' && G.has('lampcinders'), use(z, dx, dy) {
    const p = z.player, TH = z.thorn, c = (dx || dy) ? [dx, dy] : [0, -1]; let wet = null;
    for (let r = 1; r <= REACH; r++) for (const s of [0, 1, -1]) { const x = p.x + c[0] * r + (c[1] ? s : 0), y = p.y + c[1] * r + (c[0] ? s : 0), k = y * z.w + x, q = z.inside(x, y) && H.HEAP[k].length ? topOf(z, k) : null; if (!q) continue; if (isLive(z, q, k)) { wet = wet || [x, y]; continue; } TH.slow = null; light(z, x, y); fx.bits(z, x, y, { n: 8, glyphs: '*\'', colors: ['#ffb050', '#ff7030'], speed: 9, life: 0.4, up: 4 }); log('burns cane', q.n); return true; }
    if (!wet) return false; if (!TH.slow) { TH.slow = { x: wet[0], y: wet[1], px: p.x, py: p.y, t: z.t }; fx.bits(z, wet[0], wet[1], { n: 8, glyphs: '~\'', colors: ['#d8e8d8', '#a8b8a8'], speed: 6, life: 0.7, up: 5 }); once('wet', 'This one\'s green, so it only hisses. The lamp goes dim, and sap runs down on to your hand.', 'c-bad'); } return true; } });
  // somebody who got this far: burnt out, they go home
  H.unstick = (e, z, f) => { if (!G.has('lampcinders')) return once('stuck' + f.id, f.desc, 'muted'); const st = H.st(); (st.freed = st.freed || {})[f.id] = true; z.remove(e); fx.bits(z, e.x + 5, e.y + 3, { n: 18, w: 9, h: 3, glyphs: '*\'', colors: ['#ffb050', '#ff7030'], speed: 9, life: 0.6, up: 4 }); G.gain(RL.ff('high', 'creature')); W.log(f.says, 'c-good'); log('burnt out of the thorns:', f.id); };
  // the green plate: the bramble floor (twilight-plates.js has the same rule, and the words of it): it grows over each slab as you leave it
  const BR = ['%&%%&%', '&%%&%%', '%%&%%&', '%&%%&%'], knot = (f) => (f > 0.66 ? ['&%&%&%', '%&@@%&', '&%@@&%', '%&%&%&'] : f > 0.33 ? [' %&%& ', '&%@@%&', '%&@@&%', ' &%&% '] : ['  %&  ', ' %@@& ', ' &@@% ', '  &%  ']), got = () => G.twilight.plates.got('green');
  const back = (z, why) => { for (const e of z.entities.filter((q) => q.id && String(q.id).startsWith('high_br'))) z.remove(e); z.br = null; const k = z.find('high_knot'); if (k) k.sprite = knot(1); if (why) W.log(why, 'muted'); };
  const PLATE = RL.plate('green', { zone: 'tw_thorn', x: H.KNOT.x + 2, y: H.KNOT.y + 1, gift: 'twgloves', text: 'You pick the green plate up out of the bare middle of the brambles.', when: () => !!H.st().plate && !got() });
  H.plateStart = (z) => { z.br = null; if (!got() && !H.st().plate) z.spawn({ kind: 'thing', id: 'high_knot', x: H.KNOT.x, y: H.KNOT.y, sprite: knot(1), spriteAnchor: { x: 0, y: 0 }, footprint: true, footprintBox: true, spriteColor: (c) => (c === '@' ? '#8af08a' : null), spriteBg: '#1a2a18', glyph: '&', color: '#6aa060', solid: true, name: 'a knot of brambles', verb: () => null, desc: 'A thick knot of brambles, all one stem, wound round something green.' }); };
  H.plateFrame = (z) => {
    if (got() || H.st().plate) return; const p = z.player, S = H.SLABS, i = S.findIndex((q) => p.x >= q.x && p.x < q.x + 6 && p.y >= q.y && p.y < q.y + 4), b = z.br;
    if (i < 0) { if (b) back(z, b.seen.size > 1 ? 'You step off the slabs, and all the brambles draw back to the middle.' : ''); return; } if (!b) { z.br = { cur: i, seen: new Set([i]) }; return; }
    if (i !== b.cur) { const q = S[b.cur]; z.spawn({ kind: 'thing', id: 'high_br' + b.cur, x: q.x, y: q.y, sprite: BR, spriteAnchor: { x: 0, y: 0 }, footprint: true, footprintBox: true, glyph: '%', color: '#6a9a5a', spriteBg: '#1a2a18', solid: true, name: 'brambles', verb: () => null, desc: 'Brambles, grown right over the slab.' });
      b.cur = i; b.seen.add(i); once('bramble', 'The brambles in the middle uncurl and grow over the slab you\'ve just left.', 'c-ff'); const k = z.find('high_knot'); if (k) k.sprite = knot(1 - b.seen.size / S.length);
      if (b.seen.size === S.length) { H.st().plate = true; back(z); if (k) z.remove(k); log('the slab floor is walked'); z.spawn(Object.assign({}, PLATE)); W.log('There\'s no more bramble left in the middle to grow. It all dries up and falls down, and there\'s something green lying where it was.', 'c-good'); return; } }
    const q = S[i]; if (!S.some((o, k) => !b.seen.has(k) && Math.abs(o.sx - q.sx) + Math.abs(o.sy - q.sy) === 1)) back(z, 'There are brambles all round you and nowhere left to go. After a moment they draw back to the middle.');
  };
  H.sash = (e, z) => { if (!G.has('lampcinders')) return once('sash', 'The sash of a dressing gown is caught on a hook, with a rose grown through it. You pull as hard as you can, but the rose won\'t let go.', 'c-acc'); z.remove(e); fx.bits(z, e.x + 3, e.y + 1, { n: 14, glyphs: '*\'', colors: ['#ffb050', '#ff4a5a'], speed: 9, life: 0.6, up: 4 }); G.give('lordsash'); H.st().sash = true; W.log('You hold the lamp to the stem, and the rose lets go of the sash.', 'c-good'); log('has the sash'); };
})();
