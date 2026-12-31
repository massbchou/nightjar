// The dark forest's creatures (62 part 1, 70): how each one looks in each of its poses, and who they are.
// First how they look, then (from "WHAT THEY DO") how they get about, the bands that come for you one at a time, the theft, the
// hollow, the wolf and the druids. The king spider and the old wolf Hang are in forest-boss.js.
// THE RULE OF THIS WOOD FOR DRAWINGS: stand outside the candle's round and look at it, and whatever crosses the lit ground is
// drawn black (shade()). Inside the round with it, you see its own colours. Eyes are never black: they are what you see first.
// G.realm.kobold: a kobold's poses and colours, for the stronghold's own kobolds (hold-life.js).
(function () {
  const W = G.world, RL = G.realm;
  const T = {   // sizes and paces in columns and seconds; the rest of the numbers come from REALM_ANCHORS
    kobold: { run: 16, wary: 10, dash: 28, lift: 0.5, nip: 0.5, chew: 22 },
    wolf: { trot: 24, crouch: 0.7, leap: 24, air: 0.2, blind: 4, down: 1, stay: 38 }, druid: { gather: 0.8, bolt: 17, every: 3.4, bramble: [5, 3], stays: 60, sees: 40 },
    // first theft: how long the round has stood; they keep about `gap` columns ahead of you; seconds of nothing at all, and of the ground coming back
    theft: { after: 3.6, run: [17, 35], gap: 24, black: 1.8, back: 1.6 },
    // seconds with nobody about before the next band: with the candle standing, and with it in your hand
    quiet: { first: 7, down: [16, 26], held: [10, 16] },
    recall: 1.9,   // how much brighter you remember the ground while the candle is in your hand
  };
  const BLACK = '#050407', still = () => {};
  // are you outside the round, looking in at something the candle is behind?
  const shade = (e) => { const z = W.zone, c = z && z.def.candle && RL.candle.where(z); return !!c && !c.held && !RL.candle.lit(z, z.player.x, z.player.y) && RL.candle.lit(z, e.x, e.y); };
  // every creature's colours go through here. From outside the round it is a black shape: its body (`solid`) filled in, its ears,
  // legs and tail as black strokes on the lit ground. `eyes` keep their colour
  const dark = (color, eyes) => (ch, i, j, e) => (shade(e) && !eyes.includes(ch) ? BLACK : color(ch, i, j, e));
  const body = (solid) => (ch, i, j, e) => ((typeof solid === 'function' ? solid(ch, i, j) : solid.includes(ch)) && shade(e) ? BLACK : null);
  const paint = (map, eyes, eye) => dark((ch) => (eyes.includes(ch) ? eye : map[ch] || null), eyes);
  const mirror = (rows) => rows.map((r) => [...r].reverse().map((c) => ({ '/': '\\', '\\': '/', '(': ')', ')': '(', '<': '>', '>': '<', '{': '}', '}': '{' }[c] || c)).join(''));
  const both = (rows) => ({ r: rows, l: mirror(rows) });

  // ---------------------------------------------------------------- kobolds: ears wider than the rest of them
  const KOB = {
    stand: ['<ö>', '/"\\'], runA: ['<ö>', '/">'], runB: ['<ö>', '<"\\'], sit: ['<ö>', '(_)'], bun: ['<ö>', '(o)'], lift: ['\\ö/', '/"\\'],   // lift: arms up, the candle over their heads
    hat: [' ^ ', '<ö>', '/"\\'], pale: ['(ö)', '(_)'],
  };
  const KC = { '<': '#b88a5a', '>': '#b88a5a', '/': '#8a6844', '\\': '#8a6844', '"': '#7a5838', '(': '#8a6844', ')': '#8a6844', _: '#7a5838', o: '#e8c078', '^': '#e8e8f0' };
  const kobColor = paint(KC, 'ö', '#ffd84a'), paleColor = paint({ '(': '#ece8e0', ')': '#ece8e0', _: '#d8d4cc' }, 'ö', '#ff9a9a');
  const kobBody = body('ö"_o');
  RL.kobold = { poses: KOB, spriteBg: kobBody, color: '#a87c50', spriteColor: kobColor, anchor: { x: 1, y: 1 } };
  const kob = (id, o) => G.registerEnemy(Object.assign({ id, dayOk: true, spriteWhole: true, spriteOnly: true, name: 'kobold', glyph: 'k', color: '#a87c50', hp: RL.T.hp('forest', 'light'), atk: RL.T.raw('forest', 'light'), def: 0, speed: 1, sight: 40, drops: {}, sprite: KOB.stand, spriteAnchor: { x: 1, y: 1 }, footprint: true, spriteColor: kobColor, spriteBg: kobBody, ai: still,
    desc: 'A kobold. It comes up to your knee, and half of that is ears. It can\'t take its eyes off your candle.' }, o || {}));
  kob('twkobold');
  kob('twkoboldhat', { name: 'the one in the paper hat', sprite: KOB.hat, spriteAnchor: { x: 1, y: 2 }, desc: 'A kobold in a hat folded out of an old letter. The others all wait for it to sit down before they do.' });
  kob('twkoboldpale', { name: 'pale kobold', color: '#ece8e0', hp: RL.T.hp('forest', 'medium'), sprite: KOB.pale, spriteColor: paleColor, desc: 'A fat white kobold that doesn\'t like your candle at all.' });

  // ---------------------------------------------------------------- the mist wolf: solid at the head, and less so further back
  const WOLF = {
    walkA: both(['~ ~___/\'^', '~(;:~;:°>', ' //~ ~\\\\ ']), walkB: both([' ~~___/\'^', '~(;:~;:°>', ' \\\\~ ~// ']), crouch: both(['         ', '~~____/\'^', ' (/_~_(°>']), leap: both(['   ____/^', '~~(;:;:°>', '~//   -- ']), bite: both(['~ ~___/^^', '~(;:~;°=<', ' //~ ~\\\\ ']),
  };
  const drift = ['#6a707e', '#4c515e', '#2c2f38'];
  const wolfColor = dark((ch, i, j, e) => { if (ch === '°') return '#e8f4ff'; if (ch === '~') return drift[Math.floor((W.zone.t || 0) * 3 + i * 1.7 + j) % 3]; const k = (e.left ? 8 - i : i) / 8; return k > 0.6 ? '#c4cad6' : k > 0.3 ? '#9aa0ae' : '#737987'; }, '°');
  G.registerEnemy({ id: 'twmistwolf', dayOk: true, spriteWhole: true, spriteOnly: true, name: 'mist wolf', glyph: 'w', color: '#aab0be', hp: RL.T.hp('forest', 'medium'), atk: RL.T.raw('forest', 'medium'), def: 0, speed: 1, sight: 60, drops: {}, sprite: WOLF.walkA.r, spriteAnchor: { x: 4, y: 1 }, footprint: true, spriteColor: wolfColor, spriteBg: body((ch, i, j) => (j === 1 && i > 0 && i < 8) || (j === 0 && '_/\\\''.includes(ch))), ai: still,
    desc: 'A grey wolf made partly of mist, and blurry at the edges. It walks round the light and won\'t come in.' });

  // ---------------------------------------------------------------- the druid: bones, moss and a sickle
  const DRUID = { stand: [' \\Y/ ', ' (:) ', '/{#}?', ' {=}|', ' /^\\|'], gather: ['*\\Y/ ', '\\(:)?', ' {#}|', ' {=} ', ' /^\\ '], tree: ['  Y  ', ' \\|/ ', '\\_|_/', '  |  ', ' /|\\ '] };
  const druidColor = paint({ Y: '#d8d0b8', '\\': '#cfc7ae', '/': '#cfc7ae', '(': '#e4dcc4', ')': '#e4dcc4', '{': '#5f7a3e', '}': '#5f7a3e', '#': '#7a9a4a', '=': '#6c8a42', '^': '#4e6434', '?': '#b8c0cc', '|': '#8a6a44' }, ':*', '#8cff6a');
  G.registerEnemy({ id: 'twdruid', dayOk: true, spriteWhole: true, spriteOnly: true, name: 'bone druid', glyph: 'd', color: '#cfc7ae', hp: RL.T.hp('forest', 'medium'), atk: RL.T.raw('forest', 'medium'), def: 0, speed: 1, sight: 60, drops: {}, sprite: DRUID.stand, spriteAnchor: { x: 2, y: 4 }, footprint: true, spriteColor: druidColor, spriteBg: body('(:){}#=^'), ai: still,
    desc: 'A skeleton tied together with moss. It has been gardening, and there\'s earth under its fingernails.' });

  // ---------------------------------------------------------------- the king spider, and the one who drives her
  const LEGS_A = [
    '  _           _  ',
    ' / \\  .---.  / \\ ',
    '/ _ \\(;:;:;)/ _ \\',
    ' / \\_):;:;:(_/ \\ ',
    '/   _(oOoOo)_   \\',
    '   /  \\v_v/  \\   ',
    '  /           \\  '], LEGS_B = [
    '   _         _   ',
    '  / \\ .---. / \\  ',
    ' /_  (;:;:;)  _\\ ',
    '/  \\_):;:;:(_/  \\',
    '    _(oOoOo)_    ',
    ' __/  \\v_v/  \\__ ',
    '/               \\'], LEGS_UP = [
    ' \\ \\         / / ',
    '  \\ \\ .---. / /  ',
    '   \\_(oOoOo)_/   ',
    '     (;\\v_v/;)    ',
    '   _/):;:;:(\\_   ',
    '  / _/     \\_ \\  ',
    ' / /         \\ \\ '];
  const ride = (rows, up) => rows.map((r, j) => { const p = up ? ['       ö /       '] : ['       ö         ']; const o = j === 0 ? p[0] : j === 1 ? (up ? '       #/        ' : '       #--       ') : ''; return [...r].map((c, i) => (o[i] && o[i] !== ' ' ? o[i] : c)).join(''); });
  const SPIDER = { a: ride(LEGS_A), b: ride(LEGS_B), stop: ride(LEGS_A, true), aloneA: LEGS_A, aloneB: LEGS_B, up: LEGS_UP.map((r) => (r + '  ').slice(0, 17)) };
  const spiderColor = dark((ch, i, j, e) => (ch === 'o' || ch === 'O' ? '#ff5a3a' : ch === 'ö' ? '#c8ffb0' : ch === '#' ? '#6a9a4a' : j < 2 && ((ch === '-' && i > 7 && i < 10 && j === 1 && e.rider) || (ch === '/' && i > 7 && i < 10)) ? '#d8b070' : i > 4 && i < 12 ? '#a07a94' : '#7c5e78'), 'oOö');
  G.registerEnemy({ id: 'twkingspider', dayOk: true, spriteWhole: true, spriteOnly: true, name: 'king spider', glyph: 'S', color: '#8a6a84', hp: RL.T.hp('forest', 'heavy') * 2, atk: RL.T.raw('forest', 'heavy'), def: 0, speed: 1, sight: 70, drops: {}, sprite: SPIDER.a, spriteAnchor: { x: 8, y: 4 }, footprint: true, footprintBox: true, spriteColor: spiderColor, spriteBg: body(';:()oOvö#'), ai: still,
    desc: 'A spider as wide as the lane she\'s standing in. There\'s a saddle on her back, and a small rider steering her with a stick.' });

  // the old wolf of the black heart. Always black: you only ever know it by the lights it walks in front of
  const HANG = both([
    '                 _/^\\_ ',
    '   _____________/     \\__',
    ' _/                    __>',
    '/ /|                __/   ',
    '  | \\  /----------\\ \\     ',
    '  /_/ /_/         /_/ /_/ ']);
  G.registerEnemy({ id: 'twhang', dayOk: true, spriteAlways: false, name: 'something', glyph: ' ', color: BLACK, hp: 3, atk: RL.T.raw('forest', 'heavy'), def: 0, speed: 1, sight: 90, drops: {}, sprite: HANG.r, spriteAnchor: { x: 12, y: 3 }, footprint: true, spriteColor: () => BLACK, spriteBg: '#020203', ai: still,
    desc: 'You can\'t see anything there.' });

  // ================================================================ WHAT THEY DO
  const A = W.CELL_ASPECT, DW = G.darkwood, AT = DW.AT, fx = W.fx, log = (...a) => console.log('[forest]', ...a);
  const rnd = ([a, b]) => a + Math.random() * (b - a), hyp = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * A);   // hyp: in columns
  const cand = (z) => RL.candle.where(z), mem = () => { const m = G.zoneData('tw_dark'); if (!m.shafts) Object.assign(m, { shafts: [], fruit: {}, downs: 0 }); return m; };
  // this visit's own state: the band that's about, bolts in the air, bramble grown, how blind and how dark, the hollow's crowd
  const st = (z) => z.dw || (z.dw = { quiet: T.quiet.first, band: null, bolts: [], grown: [], later: [], epoch: 0, dark: 0, blind: 0, fields: new Map(), roomFor: {} });
  // a shaft of evening or a lit round lantern: nothing of the dark goes into it
  const safeAt = (z, x, y) => mem().shafts.some(([a, b]) => hyp({ x: a, y: b }, { x, y }) < 13) || z.entities.some((e) => e.kind === 'twround' && e.isLit && hyp(e, { x, y }) < 11);
  const stands = (z) => { const c = cand(z); return !!c && !c.held && !(c.ride && c.ride.carried); }, youLit = (z) => stands(z) && RL.candle.lit(z, z.player.x, z.player.y);
  const foe = (z, enemy, x, y, o) => z.spawn(Object.assign({ kind: 'enemy', enemy, x, y, id: enemy + '-' + (z.dwN = (z.dwN || 0) + 1), scaled: false, footprint: true, drops: { fireflies: RL.ffBase('forest', 'creature') } }, o || {}));

  // ---------------------------------------------------------------- getting about
  // Boxes [left, right, up, down] round a creature's cell that have to be clear of walls for it to stand there
  const BOXES = { kob: [1, 1, 0, 0], wolf: [3, 3, 0, 1], druid: [1, 1, 0, 0], spider: [5, 5, 2, 2], hang: [6, 6, 1, 1] };
  function roomFor(z, kind) {   // one byte a cell; worked out again when bramble has grown or gone (st.epoch)
    const S = st(z), r = S.roomFor[kind]; if (r && r.epoch === S.epoch) return r.ok;
    const [l, q, u, d] = BOXES[kind], w = z.w, h = z.h, sum = new Int32Array((w + 1) * (h + 1)), ok = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += z.tileSolid(x, y) ? 1 : 0; sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row; } }
    for (let y = u; y < h - d; y++) for (let x = l; x < w - q; x++) { const x0 = x - l, x1 = x + q + 1, y0 = y - u, y1 = y + d + 1; ok[y * w + x] = sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0] ? 0 : 1; }
    S.roomFor[kind] = { epoch: S.epoch, ok }; return ok;
  }
  // Something solid that has just been put down never stands on you or right beside you: it goes to the nearest place that leaves you room.
  // (Coming back to a save, you're put down before any of these are.)
  function clearOf(z, e) {
    const p = z.player, at = { x: e.x, y: e.y }, on = () => W.spriteCells(e).concat([{ x: e.x, y: e.y }]).some((q) => Math.abs(q.x - p.x) <= 1 && Math.abs(q.y - p.y) <= 1); if (!on()) return e;
    for (let r = 1; r < 24; r++) for (let j = -r; j <= r; j++) for (let i = -r * 2; i <= r * 2; i++) { if (Math.abs(j) !== r && Math.abs(i) < r * 2 - 1) continue; e.x = at.x + i; e.y = at.y + j; if (z.inside(e.x, e.y) && !z.tileSolid(e.x, e.y) && !z.tileSolid(e.x - 1, e.y) && !z.tileSolid(e.x + 1, e.y) && !on()) { log('moved', e.id, 'off you, to', e.x + ',' + e.y); return e; } }
    throw new Error('[forest] no room beside you for ' + e.id);
  }
  const NB = [[1, 0, 4], [-1, 0, 4], [0, 1, 7], [0, -1, 7], [1, 1, 8], [1, -1, 8], [-1, 1, 8], [-1, -1, 8]];
  // how far every cell is from (tx, ty) for this kind of body, in quarter columns. Shared by everybody going the same way
  function field(z, kind, tx, ty) {
    const S = st(z), key = kind + ':' + (tx >> 1) + ',' + ty; let f = S.fields.get(key); if (f && f.epoch === S.epoch) { f.t = z.t; return f; }
    const ok = roomFor(z, kind), w = z.w, d = new Int32Array(w * z.h).fill(1e9), B = []; let left = 0;
    const put = (i, v) => { d[i] = v; (B[v] || (B[v] = [])).push(i); left++; };
    for (let r = 0; r < 7 && !left; r++) for (let y = ty - r; y <= ty + r; y++) for (let x = tx - r * 2; x <= tx + r * 2; x++) if (z.inside(x, y) && ok[y * w + x]) put(y * w + x, r * 4);
    for (let v = 0; left; v++) {
      const L = B[v]; if (!L) continue;
      for (let k = 0; k < L.length; k++) {
        const i = L[k]; left--; if (d[i] !== v) continue; const x = i % w;
        for (const [a, b, c] of NB) { const X = x + a, j = i + a + b * w; if (X < 0 || X >= w || j < 0 || j >= ok.length || !ok[j] || d[j] <= v + c || (a && b && !(ok[i + a] && ok[i + b * w]))) continue; put(j, v + c); }
      }
      B[v] = null;
    }
    f = { key, d, epoch: S.epoch, t: z.t }; S.fields.set(key, f); if (S.fields.size > 10) S.fields.delete([...S.fields.values()].sort((a, b) => a.t - b.t)[0].key); return f;
  }
  // Go towards `to` at `speed` columns a second. o: { kind, near: stop this close, ok(x, y): may it stand there }.
  // true: it is there. 'stuck': there's nowhere to go. false: on its way
  function go(e, z, to, speed, dt, o) {
    const kind = o.kind || 'kob', w = z.w, close = o.near || 1; if (hyp(e, to) <= close) { e.acc = 0; return true; }
    if (!e.f || e.f.epoch !== st(z).epoch || ((e.tox !== to.x || e.toy !== to.y) && !(z.t - e.ft < 0.4))) { e.f = field(z, kind, Math.round(to.x), Math.round(to.y)); e.ft = z.t; e.tox = to.x; e.toy = to.y; }
    e.acc = Math.min(6, (e.acc || 0) + speed * dt); const d = e.f.d;
    for (let n = 0; n < 6; n++) {
      const i = e.y * w + e.x, lost = d[i] >= 1e9; let best = null, bv = lost ? 2e9 : d[i] + 4;
      for (const [a, b, c] of NB) {
        const x = e.x + a, y = e.y + b; if (!z.inside(x, y)) continue; const j = y * w + x; if (d[j] >= 1e9 || (!lost && d[j] >= d[i])) continue;
        const v = d[j] + c - (a * (to.x - e.x) + b * (to.y - e.y) * A > 0 ? 0.5 : 0); if (v >= bv || (z.player.x === x && z.player.y === y) || (o.ok && !o.ok(x, y))) continue; best = [a, b, c]; bv = v;
      }
      if (!best) { e.acc = 0; return 'stuck'; }
      if (e.acc < best[2] / 4) return false;
      e.acc -= best[2] / 4; e.x += best[0]; e.y += best[1]; e.legs = (e.legs || 0) + 1; if (best[0]) e.left = best[0] < 0; if (hyp(e, to) <= close) return true;
    }
    return false;
  }
  // a free cell for this kind of body about `far` columns from `at`, and not on top of you. want(x, y) may refuse
  function spotFor(z, kind, at, far, want) {
    const ok = roomFor(z, kind), f = field(z, kind, Math.round(at.x), Math.round(at.y)).d;
    for (let n = 0; n < 60; n++) { const a = Math.random() * 6.283, r = far * (0.95 + n * 0.006), x = Math.round(at.x + Math.cos(a) * r), y = Math.round(at.y + Math.sin(a) * r / A); if (z.inside(x, y) && ok[y * z.w + x] && f[y * z.w + x] < far * 4 * 2.2 && hyp({ x, y }, z.player) > 24 && !safeAt(z, x, y) && (!want || want(x, y))) return { x, y }; }
    return null;
  }
  const inDark = (x, y) => DW.inE(x, y, AT.tower, AT.dark.rx, AT.dark.ry), inHeart = (x, y) => DW.inE(x, y, AT.heart, AT.heart.rx, AT.heart.ry), inHollow = (x, y) => DW.inE(x, y, AT.hollow, AT.hollow.rx, AT.hollow.ry);
  const facingIt = (z, e) => { const [a, b] = W.facing(), dx = e.x - z.player.x, dy = (e.y - z.player.y) * A, l = Math.hypot(dx, dy) || 1, m = Math.hypot(a, b * A) || 1; return (dx * a + dy * b * A) / l / m > 0.72 && l < 62; };
  const away = (z, e) => hyp(e, z.player) > 50 || z.los[e.y * z.w + e.x] !== 1;
  const poseKob = (e, p) => { e.sprite = KOB[p]; }, runKob = (e) => poseKob(e, (e.legs || 0) % 6 < 3 ? 'runA' : 'runB'), LIFT2 = ['\\ö/', '<"\\'];
  const act = (id, ai) => { G.data.enemies[id].ai = (e, z, dt) => { if (!e.posed) ai(e, z, dt); }; };   // posed: put there for a picture (tools/realm/forest.js)
  const mode = (e, m) => { e.mode = m; e.mt = 0; e.to = null; };

  // ---------------------------------------------------------------- the kobolds
  // A band of three. They come to the edge of the light and stop whenever you look at them; then all three make a dash for it.
  // e.mode: lurk, dash, lift, away (with your candle), nip (at your hand), chew, off (gone home); in the hollow: sit, chew
  const camp = (z) => st(z).camp || (st(z).camp = { x: AT.hollow.x, y: AT.hollow.y, id: 'hollow' });
  const homeOf = (z, e) => {   // its own pumpkin if that's near, or the end of the nearest run
    const b = DW.houses[(e.slot || 0) % DW.houses.length], h = { x: b.x, y: b.y + 3 }; if (hyp(h, e) < 120) return h;
    return DW.RUNS.flatMap((q) => [q[0], q[q.length - 1]]).map(([x, y]) => ({ x: Math.round(x), y: Math.round(y) })).filter((q) => q.x > 6 && hyp(q, z.player) > 30).sort((a, c) => hyp(a, e) - hyp(c, e))[0] || h;
  };
  function sendKobolds(z, first) {
    const c = cand(z), S = st(z), r = c.held ? 34 : c.w / 2 + 4, v = S.pace || [0, 0], ahead = c.held && Math.hypot(v[0], v[1] * A) > 8, p = (ahead && spotFor(z, 'kob', c, r, (x, y) => (x - c.x) * v[0] + (y - c.y) * A * v[1] * A > 0)) || spotFor(z, 'kob', c, r, (x, y) => !z.canSee(x, y)) || (first && spotFor(z, 'kob', c, r)); if (!p) return false;
    const es = [0, 1, 2].map((i) => { const q = RL.freeNear(z, p.x + (i - 1) * 4, p.y + (i % 2 ? 1 : 0), 10) || p; return foe(z, 'twkobold', q.x, q.y, { mode: 'lurk', slot: i, a0: Math.atan2((q.y - c.y) * A, q.x - c.x) }); });
    if (first) for (const e of es) e.onDamage = (q, n) => { if (q.hp - n > 0) { W.logOnce('dw:squeak', 'The kobold squeaks and holds on tighter.'); return n; } gives(z, q); return 0; };
    S.band = { kind: 'kobolds', es, t: 0, first, carrier: null, wait: first ? 1.6 : 4 + Math.random() * 5 };
    log(first ? 'the theft: three kobolds from' : 'kobolds from', p.x + ',' + p.y, 'candle at', c.x + ',' + c.y, c.held ? '(held)' : ''); return true;
  }
  // the first three never die of it: hurt enough, one lets go and runs for home, and another has the candle. When there's no other, it's yours
  function gives(z, e) {
    const S = st(z), B = S.band, c = cand(z); if (!B || !B.es.includes(e) || e.mode === 'off') return; e.onDamage = null; e.hp = 1; e.solid = false; e.bite = false; mode(e, 'off'); W.log('The kobold lets go and runs for it, holding on to its ears with both hands.', 'c-good'); log('one of the three has had enough');
    if (B.carrier !== e || !c.ride) return; const next = B.es.find((q) => !q.dead && q.mode !== 'off'); RL.candle.down(z, e.x, e.y); if (next) { mode(next, 'dash'); B.wait = 0; return; }
    mem().stolen = true; B.over = true; W.log('Your candle is left standing in the leaves, and you can have it back.', 'c-good'); S.quiet = Math.max(S.quiet, 18);
  }
  // ---------------------------------------------------------------- the first thing you meet: somebody lighting the pumpkins
  // On the way in the pumpkins along the run to the hollow aren't lit yet. Somebody no higher than your knee goes from one to the next with a
  // candle end, waits by each till you've nearly caught up, and runs on. So one fork has a light in it, and the light is going somewhere.
  const LIGHT = Object.assign(T, { lighter: { lamps: 5, near: 19, run: 34, slow: 20, waits: 9 } }).lighter;
  const nextLamps = () => DW.lamps.filter((q) => q.x > 14 && q.x < 150 && DW.RUNS[0].some(([x, y]) => hyp({ x, y }, q) < 12)).sort((a, b) => a.x - b.x).slice(0, LIGHT.lamps);
  function lighterIn(z) {
    const M = mem(); if (M.lighter || !RL.candle.have() || z.player.x > 20) return; M.lighter = true; const L = nextLamps(); if (L.length < 3) throw new Error('[forest] no pumpkins to light by the way in');
    for (const q of L) z.cells[q.y * z.w + q.x] = z.resolveTile('j', q.x, q.y); z.invalidate(); const a = L[0], at = RL.freeNear(z, a.x + 2, a.y, 6);
    const e = foe(z, 'twkobold', at.x, at.y, { posed: true, solid: false, hp: 999, name: 'somebody small', ownLight: true, light: W.prepLight({ radius: 3, _scaled: true, color: '#ffb050', flicker: 0.2, intensity: 0.9, ownLight: true }) }); e.light.ownLight = true; e.onDamage = () => 0; st(z).lighter = { e, L, i: 0, t: 0, lit: 0 }; log('somebody is lighting', L.length, 'pumpkins');
  }
  function lighterFrame(z, dt) {
    const S = st(z), Q = S.lighter, p = z.player; if (!Q) return; const { e, L } = Q, lamp = L[Q.i]; Q.t += dt; Q.all = (Q.all || 0) + dt;
    if (S.band || (hyp(e, p) > 80 && Q.all > 4)) { for (const q of L) z.cells[q.y * z.w + q.x] = z.resolveTile('J', q.x, q.y); z.invalidate(); z.remove(e); S.lighter = null; log('the lamplighter went on without you'); return; }   // you took another way, or something else has begun
    if (Q.all < 45) S.quiet = Math.max(S.quiet, 4);
    if (lamp && Q.lit > Q.i) {   // it has lit this one, and is waiting to see what you are
      poseKob(e, 'stand'); e.left = p.x < e.x; if (hyp(e, p) < LIGHT.near || p.x > e.x + 8 || Q.t > LIGHT.waits) { if (!Q.i) W.log('It looks at you and then at your candle, and runs off.', 'c-good'); Q.i++; Q.t = 0; Q.seen = true; } return;
    }
    if (!lamp) { runKob(e); if (go(e, z, homeOf(z, e), LIGHT.run, dt, { near: 3 }) !== false || (Q.t > 1.5 && away(z, e))) { z.remove(e); S.lighter = null; log('the lamplighter is home'); } return; }
    if (Q.i || hyp(e, p) < 44) { runKob(e); const at = Q.to === lamp ? Q.at : (Q.to = lamp, Q.at = RL.freeNear(z, lamp.x + 2, lamp.y, 6)); if (hyp(e, at) > 2 && go(e, z, at, p.x > e.x ? 52 : hyp(e, p) < 30 ? LIGHT.run : LIGHT.slow, dt, { near: 2 }) === false) return; if (!Q.i && Q.t < 0.8) return;
      z.cells[lamp.y * z.w + lamp.x] = z.resolveTile('J', lamp.x, lamp.y); z.invalidate(); Q.lit = Q.i + 1; Q.t = 0; fx.wave(z, lamp.x, lamp.y, { r: 7, t: 0.3, glyphs: '·°', color: '#ffb050' }); fx.bits(z, lamp.x, lamp.y, { n: 10, glyphs: '*·', colors: ['#ffd890', '#ff9a40'], speed: 12, life: 0.6, up: 5 }); if (!Q.i) W.log('Somebody no higher than your knee lights a candle end inside a pumpkin, and its face shines out of the dark, teeth and all.'); } else Q.t = 0;
  }
  function scatter(z, B) { for (const e of B.es) if (!e.dead && !e.crowd) { mode(e, 'off'); e.onDamage = null; } B.over = true; }
  function take(z, e, B, c) {   // three of them under it, and off
    const x = c.x, y = c.y; B.carrier = e; RL.candle.ride(z, e, { carried: true, dx: 0, dy: -2 }); for (const q of B.es) if (!q.dead) mode(q, 'away');
    fx.bits(z, x, y, { n: 14, glyphs: '.,\'', colors: ['#ffd68a', '#a87c50'], speed: 16, life: 0.45, up: 3 }); log('candle taken at', x + ',' + y);
    if (B.first) { st(z).dark = T.theft.black + T.theft.back; W.log('Three small things with big ears run in, pick up your candle between them and run off with it.', 'c-bad'); } else W.log('The kobolds have your candle.', 'c-bad');
  }
  const KM = {
    chew(e, z, dt) { poseKob(e, 'bun'); if (e.mt > 1.2) go(e, z, e.to || (e.to = homeOf(z, e)), 9, dt, { near: 2 }); if (e.mt > 14) mode(e, 'off'); },
    off(e, z, dt) { runKob(e); if (go(e, z, e.to || (e.to = homeOf(z, e)), T.kobold.run + 6, dt, { near: 3 }) === true || (e.mt > 2 && away(z, e))) z.remove(e); },
    lurk(e, z, dt, B, c) {   // three pairs of eyes, low down
      const far = c.held ? 26 : c.w / 2 + 2, to = { x: Math.round(c.x + Math.cos(e.a0) * far), y: Math.round(c.y + Math.sin(e.a0) * far / A) };
      poseKob(e, 'stand'); if ((B.first || c.held || !facingIt(z, e)) && hyp(e, to) > 3) { go(e, z, to, c.held && hyp(e, c) > 32 ? T.kobold.dash + 8 : T.kobold.wary, dt, { near: 3 }); runKob(e); }   // they keep up with you, eyes among the trunks
    },
    dash(e, z, dt, B, c) {
      runKob(e); if (c.ride) return mode(e, 'away'); if (c.held) return mode(e, 'lurk');
      if (go(e, z, c, T.kobold.dash + (B.first ? 6 : 0), dt, { near: 3.2 }) === true) mode(e, 'lift');
    },
    lift(e, z, dt, B, c) {
      poseKob(e, 'lift'); if (c.ride) return mode(e, 'away'); if (c.held) return mode(e, 'lurk'); if (e.mt < T.kobold.lift) return;
      take(z, e, B, c);
    },
    away(e, z, dt, B, c) {
      const lead = B.carrier, F = T.theft; if (!lead || lead.dead || !c.ride || c.ride.e !== lead) return scatter(z, B); e.sprite = (e.legs || 0) % 6 < 3 ? KOB.lift : LIFT2;
      const sp = B.first ? G.clamp(F.run[1] - (hyp(e, z.player) - 12) * (F.run[1] - F.run[0]) / F.gap, F.run[0], F.run[1]) : T.kobold.run;
      if (e === lead) { if (go(e, z, camp(z), sp, dt, { near: 3 }) === true) settle(z, B); return; }
      // one on each side of it, hands up
      const s = e.slot === (lead.slot + 1) % 3 ? -1 : 1, x = lead.x + 4 * s, y = lead.y, ok = roomFor(z, 'kob'), p = z.player; if (hyp(e, { x, y }) < 1.5) return;
      if (hyp(e, lead) > 12) { go(e, z, lead, sp + 8, dt, { near: 4 }); return; }
      e.acc = Math.min(5, (e.acc || 0) + (sp + 10) * dt);
      for (let n = 0; n < 4 && e.acc >= 1; n++) { const dx = Math.sign(x - e.x), dy = Math.sign(y - e.y), free = (a, b) => (a || b) && ok[(e.y + b) * z.w + e.x + a] && !(e.x + a === p.x && e.y + b === p.y), m = free(dx, dy) ? [dx, dy] : free(dx, 0) ? [dx, 0] : free(0, dy) ? [0, dy] : null; if (!m) { e.acc = 0; break; } e.x += m[0]; e.y += m[1]; e.acc -= m[1] ? A : 1; e.legs = (e.legs || 0) + 1; }
    },
    nip(e, z, dt, B, c) {   // it wants what's in your hand, and jumps for it
      if (e.bite) return poseKob(e, 'sit'); runKob(e); if (!c.held) return mode(e, 'lurk'); if (e.mt > 5) return mode(e, 'lurk');
      if (go(e, z, z.player, T.kobold.dash + 5, dt, { near: 6 }) !== true) return;
      // at where you'll be if you keep running: somebody who runs straight through the wood with it runs into it; stop or turn and it falls short
      const v = st(z).pace || [0, 0], q = { x: Math.round(z.player.x + v[0] * T.kobold.nip * 0.9), y: Math.round(z.player.y + v[1] * T.kobold.nip * 0.9) }, p = z.inside(q.x, q.y) && roomFor(z, 'kob')[q.y * z.w + q.x] ? q : { x: z.player.x, y: z.player.y }; e.bite = true;
      RL.blow(z, { cells: RL.disc(p.x, p.y, 7), tell: T.kobold.nip, raw: RL.T.raw('forest', 'light'), name: 'a kobold', by: e, onLand(zz, how) {
        e.bite = false; if (B.first && how === 'hit') { const k = cand(zz); if (k.held) RL.candle.down(zz, p.x, p.y, 'a kobold'); mem().knocked = true; st(zz).knock = false; take(zz, e, B, cand(zz)); return; }   // the first time, it has it out of your hand and is gone
        B.hits = (B.hits || 0) + (how === 'hit' ? 1 : 0); B.tries = (B.tries || 0) + 1; if (!B.first && (B.hits > 1 || B.tries > 3)) { scatter(zz, B); return; }   // that's enough jumping for one lot
        mode(e, 'lurk'); e.a0 = Math.random() * 6.283; B.t = 0; B.wait = B.first ? 0.7 : 2 + Math.random() * 2; fx.bits(zz, p.x, p.y, { n: how === 'miss' ? 16 : 8, glyphs: '.,\'', colors: ['#8a6844', '#5e5040'], speed: 14, life: 0.45, up: 2 });
        if (how === 'miss' && roomFor(zz, 'kob')[p.y * zz.w + p.x]) { e.x = p.x; e.y = p.y; e.stun = 0.9; } } });   // it lands where you were, on its face
    },
  };
  // when they take notice of you (`heeds`, engine.js): the kobolds that hang about at the edge of the light are only waiting, until one of them goes for you or your candle
  G.data.enemies.twkobold.heeds = (e) => e.mode === 'dash' || e.mode === 'nip'; G.data.enemies.twmistwolf.heeds = (e, z, d, sees) => sees && e.mode !== 'snuff' && d < 60; G.data.enemies.twdruid.heeds = (e) => e.mode === 'up';
  act('twkobold', (e, z, dt) => {
    e.mt = (e.mt || 0) + dt; if (e.crowd) return crowd(e, z, dt); const S = st(z), B = S.band && S.band.es.includes(e) ? S.band : null, c = cand(z);
    if ((!c || !B) && e.mode !== 'off' && e.mode !== 'chew') mode(e, 'off'); KM[e.mode](e, z, dt, B, c);
  });
  function kobBand(z, B, dt) {
    const c = cand(z), p = z.player; B.t += dt; if (B.over || B.es.some((e) => !e.dead && ['dash', 'lift', 'nip', 'away'].includes(e.mode))) return;
    const L = B.es.filter((e) => !e.dead && e.mode === 'lurk'); if (!L.length) { B.over = true; return; }
    if (!B.first && B.t > 30) return scatter(z, B); if (B.t < B.wait) return;
    if (c.held) { if (!safeAt(z, p.x, p.y)) mode(L.sort((a, b) => hyp(a, p) - hyp(b, p))[0], 'nip'); }
    else if (!safeAt(z, c.x, c.y) && c.t > (B.first ? (mem().knocked ? 1 : 2.5) : 1.5) && (B.first || hyp(p, c) > 9 || B.t > B.wait + 5)) for (const e of L) mode(e, 'dash');
  }

  // ---------------------------------------------------------------- the hollow
  // Eighteen of them sit shoulder to shoulder round your candle, so the only way in is a gap. Bread makes one, and so does a stick.
  const RING = [...[-6, -3, 0, 3, 6].map((x) => [x, -5]), ...[-3, -1, 1, 3].map((y) => [9, y]), ...[6, 3, 0, -3, -6].map((x) => [x, 5]), ...[3, 1, -1, -3].map((y) => [-9, y])];
  const BENCH = RING.map((q, i) => { const a = i / RING.length * Math.PI * 2 + 0.17; return [Math.round(Math.cos(a) * 14.5), Math.round(Math.sin(a) * 7.4)]; });
  const guarding = (z) => { const c = cand(z), k = camp(z); return !!c && !c.held && !c.ride && Math.abs(c.x - k.x) < 3 && Math.abs(c.y - k.y) < 2 && !st(z).terms; };
  function settle(z, B) {
    const S = st(z), k = camp(z); if (!S.crowd) fill(z); RL.candle.down(z, k.x, k.y, 'the kobolds'); mem().stolen = true;
    if (B.first) { S.dark = 0; W.log('They stand your candle on the flat stone in the middle, and the whole hollow sits down round it to look.'); } scatter(z, B); log('candle at the', k.id);
  }
  function fill(z) {
    const S = st(z), k = camp(z), ok = roomFor(z, 'kob'); S.crowd = [];
    RING.forEach((q, i) => {
      let x = k.x + BENCH[i][0], y = k.y + BENCH[i][1]; if (!ok[y * z.w + x]) { const f = RL.freeNear(z, x, y, 12); if (!f) return; x = f.x; y = f.y; } if (Math.abs(x - z.player.x) < 3 && Math.abs(y - z.player.y) < 2) return;
      S.crowd.push(foe(z, 'twkobold', x, y, { sight: 0, crowd: true, seat: i, mode: 'sit', slot: i, sprite: KOB.sit,
        // running into the ring after your candle must not kill one by accident: it takes some seconds, and they tell you
        onDamage: (e, n) => { W.logOnce('dw:warned', 'The kobold squeaks, and all the others stop and look at you. If you hurt one of them, you\'ll be sorry.', 'c-bad'); return Math.max(1, n * 0.35); } }));
    });
    const h = RL.freeNear(z, k.x + 19, k.y + 3, 14);
    S.hat = z.spawn({ kind: 'npc', id: 'dw-hat', x: h.x, y: h.y, name: 'the one in the paper hat', glyph: 'k', color: '#c8a070', sprite: KOB.hat, spriteAnchor: { x: 1, y: 2 }, spriteColor: kobColor, spriteBg: kobBody, spriteOnly: true, spriteWhole: true, footprint: true,
      desc: 'A kobold in a hat folded out of an old letter. The others all wait for it to sit down before they do.', talk: (e, zz) => DW.hatTalk(e, zz) }); clearOf(z, S.hat);
    if (G.wants.met('paperhat1')) DW.newHat(S.hat); DW.ladder(z, k); log('the', k.id, 'is full:', S.crowd.length);
  }
  function crowd(e, z, dt) {
    const k = camp(z), on = guarding(z), [a, b] = (on ? RING : BENCH)[e.seat], to = { x: k.x + a, y: k.y + b }, p = z.player;
    if (e.mode === 'chew') { poseKob(e, 'bun'); if (e.mt < 0.5) return; const h = DW.houses[e.seat % DW.houses.length]; go(e, z, k.id === 'hollow' ? { x: h.x, y: h.y + 3 } : { x: k.x + 20, y: k.y }, 12, dt, { near: 2 }); if (e.mt > e.chews) mode(e, 'sit'); return; }
    // you have the candle: they make room for you, so nobody is ever shut in by them
    if (!on && (hyp(e, p) < 7 || hyp(to, p) < 7)) {
      if (hyp(e, p) >= 7) return poseKob(e, 'sit'); runKob(e); e.acc = (e.acc || 0) + 30 * dt; if (e.acc < 1) return; e.acc = 0; const ok = roomFor(z, 'kob'); let b = hyp(e, p), q = null;
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = e.x + i, y = e.y + j, d = hyp({ x, y }, p); if (d > b && ok[y * z.w + x]) { b = d; q = { x, y }; } } if (q) { e.x = q.x; e.y = q.y; e.legs = (e.legs || 0) + 1; } return;
    }
    if (e.x === to.x && e.y === to.y) return poseKob(e, 'sit');
    // all the way to the stone by the one way they share, and from there across to their own seats; round by itself only if something's in the way
    if (hyp(e, to) > 3) {
      runKob(e); const v = on ? 24 : 12; if (hyp(e, k) > 17) { e.lost = 0; if (go(e, z, k, v, dt, { near: 16 }) === 'stuck') poseKob(e, 'sit'); return; } if ((e.lost || 0) > 0.6) { if (go(e, z, to, v, dt, { near: 2 }) === 'stuck') poseKob(e, 'sit'); return; }
      const ok = roomFor(z, 'kob'), free = (i, j) => (i || j) && ok[(e.y + j) * z.w + e.x + i] && !(e.x + i === p.x && e.y + j === p.y); e.acc = Math.min(4, (e.acc || 0) + v * dt);
      while (e.acc >= 1) { const i = Math.sign(to.x - e.x), j = Math.sign(to.y - e.y), m = free(i, j) ? [i, j] : free(i, 0) ? [i, 0] : free(0, j) ? [0, j] : null; if (!m) { e.acc = 0; e.lost = (e.lost || 0) + dt; break; } e.x += m[0]; e.y += m[1]; e.acc -= m[1] ? A : 1; e.legs = (e.legs || 0) + 1; } return;
    }
    // the last steps to its own seat, exactly; never on to you
    e.acc = (e.acc || 0) + 10 * dt; if (e.acc < 1) return; e.acc = 0; const nx = e.x + Math.sign(to.x - e.x), ny = e.y + Math.sign(to.y - e.y);
    if (z.tileSolid(nx, ny) || (Math.abs(nx - p.x) < 2 && p.y <= ny && p.y > ny - 2)) return poseKob(e, 'sit'); e.x = nx; e.y = ny;
  }
  // strike one down and the rest are off, with everything they can carry
  function flight(z, by) {
    const S = st(z), k = camp(z), had = guarding(z), L = S.crowd.filter((e) => !e.dead && e !== by); S.crowd = null; S.terms = false; if (S.hat) z.remove(S.hat); S.hat = null; DW.noLadder(z);
    for (const e of L) { e.crowd = false; mode(e, 'off'); }
    if (k.id === 'hollow') {
      S.camp = { x: AT.camp2.x, y: AT.camp2.y, id: 'far camp' }; W.log('The other kobolds run off and take the ladder with them. By the sound of it they\'re going right to the far end of the wood.', 'c-bad');
      if (had && L.length > 2) { const es = L.slice(0, 3); es.forEach((e, i) => { mode(e, 'away'); e.slot = i; }); S.band = { kind: 'kobolds', es, t: 0, carrier: es[0], chased: true }; RL.candle.ride(z, es[0], { carried: true, dx: 0, dy: -2 }); }
    } else { S.camp = null; W.log('The ladder falls to pieces, and the kobolds run off in every direction.', 'c-bad'); }
    log('the kobolds leave the', k.id, had ? 'with the candle' : '');
  }
  G.on('kill', (e, z) => { if (z.id === 'tw_dark' && e.crowd && st(z).crowd) flight(z, e); });
  // bread, thrown: whoever is nearest to where it comes down has it, and goes off with it
  const eater = (z, x, y, r) => z.entities.filter((e) => (e.enemy === 'twkobold' || e.enemy === 'twkoboldpale') && !e.dead && !e.posed && e.mode !== 'chew' && hyp(e, { x, y }) < r).sort((a, b) => hyp(a, { x, y }) - hyp(b, { x, y }))[0];
  function feed(z, x, y, secs) {
    const e = eater(z, x, y, 15), c = cand(z), B = st(z).band; if (!e) return null;
    const had = !!c && !!c.ride && c.ride.e === e; mode(e, 'chew'); e.chews = secs; e.bite = false; e.onDamage = null; if (had) { RL.candle.down(z, e.x, e.y); if (B && B.first) mem().stolen = true; }
    z.float(e.x, e.y - 1, '!', '#e8c078', 0.7); W.logOnce('dw:chew', 'One of the kobolds stops dead, grabs it and runs off chewing.', 'c-good'); log('fed', e.id, had ? '(it had the candle)' : ''); return e;
  }
  const throwing = (id, name, glyph, secs) => RL.hand({ id: 'dw' + id, name, glyph, color: '#e8c078', auto: true, verb: 'throw ' + name, n: () => G.qty(id), can: (z) => z.id === 'tw_dark' && RL.candle.have() && G.qty(id) > 0 && !DW.roped(z) && !DW.saddle(z),   // her leg comes first: she won't wait while you change hands
     use(z, dx, dy) {
    const p = { x: z.player.x, y: z.player.y }, near = z.entities.filter((e) => (e.enemy === 'twkobold' || e.enemy === 'twkoboldpale') && !e.dead && e.mode !== 'chew' && z.los[e.y * z.w + e.x] && hyp(e, p) < 26 && facingIt(z, e)).sort((a, b) => hyp(a, p) - hyp(b, p))[0], to = near ? { x: near.x, y: near.y } : { x: p.x, y: p.y };
    if (!near) for (let i = 0; i < (dx ? 14 : 7) && z.inside(to.x + dx, to.y + dy) && !z.tileSolid(to.x + dx, to.y + dy); i++) { to.x += dx; to.y += dy; }
    G.take(id, 1); const fly = 0.18 + hyp(p, to) / 60;
    fx.add(z, { life: fly, layer: 'air', draw(pen, t, k) { pen.put(p.x + (to.x - p.x) * k, p.y + (to.y - p.y) * k - 12 * k * (1 - k), glyph, [232, 192, 120]); } });
    st(z).later.push({ t: z.t + fly, fn: () => { if (!feed(z, to.x, to.y, secs)) z.spawn({ kind: 'dwcrumb', id: 'dw-crumb' + z.t, x: to.x, y: to.y, item: id, glyph, secs }); } }); return true;
  } });
  // bread on the ground: whoever comes by has it, and that may be you
  G.registerEntityKind('dwcrumb', { layer: 1, verb: () => 'pick it up', defaults: { color: '#e8c078', solid: false, name: 'something to eat', desc: 'Something to eat. It has only been on the ground for a moment.' }, onStep(e, z) { z.remove(e); G.give(e.item, 1); }, onTick(e, dt, z) { e.n = (e.n || 0) + dt; if (e.n > 0.5) { e.n = 0; if (feed(z, e.x, e.y, e.secs)) z.remove(e); } } });
  throwing('bun', 'a sticky bun', 'o', T.kobold.chew); throwing('palecap', 'a pale mushroom', '♠', T.kobold.chew / 2);

  // ---------------------------------------------------------------- the mist wolf
  // It goes round the edge of standing light and never into it. Out of the light it goes round you, gets low, and leaps.
  // e.mode: round, crouch, air, down (landed, and open to you), off
  function sendWolf(z) {
    const c = cand(z), p = z.player, lit = youLit(z), q = spotFor(z, 'wolf', lit ? c : p, lit ? c.w / 2 + 8 : 46); if (!q) return false;
    const e = foe(z, 'twmistwolf', q.x, q.y, { mode: 'round', a: Math.atan2((q.y - p.y) * A, q.x - p.x), turn: Math.random() < 0.5 ? 1 : -1, next: 4 }), es = [e]; st(z).band = { kind: 'wolf', es, t: 0 };
    // both other branches behind you: they come in twos. One stands in front of you and lets you see its eyes; the other comes from behind.
    // If you've a trail of beetles out, the second goes along it first, from the far end, and puts them out
    if (step() > 1) { const o = { x: 2 * p.x - q.x, y: 2 * p.y - q.y }, b = spotFor(z, 'wolf', p, 46, (x, y) => hyp({ x, y }, q) > 40) || o; if (z.inside(b.x, b.y)) { const m = foe(z, 'twmistwolf', b.x, b.y, { mode: 'round', a: Math.atan2((b.y - p.y) * A, b.x - p.x), turn: -e.turn, next: 5 }); es.push(m); e.show = m; m.behind = e; const L = trail(z); if (L.length > 2) { mode(m, 'snuff'); m.trail = L; const s = spotFor(z, 'wolf', L[0], 24); if (s) { m.x = s.x; m.y = s.y; } } log('and another behind you', L.length > 2 ? '(by way of your ' + L.length + ' beetles)' : ''); } } log('mist wolf from', q.x + ',' + q.y); return true;
  }
  const trail = (z) => RL.beetle.out(z).filter((b) => b.sat && !b.snuffed && hyp(b, z.player) > 24).sort((a, b) => hyp(b, z.player) - hyp(a, z.player));
  const poseWolf = (e, p) => { e.sprite = WOLF[p][e.left ? 'l' : 'r']; }, walkWolf = (e) => poseWolf(e, (e.legs || 0) % 8 < 4 ? 'walkA' : 'walkB');
  act('twmistwolf', (e, z, dt) => {
    const c = cand(z), p = z.player, Q = T.wolf, ok = (x, y) => !safeAt(z, x, y) && !(stands(z) && RL.candle.lit(z, x, y)), round = () => { mode(e, 'round'); e.next = 2.5 + Math.random() * 2; e.a = Math.atan2((e.y - p.y) * A, e.x - p.x); };
    e.mt = (e.mt || 0) + dt; e.life = (e.life || 0) + dt;
    if (e.mode === 'air') { const k = Math.min(1, e.mt / Q.air), a = e.from, b = e.end; e.x = Math.round(a.x + (b.x - a.x) * k); e.y = Math.round(a.y + (b.y - a.y) * k); poseWolf(e, k < 0.8 ? 'leap' : 'bite'); if (k >= 1) mode(e, 'down'); return; }
    if (e.mode === 'down') { poseWolf(e, 'bite'); if (e.mt > Q.down) round(); return; }
    if (e.mode === 'snuff') {   // along your trail, and each one goes out as it passes
      while (e.trail.length && (e.trail[0].dead || e.trail[0].snuffed || hyp(e.trail[0], p) < 24)) e.trail.shift(); const b = e.trail[0]; if (!b || e.life > 40) { round(); return; }
      walkWolf(e); const g = go(e, z, b, Q.trot * 0.8, dt, { kind: 'wolf', near: 4 }); if (g === false) return; e.trail.shift(); if (g === 'stuck') return;
      b.snuffed = b.hidden = true; poseWolf(e, 'bite'); fx.bits(z, b.x, b.y, { n: 12, glyphs: '~\'·', colors: ['#8ab0ff', '#aab0be'], speed: 10, life: 1, up: 3 }); W.logOnce('dw:snuff', 'Far off, the last light on your trail goes out, and then the one before it.', 'c-bad'); log('beetle put out at', b.x + ',' + b.y); return;
    }
    if (e.mode === 'crouch') { poseWolf(e, 'crouch'); if (e.mt > 2) round(); return; }   // its leap was called off
    if (e.mode === 'off' || e.life > Q.stay) { if (e.mode !== 'off') mode(e, 'off'); walkWolf(e); if (go(e, z, e.to || (e.to = spotFor(z, 'wolf', p, 74) || { x: 170, y: 125 }), Q.trot, dt, { kind: 'wolf', near: 4 }) === true || away(z, e)) z.remove(e); return; }
    const lit = youLit(z), hid = lit || safeAt(z, p.x, p.y), R = lit ? c.w / 2 + 7 : hid ? 34 : 23, about = lit ? c : p, room = roomFor(z, 'wolf'); e.a += e.turn * dt * (hid ? 0.35 : 0.8);
    let to = null; for (let n = 0; n < 9 && !to; n++) { const x = Math.round(about.x + Math.cos(e.a) * R), y = Math.round(about.y + Math.sin(e.a) * R / A); if (z.inside(x, y) && room[y * z.w + x] && ok(x, y)) to = { x, y }; else e.a += e.turn * 0.15; }
    const [fa, fb] = W.facing(), front = Math.atan2(fb * A, fa), pair = e.show && !e.show.dead && e.show.mode !== 'off' ? front : e.behind && !e.behind.dead ? front + Math.PI : null;   // one where you're looking, one where you aren't
    if (!hid && pair != null) { const w = Math.atan2(Math.sin(pair - e.a), Math.cos(pair - e.a)); e.a += Math.sign(w) * Math.min(Math.abs(w), dt * 2.4); const x = Math.round(p.x + Math.cos(e.a) * R), y = Math.round(p.y + Math.sin(e.a) * R / A); if (z.inside(x, y) && room[y * z.w + x] && ok(x, y)) to = { x, y }; }
    if (!hid && e.mt > e.next + 1 && hyp(e, p) > Q.leap) to = { x: p.x, y: p.y };   // trunks in the way of going round: it comes straight in
    if (to && go(e, z, to, hid ? Q.trot * 0.6 : Q.trot, dt, { kind: 'wolf', near: 3, ok }) === 'stuck') { e.turn = -e.turn; e.a += e.turn * 0.4; } walkWolf(e);
    const l = hyp(e, p); if (hid || e.mt < e.next || (e.show && !e.show.dead && e.show.mode !== 'down' && e.life < 24) || l > Q.leap + 6 || l < 4 || !W.lineClear(z, e.x, e.y, p.x, p.y)) return;
    // where it can leap to: straight at you, as far as it goes, but not into a trunk and not into the light
    const ux = (p.x - e.x) / l, uy = (p.y - e.y) / l, had = new Set(), cells = []; let end = null;
    for (let s = 1; s <= Q.leap; s++) { const x = Math.round(e.x + ux * s), y = Math.round(e.y + uy * s); if (!room[y * z.w + x] || !ok(x, y)) break; end = { x, y }; if (s > 3) for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) { const k = (y + j) * z.w + x + i; if (!had.has(k)) { had.add(k); cells.push({ x: x + i, y: y + j }); } } }
    if (!end || hyp(e, end) < l - 5) { e.mt = e.next - 0.6; e.a += e.turn * 0.5; return; }
    mode(e, 'crouch'); e.left = p.x < e.x; poseWolf(e, 'crouch'); const from = { x: e.x, y: e.y };
    RL.blow(z, { cells, tell: Q.crouch, raw: RL.T.raw('forest', 'medium'), name: 'the mist wolf', by: e, style: 'lane', knock: 2, onLand(zz, how) {
      mode(e, 'air'); e.from = from; e.end = end; fx.bits(zz, from.x, from.y, { n: 12, glyphs: '~\'', colors: drift, speed: 14, life: 0.5 });
      st(zz).later.push({ t: zz.t + Q.air, fn: () => fx.bits(zz, end.x, end.y, { n: 20, glyphs: '~.,\'', colors: ['#aab0be', '#5e5040'], speed: 22, life: 0.6, dir: Math.atan2(uy * A, ux), spread: 0.7 }) });
      if (how === 'hit' && !youLit(zz)) { st(zz).blind = Q.blind; W.logOnce('dw:blind', 'The wolf\'s breath gets in your eyes, and you can\'t see anything but the lights.', 'c-bad'); log('bitten blind'); }
    } });
  });
  G.data.enemies.twmistwolf.onDeath = (e, z) => {   // it comes apart, and the eyes go last
    const x = e.x + (e.left ? -4 : 2), y = e.y; fx.bits(z, e.x, y, { n: 40, glyphs: '~~\'·', colors: ['#aab0be', '#6a707e', '#4c515e'], speed: 12, life: 1.6, w: 8, h: 2 });
    fx.add(z, { life: 2.2, layer: 'air', draw(pen, t, k) { const q = fx.fade([232, 244, 255], k < 0.7 ? 1 : (1 - k) * 3); pen.put(x, y, '°', q); pen.put(x + 2, y, '°', q); } });
  };

  // ---------------------------------------------------------------- the druids
  // Each stands in its own ring and looks like a small dead tree. What it throws grows where it comes down.
  const poseDruid = (e, p) => { e.sprite = DRUID[p]; };
  act('twdruid', (e, z, dt) => {
    const p = z.player, D = T.druid, l = hyp(e, p), see = z.los[e.y * z.w + e.x] === 1; e.mt = (e.mt || 0) + dt;
    if (e.mode !== 'up') {
      poseDruid(e, 'tree'); if (l > D.sees || !see || !cand(z)) return; mode(e, 'up'); e.mt = 1.6; fx.bits(z, e.x, e.y - 2, { n: 14, glyphs: '.,\'', colors: ['#7a9a4a', '#5f7a3e'], speed: 12, life: 0.7, up: 2 }); return W.logOnce('dw:druid', 'One of the little trees turns round and looks at you.', 'c-bad');
    }
    if (l > D.sees * 1.8 && !see && e.mt > 6) return mode(e, 'tree');
    if (e.gather > 0 && RL.disarmed(e)) { e.gather = 0; e.mt = 0; }
    if (e.gather > 0) { poseDruid(e, 'gather'); e.gather -= dt; if (e.gather <= 0) { e.mt = 0; st(z).bolts.push({ x: e.x - 2, y: e.y - 3, to: e.aim, by: e, t: 0 }); } return; }
    poseDruid(e, 'stand'); if (l < 9) { const to = { x: e.x + Math.sign(e.x - p.x) * 6, y: e.y + Math.sign(e.y - p.y) * 2 }; if (z.inside(to.x, to.y) && roomFor(z, 'druid')[to.y * z.w + to.x] && hyp(to, e.home) < 5) go(e, z, to, 7, dt, { kind: 'druid', near: 1 }); }
    if (e.mt > D.every && !RL.disarmed(e) && see && l < D.sees * 1.3) { e.gather = D.gather; e.aim = { x: p.x, y: p.y }; }
  });
  G.data.enemies.twdruid.onDeath = (e, z) => { mem().fruit[e.seat] = G.state.playTime; plantDruid(z, e.seat, e.x, e.y); fx.bits(z, e.x, e.y - 2, { n: 24, glyphs: '.,\'°', colors: ['#7a9a4a', '#cfc7ae'], speed: 14, life: 0.9, up: 3 }); W.logOnce('dw:druidend', 'The druid puts its feet into the ground and stays there as a small tree.', 'c-good'); };
  function plantDruid(z, seat, x, y) {   // mem().fruit: when it was planted, or last picked (playTime). It takes 25 minutes to bear
    const ripe = () => G.state.playTime - mem().fruit[seat] > 1500, RIPE = [' ,Y, ', 'ó\\|/ó', '\\_|_/', '  |  ', ' /|\\ '];
    const e = z.spawn({ kind: 'thing', id: 'dw-tree' + seat, x, y, solid: true, color: '#8a9a6a', name: 'a small tree', desc: 'A small tree, doing well.', sprite: ripe() ? RIPE : DRUID.tree, spriteAnchor: { x: 2, y: 4 }, footprint: true, spriteColor: (ch) => (ch === 'ó' ? '#ff9a5a' : ch === '|' ? '#8a6a44' : '#8aa85a'), verb: () => (ripe() ? 'pick the fruit' : null),
      onBump(q) { if (!ripe()) return W.logOnce('dw:tree' + seat, 'A small tree, doing well. It hasn\'t got any fruit on it yet.'); mem().fruit[seat] = G.state.playTime; G.give('druidpear', 2); q.sprite = DRUID.tree; W.log('You pick two pears, and the tree rustles.', 'c-good'); } }); clearOf(z, e);
  }
  // bramble, wherever a bolt comes down. Never over anybody, and never so that you couldn't get out again
  function grow(z, x, y) {
    const [w, h] = T.druid.bramble, S = st(z), g = { t: z.t + T.druid.stays, cells: [] }, p = z.player, c = cand(z);
    for (let Y = y - (h >> 1); Y <= y + (h >> 1); Y++) for (let X = x - (w >> 1); X <= x + (w >> 1); X++) {
      if (!z.inside(X, Y) || z.tileSolid(X, Y) || (Math.abs(X - p.x) <= 1 && Math.abs(Y - p.y) <= 1) || (c && !c.held && Math.abs(X - c.x) <= 1 && Y === c.y) || z.entityAt(X, Y, () => true)) continue; const n = Y * z.w + X; g.cells.push([n, z.cells[n]]); z.cells[n] = z.resolveTile('B', X, Y);
    }
    const seen = new Set([p.y * z.w + p.x]), q = [[p.x, p.y]]; let out = false; for (const [a, b] of q) { if (hyp({ x: a, y: b }, p) > 26) { out = true; break; } for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (b + j) * z.w + a + i; if (!seen.has(k) && !z.tileSolid(a + i, b + j)) { seen.add(k); q.push([a + i, b + j]); } } }
    if (!out) {   // it would shut you in: it doesn't take
      for (const [n, t] of g.cells) z.cells[n] = t; g.cells = []; }
    if (g.cells.length) S.grown.push(g); S.epoch++; z.invalidate(); fx.bits(z, x, y, { n: 24, glyphs: '%#\'"', colors: ['#7a9a4a', '#8cff6a'], speed: 11, life: 0.6, up: 4, w: 4, h: 2 });
  }
  function boltsFrame(z, dt) {
    const S = st(z), p = z.player;
    for (const b of S.bolts) {
      b.t += dt; const l = hyp(b, b.to), s = T.druid.bolt * dt; if (l <= s) { b.x = b.to.x; b.y = b.to.y; } else { b.x += (b.to.x - b.x) / l * s; b.y += (b.to.y - b.y) / l * s; } const X = Math.round(b.x), Y = Math.round(b.y);
      const who = z.entities.find((e) => e.kind === 'enemy' && !e.dead && e !== b.by && Math.abs(e.x - X) <= 3 && Math.abs(e.y - Y) <= 1);
      if (Math.abs(p.x - X) <= 1 && p.y === Y) { b.done = true; RL.hurt(z, { raw: RL.T.raw('forest', 'medium'), name: 'the druid\'s bolt', by: b.by, from: b.by }); if (z === W.zone && !z.dying) grow(z, p.x + (p.x < b.by.x ? -4 : 4), p.y); }
      else if (who) { b.done = true; who.stun = Math.max(who.stun || 0, 5); grow(z, who.x, who.y); W.logOnce('dw:snare', W.theName(who.name) + ' is up to its neck in bramble.', 'c-good'); }
      else if (l <= s || (z.tileSolid(X, Y) && b.t > 0.3)) { b.done = true; grow(z, X, Y); }
    }
    S.bolts = S.bolts.filter((b) => !b.done);
    for (const g of S.grown) if (z.t > g.t) { for (const [n, t] of g.cells) z.cells[n] = t; g.done = true; S.epoch++; z.invalidate(); } S.grown = S.grown.filter((g) => !g.done);
  }

  // ---------------------------------------------------------------- who comes next: one band at a time, and quiet between
  const calm = (z) => { const p = z.player; return z.dying || z.rlCarry || st(z).busy || inDark(p.x, p.y) < 1.15 || inHeart(p.x, p.y) < 1 || inHollow(p.x, p.y) < 1.5 || safeAt(z, p.x, p.y) || AT.rings.some((r) => hyp(r, p) < 40) || (p.x < 14 && Math.abs(p.y - AT.enter.y) < 5); };
  function director(z, dt) {
    const S = st(z), c = cand(z), M = mem(), p = z.player; if (!c) return;
    if (S.band) {
      const B = S.band; if (B.kind === 'kobolds') kobBand(z, B, dt); else B.t += dt;
      if (B.es.every((e) => e.dead) || (B.over && !c.ride)) { S.band = null; S.quiet = Math.max(S.quiet, rnd(c.held ? T.quiet.held : T.quiet.down)); log('quiet for', S.quiet.toFixed(0) + ' s'); } return;
    }
    // the theft: the second time you've stood it down and seen the hall, or the first time it is knocked out of your hand
    if (!M.stolen) { if (!c.held && !c.ride && !calm(z) && (M.downs >= 2 || M.knocked) && c.t > T.theft.after) { sendKobolds(z, true); return; } if (M.downs && !c.held) S.quiet = Math.max(S.quiet, 6);
      if (c.held && !calm(z) && ((S.quiet -= dt) <= 0 || hyp(p, AT.hollow) < 105)) { if (!sendKobolds(z, true)) S.quiet = 2; } return; }   // never set down: they come for your hand   // and nobody else gets in first
    if (DW.darkRun(z, dt)) return;   // the armour walks where there's no candle (forest-set.js)
    if (calm(z)) return; S.quiet -= dt; if (S.quiet > 0) return;
    S.n = S.n == null ? Math.floor(Math.random() * 2) : S.n + 1; if (step() > 0 && S.n % 4 === 1 && !S.terms && c && !c.held && !DW.guarding(z) && sendPale(z)) return; if (!(S.n % 2 === 0 || S.terms || camp(z).id !== 'hollow' ? sendWolf(z) : sendKobolds(z))) S.quiet = 3;
  }
  // ---------------------------------------------------------------- step 1: the pale kobold, and what the trees do
  // Fat, white and slow. It doesn't take your candle, it sits on it, and the round goes black. Strike it, or throw it something.
  // e.mode: come, sit, chew, off
  const step = () => RL.step('forest');
  function sendPale(z) {
    const c = cand(z), q = c && !c.held && !c.ride && spotFor(z, 'kob', c, c.w / 2 + 5); if (!q) return false; const e = foe(z, 'twkoboldpale', q.x, q.y, { mode: 'come' }); st(z).band = { kind: 'pale', es: [e], t: 0 }; log('the pale kobold from', q.x + ',' + q.y); return true;
  }
  const upOff = (z, e) => { if (st(z).sat === e) { st(z).sat = null; const c = cand(z); if (c && !c.held) c.t = Math.min(c.t, 1); } };
  act('twkoboldpale', (e, z, dt) => {
    const S = st(z), c = cand(z), p = z.player; e.mt = (e.mt || 0) + dt; e.sprite = KOB.pale; if (e.mode === 'chew') { upOff(z, e); go(e, z, e.to || (e.to = homeOf(z, e)), 8, dt, { near: 2 }); if (e.mt > 10) mode(e, 'off'); return; }
    if (e.mode === 'off') { upOff(z, e); if (go(e, z, e.to || (e.to = homeOf(z, e)), 13, dt, { near: 3 }) === true || (e.mt > 2 && away(z, e))) z.remove(e); return; }
    if (!c || c.held || c.ride) { if (e.mode === 'sit') { upOff(z, e); W.log('You pull the candle out from under the pale kobold, and it falls over backwards.', 'c-good'); mode(e, 'off'); } else if (e.mt > 9) mode(e, 'off'); return; }
    if (e.mode === 'sit') { S.sat = e; if (e.mt > 26) { W.log('The pale kobold gets up, a bit singed, and goes away.', 'muted'); mode(e, 'off'); } return; }
    if (safeAt(z, c.x, c.y) || go(e, z, c, 14, dt, { near: 1.6 }) !== true) { if (e.mt > 30) mode(e, 'off'); return; }
    e.x = c.x; e.y = c.y + (z.tileSolid(c.x, c.y + 1) || (p.x === c.x && p.y === c.y + 1) ? 0 : 1); mode(e, 'sit'); S.sat = e; fx.wave(z, c.x, c.y, { from: 40, r: 4, t: 0.4, glyphs: '·', color: '#8a6a44' }); W.logOnce('dw:sat', 'Something fat and white sits down on your candle, and the light goes out all round it.', 'c-bad'); log('the pale kobold sits on the candle');
  });
  G.data.enemies.twkoboldpale.onDamage = (e, n, o, z) => { if (e.mode === 'sit' || e.mode === 'come') { upOff(z, e); mode(e, 'off'); W.logOnce('dw:pale', 'The pale kobold gets up off your candle and pretends it was only having a rest.', 'c-good'); } return n; };
  G.data.enemies.twkoboldpale.onDeath = (e, z) => upOff(z, e);

  // A candle that has stood a while: the trees round it lean in to look, and a branch comes down, picks it up and stands it somewhere it likes better
  const LEAN = Object.assign(T, { branch: { after: 16, tell: 3, lift: 1.1, far: 27 } }).branch;
  function branchFrame(z, dt) {
    const S = st(z), c = cand(z), p = z.player, B = S.branch; if (step() < 1 || !c) return;
    if (B && B.t < LEAN.tell && (c.held || c.ride || c.x !== B.x || c.y !== B.y)) { S.branch = null; B.off = true; return; }
    if (!B) {
      if (c.held || c.ride || S.sat || c.t < LEAN.after || DW.guarding(z) || inHollow(c.x, c.y) < 1.5 || inHeart(c.x, c.y) < 1 || inDark(c.x, c.y) < 1 || safeAt(z, c.x, c.y) || (S.band && S.band.kind !== 'wolf') || (S.run && S.run.es.length)) return;
      const f = field(z, 'kob', p.x, p.y).d, q = spotFor(z, 'kob', c, LEAN.far, (x, y) => f[y * z.w + x] < 1e9 && inHollow(x, y) > 1.5 && inHeart(x, y) > 1 && inDark(x, y) > 1.2); if (!q) { c.t = 4; return; }
      const b = S.branch = { t: 0, x: c.x, y: c.y, to: q, side: q.x < c.x ? -1 : 1 }; W.logOnce('dw:lean', 'The trees round your candle are leaning in to look at it.', 'c-bad'); log('a branch for the candle at', c.x + ',' + c.y);
      // the arm: out of the leaves above, to the candle, and across to where it puts it
      fx.add(z, { life: 60, layer: 'air', anywhere: true, until: () => b.off, draw(pen) {
        const k = Math.min(1, b.t / LEAN.tell), u = Math.max(0, Math.min(1, (b.t - LEAN.tell) / LEAN.lift)), ax = b.x - b.side * 15, ay = b.y - 13, hx = b.x + (b.to.x - b.x) * u, hy = b.y - 2 + (b.to.y - b.y) * u - 9 * u * (1 - u), n = 30, m = Math.round(n * k * (b.gone ? Math.max(0, 1 - b.gone / 0.8) : 1));
        for (let i = 0; i <= m; i++) { const v = i / n, x = ax + (hx - ax) * v, y = ay + (hy - ay) * v * v + Math.sin(v * 9) * 0.6, s = (hy - ay) * 2 * v * A / ((hx - ax) || 1); pen.put(x, y, Math.abs(s) > 2.4 ? '|' : s > 0.5 ? '\\' : s < -0.5 ? '/' : '_', [122, 98, 70]); if (i % 7 === 5) pen.put(x + 1, y - 1, i % 2 ? '\'' : ',', [96, 110, 60]); }
        if (m === n) for (const [i, j, ch] of [[-1, 1, '\\'], [1, 1, '/'], [0, 0, 'Y']]) pen.put(hx + i, hy + j, ch, [146, 118, 84]);
      } }); return;
    }
    B.t += dt; if (B.gone != null) { B.gone += dt; if (B.gone > 0.8) { B.off = true; S.branch = null; } return; } if (B.t < LEAN.tell) return;
    if (!B.e) { B.e = z.spawn({ kind: 'thing', id: 'dw-branch' + z.t, x: c.x, y: c.y, solid: false, glyph: ' ', spriteOnly: true, name: 'a branch', color: '#7a6246' }); RL.candle.ride(z, B.e, { dx: 0, dy: 0 }); W.logOnce('dw:branch', 'A branch comes down, picks up your candle and puts it somewhere it likes better.', 'c-bad'); }
    const u = Math.min(1, (B.t - LEAN.tell) / LEAN.lift), r = cand(z).ride; if (!r || r.e !== B.e) { z.remove(B.e); B.gone = 0; return; } B.e.x = Math.round(B.x + (B.to.x - B.x) * u); B.e.y = Math.round(B.y + (B.to.y - B.y) * u); r.dy = -Math.round(9 * u * (1 - u));
    if (u >= 1) { z.remove(B.e); RL.candle.down(z, B.to.x, B.to.y, 'a branch'); fx.bits(z, B.to.x, B.to.y, { n: 12, glyphs: '.,\'', colors: ['#7e8a48', '#5e5040'], speed: 12, life: 0.6, up: 3 }); log('the branch puts it down at', B.to.x + ',' + B.to.y); B.gone = 0; }
  }
  G.on('playerHurt', (info) => { const z = W.zone; if (z && z.id === 'tw_dark' && info.hit && info.amount > 0 && RL.candle.have() && cand(z).held) { st(z).knock = true; st(z).hp = G.state.hp; } });

  // every frame of the wood, from forest.js
  function lifeFrame(z, dt) {
    const S = st(z), p = z.player; const due = S.later.filter((q) => z.t >= q.t); S.later = S.later.filter((q) => z.t < q.t); for (const q of due) q.fn(); if (W.zone !== z) return;
    if (dt > 0) { const w = S.was || p, k = Math.min(1, dt * 5), v = S.pace || [0, 0]; S.pace = [v[0] + ((p.x - w.x) / dt - v[0]) * k, v[1] + ((p.y - w.y) / dt - v[1]) * k]; S.was = { x: p.x, y: p.y }; }   // how you're moving, smoothed
    if (S.knock) {
      S.knock = false; const c = cand(z); if (c && c.held && !z.dying && G.state.hp < S.hp) {   // (something you wear may have had the blow instead)
        const q = RL.freeNear(z, p.x + (W.facing()[0] < 0 ? 3 : -3), p.y + 1, 8) || p; mem().knocked = true; RL.candle.down(z, q.x, q.y, 'a blow'); W.logOnce('dw:knocked', 'The blow knocks the candle out of your hand, but it lands the right way up and goes on burning.', 'c-bad'); }
    }
    lighterFrame(z, dt); director(z, dt); boltsFrame(z, dt); branchFrame(z, dt); for (const b of RL.beetle.out(z)) if (b.snuffed && hyp(b, p) < 7) { b.snuffed = b.hidden = false; }   // it had only shut its eyes S.blind = Math.max(0, S.blind - dt); S.dark = Math.max(0, S.dark - dt);
    // with the flame in your hand you know the way you came a little better than by the light of nothing at all
    const held = !!cand(z) && cand(z).held && S.blind <= 0, to = held ? T.recall : 1; S.recall = (S.recall || 1) + Math.max(-dt, Math.min(dt, to - (S.recall || 1))); z.recall = Math.round(S.recall * 10) / 10;
    z.forgot = S.blind > 0 || (inDark(p.x, p.y) < 1 && !RL.dead('knights')) ? 1 : Math.min(1, S.dark / T.theft.back);
    if (!S.crowd && RL.candle.have() && hyp(camp(z), p) < 95 && !(S.band && S.band.chased)) fill(z);
  }
  const downNow = (c) => { if (!c.by && !c.ride) mem().downs++; };
  const upNow = (c, z) => { const S = st(z); if (!S.crowd || inHollow(z.player.x, z.player.y) > 1.2) return; mem().stolen = true; S.quiet = Math.max(S.quiet, 18); if (!S.backTold) { S.backTold = true; W.log('You take the candle back, and forty eyes watch you go off with it.', 'c-good'); } };
  // blind: your own flame is no use to you either
  const cap = W.capLight; W.capLight = (z) => { const o = cap(z); return o && z.id === 'tw_dark' && z.dw && z.dw.blind > 0 ? Object.assign({}, o, { radius: 0.5 }) : o; };

  Object.assign(DW, { T, KOB, WOLF, DRUID, SPIDER, HANG, shade, st, mem, cand, hyp, foe, go, mode, act, roomFor, field, spotFor, safeAt, stands, youLit, inDark, inHeart, inHollow, camp, fill, guarding, grow, plantDruid, calm, sendPale, sendKobolds, sendWolf, lifeFrame, clearOf, lighterIn, downNow, upNow, log });
})();
