// THE KNOT GARDEN (zone tw_knot), behind the far corner of the hedge maze: the purple plate. Spec: docs/wiki/45-hedge-maze.md.
// A chase on one screen: gather every light in the lanes while four box-hedge spiders hunt you, each its own way. The
// four corner lamps turn them for a while. Their speed is a share of yours, so quick shoes don't settle it. Lanes and
// walls are TWILIGHT_MAZE.KNOT, each tile 4 x 2 cells.
(function () {
  const W = G.world, Z = window.TWILIGHT_MAZE, TWL = G.twilight, Q = window.TWILIGHT_TUNING.PLATES.knot, { got, win } = TWL.plates;
  const TW = 4, TH = 2, K = Z.KNOT, w = K[0].length, h = K.length, IN = Z.KNOT_IN, MIDX = IN.x;
  const at = (x, y) => (K[y] || '')[x], lane = (x, y) => at(x, y) === '.' || at(x, y) === 'o';
  const cell = (t) => ({ x: t.x * TW + 1, y: t.y * TH }), tile = (p) => ({ x: Math.floor(p.x / TW), y: Math.floor(p.y / TH) });
  const map = K.map((r, y) => Array.from(r).map((c, x) => (y === h - 1 && x === MIDX ? 'X' : c === '#' ? '#' : c === '-' ? '-' : c === ' ' ? 's' : ',').repeat(TW)).join('')).flatMap((r) => [r, r]);
  const lanes = []; K.forEach((r, y) => Array.from(r).forEach((c, x) => { if (c === '.') lanes.push({ x, y }); }));
  const LIGHTS = lanes.filter((t) => Math.abs(t.x - IN.x) + Math.abs(t.y - IN.y) > 1), BUG = 'gloambeetle';
  const LAMPS = []; K.forEach((r, y) => Array.from(r).forEach((c, x) => { if (c === 'o') LAMPS.push({ x, y }); }));
  const DIRS = [[0, -1], [-1, 0], [0, 1], [1, 0]], DOOR = (() => { for (let y = 0; y < h; y++) { const x = K[y].indexOf('-'); if (x >= 0) return { x, y }; } })();
  const TUNNEL = K.map((r) => r[0] === '.'), wrap = (x) => (x + w) % w, open = (x, y) => (x < 0 || x >= w ? TUNNEL[y] : lane(x, y));
  // the four: straight at you; ahead of where you're going; the far side of you from the first; at you from far off, back to its corner up close
  const WHO = [{ c: '#e06a5a', name: 'a clipped spider', home: { x: w - 2, y: 1 } }, { c: '#e8a0d0', name: 'a clipped crab', home: { x: 1, y: 1 } }, { c: '#70c8d8', name: 'a clipped moth', home: { x: w - 2, y: h - 2 } }, { c: '#e8b060', name: 'a clipped snail', home: { x: 1, y: h - 2 } }];
  G.registerEntityKind('twclipped', { layer: 4, verb: () => null, defaults: { solid: false, glyph: '&', desc: 'It was clipped out of a box hedge, and then it got up.' },
    init(e) { e.sprite = ['&&&&', '^^^^']; e.spriteAnchor = { x: 1, y: 0 }; e.spriteAlways = true; } });
  G.registerEntityKind('twknotlight', { layer: 1, verb: () => null, defaults: { solid: false, glyph: '•', color: '#f4e0a0', name: 'a little light', desc: 'A little light sitting on the gravel.' } });
  G.registerEntityKind('twknotbug', { layer: 3, verb: () => null, defaults: { solid: false, glyph: '•', color: '#8ab0ff', name: 'a gloaming beetle', desc: 'A gloaming beetle, taking a walk round the garden as if none of this were going on.', light: { radius: 3, color: '#8ab0ff', intensity: 1, flicker: 0.2 } } });
  const chasers = (z) => [0, 1, 2, 3].map((k) => z.find('tw_clip' + k)).filter(Boolean), data = () => G.zoneData('tw_knot');
  const boxed = (e) => !lane(e.t.x, e.t.y);   // still in the middle, or in its door
  function sit(e, k, wait) { e.t = { x: DOOR.x - 1 + (k % 3), y: DOOR.y + 1 + (k > 2 ? 1 : 0) }; e.to = null; e.f = 0; e.dir = null; e.wait = wait; e.calm = false; const c = cell(e.t); e.x = c.x; e.y = c.y; }
  function home(z) { const s = z.kn; s.t = 0; s.scare = 0; s.wave = 0; s.waveT = Q.waves[0]; chasers(z).forEach((e, k) => sit(e, k, Q.out[k])); }
  const hunting = (s) => s.wave % 2 === 1 || s.wave >= Q.waves.length;
  function target(z, e, k, p) {
    const s = z.kn, me = tile(p); if (boxed(e)) return { x: DOOR.x, y: DOOR.y - 1 };
    if (!hunting(s) && !(k === 0 && s.fast)) return WHO[k].home;
    if (k === 1) return { x: me.x + s.face[0] * 4, y: me.y + s.face[1] * 4 };
    if (k === 2) { const red = z.find('tw_clip0').t; return { x: 2 * (me.x + s.face[0] * 2) - red.x, y: 2 * (me.y + s.face[1] * 2) - red.y }; }
    if (k === 3 && Math.hypot(me.x - e.t.x, me.y - e.t.y) < 8) return WHO[3].home;
    return me;
  }
  const afraid = (z, e) => z.kn.scare > 0 && !boxed(e) && !e.calm;
  function step(z, e, k, p) {
    const inside = boxed(e), tg = target(z, e, k, p), at2 = (o) => ({ x: e.t.x + o[0], y: e.t.y + o[1] });
    const ok = DIRS.filter((o) => { const c = at2(o); return open(c.x, c.y) || (inside && (at(c.x, c.y) === ' ' || at(c.x, c.y) === '-')); });
    let opts = ok.filter(([a, b]) => !e.dir || a !== -e.dir[0] || b !== -e.dir[1]); if (!opts.length) opts = ok;
    const d = (o) => { const c = at2(o); return Math.hypot(wrap(c.x) - tg.x, c.y - tg.y); };
    if (!inside && (afraid(z, e) || (k && opts.length > 1 && Math.random() < Q.stray))) e.dir = opts[Math.floor(Math.random() * opts.length)]; else e.dir = opts.sort((a, b) => d(a) - d(b))[0];
    e.to = at2(e.dir); e.f = 0;
  }
  function about(z) { for (const e of chasers(z)) if (!boxed(e) && e.dir) { if (e.to) { const t = e.t; e.t = e.to; e.to = t; e.f = 1 - e.f; e.t.x = wrap(e.t.x); if (Math.abs(e.to.x - e.t.x) > 1) e.to.x = e.t.x === 0 ? -1 : w; } e.dir = [-e.dir[0], -e.dir[1]]; } }   // they all turn round at once
  const openWicket = (z) => { for (let x = DOOR.x * TW; x < (DOOR.x + 1) * TW; x++) for (let y = DOOR.y * TH; y < (DOOR.y + 1) * TH; y++) z.setTile(x, y, 's'); };
  function caught(z, e) {
    const s = z.kn; W.hurtPlayer(W.afterDef(Q.hit), e.name, { hit: true, by: null }); if (z.dying) return; s.caught++;
    if (s.caught >= Q.tries) { W.log('It gets hold of you, and this time all four of them walk you to the arch and put you out through it. Behind you, somebody sets the lights straight.', 'c-bad'); console.log('[plates] knot: put out'); return W.goto('tw_maze', TWL.MAZE.knotDoor.x, 3); }
    const back = s.taken.splice(-Q.back); for (const id of back) put(z, id); console.log('[plates] knot: caught, lights back', back.length);
    W.log('It gets hold of you and carries you back to the arch, and some of the lights go back where they were.', 'c-bad');
    const c = cell(IN); W.teleport(c.x + 1, c.y); home(z); s.on = false; s.px = null;
  }
  const put = (z, k) => { const c = cell(LIGHTS[k]); z.spawn({ kind: 'twknotlight', id: 'tw_kl' + k, k, x: c.x + 1, y: c.y }); };
  function pay(text) { G.give(BUG, 1); W.log(text, 'c-good'); }
  function bug(z, dt) {   // a beetle walks through once a visit until you've caught it once, ever
    const s = z.kn, e = z.find('tw_kbug'); if (data().bug) return;
    if (!e) { if (!s.bugged && s.taken.length >= LIGHTS.length * Q.bugAt) { s.bugged = true; const c = cell({ x: 0, y: 3 }); z.spawn({ kind: 'twknotbug', id: 'tw_kbug', x: c.x, y: c.y, t: { x: 0, y: 3 }, dir: [1, 0], f: 0, left: Q.bugT }); W.log('A gloaming beetle walks in at the side of the garden and takes a turn about the paths.', 'c-acc'); } return; }
    e.left -= dt; e.f += dt * 3; if (e.left <= 0) { z.remove(e); return; }
    if (e.f >= 1) { e.f -= 1; e.t = { x: wrap(e.t.x + e.dir[0]), y: e.t.y + e.dir[1] }; let o = DIRS.filter(([a, b]) => lane(e.t.x + a, e.t.y + b) && (a !== -e.dir[0] || b !== -e.dir[1])); if (!o.length) o = [[-e.dir[0], -e.dir[1]]]; e.dir = o[Math.floor(Math.random() * o.length)]; }
    const a = cell(e.t); e.x = Math.round(a.x + 1 + e.dir[0] * TW * e.f); e.y = Math.round(a.y + e.dir[1] * TH * e.f);
    const me = tile(z.player), t = tile(e); if (me.x === t.x && me.y === t.y) { z.remove(e); data().bug = true; pay('You scoop the beetle up on your way past.'); }
  }
  G.registerZone(Object.assign({
    id: 'tw_knot', name: 'the knot garden', scale: 3, map, spawn: { x: IN.x * TW + 1, y: IN.y * TH }, respawn: { zone: 'tw_maze', x: TWL.MAZE.knotDoor.x, y: 3 },
    legend: { '#': { tile: '^', glyph: '▒', color: ['#4a7a52', '#42704a'], name: 'a box hedge', desc: 'A box hedge, clipped as flat as a table and as high as your chin.' },
      ',': { tile: '.', glyph: '·', color: ['#6a6660'], name: 'gravel', desc: 'Raked gravel.' }, s: { tile: '_', glyph: ' ', color: ['#4a4a40'], name: 'the clippings', desc: 'Heaps of clippings.' },
      '-': { tile: '^', glyph: '=', color: ['#a89070'], name: 'a wicket', desc: 'A little gate, too small for you.' },
      X: { tile: ':', glyph: '∙', color: ['#8ac08a'], name: 'the arch', desc: 'The low arch back into the maze.', onStep: () => W.goto('tw_maze', TWL.MAZE.knotDoor.x, 3) } },
    entities: WHO.map((q, k) => ({ kind: 'twclipped', id: 'tw_clip' + k, x: 4, y: 4, color: q.c, name: q.name })),
    onEnter(z) {
      z.kn = { on: false, t: 0, scare: 0, taken: [], face: [0, -1], caught: 0, fast: false }; home(z); G.discover('n_twknot');
      if (got('purple')) { openWicket(z); W.log('The knot garden. The four of them stand in the middle with their backs to you.', 'muted'); return; }
      LIGHTS.forEach((_, k) => put(z, k));
      LAMPS.forEach((t, k) => { const c = cell(t); z.spawn({ kind: 'twknotlight', id: 'tw_klamp' + k, lamp: k, x: c.x + 1, y: c.y, glyph: '◉', color: '#ffb060', name: 'a garden lamp', desc: 'A little lamp on the ground, burning low.', light: { radius: 3, color: '#ffb060', intensity: 1, flicker: 0.2 } }); });
      W.log('A small garden of low hedges, laid out in a knot, with little lights along the paths. At two places the path runs out at the side of the garden and comes in again at the other. In the middle, behind a wicket, four things clipped out of box are facing the other way.', 'muted');
    },
    noVault: () => 'The gravel is raked over stone, and the pole won\'t bite.',
    onFrame(z, dt) {
      const s = z.kn, p = z.player; if (!s || got('purple') || s.done || z.dying) return;
      if (TUNNEL[Math.floor(p.y / TH)] && (p.x === 0 || p.x === z.w - 1) && s.px !== p.x && s.px != null) { const x = p.x === 0 ? z.w - 2 : 1; W.teleport(x, p.y); s.px = x; s.py = p.y; }
      else if (s.px != null && (p.x !== s.px || p.y !== s.py)) s.face = [Math.sign(p.x - s.px), Math.sign(p.y - s.py)]; s.px = p.x; s.py = p.y;
      const me = tile(p);
      for (const e of z.entities.filter((q) => q.kind === 'twknotlight')) {
        const t = tile(e); if (t.x !== me.x || t.y !== me.y) continue; z.remove(e);
        if (e.lamp != null) { s.scare = Q.scareT; W.logOnce('tw:klamp', 'The lamp flares up, and none of the four will come near you while it burns.', 'c-good'); s.got = 0; chasers(z).forEach((c) => { c.calm = false; }); about(z); continue; }
        s.taken.push(e.k); W.cd.move += Q.pick; if (!s.on) { s.on = true; if (!s.told) W.log('You pick up a light. The four things in the middle turn round.', 'c-bad'); s.told = true; }
        if (s.taken.length === LIGHTS.length) {
          s.done = true; chasers(z).forEach((c) => { c.color = '#6a8a6a'; c._rgb = W.rgb(c.color); }); console.log('[plates] knot garden cleared');
          const c = cell({ x: MIDX, y: DOOR.y - 1 }); z.spawn({ kind: 'twplate', id: 'tw_plate_purple', plate: 'purple', color: '#a070d0', x: c.x + 1, y: c.y, text: 'You pick up the purple plate. Behind you, somebody starts to clip.' });
          W.log('That\'s the last of the lights. The four of them stop where they are, just hedges now, and the wicket swings open. Something purple has rolled out of it.', 'c-good'); openWicket(z); return;
        }
      }
      bug(z, dt); if (!s.on) return; s.t += dt;
      if (s.scare > 0) s.scare = Math.max(0, s.scare - dt); else if (s.wave < Q.waves.length && (s.waveT -= dt) <= 0) { s.wave++; s.waveT = Q.waves[s.wave]; about(z); }
      s.fast = LIGHTS.length - s.taken.length < LIGHTS.length * Q.lastAt;
      // seconds you take to cross a tile, each way: theirs is a share of it, so quick shoes don't settle it
      const cellT = W.STEP_TIME / Math.max(0.2, G.stats().speed || 1) / W.scale(), across = cellT * TW, down = cellT * W.VERT_STEP * TH;
      chasers(z).forEach((e, k) => {
        if ((e.wait -= dt) > 0) return; const scared = afraid(z, e), col = scared ? (s.scare < 1.5 && Math.floor(s.scare * 6) % 2 ? '#e8e8ff' : '#7080ff') : WHO[k].c; if (e.color !== col) { e.color = col; e._rgb = W.rgb(col); }
        for (let left = dt, g = 0; left > 1e-6 && g < 6; g++) {
          if (!e.to) step(z, e, k, p);
          const side = TUNNEL[e.t.y] && (e.t.x < 4 || e.t.x >= w - 4), v = (scared ? Q.scared : k === 0 && s.fast ? Q.last : Q.chase) * (side ? Q.tunnel : 1), T1 = (e.dir[1] ? down : across) / v, m = Math.min(left, (1 - e.f) * T1);
          e.f += m / T1; left -= m; if (e.f >= 1 - 1e-6) { e.t = { x: wrap(e.to.x), y: e.to.y }; e.to = null; e.f = 0; }
        }
        const a = cell(e.t), b = e.to ? cell(e.to) : a; e.x = Math.max(0, Math.min(z.w - 2, Math.round(a.x + (b.x - a.x) * e.f))); e.y = Math.round(a.y + (b.y - a.y) * e.f);
      });
      for (const [k, e] of chasers(z).entries()) {
        if (e.wait > 0 || Math.abs(e.x + 0.5 - p.x) > 2 || Math.abs(e.y + 0.5 - p.y) > 1) continue;
        if (!afraid(z, e)) return caught(z, e);
        const d = data(); d.paid = d.paid || 0; z.float(e.x, e.y - 1, 'snip', '#a8e0a0', 0.8); sit(e, k, Q.rest); e.calm = true; e.color = WHO[k].c; e._rgb = W.rgb(e.color);
        if (d.paid < Q.pays) { d.paid++; pay('You catch hold of ' + e.name.replace(/^a /, 'the ') + ', and it comes apart in clippings. There was a beetle in it. In the middle of the garden the clippings are already pulling themselves together.'); }
        else W.logOnce('tw:kcatch', 'It comes apart in clippings, and pulls itself together again in the middle of the garden.', 'c-good');
      }
    },
  }, TWL.LIGHT, { ambient: 0.75 }));
  TWL.toKnot = () => W.goto('tw_knot', IN.x * TW + 1, IN.y * TH);
  TWL.knot = { K, LIGHTS, LAMPS, tile, cell, lane, IN };
  G.registerNote({ id: 'n_twknot', cat: 'places', title: 'the knot garden', text: 'A small garden of box hedges, laid out in a knot, off the far corner of the hedge maze. The gardeners were clipped out of the same hedge.' });
})();
