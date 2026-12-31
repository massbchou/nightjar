// The dark place under the works (zone `dark`): lamps you set down, Snuffers, lamp posts and the stand that lights one.
// Map and numbers: works-dark-core.js. What a post costs and sends: works-hall-tuning.js POSTS. Design: docs/wiki/55-works-revamp.md
// "Underground". Lamps live only in the zone, so leaving, dying or reloading always gives them all back. Logs: '[dark]'.
(function () {
  const W = G.world, D = window.DARK_CORE, H = window.HALL_CORE, T = window.HALL_TUNING, ZID = 'waterworks';
  const hs = () => G.hall.state();
  const DARK = G.dark = { ZID, ZONES: [ZID, 'roots', 'workings'], handLit: () => false, talk: {} };   // roots: js/content/works-roots.js; workings: works-old.js. talk[k]: a post with a dialog of its own
  const here = () => (W.zone && DARK.ZONES.includes(W.zone.id) ? W.zone : null);
  const LAMPC = '#ffcf7a', R = D.LAMP_R * 2;   // cells
  // a light already in cells, safe both in an entity's init (which the engine scales afterwards) and later on
  const glow = (spec) => Object.assign(W.light(spec), { _scaled: true });

  // ---------------------------------------------------------------- works light
  // everything that gives works light: your lit lamps, lit posts, the lamps along a lit way, the hatch
  const sources = (z) => z.entities.filter((e) => e.worksLit && !e.dead);
  function litCells(z) {
    const src = sources(z), key = src.map((e) => e.x + ',' + e.y + ',' + e.worksR).join(';');
    if (z._litKey === key) return z._lit;
    const S = new Set();
    for (const e of src) { const c = z.fovCells(e.x, e.y, e.worksR); for (let k = 0; k < c.idx.length; k++) if (c.fall[k] >= D.LIT_MIN) S.add(c.idx[k]); }
    z._litKey = key; return (z._lit = S);
  }
  // for the drawing (zoneDef.litSeen): everywhere those lamps throw any light at all, so a lamp left round a corner still shows its floor
  DARK.litSeen = (z) => {
    const src = sources(z), key = src.map((e) => e.x + ',' + e.y + ',' + e.worksR).join(';'); if (z._seenKey === key) return z._litSeen;
    const S = new Uint8Array(z.w * z.h); for (const e of src) for (const i of z.fovCells(e.x, e.y, e.worksR).idx) S[i] = 1;
    z._seenKey = key; return (z._litSeen = S);
  };
  DARK.isLit = (x, y) => { const z = here(); return !!z && z.inside(x, y) && litCells(z).has(y * z.w + x); };
  const bodyLit = (e, z) => { const S = litCells(z); return (e.sprite && e.footprint ? W.spriteCells(e) : [e]).some((c) => S.has(c.y * z.w + c.x)); };

  // your own light hardly reaches down here, and nor does a flash
  G.on('stats', (st) => { const z = here(); if (z) st.light = DARK.handLit(z) ? DARK.HAND_R - W.BASE_LIGHT : Math.min(st.light || 0, D.SELF_LIGHT - W.BASE_LIGHT); });
  G.on('flash', (z) => {
    if (!z || !DARK.ZONES.includes(z.id) || !z.flash || z.def.flashShows) return;   // flashShows: a place that answers a flash itself (the night store)
    const f = z.flash, idx = [], fall = [];
    for (let k = 0; k < f.idx.length; k++) { const i = f.idx[k]; if (W.screenDist((i % z.w) - f.x, ((i / z.w) | 0) - f.y) <= 4) { idx.push(i); fall.push(f.fall[k]); } }
    f.idx = Int32Array.from(idx); f.fall = Float32Array.from(fall); f.cells = new Set(idx);
    W.logOnce('dark:flash', 'The flash goes about as far as your elbow. The dark down here swallows ordinary light.', 'muted');
  });

  // ---------------------------------------------------------------- your lamps
  const lamps = (z) => z.entities.filter((e) => e.kind === 'dlamp' && !e.dead);
  DARK.inHand = () => { const z = here(); return z ? Math.max(0, hs().lamps - lamps(z).length) : hs().lamps; };
  function lightLamp(e, on) {
    e.worksLit = on; e.worksR = R; e.glyph = on ? 'Å' : 'A'; e.color = on ? LAMPC : '#6a6458'; e._rgb = W.rgb(e.color);
    e.light = on ? glow({ radius: D.LAMP_R, color: LAMPC, intensity: 1.5, flicker: 0.08 }) : null;
    e.name = on ? 'your lamp' : 'your lamp, gone out';
  }
  G.registerEntityKind('dlamp', { layer: 1, remember: true, verb: () => null, defaults: { glyph: 'Å', color: LAMPC, solid: false, desc: 'One of the works\' lamps.' }, init(e) { lightLamp(e, true); } });
  let seq = 0, cd = 0;
  // the lamp key: light the one that went out beside you, pick up a lit one you're standing by, or set one down. With none
  // in hand, the one you set down longest ago comes back to you first (one that's out before one that's lit)
  DARK.key = (z) => {
    const p = z.player; if (cd > 0 || z.dying) return 0;
    if (z.def.lampKey && z.def.lampKey(z)) { cd = D.LAMP_CD; return cd; }   // a place with a use of its own for the key
    const near = lamps(z).filter((e) => Math.abs(e.x - p.x) <= 1 && Math.abs(e.y - p.y) <= 1);
    const out = near.find((e) => !e.worksLit);
    if (out && out.smoke > 0) { z.float(p.x, p.y, 'too hot', '#c8b088', 0.6); return 0; }
    cd = D.LAMP_CD;
    if (out) { lightLamp(out, true); z.float(p.x, p.y, 'lit', LAMPC, 0.7); console.log('[dark] lamp lit again'); return D.LAMP_CD; }
    if (near.length) { z.remove(near[0]); z.float(p.x, p.y, 'back in hand', '#c8b088', 0.7); return 0.25; }
    let pulled = false;
    if (DARK.inHand() < 1) { const L = lamps(z).filter((l) => !(l.smoke > 0) && !l.held).sort((a, b) => (a.worksLit - b.worksLit) || (a.n - b.n))[0]; if (!L) { cd = 0; if (lamps(z).some((l) => l.held)) W.log('You pull, and something pulls back. The roots have got hold of it.', 'c-bad'); return 0; } z.float(L.x, L.y, '.', '#c8b088', 0.5); z.remove(L); pulled = true; }
    if (W.hintLine && /works lamp/.test(W.hintLine)) W.hintLine = null;   // they've found it
    z.spawn({ kind: 'dlamp', id: 'dlamp' + (++seq), n: seq, x: p.x, y: p.y });
    if (pulled) W.logOnce('dark:pull', 'You pull the lamp at the back in by its cord and set it down here.', 'muted');
    if (pulled) cd = D.PULL_CD;
    return cd;
  };

  // ---------------------------------------------------------------- Snuffers
  // steps to a cell for every open cell, so they walk round water and walls to a lamp
  // `wide`: for something five across and two high, only cells it fits in, starting from those beside x,y
  const fits = (z, x, y) => { for (let b = -1; b <= 0; b++) for (let a = -2; a <= 2; a++) if (!z.inside(x + a, y + b) || z.tileSolid(x + a, y + b)) return false; return true; };
  function mapTo(z, x, y, wide, r = 1) {
    const M = z._ways || (z._ways = new Map()), at = y * z.w + x, key = wide ? 'w' + at : at; let d = M.get(key); if (d) return d;
    d = new Int16Array(z.w * z.h).fill(-1); const q = [];
    if (!wide) { d[at] = 0; q.push(at); } else for (let b = -r; b <= r + 1; b++) for (let a = -r - 2; a <= r + 2; a++) if (fits(z, x + a, y + b)) { d[(y + b) * z.w + x + a] = 0; q.push((y + b) * z.w + x + a); }
    for (let k = 0; k < q.length; k++) { const c = q[k], cx = c % z.w, cy = (c / z.w) | 0; if (d[c] > 70) break; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = c + a + b * z.w; if (d[n] < 0 && z.inside(cx + a, cy + b) && (wide ? fits(z, cx + a, cy + b) : !z.tileSolid(cx + a, cy + b))) { d[n] = d[c] + 1; q.push(n); } } }
    if (M.size > 40) M.clear(); M.set(key, d); return d;
  }
  function walkTo(e, z, t) {
    if (e.moveCd > 0) return;
    let d = mapTo(z, t.x, t.y, e.enemy === 'bigsnuffer', t.post ? 2 : 1);   // a post is two high and three wide at the top, so big ones drink from two squares off
    if (e.enemy === 'bigsnuffer' && !(d[e.y * z.w + e.x] > 0)) d = mapTo(z, t.x, t.y);
    const at = (x, y) => { const v = z.inside(x, y) ? d[y * z.w + x] : -1; return v < 0 ? 999 : v; }, now = at(e.x, e.y);
    const c = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([a, b]) => [a, b, at(e.x + a, e.y + b) + Math.random() * 0.4]).filter((v) => v[2] < now + 1.2).sort((p, q) => p[2] - q[2]);
    for (const [a, b] of c) if (W.ai.step(e, z, a, b)) return;
  }
  // `thin`: what one looks like where a blow would go through it
  const LOOK = { snuffer: { thin: [': :'], idle: ['(-)'], hunt: ['(°)'], gape: ['(O)'], full: ['(*)'] }, bigsnuffer: { thin: ['.- -.', ':   :'], idle: ['.---.', '(- -)'], hunt: ['.---.', '(° °)'], gape: ['.---.', '( O )'], full: ['.---.', '(***)'] } };
  const pose = (e, k) => { const s = LOOK[e.enemy][e.solidNow === false ? 'thin' : k]; if (e.sprite !== s) e.sprite = s; };
  const S = (e) => (e.enemy === 'bigsnuffer' ? D.BIG : D.SNUFFER);
  const near = (e, t, n) => W.spriteCells(e).some((c) => Math.max(Math.abs(c.x - t.x), Math.abs(c.y - t.y)) <= n);
  // what it's after: the post you're holding; a lamp, unless it's your last one; or you
  function pick(e, z) {
    const s = S(e), P = z.player, lit = lamps(z).filter((l) => l.worksLit), dist = (t) => mapTo(z, t.x, t.y)[e.y * z.w + e.x];
    // one of each wave comes for you, but only while you're near: walk off and it goes and drinks like the rest
    if (z._stand && e.wave && (!e.hunter || Math.hypot(P.x - z._stand.post.x, P.y - z._stand.post.y) > 14)) return z._stand.post;
    const youLit = DARK.isLit(P.x, P.y), dp = z.dmap ? z.dmap[e.y * z.w + e.x] : 99;
    let best = null, bd = 1e9;
    if (lit.length > 1) for (const l of lit) { const d = dist(l); if (d >= 0 && d <= s.see && d < bd) { bd = d; best = l; } }
    if (dp >= 0 && dp <= (youLit ? s.see : s.hearing) && (!best || (!youLit && dp < bd))) return P;
    return best;
  }
  // your last lit lamp is never put out, whoever's mouth is open over it
  const lastLamp = (z, t) => t.kind === 'dlamp' && lamps(z).filter((l) => l.worksLit).length < 2;
  function snuffAI(e, z, dt) {
    const s = S(e); e.solidNow = bodyLit(e, z); e.t = (e.t || 0) - dt; e.rest = (e.rest || 0) - dt;
    if (e.full > 0) { e.full -= dt; pose(e, 'full'); if (e.full <= 0) e.light = null; W.ai.wander(e, z, 0.7); return; }
    if (e.gapeT > 0) {
      const t = e.prey; e.gapeT -= dt;
      if (!t || t.dead || !t.worksLit || !near(e, t, 2) || lastLamp(z, t)) { if (t && t.light) t.light.radius = R; e.gapeT = 0; e.prey = null; return; }
      if (t.light) t.light.radius = R * (0.55 + 0.45 * Math.max(0, e.gapeT / s.gape));
      if (e.gapeT <= 0) swallow(e, z, t);
      return;
    }
    if (e.t <= 0 || !e.prey || e.prey.dead) { e.t = 0.35; e.prey = pick(e, z); }
    const t = e.prey;
    if (!t) { pose(e, 'idle'); e.engaged = false; W.ai.wander(e, z, 0.25); return; }
    pose(e, 'hunt'); e.engaged = t === z.player;
    if (t === z.player) return W.ai.chase(e, z, dt);
    if (near(e, t, t.post && e.enemy === 'bigsnuffer' ? 2 : 1)) { if (e.rest <= 0) { e.gapeT = s.gape; pose(e, 'gape'); z.float(e.x, e.y - 1, 'hhhh', '#9a8ac8', s.gape * 0.8); W.logOnce('dark:gape', 'It opens its mouth over the lamp. Hit it before it breathes in.', 'c-bad'); } return; }
    walkTo(e, z, t);
  }
  function swallow(e, z, t) {
    pose(e, 'full'); e.full = S(e).full; e.rest = 0.6; e.prey = null;
    e.light = Object.assign(W.light({ radius: 1.2, color: LAMPC, intensity: 0.7, flicker: 0.3 }), { noEnv: true });
    z.float(t.x, t.y, 'fff', '#c8b088', 0.8);
    if (z._stand && t === z._stand.post) {
      z._stand.gulps--; if (t.light) t.light.radius = R;
      W.log(z._stand.gulps > 0 ? 'The snuffer takes a gulp of the post\'s flame. It can lose ' + z._stand.gulps + ' more.' : 'The last of the post\'s flame goes down a snuffer\'s throat.', 'c-bad');
      if (z._stand.gulps <= 0) endStand(z, false);
      return;
    }
    lightLamp(t, false);
    W.log('A snuffer breathes in and your lamp goes out.', 'c-bad'); W.logOnce('dark:relight', 'Press C beside a lamp that\'s gone out to light it again.', 'muted');
    console.log('[dark] a lamp was put out at', t.x + ',' + t.y);
  }
  for (const [id, s, name] of [['snuffer', D.SNUFFER, 'snuffer'], ['bigsnuffer', D.BIG, 'big snuffer']]) G.registerEnemy({
    id, name, glyph: 's', color: '#8a7ab8', hp: s.hp, atk: s.bite, attackSpeed: 1 / s.biteEvery, speed: s.speed, sight: 0, dayOk: true, sprite: LOOK[id].idle, footprint: true, footprintBox: true, spriteWhole: true,
    desc: 'A soft grey thing with a wide mouth. It drinks flames, and it\'s only solid while it stands in the works\' light.',
    drops: { fireflies: id === 'snuffer' ? [6, 12] : [30, 50] }, spriteColor: (ch, i, j, e) => (ch === '*' || (ch === 'O' && e.gapeT > 0) ? '#ffcf7a' : ch === '°' ? '#d8d0f0' : null),
    ai: snuffAI,
    onDamage(e, amount, opts, z) {
      if (!bodyLit(e, z)) { z.float(e.x, e.y, '~', '#8c86a8', 0.6); W.logOnce('dark:through', 'Your blow goes straight through it. It has to be standing in the light of a works lamp.', 'muted'); return 0; }
      if (e.gapeT > 0) { e.gapeT = 0; e.rest = 0.9; pose(e, 'hunt'); if (e.prey && e.prey.worksLit && e.prey.kind === 'dlamp') lightLamp(e.prey, true); z.float(e.x, e.y - 1, 'hic', '#d8d0f0', 0.6); }
      return amount;
    },
    onFlash(e, z) { if (!bodyLit(e, z)) { e.stun = 0; return undefined; } return 'dazed'; },
  });

  // ---------------------------------------------------------------- posts and the stand
  const goodName = { sand: 'sand', brass: 'old brass', coal: 'charcoal', ore: 'ore' }, each = (n, good) => G.fmt(n) + ' ' + goodName[good] + ' a minute';
  function lookPost(e) {
    const q = hs().posts[e.post], st = here() && here()._stand && here()._stand.post === e, on = st || (q && q.on);
    e.worksLit = !!on; e.worksR = R; e.color = on ? LAMPC : '#6a6458'; e._rgb = W.rgb(e.color); e.sprite = on ? ['╔Ö╗', ' ║ '] : ['╔o╗', ' ║ '];
    if (on && !e.light) e.light = glow({ radius: D.LAMP_R, color: LAMPC, intensity: 1.5, flicker: 0.08 }); if (!on) e.light = null;
  }
  G.registerEntityKind('wpost', {
    layer: 2, remember: true, verb: (e) => (hs().posts[e.post] ? 'look at' : 'light'), defaults: { solid: true, glyph: '║', color: '#6a6458', name: 'a lamp post', spriteAnchor: { x: 1, y: 1 }, footprint: true },
    init(e) { lookPost(e); }, onBump(e, z) { postDialog(e, z); },
  });
  // a lamp post's panel (G.ui.sheet). o: {on, burns, facts: [[left, right?, class?]], c: [choices]}: what it sends and what it burns, how
  // long the shelf lasts, and going back up. Every post uses this one
  DARK.lasts = (h, burns) => { const free = h.rate.made - H.burning(h), m = free >= burns ? null : Math.floor(h.light / (burns - Math.max(0, free))); return [G.fmt(Math.floor(h.light)) + ' candles on the shelf', m === null ? 'enough coming in to keep it lit' : 'lasts ' + m + G.pl(m, ' minute', ' minutes'), m !== null && m < 5 ? 'warn' : 'dim']; };
  DARK.postSheet = (e, o) => { const P = T.POSTS[e.post]; G.ui.sheet(P.name, o.note || (o.on ? 'lit' : 'dark'), o.facts, o.c.concat([{ label: 'go back up to the hall', fn: () => G.hall.enter('hatch'), row: {} }, { label: 'leave it', fn() {}, row: {} }])); };
  DARK.needs = (n) => { const h = hs(); return h.light >= n ? null : 'It takes ' + G.fmt(n) + ' candles on the shelf to start it, and there are ' + G.fmt(Math.floor(h.light)) + '.'; };
  // on and off for a post that's been won
  DARK.postSwitch = (e, z) => { const h = hs(), k = e.post, q = h.posts[k], burn = G.fmt(H.postLight(h, k)) + ' candles a minute'; return q.on ? { label: 'put it out', row: { note: 'saves ' + burn }, fn: () => { W.log('The post goes out, and so do the lamps on the way to it.', 'muted'); H.setPost(h, k, false); DARK.sync(z); } } : { label: 'light it', cls: DARK.needs(H.toStart(k, h)) ? 'cant' : '', row: { note: 'burns ' + burn }, fn: () => { const no = DARK.needs(H.toStart(k, h)); if (no) return W.log(no, 'c-bad'); H.setPost(h, k, true); DARK.sync(z); } }; };
  function postDialog(e, z) {
    if (z._stand) return; if (T.POSTS[e.post].pump) return DARK.pumpDialog(e, z); if (T.POSTS[e.post].bellows) return DARK.bellowsDialog(e, z); if (DARK.talk[e.post]) return DARK.talk[e.post](e, z);
    const h = hs(), P = T.POSTS[e.post], q = h.posts[e.post], g = (v) => G.fmt(Math.round(v * 10) / 10) + ' ' + G.hall.NAME[P.good];
    if (!q) return DARK.postSheet(e, { on: false, facts: [['sends ' + g(P.sends) + ', burns ' + G.fmt(P.light) + ' candles', 'a minute'], DARK.lasts(h, P.light), ['! keep it lit for ' + D.STAND[e.post].secs + ' seconds while it catches. They\'ll come for it', '', 'warn']],
      c: [{ label: 'light it', cls: DARK.needs(H.toStart(e.post)) ? 'cant' : '', row: {}, fn: () => { const no = DARK.needs(H.toStart(e.post)); if (no) return W.log(no, 'c-bad'); startStand(e, z); } }] });
    const n = (q.max || 0) + 1, need = H.toTurn(e.post, h), sends = H.postSends({ posts: Object.assign({}, h.posts, { [e.post]: Object.assign({}, q, { up: n }) }) }, e.post), turn = H.canTurn(h, e.post);
    const facts = [[(q.on ? 'sends ' : 'would send ') + g(H.postSends(h, e.post)) + ', burns ' + G.fmt(H.postLight(h, e.post)) + ' candles', 'a minute']]; if (!q.on) facts.push(DARK.lasts(h, H.postLight(h, e.post)));
    if (turn) facts.push(['turned up: ' + g(sends) + ' for ' + G.fmt(P.light * Math.pow(2, n)) + ' candles', 'a minute', 'dim'], ['! you\'d have to keep it lit for ' + D.stand(e.post, n).secs + ' seconds', '', 'warn']); else facts.push(['it won\'t turn up any further', '', 'dim']);
    if (turn && H.cap(h) < 3 * P.sends * Math.pow(2, n)) facts.push(['! your shelves only hold ' + G.fmt(H.cap(h)) + '. A chest would hold more', '', 'warn']);
    DARK.postSheet(e, { on: q.on, facts, c: (turn ? [{ label: 'turn it up', cls: h.light >= need ? '' : 'cant', row: { note: 'needs ' + G.fmt(need) + ' candles on the shelf' }, fn: () => { if (h.light < need) return W.log('It takes ' + G.fmt(need) + ' candles on the shelf to turn it up, and there are ' + G.fmt(Math.floor(h.light)) + '.', 'c-bad'); startStand(e, z, n); } }] : []).concat([DARK.postSwitch(e, z)]) });
  }
  function startStand(e, z, n = 0) {
    const s = D.stand(e.post, n); z._stand = { k: e.post, post: e, t: 0, gulps: s.gulps, wave: 0, s, n }; lookPost(e); z.invalidate();
    W.log((n ? 'The flame climbs up the glass. Keep them off it for ' : 'The post spits and catches. Keep them off it for ') + s.secs + ' seconds.', 'c-acc'); console.log('[dark] stand started at', e.post);
  }
  function standFrame(z, dt) {
    const st = z._stand; if (!st) return; const s = st.s; st.t += dt;
    while (st.wave < s.waves.length && st.t >= s.waves[st.wave][0]) {
      const [, small, big] = s.waves[st.wave++], E = D.EDGES[st.k];
      if (z.def.wave) { z.def.wave(z, st, small, big, E); continue; }
      for (let n = 0; n < small + big; n++) { let at = null; for (let k = 0; k < E.length && !at; k++) { const [x, y] = E[(n + st.wave + k) % E.length], c = freeNear(z, x, y); if (c && (n < small || mapTo(z, st.post.x, st.post.y, true, 2)[c.y * z.w + c.x] >= 0)) at = c; }   // a big one only comes from a side it fits through
        if (at) z.spawn({ kind: 'enemy', enemy: n < small ? 'snuffer' : 'bigsnuffer', id: 'wave' + z.t.toFixed(1) + '-' + n, x: at.x, y: at.y, wave: true, hunter: n === small - 1 && small > 1, part: st.k }); }
    }
    // over when the time's up, or as soon as nothing that came for it is left
    if (st.t >= s.secs || (st.wave >= s.waves.length && s.waves.length && st.t > s.waves[s.waves.length - 1][0] + 0.5 && !z.entities.some((e) => e.wave && !e.dead))) endStand(z, true);
  }
  const freeNear = (z, x, y) => { for (let r = 0; r < 6; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && [-2, -1, 0, 1, 2].every((i) => !z.blocked(x + a + i, y + b, {}))) return { x: x + a, y: y + b }; return null; };
  function endStand(z, won) {
    const st = z._stand; z._stand = null;
    for (const e of z.entities.slice()) if (e.wave) { z.float(e.x, e.y, '~', '#8c86a8', 0.8); z.remove(e); }
    console.log('[dark] stand at', st.k, won ? 'won' : 'lost', 'after', st.t.toFixed(1), 's, gulps left', st.gulps);
    if (won) { H.winPost(hs(), st.k); G.save(); if (st.n) W.log('The post burns higher than it did, and twice as much ' + goodName[T.POSTS[st.k].good] + ' goes up the pipe.', 'c-good'); else { W.log('The post burns steadily, and lamps come on one after another all the way back.', 'c-good'); W.log('Up in the works, ' + goodName[T.POSTS[st.k].good] + ' starts to arrive.', 'c-acc'); W.logOnce('dark:turn', 'The tap on the post goes further round, if you ever want more.', 'muted'); } }
    else W.log(st.n ? 'The flame drops back to where it was. You can try again.' : 'The post goes dark. You can try again.', 'c-bad');
    DARK.sync(z);
  }
  // the post you're holding right now, if any: the order book can't touch it until that's over
  DARK.holding = (k) => { const z = here(); return !!(z && z._stand && z._stand.k === k); };
  // for the settling tank (works-damper.js)
  DARK.standFrame = standFrame; DARK.cool = (dt) => { cd = Math.max(0, cd - dt); }; DARK.reset = () => { cd = 0; };
  DARK.kit = { lamps, lightLamp, near, endStand, walkTo, freeNear, lights: (z, l, x, y) => { const c = z.fovCells(l.x, l.y, l.worksR), i = y * z.w + x, k = c.idx.indexOf(i); return k >= 0 && c.fall[k] >= D.LIT_MIN; } };
  // posts, the lamps along each lit way and who waits in the dark, brought in line with the state
  DARK.sync = (z) => {
    const h = hs();
    for (const k in D.POSTS) {
      if ((D.POSTS[k].zone || ZID) !== z.id) continue;
      const on = H.postOn(h, k), e = z.find('post_' + k); if (e) { e.light = null; lookPost(e); }
      const have = z.entities.filter((x) => x.wayOf === k);
      if (on && !have.length) { D.POSTS[k].way.forEach(([x, y], n) => z.spawn({ kind: 'thing', id: 'way_' + k + n, wayOf: k, x, y, glyph: "'", color: LAMPC, name: 'a pipe lamp', verb: null, solid: false, worksLit: true, worksR: 9, light: { radius: 4.5, color: LAMPC, intensity: 1.1, flicker: 0.05 } })); for (const x of z.entities.slice()) if (x.kind === 'enemy' && x.part === k && !x.wave) { if (x.lamp) x.lamp.held = x.lamp.by = null; z.remove(x); } }
      if (!on) for (const x of have) z.remove(x);
    }
    z._litKey = z._seenKey = null; z.invalidate();
  };

  // ---------------------------------------------------------------- going up and across
  DARK.travel = (from) => {
    const h = hs(), c = [];
    if (from !== G.hall.ZID) c.push({ label: 'climb up to the hall', fn: () => G.hall.enter('hatch') });
    else c.push({ label: 'climb down to the bottom of the ladder', fn: () => DARK.enter() });
    for (const k in T.POSTS) if (H.postOn(h, k)) c.push({ label: 'go to ' + (T.POSTS[k].go || T.POSTS[k].name), fn: () => DARK.enter(k) });
    const out = Object.keys(T.POSTS).filter((k) => h.posts[k] && !H.postOn(h, k)).map((k) => T.POSTS[k].name);
    c.push({ label: 'stay here', fn() {} });
    G.ui.say('the hatch', (from === G.hall.ZID ? 'A ladder goes down into the old waterworks. You have ' + h.lamps + ' of the works\' lamps to take with you.' : 'The ladder back up to the works.') + (out.length ? '\n\nYou can only go straight to a post that\'s lit, and ' + out.join(' and ') + (out.length > 1 ? ' are' : ' is') + ' dark.' : ''), c);
  };
  DARK.enterAt = (x, y, zone = ZID) => { G.ui.unlockTab('outside'); G.enterZone(zone, x, y); G.ui.switchTab('outside'); };
  DARK.enter = (k) => { const p = k && D.POSTS[k]; DARK.enterAt(p ? p.x + 2 : D.HATCH.x, p ? p.y + 1 : D.HATCH.y + 1, (p && p.zone) || ZID); };

  const crate = (h) => Math.max(80, Math.round(h.best * 2 / 10) * 10);   // two minutes' worth, whenever it's found
  const CHEST = {
    lamp: ['Behind the crates there\'s another of the works\' lamps, still in its paper.', (h) => { h.lamps++; }],
    ff: ['A jar somebody left down here, with 400 fireflies asleep in it.', () => G.gain(400)],
    brass: ['A box of old taps. The works can use 25 of them for brass.', (h) => { h.goods.brass = Math.max(h.goods.brass, Math.min(H.cap(h), h.goods.brass + 25)); }],
    candles: [(h) => 'A crate of the old works\' candles. You send all ' + G.fmt(crate(h)) + ' of them up the pipe.', (h) => { h.light += crate(h); }],
  };
  G.registerZone({
    id: ZID, litSeen: DARK.litSeen, name: 'the old waterworks', scale: 2, map: D.build(G.mapkit), ambient: 0.015, ambientColor: '#8a90b0', dayDark: true, music: 'lantern-works',
    spawn: { x: D.HATCH.x, y: D.HATCH.y + 1 }, respawn: { zone: G.hall.ZID, x: 41, y: 15 },
    nextLine: () => G.book.line(), hudLine: (z) => (z._stand ? ['the post', Math.ceil(z._stand.s.secs - z._stand.t) + ' s to go, ' + z._stand.gulps + (z._stand.gulps === 1 ? ' gulp left' : ' gulps left')] : ['[c] lamp', DARK.inHand() + ' in hand, ' + lamps(z).length + ' down']),
    legend: {
      '#': { tile: '#', name: 'a brick wall', color: ['#5a4a4a', '#524444'], desc: 'Old brick, wet all the way up.' },
      '.': { tile: '_', name: 'wet stone', glyph: '.', color: ['#5a5a62', '#50505a'], desc: 'The floor of the old waterworks.' },
      s: { tile: '_', name: 'sand', glyph: ':', color: ['#b8a070', '#a89060'], desc: 'Clean yellow sand, washed in by the water.' },
      '=': { tile: '_', name: 'planks', glyph: '=', color: ['#7a5f40', '#6e5538'], desc: 'Planks laid across the water.' },
      '~': { tile: '#', opaque: false, solid: true, name: 'deep water', glyph: '~', color: ['#2f5a7a', '#28506e'], desc: 'It\'s too deep to wade, but light carries right across it.' },
      o: { tile: '#', name: 'a pillar', glyph: 'O', color: '#7a6a5a', desc: 'A brick pillar holding the roof up. It throws a long shadow.' },
      P: { tile: '#', name: 'a brass pipe', glyph: '║', color: '#b08a4a', desc: 'It\'s as thick as a barrel, and warm.' },
    },
    entities: [
      { kind: 'thing', id: 'dk_ladder', x: D.HATCH.x, y: D.HATCH.y - 1, glyph: 'H', color: '#c8a870', name: 'the ladder', verb: 'climb', solid: true, worksLit: true, worksR: 14, light: { radius: 7, color: '#ffe0a0', intensity: 1.2, flicker: 0.04 }, onBump: () => DARK.travel(ZID) },
      // directions on the walls, one at each fork
      ...[[58, 28, '← sand'], [87, 28, 'brass →'], [77, 24, 'cellar'], [24, 22, '↓ sand'], [107, 19, '↑ brass'], [119, 33, 'brass →'], [133, 41, 'brass ↓']].map(([x, y, text], n) => ({ kind: 'wallword', id: 'dk_way' + n, x, y, text })),
      ...Object.keys(D.POSTS).filter((k) => !D.POSTS[k].zone).map((k) => ({ kind: 'wpost', id: 'post_' + k, post: k, x: D.POSTS[k].x, y: D.POSTS[k].y })),
      ...D.DENS.map(([part, x, y, big], n) => ({ kind: 'enemy', enemy: big ? 'bigsnuffer' : 'snuffer', id: 'den' + n, x, y, part, leash: 5, when: () => !H.postOn(hs(), part) })),
      ...D.CHESTS.map((c) => ({ kind: 'chest', id: c.id, x: c.x, y: c.y, name: 'a crate', holds: (e) => (e.open ? '' : { lamp: 'a lamp', ff: '400 fireflies', brass: '25 brass', candles: G.fmt(crate(hs())) + ' candles' }[c.gives]), text: () => W.txt(CHEST[c.gives][0], hs()), onOpen: () => CHEST[c.gives][1](hs()) })),
      ...D.ENDS.map((e, n) => ({ kind: 'thing', solid: true, verb: 'read', id: 'dk_end' + n, x: e.x, y: e.y, glyph: '+', color: '#b07a40', name: 'an iron door', desc: 'An iron door with a gas tap beside it.', onBump: (q, z) => (z._stand ? null : G.ui.say('an iron door', 'An iron door with a gas tap beside it. Somebody has chalked "NOT WITHOUT GAS" across the middle. There isn\'t any gas in the tap.')) })),
    ],
    onEnter(z) {
      z._stand = null; cd = 0; DARK.sync(z);
      W.logOnce('dark:first', 'It\'s black down here, and your own lantern hardly reaches past your feet.', 'muted');
      if (!Object.keys(hs().posts).length) W.hint('Press C to set a works lamp down. Things down here are only solid in a works lamp\'s light.', 'dark:c'); else W.hintLine = null;
      console.log('[dark] entered with', hs().lamps, 'lamps');
    },
    onFrame(z, dt) { cd = Math.max(0, cd - dt); for (const l of lamps(z)) if (l.smoke > 0) l.smoke -= dt; standFrame(z, dt); },
  });
})();
