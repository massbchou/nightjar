// The settling tank under the works and the thing that lives in it, the Damper: the fight at the bottom of section 1
// (docs/wiki/56-works-wax.md "The settling tank"). Numbers: works-dark-core.js DAMPER, TANK. The rest of the waterworks,
// the lamps and the snuffers: works-dark.js (DARK.kit). State: hs().damper once she's beaten. Logs: '[damper]'.
// The fight in one line: she's only as solid as the light on her, and she goes for the lamps that make her so.
(function () {
  const W = G.world, D = window.DARK_CORE, B = D.DAMPER, H = window.HALL_CORE, T = window.HALL_TUNING, DARK = G.dark, K = DARK.kit, hs = () => G.hall.state();
  const LAMPC = '#ffcf7a', P = D.TANK;
  const LOOK = {
    asleep: [' .-----. ', '( -   - )', " '-----' "], walk: [' .-----. ', '( o   o )', " '--~--' "], gape: [' .-----. ', '( .-O-. )', " '-----' "],
    swing: [' \\-----/ ', '( >   < )', " '-----' "], spit: [' .-----. ', '( *(O)* )', " '-----' "], thin: [' . - - . ', ':       :', " ' - - ' "],
  };
  const pose = (e, k) => { const s = LOOK[e.lit > 0 || k === 'gape' || k === 'spit' ? k : 'thin']; if (e.sprite !== s) e.sprite = s; };
  const HOME = { x: P.x + 8, y: P.y };
  const inTank = (x, y) => Math.pow((x - P.x) / (P.rx + 1), 2) + Math.pow((y - P.y) / (P.ry + 1), 2) <= 1;
  // how many of your lamps have their light on the middle of her
  const litBy = (e, z) => K.lamps(z).filter((l) => l.worksLit && K.lights(z, l, e.x, e.y)).length;
  const body = (e) => W.spriteCells(e), gapTo = (e, t) => Math.min(...body(e).map((c) => Math.max(Math.abs(c.x - t.x), Math.abs(c.y - t.y) * 1.5)));
  const bracketAt = (l) => D.BRACKETS.some(([x, y]) => Math.abs(l.x - x) <= 1 && l.y === y);

  function breathe(e, z, prey) {
    const L = K.lamps(z).filter((l) => l.worksLit && (l === prey || (!bracketAt(l) && Math.abs(l.x - e.x) <= B.reach && Math.abs(l.y - e.y) <= B.reach / 2)));
    for (const l of L) { K.lightLamp(l, false); l.smoke = bracketAt(l) ? 0 : B.smoke; z.float(l.x, l.y, 'fff', '#c8b088', 0.8); }
    e.fire = (e.fire || 0) + 1; e.rest = 0.7;
    W.log(L.length > 1 ? 'She breathes in, and ' + (L.length === 2 ? 'both' : 'all ' + L.length) + ' lamps near her go out.' : 'She breathes in, and the lamp goes out.', 'c-bad');
    W.logOnce('damper:smoke', 'The wick\'s still smoking. It won\'t light again for a few seconds.', 'muted');
    console.log('[damper] put out', L.length, 'lamps; holding', e.fire);
  }
  function swing(e, z, mul) {
    const near = new Map(); for (const c of body(e)) for (let b = -1; b <= 1; b++) for (let a = -2; a <= 2; a++) { const x = c.x + a, y = c.y + b; if (z.inside(x, y) && !z.tileSolid(x, y)) near.set(y * z.w + x, { x, y }); }
    e.busy = B.swing.tell; e.swingCd = B.swing.every * mul; e.act = 'swing';
    z.telegraph([...near.values()], B.swing.tell, (cells) => {
      if (e.dead) return; const p = z.player;
      if (cells.some((c) => c.x === p.x && c.y === p.y)) W.hurtPlayer(W.afterDef(B.swing.dmg), 'the Damper swings round', { hit: true, by: e, knock: { dx: Math.sign(p.x - e.x) || 1, dy: 0, n: 2 } });
    }, '#c8a8e8', { style: 'shadow', full: true });
  }
  // two mouthfuls of flame come back up as one long one. It lights any lamp it goes over, whatever its wick is doing
  function spit(e, z) {
    const p = z.player, d = Math.max(Math.abs(p.x - e.x), Math.abs(p.y - e.y)) || 1, dx = (p.x - e.x) / d, dy = (p.y - e.y) / d, cells = [], seen = new Set();
    for (let n = 3; n < 40; n++) { const x = Math.round(e.x + dx * n), y = Math.round(e.y + dy * n); if (!z.inside(x, y) || z.tileSolid(x, y)) break; for (const [a, b] of Math.abs(dx) >= Math.abs(dy) ? [[0, 0], [0, 1], [0, -1]] : [[0, 0], [1, 0], [-1, 0], [2, 0], [-2, 0]]) { const k = (y + b) * z.w + x + a; if (!seen.has(k) && z.inside(x + a, y + b) && !z.tileSolid(x + a, y + b)) { seen.add(k); cells.push({ x: x + a, y: y + b }); } } }
    e.busy = B.spit.tell; e.act = 'spit'; e.fire = 0;
    W.logOnce('damper:spit', 'Her cheeks fill up and glow. She can\'t hold two of them down.', 'c-bad');
    z.telegraph(cells, B.spit.tell, (cs) => {
      if (e.dead) return; const on = (t) => cs.some((c) => c.x === t.x && c.y === t.y);
      if (on(z.player)) W.hostileHit({ damage: B.spit.dmg, burns: true, by: e, name: 'a mouthful of flame' }, z);
      for (const l of K.lamps(z)) if (!l.worksLit && on(l)) { l.smoke = 0; K.lightLamp(l, true); z.float(l.x, l.y, 'lit', LAMPC, 0.8); W.log('The flame goes over your lamp and lights it again.', 'c-good'); console.log('[damper] her own flame lit a lamp'); }
      z.telegraph(cs, 0.35, () => {}, '#ff9a4a', { style: 'light', light: { color: '#ffb060', intensity: 0.9 } });
    }, '#ff9a4a', { style: 'lane' });
  }
  function call(e, z, n) {
    W.log('She makes a noise like a drain, and something answers from the walls.', 'c-bad'); console.log('[damper] calls', n, 'at hp', e.hp);
    for (let k = 0; k < n; k++) { const [x, y] = P.edges[k % P.edges.length], at = K.freeNear(z, x, y); if (at) z.spawn({ kind: 'enemy', enemy: 'snuffer', id: 'dampkid' + z.t.toFixed(1) + '-' + k, x: at.x, y: at.y, kid: true }); }
  }
  // a lamp she was drawing the flame out of gets its size back when she's stopped
  function letGo(e) { const t = e.prey; if (t && t.light && t.worksLit) t.light.radius = D.LAMP_R * 2; e.prey = null; e.gapeT = 0; }
  function reset(e, z) {
    letGo(e);
    e.hp = e.maxHp; e.phase = 0; e.awake = false; e.fire = 0; e.prey = null; e.gapeT = 0; e.busy = 0; e.engaged = false; e.angry = 0; e.x = HOME.x; e.y = HOME.y; z.invalidate();   // back to her place, or she'd sleep across the way in
    for (const x of z.entities.slice()) if (x.kid) z.remove(x);
    console.log('[damper] settles down again');
  }
  function wake(e) { if (e.awake) return; e.awake = true; e.gone = 0; e.rest = 1.2; W.log('Something the size of a cart turns over in the dark, and sniffs.', 'c-bad'); W.logOnce('damper:hint', 'You can only make out the side of her that a lamp is shining on.', 'c-acc'); console.log('[damper] awake'); }
  function ai(e, z, dt) {
    const p = z.player, here = inTank(p.x, p.y); e.lit = litBy(e, z);
    if (!e.awake) {
      pose(e, 'asleep'); if (!here || Math.abs(p.x - e.x) > 22) return;
      return wake(e);
    }
    e.gone = here ? 0 : (e.gone || 0) + dt; if (e.gone > B.leave) return reset(e, z);
    e.engaged = true; e.rest = (e.rest || 0) - dt; e.swingCd = (e.swingCd || 0) - dt;
    if (e.busy > 0) { e.busy -= dt; pose(e, e.act); return; }
    if (e.gapeT > 0) {
      const t = e.prey; pose(e, 'gape'); if (!t || t.dead || !t.worksLit) { letGo(e); e.rest = 0.4; return; }
      e.gapeT -= dt; if (t.light) t.light.radius = D.LAMP_R * 2 * (0.5 + 0.5 * Math.max(0, e.gapeT / e.gapeOf)); if (e.gapeT <= 0) { breathe(e, z, t); e.prey = null; } return;
    }
    pose(e, 'walk'); if (e.rest > 0) return;
    // every lamp in the tank, and any outside it that reaches her: those she draws at from as far as her breath goes
    const lit = K.lamps(z).filter((l) => l.worksLit && (inTank(l.x, l.y) || K.lights(z, l, e.x, e.y)));
    if (e.swingCd <= 0 && gapTo(e, p) <= 2) return swing(e, z, lit.length ? 1 : 0.6);
    if (e.fire >= 2) return spit(e, z);
    if (!lit.length) { W.logOnce('damper:dark', 'With nothing left alight, she comes for you.', 'c-bad'); if (gapTo(e, p) > 1) K.walkTo(e, z, p); return; }
    const d = (l) => Math.hypot(l.x - e.x, (l.y - e.y) * 2), t = lit.sort((a, b) => d(a) - d(b))[0];
    if (gapTo(e, t) <= (inTank(t.x, t.y) ? 1 : B.reach)) { e.prey = t; e.gapeOf = e.gapeT = bracketAt(t) ? B.hold : B.gape; z.float(e.x, e.y - 2, 'hhhhhhh', '#9a8ac8', e.gapeT * 0.8); W.logOnce('damper:gape', 'She opens her mouth over the lamp. She\'s too big to put off with a knock.', 'c-bad'); return; }
    K.walkTo(e, z, t);
  }
  G.registerEnemy({
    id: 'damper', name: 'Damper', glyph: 'D', color: '#8a7ab8', hp: B.hp, atk: B.swing.dmg, attackSpeed: 0.01, speed: B.speed, sight: 0, boss: true, dayOk: true, music: 'boss',
    sprite: LOOK.asleep, spriteAnchor: { x: 4, y: 1 }, footprint: true, footprintBox: true, spriteWhole: true, spriteAlways: false, drops: { fireflies: B.ff },
    desc: 'The snuffers\' mother, as big as a cart. She\'s only as solid as the light that\'s on her.',
    spriteColor: (ch, i, j, e) => (ch === '*' || ch === 'O' ? '#ffcf7a' : ch === 'o' || ch === '>' || ch === '<' ? '#d8d0f0' : e.lit >= 3 ? '#d8c8f8' : e.lit === 2 ? '#b0a0d8' : e.lit === 1 ? '#8a7ab8' : '#4a4468'),
    phases: [{ at: 0.6, onEnter: (e, z) => call(e, z, 2) }, { at: 0.3, onEnter: (e, z) => call(e, z, 3) }],
    ai,
    onDamage(e, amount, opts, z) {
      wake(e);   // struck in her sleep from the passage, she wakes, and is whole again B.leave seconds later if you stay out there
      const n = Math.min(3, litBy(e, z)), k = B.share[n];
      if (!k) { z.float(e.x, e.y, '~', '#8c86a8', 0.6); W.logOnce('damper:none', 'Your blow goes through the dark side of her.', 'muted'); return 0; }
      if (n === 1) W.logOnce('damper:one', 'There\'s only a thin slice of her in the light, and that\'s all you hit.', 'muted'); else if (n === 2) W.logOnce('damper:two', 'With two lamps on her there\'s more to hit.', 'c-acc'); else W.logOnce('damper:three', 'Three lamps on her, and she\'s as solid as a cow.', 'c-good');
      return amount * k;
    },
    onFlash(e) { e.stun = 0; return undefined; },
    onDeath(e, z) {
      letGo(e); const h = hs(); h.damper = true; for (const x of z.entities.slice()) if (x.kid) z.remove(x);
      console.log('[damper] beaten at playTime', Math.round(G.state.playTime));
      W.log('She coughs, and coughs, and every flame she ever swallowed comes up at once. When you can see again there\'s nobody there.', 'c-ff');
      W.log('She\'s left a brass key and a long pole with a wick on the end. "FOREMAN", it says on the handle.', 'c-acc');
      G.give('taper'); G.findSecret('works_damper'); W.hint('There\'s a post at the far end of the tank, and a ladder in the north wall.'); G.save(); z.invalidate();
    },
  });
  G.registerSecret('works_damper', 'what was living in the settling tank');

  G.ABILITIES.taper = 'works candles you set down burn G.bag.LONG times as long, and creatures in their light (or a works lamp\'s) take x G.bag.TAPER (js/content/works-bag.js, engine W.BLOW_MULS; the foreman\'s long taper)';
  G.registerItem({ id: 'taper', name: 'the foreman\'s long taper', slot: 'offhand', ability: 'taper', color: '#d8b888',
    does: 'candles you set down burn twice as long, and anything standing in their light takes a fifth more from every blow',
    desc: 'A pole as long as your arm with a wick on the end, for lighting lamps you can\'t reach. It says FOREMAN on the handle. The candles catch properly when you light them with this.' });

  // ---------------------------------------------------------------- the tank: door, brackets, the pump post, the ladder up
  const shut = () => !hs().damper;
  G.registerEntityKind('dkdoor', { layer: 2, remember: true, verb: () => 'open', defaults: { solid: true, glyph: '+', color: '#b07a40', name: 'a door, nailed shut' },
    onBump(e, z) {
      const q = hs().posts.s2;
      if (!(q && q.up >= 1 && q.on)) return W.log(q ? 'The door is nailed shut, or it looks it. You\'d need the post behind you burning higher to see.' : 'A door, nailed shut.', 'muted');
      hs().tank = true; z.remove(e); z.invalidate(); console.log('[damper] the tank door is open'); G.save();
      W.log('With the post turned up you can see that the nails are only painted on. The door opens.', 'c-good');
    } });
  G.registerEntityKind('dkbracket', { layer: 0, remember: true, verb: () => null, defaults: { solid: false, glyph: 'Y', color: '#b08a4a', name: 'an iron bracket', desc: 'A bracket for hanging a lamp on, higher than your head. A lamp hung here would be harder to get at.' } });
  const V = G.data.zones[DARK.ZID];
  V.entities.push(
    { kind: 'dkdoor', id: 'dk_tankdoor', x: P.door.x, y: P.door.y, when: () => !hs().tank },
    { kind: 'sign', id: 'dk_tanksign', x: P.door.x + 3, y: P.door.y - 1, glyph: '¶', color: '#c8a870', name: 'a slate', text: 'SETTLING TANK. Hang your lamps on the brackets and keep them apart. Do NOT hang them all together. She likes that. - Foreman' },
    ...D.BRACKETS.map(([x, y], n) => ({ kind: 'dkbracket', id: 'dk_bracket' + n, x, y })),
    { kind: 'enemy', enemy: 'damper', id: 'damper', x: HOME.x, y: HOME.y, when: shut },
    { kind: 'chest', id: 'dk_tank', x: P.x + 8, y: P.y + P.ry - 1, name: 'the foreman\'s box', fireflies: 1500, items: [{ id: 'ironstone', q: 2 }], requires: () => !shut(), lockedText: 'It\'s the foreman\'s box, and it\'s locked. The key isn\'t here.', text: 'The brass key fits the foreman\'s box. His wages are still in it.' },
    { kind: 'thing', id: 'dk_up', x: P.x, y: P.y - P.ry, glyph: 'H', color: '#c8a870', name: 'a ladder', verb: 'climb', solid: true, desc: () => (shut() ? 'A ladder up to a grating with a lock on it. You can hear water on the other side.' : 'The ladder up to the grating behind Old Gulp\'s pool.'),
      onBump() { if (shut()) return W.log('The grating at the top is locked. The key isn\'t here.', 'muted'); const w = G.data.zones.well3.entries.grating; W.log('You unlock the grating and climb out behind Old Gulp\'s pool.', 'c-acc'); G.enterZone('well3', w.x, w.y); } },
  );
  // the other side of the ladder: a grating in the wall behind the pool, with a light moving about in it from the day the works opens
  const Z3 = G.data.zones.well3; if (!Z3) throw new Error('[damper] well3 must be registered before works-damper.js');
  Z3.entries = Z3.entries || {}; Z3.entries.grating = { x: 72, y: 11 };
  Z3.entities.push({ kind: 'thing', id: 'w3_grating', x: 73, y: 10, glyph: '#', color: '#c8a870', name: 'a grating', verb: 'look through', solid: true, when: () => G.flag('gulpDead'),
    light: { radius: 2.5, color: '#ffcf7a', intensity: 0.6, flicker: 0.6 },
    desc: () => (G.state.hall && G.state.hall.damper ? 'The grating down to the settling tank under the lantern works.' : 'A grating in the wall behind the pool. Something with a light in it is moving about on the other side.'),
    onBump() { const h = G.state.hall; if (!(h && h.damper)) return W.log('Through the grating you can see a light going round and round, low down, as if somebody was carrying it in their mouth. It\'s locked on this side.', 'muted'); G.dark.enterAt(P.x, P.y - P.ry + 1); } });
  // The ledge under the grating has deep water on every side. Once Old Gulp is beaten there are planks from its east end to the shore,
  // so the ladder comes out somewhere (not before: his fight is built round a pool you can't get behind).
  const PLANKS = [[76, 13], [78, 14], [78, 15]], enter3 = Z3.onEnter;
  Z3.legend = Object.assign({}, Z3.legend, { k: { tile: '_', name: 'a plank', glyph: '=', color: ['#a07a4a', '#94703f'], desc: 'A plank off somebody\'s lamp crate, laid over the corner of the pool.' } });
  Z3.onEnter = function (z) { if (G.flag('gulpDead')) for (const [x, y] of PLANKS) z.setTile(x, y, 'k'); return enter3 && enter3.apply(this, arguments); };
  const beaten = () => !!(G.state.hall && G.state.hall.damper);
  (G.gossip = G.gossip || {}).oldgulp = [
    [() => !beaten(), 'There\'s a grating in the wall behind me with a light going round in it. I used to think it was my dinner, and I looked at it every night for years. It never came out.'],
    [() => !beaten(), 'I don\'t like whatever lives behind that wall. It eats lamps, and I should know how that feels. You have to shine a light on it from more than one side before you can see it properly.'],
    [beaten, 'You came through the wall! I thought I was the only one down here who ate lamps. Is she all right? Is she smaller?'],
    [beaten, 'It\'s nice having a door. Nobody has used it yet except you, but I like to look at it.'],
  ];
  // the pump post has no stand to hold: she was the stand
  DARK.pumpDialog = (e, z) => {
    const h = hs(), q = h.posts.s3, t = T.POSTS.s3; if (shut()) return W.log('The post is cold, and there\'s something big between you and the rest of the tank.', 'muted');
    const on = q && q.on, sz = G.fmt(t.light);
    G.ui.say(t.name, 'A lamp post with a wheel on it instead of a pipe. ' + (on ? 'It\'s burning ' + sz + ' light a minute, and the old pump is turning. Every other post sends twice as much while it does.' : 'Lit, it would burn ' + sz + ' light a minute and turn the old pump, and every other post would send twice as much.'),
      [on ? { label: 'put it out', fn: () => { H.setPost(h, 's3', false); DARK.sync(z); } } : { label: 'light it', cls: h.light >= H.toStart('s3') ? 'ffbtn' : 'cant', fn: () => {
        if (h.light < H.toStart('s3')) return W.log('It takes ' + H.toStart('s3') + ' candles on the shelf to start it, and there are ' + G.fmt(Math.floor(h.light)) + '.', 'c-bad');
        if (q) H.setPost(h, 's3', true); else H.winPost(h, 's3'); console.log('[damper] the pump post is lit'); G.save(); DARK.sync(z); W.log('The wheel shudders, squeals, and starts to turn. All the pipes in the roof begin to rattle.', 'c-good'); } }, { label: 'go back up to the hall', fn: () => G.hall.enter('hatch') }, { label: 'leave it', fn() {} }]);
  };
})();
