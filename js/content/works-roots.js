// The roots, the dark place under the Hollow Tree (zone `roots`, north of the waterworks): roots that grow after light, and
// the wind that goes through them (docs/wiki/57-works-glass.md "Underground"). Map and numbers: works-roots-core.js. Lamps,
// posts and stands: works-dark.js (DARK). The fight in the middle: works-bellows.js. State: hs().bellows once that's won,
// hs().larder once you've been in. Logs: '[roots]'.
(function () {
  const W = G.world, D = window.DARK_CORE, R = window.ROOTS_CORE, H = window.HALL_CORE, DARK = G.dark, K = DARK.kit, ZID = R.ZID, hs = () => G.hall.state();
  const LAMPC = '#ffcf7a', S = R.SNATCH, ROOTS = G.roots = { calm: () => !!hs().bellows, burning: (z) => burning(z) };
  const cellOf = (z, x, y) => y * z.w + x, chAt = (z, x, y) => (z.inside(x, y) ? z.cells[cellOf(z, x, y)].ch : '#');
  const setTile = (z, x, y, ch) => { z.cells[cellOf(z, x, y)] = z.resolveTile(ch); };
  const calm = () => !!hs().bellows;   // the draughts are only warm once the fight is won

  // ---------------------------------------------------------------- the lamp in your hand: it burns here, so there's always something of yours to go for
  DARK.HAND_R = R.HAND_R;
  DARK.handLit = (z) => z.id === ZID && !z._handOut && DARK.inHand() > 0;
  function lampKey(z) {
    const p = z.player; if (!z._handOut || !(DARK.inHand() > 0) || K.lamps(z).some((l) => !l.worksLit && Math.abs(l.x - p.x) <= 1 && Math.abs(l.y - p.y) <= 1)) return false;
    if (gust(z, p.x, p.y).on || (ROOTS.blowing && ROOTS.blowing(z, p.x, p.y))) { z.float(p.x, p.y, 'fff', '#c8b088', 0.6); return true; }
    z._handOut = false; z.float(p.x, p.y, 'lit', LAMPC, 0.7); return true;
  }
  // the lamps black and pale roots go after: those burning on the ground
  const burning = (z) => K.lamps(z).filter((l) => l.worksLit);

  // ---------------------------------------------------------------- the wind
  const laneAt = (x, y) => R.LANES.find((l) => x >= l[0] && x <= l[2] && y >= l[1] && y <= l[3]);
  const early = () => (G.hasAbility('windsense') ? W.WINDSENSE : 0);
  // the wind where you are: { on, up, dir, h (it blows sideways) }, or still air in the lee of something
  function gust(z, x, y) {
    const l = !calm() && !z._awake && laneAt(x, y); if (!l) return { on: false, up: 0 };
    const w = R.wind(z.t, early()), h = l[4] === 'h';
    for (let n = 1; n <= R.WIND.lee; n++) { const a = x - (h ? w.dir * n : 0), b = y - (h ? 0 : w.dir * n); if (!laneAt(a, b)) break; if (z.tileSolid(a, b) && chAt(z, a, b) !== ':') return { on: false, up: 0, lee: true }; }
    return { on: w.on, up: w.up, dir: w.dir, h };
  }
  ROOTS.gust = gust;
  function windFrame(z, dt) {
    if (calm() || z._awake) return; const w = R.wind(z.t, early()), p = z.player, me = gust(z, p.x, p.y);
    if (w.on) {
      for (const l of burning(z)) if (gust(z, l.x, l.y).on) { K.lightLamp(l, false); z.float(l.x, l.y, 'fff', '#c8b088', 0.8); W.logOnce('roots:out', 'The draught puts your lamp out. It would have been all right behind something.', 'c-bad'); console.log('[roots] the wind put out a lamp at', l.x + ',' + l.y); }
      if (me.on) {
        if (DARK.handLit(z)) { z._handOut = true; z.float(p.x, p.y, 'fff', '#c8b088', 0.8); W.logOnce('roots:hand', 'The draught blows out the lamp in your hand. Press C to light it again when the air is still.', 'c-bad'); }
        z._push = (z._push || 0) + dt; if (z._push > R.WIND.push) { z._push = 0; W.knock(me.h ? me.dir : 0, me.h ? 0 : me.dir, 0.5); }
      }
    }
    if (me.up > 0 && !me.on) W.logOnce('roots:leaves', 'Dead leaves lift off the floor and start to run past you.', 'c-acc');
  }
  // leaves: a few as it comes, a great many while it blows
  const leaves = (z) => W.fx.add(z, { life: 1e9, layer: 'air', still: () => { const w = R.wind(z.t, early()); return calm() || !w.up; }, draw(pen, t, k, zz) {
    const w = R.wind(zz.t, early()); if (!w.up || calm() || zz._awake) return; const p = zz.player;
    for (const l of R.LANES) {
      const h = l[4] === 'h', a0 = h ? l[0] : l[1], len = (h ? l[2] : l[3]) - a0 + 1, wide = (h ? l[3] - l[1] : l[2] - l[0]) + 1; if (p.x < l[0] - 45 || p.x > l[2] + 45 || p.y < l[1] - 16 || p.y > l[3] + 16) continue;
      const n = Math.round(len * wide * (w.on ? 0.14 : 0.05 * w.up)), v = (w.on ? 46 : 14) * (h ? 1 : 0.55);
      for (let i = 0; i < n; i++) { const s = W.fx.hash(i, l[0], 7) * len, at = a0 + (((s + w.dir * v * zz.t * (0.7 + W.fx.hash(i, 3, 1) * 0.6)) % len) + len) % len, side = Math.floor(W.fx.hash(i, l[1], 5) * wide), x = h ? at : l[0] + side, y = h ? l[1] + side : at; if (zz.tileSolid(Math.round(x), Math.round(y)) && chAt(zz, Math.round(x), Math.round(y)) !== ':') continue; pen.put(x, y, w.on ? (h ? '-' : '¦') : ',\'`'[i % 3], w.on ? [170, 160, 140] : [150, 120, 80]); }
    }
  } });

  // ---------------------------------------------------------------- pale roots: bridges
  const PALE = R.PALE.map((p) => ({ id: p.id, won: p.won, steps: R.steps(p), tip: p.pts[p.pts.length - 1] }));
  function layPale(z, b, n) {   // n steps grown, from the base
    n = Math.max(0, Math.min(b.steps.length, n)); if (b.n === n) return;
    for (let k = 0; k < b.steps.length; k++) for (const [x, y] of b.steps[k]) if (chAt(z, x, y) === ':' || chAt(z, x, y) === '=') setTile(z, x, y, k < n ? '=' : ':');
    b.n = n; z.invalidate();
  }
  function paleFrame(z, dt) {
    const p = z.player;
    for (const b of z._pale) {
      const all = b.steps.length, near = (l) => Math.hypot(l.x - b.tip[0], (l.y - b.tip[1]) * 1.6) <= R.PALE_NEAR;
      if (hs().posts[b.won]) { if (b.lamp) { if (b.lamp.held === b) b.lamp.held = null; b.lamp = null; } layPale(z, b, all); continue; }
      const l = b.lamp && !b.lamp.dead && b.lamp.worksLit && near(b.lamp) && !b.lamp.by ? b.lamp : burning(z).find((q) => near(q) && !q.by);
      if (b.lamp && b.lamp !== l) { if (b.lamp.held === b) b.lamp.held = null; b.lamp = null; }
      if (l) {
        b.lamp = l; b.wait = R.PALE_WAIT; b.g = Math.min(all, (b.g || 0) + R.PALE_GROW * dt); layPale(z, b, Math.floor(b.g));
        if (b.n === all && !l.held) { l.held = b; W.logOnce('roots:bridge', 'The root closes round the foot of your lamp and holds on to it. It looks thick enough to walk on.', 'c-good'); console.log('[roots] bridge', b.id); }
      } else if (b.g > 0) {
        if (b.wait > 0) { b.wait -= dt; if (!b.creak && b.steps.some((s) => s.some(([x, y]) => x === p.x && y === p.y))) { b.creak = true; W.log('The light\'s gone, and the root under you starts to draw back.', 'c-bad'); z.float(p.x, p.y, 'creak', '#c8e0a0', 0.9); } continue; }
        b.creak = false; b.g = Math.max(0, b.g - R.PALE_GROW * dt); layPale(z, b, Math.ceil(b.g));
        if (chAt(z, p.x, p.y) === ':') return fall(z);
      } else if (DARK.handLit(z) && Math.hypot(p.x - b.tip[0], (p.y - b.tip[1]) * 1.6) <= R.PALE_NEAR && !z._leaned) { z._leaned = true; W.log( 'The pale root on the other side leans over towards your lamp, and stops, because you won\'t stand still. It might come to a lamp that stayed where it was.', 'c-acc'); }
    }
  }
  // off a bridge that isn't there any more, or down the rope: back to the last floor that wasn't an island or a bridge (put down on a bridge that was going, you fell again and again), with every lamp
  function backUp(z) { for (const l of K.lamps(z)) z.remove(l); z._handOut = false; DARK.reset(); const s = z._safe || { x: R.CX, y: 79 }; W.teleport(s.x, s.y); }
  function fall(z) { W.log('You drop into the dark, land in two hundred years of dead leaves, and climb out where you started. You\'ve pulled your lamps in after you.', 'c-bad'); console.log('[roots] fell'); W.hurtPlayer(R.FALL, 'the fall'); if (!z.dying && W.zone === z) backUp(z); }
  const island = (x, y) => x > 141 || (y > 64 && y < 68 && x > 82 && x < 90);

  // ---------------------------------------------------------------- black roots
  // steps from every cell to t. They go over gaps as easily as floor, and only the larder's own goes through its crack
  function ways(z, t, crack) {
    const M = z._rways || (z._rways = new Map()), at = cellOf(z, t.x, t.y), key = (crack ? 'k' : '') + at; let d = M.get(key); if (d) return d;
    d = new Int16Array(z.w * z.h).fill(-1); d[at] = 0; const q = [at];
    for (let n = 0; n < q.length; n++) { const c = q[n], cx = c % z.w, cy = (c / z.w) | 0; if (d[c] > 60) break; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = cx + a, y = cy + b; if (!z.inside(x, y)) continue; const i = y * z.w + x, ch = z.cells[i].ch; if (d[i] >= 0 || (z.cells[i].solid && ch !== ':' && !(crack && ch === 'K'))) continue; d[i] = d[c] + 1; q.push(i); } }
    if (M.size > 60) M.clear(); M.set(key, d); return d;
  }
  const JOIN = { '1,0|1,0': '─', '0,1|0,1': '│', '1,0|0,1': '╮', '1,0|0,-1': '╯', '-1,0|0,1': '╭', '-1,0|0,-1': '╰', '0,1|1,0': '╰', '0,1|-1,0': '╯', '0,-1|1,0': '╭', '0,-1|-1,0': '╮' };
  // the drawing of a root is its own shape, worked out from the cells it lies on
  function shape(e) {
    const B = e.body, x0 = Math.min(...B.map((c) => c.x)), x1 = Math.max(...B.map((c) => c.x)), y0 = Math.min(...B.map((c) => c.y)), y1 = Math.max(...B.map((c) => c.y)), L = Array.from({ length: y1 - y0 + 1 }, () => new Array(x1 - x0 + 1).fill(' '));
    B.forEach((c, n) => { const a = B[n - 1], b = B[n + 1]; let ch = '§'; if (n && b) { const i = [c.x - a.x, c.y - a.y], o = [b.x - c.x, b.y - c.y]; ch = JOIN[i + '|' + o] || JOIN[[-o[0], -o[1]] + '|' + [-i[0], -i[1]]] || (i[0] ? '─' : '│'); } else if (n) ch = e.lamp ? 'Å' : e.whip > 0 ? '*' : '¤'; L[c.y - y0][c.x - x0] = ch; });
    e.sprite = L.map((r) => r.join('')); e.spriteAnchor = { x: e.x - x0, y: e.y - y0 };
  }
  const tipOf = (e) => e.body[e.body.length - 1], gap = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  function letGo(e, z, why) { const l = e.lamp; if (!l) return; e.lamp = null; l.by = null; l.held = null; console.log('[roots] lets go of a lamp:', why); if (!l.dead && chAt(z, l.x, l.y) === ':') { z.remove(l); W.log('Your lamp goes down into the dark on the end of its cord. You haul it up again.', 'muted'); } }
  function target(e, z) {
    const p = z.player, st = z._stand; if (e.wave) return st ? st.post : null;
    const far = (t, most) => { const n = ways(z, t, e.larder)[cellOf(z, e.x, e.y)]; return n >= 0 && n <= most ? n : null; };
    let best = null, bd = 1e9; for (const l of burning(z)) { if (l.by && l.by !== e) continue; if (Math.hypot(l.x - e.x, (l.y - e.y) * 1.6) > (e.larder ? 60 : S.reach * 1.5)) continue; const n = far(l, S.long); if (n !== null && n <= (e.larder ? S.larder : S.reach + 4) && n < bd) { bd = n; best = l; } }
    if (best) return best; if (e.larder) return null;   // the larder's only wants lamps
    const n = far(p, DARK.handLit(z) ? S.reach : S.warm); return n === null || ROOTS.inDen(z) ? null : p;
  }
  function snatchAI(e, z, dt) {
    const p = z.player; e.stun = 0; e.cd = (e.cd || 0) - dt; e.sulk = (e.sulk || 0) - dt; e.acc = (e.acc || 0); e.hot = Math.max(0, (e.hot || 0) - dt);
    const free = (x, y) => !(p.x === x && p.y === y) && !e.body.some((c) => c.x === x && c.y === y) && !z.entities.some((o) => o !== e && !o.dead && o.solid && o.enemy === 'snatchroot' && W.occupies(o, x, y));
    if (e.whip > 0) { e.whip -= dt; return; }
    if (e.lamp) {   // home with it, at the tip
      const l = e.lamp; if (l.dead || !l.worksLit) return letGo(e, z, 'it went out');
      if (e.body.length > 2) { e.acc += dt * (e.larder ? S.haul : S.drag); while (e.acc >= 1 && e.body.length > 2) { e.acc--; e.body.pop(); } const t = tipOf(e); l.x = t.x; l.y = t.y; shape(e); z._litKey = z._seenKey = null; if (e.larder) crackFrame(z, l); }
      else if (e.larder && !(z._crackT > 0) && !hs().larder) {   // you didn't follow it in: the lamp comes back and it will take another
        e.lamp = null; e.sulk = S.sulk; z.remove(l); z._litKey = z._seenKey = null; console.log('[roots] the larder root gives the lamp back'); W.log('The way in shuts. A while later there\'s a tug on the cord and your lamp comes back through the crack, put out. You\'d have to be right behind it.', 'c-acc');
      }
      return;
    }
    if (e.sulk > 0) { e.acc += dt * S.back; if (e.acc >= 1 && e.body.length > 1) { e.acc = 0; e.body.pop(); shape(e); } return; }
    e.think = (e.think || 0) - dt; if (e.think <= 0 || (e.prey && e.prey.dead)) { e.think = 0.3; e.prey = target(e, z); }
    const t = e.prey, tip = tipOf(e); e.engaged = t === p;
    if (!t) { e.acc += dt * S.creep; if (e.acc >= 1 && e.body.length > 1) { e.acc = 0; e.body.pop(); shape(e); } return; }
    if (t === p && gap(tip, p) <= 1) return e.cd <= 0 ? whip(e, z) : undefined;
    if (t.post && gap(tip, t) <= 2) return drink(e, z, dt);
    if (t.kind === 'dlamp' && gap(tip, t) <= 1) { e.lamp = t; if (t.held && t.held !== e) t.held = null; t.by = e; t.held = e; e.acc = -1; z.float(t.x, t.y, 'snap', '#c8a0a0', 0.8); W.log((e.larder ? 'A thin black root takes hold of your lamp and makes off with it.' : 'A black root takes hold of your lamp and starts to drag it off.'), 'c-bad'); if (e.larder) W.logOnce('roots:thief', 'It\'s very quick, and it seems to know exactly where it\'s going.', 'c-acc'); else W.logOnce('roots:snatch', 'Cut it anywhere and it will let go.', 'muted'); console.log('[roots]', e.id, 'took a lamp'); shape(e); return; }
    e.acc += dt * S.creep; if (e.acc < 1) return; e.acc = 0;
    const d = ways(z, t, e.larder), at = d[cellOf(z, tip.x, tip.y)];
    const n = e.body.length < S.long && at > 0 ? [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => ({ x: tip.x + a, y: tip.y + b })).filter((c) => z.inside(c.x, c.y) && d[cellOf(z, c.x, c.y)] >= 0 && d[cellOf(z, c.x, c.y)] < at && free(c.x, c.y)) : [];
    if (n.length) { const c = n[Math.floor(Math.random() * n.length)]; e.body.push(c); e.stuck = 0; shape(e); } else if ((e.stuck = (e.stuck || 0) + 1) > 4 && e.body.length > 1) { e.body.pop(); e.stuck = 0; shape(e); }
  }
  function whip(e, z) {
    const t = tipOf(e), cells = []; for (let b = -1; b <= 1; b++) for (let a = -2; a <= 2; a++) if (z.inside(t.x + a, t.y + b) && !z.tileSolid(t.x + a, t.y + b)) cells.push({ x: t.x + a, y: t.y + b });
    e.whip = S.tell; e.cd = S.every; shape(e);
    z.telegraph(cells, S.tell, (cs) => { if (e.dead) return; shape(e); const p = z.player; if (cs.some((c) => c.x === p.x && c.y === p.y)) W.hurtPlayer(W.afterDef(S.dmg), 'a black root', { hit: true, by: e, knock: { dx: Math.sign(e.x - p.x), dy: Math.sign(e.y - p.y), n: 1 } }); }, '#6a4a5a', { style: 'shadow', full: true });
  }
  function drink(e, z, dt) {
    const st = z._stand; if (!st) return; if (!(e.sip > 0)) { e.sip = S.drink; W.logOnce('roots:drink', 'The root winds itself round the foot of the post and starts to drink. Cut it off.', 'c-bad'); return; }
    if ((e.sip -= dt) > 0) return; e.sip = 0; st.gulps--; z.float(st.post.x, st.post.y - 1, 'glug', '#c8b088', 0.8);
    W.log(st.gulps > 0 ? 'The root takes a long drink of the post\'s light. It can lose ' + st.gulps + ' more.' : 'The last of the post\'s light goes down the root.', 'c-bad'); if (st.gulps <= 0) K.endStand(z, false);
  }
  G.registerEnemy({
    id: 'snatchroot', name: 'black root', deathText: 'The black root goes limp, and what\'s left of it draws back into the earth.', glyph: '§', color: '#8a6078', hp: S.hp, atk: S.dmg, attackSpeed: 0.01, speed: 1, sight: 0, dayOk: true, footprint: true, sprite: ['§'], spriteAnchor: { x: 0, y: 0 },
    drops: { fireflies: [30, 50] }, desc: 'A root as thick as your arm, black all the way along. It goes after anything that\'s alight.',
    spriteColor: (ch, i, j, e) => (ch === 'Å' ? LAMPC : ch === '*' ? '#ff9a8a' : ch === '¤' ? '#d8a0b0' : e.hot > 0 ? '#e8c0c8' : null), ai: snatchAI,
    onDamage(e, amount, opts, z) {
      if (e.larder) { W.logOnce('roots:thin', 'It slides out from under the blow. It\'s too quick to cut, and it takes no notice of you.', 'muted'); return 0; }   // the way into the larder: it can't be cut, or there'd be no way in
      const p = z.player, n = e.body.reduce((b, c, i) => (gap(c, p) < gap(e.body[b], p) ? i : b), 0), stump = e.body.length > 1 && n < S.stump;
      e.hot = 0.3; if (e.whip > 0) e.whip = 0; letGo(e, z, 'cut'); e.sip = 0; if (!stump) e.sulk = S.sulk; e.think = 0;
      if (stump) W.logOnce('roots:stump', 'It\'s softest where it comes out of the wall.', 'c-good');
      return stump ? amount * 3 : amount;
    },
    onFlash(e) { e.stun = 0; return undefined; },
    onDeath(e, z) { letGo(e, z, 'dead'); },
  });
  const plant = (z, id, x, y, more) => { const e = z.spawn(Object.assign({ kind: 'enemy', enemy: 'snatchroot', id, x, y, body: [{ x, y }] }, more)); if (e) shape(e); return e; };
  // the stands: they come out of the walls to drink the post
  const wave = (z, st, small, big, E) => { for (let n = 0; n < small + big; n++) { const [x, y] = E[(n + st.wave) % E.length], at = z.entities.some((o) => o.enemy === 'snatchroot' && !o.dead && o.x === x && o.y === y) ? E[(n + st.wave + 1) % E.length] : [x, y]; plant(z, 'wave' + z.t.toFixed(1) + '-' + n, at[0], at[1], Object.assign({ wave: true, part: st.k }, n >= small ? { hp: S.thick, maxHp: S.thick, name: 'thick black root' } : {})); } z.invalidate(); };

  // ---------------------------------------------------------------- the crack into the larder, and the den's mouth
  const knot = (z, b, open) => { if (b.open === open) return; const p = z.player; if (!open && p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1) return; b.open = open; for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) setTile(z, x, y, open ? 'k' : 'K'); z.invalidate(); console.log('[roots]', b.id, open ? 'opens' : 'closes'); };
  function crackFrame(z, l) { if (Math.abs(l.x - 86) <= 2 && l.y <= R.CRACK.y1 + 2) { if (!(z._crackT > 0)) W.log('The roots across the crack pull apart to let the lamp through.', 'c-acc'); z._crackT = 5; } }
  function doorsFrame(z, dt) {
    const p = z.player, h = hs();
    if (z._crackT > 0) z._crackT -= dt;
    if (!h.larder && p.y < R.CRACK.y0 && p.y > 2 && Math.abs(p.x - 86) < 26) { h.larder = true; W.log('You squeeze in behind it. The gap you came through doesn\'t close up again.', 'c-good'); G.findSecret('works_larder'); G.save(); }
    knot(z, z._crack, !!h.larder || z._crackT > 0);
    const M = R.MOUTH, lit = (x, y) => Math.hypot(x - 86, (y - 58) * 1.6) <= M.dark, light = burning(z).some((l) => !R.inDen(l.x, l.y, 1) && lit(l.x, l.y)) || (DARK.handLit(z) && !R.inDen(p.x, p.y, 1) && lit(p.x, p.y));
    if (calm()) knot(z, z._mouth, true); else if (light) { if (z._mouth.open) W.logOnce('roots:shut', 'The roots close up in front of the light.', 'c-bad'); knot(z, z._mouth, false); } else { if (!z._mouth.open && Math.hypot(p.x - 86, (p.y - 58) * 1.6) < 14) W.logOnce('roots:mouth', 'In the dark you can hear the roots ahead of you drawing apart.', 'c-good'); knot(z, z._mouth, true); }
  }
  ROOTS.inDen = (z) => R.inDen(z.player.x, z.player.y, 1);

  // ---------------------------------------------------------------- the zone
  const coal = (n) => (h) => { h.goods.coal = Math.max(h.goods.coal, Math.min(H.cap(h), h.goods.coal + n)); };
  // walked into, the shut mouth says which light it's keeping out: testers couldn't tell how far away was far enough
  function knotted(z, x, y) {
    const M = R.MOUTH, p = W.zone.player; if (calm() || p.y < 40 || R.inDen(p.x, p.y, 1)) return; const d = (l) => Math.hypot(l.x - 86, (l.y - 58) * 1.6), near = burning(W.zone).filter((l) => !R.inDen(l.x, l.y, 1) && d(l) <= M.dark).length;
    W.logOnce('roots:knot', 'The roots are pulled tight against the light. ' + (DARK.handLit(W.zone) ? 'The lamp in your hand is lit.' : near ? (near === 1 ? 'There\'s a lamp of yours' : 'There are ' + near + ' lamps of yours') + ' still burning too near. You can stand by a lamp and press C to pick it up.' : 'They\'re starting to let go.'), 'c-acc');
  }
  const TILE = (name, glyph, color, more) => Object.assign({ tile: '_', name, glyph, color }, more), KNOT = { tile: '#', opaque: true, name: 'a knot of roots', glyph: '¥', color: ['#8a7a5a', '#7a6c50'] };
  G.registerNote({ id: 'n_roots', cat: 'places', title: 'the roots', text: () => 'Under the Hollow Tree, north of the bottom of the works\' ladder. **Colliers** burned charcoal down here for two hundred years, and then one day they stopped.\n\nThe roots like light. The pale ones come to a lamp and stay with it. The black ones come and take it away. Every few seconds the air moves, first one way and then the other' + (hs() && hs().bellows ? ', but it\'s warm now and puts nothing out.' : '.') });
  G.registerSecret('works_larder', 'where the lamps went');
  const oldLamps = [[68, 8], [71, 12], [73, 6], [77, 10], [79, 5], [82, 13], [92, 6], [95, 12], [97, 8], [101, 5], [103, 11], [106, 9]];
  G.registerZone({
    id: ZID, litSeen: DARK.litSeen, name: 'the roots', scale: 2, map: R.build(G.mapkit), ambient: 0.015, ambientColor: '#a89a80', dayDark: true, music: 'lantern-works',
    spawn: { x: 86, y: 80 }, entries: { hub: { x: 86, y: 80 }, stair: { x: 86, y: 29 } }, adrift: () => true, /* over a gap whose pale root has drawn back: there are ropes down */ respawn: { zone: G.hall.ZID, x: 41, y: 15 }, lampKey, wave,
    nextLine: () => G.book.line(), hudLine: (z) => (z._stand ? ['the post', Math.ceil(z._stand.s.secs - z._stand.t) + ' s to go, ' + z._stand.gulps + (z._stand.gulps === 1 ? ' drink left' : ' drinks left')] : ['[c] lamp', z._handOut && DARK.inHand() ? 'light the one in your hand' : DARK.inHand() + ' in hand, ' + K.lamps(z).length + ' down']),
    legend: {
      '#': { tile: '#', name: 'packed earth', color: ['#4a3c30', '#43362b'], desc: 'Earth, with stones in it, and roots holding all of it up.' },
      R: { tile: '#', name: 'the taproot', glyph: '▒', color: ['#7a5e40', '#6e5438'], desc: 'The Hollow Tree\'s taproot. It\'s as thick as a house, and it goes on down.' },
      '.': TILE('trodden earth', '.', ['#5e5040', '#54473a'], { desc: 'Earth, trodden flat by two hundred years of boots.' }), ',': TILE('ash', '.', ['#5a5856', '#504e4c'], { desc: 'Cold ash, ankle deep.' }),
      f: TILE('flagstones', '.', ['#6a645a', '#5e5950'], { desc: 'Flagstones, swept.' }), k: TILE('a gap in the roots', '.', ['#8a7a5a', '#7a6c50'], { desc: 'The roots have pulled apart here.' }),
      '=': TILE('a pale root', '=', ['#c8e0a0', '#b4cc90'], { desc: 'A pale root as wide as a plank, holding on tight at both ends.' }),
      ':': { tile: '#', opaque: false, solid: true, name: 'a long drop', glyph: ' ', bg: ['#07070d', '#090910'], color: '#24202c', desc: 'There\'s no floor there.' },
      K: Object.assign({ desc: 'Roots, knotted together so tightly that you couldn\'t get a hand through.', onBump: knotted }, KNOT), S: { tile: '#', opaque: false, name: 'sacks', glyph: '&', color: ['#8a7454', '#7c684c'], desc: 'Empty charcoal sacks, folded and stacked.' },
      o: { tile: '#', name: 'a stone post', glyph: 'O', color: '#8a8070', desc: 'A stone post, holding the roof up. The air is still on one side of it.' },
    },
    entities: [
      { kind: 'exit', id: 'roots_out', x: 86, y: 81, glyph: '+', color: '#b07a40', name: 'the door to the waterworks', desc: 'The door back to the bottom of the ladder.', to: DARK.ZID, at: 'north' },
      { kind: 'sign', id: 'roots_sign', x: 82, y: 71, glyph: '¶', color: '#c8a870', name: 'a notice', text: () => 'PLEASE DON\'T FEED BELLOWS' + (hs().bellows ? '\n\nThe DON\'T has been rubbed out.' : '') },
      ...[[73, 69, 'charcoal ↑'], [74, 63, '← charcoal'], [89, 63, 'charcoal →']].map(([x, y, text], n) => ({ kind: 'wallword', id: 'roots_way' + n, x, y, text })),
      { kind: 'sign', id: 'roots_tally', x: 74, y: 71, glyph: '≡', color: '#a89a80', name: 'a tally on the wall', text: () => 'Somebody has chalked up days in fives along the whole wall. Under the last five it says: "Fire\'s out. Told it we\'d be back Thursday."' + (hs().bellows ? '\n\nUnderneath, in your writing, it says "Thursday".' : '') },
      ...[68, 76, 92, 100].map((x, n) => ({ kind: 'thing', id: 'roots_heap' + n, x, y: 77, glyph: '▲', sprite: [' ▄▄ ', '▟██▙'], spriteAnchor: { x: 1, y: 1 }, footprint: true, solid: true, verb: null, color: '#5a5450', name: 'a cold clamp', desc: 'A clamp: a heap of wood with turf over it, for burning into charcoal. This one was never lit.' })),
      { kind: 'thing', id: 'roots_bunk', x: 106, y: 75, glyph: '╤', sprite: ['╒═══╕', '└───┘'], footprint: true, solid: true, verb: null, color: '#8a7050', name: 'a bunk', desc: 'A bunk with the blanket folded on it. There are four, and one of them is enormous and full of straw.' },
      ...['c1', 'c2'].map((k) => ({ kind: 'wpost', id: 'post_' + k, post: k, x: D.POSTS[k].x, y: D.POSTS[k].y })),
      { kind: 'wpost', id: 'post_c3', post: 'c3', x: D.POSTS.c3.x, y: D.POSTS.c3.y, when: calm },
      ...R.CLAMPS.map(([x, y], n) => ({ kind: 'rclamp', id: 'clamp' + n, n, x, y })),
      { kind: 'enemy', enemy: 'bellows', id: 'bellows', x: R.BELLOWS.ends[1], y: R.BELLOWS.rows[0], when: () => !calm() },
      { kind: 'bellows', id: 'bellows_asleep', x: 82, y: 46, when: calm },
      ...R.BLACK.map(([id, x, y, part, larder]) => ({ kind: 'enemy', enemy: 'snatchroot', id: 'black_' + id, x, y, part, larder: !!larder, solid: !larder, ...(larder ? { name: 'a thin black root', color: '#b08aa0', desc: 'A long thin root, too quick to cut. It takes no notice of you. It wants a lamp.' } : {}), when: () => (larder ? !hs().larder : !hs().posts[part]) })),
      ...[[158, 50], [151, 20], [165, 61]].map(([x, y], n) => ({ kind: 'thing', id: 'roots_rope' + n, x, y, glyph: '¡', color: '#c8a870', name: 'a rope', verb: 'climb down', solid: true, desc: 'A colliers\' rope, tied round a root. It goes down to the leaves, and from there you could climb out where you came in.', onBump: (e, z) => { if (z._stand) return; W.log('You go down the rope and climb out again on the near side, pulling your lamps in after you.', 'muted'); backUp(z); } })),
      { kind: 'chest', id: 'roots_sack', x: 34, y: 72, name: 'a full sack', holds: (e) => (e.open ? '' : '60 charcoal'), text: 'This sack never got as far as the forge. You send 60 charcoal up to the works.', onOpen: () => coal(60)(hs()) },
      { kind: 'chest', id: 'roots_side', x: 162, y: 60, name: 'a collier\'s tin', fireflies: 2500, items: [{ id: 'ironstone', q: 2 }], text: 'A collier\'s dinner tin, with his savings where the dinner should be. He must have thought nobody would ever come out here for it.' },
      { kind: 'chest', id: 'roots_lamp', x: 88, y: 6, name: 'a lamp with oil in it', holds: (e) => (e.open ? '' : 'a lamp'), emptyText: 'That was where the good one stood.', text: 'Out of all of them, one still has oil in it. It has the works\' mark on the bottom. You have another lamp to set down.', onOpen: () => { hs().lamps++; console.log('[roots] found a lamp; now', hs().lamps); } },
      ...oldLamps.map(([x, y], n) => ({ kind: 'thing', id: 'roots_old' + n, x, y, glyph: 'A', color: ['#8a7a60', '#7a8a8a', '#8a6a5a'][n % 3], solid: false, verb: null, name: ['a miner\'s lamp', 'a ship\'s lantern', 'a child\'s night light', 'a carriage lamp', 'a lamp with a church on it', 'half a lamp'][n % 6], desc: 'Dry, and cold. Something has polished it.' })),
      { kind: 'thing', id: 'roots_flame', x: 108, y: 9, glyph: '+', color: '#d08050', name: 'a door with a flame on it', verb: 'try', solid: true, desc: 'An iron door with a flame painted on it.', onBump: () => W.log('The door has a flame painted on it and a brass nozzle where the keyhole should be. It smells of gas, a very long time ago.', 'muted') },
    ],
    onEnter(z) {
      G.discover('n_roots'); z._stand = null; z._handOut = false; DARK.reset(); z._awake = false; z._pale = PALE.map((b) => Object.assign({}, b, { n: -1, g: 0, lamp: null })); z._crack = Object.assign({ id: 'crack', open: false }, R.CRACK); z._mouth = Object.assign({ id: 'mouth', open: false }, R.MOUTH); z._crackT = 0; z._safe = null; z._rways = null;
      for (const b of z._pale) layPale(z, b, hs().posts[b.won] ? b.steps.length : 0);
      for (const e of z.entities) if (e.enemy === 'snatchroot') { e.body = [{ x: e.x, y: e.y }]; shape(e); }
      if (z.cells[cellOf(z, z.player.x, z.player.y)].solid) W.teleport(86, 80);
      W.fx.clear(z); leaves(z); if (ROOTS.wake) ROOTS.wake(z); DARK.sync(z);
      W.logOnce('roots:first', 'It smells of smoke down here, very old smoke. You light one of the works\' lamps and carry it in front of you.', 'muted');
      console.log('[roots] entered with', hs().lamps, 'lamps');
    },
    onFrame(z, dt) {
      DARK.cool(dt); if (z.dying) return; const p = z.player; if (!island(p.x, p.y) && !ROOTS.inDen(z) && !z.tileSolid(p.x, p.y) && chAt(z, p.x, p.y) !== '=') z._safe = { x: p.x, y: p.y };
      windFrame(z, dt); paleFrame(z, dt); doorsFrame(z, dt); DARK.standFrame(z, dt); if (ROOTS.fight) ROOTS.fight(z, dt);
    },
  });
  // the way in: north of the hatch, from the day section 2 opens
  const V = G.data.zones[DARK.ZID], open = () => !!hs().two; V.entries = Object.assign(V.entries || {}, { north: { x: 75, y: 25 } });
  V.entities.push({ kind: 'exit', id: 'dk_north', x: 75, y: 23, glyph: '+', color: '#b07a40', name: 'the north door', to: ZID, at: 'hub', requires: open, lockedText: 'This door is stuck. The wood has swollen, and there\'s earth behind it. You\'d have to wait until it dried out.',
    desc: () => (open() ? 'A door that has come open by itself. The air coming through it smells of old smoke.' : 'A low door in the north wall, swollen shut.') });
})();
