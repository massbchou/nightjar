// THE CASTLE: who lives there (docs/wiki/69-castle.md 1 and 2). First the lawn: a scene of its own, seen from the side.
//
// The lawn. You are at S.x (columns) and S.e (rows over the grass), both fractions. S.H is the heap: rows of empty armour
// standing in each column, kept in z.data.heap for good. Nine men (z.data.men: how often each has gone down) come out of the
// door one after another, always in the same order. Each is an engine enemy with a body (so blows, sparks, the swarm and
// gear work on him as anywhere) whose movement is all here: k is which of the nine, st what he is doing.
// He doesn't die: he falls out of his armour, which stays, and the man is back behind the door. After the ninth the first
// comes out again with the dents you gave him.
(function () {
  const W = G.world, A = window.REALM_ANCHORS, RL = G.realm, CA = RL.castle, L = CA.LAWN, raw = String.raw;
  const LW = CA.lawn = {}; RL.lawn = LW;   // RL.lawn: what the dragon's last minute uses (dragon-boss.js)

  // ================================================================ the nine, drawn facing left
  const ART = [
    { id: 'lance', name: 'the man with the lance', crest: '#e8c35a', w: 13, run: [
      [raw`        ~^,  `, raw`       (=_)  `, raw`       /##|\ `, raw`<=======+#|/ `, raw`        / \  `, raw`      _/  _\ `],
      [raw`        ~^,  `, raw`       (=_)  `, raw`       /##|\ `, raw`<=======+#|/ `, raw`        \|/  `, raw`        _\_  `]] },
    { id: 'shield', name: 'the man behind the shield', crest: '#6aa8e8', w: 10, run: [
      [raw`     ,#,  `, raw` __ (=_)  `, raw`|<>|/##|\ `, raw`|<>||##|/ `, raw`|<>| / \  `, raw`'--'/  _\ `],
      [raw`     ,#,  `, raw` __ (=_)  `, raw`|<>|/##|\ `, raw`|<>||##|/ `, raw`|<>| \|/  `, raw`'--' _\_  `]] },
    { id: 'long', name: 'the man with the long sword', crest: '#e87a9a', w: 11, run: [
      [raw`\     |^|  `, raw` \\  (=_)  `, raw`  \\ /##|\ `, raw`   \+=##|/ `, raw`      / \  `, raw`     /  _\ `],
      [raw`\     |^|  `, raw` \\  (=_)  `, raw`  \\ /##|\ `, raw`   \+=##|/ `, raw`      \|/  `, raw`      _\_  `]],
      up: [[raw`       |/   `, raw`      ^|/   `, raw`    (=_)/   `, raw`    /##|+\  `, raw`    |##|/   `, raw`   _/  _\   `]],
      cut: [[raw`      |^|   `, raw`     (=_)   `, raw`     /##|\  `, raw`======+#|/  `, raw`     / \    `, raw`   _/  _\   `]] },
    { id: 'wide', name: 'the wide one', crest: '#7ad070', w: 17, run: [
      [raw`       \o/       `, raw`      _(=_)_     `, raw`    /#######\    `, raw`   /#########\   `, raw`  |####(+)####|  `, raw`  |###########|  `, raw`   \#########/   `, raw`    \#######/    `, raw`     ||   ||     `, raw`    _||  _||     `],
      [raw`       \o/       `, raw`      _(=_)_     `, raw`    /#######\    `, raw`   /#########\   `, raw`  |####(+)####|  `, raw`  |###########|  `, raw`   \#########/   `, raw`    \#######/    `, raw`      || ||      `, raw`     _||_||      `]],
      roll: [[raw`    .-----.    `, raw`  /###\#/###\  `, raw` |####\#/####| `, raw`(#####-+-#####)`, raw` |####/#\####| `, raw`  \###/#\###/  `, raw`    '-----'    `], [raw`    .-----.    `, raw`  /####|####\  `, raw` |#####|#####| `, raw`(------+------)`, raw` |#####|#####| `, raw`  \####|####/  `, raw`    '-----'    `]] },
    { id: 'horse', name: 'the rider', crest: '#e8a05a', w: 18, run: [
      [raw`        ~|^       `, raw`   _   (=_)       `, raw`  /'|_ /##|       `, raw` /o  \_|##|___     `, raw`(_./\  ######  \~~ `, raw`     \######## |~ `, raw`     /\    /\     `, raw`   _/  \_ /  \_   `],
      [raw`        ~|^       `, raw`   _   (=_)       `, raw`  /'|_ /##|       `, raw` /o  \_|##|___     `, raw`(_./\  ######  \~~ `, raw`     \######## |~ `, raw`      \\   //     `, raw`       \\_//      `]],
      bare: [[raw`   _              `, raw`  /'|_            `, raw` /o  \_________   `, raw`(_./\  ,--,    \~~`, raw`     \________ |~ `, raw`     /\    /\     `, raw`   _/  \_ /  \_   `], [raw`   _              `, raw`  /'|_            `, raw` /o  \_________   `, raw`(_./\  ,--,    \~~`, raw`     \________ |~ `, raw`      \\   //     `, raw`       \\_//      `]] },
    { id: 'young', name: 'the young one', crest: '#d8b080', w: 6, run: [
      [raw` ,,,, `, raw`(- -) `, raw` /#\  `, raw` / \  `],
      [raw` ,,,, `, raw`(- -) `, raw` \#/  `, raw` _|_  `]],
      reach: [[raw`|,,,| `, raw`( ' ) `, raw` \#/  `, raw` / \  `]] },
    { id: 'bearers', name: 'the two bearers', crest: '#b89ae0', w: 21, run: [
      [raw`    ,            ,   `, raw`   (=_)   z  z  (=_)  `.slice(0, 21), raw`   /##|_________/##|  `.slice(0, 21), raw`  / ##[=)######~]##|  `.slice(0, 21), raw`    / \         / \  `, raw`   /  _\       /  _\ `],
      [raw`    ,            ,   `, raw`   (=_)  z  z   (=_)  `.slice(0, 21), raw`   /##|_________/##|  `.slice(0, 21), raw`  / ##[=)######~]##|  `.slice(0, 21), raw`    \|/         \|/  `, raw`    _\_         _\_  `]] },
    { id: 'bearer', name: 'the second bearer', crest: '#b89ae0', w: 9, run: [
      [raw`    ,    `, raw`   (=_)  `, raw`   /##|\ `, raw`  / ##|/ `, raw`    / \  `, raw`   /  _\ `],
      [raw`    ,    `, raw`   (=_)  `, raw`   /##|\ `, raw`  / ##|/ `, raw`    \|/  `, raw`    _\_  `]] },
    { id: 'good', name: 'the one they were carrying', crest: '#f4e6a0', w: 12, run: [
      [raw`      ~~^~  `, raw` |   (=_)   `, raw` |   /##|\\ `, raw` +--'|##|\\ `, raw`      | |\\ `, raw`     /  _\  `],
      [raw`      ~~^~  `, raw` |   (=_)   `, raw` |   /##|\\ `, raw` +--'|##|\\ `, raw`      \|/\\ `, raw`      _\_   `]],
      up: [[raw`      /~^~  `, raw`     /(=_)  `, raw`    + /##|\\`, raw`     \_##|\\`, raw`      | |\\ `, raw`     /  _\  `]],
      cut: [[raw`      ~~^~  `, raw`     (=_)   `, raw`     /##|\\ `, raw`=====+##|\\ `, raw`     _| |\\ `, raw`    /   _\  `]],
      open: [[raw`       ~^~  `, raw`      (=_)  `, raw`      /##|\ `, raw`  \__+ ##|\ `, raw`      / |\  `, raw`     /  _\  `]],
      lie: [[raw`(=_)######~~`]] },
  ];
  const FLIP = { '/': '\\', '\\': '/', '(': ')', ')': '(', '<': '>', '>': '<', '[': ']', ']': '[' };
  const pad = (rows) => { const w = Math.max(...rows.map((r) => r.length)); return rows.map((r) => r.padEnd(w)); };
  const flip = (rows) => pad(rows).map((r) => Array.from(r).reverse().map((c) => FLIP[c] || c).join(''));
  // a cloak streams out behind each of them but the rider and the young one: '~' cells, longer towards the hem, its end flapping
  const CLOAK = '\u2592', HEM = { lance: 4, shield: 3, long: 5, wide: 3, bearers: 0, bearer: 4, good: 6 };
  for (const a of ART) if (HEM[a.id]) for (const p of ['run', 'up', 'cut', 'open']) if (a[p]) a[p] = a[p].map((rows, f) => rows.map((q, y) => { const n = rows.length - 1, b = q.trimEnd(); if (y < 2 || y >= n || !b) return q; const long = Math.max(0, Math.round(HEM[a.id] * (y - 1) / (n - 2)) - ((y + f) % 2)); return b + CLOAK.repeat(long); }));
  for (const a of ART) for (const p of ['run', 'up', 'cut', 'roll', 'bare', 'reach', 'open', 'lie']) if (a[p]) a[p] = { l: a[p].map(pad), r: a[p].map(flip) };
  LW.ART = ART;
  const STEEL = '#e6eaf8', SKIN = '#f0c8a4', HORSE = '#d8a878';
  // One character's colour, and what is behind it. '#' is his surcoat and the cloak is the same cloth, so each of the nine
  // is a colour before he is anything else. Dents show as rust on the cloth.
  const CLOTH = ART.map((a) => W.rgb(a.crest)), shade = (c, k) => W.hex(c[0] * k, c[1] * k, c[2] * k), DARKER = CLOTH.map((c) => shade(c, 0.42)), HEMC = CLOTH.map((c) => shade(c, 0.6)), LIT = CLOTH.map((c) => shade(c, 0.95));
  LW.tint = (k, c, i, j, falls) => {
    if (c === CLOAK) return LIT[k]; if (k === 5) return c === ',' ? '#e8a050' : c === '#' ? '#fff4e0' : SKIN;
    if (k === 4 && !'#=+(_)^~|'.includes(c)) return HORSE; if (k === 4 && j > 2 && c !== '#') return HORSE;
    if (c === '#') return falls && (i * 7 + j * 3) % 5 < Math.min(4, falls) ? '#b8703a' : LIT[k];
    if ('~^,|o'.includes(c) && j === 0) return ART[k].crest; if ('<>=+'.includes(c)) return '#ffffff'; if (c === 'z') return '#b0c4f0'; return STEEL;
  };
  LW.back = (k, c, i, j) => (c === CLOAK ? HEMC[k] : c === '#' ? DARKER[k] : k === 5 ? '#4a3626' : k === 4 && (j > 2 || i < 7) ? '#4a3020' : '#2c3350');

  // ================================================================ the heap
  const heap = (z) => { const d = z.data; if (!Array.isArray(d.heap) || d.heap.length !== L.W) d.heap = new Array(L.W).fill(0); return d.heap; };
  // one piece lands at x and slides down until it lies: it can't stay more than a row over the ground two columns off
  function settle(H, x) {
    const top = L.WALL - 1; x = G.clamp(Math.round(x), L.THORN, top);
    for (let n = 0; n < 90; n++) {
      const h = H[x] + 1, down = [-1, 1, -2, 2].filter((d) => x + d >= L.THORN && x + d <= top && h - H[x + d] > (Math.abs(d) > 1 ? 1 : 1)); if (!down.length) break;
      const m = Math.min(...down.map((d) => H[x + d])), o = down.filter((d) => H[x + d] === m); x += Math.sign(o[Math.floor(Math.random() * o.length)]);
    }
    H[x]++; return x;
  }
  LW.settle = settle; LW.heap = heap;
  LW.top = (z, x) => { const S = z.S; x = Math.round(x); return S && x >= 0 && x < L.W ? S.H[x] : 0; };   // rows of armour standing in that column

  // ================================================================ coming in, going out
  LW.enter = (z) => {
    const lit = G.flag('twCastleLit');
    const S = z.S = { x: z.player.x, e: 0, vx: 0, vy: 0, air: false, dir: 1, mode: 'walk', H: heap(z), last: z.t, men: [], next: 0, wait: lit ? 2.5 : 0.8, round: z.data.round || 0, grains: [], lying: [], wash: lit ? -10 : L.W + 5, white: !lit, met: 0, star: null, starT: L.star.first, tap: null, flashes: 0 };
    S.night = CA.after() && !LW.asked;   // it has gone seven: nobody runs, the door is open, and the armour is being sorted
    if (S.x > L.WALL - (S.night ? 2 : 3)) S.x = S.night ? L.WALL - 8 : L.START;
    const go = LW.asked; LW.asked = null; if (go) { Object.assign(S, { back: true, white: !!go.white, wash: go.white ? L.W + 5 : -10, dir: -1, x: L.WALL - 5, script: go.onFrame, draw: go.draw, onEnd: go.onEnd }); if (go.heap) S.H = go.heap; }
    if (!S.back && RL.again && RL.again('dragon') && z.data.flat !== G.rematch.wins('dragon')) { z.data.flat = G.rematch.wins('dragon'); S.H.fill(0); z.data.men = null; S.round = 0; }   // a second evening: a flat lawn, and nine new men
    CA.fx.you(z); S.e = LW.top(z, S.x); z.data.men = z.data.men && z.data.men.length === 9 ? z.data.men : Array.from({ length: 9 }, () => ({ falls: 0 })); if (S.night) nightIn(z); place(z);
    console.log('[castle] the lawn:', lit ? 'round ' + (S.round + 1) + ', heap ' + S.H.reduce((a, b) => a + b, 0) : 'for the first time');
  };
  LW.exit = (z) => { const S = z.S; z.data.round = S ? S.round : 0; if (S && !S.back) for (const g of S.grains) while (g.n-- > 0) settle(S.H, g.x + G.rand(-3, 3)); };   // what was still in the air lands
  // the last minute (dragon-boss.js): the same lawn, the other way. o = { white: start on the white page, onFrame(S, dt, z),
  // draw(pen, S, z) after everything else is drawn (pen.put(x, y, glyph, [r, g, b], [r, g, b] behind)), onEnd(z), heap }.
  // You run left by yourself: left leans in, right digs in. No men, no star: script them yourself. LW.end(z) finishes it.
  LW.start = (o) => { LW.asked = Object.assign({}, o); W.goto('tw_castle', L.WALL - 5, L.GY - 1); };
  LW.end = (z) => { const f = z.S && z.S.onEnd; if (f) { z.S.onEnd = null; f(z); } };
  LW.light = (z) => { const S = z.S; S.white = false; S.wash = L.W + 5; S.dawn = z.t; };   // the colour comes in from the castle side
  // one of the nine (k 0..8; 5 is the young one), feet at row y, dir -1 or 1, t: seconds he's been running (null: standing)
  LW.knight = (pen, k, x, y, dir, t, falls) => {
    const set = ART[k].run[dir < 0 ? 'l' : 'r'], rows = set[t == null ? 0 : Math.floor(t * 6) % set.length], w = rows[0].length, x0 = Math.round(x) - (w >> 1), n = set.length; void n;
    rows.forEach((r, j) => { const a = r.search(/\S/), b = r.trimEnd().length; for (let i = Math.max(0, a); i < b; i++) pen.put(x0 + i, y - rows.length + 1 + j, r[i], W.rgb(LW.tint(k, r[i], dir < 0 ? i : w - 1 - i, j, falls || 0)), W.rgb(LW.back(k, r[i], i, j))); });
  };
  function place(z) {
    const S = z.S, p = z.player, x = Math.round(S.x), y = Math.max(0, L.GY - 1 - Math.round(S.e) - (S.ride ? 5 : 0)); p.x = x; p.y = y; p.dx = S.dir || 1; p.dy = 0; z.eye = { x: S.x, y: L.GY - 1 - S.e - (S.ride ? 5 : 0) };
    if (z.losKey !== x + ',' + y || z.los[0] !== 1) { z.losKey = x + ',' + y; z.los.fill(1); }   // open air: you see all of it
  }
  // which keys are down (agent mode presses one at a time: LW.press)
  const KEY = { d: 'r', arrowright: 'r', a: 'l', arrowleft: 'l', w: 'u', arrowup: 'u' };
  function hands(z) { const o = { l: false, r: false, u: false }; for (const k of W.held.keys()) if (KEY[k]) o[KEY[k]] = true; const t = z.S.tap; if (t && z.t < t.until) { if (t.dx) o[t.dx > 0 ? 'r' : 'l'] = true; if (t.dy < 0) o.u = true; } if (o.l && o.r) o.l = o.r = false; return o; }
  LW.press = (z, dx, dy) => { if (W.held.size) return 0.25; z.S.tap = { dx, dy, until: z.t + 0.25 }; if (dy < 0) LW.jump(z); return 0.25; };
  LW.jump = (z) => { const S = z.S; if (S.air && S.mode === 'walk' && !W.held.size) { z.float(z.player.x, z.player.y - 2, 'already up', '#c8c0d8', 0.5); return false; } if (S.white || S.air || S.mode !== 'walk' || W.status.has('down')) return false; S.air = true; S.vy = L.jump * (S.ride ? 1.35 : 1); S.e += 0.01; W.fx.bits(z, S.x, L.GY - 1 - S.e, { n: 5, glyphs: '.,', colors: ['#7aa860', '#506a40'], speed: 10, life: 0.35, up: 2 }); return true; };
  const ink = W.playerColor; W.playerColor = () => { const z = W.zone, S = z && z.def.side && z.S; return S && S.x < S.wash && !(W.hurtT > 0) ? '#101014' : ink(); };   // black on the page
  // the vault is a jump here
  const vault = G.data.verbs.vault, vault0 = vault.cast; vault.cast = (z, p) => (z.def.side ? LW.jump(z) : vault0(z, p));

  // ================================================================ a frame
  const near = (S, f) => S.men.filter((m) => !m.dead && m.st !== 'gone' && f(m));
  const nose = (m) => (ART[m.k] ? ART[m.k].w / 2 : 1.5) + 1.2;   // from his middle to just in front of all of him, lance and shield too: where you are while he carries you
  const half = (m) => (m.wide != null ? m.wide : ART[m.k].w / 2 - 2);
  LW.frame = (z, sdt) => {
    const S = z.S, dt = Math.min(0.05, z.t - S.last); S.last = z.t; if (!(dt > 0) || z.dying) return; z._litT = -1; W._mapDirty = true;
    S.keys = hands(z);
    if (S.white) whitePage(z, dt); else if (S.wash > -10) { S.wash -= dt * 190; if (S.wash <= -10) console.log('[castle] the lights are on'); }
    you(z, dt);
    if (!S.white) { if (S.mode !== 'in') { sendOut(z, sdt); star(z, sdt); } pour(z, sdt); }
    for (const m of S.men.slice()) if (!m.dead) man(z, m, sdt);
    S.men = S.men.filter((m) => !m.dead && m.st !== 'gone'); if (S.script) S.script(S, dt, z); if (S.nt) nightFrame(z, dt); place(z); diary(z, dt);
    if (W.cd.verbs.vault > 0.1 && !S.air) W.cd.verbs.vault = Math.min(W.cd.verbs.vault, 0.1);
  };

  // for whoever reads the log: every 20 s, and every 5 s you are at the wall and not getting in, what the lawn looks like
  function diary(z, dt) {
    const S = z.S; if (S.white || S.back || S.night) return; const d = S.log || (S.log = { t: 0, wall: 0, hops: 0, best: 0 }), at = S.x > L.WALL - 14 && S.mode === 'walk'; d.t += dt; d.wall = at ? d.wall + dt : 0;
    if (at) { if (S.air && !d.air) d.hops++; d.best = Math.max(d.best, S.e); } d.air = S.air; if (d.t < 20 && d.wall < 5) return;
    console.log('[castle]', d.wall >= 5 ? 'at the wall and not in:' : 'the lawn:', 'you x', S.x.toFixed(1), 'up', S.e.toFixed(1), S.mode, S.air ? 'in the air' : '', '; at the wall', d.hops, 'hops, highest', d.best.toFixed(1), 'and the sill needs', (L.SILL - 1.2).toFixed(1), '; heap', [290, 300, 310, 320, 330, 335, 340, 345, 349].map((x) => x + ':' + S.H[x]).join(' '), '; men', S.men.map((m) => m.k + m.st + '@' + Math.round(m.X)).join(' ') || 'none', '; down', z.data.men.map((m) => m.falls).join(''), 'hp', Math.round(G.state.hp)); d.t = d.wall = d.hops = d.best = 0;
  }

  function you(z, dt) {
    const S = z.S, k = S.keys, busy = W.status.has('down');
    if (S.mode === 'carried' || S.mode === 'in' || S.mode === 'star') { if (S.mode === 'star') lifted(z, dt); if (S.mode === 'in') climbIn(z, dt); return; }
    if (S.sit > 0) { S.sit -= dt; S.vx = 0; return; }
    if (k.u && !S.jumped) LW.jump(z); S.jumped = k.u;
    // what is in front of you, if you are touching it
    const front = near(S, (m) => m.solid && Math.abs(S.e - m.e) < 6 && Math.abs(m.X - S.x) <= half(m) + 2.2 && ['fight', 'wind', 'up', 'cut', 'open', 'guard', 'shoved', 'down', 'sit'].includes(m.st)).sort((a, b) => Math.abs(a.X - S.x) - Math.abs(b.X - S.x))[0] || null;
    const coming = near(S, (m) => m.st === 'run' && m.dir < 0 && m.X > S.x && m.X - S.x < 30).length > 0 || !!front;
    S.lean = k.r && !busy; S.dig = k.l && coming; S.front = front;
    let want = S.back ? (k.l ? -L.run : k.r ? 0 : -L.walk) : S.lean ? L.run : k.l ? (coming && !front ? 0 : -L.back) : L.walk; if (S.night) want = (k.r ? 1 : k.l ? -1 : 0) * L.run * (S.ride ? NIGHTRUN : 1); if (busy) want = 0;
    if (front && !S.air) { const side = Math.sign(front.X - S.x) || 1; if (Math.sign(want) === side) { want = front.st === 'shoved' ? 14 * side : 0; S.dir = side; strike(z, front); } else if (want > 0 && !S.lean && S.x >= L.WALL - 4) { want = 0; S.dir = side; strike(z, front); } }   // up against the wall with one of them behind you, you turn round, unless you're leaning on it: holding right and nothing else must not win
    S.vx += G.clamp(want - S.vx, -L.quick * 26 * dt, L.quick * 26 * dt); if (front && want === 0) S.vx = 0; if (Math.abs(S.vx) > 1 && !front) S.dir = Math.sign(S.vx);
    move(z, dt);
  }
  // along the lawn: over the heap where it slopes, stopped where it is steep
  function move(z, dt) {
    const S = z.S, nx = G.clamp(S.x + S.vx * dt, L.THORN + 1, L.WALL - 2), g1 = LW.top(z, nx);
    if (g1 - S.e > (S.air ? 0.6 : S.ride ? 4 : 2.2)) S.vx = 0; else S.x = nx;
    const g = LW.top(z, S.x);
    if (S.air) { S.vy -= L.fall * dt; S.e += S.vy * dt; if (S.e <= g && S.vy < 0) { S.e = g; S.air = false; S.vy = 0; } }
    else if (S.e - g > 1.6) { S.air = true; S.vy = 0; } else S.e += G.clamp(g - S.e, -40 * dt, 40 * dt);
    if (S.night) G.state.pos = { x: Math.round(S.x), y: L.GY - 1 };   // the engine saves where you are on its own steps, and the lawn's aren't those. By day a save starts you at the thorns
    // back the way you came: hold left at the thorns
    S.leaving = !S.back && !z.dying && S.x <= L.THORN + 1.5 && S.keys && S.keys.l ? (S.leaving || 0) + dt : 0;
    if (S.leaving > 0.4 && !S.left) { const T = G.data.zones.tw_thorn; S.left = RL.go('high', T && T.entries && T.entries.castle ? 'castle' : undefined); S.leaving = -3; if (S.left) return; }
    if (S.night && S.x >= L.WALL - 3 && S.keys && S.keys.r) { W.goto('tw_castle5', CA.D5.cx, 76); return; }
    if (!S.night && S.x >= L.WALL - 3 && S.e >= L.SILL - 1.2 && !S.white) { S.mode = 'in'; S.inT = 0; console.log('[castle] in at the window, round', S.round + 1); W.log('You get a knee on the sill and go in head first.', 'c-good'); }
  }
  function climbIn(z, dt) { const S = z.S; S.inT += dt; const k = Math.min(1, S.inT / 0.7); S.x = L.WALL - 3 + 8 * k; S.e = L.SILL - 1 + 2.5 * Math.sin(k * Math.PI * 0.6); if (k >= 1 && !S.gone) { S.gone = true; G.setFlag('twCastleIn'); W.goto('tw_castle1', CA.AT.window.x, CA.AT.window.y); } }
  // a blow: the engine's own, at the engine's own pace
  function strike(z, m) { if (W.cd.attack > 0 || W._eat || m.dead) return; W.attack(m, { x: Math.round(m.X - m.dir * 0), y: z.player.y }); W.cd.attack = W.attackTime(); CA.fx && CA.fx.blow(z, z.S, m); }

  const hurt = (z, m, how, mul = 1) => W.hurtPlayer(Math.max(1, Math.round(W.afterDef(A.raw('castle', how)) * mul * G.rand(0.9, 1.1))), ART[m.k] ? ART[m.k].name : 'SIR', { hit: true, by: m });
  const thrown = (z, dir, vx, vy) => { const S = z.S; S.mode = 'walk'; S.air = true; S.vy = vy; S.vx = dir * vx; S.e += 0.3; };

  // ================================================================ the first minute: a white page
  function whitePage(z, dt) {
    const S = z.S; if (S.back) return;   // the last minute, run backwards (the dragon's): nobody comes out of the page
    if (S.men.length || S.done) { if (S.done) { S.done += dt; if (S.done > 1.6) { S.white = false; S.wash = L.W + 5; S.wait = 4; G.setFlag('twCastleLit'); for (const x of S.lying) S.grains.push({ x, n: L.pile, t: 1.2 }); S.lying = []; S.dawn = z.t; W.log('The castle windows light up, one tower after another.', 'c-ff'); console.log('[castle] lights on'); } } return; }
    // it is you who starts it: you knock. SIRs come until then, one at a time, and none once you're near the door
    S.gate = S.x >= L.WALL - 6 ? (S.gate || 0) + dt * (S.keys.r ? 4 : 1) : 0; if (S.gate > 1.2) { S.done = 0.01; for (const [i, w] of [[0, 'knock'], [0.35, 'knock']]) W.fx.add(z, { delay: 0, life: 1.4, layer: 'air', draw(pen, t) { if (t > i) Array.from(w).forEach((c, q) => pen.put(L.WALL - 9 + q + i * 9, L.GY - 6 - i * 5 - t, c, [22, 22, 28], [240, 237, 228])); } }); W.fx.shake(z, 2, 0.3); W.log('You knock.', 'c-acc'); console.log('[castle] a knock at the door, after', S.met, 'SIRs'); return; }
    S.wait -= dt; if (S.wait > 0 || S.x > L.WALL - 90) return;
    S.met++; const x = S.x + 74; spawnMan(z, 9, x, -1); S.wait = 1.4;
  }

  // ================================================================ out of the door
  G.registerEnemy({ id: 'twknight', name: 'a knight', glyph: 'K', color: STEEL, hp: 100, atk: 1, dayOk: true, solid: true, ai: () => {}, sight: 1, noReel: true, desc: 'A knight who has been running out of this door for as long as there\'s been an evening.' });
  function spawnMan(z, k, x, dir, o) {
    const S = z.S, rec = z.data.men[k] || { falls: 0 }, sir = k === 9, role = sir ? 3 : { 1: 'medium', 3: 'medium', 6: 'medium', 8: 6, 2: 3, 4: 2, 5: 2, 7: 2 }[k] || 2;
    const hp = Math.max(1, Math.round(A.hp('castle', role) * Math.pow(L.dent, Math.min(4, rec.falls))));
    const m = z.spawn(Object.assign({ kind: 'enemy', enemy: 'twknight', id: 'twknight' + k + '-' + Math.round(z.t * 100), name: sir ? 'SIR' : ART[k].name, x: Math.round(x), y: L.GY - 1, hp, maxHp: hp, footprint: true, spriteAlways: true, spriteWhole: true, onDamage: (e, n, opts, zz) => struck(zz, e, n, opts), onFlash: (e, zz) => dazzled(zz, e) }, sir ? { sprite: ['SIR'], spriteAnchor: { x: 1, y: 0 }, color: '#16161c' } : { spriteBg: (c, i, j, e) => (e && low(e) ? dim(LW.back(k, c, i, j)) : LW.back(k, c, i, j)), spriteColor: (c, i, j, e) => { const q = LW.tint(k, c, i, j, rec.falls); return e && low(e) ? dim(q) : q; } }));
    Object.assign(m, { k, dir, st: 'run', t: 0, e: LW.top(z, x), atkT: 0.9, v: L.knightRun, wide: sir ? 1.5 : undefined, falls: rec.falls }, o); m.X = x; S.men.push(m); pose(z, m); return m;
  }
  LW.spawnMan = spawnMan; const low = (e) => ['down', 'sit', 'asleep', 'roll'].includes(e.st), dims = {}, dim = (h) => dims[h] || (dims[h] = shade(W.rgb(h), 0.5));
  function sendOut(z, dt) {
    const S = z.S; if (S.back || S.night) return; S.wait -= dt; if (S.wait > 0 || S.wash > L.WALL - 60 || near(S, (m) => m.st !== 'bolt' && m.st !== 'asleep').length >= L.most) return;
    if (S.next >= 9) { S.next = 0; S.round++; z.data.round = S.round; S.wait = L.breath; S.bell = z.t; W.log('A bell starts to strike and then stops, and the writing over the door goes dark from the top.', 'c-acc'); W.fx.wave(z, 384, 14, { from: 3, r: 26, t: 0.7, glyphs: '·', color: '#ffe0a0', thick: 2 }); W.fx.shake(z, 2, 0.3); console.log('[castle] round', S.round + 1); return; }
    if (!S.due) { S.due = { k: S.next, t: S.next === 3 ? 1.6 : 0.7 }; if (S.next === 3) W.logOnce('tw:widedoor', 'The doorway goes completely dark, and something big starts squeezing through it sideways.', 'c-bad'); }
    if ((S.due.t -= dt) > 0) { if (S.due.k === 3 && Math.floor(S.due.t * 4) !== S.due.b) { S.due.b = Math.floor(S.due.t * 4); W.fx.shake(z, 3, 0.15); W.fx.bits(z, L.WALL + 2, L.GY - 7, { n: 9, glyphs: '.,▪', colors: ['#c8c0d8', '#8a8098'], speed: 18, life: 0.6, w: 6 }); } return; } S.due = null;
    const k = S.next; S.next += k === 6 ? 3 : 1;   // the two bearers bring the ninth with them
    const m = spawnMan(z, k, L.WALL - 4, -1, { out: 0.7 }); if (k === 5 && S.round > 0 && S.H[L.WALL - 3] >= 3) { m.st = 'reach'; m.t = 0; }
    S.wait = L.every; S.count = (S.count || 0) + 1;
  }

  // ================================================================ one man
  const V = { 0: 30, 1: 21, 2: 20, 3: 19, 4: 37, 5: 26, 6: 13, 7: 20, 8: 18, 9: 13 };
  function man(z, m, dt) {
    const S = z.S; m.t += dt; if (m.out > 0) m.out -= dt; if (m.stun > 0) { pose(z, m); return; }
    const d = S.x - m.X, facing = Math.sign(d) === m.dir, gap = Math.abs(d) - half(m) - 1.2;
    const free = S.mode === 'walk' && !(S.sit > 0);
    switch (m.st) {
      case 'run': {
        const ahead = S.men.find((o) => o !== m && !o.dead && !['run', 'bolt', 'fly', 'asleep'].includes(o.st) && (o.X - m.X) * m.dir > 0 && Math.abs(o.X - m.X) < half(o) + half(m) + 4);
        if (ahead && ahead.st === 'shoved') { bowled(z, ahead, m); return; }
        let v = (V[m.k] || L.knightRun) * (ahead && ahead.k !== 5 ? 0 : 1); const rise = LW.top(z, m.X + m.dir * 3) - m.e;
        if (m.k === 4 && rise >= 3) { unhorse(z, m, true); return; }
        if (rise > 1) v *= 0.6; step(z, m, m.dir * v * dt);
        if (m.k === 2 && facing && gap < 14 && gap > 2 && Math.abs(S.e - m.e) < 7 && free) { swing(z, m, 13, 'heavy'); return; }
        if (facing && gap <= 0.4 && free && (half(m) < 4 || Math.abs(d) > half(m) - 2)) meet(z, m);   // his front: not when you've walked into the back of him
        else if (!facing && gap > 6 && m.passed && m.k === 5) { fall(z, m, 'The young one opens his eyes, sees the grass coming up, and falls over his own feet.'); }
        if (m.dir < 0 && m.X < L.THORN + 6) { if (m.k === 9) { m.st = 'gone'; z.remove(m); } else { m.dir = 1; m.passed = false; } }
        if (m.dir > 0 && m.X > L.WALL - 6) { m.st = 'gone'; z.remove(m); }
        break;
      }
      case 'carry': {
        const v = L.carryV * (m.k === 4 ? 1.3 : 1), n = v * dt, rise = LW.top(z, m.X + m.dir * 4) - m.e; m.left -= n * (S.keys.l && m.dir < 0 ? L.carry / L.carryDug : 1); step(z, m, m.dir * n);
        S.x = G.clamp(m.X + m.dir * nose(m), L.THORN + 1, L.WALL - 2); S.e = Math.max(LW.top(z, S.x), m.e + 1.2); S.vx = 0;
        if (rise >= 4) { drop(z, m); fall(z, m, 'He runs you both into the heap of armour and goes flying over it by himself.'); return; }
        if (m.left <= 0 || S.x <= L.THORN + 2 || S.x >= L.WALL - 3) { drop(z, m); m.st = 'wind'; m.t = 0; }
        break;
      }
      case 'wind': if (m.t > 0.95) { m.st = m.k === 8 ? 'guard' : gap < 5 ? 'fight' : 'run'; m.t = 0; } break;
      case 'fight': {
        if (gap > 6) { m.st = 'run'; m.dir = Math.sign(d) || -1; break; } m.dir = Math.sign(d) || m.dir; if (gap > 0.8) step(z, m, m.dir * 10 * dt);
        m.atkT -= dt; if (m.atkT <= 0 && gap < 2 && Math.abs(S.e - m.e) < 5 && free) { m.atkT = m.k === 9 ? 0.9 : 1.25; m.hitting = 0.25; CA.fx.hit(z, S, m); hurt(z, m, m.k === 9 || m.k === 5 ? 'chip' : 'light', m.k === 9 ? 0.6 : 1); }
        break;
      }
      case 'shoved': {   // behind his shield, going back as fast as you push
        if (!S.lean || gap > 2.5 || S.air) { m.st = 'wind'; m.t = 0.4; break; }
        m.shoved = (m.shoved || 0) + 14 * dt; step(z, m, 14 * dt); { const o = S.men.find((q) => q !== m && !q.dead && !['fly', 'bolt', 'roll', 'asleep', 'reach'].includes(q.st) && q.X > m.X && q.X - m.X < half(q) + half(m) + 1); if (o) { bowled(z, m, o); break; } } if (m.shoved > 34) { m.shoved = 0; m.st = 'run'; S.mode = 'walk'; carry(z, m); } break;
      }
      case 'guard': {    // the good one: he keeps his distance and lets you come
        m.dir = Math.sign(d) || m.dir; if (gap > 5) step(z, m, m.dir * V[8] * dt); if (m.t > 0.7 && gap < 9 && free) swing(z, m, 10, 'medium'); break;
      }
      case 'up': break;   // his sword is over his head: the mark lands it (swing)
      case 'cut': if (m.t > 0.3) { m.st = 'open'; m.t = 0; } break;
      case 'open': if (m.t > (m.k === 8 ? 1.3 : 1.1)) { m.st = m.k === 8 ? 'guard' : 'fight'; m.t = 0; } break;
      case 'sit': if (m.t > 1.2) { m.st = 'fight'; m.t = 0; m.atkT = 1.4; } break;
      case 'down': if (m.t > 1.3) { m.st = gap < 5 ? 'fight' : 'run'; m.t = 0; } break;
      case 'fly': {
        const q = m.arc, k = Math.min(1, m.t / q.t); m.X = q.x0 + (q.x1 - q.x0) * k; m.e = Math.max(LW.top(z, m.X), q.e0 + (LW.top(z, q.x1) - q.e0) * k + q.h * 4 * k * (1 - k)); if (k >= 1) q.end(m); break;
      }
      case 'roll': {     // the wide one: down whichever way the ground goes
        const g = LW.top(z, m.X), s = LW.top(z, m.X + 2) - LW.top(z, m.X - 2); m.vr = G.clamp((m.vr == null ? -20 : m.vr) - s * 26 * dt, -34, 34); step(z, m, m.vr * dt); m.e = g;
        if (Math.abs(S.x - m.X) < 4 && S.e - m.e < 2.5 && free && !m.hitYou) { m.hitYou = true; hurt(z, m, 'light'); thrown(z, Math.sign(m.vr), 14, 16); }
        for (const o of S.men) if (o !== m && !o.dead && o.st === 'run' && Math.abs(o.X - m.X) < 5) fall(z, o, 'The wide one rolls into the next knight and knocks him over like a skittle.');
        if (m.t > 2.1 || m.X < L.THORN + 3 || m.X > L.WALL - 5) { m.rolled = true; fall(z, m); } break;
      }
      case 'reach': {    // the young one tries the window. This is how you find out
        if (m.t > 0.9 && m.t < 2.4) m.hop = Math.abs(Math.sin((m.t - 0.9) * 4.2)) * 5; else m.hop = 0; if (m.t > 2.6) { m.st = 'run'; m.t = 0; } break;
      }
      case 'bolt': step(z, m, m.dir * 40 * dt); if (m.X < 4 || m.X > L.WALL - 4) { m.st = 'gone'; z.remove(m); } break;
      case 'asleep': { const b = S.men.find((o) => o.sleeper === m && !o.dead && o.st !== 'gone'); if (!b || Math.abs(b.X - m.X) > 34) wake(z, m, b ? b.dir : -1); break; }   // the man who minded about him has gone
    }
    if (m.dead || m.st === 'gone') return; pose(z, m);
  }
  function step(z, m, dx) { m.X = G.clamp(m.X + dx, 2, L.WALL - 3); const g = LW.top(z, m.X); m.e += G.clamp(g - m.e, -0.9, 0.9); m.ran = (m.ran || 0) + Math.abs(dx); }
  // his drawing: which pose, which way, how much of him is out of the heap
  function pose(z, m) {
    const S = z.S; m.layer = low(m) ? 2 : m.st === 'fight' || m.st === 'up' || m.st === 'cut' ? 5 : 4; m.x = Math.round(m.X); m.y = L.GY - 1 - Math.round(m.e + (m.hop || 0)); if (m.hitting > 0) m.hitting -= 1 / 60;
    if (m.k === 9) return; const a = ART[m.k], side = m.dir < 0 ? 'l' : 'r';
    const p = m.st === 'up' && a.up ? 'up' : (m.st === 'cut' || m.hitting > 0) && a.cut ? 'cut' : m.st === 'open' && a.open ? 'open' : m.st === 'roll' ? 'roll' : m.st === 'bolt' ? 'bare' : m.st === 'reach' && a.reach ? 'reach' : m.st === 'asleep' ? 'lie' : 'run';
    const set = a[p][side], still = ['fight', 'wind', 'guard', 'up', 'open', 'sit'].includes(m.st), n = p === 'roll' ? Math.floor(m.t * 9) % 2 : still ? 0 : Math.floor((m.ran || 0) / 5) % set.length; let rows = set[n % set.length];
    if (m.st === 'down') rows = LIE[side]; if (m.st === 'fly') rows = Math.floor(m.t * 8) % 2 ? LIE[side] : set[0];
    if (m.out > 0) { const show = Math.max(1, Math.ceil(rows.length * (1 - m.out / 0.7))); rows = rows.slice(0, show); }
    m.sprite = rows; m.spriteAnchor = { x: rows[0].length >> 1, y: rows.length - 1 }; void S;
  }
  const LIE = { l: pad([raw`  __,____ __`, raw`(=_)#####)__)`]), r: flip([raw`  __,____ __`, raw`(=_)#####)__)`]) };

  // ---------------------------------------------------------------- when you meet
  function meet(z, m) {
    const S = z.S, up = S.e - LW.top(z, S.x);
    if (G.buff('ward')) { G.removeBuff('ward'); CA.fx.ward(z, S); W.log('The knight runs into your ring of fireflies and stops with a CLONK.', 'c-water'); const behind = near(S, (o) => o !== m && o.st === 'run' && (o.X - m.X) * -m.dir > 0 && Math.abs(o.X - m.X) < 34)[0]; fall(z, m); if (behind) flyOver(z, behind, S.x + m.dir * 14); return; }
    switch (m.k) {
      case 0: if (up > 1.4) { flyOver(z, m, m.X + m.dir * 16, 'His lance sticks in the grass, and he goes flying over the top of it.'); return; } return carry(z, m);
      case 1: if (S.lean) { m.st = 'shoved'; m.shoved = 0; m.t = 0; W.logOnce('tw:shove', 'You put your shoulder against his shield and push.', 'c-acc'); return; } return carry(z, m);
      case 2: m.st = 'fight'; m.atkT = 1.5; m.t = 0; return;       // you're inside the swing
      case 3: if (S.lean) { m.st = 'fight'; m.t = 0; return; } return carry(z, m);
      case 4: if (up > 3.4) { unhorse(z, m, false); return; } return carry(z, m, 'medium');
      case 5: if (up > 1 || S.dig || Math.abs(S.vx) < 3) { m.passed = true; W.logOnce('tw:young', 'He runs straight past you with his eyes shut.', 'muted'); step(z, m, m.dir * 6); return; } m.st = 'sit'; m.t = 0; S.sit = 0.9; CA.fx.bump(z, S, m); W.logOnce('tw:young2', '"Sorry," he says, from the grass.', 'muted'); return;
      case 8: m.st = 'guard'; m.t = 0; return;
      default: m.st = 'fight'; m.t = 0; m.atkT = 0.8; S.vx = 0;
    }
  }
  function carry(z, m, how) { const S = z.S; if (up(S, z) > 5) { m.passed = true; return; } S.mode = 'carried'; S.by = m; S.air = false; m.st = 'carry'; m.t = 0; m.left = L.carry * (m.k === 4 ? 1.35 : 1); hurt(z, m, how || 'chip'); CA.fx.crash(z, S, m); if ((z.data.carried = (z.data.carried || 0) + 1) <= 2) W.log('He runs straight into you and carries you along with him.', 'c-bad'); }
  const up = (S, z) => S.e - LW.top(z, S.x);
  function drop(z, m) { const S = z.S; if (S.mode === 'carried' && S.by === m) thrown(z, m.dir, 12, 13); }
  // a man goes through the air and comes down as armour
  function flyOver(z, m, x1, line) { m.st = 'fly'; m.t = 0; m.arc = { x0: m.X, x1: G.clamp(x1, L.THORN + 4, L.WALL - 5), e0: m.e, h: 7, t: 0.65, end: (o) => fall(z, o) }; if (line) W.logOnce('tw:' + line, line, 'c-good'); }
  function bowled(z, a, b) { flyOver(z, b, a.X - 10, 'He goes flying over the shield and the man behind it.'); fall(z, a); }
  function unhorse(z, m, shied) {
    const S = z.S, b = z.spawn({ kind: 'enemy', enemy: 'twknight', id: 'twhorse-' + Math.round(z.t * 100), name: 'the horse', x: Math.round(m.X), y: L.GY - 1, hp: 9999, maxHp: 9999, spriteAlways: true, spriteWhole: true, solid: false, spriteBg: '#241c1c', spriteColor: () => HORSE, onDamage: () => 0 });
    Object.assign(b, { k: 4, dir: shied ? 1 : m.dir, st: 'bolt', t: 0, e: m.e, wide: 7, X: m.X }); S.men.push(b);
    m.k = 2; m.asRider = true; const x1 = m.X + m.dir * (shied ? 14 : -6); m.st = 'fly'; m.t = 0; m.arc = { x0: m.X, x1, e0: m.e + 3, h: 6, t: 0.7, end: (o) => { o.k = 4; fall(z, o); } };
    W.logOnce('tw:horse' + shied, shied ? 'The horse stops at the heap of armour, and the rider goes over its head.' : 'You jump over the horse\'s ears and knock the rider off on your way past.', 'c-good');
  }
  // a big swing: marked on the grass, and it lands where it was marked
  function swing(z, m, reach, how) {
    const S = z.S, dir = m.dir, cells = []; m.st = 'up'; m.t = 0; const x0 = Math.round(m.X + dir * 2);
    for (let i = 2; i <= reach + 3; i++) { const x = x0 + dir * i, g = L.GY - LW.top(z, x); for (let y = g - 3; y < g; y++) cells.push({ x, y }); }
    z.telegraph(cells, A.MARK, () => {
      if (m.dead || m.st !== 'up') return; m.st = 'cut'; m.t = 0; CA.fx.cut(z, S, m, cells); const d = (S.x - x0) * dir;
      if (d >= 1 && d <= reach + 3.5 && S.e - LW.top(z, S.x) < 5 && S.mode === 'walk' && !(Math.abs(S.x - m.X) < half(m) + 2)) { if (hurt(z, m, how) > 0) { thrown(z, dir, 26, 15); } }
    }, how === 'heavy' ? '#ff6a4a' : '#ffc860');
  }

  // ---------------------------------------------------------------- when he is struck
  function struck(z, m, n, opts) {
    if (['fly', 'roll', 'asleep', 'reach', 'gone'].includes(m.st)) return 0;
    const sp = opts.src === 'spell' || opts.src === 'wand' || (!opts.src && opts.at);
    if (m.k === 1 && opts.src === 'melee' && m.st !== 'open' && m.st !== 'down' && m.st !== 'wind') { z.float(m.x, m.y - 5, 'tonk', '#9ad1ff', 0.5); return 0; }
    if (m.k === 8 && ['guard', 'up', 'run'].includes(m.st)) { z.float(m.x, m.y - 5, 'ting', '#9ad1ff', 0.5); return 0; }
    if (m.st === 'run' && opts.src !== 'melee' && m.k !== 9) { m.st = 'down'; m.t = 0; W.logOnce('tw:trip', 'He was watching the spark instead of his feet, and he falls over.', 'c-good'); }   // a runner is easily tripped
    void sp; if (m.hp - n > 0) return n;
    m.hitT = 0.14; z.float(m.x, m.y - 5, opts.crit ? n + '!' : n, '#f4d35e', 0.55); G.emit('enemyHurt', m, n, opts, z);
    if (m.k === 6) { bearers(z, m); return 0; } if (m.k === 3 && !m.rolled) { drop(z, m); m.st = 'roll'; m.t = 0; m.vr = null; m.hitYou = false; m.solid = false; W.logOnce('tw:roll', 'The wide one falls over and starts to roll.', 'c-acc'); return 0; }
    fall(z, m); return 0;
  }
  function dazzled(z, m) { if (m.st !== 'run' || m.k === 9 || m.k === 5) return 'seen'; m.st = 'down'; m.t = 0; return 'dazed'; }
  // the front bearer goes down, the sleeper is dropped, the second one minds about it
  function bearers(z, m) {
    const x = m.X, d = m.dir; rec(z, 6); leave(z, x + d * 6, 1); z.remove(m); m.dead = true;
    const s = spawnMan(z, 8, x, d); s.st = 'asleep'; s.t = 0; s.solid = false; pose(z, s); const b = spawnMan(z, 7, x - d * 9, d); b.st = 'fight'; b.sleeper = s; W.log('They drop the man they were carrying, and he turns over in his sleep.', 'muted');
  }
  const rec = (z, k) => { const r = z.data.men[k]; if (r) r.falls++; };
  function leave(z, x, share = 1) { z.S.grains.push({ x, n: Math.round(L.pile * share), t: 0 }); }
  function fall(z, m, line) {
    if (m.dead) return; const S = z.S; m.dead = true; z.remove(m); if (line) W.logOnce('tw:' + line, line, 'c-good'); drop(z, m);
    if (m.k === 9) { S.lying.push(Math.round(m.X)); S.wait = 1.4; return; }
    rec(z, m.k); leave(z, m.X); CA.fx.apart(z, S, m); G.addCount('kills.twknight'); S.fell = (S.fell || 0) + 1; console.log('[castle]', ART[m.k].id, 'down at', Math.round(m.X), 'time', z.data.men[m.k].falls);
    if (m.sleeper && !m.sleeper.dead) wake(z, m.sleeper, m.dir);
    S.wait = Math.min(S.wait, 1.2);
  }
  LW.fall = fall;
  function wake(z, s, dir) { if (s.dead || s.st !== 'asleep') return; s.st = 'wind'; s.t = 0; s.solid = true; s.dir = dir; W.log('The man they were carrying sits up, looks at the two empty suits of armour, and gets to his feet.', 'c-bad'); }
  // the armour comes down piece by piece and finds its place
  function pour(z, dt) { const S = z.S; for (const g of S.grains) { g.t -= dt; while (g.n > 0 && g.t <= 0) { g.n--; g.t += 0.028; settle(S.H, g.x + G.rand(-3, 3)); } } S.grains = S.grains.filter((g) => g.n > 0); }

  // ================================================================ the star
  function star(z, dt) {
    const S = z.S; if (S.wash > 0) return;
    if (!S.star) { S.starT -= dt; if (S.starT <= 0 && S.x > 60 && !S.back) { S.star = { x: CA.STARAT.x, y: CA.STARAT.y, t: 0 }; S.starT = L.star.every; console.log('[castle] the star is out'); } return; }
    const s = S.star, tx = S.x, ty = L.GY - 1 - S.e; s.t += dt;
    if (s.home) { s.x += (CA.STARAT.x - s.x) * dt * 1.6; s.y += (CA.STARAT.y - s.y) * dt * 1.6; if (s.y < CA.STARAT.y + 2) S.star = null; return; }
    if (S.mode === 'star') return; const dx = tx - s.x, dy = (ty - s.y) * W.CELL_ASPECT, l = Math.hypot(dx, dy) || 1; s.x += dx / l * L.star.v * dt; s.y += dy / l * L.star.v * dt / W.CELL_ASPECT;
    const m = near(S, (o) => ['run', 'fight', 'wind', 'guard', 'open', 'carry'].includes(o.st) && Math.abs(o.X - s.x) < half(o) + 2 && Math.abs(L.GY - 3 - o.e - s.y) < 4)[0];
    if (m && m.k !== 6) { drop(z, m); m.st = 'fly'; m.t = 0; m.arc = { x0: m.X, x1: L.THORN + 5, e0: m.e, h: 16, t: 1.8, end: (o) => { o.st = 'run'; o.dir = 1; o.passed = false; } }; W.log('The star touches the knight instead of you, and he floats all the way back to the thorns.', 'c-good'); s.home = true; return; }
    if (l < 4 && S.mode !== 'in') {
      if (G.buff('ward')) { G.removeBuff('ward'); CA.fx.ward(z, S); s.home = true; W.log('The star bumps into your ring of fireflies and drifts back the way it came.', 'c-water'); return; }
      for (const o of S.men) if (o.st === 'carry') { o.st = 'wind'; o.t = 0; } S.mode = 'star'; S.lift = { x: S.x, to: Math.max(L.START, S.x - L.star.back), e: S.e, t: 0 }; W.log('The star touches you, picks you up and floats you back along the lawn.', 'c-bad'); console.log('[castle] the star has you');
    }
  }
  function lifted(z, dt) { const S = z.S, q = S.lift; q.t += dt; const k = Math.min(1, q.t / L.star.lift), s = k * k * (3 - 2 * k); S.x = q.x + (q.to - q.x) * s; S.e = Math.max(LW.top(z, S.x), q.e * (1 - s) + 26 * 4 * s * (1 - s) * 0.7); if (S.star) { S.star.x = S.x; S.star.y = L.GY - 2 - S.e; } if (k >= 1) { S.mode = 'walk'; S.vx = 0; S.e = LW.top(z, S.x); if (S.star) S.star.home = true; } }

  // ================================================================ the lawn after seven
  // Nobody runs. The youngest is sorting the armour into piles, the horse is about, and the fireflies in the grass get up as you
  // pass. Jump on to the horse and it goes twice as fast as you can and jumps twice as far; hold down and you're off it. Clement
  // comes up with his roller once he has been told (castle-set.js, want castleclement).
  const PILES = [[-9, '(=_)', '#e6eaf8'], [-16, '[##]', '#9aa6d8'], [-23, '|<>|', '#6aa8e8'], [-30, '<==+', '#ffffff'], [-37, '_/_/', '#c8a878']], NIGHTRUN = 2.1;
  const SORTS = ['"This is a left one," says the young knight, holding up a gauntlet. "They\'ve all been left ones so far."', '"This one\'s mine," says the young knight, "and so are the next six."', '"They want it all sorted by morning," says the young knight. "I haven\'t seen a morning for ages."', '"I\'m keeping my eyes open for this bit," says the young knight.', '"I found one with a name written inside," says the young knight, "but it only says SIR."'];
  function nightIn(z) {
    const S = z.S, H = S.H; let edge = L.WALL - 2; while (edge > 230 && H[edge - 1] > 0) edge--; while (edge > 230 && H.slice(edge - 12, edge).some((h) => h > 1)) edge--;
    S.nt = { edge: G.clamp(edge, 240, L.WALL - 10), hx: z.data.horse == null ? 180 : z.data.horse, hd: -1, ran: 0, cx: 120, cd: 1, sort: 0, lift: new Float32Array(90), said: 0 }; S.draw = nightDraw;
  }
  function riding(z, dt) {
    const S = z.S, N = S.nt, down = W.held.has('s') || W.held.has('arrowdown'), d = S.x - N.hx;
    if (S.ride) { N.hx = S.x; N.hd = S.dir; N.ran += Math.abs(S.vx) * dt; z.data.horse = Math.round(S.x); if (down && !S.air) { S.ride = false; S.air = true; S.vy = 14; S.vx = 0; N.off = z.t; W.logOnce('tw:off', 'You slide off, and the horse puts its head down to eat the grass.', 'muted'); return; }
      if (!S.air && Math.abs(S.vx) > 20 && Math.floor(N.ran / 6) !== N.step) { N.step = Math.floor(N.ran / 6); W.fx.bits(z, S.x - S.dir * 6, L.GY - 1 - S.e, { n: 4, glyphs: '.,\'', colors: ['#7aa860', '#506a40'], speed: 14, life: 0.4, up: 4 }); } return; }
    if (S.air && S.vy < 6 && Math.abs(d) < 7 && S.e - LW.top(z, S.x) > 1 && z.t - (N.off || -9) > 1.2) { S.ride = true; S.x = N.hx; S.vy = Math.min(S.vy, 0); W.fx.bits(z, S.x, L.GY - 4, { n: 8, glyphs: '\'.', colors: ['#d8a878', '#fff0c0'], speed: 14, life: 0.4 }); W.logOnce('tw:ride', 'The horse is used to people landing on it, and it sets off.', 'c-good'); console.log('[castle] up on the horse'); return; }
    if (Math.abs(d) < 12) W.logOnce('tw:horse3', 'The horse looks round at you, and then at its own back.', 'muted');
  }
  function nightFrame(z, dt) {
    const S = z.S, N = S.nt; riding(z, dt); N.cx += N.cd * 6 * dt; if (N.cx > Math.min(230, N.edge - 50) || N.cx < 40) N.cd = -N.cd;
    N.sort += dt; const near2 = Math.abs(S.x - sorter(N).x) < 9; if (near2 && !N.told) { N.told = true; const k = z.data.said = ((z.data.said || 0) % SORTS.length) + 1; W.log(SORTS[k - 1], 'c-acc'); } if (Math.abs(S.x - sorter(N).x) > 40) N.told = false;
    if (G.wants.met('castleclement') && Math.abs(S.x - N.cx) < 8) W.logOnce('tw:roller', '"Would you mind keeping off the light stripes?" says Clement. "I\'ve only just done those."', 'c-acc');
    for (let i = 0; i < 90; i++) { const x = fly(i).x, want = Math.abs(x - S.x) < 9 + Math.abs(S.vx) * 0.12 ? 1 : 0; N.lift[i] += (want - N.lift[i]) * Math.min(1, dt * (want ? 6 : 0.7)); }
  }
  // one trip: to the heap, a piece up on his head, and over to the pile it belongs on
  function sorter(N) { const n = Math.floor(N.sort / 7), u = (N.sort % 7) / 7, p = PILES[n % PILES.length], to = N.edge + p[0] - 4, at = N.edge - 3; return u < 0.35 ? { x: to + (at - to) * u / 0.35, d: 1, go: true } : u < 0.45 ? { x: at, d: 1 } : u < 0.85 ? { x: at + (to - at) * (u - 0.45) / 0.4, d: -1, go: true, has: p } : { x: to, d: 1, has: u < 0.9 ? p : null }; }
  const fly = (i) => ({ x: L.THORN + 6 + W.fx.hash(i, 1, 7) * (L.WALL - L.THORN - 12), y: W.fx.hash(i, 2, 7) });
  function nightDraw(pen, S, z) {
    const N = S.nt, t = z.t, GY = L.GY, c = W.rgb, put = (rows, x, y, colour, back) => rows.forEach((r, j) => { const a = r.search(/\S/), b = r.trimEnd().length; if (a >= 0) for (let i = a; i < b; i++) pen.put(x + i, y - rows.length + 1 + j, r[i], c(colour(r[i], i, j)), back && c(back(r[i], i, j))); });
    for (let i = 0; i < 90; i++) { const f = fly(i), up = N.lift[i], x = f.x + Math.sin(t * 1.3 + i) * (0.4 + 5 * up), y = GY + 0.4 + f.y * 3.4 - up * (5 + 9 * f.y) - Math.abs(Math.sin(t * 2.1 + i * 1.7)) * 2 * up, k = 0.35 + 0.3 * Math.sin(t * 1.7 + i * 2.3) + 0.5 * up; if (k > 0.12) pen.put(x, y, up > 0.4 ? '•' : '∙', [255, 226, 140].map((v) => v * Math.min(1, k + 0.2))); }
    // the piles: as many as he has had time for since it struck seven
    const n = Math.min(45, 10 + Math.floor(CA.since() / 40)); for (let q = 0; q < n; q++) { const p = PILES[q % 5], h = Math.floor(q / 5), g = G.realm.lawn.top(z, N.edge + p[0]); put([p[1]], N.edge + p[0] - 2 + (h % 2 ? 0 : 0), GY - 1 - g - h, () => p[2], () => '#262a44'); }
    const m = sorter(N), art = ART[5].run[m.d < 0 ? 'l' : 'r'], rows = art[m.go ? Math.floor(t * 6) % art.length : 0], x0 = Math.round(m.x) - 3; put(rows, x0, GY - 1, (g, i, j) => LW.tint(5, g, i, j, 0), () => '#4a3626'); if (m.has) put([m.has[1]], x0 + 1, GY - 1 - rows.length, () => m.has[2], () => '#262a44');
    if (G.wants.met('castleclement')) { const X = Math.round(N.cx), d = N.cd; for (let i = 0; i < 26; i++) pen.put(X - d * (9 + i), GY, '\'', [170, 220, 130].map((v) => v * (1 - i / 30)), [48, 92, 58].map((v) => v * (1 - i / 60))); put(d > 0 ? [' _=_      ', ' (_)  .-. ', '/|#|-(   )', ' / \\  \'-\' '] : ['      _=_ ', ' .-.  (_) ', '(   )-|#|\\', ' \'-\'  / \\ '], X - 5, GY - 1, (g, i) => ((d > 0 ? i > 5 : i < 5) ? '#c8c8d8' : g === '#' ? '#8a6a48' : '#a8d098'), () => '#1c2430'); }
    // the horse: under you, or with its head down
    const hd = N.hd < 0 ? 'l' : 'r', set = ART[4].bare[hd], going = S.ride && Math.abs(S.vx) > 2, hr = set[going ? Math.floor(N.ran / 5) % set.length : 0], graze = !S.ride && Math.sin(t * 0.5) > -0.2, bob = going ? Math.floor(N.ran / 5) % 2 : 0, e = S.ride ? S.e : G.realm.lawn.top(z, N.hx), GR = { l: ['      _________   ', '   _/ ,--,    \\~~', ' _/ /\\________ |~ ', '/o /  /\\    /\\    ', '\\_/ _/  \\_ /  \\_  '] }; GR.r = flip(GR.l);
    const pic = graze ? GR[hd] : hr; put(pic, Math.round(N.hx) - (pic[0].length >> 1), GY - 1 - Math.round(e) - bob, () => HORSE, () => '#3a261a');
  }
})();
