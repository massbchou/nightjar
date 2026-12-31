// THREE MORE RARE PLACES OF THE FAR CELLARS (docs/wiki/78-lich-extension.md section 6a; the rules every rare place keeps are at the head of rares.js). Tests: tools/lib/cellars-rares2.js, bots: tools/lib/cellars-rares2-bots.js.
//
// celwall, THE WALL OF CANDLES. Fourteen candles, one for each person who worked in the house; one of them doesn't burn like the rest, and that's the one to blow out.
//   1. A candle does five ordinary things: leans with the draught, ducks as a gust goes along the wall, leans away from you, smokes upward, lights its plate. The wrong one fails at exactly one of them, and which is rolled.
//   2. Five walls, one after another. Each is paid as it's done; then the wall is dark until YOU light it again, so you stop whenever you like. The fifth has a haul behind it.
//   3. The candles burn down while you look (that's the clock, and you can see it), faster every time; from the third wall on two of the draughts blow at once.
//   4. Blow out somebody who's still here and they come down off the wall with their candle and fight you, and the rest burn shorter. Three, or the wax running out, and it's all over.
//   5. A beetle let go shows you four candles that are all right, once a wall.
//   Not like: the cups (follow one thing), the silk tree (trace a line). Here you compare a whole field, and walking past it is one of the ways of asking.
//
// celundertaker, THE UNDERTAKER. You lie in a box your size and stay still while things come to see you.
//   1. Any key at all is a movement. Between two visitors it gets you up, paid; while one is with you it gives you away, and what was put by is lost.
//   2. Two things you must move for, both said before you lie down: the lid once it's past the red mark, a hand once all five fingers are over the edge. Too soon is a movement, too late and it has you.
//   3. Both have a double that stops one short: a lid that slides back, a hand with four fingers and a flower.
//   4. Eight visits; the last three are two visitors at once. What is put by grows with each, and lying still is how you say "go on".
//   5. The end is the box itself, to keep (farbox, below): once a trip you can get into it and be taken back to where you came in. After that a haul.
//   Not like: the giant (you choose each risk with a hand in a pocket), the apple (they move when you do). Here nothing happens unless you do something, and that's the hard part.
//
// celdark, THE DARK STORE. The household kept the dark in jars, and one has got out. Six armfuls to carry to the front room, one at a time.
//   1. Your lantern hardly shows in there. Light is the candle stands (you may light any), and one of them lit is also what the spilt dark goes to and puts out.
//   2. It hunts by sound (the third time it catches you the door is bolted): stone gets louder the more steps you take in a row and quiet again when you stop, carpet is quiet, broken glass is very loud, and an armful makes all three louder and you slower. Picking one up takes a moment and rustles. Standing still makes no sound. Shelves hide you.
//   3. You know where it is from the jars that clink beside it, its marks on the floor near you, and candles going out. Against a light you see it whole.
//   4. Each armful makes it faster, from slower than you to a bit faster. If it catches you it hits hard, that armful is gone, and you're thrown back into the front room.
//   5. A beetle let go draws it off; a flash stops it for a moment and tells it where you are.
//   Not like: the hourglass (a clock and ambushes), the star (one thing, in the open, fighting). Nothing here can be fought and there's no clock but its own.
(function () {
  const FAR = G.farground, W = G.world, L = G.lich, RL = G.realm, TWL = G.twilight, M = TWL.life, fx = W.fx, T = FAR.themes.cellars, AS = W.CELL_ASPECT, NB = '\u00a0';
  const say = (t, c) => W.log(t, c || 'c-acc'), sd = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS), X = (q, x) => (q.flip ? q.x + q.w - 1 - x : q.x + x), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const dice = (salt) => { const r = G.mapkit.rng((FAR.trip().seed ^ salt) >>> 0); r(); r(); return r; }, inside = (q, p, m = 0) => p.x >= q.x - m && p.x < q.x + q.w + m && p.y >= q.y - m && p.y < q.y + q.h + m;
  const some = (r, n) => { const b = {}, l = T.extra; for (let k = 0; k < n; k++) { const id = l[Math.floor(r() * l.length)]; b[id] = (b[id] || 0) + 1; } return b; }, pay = (z, b, at) => { for (const [id, n] of Object.entries(b)) FAR.find(z, id, n, at); FAR.notYet(); return FAR.said(b); };
  const hit = (z, how, name, o) => M.hurt(RL.T.raw('lich', how) * FAR.hard(), name, null, o);
  const pic = (pen, x, y, rows, col, bg) => rows.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ') pen.put(x + i, y + j, c === '¬' ? NB : c, typeof col === 'function' ? col(c, i, j) : col, bg); }));
  const lamp = (z, id, x, y, l) => z.spawn({ kind: 'cellight', id, x, y, light: l });
  G.registerEntityKind('cellight', { layer: 0, verb: () => null, defaults: { solid: false, glyph: NB, color: '#ffd890', name: 'candlelight', desc: '' } });
  const CANDLE = '#ffcf80';

  // ================================================================ THE WALL OF CANDLES
  const C = { n: 14, x0: 7, step: 6, w: 92, h: 25, secs: [60, 52, 48, 45, 42], pay: [2, 3, 4, 6], wrongs: 3, cut: 4, shows: 4 };
  const NAMES = ['HOB', 'GUS', 'NELL', 'WINN', 'JOSS', 'FERN', 'BEA', 'ODA', 'TAM', 'SAL', 'PIP', 'LUM', 'DORY', 'KIT'], nice = (i) => NAMES[i][0] + NAMES[i].slice(1).toLowerCase();   // the same order as G.lich.FOLK: footman, coachman, nurse...
  const LAWS = ['draught', 'gust', 'you', 'smoke', 'glow'], BLOWN = ['draught', 'gust', 'you'], cx = (q, i) => X(q, C.x0 + i * C.step), which = (q, x) => { let b = 0; for (let i = 1; i < C.n; i++) if (Math.abs(cx(q, i) - x) < Math.abs(cx(q, b) - x)) b = i; return b; };
  const lit = (s) => s.st === 'lit', WAX = 4, FOOT = 12;   // the rows of the wall: a full candle's top, how many rows of wax, the holder
  const CLASH = ['draught', 'you'];   // never both at once: beside you they cancel out, and an honest candle would stand up straight and look like the odd one
  // what candle i does just now: lean (cells the tip is off to the side), up (0 ducked .. 1), smoke (+1 up, -1 down), glow (0/1)
  function burns(z, q, i) {
    const s = q.cw, n = Math.min(s.n, C.secs.length - 1), law = q.laws[n], odd = i === q.odd[n], also = n >= 2 ? q.laws.slice(0, n).find((l) => BLOWN.includes(l) && !(CLASH.includes(l) && CLASH.includes(law))) : null, t = z.t, x = cx(q, i), p = z.player; let lean = (fx.soft(t * 1.6 + i * 9.1, i * 3.3) - 0.5) * 1.1, up = 0.9 + 0.2 * fx.soft(t * 3 + i * 5, 2);
    for (const l of [law, also]) { const bad = odd && l === law ? -1 : 1;
      if (l === 'draught') lean += bad * q.wind * (n < 2 ? 2.1 : 2.1 * cl(Math.sin(t * 1.5) * 2 + 0.6, 0, 1));
      if (l === 'gust') { const go = (t * 28) % 142 - 20, d = Math.abs((q.wind > 0 ? x - q.x : q.x + q.w - x) - go), k = cl(1.2 - d / 14, 0, 1); if (bad > 0) { up -= k * 0.85; lean += q.wind * k * 1.6; } }
      if (l === 'you') { const d = x - p.x, near = inside(q, p) ? cl(1.25 - Math.abs(d) / 14, 0, 1) : 0; lean += bad * (d < 0 ? -1 : 1) * near * 1.9; } }
    return { lean: Math.round(cl(lean, -2, 2)), up, smoke: law === 'smoke' && odd ? -1 : 1, glow: law === 'glow' && odd ? 0 : 1 };
  }
  function drawWall(pen, z, q) {
    const s = q.cw, t = z.t, k = s.st === 'idle' ? 1 : cl(s.left / C.secs[Math.min(s.n, C.secs.length - 1)], 0, 1), low = lit(s) && s.left < 7;
    for (let i = 0; i < C.n; i++) {
      const x = cx(q, i), on = (lit(s) || s.st === 'idle') && !s.out.includes(i), rows = on || lit(s) ? Math.max(1, Math.ceil(k * WAX)) : 1, top = q.y + FOOT - rows, b = on && burns(z, q, i);
      for (let j = 0; j < rows; j++) for (let a = -1; a <= 1; a++) pen.put(x + a, top + j, a === -1 ? '▐' : a === 1 ? '▌' : '█', on ? [236 - j * 14, 214 - j * 16, 176 - j * 16] : [108, 98, 96]);
      if (b && b.glow) for (let j = -3; j <= 6; j++) for (let a = -3; a <= 3; a++) { const d = Math.hypot(a, j * 1.6) / 6.5; pen.glow(x + a, top + j, [255, 176, 84], 0.34 * (1 - d) * (low ? 0.6 : 1)); }
      const plate = b && b.glow ? [255, 226, 160] : on ? [112, 96, 84] : [92, 84, 96]; for (let a = -2; a <= 2; a++) pen.put(x + a, q.y + FOOT + 2, null, plate);
      if (s.fine.includes(i) && on) pen.put(x, q.y + FOOT + 1, '●', [138, 176, 255]);
      if (!on) { if (s.puff && s.puff[i] > t - 3) { const u = t - s.puff[i]; for (let a = 0; a < 5; a++) pen.put(x + Math.sin(u * 3 + a) * 1.5, top - 1 - u * 1.6 - a, '°', fx.fade([190, 186, 200], cl(1 - u / 3, 0, 1))); } continue; }
      const hot = low ? [255, 128, 50] : [255, 214, 110], lit2 = b.up > 0.45;
      if (lit2) { pen.put(x, top - 1, b.lean < 0 ? '\\' : b.lean > 0 ? '/' : '▲', hot, [92, 48, 16]); pen.put(x + b.lean, top - 2, b.lean < -1 ? '`' : b.lean > 1 ? '´' : b.lean ? '\'' : '^', [255, 244, 200], b.lean ? null : [58, 30, 12]); if (Math.abs(b.lean) > 1) pen.put(x + Math.sign(b.lean), top - 2, b.lean < 0 ? '\\' : '/', hot); } else pen.put(x, top - 1, q.wind > 0 ? '~' : '~', hot, [70, 32, 12]);
      // a puff of smoke every so often: up, and off with the draught; or down beside its candle
      const per = 2.4, u = ((t + i * 0.37) % per) / per; for (let a = 0; a < 3; a++) { const v = u - a * 0.12; if (v < 0) continue; const c = fx.fade([176, 170, 190], 0.95 - v * 0.6); if (b.smoke > 0) pen.put(x + b.lean + Math.round(Math.sin(v * 5 + i) * 0.8), top - 3 - v * 3.4, v < 0.4 ? '°' : '·', c); else pen.put(x + 2 + Math.round(Math.sin(v * 7) * 0.7), top - 1 + v * 11, v < 0.6 ? '°' : '·', c); }
    }
  }
  const glows = (z, q) => { const s = q.cw, n = lit(s) || s.st === 'idle' ? 1 : 0; q.lights.forEach((e) => { e.light = n ? e._on : null; }); };
  function rises(z, q, i) { const p = z.player, x = cx(q, i), c = FAR.ground(z, { x: Math.abs(x - p.x) < 10 ? p.x + (p.x > q.cx ? -11 : 11) : x, y: q.y + FOOT + 7 }, 0),   e = L.kept(z, c.x, c.y, L.FOLK[i], { id: 'celwall_' + i + '_' + q.cw.n, awake: true, hp: Math.round(RL.T.hp('lich', 'light')) }); e.far = true; e.farId = e.id; e.drops = {}; e.celwall = true; FAR.harden(e, z, true); fx.bits(z, c.x, c.y - 2, { n: 20, glyphs: '·\'°*', colors: [CANDLE, '#ffffff'], speed: 26, life: 0.8, up: 6 }); return e; }
  function wallOver(z, q, t) { const s = q.cw; s.st = 'over'; s.puff = s.puff || {}; for (let i = 0; i < C.n; i++) if (!s.out.includes(i)) { s.out.push(i); s.puff[i] = z.t; } glows(z, q); say(t, 'c-bad'); G.save(); }
  function blow(z, q) {
    const s = q.cw, i = which(q, z.player.x), n = s.n; if (s.st === 'over') return; if (!FAR.trip().celwall) { FAR.begin(z, q); FAR.trip().celwall = s; }
    if (s.st === 'dark') { s.st = 'lit'; s.left = C.secs[n]; s.out = []; s.fine = []; s.bee = false; glows(z, q); fx.wave(z, z.player.x, z.player.y, { r: 60, t: 0.6, glyphs: '·\'', color: CANDLE, thick: 2 }); say('You light one candle, and the rest of the wall lights up after it.', 'c-acc'); return G.save(); }
    if (s.out.includes(i)) return W.logOnce('celwall:out', 'That one\'s out already.', 'muted');
    if (s.st === 'idle') { s.st = 'lit'; s.left = C.secs[0]; }
    s.puff = s.puff || {}; s.puff[i] = z.t; s.out.push(i); z.float(cx(q, i), q.y + 4, 'fff', '#d8d0e0', 0.8);
    if (i === q.odd[n]) {
      s.n++; const at = { x: z.player.x, y: z.player.y }; for (let k = 0; k < C.n; k++) if (!s.out.includes(k)) { s.out.push(k); s.puff[k] = z.t + 0.03 * Math.abs(k - i); } s.st = 'dark'; glows(z, q);
      if (s.n >= C.secs.length) { s.st = 'over'; say('That was the last of them. The wall swings open, and behind it there\'s ' + FAR.haul(z, at, dice(0xce11)) + '.', 'c-good'); }
      else say(nice(i) + ' has left, so that was the right one. A drawer slides out under the plate with ' + pay(z, some(dice(0xce20 + n), C.pay[n]), at) + ' in it. ' + (s.n === 1 ? 'You can stop there, or light the wall again.' : ''), 'c-good');
      return G.save();
    }
    s.wrong++; s.left -= C.cut; rises(z, q, i); if (s.wrong >= C.wrongs) return wallOver(z, q, nice(i) + ' the ' + L.FOLK[i] + ' still works here too, and climbs down after you while the rest of the wall blows itself out.');
    say(nice(i) + ' the ' + L.FOLK[i] + ' still works here, and climbs down off the wall to fight you.', 'c-bad'); G.save();
  }
  FAR.rare({ id: 'celwall', theme: 'cellars', w: C.w, h: C.h, doors: [[45, 24]], marks: [[45, 18]], near: ['fff', CANDLE], shut: 'It\'s too late to blow out the candles on a wall near here.',
    draw(P) {
      P.rect(2, 15, 88, 9, 'pave'); P.rect(2, 17, 88, 3, 'path'); P.rect(43, 20, 5, 5, 'path');
      const row = (y, f) => Array.from({ length: 90 }, (_, x) => f(x + 1)).join(''), board = { name: 'the wall of candles', desc: 'A wall with a candle on it for everybody who ever worked in the house.', solid: true, color: '#4a4258', bg: '#19151f' };
      P.art(1, 0, [row(0, (x) => (x % 6 === 1 ? '┬' : '─'))].concat(Array.from({ length: FOOT + 2 }, (_, j) => row(j, (x) => (x % 6 === 1 ? '│' : j === FOOT ? '─' : '¬')))), board);
      P.art(7, 1, ['PLEASE BLOW OUT THE CANDLE THAT BURNS DIFFERENTLY BECAUSE THAT PERSON HAS LEFT'.replace(/ /g, '¬')], Object.assign({}, board, { color: '#e8d8a8', desc: 'Please blow out the candle that burns differently, because that person has left.' }));
      for (let i = 0; i < C.n; i++) { const x = C.x0 + i * C.step, nm = NAMES[i]; P.art(x - 1, FOOT, [P.flip ? '╯┴╰' : '╰┴╯'], { solid: true, color: '#b8924a', bg: '#19151f', name: 'a candle', desc: '' }); P.art(x - 2, FOOT + 1, ['¬¬│¬¬'], { solid: true, color: '#8a6c3a', bg: '#19151f', name: 'a candle', desc: '' }); const l = Math.floor((5 - nm.length) / 2); P.art(x - 2, FOOT + 2, ['¬'.repeat(l) + nm + '¬'.repeat(5 - l - nm.length)], { solid: true, color: '#c8b088', bg: '#33291c', name: 'a candle', desc: '' }); }
    },
    use: { part: 'a candle', name: () => nice(which(FAR.den(W.zone, 'celwall'), W.zone.player.x)) + '\'s candle', free: true, verb: (q) => { const s = q.cw; if (!s || s.st === 'over' || (s.st === 'idle' && !FAR.rareOpen(q))) return null; return s.st === 'dark' ? 'light the wall again' : s.out.includes(which(q, W.zone.player.x)) ? null : 'blow it out'; },
      can(z, q) { const s = q.cw; if (s.st === 'idle' && !FAR.rareOpen(q)) return false; if (W._press != null && q.press === W._press) return false; q.press = W._press; blow(z, q); return false; },
      enter(z, q) {
        const r = dice(0xce10 + q.n), l = LAWS.slice(); q.laws = []; while (l.length) q.laws.push(l.splice(Math.floor(r() * l.length), 1)[0]); { const l = Array.from({ length: C.n }, (_, i) => i); q.odd = q.laws.map(() => l.splice(Math.floor(r() * l.length), 1)[0]); } q.wind = r() < 0.5 ? -1 : 1;
        const t = FAR.trip(); q.cw = t.celwall || { st: 'idle', n: 0, wrong: 0, left: C.secs[0], out: [], fine: [], bee: false }; q.cw.puff = {}; if (!t.celwall && !FAR.rareOpen(q)) q.cw.st = 'over';
        q.lights = [10, 28, 46, 64, 82].map((x, k) => { const e = lamp(z, 'celwall_l' + k, X(q, x), q.y + FOOT + 3, { radius: 7, color: CANDLE, intensity: 0.95, flicker: 0.08 }); e._on = e.light; return e; }); glows(z, q);
        fx.add(z, { life: 1e9, still: () => !inside(q, z.player, 14), draw(pen) { drawWall(pen, z, q); } });
      },
      frame(z, q, k, dt) {
        const s = q.cw; if (!s || !lit(s)) return; s.left -= dt; if (s.left > 0) return; const here = inside(q, z.player, 2), l = [0, 1].map((a) => (which(q, z.player.x) + 3 + a * 7) % C.n); if (here) l.forEach((i) => rises(z, q, i)); wallOver(z, q, here ? 'The candles have burnt right down. ' + nice(l[0]) + ' and ' + nice(l[1]) + ' come down off the wall, and they blame you.' : 'Behind you, all the candles burn out.');
      },
      // one of yours, let go in front of the wall: once a wall it goes round some candles that are as they should be, and then comes home
      beetle(z, q, b, dt) {
        const s = q.cw; if (!inside(q, b, 2) || !lit(s) && s.st !== 'idle') return false;
        if (!b.cw) { if (s.bee) return false; s.bee = true; b.cwN = s.n; const n = Math.min(s.n, C.secs.length - 1), l = NAMES.map((_, i) => i).filter((i) => i !== q.odd[n] && !s.out.includes(i)); b.cw = []; while (b.cw.length < C.shows && l.length) b.cw.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); W.logOnce('celwall:bee', 'Your beetle flies up to look at the candles. It stops at ' + C.shows + ' that are all right.', 'c-ff'); b.fx = b.x; b.fy = b.y; }
        if (b.cwN !== s.n) b.cw = [];   /* that wall is done: what it knows is no good for the next */ const i = b.cw[0]; if (i == null) { z.remove(b); RL.beetle.back(1); return true; } const to = { x: cx(q, i), y: q.y + FOOT + 1 }, d = Math.hypot(to.x - b.fx, (to.y - b.fy) * AS), m = 44 * dt; if (d <= m) { b.fx = to.x; b.fy = to.y; b.cwT = (b.cwT || 0) + dt; if (b.cwT > 0.35) { b.cwT = 0; s.fine.push(i); b.cw.shift(); } } else { b.fx += (to.x - b.fx) * m / d; b.fy += (to.y - b.fy) * m / d; } b.x = Math.round(b.fx); b.y = Math.round(b.fy); return true;
      } } });

  // ================================================================ THE UNDERTAKER
  // win: how long a lid past the mark, or a whole hand, waits for you, by visit. still: the visitors you only have to lie through
  const U = { w: 71, h: 23, visits: 8, pay: [1, 1, 2, 2, 3, 3, 4, 4], win: [1.05, 1, 0.95, 0.88, 0.8, 0.74, 0.68, 0.62], gap: 2.8, two: 5, act: { lid: 0.17, lidfake: 0.13, hand: 0.17, handfake: 0.13 }, mark: 33, foot: 43, head: 28 };
  const B = { x: 26, y: 10, w: 19, h: 5 }, bed = (q) => ({ x: mid(q, 28), y: q.y + 12 }), mid = (q, x) => q.x + x;   // everything in the drawing is even about its middle but the box, which is laid by code and never turned round
  const SHOUT = ['YOUR DINNER\'S READY!', 'LOOK OUT BEHIND YOU!', 'PRESS ANY KEY!', 'YOUR HOUSE IS ON FIRE!', 'FREE HONEYCAKE!', 'WHO WANTS A BISCUIT?'];
  const DOG = ['    /^-', ' ,__||o\\_', '/|    \\_*', ' ||--||  '], CALLER = [' .-. ', '(o_o)', '/|#|\\', ' J L '], SPIDER = ['/\\oo/\\', ' \\()/ ', '/ || \\'];
  // each: secs, at: [[time, what it says, where]], draw(pen, t, q, v). Everything they do happens round the box, and none of it needs anything from you
  const STILL = {
    dog: { name: 'the hound', secs: 5, draw(pen, t, q, v) { const x = t < 1.3 ? 66 - t * 17 : t < 3.9 ? 44 - Math.max(0, t - 1.3) * 5 : 31 + (t - 3.9) * 34, y = 6 + (t > 1.3 && t < 3.9 ? Math.round(Math.abs(Math.sin(t * 7))) : 0); pic(pen, mid(q, Math.round(x)), q.y + y, DOG, [206, 168, 120]); }, at: [[1.7, 'snff snff', 38], [2.5, 'snff', 34], [3.3, 'WOOF!', 30, 2]] },
    fly: { name: 'the fly', secs: 5.4, draw(pen, t, q) { const a = t < 1.4 ? 1 - t / 1.4 : t > 4.4 ? (t - 4.4) : 0, x = 28 + Math.sin(t * 9) * 12 * a + a * 16, y = 11 + Math.cos(t * 7) * 3 * a - a * 5; pen.put(mid(q, Math.round(x)), q.y + Math.round(y), a ? '*' : '҂', [170, 230, 140]); if (!a && Math.floor(t * 5) % 2) pen.put(mid(q, 29), q.y + 11, '"', [170, 230, 140]); }, at: [[0.4, 'bzzz', 40], [2.1, 'tickle', 30], [3.2, 'tickle tickle', 30]] },
    caller: { name: 'the caller', secs: 4.8, draw(pen, t, q) { const x = t < 1 ? 62 - t * 12 : t > 3.8 ? 50 + (t - 3.8) * 14 : 50; pic(pen, mid(q, Math.round(x)), q.y + 6, CALLER, [216, 160, 176]); }, at: [[1.4, 'shout', 47, 2], [2.9, 'shout', 47, 2]] },
    knock: { name: 'whoever knocked', secs: 4.4, draw(pen, t, q) { if (t > 0.7 && t < 3.6) pic(pen, mid(q, 33), q.y + 16 - (Math.floor(t * 5) % 2), ['.---.', '|||||', ' \\_/ '], [200, 180, 150]); }, at: [[0.9, 'KNOCK', 32, 2], [1.4, 'KNOCK', 38, 2], [2.3, 'anybody in?', 34], [3.1, 'KNOCK KNOCK', 34, 3]] },
    spider: { name: 'the spider', secs: 5.2, draw(pen, t, q) { const y = t < 1.8 ? 1 + t * 4.4 : t < 3.8 ? 9 : 9 - (t - 3.8) * 6; for (let j = 4; j < y; j++) pen.put(mid(q, 28), q.y + j, '¦', [180, 176, 200]); pic(pen, mid(q, 26), q.y + Math.round(y), SPIDER, [176, 130, 210]); }, at: [[2, 'hello', 32], [3, 'are you a fly?', 32]] },
  };
  const roll = (n) => { const kinds = Object.keys(STILL), one = () => ({ kind: kinds[Math.floor(Math.random() * kinds.length)] }), act = () => { let v = Math.random() * 0.6; for (const k in U.act) if ((v -= U.act[k]) < 0) return { kind: k }; return { kind: 'lid' }; }; const l = n >= U.two ? [one(), act()] : [Math.random() < 0.6 ? act() : one()];
    for (const v of l) { if (/^lid/.test(v.kind)) { v.start = n >= U.two ? 1 + Math.random() * 1.6 : 0.6; v.slow = 1.3 + Math.random() * 1.5; v.stop = 0.5 + Math.random() * 0.9; v.at0 = U.mark + 1 + Math.floor(Math.random() * 2); } else if (/^hand/.test(v.kind)) { v.start = n >= U.two ? 0.8 + Math.random() * 1.6 : 0.7; let a = 0; v.f = [0, 1, 2, 3, 4].map(() => (a += 0.22 + Math.random() * 0.4)); v.stop = 0.7 + Math.random(); } else { v.start = 0; v.shout = SHOUT[Math.floor(Math.random() * SHOUT.length)]; } } return l; };
  const lidAt = (v, t, w) => { const u = t - v.start; if (u < 0) return U.foot; if (v.off != null) return Math.min(U.foot, v.x0 + (t - v.off) * 40); const k = cl(u / v.slow, 0, 1), to = v.kind === 'lid' ? U.mark : v.at0, x = U.foot - (U.foot - to) * k * k; if (k < 1) return x; const m = u - v.slow; return v.kind === 'lid' ? U.mark - (U.mark - U.head) * m / w : m < v.stop ? to + (Math.floor(m * 14) % 2 ? 0.4 : 0) : Math.min(U.foot, to + (m - v.stop) * 16); };
  const fingers = (v, t) => { const u = t - v.start, n = v.f.filter((a, i) => u >= a && (v.kind === 'hand' || i < 4)).length; if (v.off != null || (v.kind === 'handfake' && u > v.f[3] + v.stop)) return 0; return n; };
  // 'now': it wants you to move; 'late': too late; 'gone': it's over; '' anything else
  const wants = (v, t, w) => { const u = t - v.start; if (STILL[v.kind]) return u >= STILL[v.kind].secs ? 'gone' : ''; if (v.off != null) return t - v.off > 0.6 ? 'gone' : ''; if (v.kind === 'lid') { const m = u - v.slow; return m < 0 ? '' : m < w ? 'now' : 'late'; } if (v.kind === 'hand') { const m = u - v.f[4]; return m < 0 ? '' : m < w ? 'now' : 'late'; } return v.kind === 'lidfake' ? (u > v.slow + v.stop + 0.8 ? 'gone' : '') : u > v.f[3] + v.stop + 0.8 ? 'gone' : ''; };
  const UNDER = ['  _____  ', '  |###|  ', ' _|###|_ ', '  (-_-)  ', '  /|:|\\~~', '   |:|   ', '   J L   '];
  function drawBox(pen, z, q) {
    const u = q.un, s = q.cb, t = z.t, gone = s.over && !u, c = [178, 134, 84], bg = [38, 25, 15], lying = !!u, x0 = mid(q, B.x), y0 = q.y + B.y, p = z.player;
    for (let j = 0; j < B.h; j++) for (let i = 0; i < B.w; i++) { const e = j === 0 || j === B.h - 1 || i === 0 || i === B.w - 1, red = (j === 0 || j === B.h - 1) && i === U.mark - B.x; pen.put(x0 + i, y0 + j, red ? '┃' : j === 0 ? (i === 0 ? '╭' : i === B.w - 1 ? '╮' : '─') : j === B.h - 1 ? (i === 0 ? '╰' : i === B.w - 1 ? '╯' : '─') : i === 0 || i === B.w - 1 ? '│' : NB, red ? [255, 70, 60] : c, red ? [90, 14, 14] : e ? bg : [70, 22, 34]); }
    for (let j = 1; j <= 3; j++) for (let i = 1; i <= 3; i++) if (!(lying && x0 + i === p.x && y0 + j === p.y)) pen.put(x0 + i, y0 + j, NB, [0, 0, 0], [196, 188, 204]);
    if (lying) for (let j = 1; j <= 3; j++) for (let i = 4; i <= 14; i++) pen.put(x0 + i, y0 + j, j === 2 ? '=' : i === 4 ? '(' : '-', [150, 160, 206], [44, 48, 84]);
    // the undertaker: beside you between visits, back behind the curtain while there's somebody with you
    const near = !u || u.st === 'gap', ux = 11; if (!near) pic(pen, mid(q, 5), q.y + 4, ['(o_o)'], [120, 112, 140]);
    if (u && near) pic(pen, mid(q, ux + 9), q.y + 10, ['.-.', '|*|', '\'-\''], (ch) => (ch === '*' ? [255, 226, 130] : [190, 160, 100]));
    if (!u && !gone) { const y = y0 - 3, k = 'IN YOUR SIZE'; pic(pen, mid(q, 30), y, [k.replace(/ /g, '¬')], [232, 216, 168], [40, 32, 28]); }
    if (!u) return;
    if (u.st === 'visit') for (const v of u.vs) { const a = u.t, wn = U.win[s.n];
      if (STILL[v.kind]) { if (a < STILL[v.kind].secs) STILL[v.kind].draw(pen, a, q, v); }
      else if (/^lid/.test(v.kind)) { const e = Math.round(lidAt(v, a, wn)); for (let j = -1; j <= B.h; j++) for (let x = e; x < e + B.w; x++) if (x < 66) pen.put(mid(q, x), y0 + j, x === e ? '▌' : j === -1 || j === B.h ? '▄▀'[j === -1 ? 0 : 1] : (x - e) % 6 === 3 ? '╎' : j === 2 && x === e + 9 ? '┼' : NB, x === e ? [236, 190, 120] : [150, 110, 66], j === -1 || j === B.h ? null : [92, 62, 34]); }
      else { const n = fingers(v, a), up = a - v.start; if (up < 0) continue; if (v.kind === 'handfake' && up > v.f[3] + v.stop) { pic(pen, mid(q, 36), y0 + 3, ['✿'], [255, 150, 190]); continue; } if (v.off != null) continue;
        for (let i = 0; i < n; i++) { const x = mid(q, 33 + i * 2); pen.put(x, y0 + 3, '∩', [232, 206, 178], [96, 60, 50]); pen.put(x, y0 + 4, '█', [214, 180, 150]); } if (n) for (let i = -1; i < 10; i++) { pen.put(mid(q, 33 + i), y0 + 5, i < 0 ? '(' : i > 8 ? ')' : '█', [196, 160, 132]); if (i > 1 && i < 7) pen.put(mid(q, 33 + i), y0 + 6, '█', [90, 80, 120]); } } }
    for (const j of [0, B.h - 1]) pen.put(mid(q, U.mark), y0 + j, '┃', [255, 70, 60], [90, 14, 14]);   // the red mark and the board, over everything
    const w = 'PUT BY FOR YOU: ' + s.pot + (s.pot === 1 ? ' THING' : ' THINGS'); pic(pen, mid(q, 35 - (w.length >> 1)), q.y + 3, [w.replace(/ /g, '¬')], [255, 224, 150], [44, 34, 24]);
  }
  const boxed = () => { const z = W.zone; if (!z || !z.far) return null; const q = z.far.dens.find((d) => d.id === 'celundertaker'); return q && q.un ? { z, q } : null; };
  function out(z, q) { q.un = null; q.cb.in = false; const c = FAR.ground(z, { x: mid(q, 35), y: q.y + 17 }, 0); W.teleport(c.x, c.y); }
  function lie(z, q) { FAR.begin(z, q); const t = FAR.trip(); q.cb = t.celbox = { in: true, n: 0, pot: 0, over: false }; const b = bed(q); W.teleport(b.x, b.y); W.held.clear(); W.queued = null; q.un = { st: 'gap', t: 0, armed: 0 }; say('The undertaker tucks you in and asks you to keep still.', 'c-acc'); G.save(); }
  function getUp(z, q) { const s = q.cb, n = s.pot; s.over = true; out(z, q); say(n ? 'You sit up, and the undertaker pays you ' + pay(z, some(dice(0xcb30), n), z.player) + '. "Any time," they say, and measure your foot.' : 'You sit up before anybody has come, so there\'s nothing to pay you for.', n ? 'c-good' : 'muted'); G.save(); }
  const SPOILT = { lid: 'The lid shuts on you with a BANG. The undertaker lets you out again and is very sorry about it.', hand: 'The hand gets hold of you and pulls you out of the box.' };
  function spoil(z, q, v, late) {
    const s = q.cb, who = late ? (v.kind === 'lid' ? 'the lid' : 'the hand') : STILL[v.kind] ? STILL[v.kind].name : /^lid/.test(v.kind) ? 'the lid' : 'the hand', lost = s.pot; s.pot = 0; s.over = true; out(z, q); fx.shake(z, 4, 0.4); say((late ? SPOILT[v.kind] : /^lid/.test(v.kind) ? 'You pushed at the lid before it was past the red mark.' : /^hand/.test(v.kind) ? 'You smacked the hand before all five fingers were over the edge.' : 'You moved while ' + who + ' was with you, and the box tips you out on the floor.') + (lost ? ' You lose the ' + lost + (lost === 1 ? ' thing' : ' things') + ' put by for you.' : ''), 'c-bad'); hit(z, 'heavy', who); G.save();
  }
  function press() { const o = boxed(); if (!o || !W.isActive() || o.z.dying) return; const u = o.q.un; if (u.armed < 0.35) return; u.pressed = true; }
  window.addEventListener('keydown', (e) => { if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !['Shift', 'CapsLock'].includes(e.key)) press(); }, true);
  const step0 = W.agentStep; W.agentStep = (a) => { if (typeof a === 'string' && a !== 'wait' && a !== '.') press(); return step0(a); };
  FAR.rare({ id: 'celundertaker', theme: 'cellars', w: U.w, h: U.h, doors: [[35, 22]], marks: [[35, 18]], near: ['tap tap', '#d8c890'], shut: 'An undertaker near here has stopped work for the night.',
    draw(P) {
      const at = (x, w) => (P.flip ? U.w - x - w : x);   // what is drawn by code here is never turned round, so neither is what it goes with
      P.rect(2, 4, 67, 18, 'floor'); P.oval(35, 13, 26, 6.4, 'celcarpet'); P.rect(33, 19, 5, 4, 'celcarpet');
      for (const x of [2, 63]) P.art(x, 4, ['┃╱╲╱╲┃', '┃╱╲╱╲┃', '┃╱╲╱╲┃'], { solid: true, name: 'a black curtain', desc: 'A black curtain. The undertaker goes behind it when you have a visitor.', paint: (c) => ({ color: c === '┃' ? '#8a6c3a' : '#5a4a78', bg: '#1a1426' }) });
      P.art(B.x, B.y, Array.from({ length: B.h }, () => '¬'.repeat(B.w)), { solid: true, name: 'the box', desc: 'An empty box, in your size.', color: '#8a6844', bg: '#26190f' }); P.art(at(28, 1), 12, ['¬'], { solid: false, name: 'inside the box', desc: '', color: '#8a6844', bg: '#26190f' });   // floor, so that a save made in there can be gone back to
    },
    use: { part: 'the box', name: 'the undertaker\'s box', free: true, verb: (q) => { const s = q.cb; return !s || q.un ? null : s.over ? 'talk to the undertaker' : FAR.rareOpen(q) ? 'try the box' : null; },
      can(z, q) {
        if (q.un) return false; if (q.cb.over && FAR.trip().celbox) { say(q.cb.pot === 0 ? '"Never mind," says the undertaker. "Hardly anybody can lie still for that long."' : '"Thank you for your help," says the undertaker. "It\'s so hard to find anybody who can lie still."'); return false; } if (!FAR.rareOpen(q)) { say('"I\'m afraid I\'ve stopped work for tonight," says the undertaker.'); return false; }
        G.ui.dialog([{ who: 'the undertaker', text: ['Good evening! What a good length you are. I\'ve made a box in your size, so please lie in it and keep still while some visitors come. After each one I\'ll stand next to you and put something by for you. Press any key then, and you get up for good and I pay you.', 'You lose it all if you move while they\'re here, but there are two things you have to stop. When the lid comes past the red mark, press any key to push it off. When a hand gets all five fingers over the edge, press any key to smack it.'].join('\n\n') }], [{ label: 'lie down', fn: () => lie(z, q) }, { label: 'not today', esc: true, fn: () => {} }]); return false;
      },
      enter(z, q) {
        const t = FAR.trip(); q.cb = t.celbox || { in: false, n: 0, pot: 0, over: !FAR.rareOpen(q) }; q.un = null; if (q.cb.in) { const had = q.cb.pot; q.cb.in = false; q.cb.over = true; q.cb.pot = 0; const c = FAR.ground(z, { x: mid(q, 35), y: q.y + 17 }, 0); setTimeout(() => { if (W.zone === z) { W.teleport(c.x, c.y); say('You wake up on the floor beside the box.' + (had ? ' What was put by for you has gone.' : ''), 'muted'); } }, 0); }
        prop(z, 'celbox_coins', mid(q, 2), q.y + 9, ['.-----.', '| o o |', '|_____|'], '#c8b078', 'a tray of coins', 'A tray of coins to put on people\'s eyes, with extra ones for spiders.', (e) => { z.float(e.x + 3, e.y - 3, 'clink', '#f0dc78', 0.8); W.logOnce('celbox:coins', 'With two of the coins on your eyes, you walk into the tray.', 'muted'); }, () => 'try two on');
        for (const x of [3, 62]) prop(z, 'celbox_box' + x, mid(q, x), q.y + 17, ['.--.--.', '|  |  |', '|__|__|'], '#a07c50', 'boxes in other sizes', 'Boxes in other people\'s sizes.' + (x < 9 ? ' One of them is for a giraffe.' : ''), (e) => { z.float(e.x + 3, e.y - 3, x < 9 ? 'knock knock' : 'moo', '#e8d8b0', 1); W.logOnce('celbox:boxes' + x, x < 9 ? 'Something inside this box knocks back.' : 'You knock on a box, and a cow answers.', 'muted'); }, () => 'knock on one');
        q.man = z.spawn({ kind: 'thing', id: 'celbox_man', x: mid(q, 11), y: q.y + 14, sprite: UNDER, spriteAnchor: { x: 0, y: 6 }, footprint: true, solid: true, glyph: NB, color: '#a49cc4', name: 'the undertaker', desc: 'A tall, polite person in a top hat, with a tape measure.', verb: () => 'talk to them', onBump: () => FAR.uses.celundertaker.can(z, q), spriteColor: (c) => (c === '#' ? '#5a5478' : c === '~' ? '#f0dc78' : c === ':' ? '#f0eaf8' : '(-_)'.includes(c) ? '#e8d6c8' : '#a49cc4') });
        lamp(z, 'celbox_l0', mid(q, 35), q.y + 7, { radius: 9, color: '#ffd8a0', intensity: 1.05, flicker: 0.05 }); lamp(z, 'celbox_l1', mid(q, 14), q.y + 16, { radius: 5, color: '#ffd8a0', intensity: 0.8, flicker: 0.05 }); lamp(z, 'celbox_l2', mid(q, 56), q.y + 13, { radius: 5, color: '#c8a0ff', intensity: 0.7, flicker: 0.05 });
        fx.add(z, { life: 1e9, layer: 'ground', still: () => !q.un, draw(pen) { drawBox(pen, z, q); } });
      },
      frame(z, q, k, dt) {
        const u = q.un, s = q.cb, away = !!u && u.st !== 'gap'; if (q.man && !!q.man.hidden !== away) { q.man.hidden = away; q.man.solid = !away; } if (!u || z.dying) return; const h = Math.max(0, ...W.held.values()); if (u.heldN != null && h > u.heldN) press(); u.heldN = Math.max(u.heldN || 0, h);
        const b = bed(q); if (z.player.x !== b.x || z.player.y !== b.y) { s.over = true; q.un = null; s.in = false; return; }   // something else has carried you off
        u.armed += dt; u.t += dt; z.mz.grace = Math.max(z.mz.grace || 0, 0.3); z.rlMercy = Math.max(z.rlMercy || 0, z.t + 0.3);   // nothing from outside bites you in there
        const pressed = u.pressed; u.pressed = false;
        if (u.st === 'gap') { if (pressed) return getUp(z, q); if (u.t > U.gap) { u.st = 'visit'; u.t = 0; u.vs = roll(s.n); u.said = {}; } return; }
        const w = U.win[s.n], st = u.vs.map((v) => wants(v, u.t, w)); u.vs.forEach((v, i) => { const S = STILL[v.kind]; if (S) S.at.forEach((a, n) => { if (u.t >= a[0] && !u.said[i + '_' + n]) { u.said[i + '_' + n] = true; z.float(mid(q, a[2]), q.y + 5, a[1] === 'shout' ? v.shout : a[1], '#ffe8b0', 1.1); if (a[3]) fx.shake(z, a[3], 0.25); } }); });
        if (pressed) { const i = st.indexOf('now'); if (i < 0) return spoil(z, q, u.vs.find((v, j) => st[j] !== 'gone') || u.vs[0], false); const v = u.vs[i]; v.x0 = v.kind === 'lid' ? lidAt(v, u.t, w) : 0; v.off = u.t; u.armed = 0; z.float(mid(q, 34), q.y + 9, v.kind === 'lid' ? 'CLONK' : 'SMACK', '#ffffff', 0.9); fx.shake(z, 2, 0.2); return; }
        const l = st.indexOf('late'); if (l >= 0) return spoil(z, q, u.vs[l], true);
        if (st.every((v) => v === 'gone')) { s.pot += U.pay[s.n]; s.n++; u.st = 'gap'; u.t = 0; z.float(mid(q, 21), q.y + 8, '+' + U.pay[s.n - 1], '#ffe0a0', 1.1);
          if (s.n >= U.visits) { const n = s.pot, first = FAR.first('farbox'), r = dice(0xcb30); s.over = true; out(z, q); const got = pay(z, some(r, n), z.player); if (first) { FAR.find(z, 'farbox', 1, z.player); say('That was everybody! The undertaker shakes your hand and gives you ' + got + ', and says you can keep the box.', 'c-good'); } else say('That was everybody! The undertaker gives you ' + got + ', and then empties their pockets for you as well: ' + FAR.haul(z, z.player, dice(0xcb77)) + '.', 'c-good'); }
          G.save(); }
      } } });
  // THE BOX, for good: something you choose to do, and not something that saves you. Once a trip, in any random area and in the rare places inside it, you get into it (from your hand) and it takes you back to where
  // you came in, as you are, with everything you've found and whoever is coming home with you. So you can go one place deeper than you'd dare. BOX.secs with the lid coming down, in which a blow, a step or
  // anything else you do gets you out, and it isn't used up. Not while you're leading somebody on a rescue (their way out is elsewhere), and not from a place you're shut in with somebody until they're beaten
  // (a zone of its own, trip.side; whichever of trip.grave and trip.court it is says won). What a rare place is holding for you is lost, because you've left it: nothing to do here, each place sees that you're gone.
  // It was a second chance at half health before; the nurse, the coffins and the lucky knot do that (coordinator, 2026-12-29). Used up in the trip (trip.boxed), so a reload doesn't give it back. Live: z.farLid { t, x, y }
  const BOX = { secs: 2, w: 13, h: 5 };
  G.registerItem({ id: 'farbox', name: 'a box in your size', carried: true, color: '#c89860', does: 'once a trip to a random area, takes you back to where you came in, with all you\'ve found', desc: 'A present from the undertaker. Lie in it for ' + BOX.secs + ' seconds while the lid comes down. If a blow or step gets you out, get back in. It won\'t work when you\'re shut in or leading a rescue. (in a random area, use it from your hand)', meta: { cat: 'carried', art: '   ________________\n  /               /|\n /_______________/ |\n |  YOUR NAME    | |\n |     HERE      | /\n |_______________|/' } });
  FAR.lasting.push('farbox'); FAR.useOf.farbox = 'Get into it (e) in a random area, once a trip, and ' + BOX.secs + ' seconds later you\'re back where you came in with everything you\'ve found. Anybody who\'s with you comes too, but it won\'t work on a rescue. You lose whatever a rare place hasn\'t paid you yet, and it can\'t help you once you\'re dead.'; G.registerFlow({ id: 'the undertaker\'s box', from: 'far', in: [], out: ['farbox'] });
  const aside = (z, t) => z.id === t.side, shutIn = (z, t) => aside(z, t) && (!!z._ending || [t.grave, t.court].some((g) => g && !g.won));
  RL.hand({ id: 'farbox', name: 'your box', color: '#c89860', verb: 'get into your box', anywhere: true, auto: true, can: (z) => { const t = FAR.trip(); return G.has('farbox') && !!t && !t.boxed && (!!z.far || aside(z, t)) && !boxed(); }, use(z) {
    const t = FAR.trip(), p = z.player; if (z.farLid) return false; if (t.job === 'rescue' && t.led && !t.done) { say('You can\'t use your box while you\'re rescuing somebody. They can only get out at the WAY OUT sign.', 'muted'); return false; } if (shutIn(z, t)) { say('You\'re shut in here until you\'ve won, so the box can\'t take you anywhere yet.', 'muted'); return false; }
    W.held.clear(); W.queued = null; const l = z.farLid = { t: 0, x: p.x, y: p.y }; lidArt(z, l.x, l.y, () => z.farLid === l, () => 1 - l.t / BOX.secs); W.logOnce('farbox:in', 'You lie down in your box, and the lid starts to come down.', 'c-acc'); return true; } });
  // the box round (x, y), with the lid up() of the way above it: 1 is all the way up, 0 shut
  function lidArt(z, x, y, on, up) { const x0 = x - (BOX.w >> 1), y0 = y - (BOX.h >> 1), edge = (i, j) => (j === 0 ? (i === 0 ? '╭' : i === BOX.w - 1 ? '╮' : '─') : j === BOX.h - 1 ? (i === 0 ? '╰' : i === BOX.w - 1 ? '╯' : '─') : i === 0 || i === BOX.w - 1 ? '│' : null);
    fx.add(z, { life: 1e9, layer: 'air', until: () => !on(), draw(pen) { const u = cl(up(), 0, 1), lift = Math.round(u * 6); if (lift <= 2) z.farUnder = z.t; for (let j = 0; j < BOX.h; j++) for (let i = 0; i < BOX.w; i++) { const c = edge(i, j); if (c) pen.put(x0 + i, y0 + j, c, [200, 152, 96], [44, 29, 17]); }
      for (let j = 0; j < BOX.h; j++) for (let i = 0; i < BOX.w; i++) { const Y = y0 + j - lift, c = edge(i, j) || (j === 2 && i > 4 && i < 8 ? 'YOU'[i - 5] : i % 4 === 0 ? '╎' : NB); pen.put(x0 + i, Y, c, c === NB || c === '╎' ? [140, 100, 58] : j === 2 ? [244, 226, 176] : [226, 178, 112], [92, 62, 34]); } } }); }
  const offLid = (z, why) => { z.farLid = null; W.log(why, 'muted'); };
  G.on('playerHurt', (i) => { const z = W.zone; if (z && z.farLid && (i.hit || i.amount > 0)) offLid(z, 'That knocks you out of your box, but you can get in again.'); });
  for (const k of ['move', 'flash', 'castSlot', 'useVerb', 'healBest', 'grab']) { const f = W[k]; W[k] = function () { if (W.zone && W.zone.farLid) offLid(W.zone, 'You get out of your box again.'); return f.apply(this, arguments); }; }
  let under = false; G.on('worldframe', (z) => { const on = z.farUnder != null && z.t - z.farUnder < 0.15, me = W.view && W.view.me; if (on !== under && me) { under = on; me.style.opacity = on ? '0' : ''; } });   // you aren't drawn once the lid is over you: you're drawn over every picture otherwise
  G.on('worldframe', (z, dt) => { const l = z.farLid, t = FAR.trip(), p = z.player; if (!l) return; if (!t || z.dying) { z.farLid = null; return; } if (p.x !== l.x || p.y !== l.y || z.rlCarry || W.status.has('down') || W.status.has('held')) return offLid(z, 'That knocks you out of your box, but you can get in again.'); if ((l.t += dt) >= BOX.secs) goBack(z, t); });
  function goBack(z, t) {
    z.farLid = null; t.boxed = true; W.status.clear(null, 'boxed'); console.log('[far] back in the box, from', z.id, z.player.x + ',' + z.player.y); say('The lid shuts. When it opens again you\'re back where you came in, with everything you\'ve found' + (t.company ? ', and ' + t.company.replace(/^The /, 'the ') + ' is with you.' : '.'), 'c-good');
    if (!z.far) { const s = FAR.area(t.key).spawn; t.boxing = true; W.goto('tw_far_' + t.key, s.x, s.y); return; } const c = FAR.ground(z, z.far.spawn, 0); W.teleport(c.x, c.y); landed(z);
  }
  function landed(z) { const p = z.player; for (const e of z.entities) if (e.kind === 'farmate' || (e.kind === 'homelost' && e.with)) Object.assign(e, { x: p.x, y: p.y, fx: p.x, fy: p.y }); FAR.onFloor(z); const t0 = z.t; lidArt(z, p.x, p.y, () => z.t - t0 < 0.6, () => (z.t - t0) / 0.6); fx.shake(z, 2, 0.2); G.save(); }
  G.on('zone', () => { const t = FAR.trip(), z = W.zone; if (t && t.boxing) { delete t.boxing; if (z && z.far) landed(z); } });

  // a thing in one of these rooms that does something when you bump into it
  const prop = (z, id, x, y, rows, color, name, desc, onBump, verb) => z.spawn({ kind: 'thing', id, x, y: y + rows.length - 1, sprite: rows, spriteAnchor: { x: 0, y: rows.length - 1 }, footprint: true, solid: true, glyph: NB, color, name, desc, verb, onBump });
  // ================================================================ THE DARK STORE
  // throws: how many times it can throw you out before the door is bolted; back: how long it takes to get going again after that
  // hear.stone: the first step on stone; run: how much further off after `steps` of them in a row; hush: how fast that wears off (all of it in 1/hush seconds) when you stop or tread on carpet
  // Speeds are cells a second (you walk about 25); distances are cells across. hear: how far off a step is heard, by what you tread on; arms: times that with an armful
  const D = { w: 94, h: 27, loads: 6, least: 6, more: 6, stands: 6, burning: 3, dark: 0.02, eye: 3, front: 14, wander: 9, hunt: 17, faster: 1.6, throws: 3, hear: { stone: 11, run: 30, carpet: 5, glass: 90 }, steps: 14, hush: 1.5, arms: 1.5, heavy: 0.72, gather: 1.1, see: 11, seeLit: 28, touch: 2.4, sniff: 1.7, flash: { secs: 1.6, rest: 8 }, bee: 45, back: 7, lantern: { eye: 5, secs: 30 } };   // lantern: one from the box in the front room, which shows you more and shows you up
  Object.assign(T.tiles, {
    celjars: { tile: '#', glyphs: 'ÖOÖ' + NB, color: ['#6a5c98', '#5a4e86'], bg: ['#17122a', '#1a142e'], name: 'jars of dark', desc: 'Shelves of jars with the dark in them, labelled by year.', once: true },
    celglass: { tile: '_', glyphs: '\'^,`', color: ['#9ac8d8', '#7aa8c0'], bg: ['#141a22'], name: 'broken glass', desc: 'Bits of broken jar.' },
    celcarpet: { tile: '_', glyphs: NB + NB + '·' + NB, color: ['#a84a54'], bg: ['#4a161f', '#47151e'], name: 'red carpet', desc: 'A strip of red carpet, dusty but still thick.' },   // its own, because a theme's `path` is planks or bone on the lower floors, and here you have to know the quiet floor by its look
    celstone: { tile: '_', glyphs: NB + '·' + NB + '.', color: ['#6a6480', '#605a76'], bg: ['#17141f', '#191622'], name: 'bare stone', desc: 'Bare stone, and it echoes.' },
  });
  const RACK = [23, 46, 69], ROWS = [5, 12, 19], RW = 16, STANDS = [[19, 3], [42, 23], [42, 7], [65, 16], [88, 3], [88, 23]], CARPET = [[17, 9, 74, 2], [41, 9, 3, 15], [64, 3, 3, 14], [87, 9, 3, 13]], GLASS = [[30, 16], [51, 9], [58, 23], [74, 16], [88, 14], [34, 23], [52, 3]];
  // where an armful may stand: above and below every shelf, two to a side
  const SPOTS = []; for (const x of RACK) for (const y of ROWS) for (const [a, b] of [[3, -1], [12, -1], [3, 3], [12, 3]]) if (y + b > 2 && y + b < 24) SPOTS.push([x + a, y + b]);
  const inStore = (q, p) => { const x = q.flip ? q.w - 1 - (p.x - q.x) : p.x - q.x; return x > D.front + 1 && x < D.w - 1 && p.y > q.y + 1 && p.y < q.y + D.h - 1; }, inFront = (q, p) => inside(q, p) && !inStore(q, p) && Math.abs(p.x - X(q, 7)) <= 7;
  // the way to a cell in there: how far every cell is from it (rows count twice)
  function ways(z, q, to) { const w = q.w, d = new Int16Array(w * q.h).fill(-1), b = [[(to.y - q.y) * w + to.x - q.x]]; if (!(b[0][0] >= 0 && b[0][0] < d.length)) return d; for (let k = 0; k < b.length && k < 900; k++) for (const i of b[k] || []) { if (d[i] >= 0) continue; d[i] = k; const x = i % w, y = (i - x) / w; for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + c, n = ny * w + nx; if (nx < 0 || ny < 0 || nx >= w || ny >= q.h || d[n] >= 0) continue; const g = { x: q.x + nx, y: q.y + ny }; if (!inStore(q, g) || z.tileSolid(g.x, g.y)) continue; const e = k + (c ? 2 : 1); (b[e] = b[e] || []).push(n); } } for (let k = 0; k < b.length; k++) if (!b[k]) b[k] = []; return d; }
  G.registerEntityKind('celstand', { layer: 1, remember: true, verb: (e) => (e.on ? null : 'light it'), defaults: { solid: true, glyph: '┴', color: '#c8a468', name: 'a candle stand', desc: 'A tall iron candle stand.' }, onBump(e, z) { const q = FAR.den(z, 'celdark'); if (e.on) return W.logOnce('celstand', 'It\'s lit already.', 'muted'); burn(e, true); z.float(e.x, e.y - 2, 'fsst', CANDLE, 0.7); if (q.dk) q.dk.lastLit = e; } });
  const burn = (e, on) => { e.on = on; e.light = on ? e._on : null; e.color = on ? '#ffe0a0' : '#8a7450'; e._rgb = W.rgb(e.color); };
  G.registerEntityKind('celload', { layer: 1, remember: true, verb: () => 'pick it up', defaults: { solid: false, glyph: '&', color: '#e8d8b0', name: 'an armful', desc: 'As much as you can carry at once. Stand on it for a moment to pick it up.' }, onStep(e, z) { const q = FAR.den(z, 'celdark'), k = q.dk; if (k && k.hold != null) W.logOnce('celload', 'Your arms are full already.', 'muted'); } });
  // you gather it up by standing on it for a moment, and that makes a noise of its own
  function gather(z, q, dt) {
    const k = q.dk, p = z.player, e = k.hold == null && z.entities.find((o) => o.kind === 'celload' && o.x === p.x && o.y === p.y); if (!e) { k.got = 0; return; }
    if (!k.got) z.float(p.x, p.y - 1, 'rustle', '#e8d8b0', D.gather); k.got = (k.got || 0) + dt; if (k.got < D.gather) return; k.got = 0; take(z, q, e);
  }
  function take(z, q, e) { const k = q.dk, p = z.player; k.hold = e.k; FAR.trip().celdark.took.push(e.k); z.remove(e); noise(z, q, D.hear.stone * 2, p); z.float(p.x, p.y - 1, 'got it', '#ffe0a0', 0.9); say('You pick up ' + FAR.said(q.loads[e.k].b) + '. Take it back to the front room.', 'c-good'); G.save(); }
  G.on('stats', (s) => { const z = W.zone, q = z && z.far && z.far.dens.find((d) => d.id === 'celdark'); if (q && q.dk && q.dk.hold != null) s.speed *= D.heavy; });   // an armful is heavy
  const lights = (z, q) => q.stands.filter((e) => e.on);
  function noise(z, q, r, at, loud) { const k = q.dk; if (sd(k.it, at) > r || k.it.daze > z.t) return; if (!(k.it.hot > 0)) z.float(k.it.x, k.it.y - 2, 'HM?', '#e0d0ff', 1.2);   /* the moment it hears you, from wherever it is */ if (!(k.it.hot > 0)) k.it.by = 'heard at ' + Math.round(sd(k.it, at)) + ' of ' + Math.round(r); k.it.rush = Math.max(k.it.hot > 0 ? k.it.rush : 0, cl(r / (D.hear.stone + D.hear.run), 0.3, 1.5)); k.it.goal = { x: at.x, y: at.y }; k.it.hot = 2.6; k.it.sniff = 0; if (loud) k.it.big = true; }
  function dark(z, q) {   // the light in there and in the front room, and back to what the floor has once you're out
    const on = inStore(q, z.player); if (on && !FAR.trip().celdark) { FAR.begin(z, q); FAR.trip().celdark = { took: [], safe: 0, over: false }; say('Your lantern hardly shows anything in here.', 'c-bad'); }
    if (on) { z.ambient = D.dark; q.dim = true; W.modLight(D.eye + (q.dk && q.dk.lamp > 0 ? D.lantern.eye : 0) - W.BASE_LIGHT - (G.stats().light || 0), 0.3); } else if (q.dim) { q.dim = false; z.floorNow = null; FAR.onFloor(z); z.lightMod = null; }
    return on;
  }
  const finish = (z, q, t, c) => { const s = FAR.trip().celdark; if (s.over) return; s.over = true; const g = q.gate; for (const e of z.entities.slice()) if (e.kind === 'celload') z.remove(e); if (!g.length) shutStore(z, q); say(t, c); G.save(); };
  function shutStore(z, q) { for (let y = 12; y <= 14; y++) q.gate.push(z.spawn({ kind: 'thing', id: 'celdark_gate' + y, x: X(q, D.front + 1), y: q.y + y, glyph: '▒', color: '#9a7a52', solid: true, name: 'the dark store\'s door', desc: 'The door of the dark store is shut and bolted.' })); }
  function caught(z, q) {
    console.log('[far] the spilt dark caught you:', q.dk.it.by || 'it walked into you', q.dk.hold != null ? 'with an armful' : 'with empty arms', 'on', z.tileAt(z.player.x, z.player.y).name);
    const k = q.dk, had = k.hold; k.hold = null; const S = FAR.trip().celdark; S.thrown = (S.thrown || 0) + 1; const c = { x: X(q, 7), y: q.y + 13 }, p = z.player, more = D.throws - S.thrown; fx.bits(z, p.x, p.y, { n: 26, glyphs: '▒░·', colors: ['#6a4aa0', '#2a1a48'], speed: 34, life: 0.9 }); fx.shake(z, 5, 0.5); hit(z, 'worst', 'the spilt dark'); if (z.dying || W.zone !== z) return; W.teleport(c.x, c.y);
    say('The spilt dark throws you out into the front room' + (had != null ? ', and you\'ve lost what you were carrying.' : '.') + (more === 1 ? ' If it gets you again, you\'ll have to bolt the door.' : ''), 'c-bad'); const far = SPOTS.map(([x, y]) => ({ x: X(q, x), y: q.y + y })).filter((s) => sd(s, c) > 48); Object.assign(k.it, far[Math.floor(Math.random() * far.length)], { hot: 0, sniff: 0, daze: z.t + D.back, goal: null }); k.it.fx = k.it.x; if (more <= 0) finish(z, q, 'You bolt the door of the dark store before it can follow you out.', 'c-bad'); else done(z, q); G.save();
  }
  function done(z, q) { const s = FAR.trip().celdark; if (s.took.length >= D.loads && q.dk.hold == null) finish(z, q, 'That was the last armful, so you bolt the door of the dark store behind you.', 'c-good'); }
  function toward(z, q, it, to, v, dt) {
    if (!it.map || it.mapAt.x !== to.x || it.mapAt.y !== to.y) { it.map = ways(z, q, to); it.mapAt = { x: to.x, y: to.y }; } it.mv = Math.min(3, (it.mv || 0) + v * dt); const w = q.w;
    for (let n = 0; n < 6; n++) { const here = it.map[(it.y - q.y) * w + it.x - q.x]; if (here === 0 || here < 0) { it.mv = 0; return true; } let best = null, bv = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const d = it.map[(it.y + b - q.y) * w + it.x + a - q.x], c = a && b ? Math.hypot(1, AS) : b ? AS : 1; if (d == null || d < 0 || d >= here) continue; if (a && b && (z.tileSolid(it.x + a, it.y) || z.tileSolid(it.x, it.y + b))) continue; const g = (here - d) / c; if (g > bv) { bv = g; best = [a, b, c]; } } if (!best) { it.mv = 0; return true; } if (it.mv < best[2]) return false; it.mv -= best[2]; it.x += best[0]; it.y += best[1]; steps(z, q, it, best[2]); } return false;
  }
  // what you can tell it by: marks on the floor, and the jars it passes
  function steps(z, q, it, d) { const k = q.dk; it.went = (it.went || 0) + d; if (it.went > 3.2) { it.went = 0; it.foot = !it.foot; k.marks.push({ x: it.x + (it.foot ? 1 : -1), y: it.y, t: z.t }); if (k.marks.length > 60) k.marks.shift(); } it.clk = (it.clk || 0) + d; if (it.clk > 13) for (const [a, b] of [[0, -2], [0, 2], [0, -1], [0, 1], [0, 3], [0, -3]]) if (z.inside(it.x + a, it.y + b) && z.tileAt(it.x + a, it.y + b).name === 'jars of dark') { it.clk = 0; z.float(it.x + a, it.y + b, 'clink', '#b0a0e8', 1.1); break; } }
  function hunt(z, q, dt) {
    const k = q.dk, it = k.it, p = z.player, s = FAR.trip().celdark, on = inStore(q, p), v = (D.hunt + D.faster * s.took.length) * (0.4 + (it.hot > 0 ? it.rush : 0.6));   /* the louder the noise, the faster it comes */ if (it.daze > z.t) return;
    const see = on && z.los[it.y * z.w + it.x] === 1, inLight = see && (k.lamp > 0 || lights(z, q).some((e) => sd(e, p) < 15 && z.los[e.y * z.w + e.x] === 1)); if (see && sd(it, p) < (inLight ? D.seeLit : D.see)) { if (!(it.hot > 0)) z.float(it.x, it.y - 2, 'HM?', '#e0d0ff', 1.2); if (!(it.hot > 0)) it.by = (inLight ? 'seen in the light at ' : 'seen at ') + Math.round(sd(it, p)); it.rush = Math.max(0.8, it.hot > 0 ? it.rush : 0); it.goal = { x: p.x, y: p.y }; it.hot = 2; it.sniff = 0; }
    const bee = RL.beetle.out(z).filter((b) => inStore(q, b) && sd(b, it) < D.bee && !z.tileSolid(b.x, b.y)).sort((a, b) => sd(a, it) - sd(b, it))[0];
    if (bee && !(on && see && sd(it, p) < 6)) { toward(z, q, it, bee, v, dt); if (sd(bee, it) < 3) { z.remove(bee); RL.beetle.back(1); it.sniff = 2.5; it.hot = 0; z.float(it.x, it.y - 1, '?', '#b0a0e8', 1); W.logOnce('celdark:bee', 'Your beetle puts its own light out and comes home, and the spilt dark goes on looking for it.', 'c-ff'); } }
    else if (it.hot > 0) { it.hot -= dt; if (!it.goal || toward(z, q, it, it.goal, v, dt)) { it.hot = 0; it.sniff = D.sniff; it.home = { x: it.x, y: it.y }; } }
    else if (it.sniff > 0) { it.sniff -= dt; if (!it.nose || toward(z, q, it, it.nose, D.wander, dt)) { const c = { x: it.x + Math.round((Math.random() - 0.5) * 12), y: it.y + Math.round((Math.random() - 0.5) * 6) }; it.nose = inStore(q, c) && !z.tileSolid(c.x, c.y) ? c : null; } if (it.sniff <= 0) it.goal = null; }
    else { if (!it.goal || it.goal.gone) { const l = lights(z, q).sort((a, b) => sd(a, it) - sd(b, it)), c = l.length && Math.random() < 0.7 ? l[0] : null, sp = SPOTS.map(([x, y]) => ({ x: X(q, x), y: q.y + y })), near = sp.filter((o) => sd(o, p) < 30), from = on && Math.random() < 0.2 && near.length ? near : sp; if (c) { const g = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => ({ x: c.x + a, y: c.y + b, st: c })).find((o) => inStore(q, o) && !z.tileSolid(o.x, o.y)); it.goal = g || null; } else it.goal = from[Math.floor(Math.random() * from.length)]; }
      if (it.goal && toward(z, q, it, it.goal, D.wander, dt)) it.goal = null; }
    for (const e of lights(z, q)) if (sd(e, it) < 3.2) { burn(e, false); z.float(e.x, e.y - 1, 'pfft', '#d0c8e8', 1.1); fx.bits(z, e.x, e.y, { n: 10, glyphs: '°·', colors: ['#c8c0d8'], speed: 10, life: 1, up: 5 }); it.goal = null; }
    if (on && sd(it, p) < D.touch) caught(z, q);
  }
  // out of sight in there: what you've seen is dim, with the carpet to show the way back, and what you haven't is black. Without this the candles' light showed there as brown patches brighter than the floor
  function murk(pen, z, q) { for (let y = q.y + 1; y < q.y + q.h - 1; y++) for (let x = q.x + 1; x < q.x + q.w - 1; x++) { if (pen.sees(x, y) || !inStore(q, { x, y })) continue; pen.put(x, y, null, null, !z.seen[y * z.w + x] ? [17, 17, 13] : z.tileAt(x, y).name === 'red carpet' ? [50, 16, 24] : [22, 19, 30]); } }
  function drawDark(pen, z, q) {
    const k = q.dk; if (!k) return; const p = z.player, it = k.it, t = z.t, live = !FAR.trip().celdark || !FAR.trip().celdark.over; if (!live) return;
    k.marks = k.marks.filter((m) => t - m.t < 6); if (inStore(q, p)) for (const m of k.marks) { const d = sd(m, p); if (d > 24 && !lights(z, q).some((e) => sd(e, m) < 14)) continue; const a = (1 - (t - m.t) / 6) * cl(1.5 - d / 26, 0.35, 1); pen.put(m.x, m.y, '♠', fx.fade([150, 120, 226], a)); }
    for (const e of q.stands) if (e.on) { pen.put(e.x, e.y - 1, '♦', [255, 226, 140], [100, 56, 18]); } if (k.hold != null) pen.put(p.x, p.y - 1, '&', W.rgb('#ffe0a0'), [70, 54, 30]);
    if (!inStore(q, p) || !pen.sees(it.x, it.y) || (sd(it, p) > 17 && z.lightAt(it.x, it.y) < 0.14)) return;
    // the thing itself: a hole in whatever light there is, with a ragged edge and two eyes
    for (let j = -3; j <= 2; j++) for (let i = -6; i <= 6; i++) { const d = Math.hypot(i / 6, j / 2.8) + (fx.soft(i * 0.8 + t * 3, j + t * 2) - 0.5) * 0.45; if (d < 1 && !z.tileSolid(it.x + i, it.y + j)) pen.put(it.x + i, it.y + j, d > 0.75 ? '░' : d > 0.5 ? '▒' : NB, [70, 48, 120], [6, 3, 12]); }
    const dz = it.daze > t, gl = dz ? '-' : '●'; pen.put(it.x - 2, it.y - 1, gl, [236, 226, 255], [6, 3, 12]); pen.put(it.x + 2, it.y - 1, gl, [236, 226, 255], [6, 3, 12]);
  }
  FAR.rare({ id: 'celdark', theme: 'cellars', w: D.w, h: D.h, doors: [[7, 26]], marks: [[7, 20]], near: ['clink', '#b0a0e8'], shut: 'A dark storeroom near here has been bolted.',
    draw(P) {
      P.rect(2, 8, 12, 17, 'pave'); P.rect(6, 12, 3, 15, 'celcarpet'); P.rect(14, 12, 3, 3, 'celcarpet'); P.rect(17, 2, 75, 23, 'celstone');
      for (const [x, y, w, h] of CARPET) P.rect(x, y, w, h, 'celcarpet'); P.rect(16, 9, 2, 6, 'celcarpet');
      for (const x of RACK) for (const y of ROWS) P.rect(x, y, RW, 2, 'celjars'); for (const [x, y] of GLASS) { P.rect(x, y, 5, 1, 'celglass'); P.rect(x + 1, y + 1, 3, 1, 'celglass'); }
      P.art(1, 6, ['THE¬DARK¬STORE', '¬MIND¬THE¬JARS'], { solid: true, color: '#e8d8a8', bg: '#241d30', name: 'the sign of the dark store', desc: 'A sign for the dark store that asks you to mind the jars.' });
      P.art(3, 9, ['.-------.', '|¬|¬|¬|¬|', 'o-------o'].map((r) => r.slice(0, 9)), { solid: true, name: 'a barrow', desc: 'A barrow with a very quiet wheel, for what you bring out.', color: '#b08a5a', bg: '#241a10' });
    },
    use: { part: (n) => n === 'the sign of the dark store' || n === 'a barrow', name: 'the dark store', free: true, verb: (q) => (FAR.isUsed(q) ? null : 'read the notice'),
      can(z, q) { G.ui.dialog([{ who: 'the notice', text: ['The household keeps its dark in jars in here, and one of them has broken. The spilt dark can\'t see well, so it comes to noises and to lights. Every step you take on stone is louder than the last until you stop for a moment, and carpet is quiet.', 'There are ' + D.loads + ' armfuls on the floor in there. Stand on one for a moment to gather it up, and bring it back to this room before you fetch the next. When you leave by the outside door, the store locks behind you.'].join('\n\n') }], [{ label: 'thanks', esc: true, fn: () => {} }]); return false; },
      enter(z, q) {
        const t = FAR.trip(), s = t.celdark, r = dice(0xcd10 + q.n), l = SPOTS.slice(), left = []; q.gate = []; q.loads = []; while (q.loads.length < D.loads) { const [x, y] = l.splice(Math.floor(r() * l.length), 1)[0]; q.loads.push({ x: X(q, x), y: q.y + y, b: some(r, D.least + Math.floor(r() * (D.more + 1))) }); }
        const on = STANDS.map((_, i) => i).sort(() => r() - 0.5).slice(0, D.burning); q.stands = STANDS.map(([x, y], i) => { const e = z.spawn({ kind: 'celstand', id: 'celstand' + i, x: X(q, x), y: q.y + y, light: { radius: 5.4, color: CANDLE, intensity: 1.05, flicker: 0.1 } }); e._on = e.light; burn(e, on.includes(i)); return e; });
        prop(z, 'celdark_box', X(q, q.flip ? 5 : 2), q.y + 17, ['.--.', '|??|', '|__|'], '#c8a468', 'the lost lantern box', 'A box of lanterns that people have dropped in the dark store. One of them is still lit.', (e) => { if (t.cellamp || !q.dk) return W.logOnce('celdark:lamps', 'The rest of the lanterns have gone out.', 'muted'); t.cellamp = true; e.desc = 'A box of lanterns that people have dropped in the dark store.'; q.dk.lamp = D.lantern.secs; e.color = '#7a6a50'; e._rgb = W.rgb(e.color); z.float(e.x + 1, e.y - 3, 'fsst', CANDLE, 0.7); say('You borrow the lantern that\'s still lit. You\'ll see further with it in the store for ' + D.lantern.secs + ' seconds, and the spilt dark will see you from further off.', 'c-acc'); G.save(); }, () => (t.cellamp ? null : 'borrow a lantern'));
        lamp(z, 'celdark_l', X(q, 7), q.y + 15, { radius: 6, color: '#ffd8a0', intensity: 1.05, flicker: 0.06 }); const shut = s ? s.over : !FAR.rareOpen(q);
        const it = { x: X(q, 84), y: q.y + 16, hot: 0, sniff: 0, daze: 0 }; q.dk = { it, hold: null, marks: [], last: null }; if (shut) shutStore(z, q); else q.loads.forEach((o, k) => { if (!s || !s.took.includes(k)) z.spawn({ kind: 'celload', id: 'celload' + k, k, x: o.x, y: o.y, name: 'an armful: ' + FAR.said(o.b), light: { radius: 0.9, color: '#ffe8c0', intensity: 0.7, flicker: 0.1 } }); });
        if (s) { setTimeout(() => { if (W.zone !== z) return; if (inStore(q, z.player)) { W.teleport(X(q, 7), q.y + 13); say('You\'re back in the front room of the dark store, with nothing in your arms.', 'muted'); } if (!s.over) done(z, q); }, 0); }
        fx.add(z, { life: 1e9, layer: 'air', still: () => !inStore(q, z.player), draw(pen) { drawDark(pen, z, q); } });
        fx.add(z, { life: 1e9, layer: 'ground', anywhere: true, still: true, draw(pen) { murk(pen, z, q); for (const e of q.stands) if (e.on && z.seen[e.y * z.w + e.x] && !pen.sees(e.x, e.y)) pen.put(e.x, e.y - 1, '♦', [190, 150, 80]); } });
      },
      frame(z, q, k, dt) {
        const K = q.dk, p = z.player; if (!K || z.dying) return; const on = dark(z, q), s = FAR.trip().celdark; if (!s || s.over) { if (!s && !FAR.rareOpen(q) && !q.gate.length && !on) shutStore(z, q); return; }
        if (!on && !inside(q, p, 1)) { K.hold = null; return finish(z, q, 'The dark store locks itself behind you.', 'muted'); }
        if (inFront(q, p) && K.hold != null) { const b = q.loads[K.hold].b; K.hold = null; s.safe++; say('You put ' + pay(z, b, p) + ' in the barrow' + (s.took.length < D.loads ? ', and there ' + (D.loads - s.took.length === 1 ? 'is still 1 armful' : 'are still ' + (D.loads - s.took.length) + ' armfuls') + ' to fetch.' : '.'), 'c-good'); done(z, q); G.save(); if (s.over) return; }
        if (on && K.last && (K.last.x !== p.x || K.last.y !== p.y)) { const n = z.tileAt(p.x, p.y).name, stone = n !== 'red carpet' && n !== 'broken glass', r = (n === 'red carpet' ? D.hear.carpet : n === 'broken glass' ? D.hear.glass : D.hear.stone + D.hear.run * (K.loud = Math.min(1, (K.loud || 0) + 1 / D.steps))) * (K.hold != null ? D.arms : 1); if (n === 'broken glass') { if (!(K.crunch > z.t - 0.5)) { K.crunch = z.t; z.float(p.x, p.y - 1, 'CRUNCH', '#c8e8f8', 0.9); fx.wave(z, p.x, p.y, { r: 30, t: 0.6, glyphs: '·', color: '#9ac8d8', thick: 1 }); } } else if (n !== 'red carpet' && !(K.tap > z.t - 0.45)) { K.tap = z.t; fx.wave(z, p.x, p.y, { r: 4 + 14 * K.loud, t: 0.4, glyphs: K.loud > 0.7 ? '°·' : '·', color: K.loud > 0.7 ? '#c8b8f0' : '#8a80b0', thick: 1 }); if (K.loud > 0.7) z.float(p.x, p.y - 1, 'tap tap', '#c8b8f0', 0.4); } noise(z, q, r, p); }
        const still = K.last && K.last.x === p.x && K.last.y === p.y; if (still ? (K.rest = (K.rest || 0) + dt) > 0.15 : ((K.rest = 0), z.tileAt(p.x, p.y).name === 'red carpet')) K.loud = Math.max(0, (K.loud || 0) - D.hush * dt);
        K.last = { x: p.x, y: p.y }; if (on) gather(z, q, dt); if (on && K.lamp > 0 && (K.lamp -= dt) <= 0) say('The lantern you borrowed has gone out.', 'muted'); hunt(z, q, dt);
      },
      beetle(z, q, b, dt) { if (!inStore(q, b) || !FAR.trip().celdark || FAR.trip().celdark.over) return false; const [a, c] = b.dir; b.cd = (b.cd || 0) + dt * 30; while (b.cd >= 1) { b.cd -= c ? AS : 1; if (!(a || c) || !inStore(q, { x: b.x + a, y: b.y + c }) || !RL.beetle.step(b, z, a, c)) { b.sat = true; break; } } return true; } } });
  G.on('flash', (z) => { if (!z || !z.far) return; const q = z.far.dens.find((d) => d.id === 'celdark'); if (!q || !q.dk || !inStore(q, z.player)) return; const it = q.dk.it, p = z.player; if (W.inFlash(it.x, it.y, z) && !(it.stung > z.t - D.flash.rest)) { it.stung = z.t; it.daze = z.t + D.flash.secs; z.float(it.x, it.y - 2, 'hsss', '#e0d0ff', 1); W.log('The spilt dark can\'t move for a moment after a flash.', 'c-good'); } it.goal = { x: p.x, y: p.y }; it.hot = 2.6; it.rush = 1; });
  FAR.CELLARS2 = { C, U, D, take, STILL, wants, press, boxed, inStore, lights, burns, cx };   // for the tests and the bots
})();
