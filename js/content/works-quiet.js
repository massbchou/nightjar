// The quiet hour (docs/wiki/59-works-night.md "The quiet hour"): every light in the valley out, and the stars in things. A jar of night uncorked out of
// doors brings it on at any hour, and it stays until you cork it, go under the ground, or leave the game for a while; once the last of Wen's order is paid it also comes by
// itself at one in the morning. It's drawn, and that's all: the clock doesn't move (G.sky.phase is as it was), so nothing that goes by the hour opens.
// G.quiet: on() is it on now, dark(z) are the lights out here (the hood, too), start(why), stop(why). State: hs().quiet, .figure, .lines, .star. Logs: '[quiet]'.
(function () {
  const W = G.world, S = G.sky, NS = G.night, N = window.NIGHT_CORE, hs = () => (G.state && G.state.hall) || null, FROM = 1, HOURS = 1.2;
  const Q = G.quiet = { JAR: 50, LEND: 1200, BLIND: 6 }, fx = W.fx, rgb = W.rgb;
  // where it reaches: out of doors in the valley, and the insides of houses there. Anywhere else, the jar's night stays behind
  const INSIDE = new Set(['house', 'home_pell', 'home_ida', 'home_smith', 'home_mags', 'home_tobble', 'home_twins', 'home_mayor', 'observatory', 'belfry', 'forest_hut', 'works', 'lookout', 'islet']), under = (def) => S.outdoors(def) || INSIDE.has(def.id);
  Q.everyNight = () => S.on() && !!hs() && (hs().darkSky || 0) >= 3;
  const byItself = () => Q.everyNight() && S.hour() >= FROM && S.hour() < FROM + HOURS;
  Q.on = () => S.on() && !!hs() && (!!hs().quiet || byItself());
  Q.corks = () => !!(hs() && hs().quiet);
  Q.dark = (z) => Q.on() || !!(z && z._hood > z.t);
  const NIGHT = [0.13, 0.145, 0.27], light = S.light; S.light = () => (Q.on() ? NIGHT : light());

  // ---------------------------------------------------------------- the lights go down one after another, nearest first, and come back together
  const outside = (z) => !!z && !!z.def && S.outdoors(z.def);
  function dim(z, at) { let n = 0; for (const e of z.entities) if (e.light && e !== z.player && Math.hypot(e.x - z.player.x, (e.y - z.player.y) * 1.7) <= at) { e._lit = e.light; e.light = null; n++; } if (n) z.invalidate(); }
  function relight(z) { for (const e of z.entities) if (e._lit) { if (!e.light) e.light = e._lit; delete e._lit; } z.invalidate(); }
  const cap1 = (s) => s[0].toUpperCase() + s.slice(1), STARRY = /roof|dome|the well|^water$/, C = [[214, 222, 255], [255, 240, 214], [170, 190, 250]];
  function stars(z) {   // in the water, the wet roofs, the well, the windows
    if (z._stars) return z._stars; const L = []; for (let y = 0; y < z.h; y++) for (let x = 0; x < z.w; x++) { const h = fx.hash(x, y, 77); if (h < 0.88) continue; const t = z.tileAt(x, y); if (!(t.ch === '~' || STARRY.test(t.name || ''))) continue; if (h > (t.ch === '~' ? 0.955 : 0.88)) L.push([x, y, h]); }
    for (const e of z.entities) if (e.kind === 'window') L.push([e.x, e.y, 0.99]); return (z._stars = L);
  }
  function show(z) {
    if (z._quiet) return; z._quiet = { t: z.t }; if (!outside(z)) return; const mine = z._quiet; stars(z);
    fx.add(z, { life: 1e9, layer: 'ground', until: () => z._quiet !== mine, draw(pen, t) { const p = z.player; for (const [x, y, h] of z._stars) { if (Math.abs(x - p.x) > 60 || Math.abs(y - p.y) > 26) continue; const s = t * 1.2 - Math.hypot(x - p.x, y - p.y) * 0.03; if (s < 0) continue; const a = Math.min(1, s) * (0.62 + 0.38 * fx.hash(x, y, fx.beat(t + h * 40, 1))), c = C[Math.floor(h * 997) % 3]; pen.put(x, y, h > 0.982 ? '*' : h > 0.95 ? '+' : '.', c.map((v) => v * a)); } } });
    if (z.id === 'lake') fish(z, mine); PLACES.forEach((f) => f(z, true));
  }
  function hide(z) { if (!z._quiet) return; z._quiet = null; relight(z); PLACES.forEach((f) => f(z, false)); }
  function frame() { const z = W.zone; if (!z || !z.def || !S.on()) return; if (Q.on() && under(z.def)) { if (!z._quiet) show(z); if (outside(z)) dim(z, (z.t - z._quiet.t) * 26 + 3); } else if (z._quiet) hide(z); }
  const up = W.update; W.update = (dt) => { const r = up(dt); frame(); return r; };
  G.on('zone', (id, z) => {
    const h = hs(), d = G.data.zones[id]; if (h && h.quiet && d && !under(d)) { h.quiet = false; console.log('[quiet] ended: under the ground, in', id); W.log('The night stays behind at the door.', 'muted'); } if (z) z._quiet = null; frame(); });
  let was = false; G.on('tick', () => { if (!S.on() || !hs()) return; const b = byItself(); if (b !== was) { was = b; const z = W.zone; if (z && outside(z) && !hs().quiet) W.log(b ? 'It\'s one in the morning, and every lamp in the valley goes down.' : 'The lamps come up again, a street at a time.', 'c-acc'); } });
  // paid for under the ground, it waits until you come up
  G.on('zone', (id) => { const h = hs(), d = G.data.zones[id]; if (h && h.quietDue && d && under(d)) { delete h.quietDue; Q.start('come up into it'); } });
  Q.start = (why) => { const h = hs(); if (W.zone && !under(W.zone.def)) { h.quietDue = true; return G.save(); } h.quiet = true; G.save(); frame(); console.log('[quiet] on:', why); };
  Q.stop = (why) => { const h = hs(); if (!h.quiet) return; h.quiet = false; G.save(); frame(); console.log('[quiet] off:', why); if (why === 'morning') return; W.log(why === 'round' ? (W.zone && W.zone.id === 'meadow' ? 'The last lamp goes into the ring.' : 'The last of the lamps has gone over the fields.') + ' Then the valley comes back on, one window after another.' : why === 'away' ? 'While you were away the night went back where it came from.' : byItself() ? 'You put the cork back. It\'s still the small hours, so the lamps will stay down for a little while yet.' : 'You let the light back in, and the lamps come up one after another as if they\'d been holding their breath.', 'muted'); };
  G.on('worksOrder', (id) => { if (id === 'round') Q.start('the last order'); });
  G.market.QUIET = 'Wen takes the cork out herself, on the step of the observatory.\n\nThe mayor\'s lamp goes, and the lighthouse, and the lamp on the peak, and then every window down the street, one after another. Nobody says anything. Go out and look. It will stay like this until you press C to let the light back in, or go under the ground.\n\nAfter tonight it comes by itself at one every morning. For any other time you can put a night in a jar, here in the order book.';
  // the hood: the lighthouse alone, for a few seconds
  Q.hood = (z) => { z._hood = z.t + 14; const e = z.find('beacon'), l = e.light; e.light = null; z.invalidate(); setTimeoutGame(z, 14, () => { if (!e.light && !e._lit) e.light = l; z.invalidate(); W.log('Dree lets the rope go, and the light comes round again.', 'muted'); }); if (!hs().flags.hood) { hs().flags.hood = true; G.save(); W.log('You haul on the rope, and the hood comes down over the glass room. The whole lake goes out, and then it turns out to be full of stars.', 'c-ff'); } else W.log('The hood comes down, and the lake fills up with stars.', 'c-acc'); };
  const setTimeoutGame = (z, s, fn) => fx.add(z, { life: 1e9, still: true, layer: 'ground', done: false, until() { if (this.gone) return true; if (z.t - this.t0 >= s) { this.gone = true; fn(); return true; } return false; }, draw() {} });

  // ---------------------------------------------------------------- what there is to find in it, a thing in each place
  const swap = (e, on, more) => { if (!e) return; if (on && !e._day) { e._day = {}; for (const k in more) { e._day[k] = e[k]; e[k] = more[k]; } } else if (!on && e._day) { Object.assign(e, e._day); delete e._day; } if (e.color) e._rgb = rgb(e.color); };
  const count = (k) => { const h = hs(), s = h.said || (h.said = {}); s[k] = (s[k] || 0) + 1; return s[k]; }, turn = (k, L) => L[Math.min(count(k), L.length) - 1];
  // Whatever the hour puts out mustn't go on saying that it's lit. Every lit lamp gets the same words; anything else that shines and says so has a line in OUT:
  // [zone, id, what it says instead]. People have night(), below. Texts that are worked out when they're read (house.js, belfry.js, works-shore.js) ask Q.on() or Q.dark(z) themselves
  const OUT = [
    ['village', 'works_building', { desc: 'The old lantern works, with every window dark. You can hear the hives in there.' }], ['meadow', 'farmlamp', { desc: 'A little island of reeds in the middle of the pond, with a lamp on it that has gone out for now.' }],
    ['hills', 'hills_hut', { desc: 'The signalman\'s hut, up on the crags. You left a light on in it, and it\'s out.' }], ['forest', 'hut_window_l', { name: 'a dark window', desc: 'It\'s dark in there, but there\'s a smell of tea. Someone is home.' }], ['forest', 'hut_window_r', { name: 'a dark window', desc: 'A cat is sitting in this window, looking up.' }],
  ];
  const PLACES = [
    (z, on) => { for (const e of z.entities) { if (e.kind === 'lamp' && (e.isLit || e._day)) swap(e, on, { desc: cap1(e.name) + '. It\'s out for now, like every other light in the valley.', litText: 'It\'s out, and the glass is still warm. It\'ll come up again by itself.' }); else if (e.kind === 'window') swap(e, on, { desc: 'A dark window with the curtains open. Somebody is standing at it, looking up.' }); else if (/^to_home_/.test(e.id)) swap(e, on, { desc: String(W.txt(e._day ? e._day.desc : e.desc, e) || '').replace(', and warm light comes out', ', and it\'s dark inside') }); } for (const [id, k, more] of OUT) if (id === z.id) swap(z.find(k), on, more); },
    (z, on) => { if (z.id !== 'meadow') return; for (const c of z.entities) if (/^st1_/.test(c.id)) swap(c, on, { color: '#5a5a70', spriteColor: null }); swap(z.find('gourdon'), on, { sprite: ['  ^', '┌○┐', ' │ '], name: 'Gourdon, from behind', desc: 'He has turned round to look at the sky. You\'ve never seen the back of him before. There\'s a patch on it, sewn on very neatly.', talk: () => G.ui.say('Gourdon', turn('qgourdon', ['"I\'M NOT SCARING ANYTHING JUST NOW," says Gourdon, almost quietly. "I\'M HAVING A LOOK."', '"THERE\'S MORE OF THEM THAN THERE ARE CROWS," says Gourdon.'])) }); },
    (z, on) => {
      if (z.id !== 'village') return; for (const c of z.entities) if (/^sq_/.test(c.id)) swap(c, on, { color: '#5a5a70', spriteColor: null }); const e = z.find('q_keeper'), s = z.find('statue'); if (!on) { if (e) z.remove(e); return; } if (e || !hs().keeper || !s) return; const at = [[6, 2], [-6, 2], [6, 3], [-7, 3], [0, 4]].map(([a, b]) => [s.x + a, s.y + b]).find(([x, y]) => [-2, -1, 0, 1, 2].every((i) => !z.blocked(x + i, y))); if (!at) return;
      z.spawn({ kind: 'npc', id: 'q_keeper', x: at[0], y: at[1], glyph: 'K', color: '#dfe4f6', sprite: [' ▁▁▁ ', '(- -)', '▐≡≡≡▌', '▟▄▄▄▙'], spriteAnchor: { x: 2, y: 3 }, footprint: true, name: 'the Keeper, on his evening off', desc: 'The Keeper, sitting next to the founder with his hands on his knees. They\'re about the same height.', talk: () => G.ui.say('the Keeper', turn('qkeeper', ['"I left a card on the counter," he says. "It says BACK SHORTLY. I\'ve never used it before."\n\nHe looks up at the founder. "She made the first one, you know. It was only a Tuesday."', '"Every one of those is out on loan," he says, looking up, "and there isn\'t one I want back."', '"Do sit down," he says. "It\'s quite all right. We\'re closed."'])) }); G.hall.stepOut(z);
    },
    (z, on) => {
      if (z.id !== 'lake') return; const e = z.find('q_star'); if (!on) { if (e) z.remove(e); return; } if (e) return; const P0 = z.def.entries.east, at = shore(z, P0); if (!at) return;
      z.spawn({ kind: 'thing', id: 'q_star', x: at[0], y: at[1], solid: true, glyph: '*', color: '#ffffff', keepLit: true, verb: 'look at', name: 'one that isn\'t a fish', desc: 'Something small and very bright, sitting in the shallow water at the edge of the lake.', onBump: () => {
        if (hs().star) return G.ui.say('one that isn\'t a fish', 'It\'s here again. It moves up to make room for you.');
        hs().star = true; G.gain(25000); G.findSecret('works_star'); G.save(); G.ui.say('one that isn\'t a fish', 'You put your hand in the water, and the glowfish all go, and one doesn\'t.\n\nIt\'s a star. It has come down to see what everybody was looking at. It lets you hold it for about as long as you\'d hold a hot potato, and there are ' + G.fmt(25000) + ' fireflies in your jar that weren\'t there before.'); } });
    },
  ];
  function shore(z, a) { let best = null, B = 1e9; for (let y = Math.max(1, a.y - 24); y < Math.min(z.h - 1, a.y + 24); y++) for (let x = Math.max(1, a.x - 50); x < Math.min(z.w - 1, a.x + 50); x++) { if (z.tileAt(x, y).ch !== '~' || !z.dist && false) continue; const land = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => !z.blocked(x + i, y + j) && z.tileAt(x + i, y + j).ch !== '~' && z.tileAt(x + i, y + j).ch !== '='); if (!land) continue; const d = Math.abs(Math.hypot(x - a.x, (y - a.y) * 1.7) - 16); if (d < B) { B = d; best = [x, y]; } } return best; }
  function fish(z, mine) {
    const W0 = stars(z).filter((q) => z.tileAt(q[0], q[1]).ch === '~'); if (!W0.length) return; const F = Array.from({ length: 46 }, (v, i) => W0[Math.floor(fx.hash(i, 4, 9) * W0.length)]);
    fx.add(z, { life: 1e9, layer: 'ground', until: () => z._quiet !== mine, draw(pen, t) { F.forEach(([x0, y0], i) => { if (t < 2 + i * 0.12) return; const a = t * (0.25 + 0.2 * fx.hash(i, 1, 1)) + i, x = Math.round(x0 + Math.cos(a) * 6), y = Math.round(y0 + Math.sin(a * 1.3) * 2); if (!z.inside(x, y) || z.tileAt(x, y).ch !== '~') return; const r = Math.cos(a + 1.57) >= 0; pen.put(x, y, r ? '>' : '<', [110, 224, 236]); pen.glow(x, y, [60, 170, 200], 0.5); pen.glow(x + (r ? -1 : 1), y, [60, 170, 200], 0.25); }); } });
  }
  const own = (id, k) => { const e = G.data.zones[id].entities.find((q) => q.id === k); if (!e) throw new Error('[quiet] no ' + k + ' in ' + id); return e; };
  const night = (id, k, L) => { const e = own(id, k), talk = e.talk; e.talk = (q, z) => { if (!Q.on()) return talk(q, z); const n = count('q' + k); G.ui.dialog([{ who: { nightjar_friend: 'the Nightjar', nightjar_small: 'a nightjar', hester: 'Hester', dree: 'Dree' }[k], text: L[Math.min(n, L.length) - 1] }]); }; };
  // out on the hills and the lake there's nobody to put a lamp out, but there is somebody to talk to. Hester can see who's on the peak
  night('hills', 'hester', ['"I didn\'t do anything," says Hester. "It just went."\n\nShe has her head right back. "I\'ve been out here every night for forty years and I\'d stopped looking up. You do."\n\nAfter a bit she points at the mountain. "Now that lamp\'s out you can see there\'s somebody up there. On the very top, sitting quite still."', '"They\'re still up there," says Hester. "I\'d go and say hello, but it\'s an awful long way to go to say hello."']);
  night('lake', 'dree', ['"Don\'t rock it," says Dree, very quietly, and she isn\'t talking about the boat. "Look down."\n\nThe stars are in the water, all of them, and the glowfish are going in and out between them.\n\n"There\'s one by the shore that isn\'t a fish," she says. "I\'ve been watching it. Fish don\'t stop that long."', '"I could row right through that," says Dree, "and I\'m not going to."']);
  night('summit2', 'nightjar_friend', ['Both its eyes are open, and each of them has the whole sky in it.\n\n"Oh, good, you\'re here. Listen."\n\nYou listen. There\'s nothing at all to hear, for miles.\n\n"That," says the Nightjar. "That\'s all I ever wanted. I went about it badly."', '"I counted them once," it says. "I got to nine hundred, and then a cow coughed."', '"You can stay if you like. You\'re not very loud, for a person."']);
  night('summit2', 'nightjar_small', ['It\'s sitting right up on the top of its rock with its feathers out, looking nearly twice as big.\n\n"Did you do this?" it says. "On purpose?"\n\nIt thinks about it.\n\n"Hmph. It\'s a good one."', '"It used to be mine, you know, all that. I had it for quite a long time. It looks better from outside."', 'It has moved over on the rock before you get there. Neither of you says anything, and it\'s nice.']);
  const wen = own('observatory', 'wen'), wtalk = wen.talk; wen.talk = (e, z) => { const h = hs(), F = h && (h.flags || (h.flags = {})), say = (k, t) => { F[k] = true; G.save(); console.log('[quiet] wen:', k); G.ui.say('Old Wen', t); };
    // her own night, the first time you see her after the Keeper has let go of it; and the evening it's been opened
    if (h && h.keeper && !F.wenback && (h.darkSky || 0) >= 3) return say('wenback', 'Old Wen has the lid of the jar in her hand, the one with RETURNED stamped on it.\n\n"Did he say anything about the fine?" she says.\n\nYou tell her there isn\'t one.\n\n"Forty years," says Old Wen. "I\'ve been going the long way round to the shops so as not to walk past that door."');
    if (h && h.keeper && !F.wenback) return say('wenback', 'You hold out the jar, and she takes her glasses off, and puts them on again, and reads the lid.\n\n"Returned," she says. "Did he say anything about the fine?"\n\nYou tell her there isn\'t one.\n\n"Forty years," says Old Wen. "I\'ve been going the long way round to the shops so as not to walk past that door."\n\nShe puts the jar on the sill next to the telescope, and then moves it a bit further from the edge. "I shan\'t open it yet. One night won\'t do much against all those lamps. Let\'s get the lamps seen to first."');
    if (!Q.on()) return wtalk(e, z);
    if ((h.darkSky || 0) >= 3 && !F.wenopen) return say('wenopen', 'The jar on the sill is empty, and she has washed it.\n\n"That was mine," she says, looking up. "The first one out. I had it in a cupboard behind the marmalade for forty years, and look at it. There\'s nothing wrong with it at all."\n\nShe finds your sleeve without looking down, and pats it.' + (h.figure ? '' : '\n\n"Come and have a go with the telescope, when you\'ve got a minute. There\'s one up there I\'ve never been able to do."'));
    G.ui.say('Old Wen', h.figure ? '"I\'ve put your one on the chart," she says. "In ink. I\'ve called it the Hand, because it is one."\n\n"It points down at the twilight wood. There\'s nothing there on any map I\'ve got, and I made most of them."' : '"There\'s the Toad," she says, "and that\'s Hester\'s Goat, and the Big Hat, and there you are with your jar. That\'s you, look, you\'re all elbows." She has drawn every one of them on the chart.\n\n"And there\'s one I can\'t do. I\'ve had forty years to think about it, and I can see the stars but I can\'t see what they\'re of. You have a go. Look at which way the light leaks out of each one. That\'s where its lines are."'); };
  const tube = own('observatory', 'telescope'), tbump = tube.onBump; tube.onBump = (e, z) => (Q.on() ? figure() : tbump(e, z));

  // ---------------------------------------------------------------- the figure nobody knows
  let ui = null; const FG = N.FIGURE, RAY = [[1, 0, '-'], [1, 1, '\\'], [0, 1, '|'], [-1, 1, '/'], [-1, 0, '-'], [-1, -1, '\\'], [0, -1, '|'], [1, -1, '/']], FW = 64, FH = 21, linesOf = () => hs().lines || (hs().lines = []);
  function figure() {
    if (ui) return; const el = G.ui.el('div', { class: 'crown', id: 'wenglass' }), pre = G.ui.el('pre', { class: 'wg-sky' }), side = G.ui.el('div', { class: 'cr-side' }); el.appendChild(pre); el.appendChild(side); document.body.appendChild(el);
    ui = { el, pre, side, at: 'A', from: null, was: W.frozen, said: null }; W.frozen = true; pre.addEventListener('click', click); console.log('[quiet] through the telescope; lines', linesOf().join(' ')); paint();
  }
  function shut() { const u = ui; if (!u) return; ui = null; u.el.remove(); W.frozen = u.was; }
  function paint() {
    const L = linesOf(), done = !!hs().figure, g = Array.from({ length: FH }, () => Array.from({ length: FW }, () => [' ', '#9aa4d0'])), set = (x, y, ch, c) => { if (y >= 0 && y < FH && x >= 0 && x < FW) g[y][x] = [ch, c]; };
    for (let i = 0; i < 70; i++) set(Math.floor(fx.hash(i, 1, 5) * FW), Math.floor(fx.hash(i, 2, 5) * FH), '.', '#3a4066');
    for (const l of L) { const a = FG.at[l[0]], b = FG.at[l[1]], n = Math.max(Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]) * 2), sl = (b[2] - a[2]) * 2 / ((b[1] - a[1]) || 1e-6), ch = Math.abs(sl) < 0.5 ? '-' : Math.abs(sl) > 2.4 ? '|' : sl > 0 ? '\\' : '/'; for (let i = 1; i < n; i++) set(Math.round(a[1] + (b[1] - a[1]) * i / n), Math.round(a[2] + (b[2] - a[2]) * i / n), ch, done ? '#ffe9a0' : '#8fa0e8'); }
    if (!done) { const r = FG.left(L); for (const k in r) r[k].forEach((v, i) => { if (v > 0) set(FG.at[k][1] + RAY[i][0], FG.at[k][2] + RAY[i][1], v > 1 ? '‖' : RAY[i][2], '#d8b860'); }); }
    for (const [k, x, y] of FG.stars) { set(x, y, k === ui.from ? '◉' : '✦', done ? '#fff6d0' : k === ui.from ? '#ffd24a' : '#ffffff'); if (k === ui.at && !done) { set(x - 1, y, g[y][x - 1][0] === ' ' ? '[' : g[y][x - 1][0], '#ffd24a'); set(x + 1, y, g[y][x + 1][0] === ' ' ? ']' : g[y][x + 1][0], '#ffd24a'); } }
    ui.pre.innerHTML = g.map((row) => row.map(([ch, c], x) => '<span style="color:' + c + '">' + G.esc(ch) + '</span>').join('')).join('\n');
    const cur = FG.stars.findIndex((s) => s[0] === ui.at), P = ui.pre.children[FG.stars[cur][2] * FW + FG.stars[cur][1]]; if (P && !done) P.style.background = '#4a4420';
    ui.side.innerHTML = ''; const add = (cls, t) => ui.side.appendChild(G.ui.el('div', { class: cls }, G.esc(t)));
    add('cr-name', done ? 'the Hand' : 'the one she can\'t do'); add('cr-desc', done ? 'It\'s a hand, with one finger out, and it points straight down. Under it are the hills, and then the fields, and then the fairy ring in Glimmerfield, and the twilight wood.' : 'The light leaks out of each star along the lines that belong to it. Join two stars whose light leaks towards each other, and join them again to rub it out.');
    if (!done) { add('cr-cost', L.length + (L.length === 1 ? ' line' : ' lines') + ' drawn' + (ui.from ? '. Now the star at the other end.' : '')); if (ui.said) add('cr-desc', ui.said); add('muted', 'arrows: another star. space: start or finish a line.'); if (L.length) ui.side.appendChild(G.ui.btn('rub them all out', () => { hs().lines = []; ui.from = null; ui.said = null; paint(); }, 'btn')); }
    ui.side.appendChild(G.ui.btn('step back', shut, 'btn'));
  }
  function pick(k) {
    if (hs().figure) return; const L = linesOf(); ui.at = k; ui.said = null; if (!ui.from) { ui.from = k; return paint(); } const a = ui.from; ui.from = null; if (a === k) return paint();
    const i = L.findIndex((l) => l === a + k || l === k + a); if (i >= 0) L.splice(i, 1); else if (FG.fits(a, k, L)) { L.push(a + k); ui.from = null; } else ui.said = 'That line wouldn\'t go the way the light does.';
    if (FG.done(L)) { const h = hs(); h.figure = true; h.lines = FG.lines.slice(); G.gain(30000); G.findSecret('works_figure'); G.discover('n_hand'); G.save(); console.log('[quiet] the figure is drawn'); W.log('Wen looks for a long time, and then she looks at you. "It\'s a hand," she says. "It\'s pointing at something. Well, I never drew that."', 'c-ff'); } paint();
  }
  function click(ev) { const r = ui.pre.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * FW - 0.5, y = (ev.clientY - r.top) / r.height * FH - 0.5, s = FG.stars.map((q) => [Math.hypot(q[1] - x, (q[2] - y) * 2), q[0]]).sort((a, b) => a[0] - b[0])[0]; if (s[0] < 4) pick(s[1]); }
  const WAY = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] };
  Q.key = (key) => {
    if (!ui) return false; if (key === 'Escape') { shut(); return true; } if (key === ' ' || key === 'Enter') { pick(ui.at); return true; } const v = WAY[key]; if (!v) return false; const o = FG.at[ui.at];
    const b = FG.stars.filter((q) => q[0] !== ui.at).map((q) => { const dx = q[1] - o[1], dy = (q[2] - o[2]) * 2, on = dx * v[0] + dy * v[1], off = Math.abs(dx * v[1]) + Math.abs(dy * v[0]); return [on > 0 ? on + off * 1.8 : 1e9, q[0]]; }).sort((a, c) => a[0] - c[0])[0]; if (b[0] < 1e9) { ui.at = b[1]; paint(); } return true;
  };
  window.addEventListener('keydown', (e) => { if (ui && !e.metaKey && !e.ctrlKey && Q.key(e.key.length === 1 ? e.key.toLowerCase() : e.key)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  G.on('reset', shut); Q.figure = { open: figure, shut, pick, state: () => ui };

  // ---------------------------------------------------------------- the jar
  // anywhere the hour doesn't reach: a few seconds of dark round you, and whatever was after you isn't
  function uncork() {
    const z = W.zone, h = hs(); if (!z || !h) return; if (z.dying) return; const T0 = z.combatT > 0;
    if (under(z.def) && S.on()) { if (!S.outdoors(z.def)) return G.ui.toast('You ought to do that out of doors.'); if (Q.on()) return G.ui.toast('It\'s about as dark as it gets.'); if (T0) return G.ui.toast('Not in the middle of a fight.'); G.take('nightjarred', 1); G.ui.switchTab('outside'); W.log('The cork comes out without a sound, and the night goes up past your face like a cat going out. All down the valley the lamps go one after another.', 'c-ff'); return Q.start('a jar'); }
    if (G.bag.REFUSE.has(z.id) || G.dark.ZONES.includes(z.id) && z.id === N.ZID) return G.ui.toast(z.id === N.ZID ? 'There\'s plenty of that in here already.' : 'The cork won\'t come out in here.');
    G.take('nightjarred', 1); G.ui.switchTab('outside'); z._blind = z.t + Q.BLIND; let n = 0; for (const e of z.entities) if (e.kind === 'enemy' && !e.boss && !e.dead) { if (e.engaged) n++; e.engaged = false; e.noticed = false; e.lostT = 0; e.angry = 0; }
    fx.add(z, { life: Q.BLIND, layer: 'air', draw(pen, t, k) { const p = z.player, r = 15 * Math.min(1, t * 3) * (k > 0.85 ? (1 - k) / 0.15 : 1); for (let y = -8; y <= 8; y++) for (let x = -15; x <= 15; x++) { const d = Math.hypot(x, y * 1.8); if (d > r || d < 1) continue; pen.mix(p.x + x, p.y + y, [8, 10, 30], 0.5 + 0.35 * (1 - d / 15)); if (fx.hash(p.x + x, p.y + y, 3) > 0.95) pen.put(p.x + x, p.y + y, '.', [190, 200, 250]); } } });
    W.log('You pull the cork, and it\'s night all round you, with stars in it.' + (n ? ' Whatever was after you has lost you.' : ''), 'c-acc'); console.log('[quiet] a jar in', z.id, 'lost by', n);
    if (z.id === 'hollow3' && G.flag('stagDead')) stag(z);
  }
  { const tune = G.tune; G.tune = (k, v, ...a) => { const r = tune(k, v, ...a), z = k === 'seen' && W.zone; return z && z._blind > z.t ? r * 0.08 : r; }; }
  // in the crown of the Hollow Tree, for as long as it's dark
  function stag(z) {
    const p = z.player, at = [[14, -3], [-14, -3], [14, 4], [-14, 4], [10, 0], [-10, 0]].map(([a, b]) => [p.x + a, p.y + b]).find(([x, y]) => z.inside(x, y) && !z.tileSolid(x, y)); if (!at) return;
    const ART = ['\\|/ \\|/', ' \\\\_//  ', '  (°°) ', '  /  \\_', '  |  | ']; fx.add(z, { life: Q.BLIND, layer: 'air', draw(pen, t, k) { const a = Math.min(1, Math.max(0, t - 1)) * (k > 0.8 ? (1 - k) / 0.2 : 1); if (a <= 0) return; ART.forEach((r, j) => Array.from(r).forEach((ch, i) => { if (ch !== ' ') pen.put(at[0] - 3 + i, at[1] - 4 + j, ch, (ch === '°' ? [255, 255, 255] : [150, 166, 230]).map((v) => v * a)); })); } });
    W.logOnce('quiet:stag', 'There\'s a stag standing in the dark, quite close, with stars where its bark used to be. It looks at you. It doesn\'t seem to be angry about anything.', 'c-ff'); if (!hs().flags.stag) { hs().flags.stag = true; G.findSecret('works_stag'); G.save(); }
  }
  G.registerItem({ id: 'nightjarred', name: 'a jar of night', color: '#8a9aff', use: uncork, does: 'uncork it out of doors in the valley to put out every light. Anywhere else, whatever is after you loses you', desc: 'One night, clear, with the cork pushed well in. If you hold it up to your ear you can hear an owl.' });
  // the Keeper, from the next time you come in, behind his counter
  NS.enters.push((z) => {
    if (!hs().keeper) return; z.spawn({ kind: 'npc', id: 'ns_keeper', x: 140, y: 53, glyph: 'K', color: '#dfe4f6', sprite: [' ▁▁▁ ', '(- -)', '▐≡≡≡▌'], spriteAnchor: { x: 2, y: 2 }, footprint: true, name: 'the Keeper', desc: 'The Keeper, in a chair behind the counter, with a cup of something. He has the desk lamp turned down very low.', talk: () => keeper() });
    for (const e of z.entities) if (/^ns_top/.test(e.id)) { e.verb = 'talk to the Keeper'; e.onBump = () => keeper(); }   // across the counter, as in any shop
  });
  function keeper() {
    const h = hs(), ready = !h.lent || G.state.playTime - h.lent >= Q.LEND, have = G.has('nightjarred');
    G.ui.say('the Keeper', count('qcounter') === 1 ? '"We\'re open," he says, and sounds surprised.\n\n"One night at a time, one a day. There\'s no fine. I\'ve thought about it, and I don\'t think there should have been one."' : have ? '"You\'ve still got one out," he says. "There\'s no hurry."' : ready ? '"One night?" he says, and has it down off the shelf before you\'ve answered.' : '"They\'re all out just now," he says. "Come back tomorrow." He looks delighted about it.', [...(ready && !have ? [{ label: 'borrow a night', cls: 'ffbtn', fn: () => { h.lent = G.state.playTime; G.give('nightjarred'); G.save(); console.log('[quiet] borrowed a night'); } }] : []), { label: 'leave him to it', fn() {} }]);
  }
  G.on('offline', () => { if (hs()) Q.stop('away'); });
  G.registerSecret('works_star', 'one that isn\'t a fish'); G.registerSecret('works_figure', 'what it\'s of'); G.registerSecret('works_stag', 'no hard feelings');
  G.registerNote({ id: 'n_hand', cat: 'places', title: 'the Hand', text: 'The figure Old Wen could never make out. It\'s a hand with one finger pointing down, at **the twilight wood**. It only shows when every light in the valley is out.\n\nThere must be something there to point at.' });
  G.registerNote({ id: 'n_quiet', cat: 'things', title: 'the quiet hour', text: () => 'Every lamp in the valley goes out, and the stars come back. It comes by itself at **one in the morning** and is over soon after two, and Grandma\'s cuckoo clock has a mark for it. A **jar of night** uncorked out of doors brings it on at any time, and that lasts until you let the light back in (C) or go under the ground. The jar\'s empty after that.\n\nPeople do different things when it\'s dark. ' + (hs() && (hs().said || {}).qnightjar_small ? '' : 'Somebody sits up on **the very top of the mountain**, where the lamp is. ') + (hs() && hs().figure ? 'Old Wen draws.' : 'Old Wen looks at the stars, and there\'s one figure in them that she can\'t make out.') });
  G.on('worksOrder', (id) => { if (id === 'round') G.discover('n_quiet'); });
})();
