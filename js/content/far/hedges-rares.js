// THE FAR HEDGES' OWN RARE PLACES (docs/wiki/74-far-ground.md, "Rare places"; the rules are in rares.js): the naga's court, the great mower.
(function () {
  const FAR = G.farground, W = G.world, TWL = G.twilight, L = TWL.life, NG = TWL.naga, fx = W.fx, AS = W.CELL_ASPECT, say = (t, c) => W.log(t, c || 'c-acc'), N = window.REALM_TUNING.NAGA;
  FAR.themes.hedges.haulMore = ['nagascale'];

  // ---------------------------------------------------------------- the naga's court. A zone of its own made from the real one's def, so nothing here
  // touches your court, its mending, the call you've paid for or the count of wins. As strong as your clears and half as many again, three at least
  // (the owner, 2026-12-28); "clears" is what the rematch book calls wins, and the first fight is one.
  const COURT = 'tw_far_court', back = () => { const t = FAR.trip(); return t && t.court; };
  FAR.nagaRound = () => Math.max(3, Math.ceil(1.5 * G.rematch.wins('naga')));
  FAR.sides.push(COURT);
  const rows = ['            _.-=~~~~~~=-._            ', '         .=~¬¬_.-~~~~-._¬¬~=.         ', '  _____ (=¬¬.~¬¬¬¬¬¬¬¬¬¬~.¬¬=) _____  ', ' |¬¬¬¬¬||¬=|¬¬¬¬¬¬¬¬¬¬¬¬¬¬|=¬||¬¬¬¬¬| ', ' |¬¬¬¬¬||=¬|¬¬¬¬¬¬¬¬¬¬¬¬¬¬|¬=||¬¬¬¬¬| ', ' |¬¬¬¬¬||¬=|¬¬¬¬¬¬¬¬¬¬¬¬¬¬|=¬||¬¬¬¬¬| ', ' |_____||=_|¬¬¬¬¬¬¬¬¬¬¬¬¬¬|_=||_____| ', '         (°)>            (~~          '];
  FAR.rare({ id: 'court', theme: 'hedges', w: 47, h: 17, doors: [[23, 16]], marks: [[23, 11]], near: ['ssssss', '#7ad8a0'], shut: 'An archway near here has grown shut.',
    draw(P) { P.rect(0, 0, 47, 17, 'pave'); P.frame(0, 0, 47, 17, 'moss', 2, 1); P.rect(20, 11, 7, 6, 'path'); for (const x of [3, 38]) P.art(x, 11, ['[===]', ' |¦| ', '(___)'], { name: 'a column', desc: 'A stone column, worn smooth where a big snake has been scratching its back on it.', solid: true, color: '#c4c0d4', bg: '#2b2939' });
      P.art(5, 2, rows, { name: 'a stone archway', desc: 'A stone archway with a naga carved round it, and gold paint on the naga\'s rings.', solid: true, paint: (c, i, j) => { const hole = i > 10 && i < 25 && j > 1 && j < 7; return hole ? { color: '#2f6a50', bg: '#050b0a' } : i > 6 && i < 30 ? { color: c === '=' ? '#f0c860' : c === '°' ? '#ff9a7a' : '#6ac08a', bg: '#16291f' } : { color: '#9a96b0', bg: '#262433' }; } }); },
    use: { part: 'a stone archway', name: 'the archway', verb: (q) => (FAR.rareOpen(q) ? 'go through' : null), free: true,
      can(z, q) { if (FAR.rareOpen(q)) return true; say('The archway has grown shut.', 'muted'); return false; },
      ask: () => { const n = FAR.nagaRound(); return ((w) => 'There\'s another naga on the other side. It\'s as strong as the one in the wood gets after you\'ve beaten it ' + (n === 1 ? 'once' : n + ' times') + ' (you\'ve beaten that one ' + (w === 1 ? 'once' : w + ' times') + ').\n\nThe archway will shut behind you.')(G.rematch.wins('naga')); },
      go(z, q) { const t = FAR.trip(); FAR.begin(z, q); t.side = COURT; t.court = { x: z.player.x, y: z.player.y, won: false }; W.goto(COURT, 6, 39); } } });
  const real = G.data.zones.tw_court;
  G.registerZone(Object.assign({}, real, { id: COURT, farSide: 'hedges', keepsJar: true, name: 'a court in the far hedges', courtRound: FAR.nagaRound, courtHard: () => (back() ? FAR.trip().terms.hard : 1), courtArena: () => { const t = back(); return t ? t.arena || (t.arena = NG.anySeen()) : 'plain'; }, stock: () => FAR.stock(), job: () => FAR.jobBox(), respawn: { zone: 'tw_back', x: G.data.zones.tw_back.entries.gate.x, y: G.data.zones.tw_back.entries.gate.y },
    legend: Object.assign({}, real.legend, { W: Object.assign({}, real.legend.W, { desc: 'The archway back to the far hedges.', onStep: () => { const t = back(); if (t) W.goto('tw_far_hedges', t.x, t.y); } }) }),
    entities: real.entities.map((e) => (e.enemy === 'twnaga' ? Object.assign({}, e, { when: () => !!(back() && !back().won) }) : e)),
    onEnter(z) { real.onEnter(z); if (z.find('tw_naga')) NG.shutArch(z, true); },   // no way back out of it but through
    courtEmpty: () => { say('The court is empty.', 'muted'); },
    courtWon(z) {
      const n = FAR.nagaRound(), t = back(), two = ([a, b]) => { let k = 0; for (let i = 0; i < 2; i++) k += a + Math.floor(Math.random() * (b - a + 1)); return k; }; if (!t || t.won) return; t.won = true;
      const b = { nagascale: two(N.scales(n)), nagatooth: two(N.teeth(n)), nagavenom: two(N.venoms(n)), nagabigscale: 1 }; for (const [id, k] of Object.entries(b)) FAR.find(z, id, k); say('This naga leaves twice as much as the one in the wood does: ' + FAR.said(b) + ', and the archway has opened again.', 'c-good'); console.log('[far] court won at round', n, JSON.stringify(b)); G.save(); } }));
  G.registerFlow({ id: 'naga in the far hedges', from: 'far', in: [], out: ['nagascale', 'nagatooth', 'nagavenom', 'nagabigscale'] });

  // ---------------------------------------------------------------- the great mower. It mows a lawn of tall grass, a stripe at a time, always the thickest
  // one left, and cuttings in the grass go with it. Get to the seat from behind, three times: each pull at the brake makes it quicker and throws
  // you off. Stopped, it tips its grass box out. When the lawn is bare it drives off with everything.
  const M = { pace: [0.72, 0.98, 1.3], turn: [1.2, 1.3, 1.9], swing: 0.65, shake: 3,   // turn: the more it's hurt the longer it stalls at the end of a row; swing: how much of that its seat is towards you; shake: cuttings out of the box for a pull
    rows: 9, hit: 0.5, x0: 8, x1: 64, y0: 2, lanes: 8, left: 10, right: 62, clips: 6 }, ART = { r: ['__o____  ', '|#|~~~~\\_', '(@)==(@)»'], l: ['  ____o__', '_/~~~~|#|', '«(@)==(@)'] }, ROARS = ['brrrrm', 'BRRRRM', 'BRRRRAAAM'];
  FAR.rare({ id: 'mower', theme: 'hedges', w: 73, h: 28, doors: [[0, 14]], marks: [[4, 14], [36, 1], [68, 14]], near: ['brrrm', '#e8c060'], shut: 'An engine near here has run down.',
    draw(P) { P.rect(0, 0, 73, 28, 'box'); P.rect(2, 1, 69, 26, 'gravel'); P.rect(M.x0, M.y0, M.x1 - M.x0 + 1, M.lanes * 3, 'thick'); P.rect(0, 12, 3, 5, 'gravel'); },
    use: { name: 'the lawn',
      enter(z, q, k, used) { const t = FAR.trip(), r = G.mapkit.rng((t.seed ^ 0x3077) >>> 0), m = q.m = { state: 'idle', lanes: Array.from({ length: M.lanes }, (_, i) => i), pulls: 0 }; r(); if (used || t.done) { m.state = 'over'; if (t.mower) park(z, q); if (!t.mower || t.done) return; }
        const X = (x) => (q.flip ? q.x + q.w - 1 - x : q.x + x); m.X = X; m.a = Math.min(X(M.left), X(M.right)); m.b = Math.max(X(M.left), X(M.right)); m.g0 = Math.min(X(M.x0), X(M.x1)); m.g1 = m.g0 + M.x1 - M.x0; m.r = r;
        for (let i = 0; i < M.clips; i++) { const c = { kind: 'farbit', id: 'far_clip' + i, x: m.g0 + 4 + Math.floor(r() * (m.g1 - m.g0 - 8)), y: q.y + M.y0 + Math.floor(r() * M.lanes * 3), useId: 'm' + i, what: { id: 'twcutting' }, clip: !t.mower }; if (!t.used['m' + i]) z.spawn(c); } if (t.mower) return;
        const e = z.spawn({ kind: 'farmower', id: 'far_mower', x: X(M.right), y: q.y + M.y0 + 1, q }); e.dir = q.flip ? 1 : -1; e.fx = e.x; e.fy = e.y; pose(e); },
      frame(z, q, k, dt) { const m = q.m, e = z.find('far_mower'), p = z.player; if (!m || !e || m.state === 'over' || z.dying) return; if (FAR.trip().done && m.state === 'idle') { m.state = 'over'; for (const c of z.entities.slice()) if (c.clip) z.remove(c); return; }
        m.roar = (m.roar || 0) - dt; if (m.roar <= 0) { m.roar = m.state === 'idle' ? 2.6 : 1.5; z.float(e.x, e.y - 2, ROARS[m.pulls], '#e8c060', 0.9); }
        if (m.state === 'idle') { if (p.x >= m.g0 && p.x <= m.g1 && p.y >= q.y + M.y0 && p.y < q.y + M.y0 + M.lanes * 3) { FAR.begin(z, q); say('The huge mower at the end of the lawn starts up all by itself, with nobody driving it.', 'c-bad'); next(z, q, e); } return; }
        m.owT = Math.max(0, (m.owT || 0) - dt); const v = L.you() * M.pace[m.pulls];
        if (m.state === 'turn') { m.t -= dt; if (m.pulls === 2) { m.cough = (m.cough || 0) - dt; if (m.cough <= 0) { m.cough = 0.6; z.float(e.x, e.y - 2, 'put-put-put', '#c8c0b0', 0.5); } } const dy = m.y - e.fy, s = M.rows * dt; e.fy = Math.abs(dy) <= s ? m.y : e.fy + Math.sign(dy) * s; if (Math.abs(dy) <= s && m.t < M.turn[m.pulls] * M.swing && e.dir !== m.dir) { e.dir = m.dir; pose(e); } move(z, q, e); if (m.t <= 0 && e.fy === m.y) { m.state = 'mow'; z.float(e.x, e.y - 2, ROARS[m.pulls], '#ff9a5a', 0.6); } return; }
        let go = v * dt; while (go > 0 && m.state === 'mow') { const s = Math.min(1, go); go -= s; e.fx += e.dir * s; const end = e.dir > 0 ? m.b : m.a; if ((end - e.fx) * e.dir <= 0) { e.fx = end; } move(z, q, e); if (e.fx === end) { m.lanes = m.lanes.filter((i) => i !== m.lane); next(z, q, e); } } } } });
  const pose = (e) => { e.sprite = ART[e.dir > 0 ? 'r' : 'l']; e.spriteAnchor = { x: 4, y: 1 }; };
  // the next stripe: any that's still tall. Its way there and the stripe are marked while it turns
  function next(z, q, e) { const m = q.m; if (!m.lanes.length) return gone(z, q, e); m.lane = m.lanes[Math.floor(m.r() * m.lanes.length)]; m.y = q.y + M.y0 + 1 + m.lane * 3; m.dir = e.x > (m.a + m.b) / 2 ? -1 : 1; m.state = 'turn'; m.t = Math.max(M.turn[m.pulls], Math.abs(m.y - e.fy) / M.rows + 0.3);
    const cells = []; for (let y = m.y - 1; y <= m.y + 1; y++) for (let x = m.a - 4; x <= m.b + 4; x++) if (L.open(z, x, y)) cells.push({ x, y }); const x0 = Math.round(e.fx), lo = Math.min(m.y, e.y) - 1, hi = Math.max(m.y, e.y) + 1; for (let y = lo; y <= hi; y++) if (Math.abs(y - m.y) > 1) for (let x = x0 - 4; x <= x0 + 4; x++) if (L.open(z, x, y)) cells.push({ x, y });   // and down the end to it
    z.telegraph(cells, m.t, () => {}, '#e8c060', { style: 'lane' }); }
  function move(z, q, e) {
    const m = q.m, p = z.player; e.x = Math.round(e.fx); e.y = Math.round(e.fy); if (m.state === 'mow') for (let y = e.y - 1; y <= e.y + 1; y++) { const x = e.x + e.dir * 3; if (x >= m.g0 && x <= m.g1 && z.tileAt(x, y).name === 'thick grass') { z.setTile(x, y, m.lane % 2 ? z.far.codes.lawn : z.far.codes.lawn2); if (Math.random() < 0.25) fx.bits(z, x, y, { n: 2, glyphs: ',;\'"', colors: ['#8cc468', '#6ea652'], speed: 20, life: 0.5, up: 5 }); } }
    if (m.state === 'mow') for (const c of z.entities.slice()) if (c.clip && Math.abs(c.x - e.x) <= 4 && Math.abs(c.y - e.y) <= 1) { FAR.trip().used[c.useId] = true; z.remove(c); z.float(c.x, c.y - 1, 'chk', '#a8d888', 0.5); }
    if (Math.abs(p.x - e.x) > 4 || Math.abs(p.y - e.y) > 1) return;
    // under it, or against its side: out of the stripe, the nearer way
    const ys = (p.y >= e.y ? [2, -2, 3, -3] : [-2, 2, -3, 3]).map((d) => e.y + d).find((y) => !z.tileSolid(p.x, y) && !z.entityAt(p.x, y, (o) => o.solid)); if (ys != null) W.teleport(p.x, ys); if (m.owT > 0) return; m.owT = 1; z.float(p.x, p.y - 1, 'chk-chk-chk', '#ff9a7a', 0.8); fx.shake(z, 4, 0.4); W.hurtPlayer(Math.ceil(G.stats().maxHp * Math.min(0.9, M.hit * FAR.trip().terms.hard)), 'the great mower', { hit: true });   // a blow like any other: a ward stops it
  }
  function gone(z, q, e) { q.m.state = 'over'; for (const c of z.entities.slice()) if (c.clip) z.remove(c); z.remove(e); fx.bits(z, e.x, e.y, { n: 50, glyphs: '♣%,\'', colors: ['#4a8a52', '#2f6240', '#8cc468'], speed: 50, life: 1.1, up: 8 }); fx.shake(z, 5, 0.7); say('The mower has cut all the grass, so it drives off through the hedge and takes its box of cuttings with it.', 'c-bad'); }
  function park(z, q) { const at = FAR.trip().mower, e = z.spawn({ kind: 'farmower', id: 'far_mower', x: at.x, y: at.y, q }); e.dir = at.dir; pose(e); }
  // thrown off, over its front and out into the lawn: the next stripe but one from it, twenty cells in
  function off(z, q, e) { const m = q.m, y = [6, -6, 9, -9].map((d) => e.y + d).find((v) => v >= q.y + M.y0 && v < q.y + M.y0 + M.lanes * 3), mid = (m.a + m.b) / 2, x = Math.round(e.x + Math.sign(mid - e.x || 1) * 20); for (let i = 0; i < 6; i++) fx.bits(z, e.x + (x - e.x) * i / 6, e.y + (y - e.y) * i / 6 - 2 * Math.sin(i / 6 * Math.PI), { n: 3, glyphs: '\'.,', colors: ['#d8d8e8'], speed: 8, life: 0.4 }); if (!z.blocked(x, y)) W.teleport(x, y); }
  const behind = (e, p) => (e.dir > 0 ? p.x < e.x - 3 : p.x > e.x + 3);
  G.registerEntityKind('farmower', { layer: 3, remember: true, verb: (e) => { const m = e.q.m; return m && m.state !== 'over' && (m.state === 'idle' || behind(e, W.zone.player)) ? 'get on' : null; }, defaults: { solid: true, footprint: true, glyph: '#', color: '#e86a48', name: 'the great mower', desc: 'A mower as big as a hay cart, with a seat and a brake at the back and no driver.' }, init: (e) => { e.spriteColor = (c) => (c === '@' ? '#c8c4d8' : c === '#' || c === 'o' ? '#ffd860' : c === '»' || c === '«' ? '#d8f0ff' : null); },
    onBump(e, z) {
      const m = e.q.m, p = z.player, t = FAR.trip(); if (!m || m.state === 'over') return; if (m.state === 'idle') { FAR.begin(z, e.q); say('You try to climb on, but it drives off.', 'c-bad'); return next(z, e.q, e); } if (!behind(e, p)) return W.logOnce('farmower', 'You can\'t climb on from here. The seat is at the back.', 'muted');
      if (z.t < (m.onT || 0)) return; m.onT = z.t + 1.2; m.pulls++; m.owT = 0.8; if (m.pulls < 3) off(z, e.q, e); fx.shake(z, 4, 0.4); fx.bits(z, e.x, e.y, { n: 18, glyphs: '*+\'', colors: ['#ffd860', '#ff9a5a'], speed: 34, life: 0.6, up: 6 });
      if (m.pulls >= 3) { m.state = 'over'; t.mower = { x: e.x, y: e.y, dir: e.dir }; z.telegraphs = z.telegraphs.filter((g) => g.style !== 'lane'); for (const c of z.entities) c.clip = false; const r = G.mapkit.rng((t.seed ^ 0x77aa) >>> 0); r(); const got = FAR.haul(z, e, r, 'twcutting'); say('The brake comes right off in your hand, and the mower stops with a CLONK and tips over its grass box: ' + got + '.', 'c-good'); G.save(); return; }
      const got = M.shake + (m.r() < 0.5 ? 1 : 0); FAR.find(z, 'twcutting', got, p); FAR.notYet(); say((m.pulls === 1 ? 'You climb on and pull the brake until something snaps, but the mower throws you off and speeds up.' : 'You pull the brake again until it\'s nearly off. The mower throws you off and speeds up again, but now it stalls at the end of each row.') + ' ' + got + ' cuttings bounce out of the box.', 'c-acc'); } });
})();
