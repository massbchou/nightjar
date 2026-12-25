// What section 2's orders put in the world (docs/wiki/57-works-glass.md "The lighthouse and the islet"): the lighthouse on
// Stillwater's north beach in three parts, its beam and the glass in it; the islet (zone `islet`) and its tide; the twins' jar of
// sea glass; Mags' big bottle; and the warm crack in the Hollow Tree that goes down to the roots.
// State: h.beacon (0 to 3), h.sea {red, green, blue}, h.beam, h.jars, h.islet {eve, got}, h.said {line: true}. Items: seaglass, bigsea_<colour>. Logs: '[shore]'.
(function () {
  const W = G.world, R = window.ROOTS_CORE, M = G.market, rgb = W.rgb, st = () => (G.state && G.state.hall) || null, stage = () => (st() ? st().beacon || 0 : 0);
  const COL = { plain: '#ffe6b0', red: '#ff7a6a', green: '#7aeaa0', blue: '#7ab8ff' }, WHAT = { red: 'the geese and the crayfish sleep', green: 'fish bite as soon as the light goes over them', blue: 'you can see right down to the bottom' };
  const once = (key, msg, cls) => { const h = st(); h.said = h.said || {}; if (h.said[key]) return; h.said[key] = true; W.log(msg, cls); };   // once in a save (W.logOnce only leaves out a line that has just been said)
  const L = G.data.zones.lake; if (!L) throw new Error('[shore] lake must be registered before works-shore.js');

  // ---------------------------------------------------------------- the lighthouse
  const AT = { x: 92, y: 7 }, TURN = 12, LAG = 3;                 // seconds a turn; how long the fish stay up after it has gone over
  const FIRE = ['     ', '  ^  ', ' ▄█▄ ', '▟███▙'], TOWER = ['  _  ', ' /▒\\ ', ' ▐█▌ ', ' ▐█▌ ', ' ▐▪▌ ', ' ▐█▌ ', '▟███▙'];
  const beamAt = (t) => (t / TURN) * Math.PI * 2;
  // seconds since the beam went over a place (rows count double: a cell is twice as tall as it is wide)
  const since = (t, x, y) => { let a = beamAt(t) - Math.atan2((y - AT.y) * 2, x - AT.x); a = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); return a / (Math.PI * 2) * TURN; };
  // called from js/content/lake.js: is this water lit by the lighthouse, and can you see the bottom through it
  M.beam = (z, x, y) => z.id === 'lake' && stage() >= 3 && since(z.t, x, y) <= LAG;
  M.clearWater = (z, x, y) => M.beam(z, x, y) && st().beam === 'blue';
  const isWater = (z, x, y) => { const q = z.inside(x, y) && z.tileAt(x, y); return !!q && (q.ch === '~' || q.ch === '≈'); };
  const CHURCH = { x: 112, y: 30, art: ['      †      ', '     / \\     ', '     |o|     ', '  ___|_|     ', ' /   | |\\    ', ' | n | |n|   ', ' |___|_|_|   '] };
  function beams(z) {
    W.fx.add(z, { life: 1e9, layer: 'air', still: () => stage() < 3, draw(pen, t, k, zz) {
      if (stage() < 3 || (G.quiet && G.quiet.dark(zz))) return; const c = rgb(COL[st().beam] || COL.plain), a = beamAt(zz.t), p = zz.player, cs = Math.cos(a), sn = Math.sin(a) / 2, seen = new Set();
      for (let r = 5; r < 100; r += 0.7) { const wide = 0.5 + r * 0.045; for (let w = -wide; w <= wide; w += 0.7) { const x = Math.round(AT.x + cs * r - sn * 2 * w), y = Math.round(AT.y - 4 + sn * r + 4 * Math.min(1, r / 30) + cs * w / 2), i = y * zz.w + x; if (seen.has(i) || Math.abs(x - p.x) > 60 || Math.abs(y - p.y) > 24) continue; seen.add(i); if (!isWater(zz, x, y)) continue; const f = Math.max(0.25, 1 - r / 110); pen.put(x, y, (x + y) % 3 ? '~' : '≈', [c[0] * f, c[1] * f, c[2] * f], [c[0] * f * 0.3 + 14 * f, c[1] * f * 0.3 + 14 * f, c[2] * f * 0.36 + 14 * f]); } }
      if (st().beam === 'blue') CHURCH.art.forEach((row, j) => Array.from(row).forEach((ch, i) => { const x = CHURCH.x + i, y = CHURCH.y + j, s = since(zz.t, x, y); if (ch !== ' ' && s < 4.5 && isWater(zz, x, y)) { const f = 1 - s / 4.5; pen.put(x, y, ch, [60 + 110 * f, 90 + 120 * f, 120 + 130 * f]); } }));
    } });
  }
  G.registerEntityKind('beacon', { layer: 2, remember: true, verb: () => 'look at', defaults: { solid: true, footprint: true, footprintBox: false, glyph: '▟', color: '#c8bca0', name: 'the lighthouse', spriteAnchor: { x: 2, y: 3 } },
    init(e) { lookBeacon(e); }, onBump: () => beaconTalk() });
  function lookBeacon(e) {
    const n = stage(), c = n >= 3 ? COL[st().beam] || COL.plain : n === 1 ? '#ff9a4a' : COL.plain; e.sprite = n >= 2 ? TOWER : FIRE; e.spriteAnchor = { x: 2, y: n >= 2 ? 6 : 3 };
    e.spriteColor = (ch) => (ch === '^' || ch === '▒' ? (n >= 3 && G.quiet && G.quiet.dark(W.zone) ? '#3a3a46' : c) : ch === '▪' ? '#4a4436' : null); e.name = n >= 2 ? 'the lighthouse' : 'a stone foot with a fire on it';
    e.desc = () => n >= 3 && G.quiet.dark(W.zone) ? 'The lighthouse, dark from top to bottom. You can see where it is because there are no stars in it.' : n >= 3 ? 'The lighthouse. The lamp goes round once in ' + TURN + ' seconds, and the light goes right across the lake.' : n === 2 ? 'The lighthouse, with one steady lamp in it. It\'s built so the lamp could turn.' : 'The bottom of a lighthouse, with a fire on it until there\'s a top.'; e.light = W.light({ radius: n >= 2 ? 11 : 6, color: c, intensity: n >= 2 ? 1.2 : 0.9, flicker: n === 1 ? 0.25 : 0.03 });
  }
  function beaconTalk() {
    const h = st(), own = Object.keys(h.sea || {}); if (stage() < 3) return G.ui.say(stage() === 2 ? 'the lighthouse' : 'a stone foot with a fire on it', stage() === 2 ? 'One steady lamp behind plain glass. There\'s a rail for the lamp to turn on, and a slot in front of it for a bigger piece of glass.' : 'Dree\'s cousins laid the stones and went home. The fire is candle ends from your works, and it can be seen from the ferry.');
    if (G.quiet.dark(W.zone)) return G.ui.say('the lighthouse', 'The lamp is out, and still going round. You can hear it. The big piece of glass in front of it is full of stars.');
    G.ui.say('the lighthouse', 'The lamp turns by itself now. There\'s a slot in front of it for a piece of coloured glass' + (h.beam ? ', and the ' + h.beam + ' one is in it: ' + WHAT[h.beam] + '.' : '.') + '\n\nWherever the light has just been, glowfish come up to look at it.',
      [...own.filter((k) => k !== h.beam).map((k) => ({ label: 'put the ' + k + ' glass in (' + WHAT[k] + ')', fn: () => { h.beam = k; G.save(); const e = W.zone.find('beacon'); if (e) lookBeacon(e); W.log('You slide the ' + k + ' glass into the slot, and the light going round the lake turns ' + k + '.', 'c-acc'); console.log('[shore] beam', k); } })), ...((h.darkSky || 0) >= 2 ? [{ label: 'pull the hood down', fn: () => G.quiet.hood(W.zone) }] : []), { label: 'leave it as it is', fn() {} }]);
  }
  M.PUSH = 'Dree puts the coloured glass in front of the lamp and gives the whole thing a push, and it keeps going round after she lets go.';   // also the order book's words for it (works-trade.js)
  M.dree = () => { const h = st(), k = 'dree' + stage(); if (!stage() || (h.said || {})[k]) return null; (h.said = h.said || {})[k] = true; return stage() === 3 ? 'I can see my own hands out there now. ' + (h.beam === 'blue' ? 'I can see the BOTTOM of some of it.' : h.beam ? 'They\'re ' + h.beam + '.' : '') + ' Thank you, I think.\n\nAre you going to the island?' : stage() === 2 ? 'I rowed home by it last night. It\'s the first time I\'ve known which way home was.\n\nAre you going to the island?' : 'You can see that fire from the middle of the lake. I went out to check.\n\nAre you going to the island?'; };   // js/content/lake.js, once for each part
  M.asleep = (e) => stage() >= 3 && st().beam === 'red' && !(e.hp < e.maxHp);   // from js/content/lake.js: a goose the red light has put to sleep (hitting it wakes it)
  L.entities.push({ kind: 'beacon', id: 'beacon', x: AT.x, y: AT.y, when: () => stage() > 0 });
  G.on('zone', (id, z) => { if (id === 'lake' && stage() > 0) { beams(z); G.discover('n_beacon'); if (stage() >= 3 && !(G.quiet && G.quiet.on())) once('beam', 'The light from your lighthouse comes across the water, goes over you, and carries on round.', 'c-ff'); } });
  G.on('tick', () => {
    const z = W.zone; if (!z || z.id !== 'lake' || stage() < 3) return; const b = st().beam;
    if (b === 'red') { for (const e of z.entities) if (!e.dead && (e.enemy === 'goose' || e.enemy === 'crayfish')) { if (e.hp < e.maxHp) continue; e.stun = 2.5; e.engaged = false; if (Math.random() < 0.04) z.float(e.x, e.y - 1, 'z', '#c8a0a0', 1); } }
    if (b === 'green' && z.fish && z.fish.phase === 'wait' && z.fish.bob && z.fish.t > 0.3 && M.beam(z, z.fish.bob.x, z.fish.bob.y)) { z.fish.t = 0.3; z.fish.nibbles = 0; }
    if (b === 'blue' && Math.abs(z.player.x - CHURCH.x) < 45 && Math.abs(z.player.y - CHURCH.y) < 16 && since(z.t, CHURCH.x + 6, CHURCH.y + 3) < 1.1) { once('church', 'The blue light goes over, and there\'s a church down there. Its bell rings once, under the water.', 'c-ff'); G.findSecret('works_church'); }
  });
  G.registerSecret('works_church', 'the church under the lake');
  // what people say: Brannoch (village.js) and the notice board. Brannoch's question is what points at the den
  const GOS = G.gossip = G.gossip || {}, asks = () => { const h = st(); return !!h && !!h.posts.c1 && !h.bellows; };
  (GOS.brannoch = GOS.brannoch || []).push([asks, 'My grandfather\'s lot kept something under the roots, to blow on their fires. Right in the middle. He said it couldn\'t stand the light.\n\n...Is it still there?'], [() => !!st() && !!st().bellows && (st().beacon !== 3 || !st().blowNext), 'You found it. And it\'s got a fire.\n\n(He puts the hammer down for a moment.)\n\nMy grandfather was sorry about that newt all his life. ...Good.']);
  (GOS.gourdon = GOS.gourdon || []).push([() => !!st() && !!st().bellows, 'The ground\'s WARM by the big tree! I can\'t feel my foot, because it\'s a stick, but the pumpkins told me. The crows are all lying down on it.']);
  (GOS.notices = GOS.notices || []).push([() => !!st() && !!st().bellows, 'The Hollow Tree is WARM. This has been looked into and is quite all right. - Mayor Toll'], [() => !!st() && st().beacon >= 2, 'WANTED: sea glass, for a jar. Not for anything. - N. and P.']);
  G.on('tick', () => { const h = st(); if (!asks() || h.brannochAsked || !(h.posts.c2 || (h.orders || {}).bottle)) return; h.brannochAsked = true; W.log('Brannoch sends word: his grandfather\'s lot kept something in the middle of the roots, to blow on their fires. It couldn\'t stand the light. He\'d like to know if it\'s still there.', 'c-acc'); });
  G.on('worksOrder', (id) => {
    const h = st(); if (id === 'bottle') { G.give('bigbottle'); return; } if (!/^beacon/.test(id)) return;
    if (h.beacon === 3) h.beam = Object.keys(h.sea || {})[0] || null; const z = W.zone; if (z && z.id === 'lake') { const e = z.find('beacon'); if (e) lookBeacon(e); else z.spawn({ kind: 'beacon', id: 'beacon', x: AT.x, y: AT.y }); if (h.beacon === 1) beams(z); G.hall.stepOut(z); }
    if (h.beacon === 3) { const own = Object.keys(h.sea || {}), put = (k) => { h.beam = k; G.save(); const e = W.zone && W.zone.id === 'lake' && W.zone.find('beacon'); if (e) lookBeacon(e); console.log('[shore] beam', k); G.ui.say('Dree', M.PUSH); };   // the question took the place of what the order book had said
      if (own.length > 1) G.ui.say('Dree', 'Which one do you want in front of the lamp first?\n\nIt lifts out. If you change your mind, go to the lighthouse and swap it.', own.map((k) => ({ label: 'the ' + k + ' glass (' + WHAT[k] + ')', fn: () => put(k) }))); else W.log('The ' + h.beam + ' glass is in front of the lamp: ' + WHAT[h.beam] + '. If you find another colour out on the rock, you can swap them at the lighthouse.', 'c-acc'); }
    console.log('[shore] lighthouse, part', h.beacon);
  });

  // ---------------------------------------------------------------- the islet: a hump of rock, and what the lake gives back when the water's out
  const I = { W: 88, H: 36, x: 16, y: 17, low: 17, turn: 2.5, rise: 9, high: 5, out: 30, far: 64, near: 1 };   // seconds; rise and out: cells a second
  const far = (x, y) => Math.max(0, Math.hypot(x - I.x, (y - I.y) * 1.8) - 11);
  // a tide: out quickly, a long low, a moment when it stands still, and in again
  const T1 = (I.far - I.near) / I.out, T2 = T1 + I.low, T3 = T2 + (I.far - I.near) / I.rise, TIDE = T3 + I.high;
  const edge = (t) => { const s = ((t % TIDE) + TIDE) % TIDE; return s < T1 ? I.near + s * I.out : s < T2 ? I.far : s < T3 ? I.far - (s - T2) * I.rise : I.near; };
  const state = (t) => { const s = ((t % TIDE) + TIDE) % TIDE; return s < T1 ? 'going out' : s < T2 - I.turn ? 'out' : s < T2 ? 'about to turn' : s < T3 ? 'coming in' : 'in'; };
  const BIG = [['red', 71, 9], ['green', 64, 31], ['blue', 81, 21]], RIBS = { x0: 66, x1: 74, y0: 6, y1: 12 };
  const beach = (x, y) => y > 1 && y < I.H - 2 && x > 6 && far(x, y) < I.far - 1 + 3 * Math.sin(y * 0.9) && Math.abs(y - 17) < 15.5 - Math.max(0, x - 70) * 0.35;
  const K = G.mapkit.grid(I.W, I.H, '~', 58);
  for (let y = 0; y < I.H; y++) for (let x = 0; x < I.W; x++) if (beach(x, y)) K.set(x, y, far(x, y) <= 0 ? ',' : 'w');
  for (const [x, y] of [[30, 9], [38, 26], [45, 13], [52, 22], [58, 8], [34, 19], [60, 27]]) { K.set(x, y, 'o'); K.set(x + 1, y, 'o'); }
  for (let x = RIBS.x0; x <= RIBS.x1; x++) { if (x % 2 === 0) { K.set(x, RIBS.y0, 'r'); K.set(x, RIBS.y1, 'r'); } else { K.set(x, RIBS.y0, 'k'); K.set(x, RIBS.y1, 'k'); } } for (let y = RIBS.y0; y <= RIBS.y1; y++) K.set(RIBS.x0, y, 'r');
  for (let y = RIBS.y0 + 1; y < RIBS.y1; y++) if (y !== 9) K.set(RIBS.x1, y, 'k');   // one way in, on the side away from the rock
  const MAP = K.rows(), FILLS = 1200, evening = () => Math.floor(G.state.playTime / FILLS), bag = () => (W.zone && W.zone._arms) || [];
  const load = () => bag().reduce((n, b) => n + (b.big ? 3 : 1), 0);
  G.on('stats', (s) => { const z = W.zone; if (z && z.id === 'islet' && z._arms && z._arms.length) s.speed = (s.speed || 1) * Math.max(0.28, 1 - 0.13 * load()); });
  const FOUND = { glass: { glyph: '◦', name: 'a bit of sea glass', color: ['#7aeaa0', '#7ab8ff', '#ff9a8a', '#e8e0c0'] }, purse: { glyph: '¤', name: 'somebody\'s purse', color: ['#d8b060'] }, iron: { glyph: '▪', name: 'a lump of ironstone', color: ['#b08a70'] } };
  const FINDS = 22, bare = () => { const h = st(); return !!h.islet && h.islet.eve === evening() && h.islet.got.length >= FINDS && Object.keys(h.sea || {}).length >= BIG.length; };
  const wait = () => { const m = Math.ceil((FILLS - G.state.playTime % FILLS) / 60); return m > 1 ? 'about ' + m + ' minutes' : 'a minute'; };
  function strew(z) {
    for (const e of z.entities.filter((q) => q.kind === 'washed')) z.remove(e);
    const h = st(); if (!h.islet || h.islet.eve !== evening()) h.islet = { eve: evening(), got: [] }; const got = h.islet.got, hash = (n, k) => W.fx.hash(n, h.islet.eve % 997, k);
    for (let n = 0, made = 0; n < 200 && made < FINDS; n++) { const x = 28 + Math.floor(hash(n, 1) * 56), y = 3 + Math.floor(hash(n, 2) * 30); if (MAP[y][x] !== 'w' || far(x, y) < 8) continue; const what = made < 16 ? 'glass' : made < 20 ? 'purse' : 'iron', id = 'find' + made++; if (!got.includes(id)) { const f = FOUND[what]; z.spawn({ kind: 'washed', id, what, x, y, glyph: f.glyph, name: f.name, color: f.color[n % f.color.length] }); } }
    for (const [k, x, y] of BIG) if (!(h.sea || {})[k]) z.spawn({ kind: 'washed', id: 'big_' + k, what: 'big', big: k, x, y, glyph: '◆', name: 'a big piece of ' + k + ' glass', color: COL[k], light: { radius: 1.6, color: COL[k], intensity: 0.6, flicker: 0.1 } });
  }
  G.registerEntityKind('washed', { layer: 1, remember: true, verb: () => 'pick up', defaults: { solid: false, desc: 'It washed up out of the lake, a long time after somebody dropped it in.' },
    onStep(e, z) {
      z.remove(e); (z._arms = z._arms || []).push({ id: e.id, what: e.what, big: e.big, x: e.x, y: e.y, glyph: e.glyph, name: e.name, color: e.color }); z.float(e.x, e.y, e.big ? 'heavy' : '+1', e.color, 0.8);
      once('arms', 'You pick it up. The more you\'re carrying the slower you go, and none of it is yours until you\'re back on the rock.', 'c-acc'); if (e.big) W.log('It\'s as big as a dinner plate and much heavier.', 'c-acc');
    } });
  function home(z) {   // on the rock with your arms full: it's yours
    const h = st(), A = z._arms; z._arms = []; let glass = 0; h.sea = h.sea || {};
    for (const b of A) {
      if (b.big) { const first = !Object.keys(h.sea).length; h.sea[b.big] = true; W.log('You get the big piece of ' + b.big + ' glass up on to the rock.' + (first ? ' It would fit in the front of a lamp.' : ''), 'c-good'); G.give('bigsea_' + b.big, 1, true); G.findSecret('works_islet'); if (first && !(h.recipes || {}).colour) { h.recipes.colour = true; W.log('You hold it up to the light and see how the colour goes all the way through. The glaziers at the works could do that.', 'c-acc'); } console.log('[shore] sea glass', b.big); continue; }
      h.islet.got.push(b.id); if (b.what === 'glass') glass++; else if (b.what === 'purse') { const n = G.irand(400, 900); G.gain(n); W.log('There are ' + G.fmt(n) + ' fireflies in the purse, and they\'re very glad to be out of it.', 'c-ff'); } else G.give('ironstone');
    }
    if (glass) { G.give('seaglass', glass, true); const n = G.qty('seaglass'); W.log('You put ' + glass + ' ' + G.pl(glass, 'bit', 'bits') + ' of sea glass in your pocket.' + (n > glass ? ' That makes ' + n + '.' : '') + (n >= 20 ? ' It\'s enough to fill a jar.' : ''), 'c-good'); if (!h.jars) once('twins', 'Nim and Pim have an empty jar on their windowsill, in the village, at the house with two chimneys.', 'muted'); }
    if (bare() && A.length) W.log('That\'s everything. The lake will put more out in ' + wait() + '.', 'c-acc'); G.save();
  }
  function caught(z) {
    const A = z._arms || []; z._arms = []; for (const b of A) z.spawn(Object.assign({ kind: 'washed' }, b, b.big ? { light: { radius: 1.6, color: b.color, intensity: 0.6, flicker: 0.1 } } : {}));
    W.log(A.length ? 'The tide picks you up and puts you down on the rock. It keeps everything you were carrying.' : 'The tide picks you up and puts you down on the rock.', 'c-bad'); console.log('[shore] caught by the tide with', A.length); W.teleport(I.x + 3, I.y);
  }
  let from = null;
  const deck = L.entities.find((e) => e.id === 'dree');
  M.ferry = (z) => (stage() >= 2 ? [{ label: 'to the rock you go round' + (bare() ? ' (bare for ' + wait() + ')' : ''), fn: () => { from = { x: z.player.x, y: z.player.y }; W.log(bare() ? 'Dree rows out to the rock. "You\'ve had the lot," she says. "Give it ' + wait() + '. It\'s an old lake, and it has to think what else it\'s got."' : 'Dree rows out to the rock. She won\'t get out. "It gives things back," she says. "It doesn\'t like you being slow about it."', 'c-acc'); console.log('[shore] to the islet'); G.enterZone('islet'); } }] : []);
  G.registerZone({
    id: 'islet', name: 'the islet', scale: 2, map: MAP, ambient: 0.42, ambientColor: '#a8b8d8', music: 'stillwater',
    spawn: { x: 9, y: 17 }, entries: { boat: { x: 9, y: 17 } }, respawn: { zone: 'lake', x: L.entries.east.x, y: L.entries.east.y },
    hudLine: (z) => ['the tide', 'is ' + state(z._tide) + '. you\'re carrying ' + (bag().length || 'nothing')],
    legend: {
      ',': { tile: '.', name: 'the rock', glyphs: '.,\'', color: ['#8a8a80', '#7c7c74'], desc: 'Bare rock with gull droppings on it. The water never comes up this far.' },
      w: { tile: '.', name: 'wet sand', glyphs: '...·', color: ['#8a7e64', '#7c7058', '#948870'], desc: 'Wet sand with the marks of the last tide in it.' },
      '~': { tile: '~', name: 'the lake', color: ['#2e5878', '#33617f', '#2a5170'], frames: '~~~~~~~≈', wave: true, fps: 0.45, desc: 'Stillwater, all the way round.' },
      f: { tile: '≈', solid: true, name: 'the edge of the water', glyph: '≈', color: ['#b8d0dc', '#a0c0d0'], desc: 'Foam.' },
      o: { tile: '#', opaque: false, name: 'a black rock', glyph: 'o', color: '#5a5a60', desc: 'It has weed on it, and something in the weed is looking at you.' },
      r: { tile: '#', opaque: false, name: 'a ship\'s rib', glyph: ')', color: '#7a6248', desc: 'What\'s left of a boat a good deal bigger than Dree\'s.' }, k: { tile: '#', opaque: false, name: 'planks', glyph: '=', color: '#6a5440', desc: 'Black planks, still nailed on.' },
    },
    entities: [
      { kind: 'thing', id: 'islet_boat', x: 6, y: 17, glyph: '☻', color: '#5a6a80', name: 'Dree, in her boat', verb: 'talk to', solid: true, sprite: ['\\☻/'], spriteAnchor: { x: 1, y: 0 }, footprint: true, desc: 'Dree, sitting in her boat with her back to the rock.', onBump: () => G.ui.say('Dree', G.pick(['Finished? I counted your feet. You\'ve still got both.', 'I\'ve gone round this rock for thirty years. I thought it was only in the way.', 'If you find a brown glove, it\'s mine.']), [{ label: 'back to the shore', fn: () => { const p = from || { x: deck.x + 2, y: deck.y }; G.enterZone('lake', p.x, p.y); } }, { label: 'not yet', fn() {} }]) },
      { kind: 'thing', id: 'islet_tree', x: 17, y: 15, glyph: 'Y', sprite: ['\\ \\|/', ' \\|/ ', '  |  '], spriteAnchor: { x: 2, y: 2 }, footprint: true, solid: true, verb: null, color: '#8a7a68', name: 'a dead tree', desc: 'A dead tree, full of things the water has hung in it: a stocking, half an oar, a very old kite.' },
    ],
    onEnter(z) { z._arms = []; z._tide = T3; z._edge = null; strew(z); wet(z); G.discover('n_islet'); W.logOnce('shore:islet', bare() ? 'The water goes out, and there\'s nothing on the sand but your own footprints. The lake will put more out in ' + wait() + '.' : 'The water is right up round the rock. As you watch, it starts to go out, and it leaves things behind.', 'c-acc'); },
    onFrame(z, dt) {
      const was = state(z._tide); z._tide += dt; const now = state(z._tide); wet(z); const p = z.player;
      if (now === 'going out' && was === 'in' && st().islet.eve !== evening()) { strew(z); W.log('The water starts to go out, and this time it leaves more things behind.', 'c-acc'); }   // for somebody who waited here for it
      if (now !== was && now === 'about to turn') W.log('The water stops, a long way out. Then it starts to hiss.', 'c-bad'); if (now !== was && now === 'coming in') z.float(p.x, p.y, 'it\'s coming in', '#b8d0dc', 1);
      const d = far(p.x, p.y); if (d <= 0) { if (z._arms.length) home(z); } else if (d > z._edge + 0.5) caught(z);
    },
  });
  // the cells the water has crossed since last time
  function wet(z) {
    const e = edge(z._tide); if (z._edge != null && Math.floor(e) === Math.floor(z._edge)) { z._edge = e; return; } z._edge = e; let ch = false;
    for (let y = 0; y < I.H; y++) for (let x = 0; x < I.W; x++) { if (MAP[y][x] !== 'w') continue; const d = far(x, y), want = d > e + 2 ? '~' : d > e ? 'f' : 'w', i = y * z.w + x; if (z.cells[i].ch !== want) { z.cells[i] = z.resolveTile(want); ch = true; } } if (ch) z.invalidate();
  }
  G.registerSecret('works_islet', 'the rock Dree goes round');
  G.registerNote({ id: 'n_islet', cat: 'places', title: 'the islet', text: 'A rock in Stillwater that Dree has rowed round for thirty years. When the water goes out it leaves a wide beach, with **everything the lake has been given** on it. When it comes in it comes quickly, and it takes back whatever you haven\'t got up on to the rock.\n\nAbout every twenty minutes the lake puts out more. Dree can tell you whether it has.' });
  G.registerNote({ id: 'n_beacon', cat: 'places', title: 'the lighthouse', text: () => 'It stands on the north beach of Stillwater, and the works built it.' + (stage() === 1 ? '\n\nSo far it\'s a stone foot with a fire on it.' : stage() === 2 ? '\n\nThere\'s a slot in front of the lamp for **a big piece of coloured glass**. ' + (Object.keys(st().sea || {}).length ? 'You\'ve got one that would fit.' : 'There are some out on the rock that Dree rows round.') : '\n\nThe light goes round once every ' + TURN + ' seconds, and glowfish come up wherever it has just been. The glass in front of the lamp can be swapped, at the lighthouse:\n\n**red**: ' + WHAT.red + ', until you hit one\n**green**: ' + WHAT.green + '\n**blue**: ' + WHAT.blue) });

  // ---------------------------------------------------------------- the twins' jar
  const V = G.data.zones.village, JAR = 20;
  V.entities.push({ kind: 'thing', id: 'works_jar', x: 36, y: 24, glyph: 'u', color: '#8ab8c8', name: 'a jar on the sill', verb: 'look in', solid: true, when: () => stage() >= 2, desc: () => { const h = st(); return h.jars ? 'The twins\' jar, full of sea glass, with a candle behind it.' : 'A big glass jar on the twins\' windowsill, with a label in two different hands: "SEA GLASS. FULL PLEASE."'; },
    onBump() {
      const h = st(), n = G.qty('seaglass'); if (n < JAR) return G.ui.say('Nim and Pim', (h.jars ? '"The first jar is OURS," says Nim. "The next jar is ALSO ours," says Pim. "But we\'ll swap you something for it." ' : '"It has to be from the lake," says Nim. "And it has to be FULL," says Pim. ') + '\n\nYou have ' + n + ' of the ' + JAR + ' bits it takes.');
      G.take('seaglass', JAR); h.jars = (h.jars || 0) + 1; console.log('[shore] jar', h.jars);
      if (h.jars === 1) { G.give('seabeads'); G.ui.say('Nim and Pim', 'It takes them an hour to put it all in, one bit at a time, in an order they won\'t explain.\n\n"We made you this," says Nim. "Out of the best ones," says Pim. "So the jar isn\'t quite full," they say, and look at each other.'); } else { G.give('ironstone', 3); G.give('nightbun'); G.ui.say('Nim and Pim', '"We\'ve run out of string," says Nim. "We found these under the stairs," says Pim. It\'s three lumps of ironstone and a bun, and the bun has only been bitten once.'); } fullJar(W.zone); G.save();
    } });
  const fullJar = (z) => { const e = z && z.id === 'village' && z.find('works_jar'); if (!e || !st().jars) return; e.glyph = 'ü'; e.color = '#8af0d8'; e.light = W.light({ radius: 3, color: '#8ad8c8', intensity: 0.8, flicker: 0.1 }); };
  G.on('zone', (id, z) => { if (id === 'village' && st()) fullJar(z); });
  G.registerItem({ id: 'seaglass', name: 'a bit of sea glass', plural: 'bits of sea glass', color: '#8ad8c8', desc: 'Green or blue or red, and rubbed soft. Nim and Pim want twenty of them for a jar.' });
  for (const k of ['red', 'green', 'blue']) G.registerItem({ id: 'bigsea_' + k, name: 'a big piece of ' + k + ' sea glass', color: COL[k], desc: 'As big as a dinner plate. In front of the lighthouse lamp: ' + WHAT[k] + '.' });
  G.registerItem({ id: 'seabeads', name: 'a string of sea glass', slot: 'charm', stats: { hp: 25, light: 1 }, color: '#8ad8c8', desc: 'Bits of green and blue glass, rubbed soft by the lake and tied on a string by two people who disagreed about the order.' });

  // ---------------------------------------------------------------- the big bottle
  G.ABILITIES.swallow = 'in a fight a potion is drunk first, at once, and can\'t be spoiled, once every W.SWALLOW s (engine W.healBest; the big bottle)';
  G.registerItem({ id: 'bigbottle', name: 'a big bottle', key: true, ability: 'swallow', color: '#9ad0b8', does: 'drink a potion in the middle of a fight without stopping, once every six seconds', desc: 'Mags blew it herself, badly, from your glass. It has a neck wide enough to pour a whole potion down your throat in one go. In a fight, h goes to your potions first.' });

  // ---------------------------------------------------------------- the crack in the Hollow Tree, and what the warm air did
  let here = 0; G.on('zone', () => { here = 0; }); G.on('worldframe', (z, dt) => { here += dt; });   // a key still held down on arriving would take you straight back
  const H1 = G.data.zones.hollow1; H1.entries.crack = { x: 62, y: 33 }; const calm = () => !!(st() && st().bellows);
  H1.entities.push({ kind: 'thing', id: 'h1_crack', x: 62, y: 31, glyph: '≀', color: '#d8a070', name: 'a crack in the roots', verb: 'look into', solid: true, when: () => G.flag('stagDead') || G.flag('dawn'), light: { radius: 2, color: '#ff9a5a', intensity: 0.4, flicker: 0.4 },
    desc: () => (calm() ? 'The way down to Bellows\' den. Warm air comes up it, slowly.' : 'A long crack between two roots. Air comes out of it for a while, and then goes in.'),
    onBump() { if (here < 1) return; if (!calm()) return W.log('You put your hand to the crack. The air blows out on it, stops, and then pulls. It\'s much too deep to see into, and you couldn\'t get down it from here.', 'c-acc'); W.log('You let yourself down between the roots.', 'c-acc'); G.enterZone('roots', G.data.zones.roots.entries.stair.x, G.data.zones.roots.entries.stair.y); } });
  G.data.zones.roots.entities.push({ kind: 'thing', id: 'roots_stair', x: R.CX, y: 27, glyph: 'H', color: '#c8a870', name: 'a stair in a split root', verb: 'climb', solid: true, desc: () => (calm() ? 'Steps worn into the inside of a root. They come out at the bottom of the Hollow Tree.' : 'Steps cut in the inside of a root, going up. They\'re blocked by something large and grey.'),
    onBump() { if (here < 1) return; if (!calm()) return W.log('You\'re not going to get past it.', 'muted'); W.log('You climb up inside the root and come out in the Hollow Tree, which is a good deal warmer than it was.', 'c-acc'); G.enterZone('hollow1', H1.entries.crack.x, H1.entries.crack.y); } });
  G.on('zone', (id, z) => { if (id !== 'hollow1' || !calm()) return; z.ambient = Math.max(z.ambient, 0.4); for (const e of z.entities.slice()) if (e.enemy === 'barkmite') z.remove(e); W.logOnce('shore:warm', 'Warm air is coming up through the roots. All the fungus in the walls has lit up, and the barkmites have moved out.', 'c-good'); });
})();
