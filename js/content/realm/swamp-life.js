// The swamp (64, part 1): who lives there, and what the river does with what floats on it. Design: docs/wiki/64-swamp-labyrinth.md;
// how it plugs in: 71-realm-build.md. The plan and the courses are RL.fen (swamp.js); what all this looks like is swamp-fx.js.
(function () {
  const RL = G.realm, F = RL.fen, W = G.world, AS = W.CELL_ASPECT;
  // every number of the river, in columns and seconds
  const T = F.T = {
    raft: { rx: 5, ry: 2.4, clear: 8.5, holds: 4, gutter: 1.5, edge: 0.32, grace: 1, tip: 0.6 },   // the candle's own pad: half its width and height; how long you can rest on it, and how fast the smoke goes after that. Only its middle (`edge`) does that: on the rim it tips at once, `tip` s and the flame is going
    pad: { rx: 3, ry: 1.2, holds: 1.5, tired: 0.42, under: 4 }, // a loose pad: how long it holds you, how much less of that at the river's end, how long it stays down
    // an eddy: pads that come near slow down, are drawn in and go under sooner; the raft hangs in it for a moment and is slung out ahead of you
    whirl: { r: 13, drag: 0.6, pull: 1.6, sink: 0.9, hang: 9, slow: 0.5, sling: 2.1, out: 30 },
    lanes: [[0, 1], [-8, 0.9], [8, 0.95]],         // where loose pads come down a channel, and how fast against the middle of it
    gap: [11, 17], ahead: 80, behind: 60,          // from pad to pad; how far up and down the river from the raft there are any
    leap: 10,                                      // columns of water you clear off anything that floats: at your own pace, and carried along with what you left
    wade: 2.4, drift: 0.5, wake: 17,                           // a step in water takes this much longer; standing still you're carried at this much of its pace. wake: this near the raft, or anywhere in its smoke, the water carries you at the raft's own speed
    smoke: { hand: 12, down: 30, after: 4, breath: 1.5, thin: 0.2 },   // thin: how much less of it there is at the river's end. breath: how long smoke stays with a candle in your hand. It has to stand `after` seconds to have another
    // midges: a share of whole health each second out of the smoke, and more each second after. Set by what a run costs, not by the
    // anchors' 6% + 3% (that is seven seconds to live): twelve seconds near the river is about a third of you, the 21 s walk
    // across country nearly all. They never take the last tenth. far: how much thicker they are away from the river. keen: seconds of clean air before they have forgotten the taste of you: dart in and out, and it goes on from where it was. end: how much thicker round the raft at the river's end
    // with no candle at all they are the realm's midges, and eating doesn't outrun them: a couple of islands and no more
    bare: { first: 0.06, more: 0.03 },
    midge: { first: 0.018, more: 0.003, far: 1.7, slow: 2.5, steps: 0.4, keen: 4, calm: 1, end: 0.25, floor: 0.1, lamp: 15 },
    eddy: { every: 75, wait: 14, lost: 3, near: 15, gone: 24 },   // a raft you've lost waits in the next eddy; three in a row and it goes on to the hill
    // Step 1 (one other branch done): a cloud as big as a barn waits on one side of the raft, and then the wind takes the smoke that way.
    // Step 2: now and then the river runs backwards; and a pad with a dent in it isn't a pad
    gust: { every: 15, wait: 3, blow: 4.5, by: 8 }, cloud: { off: 20, rx: 11, ry: 9 }, turn: { every: 42, warn: 2, back: 3, pace: -0.35 }, sham: { share: 0.08, s: 1.2 },
    breeze: [{ from: 262, to: 345, side: 1 }, { from: 405, to: 535, side: -1 }],
    lee: 46,
    late: { after: 3.5, pace: 0.65 },               // out in the midges that long, and the raft drags its stalk and slows until you've caught it up
    lean: 4, fan: { each: 2, most: 8 },
  };
  F.whirls = [['reeds', 215], ['reeds', 372], ['reeds', 560], ['lake', 44], ['lake', 158], ['race', 84], ['race', 196]].map(([course, s]) => Object.assign({ course, s }, F.course(course).at(s)));
  // how far down the whole river a place on it is, 0 to 1: the weir is a bit past half way
  F.along = (o) => { const c = F.course(o.course); return c.to === 'hill' ? 0.6 + 0.4 * o.s / c.len : 0.6 * (c.from ? c.leaves + (c.joins - c.leaves) * o.s / c.len : o.s) / F.course('reeds').len; };
  F.holds = (o) => T.pad.holds * (1 - T.pad.tired * F.along(o));
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------------------------------------------------------------- what is under your feet
  const holdsYou = (o) => !o.under;
  const over = (o, x, y, rx, ry) => { const a = (x - Math.round(o.x)) / (rx + 0.3), b = (y - Math.round(o.y)) / (ry + 0.3); return a * a + b * b <= 1; };
  F.onRaft = (z, x, y) => { const r = z.sw && z.sw.raft; return !!r && over(r, x, y, T.raft.rx, T.raft.ry); };
  F.padAt = (z, x, y) => (z.sw ? z.sw.pads.find((p) => holdsYou(p) && over(p, x, y, T.pad.rx, T.pad.ry)) : null) || null;
  const footing = (z) => { const p = z.player; return F.onRaft(z, p.x, p.y) ? z.sw.raft : F.padAt(z, p.x, p.y); };
  // a tile's onStep: water has you unless something is floating there
  F.wade = (z, x, y) => {
    const sw = z.sw; if (!sw || sw.race || F.onRaft(z, x, y) || F.padAt(z, x, y) || F.onBack(z, x, y)) { if (sw) sw.leap = T.leap; return; }
    if (sw.leap > 0 && F.what(z, x, y) === 'river') { sw.leap -= Math.hypot(z.player.dx, z.player.dy * AS); return; } sw.leap = 0;
    W.cd.move *= T.wade; if (W._glide) W._glide.dur *= T.wade;
  };

  // ---------------------------------------------------------------- the river carries what floats
  // o = { course, s, d, k }: `d` columns off the middle of the course, at `k` of its pace. After a change of course it swings
  // over instead of jumping (ox, oy: what is left of the swing)
  function place(o) { const c = F.course(o.course), q = c.at(o.s); o.x = q.x - q.dy * o.d + o.ox; o.y = q.y + q.dx * o.d / AS + o.oy; o.dx = q.dx; o.dy = q.dy; return o; }
  const change = (o, id, s) => { const x = o.x, y = o.y; o.course = id; o.s = s; o.ox = o.oy = 0; place(o); o.ox = x - o.x; o.oy = y - o.y; place(o); };
  const flowing = F.flowing = () => (W.zone && W.zone.sw && W.zone.sw.pace != null ? W.zone.sw.pace : 1);
  // what an eddy does to it: its pace there. A pad goes under on its own if it's drawn into the middle
  function whirled(o, dt) {
    const E = T.whirl, late = o.lane == null ? W.zone.sw.late || 1 : 1, w = F.whirls.find((q) => q.course === o.course && o.s > q.s - E.r && o.s < q.s + E.out); if (!w) return late; const u = o.s - w.s;
    if (o.lane == null) return late < 1 ? late : u < -E.hang ? 1 : u < 0 ? E.slow : E.sling;
    if (u > E.r) return 1; const near = 1 - Math.abs(u) / E.r; o.d -= o.d * Math.min(1, E.pull * near * dt); o.t += E.sink * near * dt; if (!o.under && o.t >= F.holds(o)) { o.under = T.pad.under; if (F.sank) F.sank(W.zone, o); } return 1 - E.drag * near;
  }
  // which way at a parting: `pick(ids)` gives the channel to take. The main stream is always one of them
  function float(o, dt, pick) {
    const c = F.course(o.course), was = o.s; o.s = Math.max(2, o.s + c.v * o.k * whirled(o, dt) * flowing() * dt); const e = Math.exp(-dt / 0.9); o.ox *= e; o.oy *= e;
    const side = F.courses.find((q) => q.from === o.course && q.leaves < c.len && was < q.leaves && o.s >= q.leaves);
    if (side && pick([o.course, side.id]) === side.id) return change(o, side.id, 0);
    if (o.s >= c.len) { if (c.to === 'hill') { o.s = c.len; place(o); return void (o.home = true); } if (c.to === 'fork') return change(o, pick(['lake', 'race']), 0); return change(o, 'reeds', c.joins); }
    place(o);
  }

  // the raft shoulders loose pads aside: what lies under its rim would hold you up as the raft, and put the smoke out, while you
  // thought you were beside it. Each goes round on the side it came up on
  function aside(q, r) {
    const a = q.x - r.x, b = (q.y - r.y) * AS, along = a * r.dx + b * r.dy, lat = b * r.dx - a * r.dy, C = T.raft.clear; if (Math.abs(along) >= C) { q.side = 0; return; }
    const want = Math.sqrt(C * C - along * along); if (!q.side) q.side = Math.sign(lat) || 1; if (lat * q.side >= want) return;
    const by = q.side * want - lat; q.x -= r.dy * by; q.y += r.dx * by / AS;
  }

  // ---------------------------------------------------------------- what the other branches' ends have done to it
  F.step = () => RL.step('swamp');
  const once = F.once = (z, key, text, cls) => { const t = z.sw.saidSo = z.sw.saidSo || {}; if (!t[key]) { t[key] = true; W.log(text, cls); } };   // once a crossing (W.logOnce only waits four seconds)
  function worse(z, dt) {
    const sw = z.sw, n = sw.calm ? 0 : F.step(), r = sw.raft, U = T.turn, adrift = !r.moored && !r.home && F.cargo(z), q = 1 - Math.exp(-dt * 2.2);
    // the open middle of the reeds: wind over the river, first from one bank and then from the other. The clean air is on that side of the raft
    const br = T.breeze.find((q) => r.course === 'reeds' && r.s > q.from && r.s < q.to); if (br && adrift && !sw.calm2) once(z, 'breeze', 'There\'s wind on this stretch. It pushes the smoke over the side of the raft.', 'c-acc');
    if (br && adrift) { const g = sw.gust = sw.gust || { t: 4, side: 1, k: 0, at: 0 }; if (g.side !== br.side) { g.k -= q * 1.5 * g.k; if (g.k < 0.1) g.side = br.side; } else g.k += (0.8 - g.k) * q * 0.6; g.at *= 1 - q; g.t = 4; g.nx = -r.dy * g.side; g.ny = r.dx * g.side / AS; }
    else if (n > 0 && adrift) {
      const E = T.gust, g = sw.gust = sw.gust || { t: 4, side: 1, k: 0, at: 0 }; g.t += dt; if (g.t > E.every) { g.t = 0; g.side = -g.side; }
      const come = g.t < E.wait + E.blow, blow = g.t > E.wait && come; if (g.t > E.wait && g.t - dt <= E.wait) W.logOnce('sw:gust', 'The wind gets up and leans on the smoke, and pushes it over to where they\'re waiting.', 'c-bad');
      g.k += ((blow ? 1 : 0) - g.k) * q; g.at += ((come ? 1 : 0) - g.at) * q * 0.7; g.nx = -r.dy * g.side; g.ny = r.dx * g.side / AS;
    } else if (sw.gust) { sw.gust.k *= 1 - q; sw.gust.at *= 1 - q; }
    if (n > 1 && adrift) {
      sw.turnT = (sw.turnT == null ? U.every * 0.55 : sw.turnT) - dt; if (sw.turnT < -U.back) sw.turnT = U.every; const back = sw.turnT < 0, slack = sw.turnT < U.warn;
      if (back && sw.turnT + dt >= 0) { W.logOnce('sw:turn', 'The river stops, thinks about it, and goes back the way it came.', 'c-bad'); console.log('[swamp] the river turns'); }
      sw.pace = (sw.pace == null ? 1 : sw.pace) + ((back ? U.pace : slack ? 0.15 : 1) - (sw.pace == null ? 1 : sw.pace)) * q;
    } else sw.pace = 1;
    sw.flow = (sw.flow || 0) + dt * sw.pace;
  }
  // how far the wind has the smoke over, in cells; and the cloud that is waiting there
  F.blown = (z) => { const g = z.sw && z.sw.gust, c = RL.candle.where(z); return g && c && !c.held ? [g.nx * g.k * T.gust.by, g.ny * g.k * T.gust.by] : [0, 0]; };
  F.cloud = (z) => { const g = z.sw && z.sw.gust; if (!g || g.at < 0.05) return null; const r = z.sw.raft, o = T.cloud.off + (1 - g.at) * 30; return { x: r.x + g.nx * o, y: r.y + g.ny * o, k: g.at }; };
  F.inCloud = (z, x, y) => { const c = F.cloud(z); return !!c && c.k > 0.5 && ((x - c.x) / T.cloud.rx) ** 2 + ((y - c.y) * AS / T.cloud.ry) ** 2 < 1; };
  // a pad with a dent in it: somebody is lying under it with their arms up
  function sprung(z, o) { o.under = T.pad.under; o.t = 0; W.fx.bits(z, o.x, o.y, { n: 16, glyphs: 'ψ°.\'', colors: ['#c8d8c0', '#6ab094'], speed: 14, life: 0.5, up: 6 }); F.sank(z, o); W.hurtPlayer(RL.T.raw('swamp', 'light'), 'the drowned'); W.status.add('slowed', { s: T.sham.s }); W.logOnce('sw:sham', 'It isn\'t a pad. It has hands, and they have your ankles.', 'c-bad'); }

  // ---------------------------------------------------------------- loose pads
  const span = (o) => o.s;
  const newPad = (course, s, lane) => { const [d, k] = T.lanes[lane]; return place({ course, s, lane, d: d * F.course(course).w / 10 + rnd(-0.8, 0.8), k, ox: 0, oy: 0, t: 0, under: 0, up: 1, n: Math.floor(Math.random() * 1000), sham: lane > 0 && F.step() > 1 && s > 40 && Math.random() < T.sham.share }); };
  // the stretch of water the pads are kept on: the raft's course, and the start of whatever comes next
  function stock(z) {
    const sw = z.sw, r = sw.raft, c = F.course(r.course), next = c.to === 'fork' ? ['lake', 'race'] : c.to === 'reeds' ? ['reeds'] : [], runs = [[r.course, Math.max(4, r.s - T.behind), Math.min(c.len - 3, r.s + T.ahead)]];
    if (r.s + T.ahead > c.len) for (const id of next) { const a = id === 'reeds' ? c.joins : 0; runs.push([id, a, a + r.s + T.ahead - c.len]); }
    for (const q of F.courses) if (q.from === r.course && q.leaves < c.len && Math.abs(q.leaves - r.s) < T.ahead) runs.push([q.id, 6, Math.min(q.len, 60)]);
    sw.pads = sw.pads.filter((p) => !p.home && runs.some((q) => q[0] === p.course && p.s >= q[1] - 12 && p.s <= q[2] + 12));
    for (const [id, a, b] of runs) T.lanes.forEach((_, lane) => {
      const have = sw.pads.filter((p) => p.course === id && p.lane === lane).map(span).sort((x, y) => x - y), all = [a - 9].concat(have, [b + 9]);
      for (let i = 1; i < all.length; i++) { let s = all[i - 1]; for (;;) { s += rnd(T.gap[0], T.gap[1]); if (s > all[i] - T.gap[0] || s > b) break; if (s < a) continue; const p = newPad(id, s, lane), what = F.what(z, Math.round(p.x), Math.round(p.y)); if ((what === 'river' || what === 'still') && Math.hypot(p.x - r.x, (p.y - r.y) * AS) > 10 && sw.pads.every((o) => Math.hypot(o.x - p.x, (o.y - p.y) * AS) > 6.5)) { p.up = sw.t > 0.1 ? 0 : 1; sw.pads.push(p); } } }
    });
  }

  // ---------------------------------------------------------------- each step of the world
  const JAR = 'gloambeetle', far = (p) => Math.hypot(p.x - F.mooring.x, (p.y - F.mooring.y) * AS);
  const stalk = (z, on) => { const k = z.find('sw_stalk'); if (!on && k) z.remove(k); else if (on && !k) z.spawn(Object.assign({}, def.entities.find((e) => e.id === 'sw_stalk'))); };
  // written once a second, read by F.enter
  function keep(z) { const sw = z.sw, r = sw.raft, p = z.player, m = sw.meet; z.data.swTrip = { x: p.x, y: p.y, course: r.course, s: Math.round(r.s), moored: r.moored, home: !!r.home, open: !!m.open, thieves: !!m.thieves, back: !!m.back, backDone: !!m.backDone, fans: F.fans(z) }; }
  // you're at the jetty and the raft is somewhere far down the river with nothing on it: there is another one, and the river is as it was
  function moorAgain(z) {
    const sw = z.sw, m = F.course('reeds').at(0); for (const e of sw.meet.line || []) if (!e.dead) z.remove(e); for (const e of sw.pair || []) if (e && !e.dead) z.remove(e); sw.pair = sw.thief = null; sw.pads = [];
    Object.assign(sw.raft, { course: 'reeds', s: 0, d: 0, ox: 0, oy: 0, x: m.x, y: m.y, dx: m.dx, dy: m.dy, moored: true, home: false, t: 0, lean: 0, missed: 0, eddy: null, eddyN: null }); sw.meet = {}; stalk(z, true); stock(z); if (F.meetLine) F.meetLine(z); console.log('[swamp] another raft at the jetty');
  }
  // the beetles on its rim come back to your jar
  F.homeBeetles = (z) => { const L = RL.beetle.out(z).filter((b) => b.fan); for (const b of L) z.remove(b); if (L.length) { G.give(JAR, L.length, true); W.log(L.length > 1 ? 'The beetles come back off the raft and into your jar.' : 'The beetle comes back off the raft and into your jar.', 'c-good'); } };
  F.enter = (z) => {
    const m = F.course('reeds').at(0);
    z.sw = { t: 0, pads: [], stockT: 0, push: null, breath: T.smoke.breath, meet: {}, stung: { s: 0, k: 0, on: false }, raft: { course: 'reeds', s: 0, d: 0, k: 1, ox: 0, oy: 0, x: m.x, y: m.y, dx: m.dx, dy: m.dy, moored: true, t: 0, lean: 0, missed: 0 }, carry: [0, 0], leap: 0, off: [0, 0] };
    z.sw.raft.body = { id: 'the raft', x: Math.round(m.x), y: Math.round(m.y) };
    // come in anywhere but by the jetty and there is a raft near you: at the hill it is where they all end up
    const r = z.sw.raft, p = z.player, H = F.hill, b = F.build(), i = p.y * z.w + p.x, was = z.data.swTrip;
    // the same place you left (a reload): the voyage as it was, with what is already behind you
    if (was && Math.hypot(p.x - was.x, (p.y - was.y) * AS) < 8) { Object.assign(r, { course: was.course, s: was.s, moored: !!was.moored, home: !!was.home }); if (!was.moored) place(r); for (const k of ['open', 'thieves', 'back', 'backDone']) if (was[k]) z.sw.meet[k] = true; if (was.fans) G.give(JAR, was.fans, true); }
    else if (Math.hypot(p.x - H.landing.x, (p.y - H.landing.y) * AS) < 20 || Math.hypot((p.x - H.x) / H.rx, (p.y - H.y) / H.ry) < 1.1) Object.assign(place(Object.assign(r, { course: 'lake', s: F.course('lake').len })), { moored: false, home: true });
    else if (far(p) > 25 && !(p.x < 60 && p.y < 45) && b.C[i] >= 0) Object.assign(place(Object.assign(r, { course: F.courses[b.C[i]].id, s: b.S[i] })), { moored: false });
    z.sw.raft.body.x = Math.round(r.x); z.sw.raft.body.y = Math.round(r.y);
    z.data.swTrip = null; if (!r.moored) stalk(z, false);
    stock(z); if (F.paint) F.paint(z); if (F.meetEnter) F.meetEnter(z); if (F.setEnter) F.setEnter(z);
  };
  // the candle is on it: a raft without one stays about where it is
  F.cargo = (z) => { const c = RL.candle.where(z); return !!c && !c.held && !!c.ride && c.ride.e === z.sw.raft.body; };
  F.castOff = (z) => { const r = z.sw.raft; if (!r.moored) return; r.moored = false; const k = z.find('sw_stalk'); if (k) z.remove(k); console.log('[swamp] cast off'); };
  // which way a parting goes: -1 left, 1 right of the way the water runs
  const sideOf = (from, at, id) => { const a = F.course(from).at(Math.min(at, F.course(from).len)), b = F.course(id).at(14); return Math.sign(a.dx * (b.y - a.y) * AS - a.dy * (b.x - a.x)) || 1; };
  function choice(z, ids) {
    const r = z.sw.raft, seen = z.data.swSeen || {}; if (z.sw.push) return ids.includes(z.sw.push) ? z.sw.push : ids[0];       // tests
    if (ids.includes('race')) return r.lean ? ids.slice().sort((a, b) => (sideOf('reeds', 1e9, a) - sideOf('reeds', 1e9, b)) * r.lean)[1] : seen.lake && !seen.race ? 'race' : 'lake';   // not pushed: the one you haven't been down
    return r.lean && sideOf(r.course, F.course(ids[1]).leaves, ids[1]) === r.lean ? ids[1] : ids[0];
  }
  function steer(z, ids) { const r = z.sw.raft, to = choice(z, ids); if (to !== r.course) { (z.data.swSeen = z.data.swSeen || {})[to] = true; r.lean = 0; console.log('[swamp] the raft takes', to); } return to; }
  // the parting ahead of the raft and the way it would go there now, for the picture: { id, s: where on it the picture starts } or null
  F.ahead = (z) => {
    const r = z.sw.raft, c = F.course(r.course); if (r.moored || r.home || !F.cargo(z)) return null; if (c.to === 'fork' && c.len - r.s < 55) return { id: choice(z, ['lake', 'race']), s: 0 };
    const q = F.courses.find((k) => k.from === r.course && k.leaves < c.len && k.leaves > r.s && k.leaves - r.s < 45); if (!q) return null; const id = choice(z, [r.course, q.id]); return { id, s: id === q.id ? 0 : q.leaves };
  };
  // is the river free to take it? the weir and what comes up in the lake say no; so does having lost you
  function held(z, dt) {
    const sw = z.sw, r = sw.raft, p = z.player, E = T.eddy, far = Math.hypot(p.x - r.x, (p.y - r.y) * AS); if (r.moored || r.home || !F.cargo(z)) return true;
    if (F.stopped && F.stopped(z, dt)) return true;
    if (far < E.near) { r.missed = 0; r.eddy = null; }
    const n = Math.floor(r.s / E.every); if (r.eddyN !== r.course + n) { const first = r.eddyN == null; r.eddyN = r.course + n; if (!first && far > E.gone && (r.missed || 0) < E.lost) { r.eddy = { t: 0 }; r.missed = (r.missed || 0) + 1; W.logOnce('sw:eddy', 'Down the river the raft has caught in an eddy, and is going round and round in it.'); console.log('[swamp] eddy', r.missed); } }
    if (r.eddy && (r.eddy.t += dt) > E.wait) r.eddy = null; return !!r.eddy;
  }
  // the ground under you went (dx, dy) cells: so do you, unless something solid is in the way
  F.change = (o, id, s) => change(o, id, s);
  const drift = F.drift = (z, vx, vy, dt, secs) => { const c = z.sw.carry; c[0] += vx * dt; c[1] += vy * dt; const a = Math.trunc(c[0]), b = Math.trunc(c[1]); c[0] -= a; c[1] -= b; bear(z, a, b, secs); };
  // against something solid you slide round it, on whichever side is nearer
  function bear(z, dx, dy, secs) { const p = z.player; if (!dx && !dy) return; let x = p.x + dx, y = p.y + dy; const no = (a, b) => !z.inside(a, b) || z.tileSolid(a, b) || !!z.entityAt(a, b, (e) => e.solid);
    if (no(x, y)) { let to = null; for (let n = 1; n <= 4 && !to; n++) for (const e of [1, -1]) { const a = Math.abs(dx) >= Math.abs(dy) ? [0, n * e] : [n * e, 0]; if (!to && !no(p.x + a[0], p.y + a[1]) && !no(p.x + dx + a[0], p.y + dy + a[1])) to = [p.x + a[0], p.y + a[1]]; } if (!to) return; x = to[0]; y = to[1]; }
    W.glideTo(z, x, y, secs); p.x = x; p.y = y; G.state.pos = { x, y }; }
  F.frame = (z, dt) => {
    const sw = z.sw, p = z.player; if (!sw) return; sw.t += dt;
    if (z.dying) return; worse(z, dt); const r = sw.raft, on = footing(z), was = on ? [Math.round(on.x), Math.round(on.y)] : null;
    // you come aboard from one side, and that shoves it over towards the other: that is how you choose at a parting
    if (on === r && sw.on !== r && !r.moored && !r.home && sw.t > 0.5) { const side = Math.sign(r.dx * (p.y - r.y) * AS - r.dy * (p.x - r.x)); if (side && r.lean !== -side) { r.lean = -side; F.bump && F.bump(z, side); } } sw.on = on;
    r.d += (r.lean * T.lean * F.course(r.course).w / 10 - r.d) * Math.min(1, dt * 1.5);
    sw.late = sw.stung.s > T.late.after && (p.x - r.x) * r.dx + (p.y - r.y) * AS * r.dy < 0 ? T.late.pace : 1;   // only for somebody behind it: ahead of it, it would never reach you
    r.still = held(z, dt); if (!r.still) { float(r, dt, (ids) => steer(z, ids)); if (r.home) { r.lean = 0; r.d = 0; F.homeBeetles(z); W.log('The raft bumps on the bank under a round green hill, and stays there.', 'c-acc'); } } else if (!r.moored && !r.home && !sw.tow) { place(r); if (r.eddy) { r.x += Math.sin(sw.t * 1.6) * 3; r.y += Math.cos(sw.t * 1.6) * 1.2; } }
    r.body.x = Math.round(r.x); r.body.y = Math.round(r.y);
    const l0 = sw.last || [r.x, r.y], hyp = Math.hypot(r.x - l0[0], (r.y - l0[1]) * AS) / Math.max(dt, 1e-3); sw.vel = hyp > 34 ? [0, 0] : [(r.x - l0[0]) / dt, (r.y - l0[1]) / dt]; sw.last = [r.x, r.y];
    const beside = F.cargo(z) && !r.moored && !r.home && F.what(z, p.x, p.y) !== 'dry' && (Math.hypot(p.x - r.x, (p.y - r.y) * AS) < T.wake || F.inSmoke(z, p.x, p.y));
    for (const q of sw.pads) { if (q.k0 == null) q.k0 = q.k; const by = q.course === r.course && Math.hypot(q.x - r.x, (q.y - r.y) * AS) < T.wake + 3 && F.cargo(z); q.k += ((by && !r.still ? r.k * sw.late : q.k0) - q.k) * Math.min(1, dt * 2);   // leaves beside the raft keep its pace too: a passing one doesn't carry you off
      if (!q.home) float(q, dt, (ids) => (ids.includes(r.course) && r.course !== 'reeds' ? r.course : q.n % 3 ? ids[0] : ids[1])); aside(q, r); if (F.onBack(z, Math.round(q.x), Math.round(q.y))) q.under = Math.max(q.under, 0.5);   // what comes up from below tips them over
      if (q.up < 1) q.up = Math.min(1, q.up + dt * 1.5); if (q.under > 0 && (q.under -= dt) <= 0) { q.under = 0; q.t = 0; q.up = 0; } if (q !== on && q.t > 0 && !q.under) q.t = Math.max(0, q.t - dt); }
    if (on) {
      if (on.sham && !on.under) sprung(z, on);
      bear(z, Math.round(on.x) - was[0], Math.round(on.y) - was[1], 0.09); on.t += dt;
      if (on !== r && !on.under && on.t >= F.holds(on)) { on.under = T.pad.under; if (F.sank) F.sank(z, on); }
      sw.carry = [0, 0]; sw.leap = T.leap; const v = on.moored || on.home || on.still ? 0 : F.course(on.course).v * on.k * flowing(); sw.off = [on.dx * v, on.dy * v / AS];
    } else if (sw.leap > 0 && F.what(z, p.x, p.y) === 'river') {   // in the middle of a leap: you keep the pace of what you jumped from
      if (W._stillT > 0.15) sw.leap = 0; else drift(z, sw.off[0], sw.off[1], dt, 0.09);
    } else if (W._stillT > 0.4 && !beside && !F.onBack(z, p.x, p.y) && !(F.inSmoke(z, p.x, p.y) && !F.cargo(z) && !RL.candle.where(z).held)) {   // standing in the stream: it takes you along, but never out of the smoke of a candle that stands on land
      const m = F.build(), i = p.y * z.w + p.x, what = F.what(z, p.x, p.y), c = F.courses[m.C[i]];
      if (what === 'river' && c && m.near[i] <= 0) { const q = c.points[Math.round(m.S[i])], v = c.v * T.drift * flowing(); drift(z, q.dx * v, q.dy * v / AS, dt, 0.14); }
    }
    // Clean air goes at the speed of the water, and in it so do you: near the raft the river carries you at the raft's own pace, so
    // standing still beside it you stay beside it (three strangers out of three found keeping pace a chore, 25 December)
    if (beside && !on && W._stillT > 0.6 && !r.still) once(z, 'beside', 'The water takes you along with the raft, at the raft\'s own pace.', 'c-acc');
    if (beside && !on && !(sw.leap > 0) && !F.onBack(z, p.x, p.y)) { const a = r.x - p.x, b = (r.y - p.y) * AS, l = Math.hypot(a, b) || 1, k = r.still ? 0 : Math.max(0, Math.min(5, l - 8)); drift(z, sw.vel[0] + a / l * k, sw.vel[1] + b / l * k / AS, dt, 0.1); }   // and towards it a little, or a bend would leave you on the bank
    // each time you step aboard there's a second to set the candle down in, rim or not
    if (on === r) { if (r.off > 0.3) { r.since = 0; r.t = Math.min(r.t, T.raft.holds - T.raft.grace); } r.off = 0; r.since = (r.since || 0) + dt; } else r.off = (r.off || 0) + dt;
    if (on === r && r.since > T.raft.grace && !r.moored && !r.home && ((p.x - Math.round(r.x)) / T.raft.rx) ** 2 + ((p.y - Math.round(r.y)) / T.raft.ry) ** 2 > T.raft.edge) r.t = Math.max(r.t + dt * 2, T.raft.holds - T.raft.tip);
    if (on !== r) { r.t = Math.max(0, r.t - dt * 2.5); if (!r.t) r.told = false; } else if (r.moored || r.home) r.t = 0; else if (r.t > T.raft.holds && !r.told) { r.told = true; W.log(r.toldN ? 'It dips again, and the smoke goes.' : 'The raft dips under you, and the smoke goes out of the candle.', 'c-bad'); r.toldN = true; }
    r.t = Math.min(r.t, T.raft.holds + T.raft.gutter);
    if (F.meet) F.meet(z, dt); if (F.setFrame) F.setFrame(z, dt); bite(z, dt);
    if ((sw.stockT -= dt) <= 0) { sw.stockT = 0.3; stock(z); }
    if ((sw.keepT = (sw.keepT || 0) + dt) > 1) { sw.keepT = 0; if (!r.moored && !F.cargo(z) && far(p) < 25 && far(r) > 90) moorAgain(z); keep(z); }
  };
  // ---------------------------------------------------------------- midges
  F.lamps = (z) => z.entities.filter((e) => e.kind === 'twround' && (e.isLit || e.lit || (z.data.round || {})[e.id]));
  F.safe = (z, x, y) => F.inSmoke(z, x, y) || F.onBack(z, x, y) || x < 24 || (z.sw.pot && z.sw.pot.good && F.inLake(x, y)) || F.lamps(z).some((e) => Math.hypot(e.x - x, (e.y - y) * AS) < T.midge.lamp);
  // the lee of the hill, from where the raft lands to the hole: a candle picked up smoking there stays so, and nobody is caught between the two
  F.inLee = (x, y) => Math.hypot(x - F.hill.hole.x, (y - F.hill.hole.y) * AS) < T.lee;
  F.inLake = (x, y) => { const L = F.lake; return ((x - L.x) / (L.rx * 1.2)) ** 2 + ((y - L.y) / (L.ry * 1.2)) ** 2 < 1; };
  F.thick = (z, x, y) => { const n = F.build().near[y * z.w + x], far = Math.min(1, Math.max(0, n - 6) / 34); return (1 + (T.midge.far - 1) * far) * (1 + T.midge.end * (z.sw.raft.home || !F.cargo(z) ? 0 : F.along(z.sw.raft))) * (z.sw.pot && !z.sw.pot.good ? 1.5 : 1); };
  function bite(z, dt) {
    const p = z.player, M = T.midge, out = !F.safe(z, p.x, p.y), k = F.thick(z, p.x, p.y), grow = M.more * (F.step() ? M.steps : 1), next = (M.first + grow * z.sw.stung.s) * k, bare = !RL.candle.have(), low = !bare && G.state.hp <= G.stats().maxHp * (M.floor + next);
    const s = z.sw.stung = RL.wear(z, dt, out && !low, { name: 'the midges', first: bare ? T.bare.first : M.first * k, more: bare ? T.bare.more : grow * k, safe: out ? M.keen : M.calm }); s.out = out;
    if (out && s.s > M.slow) W.status.add('slowed', { s: 0.4 });
  }
  F.drop = () => { const z = W.zone, H = F.hill.hole; if (!F.inSmoke(z, z.player.x, z.player.y)) { W.logOnce('sw:lid', 'The midges lie over the hole as thick as a lid. You push, and they push back.', 'c-bad'); W.knock(-1, 0, 2); return; } if (!z.sw.fell) { z.sw.fell = true; console.log('[swamp] down the hole'); F.homeBeetles(z); G.realm.go('laby'); z.sw.fell = false; } };

  // the candle stood on the raft goes with it (RL.candle.ride only reads x, y of what carries it)
  const def = G.data.zones.tw_swamp;
  def.candle = { kind: 'smoke', paints: true, hand: T.smoke.hand, down: T.smoke.down, after: T.smoke.after, width(w, c, z) {
    const sw = z.sw; if (!sw) return w; if (c.held) return w * Math.min(1, sw.breath / 0.7); if (c.ride && c.ride.carried) return w * 0.5;
    if (!F.cargo(z)) return w; return Math.max(0, 1 - Math.max(0, sw.raft.t - T.raft.holds) / T.raft.gutter) * (w * (1 - T.smoke.thin * F.along(sw.raft)) + (c.t >= T.smoke.after ? F.fans(z) * T.fan.each : 0));
  }, onTick(c, dt, z) { const sw = z.sw; if (sw) { if (c.held) { const lee = F.inLee(z.player.x, z.player.y); if (lee && sw.breath > 0) once(z, 'lee', 'The hill keeps the wind off, and the candle goes on smoking in your hand.', 'c-acc'); sw.breath = Math.max(0, sw.breath - (z.player.x < 24 || lee ? 0 : dt)); } else if (c.t >= T.smoke.after) sw.breath = T.smoke.breath; } if (!c.held && !c.ride && z.sw && F.onRaft(z, c.x, c.y)) { const t = c.t; RL.candle.ride(z, z.sw.raft.body); c.t = t; console.log('[swamp] the candle is on the raft'); } } };
  F.inSmoke = (z, x, y) => { const c = RL.candle.where(z); if (!c || c.w <= 3 || F.inCloud(z, x, y)) return false; const [a, b] = F.blown(z); return RL.candle.lit(z, x - a, y - b); };
  // a beetle let go near the raft settles on its rim and fans; eight at most. A blow sends them off
  F.fans = (z) => Math.min(T.fan.most, RL.beetle.out(z).filter((b) => b.fan).length);
  def.beetleOut = (b, z) => {
    const r = z.sw && z.sw.raft; if (!r) return false; if (b.fan == null && !b.shy) { if (!F.cargo(z) || Math.hypot(b.x - r.x, (b.y - r.y) * AS) > 16 || F.fans(z) >= T.fan.most) return false; const used = RL.beetle.out(z).map((q) => q.fan); b.fan = [1, 2, 3, 4, 5, 6, 7, 8].find((n) => !used.includes(n)); W.logOnce('sw:fan', 'The beetle settles on the rim of the raft and starts fanning, and the smoke spreads.', 'c-good'); }
    if (b.fan == null) return false; const a = b.fan / 8 * Math.PI * 2; b.sat = false; b.x = Math.round(r.x + Math.cos(a) * (T.raft.rx + 1)); b.y = Math.round(r.y + Math.sin(a) * (T.raft.ry + 0.4)); return true;
  };
  G.on('playerHurt', (info) => { const z = W.zone; if (!z || z.id !== 'tw_swamp' || !info.hit) return; const flew = RL.beetle.out(z).filter((b) => b.fan); if (flew.length) W.log(flew.length > 1 ? 'That has frightened the beetles off the raft. They\'ll be sitting about in the reeds.' : 'That has frightened the beetle off the raft. It\'ll be sitting about in the reeds.', 'c-bad'); for (const b of flew) if (b.fan) { b.fan = null; b.shy = true; RL.beetle.go(b, Math.random() < 0.5 ? 1 : -1, 0); } });
  // the raft's stalk, at the end of the jetty
  G.registerEntityKind('swstalk', { layer: 2, verb: () => 'cut it', defaults: { glyph: '≈', color: '#c8d880', solid: true, name: 'the raft\'s stalk', desc: 'A stalk as thick as your arm. It goes from the raft down into the mud under the jetty.' },
    onBump(e, z) { if (!F.cargo(z)) return W.logOnce('sw:stalk', 'You could cut it, but then the raft would go, and there\'s nothing on it yet.'); W.log(F.onRaft(z, z.player.x, z.player.y) ? 'You cut the stalk, and the raft goes, with you on it.' : 'You cut the stalk, and the raft goes without you.', 'c-acc'); F.castOff(z); } });

  def.entities.push({ kind: 'swstalk', id: 'sw_stalk', x: 40, y: F.jetty.y });
  def.entities.push({ kind: 'swotter', id: 'sw_otter', home: true, x: 108, y: 134 });
})();
