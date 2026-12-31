// The new works hall (zone `works`): one floor you build on. Rules: works-hall-core.js; numbers: works-hall-tuning.js; the order book:
// trade.js; the C key: bag.js; the hatch: dark.js. State: G.state.hall. Design: docs/wiki/55-works-revamp.md. Logs: '[hall]'.
(function () {
  const W = G.world, T = window.HALL_TUNING, H = window.HALL_CORE, ZID = 'works', fmt = G.fmt;
  const HALL = G.hall = { ZID };
  const hs = HALL.state = () => G.state.hall || (G.state.hall = H.fresh(1 + Math.floor(Math.random() * 1e9)));
  const n1 = (n) => (n < 10 ? String(Math.round(n * 10) / 10) : fmt(n));

  // ---------------------------------------------------------------- running it
  let last = null;   // what the last step ran short of, for the pictures
  HALL.run = (secs) => { const r = H.step(hs(), secs); r.ff = G.income.real(r.ff, 'own'); if (r.ff > 0) G.gain(r.ff); last = r; if (r.rows) { console.log('[hall] roof rows', hs().roof.n); if (secs < 60) G.ui.toast('Another row of lamps goes up on the works roof. +' + G.rateText(T.ROOF.ff * r.rows, 'own') + ' fireflies a second.'); } if (r.pipe && secs < 60) { console.log('[hall] pipe delivered; lengths', hs().pipes); W.log('Brannoch has left ' + T.PIPE.n + ' more lengths of pipe by the works door.', 'c-good'); } for (const k of r.dimmed) { W.log(T.POSTS[k].name.replace(/^t/, 'T') + ' has gone dark. There weren\'t enough candles to keep it lit.', 'c-bad'); if (G.dark) { const z = W.zone; if (z && G.dark.ZONES.includes(z.id)) G.dark.sync(z); } } return r; };
  G.on('tick', () => { if (!G.paused && G.state.hall) HALL.run(1); });
  G.addSideline(() => (G.state.hall && G.state.hall.rate ? G.income.real((G.state.hall.rate.sold || 0) * H.price(G.state.hall) / 60, 'own') : 0));   // what Ida sells, a second
  // a save from before the rebuild: what became of the four rooms (works-convert.js)
  HALL.movedIn = () => {
    const c = hs().converted, L = ['Somebody has knocked the inside walls down while you were out. The works is one big hall now, and your beds, hives and benches have all been moved into it.'];
    if (c.left) L.push(c.left + (c.left === 1 ? ' of them didn\'t fit, so it was' : ' of them didn\'t fit, so they were') + ' sold for ' + fmt(c.ff) + ' fireflies and a few candles.');
    if (c.yard) L.push('The store yard has been let to a man with a cart. He paid you ' + fmt(c.yard) + ' fireflies for the floor and everything on it.');
    if (c.done) L.push('The furnace has gone for scrap. You got 150 brass and 300 candles for it.');
    if (c.rooms >= 4) L.push('Your glass, your lanterns and everything else from the evening round are packed away in crates. Nobody can use them just now, but nothing has been thrown out.');
    L.push('Walk into something to use it. Press C beside a machine to pick it up, and C again to put it down somewhere better. Moving things is free.');
    G.ui.say('the lantern works', L.join('\n\n'));
  };
  G.on('offline', (secs) => { if (G.state.hall && secs > 0) HALL.away(secs); });
  // time away, on one page: what came in, what went out, and what ran short
  HALL.away = (secs, now) => {
    const h = hs(), before = Object.assign({ light: h.light }, h.goods), r = HALL.run(Math.floor(secs));
    const L = [], hrs = secs >= 5400 ? Math.round(secs / 3600) + ' hours' : Math.max(1, Math.round(secs / 60)) + (Math.round(secs / 60) > 1 ? ' minutes' : ' minute'), sh = (k) => (r.short[k] || 0) / secs, NM = HALL.NAME;
    L.push('You were away for ' + hrs + '.');
    L.push('The works made ' + fmt(r.made) + ' light' + (r.burned ? ', and the lamp posts burned ' + fmt(r.burned) + ' of it' : '') + '. ' + (r.sold >= 1 ? 'Ida sold ' + fmt(r.sold) + ' for ' + fmt(r.ff) + ' fireflies.' : r.roof >= 1 ? fmt(r.roof) + ' went into lamps for the roof.' : 'Ida didn\'t have anything to sell.'));
    if (r.rows) L.push('There ' + (r.rows > 1 ? 'are ' + r.rows + ' more rows' : 'is another row') + ' of lamps on the roof.');
    if (r.pipe) L.push('Brannoch left ' + T.PIPE.n * r.pipe + ' more lengths of pipe by the door.');
    const got = ['sand', 'brass', 'coal', 'glass', 'ore', 'iron'].filter((k) => h.goods[k] - before[k] >= 1).map((k) => fmt(h.goods[k] - before[k]) + ' ' + NM[k]); if (got.length) L.push('There\'s ' + got.join(' and ') + ' more on the shelf.');
    const s = []; if (sh('caps') > 0.2) s.push('The hives were short of glowcaps for ' + Math.round(sh('caps') * 100) + '% of the time.'); if (sh('wax') > 0.2) s.push('Some benches had no wax.'); if (sh('sand') > 0.2) s.push('There wasn\'t enough sand to go round.'); if (sh('coal') > 0.2) s.push(r.full.coal && H.order(h) && H.need(h, H.order(h)).coal ? 'The pots only got half the charcoal, because an order wants the rest.' : 'The pots ran out of charcoal.');
    if (sh('ore') > 0.2) s.push('The forges could have used more ore.');
    const over = ['sand', 'brass', 'coal', 'ore'].filter((k) => r.full[k] > secs * 0.1); if (over.length) s.push('The shelf was full of ' + over.map((k) => NM[k]).join(' and ') + ', so the rest was wasted. ' + (H.count(h, 'chest') ? 'Another chest, or a better one, would hold more.' : 'A chest would hold more.'));
    for (const k of r.dimmed) s.push(T.POSTS[k].name.replace(/^t/, 'T') + ' went dark.');
    if (!h.pell && H.count(h, 'bench')) s.push('Nobody was there to load the benches.');
    if (s.length) L.push(s.join(' '));
    HALL.report = L; console.log('[hall] away', secs, 's:', JSON.stringify({ made: Math.round(r.made), sold: Math.round(r.sold), ff: Math.round(r.ff), short: r.short, dimmed: r.dimmed }));
    setTimeout(() => { if (!G.ui.dialogOpen()) G.ui.say('while you were away', L.join('\n\n')); }, now ? 0 : 600);
    return r;
  };

  // glass the old works had made, handed over with the first pot: G.state.works is only read (js/content/works-convert.js)
  HALL.oldGlass = (h) => {
    if (h.gaveGlass) return ''; h.gaveGlass = true;
    const old = G.state.works, st = (old && old.eve && old.eve.yard) || {}, F = (old && old.floor) || {}, boxes = Object.values(F.tiles || {}).concat(F.held || []);
    let n = 0; for (const k of ['plain', 'clear', 'flint']) n += Math.floor(st[k] || 0) + boxes.reduce((m, t) => m + Math.floor((t.has && t.has[k]) || 0), 0);
    if (!n) return ''; const room = Math.max(0, H.cap(h) - h.goods.glass), a = Math.min(n, room), rest = n - a; h.goods.glass += a; h.light += rest * 20;
    console.log('[hall] old glass handed back', n, 'on the shelf', a);
    return '\n\nThere were ' + fmt(n) + ' panes of glass in the crates from the old works. ' + (rest ? fmt(a) + ' of them are on the shelf, and Ida swapped the rest for ' + fmt(rest * 20) + ' candles.' : 'They\'re on the shelf now.');
  };
  // section 2 opens for a works with a night market once the Stag is beaten or it's morning (docs/wiki/57-works-glass.md)
  G.on('tick', () => { const h = G.state.hall; if (!h || h.two || h.square < 3 || !(G.flag('stagDead') || G.flag('dawn'))) return; h.two = true; console.log('[hall] section 2 is open'); W.log('Pell says there\'s a draught coming up through the hatch at the works, and it smells of old smoke.', 'c-acc'); });
  // section 3 opens once the lighthouse turns, and the Mole King is beaten or it's morning (docs/wiki/58-works-iron.md)
  G.on('tick', () => {
    const h = G.state.hall; if (!h) return;
    if (!h.three) { if ((h.beacon || 0) < 3 || !(G.flag('moleDead') || G.flag('dawn'))) return; h.three = true; console.log('[hall] section 3 is open'); W.log('Pell says the dry tap by the iron door, down in the waterworks, has started to tick.', 'c-acc'); }
    const f = h.flags || (h.flags = {}); for (const k of ['mineOpen']) if (G.flag(k) && !f[k]) f[k] = true;
  });
  // section 4 opens a minute after the evening lamp is lit, for a works that can make gas lamps (docs/wiki/59-works-night.md)
  G.on('tick', () => {
    const h = G.state.hall; if (!h || h.four || !h.three || !h.eveLit || !(h.recipes || {}).fitter || G.state.playTime - (h.eveAt || 0) < 60) return;
    h.four = true; console.log('[hall] section 4 is open'); W.log('Old Wen has sent a letter to the works. It\'s in the order book, and she has pressed very hard with the pen.', 'c-acc');
  });
  // iron the old works had on its pile, handed over with the first forge
  HALL.oldIron = (h) => {
    if (h.gaveIron) return ''; h.gaveIron = true; const y = G.state.works && G.state.works.eve && G.state.works.eve.yard, n = Math.floor((y && y.iron) || 0); if (!n) return '';
    const a = Math.min(n, Math.max(0, Math.floor(H.cap(h) - h.goods.iron))); h.goods.iron += a; console.log('[hall] old iron handed back', n, 'on the shelf', a);
    return '\n\nThere was some iron in the crates from the old works. ' + (a < n ? fmt(a) + ' of it is on the shelf, which is all that would fit.' : 'It\'s on the shelf now.');
  };
  G.on('load', () => { const h = G.state.hall; if (!h) return; for (const k of H.GOODS) if (h.goods[k] === undefined) h.goods[k] = 0; H.settleOld(h); });

  // ---------------------------------------------------------------- words
  HALL.NAME = { caps: 'glowcaps', giant: 'giant caps', wax: 'wax', fine: 'fine wax', sand: 'sand', brass: 'brass', coal: 'charcoal', glass: 'glass', ore: 'iron ore', iron: 'iron', night: 'nights', light: 'candles' };
  const NAME = { bed: 'a glowcap bed', hive: 'a hive', bench: 'a chandler\'s bench', chest: 'a chest', pipe: 'a length of pipe', queen: 'a queen bee', pot: 'a glass pot', glazier: 'a glazier\'s bench', forge: 'a forge', fitter: 'a fitter\'s bench', cup: 'a night cupboard', sil: 'a silverer', moon: 'the small moon' };
  // what each machine can become, by name; what it does is F1, further down
  const FORM = {
    carpet: ['a carpet bed'],
    giant: ['a giant-cap bed'],
    gourd: ['a gourd hive'],
    quick: ['a dipping bench'],
    mould: ['a moulding bench'],
    big: ['a big fire'],
    slow: ['a slow fire'],
    storm: ['a storm lamp bench'],
    fairy: ['a fairy light bench'],
    colour: ['a coloured lamp bench'],
    hammer: ['a drop hammer'],
    hearth: ['a gas hearth'],
    street: ['a street lamp bench'],
    covered: ['a covered lamp bench'],
    deep: ['a deep cupboard'],
    curtain: ['a curtained cupboard'],
    mirror: ['a mirror silverer'],
    black: ['a black glass silverer'],
  };
  HALL.HELD = { bed: 'not enough glowcaps for the hives', hive: 'not enough hives for the glowcaps', bench: 'not enough benches for the wax', pot: 'not enough glass for the glaziers', glazier: 'not enough glaziers for the candles and the glass', forge: 'not enough iron for the gas lamps', fitter: 'not enough fitter\'s benches for the lamps', ore: 'not enough ore for the forges', coal: 'not enough charcoal for the forges', cup: 'not enough nights for the silverers', sil: 'not enough silverers for the gas lamps' };
  HALL.PIPEHINT = 'A forge with a longer pipe gets more iron out of it';
  HALL.isare = (f) => (['pot', 'forge', 'ore', 'coal'].includes(f.weak) ? 'is' : 'are');
  // the whole sentence for a flow: which kind is short, and of benches and glaziers which sort
  const KINDS = { quick: 'dipping benches for the wax', mould: 'moulding benches for the wax and the sand', storm: 'storm lamp benches', fairy: 'fairy light benches', colour: 'coloured lamp benches', street: 'street lamp benches', covered: 'covered lamp benches' };
  HALL.held = (f) => (f.form && KINDS[f.form] ? 'not enough ' + KINDS[f.form] : HALL.HELD[f.weak]);
  // an order that's being saved for, when it's what a pot or a bench is waiting on
  HALL.savedFor = (h) => { const o = H.order(h); if (!o) return []; const n = H.need(h, o); return [['coal', 'charcoal'], ['sand', 'sand'], ['glass', 'glass'], ['ore', 'iron ore'], ['iron', 'iron'], ['night', 'nights']].filter(([k]) => n[k] && h.goods[k] < n[k]).map((x) => x[1]); };
  const stands = (t) => !H.makes(t);   // things that only stand there: pipe, chest, the queen, the small moon
  const nameOf = (t) => (t.form ? FORM[t.form][0] : NAME[t.t]);
  HALL.nameOf = nameOf;
  const costText = (c) => [c.ff ? fmt(c.ff) + ' fireflies' : null, c.light ? fmt(c.light) + ' candles' : null, c.brass ? fmt(c.brass) + ' brass' : null, c.iron ? fmt(c.iron) + ' iron' : null].filter(Boolean).join(', ');
  const WHY = { ff: 'You don\'t have enough fireflies.', light: 'There aren\'t enough candles on the shelf.', rate: 'The works has to make more light a minute first.', brass: 'There isn\'t enough brass on the shelf. It comes from the brass posts under the hatch.', taken: 'Something is already there.', floor: 'Nothing can stand there.', hands: 'Your hands are full.', pipes: 'You don\'t have any pipe left.' };
  const why = (r) => WHY[r.why] || 'That can\'t be done now.';
  const act = HALL.act = (fn) => { const inv = { ff: G.state.fireflies }, r = fn(inv); if (r.ok) { const d = G.state.fireflies - inv.ff; if (d > 0) G.spend(d); else if (d < 0) G.gain(-d); } return r; };

  // ---------------------------------------------------------------- where things are. A square is 7 x 3 on an 8 x 4 grid
  const GX = (c) => 5 + 8 * c, GY = (r) => (r < 3 ? 3 + 4 * r : 17 + 4 * (r - 3)), MW = 83, MH = 29;
  const HATCH = { x: 41, y: 14 };
  const GOODC = { bed: '#6fd8b8', hive: '#ffd27a', bench: '#d8a868', chest: '#a08060', pipe: '#b08a4a', queen: '#ffb84a', pot: '#ff8a4a', glazier: '#a8d8e8', forge: '#8ab8ff', fitter: '#d8e8a0', cup: '#8a98e8', sil: '#d8dcf4', moon: '#f0ecd0' };

  const STOP7 = { space: 'no room', heat: 'too hot', end: 'no end', pipe: 'no pipe', shake: 'shaken', lit: 'too lit', dark: 'in dark', edge: 'no dark' };
  // why a machine isn't working now, in at most 7 letters, or null
  function stopped(h, i, t, q) {
    if (stands(t)) return null;
    if (q.f.stop) return STOP7[q.f.stop] || 'crowded';
    const g = h.goods, s = (last && last.short) || {}, cap = H.cap(h);
    if (t.t === 'bed') return g[t.form === 'giant' ? 'giant' : 'caps'] >= cap - 0.01 ? 'full' : null;
    if (t.t === 'hive') return g.caps + g.giant < 0.5 && s.caps && !(last.got.wax > 0 || last.got.fine > 0) ? 'no caps' : g.wax >= cap - 0.01 ? 'full' : null;
    if (t.t === 'pot') return g.glass >= cap - 0.01 ? 'full' : last && last.got.glass > 0.001 ? null : s.coal ? 'no coal' : s.sand ? 'no sand' : null;
    if (t.t === 'forge') return g.iron >= cap - 0.01 ? 'full' : last && last.got.iron > 0.001 ? null : s.ore ? 'no ore' : s.coal ? 'no coal' : null;
    if (t.t === 'fitter') return last && last.gasLamps > 0 ? null : last && !(last.gasLamps > 0) ? (g.iron < 0.01 ? 'no iron' : 'waiting') : null;
    if (t.t === 'cup') return g.night >= cap - 0.01 ? 'full' : null;
    if (t.t === 'sil') return last && last.silver > 0 ? null : last ? (g.night < 0.01 ? 'night 0' : 'waiting') : null;
    if (t.t === 'glazier') return h.rate.made < 0.5 ? 'waiting' : g.glass < 0.01 && !(last && last.got.glass > 0.001) ? 'glass 0' : null;
    if (h.off) return 'stopped'; if (!h.pell && !(t.load > 0)) return 'load me';
    return g.wax + g.fine < 0.5 && !(last && last.got.wax > 0.02) ? 'no wax' : null;
  }
  // the drawing of a machine: 7 x 3 characters
  function draw(h, i, t, P, z) {
    const mid = (s) => { s = String(s); const a = Math.floor((7 - s.length) / 2); return (' '.repeat(Math.max(0, a)) + s + '       ').slice(0, 7); }, lv = (l, s) => { const k = ' ' + t.lv + ' ', a = Math.floor((5 - k.length) / 2); return l[0] + (s.repeat(a) + k + s.repeat(5)).slice(0, 5) + l[1]; };
    if (t.t === 'pipe') {
      const [c, r] = H.cr(i), on = (a, b) => { const j = H.id(c + a, r + b); return (H.nb(i).includes(j) && h.tiles[j]) || (T.OUTLETS.includes(i) && a === (c === 0 ? -1 : 1)); };
      const l = on(-1, 0), rr = on(1, 0), u = on(0, -1), d = on(0, 1);
      return [(u ? '   ║   ' : '       '), (l ? '═══' : '   ') + (u || d ? '╬' : '═') + (rr ? '═══' : '   '), (d ? '   ║   ' : '       ')];
    }
    if (t.t === 'queen') return ['  \\_/  ', ' «(▒)» ', ' ╧═╧═╧ '];
    if (t.t === 'moon') return ['   │   ', ' ( ☾ ) ', '  ‾‾‾  '];
    const q = P.tiles[i], no = t.t === 'chest' ? null : stopped(h, i, t, q);
    let body;
    if (t.t === 'bed') body = t.form === 'giant' ? ' (▒▓▒) ' : t.form === 'carpet' ? 'n╥n╥n╥n' : '│' + ['  n  ', ' n n ', 'n n n', 'nn nn', 'nnnnn'][Math.min(4, t.lv - 1)] + '│';
    else if (t.t === 'hive') body = (Math.floor(z.t * 1.5) % 2 ? '*' : ' ') + '│ ∷ │' + (Math.floor(z.t * 1.5) % 2 ? ' ' : '*');
    else if (t.t === 'bench') body = t.form === 'mould' ? ' ▐i▐i▐ ' : t.form === 'quick' ? ' iiiii ' : ' i i i ';
    else if (t.t === 'pot') body = Math.floor(z.t * 2) % 2 ? '│▒▓▒▓▒│' : '│▓▒▓▒▓│';
    else if (t.t === 'glazier') body = { storm: ' Â  Â  ', fairy: ' °o°o° ', colour: ' Å Ä Å ' }[t.form] || ' Å Å Å ';
    else if (t.t === 'forge') body = { hammer: '╥▐███▌╥', hearth: ' ▐≈≈≈▌ ' }[t.form] || ' ▐███▌ ';
    else if (t.t === 'fitter') body = { street: ' Ω │ Ω ', covered: '(Ω) (Ω)' }[t.form] || ' Ω Ω Ω ';
    else if (t.t === 'cup') body = { deep: '║·▒│▒·║', curtain: '))·│·((' }[t.form] || '│ ·│· │';
    else if (t.t === 'sil') body = { mirror: ' (▒░▒) ', black: ' (▓█▓) ' }[t.form] || ' (░▒░) ';
    else body = '│ ▣▣▣ │';
    if (t.t === 'cup') return [no ? mid(no) : t.form === 'deep' ? '╔══╤══╗' : '┌──┬──┐', no ? '│  │  │' : body, lv(['└', '┘'], '─')];
    if (t.t === 'sil') return [mid(no || '×' + n1(q.each)), no ? ' (   ) ' : body, lv(['╞', '╡'], '═')];
    if (t.t === 'forge') { const n = (P.piped && P.piped.run && P.piped.run[i]) || 0; return [no ? mid(no) : n >= 7 ? '  ▅█▅  ' : n >= 4 ? '  ▃▅▃  ' : '  ▂▃▂  ', no ? ' ▐   ▌ ' : body, lv(['▟', '▙'], '▄')]; }
    if (t.t === 'fitter') return [no ? mid(no) : body, '╞═════╡', lv(['│', '│'], ' ')];
    if (t.t === 'pot') return [no ? mid(no) : t.form === 'big' ? ' \\▲▲▲/ ' : t.form === 'slow' ? '  .-.  ' : '  ▲▲▲  ', no ? '│     │' : body, lv(['╰', '╯'], '▄')];
    if (t.t === 'glazier') return [no ? mid(no) : body, '╞═════╡', lv(['│', '│'], ' ')];
    if (t.t === 'hive') return [no ? mid(no) : (t.form === 'gourd' ? '  (~)  ' : ' ╭───╮ '), no ? ' │   │ ' : body, lv(['╰', '╯'], '─')];
    if (t.t === 'bench') return [no ? mid(no) : body, '╤═════╤', lv(['│', '│'], ' ')];
    if (t.t === 'chest') return ['┌─────┐', body, lv(['└', '┘'], '─')];
    return [no ? mid(no) : t.form === 'giant' ? '  ▄▄▄  ' : '╒═════╕', no ? '│. . .│' : body, lv(['╘', '╛'], '═')];
  }
  // how much better or worse the whole floor's machines do with t on tile i: +100 is one more machine's worth
  HALL.score = (h, i, t) => {
    const k = Object.assign({}, h, { tiles: Object.assign({}, h.tiles) }); delete k.tiles[i];
    const sum = () => { const P = H.piped(k), Q = H.queenSees(k), HT = H.hot(k); let n = 0; for (const j in k.tiles) { const u = k.tiles[j]; if (u !== t && H.makes(u)) { const f = H.fit(k, j, u, P, Q, HT); n += f.m * f.pair; } } return n; };
    const a = sum(); k.tiles[i] = t; const f = H.fit(k, i, t, H.piped(k));
    const own = stands(t) ? 0 : Math.round((f.m * f.pair - 1) * 100), beside = Math.round((sum() - a) * 100);   // two numbers: what t would gain, and what it would do for the machines round it. Added together they once said +300% about a move that lost light
    return { own, beside, pct: own + beside, stop: f.stop };
  };
  // what the dark is, once there are cupboards to stand in it: P.dark, or while you carry something, what it would be with that on
  // the square in front of you. `DIM`: a machine in the dark is drawn in blue, and can still be read
  const nights = (h) => !!(h.recipes && h.recipes.cup), DIM = {};
  const dim = (c) => DIM[c] || (DIM[c] = ((a, b) => W.hex ? W.hex(...a.map((v, k) => v * 0.42 + b[k] * 0.58)) : '#' + a.map((v, k) => Math.round(v * 0.42 + b[k] * 0.58).toString(16).padStart(2, '0')).join(''))(W.rgb(c), [70, 84, 160]));
  const asIf = (h, i, t) => Object.assign({}, h, { tiles: Object.assign({}, h.tiles, { [i]: t }) });
  const worth = (n) => 1 + T.DARK.per * n;
  // the darks with a cupboard in them, in squares: the biggest
  const bigDark = (h) => { const D = H.darks(h); return D.size.reduce((m, n, k) => (D.cups[k] ? Math.max(m, n) : m), 0); };
  function refresh(e, z, P) {
    const h = hs(), i = e.tile, t = h.tiles[i], inDark = nights(h) && P.show && P.show.at[i] !== undefined; e.sub = null;
    e.solid = true; e.light = null; e.spriteColor = null; e.footprint = false;
    if (!H.lit(h, i)) { e.hidden = i !== e.bayMid; e.solid = i === e.bayMid; const need = T.BAYS[H.bayOf(...H.cr(i))]; e.sprite = i === e.bayMid ? [need.order ? 'the mayor has the key' : fmt(need.light) + ' candles' + (need.brass ? ', ' + need.brass + ' brass' : '') + ' to light'] : null; e.glyph = '?'; e.footprint = i === e.bayMid; if (i === e.bayMid) e.light = Object.assign(W.light({ radius: 5, color: '#c9a87a', intensity: 0.35, flicker: 0.02 }), { noEnv: true }); e.color = !need.order && h.light >= need.light && h.goods.brass >= (need.brass || 0) ? '#ffe08a' : '#8a7a5a'; e.name = 'a dark bay'; e.desc = 'It\'s too dark in this part of the hall to put anything down.'; e._rgb = W.rgb(e.color); return; }
    e.hidden = false;
    if (H.pillar(h, i)) { e.sprite = ['▐█████▌', '▐█████▌', '▐█████▌']; e.color = '#6a5448'; e.name = 'a pillar'; e.desc = 'A brick pillar as wide as a cart, with hooks all round it.'; e.footprint = true; }
    else if (t) {
      e.sprite = draw(h, i, t, P, z); e.footprint = true; e.name = nameOf(t) + (t.lv > 1 ? ' (level ' + t.lv + ')' : ''); e.desc = cap1(SHORT[t.t]) + '.';
      const q = P.tiles[i], no = q && stopped(h, i, t, q), live = t.t === 'pipe' ? P.piped.has(i) : !no;
      e.color = live ? GOODC[t.t] : '#6a6458';
      if (t.t === 'pipe' && live && P.far) { const n = Math.floor(z.t / 0.35) - (P.far[i] || 0); e.color = P.piped.press < 1 ? '#8a6a5a' : ((n % 5) + 5) % 5 === 0 ? '#eaf4ff' : '#86aee0'; }   // gas runs along it, away from the wall
      if (inDark) e.color = dim(e.color);
      const col = e.color; e.spriteColor = (ch, x, y) => (no && y === 0 ? '#ff9a6a' : y === 2 && /[0-9]/.test(ch) ? '#fff2c8' : ch === '*' ? '#fff2a8' : ch === 'i' && live ? '#ffe9b0' : col);
      if (live && !inDark && (H.makes(t) || t.t === 'queen')) e.light = W.light({ radius: 2.5, color: GOODC[t.t], intensity: 0.35, flicker: 0.06 });
    } else {
      e.name = 'an empty square'; e.color = '#8a8270'; e.sprite = ['·']; e.desc = 'A swept square of floor. Anything can stand here.';
      if (inDark) { e.color = '#4a5488'; e.name = 'an empty square, in the dark'; e.desc = 'No light gets to this square. A night cupboard could stand here.'; }
      if (h.held && (h.held.t === 'cup' || h.held.t === 'sil' || h.held.t === 'moon')) nightSquare(e, h, i);
      else if (h.held) { const s = HALL.score(h, i, h.held), bad = H.stops(h, i, h.held).length; if (bad) s.stop = 'beside'; const pc = (v) => (v > 0 ? '+' : '') + v + '%', alone = stands(h.held); e.sprite = [bad ? 'stops ' + bad : s.stop ? (STOP7[s.stop] || 'crowded') : pc(alone ? s.pct : s.own)]; if (!s.stop && !alone && s.beside) { e.sprite.push(('(' + pc(s.beside) + ')')); e.spriteColor = (ch, x, y) => (y ? (s.beside > 0 ? '#a8b890' : '#c08a70') : null); } e.color = s.stop || s.pct < 0 ? '#e08a6a' : s.pct > 0 ? '#9ae07a' : '#8a8270';
        if (nights(h) && P.big && e.sprite.length < 3) { const d = bigDark(asIf(h, i, h.held)) - P.big; if (d) { e.sprite.push('dark ' + (d > 0 ? '+' : '') + d); const rows = e.sprite.length - 1, was = e.spriteColor; e.spriteColor = (ch, x, y) => (y === rows ? (d < 0 ? '#c08ac0' : '#8a98e8') : was ? was(ch, x, y) : null); } } }
      if (h.held && h.walk && e.sprite.length < 3 && !H.fit(asIf(h, i, h.held), i, h.held).stop) { const d = Math.round((H.roundWorth(H.plan(asIf(h, i, h.held)).round, h) - H.roundWorth(P.round, h)) * 100); if (d) { e.sprite.push('☼ ' + (d > 0 ? '+' : '') + d + '%'); const rows = e.sprite.length - 1, was = e.spriteColor; e.spriteColor = (ch, x, y) => (y === rows ? (d < 0 ? '#e0a060' : '#ffd27a') : was ? was(ch, x, y) : null); } }   // the evening round: what standing there would add to it or take off, in per cent, a second machine of a kind included
    }
    e._rgb = W.rgb(e.color);
  }
  // an empty square while you carry one of the three that go by the dark: what it would be worth there
  function nightSquare(e, h, i) {
    const t = h.held, k = asIf(h, i, t), D = H.darks(k), f = H.fit(k, i, t), n = t.t === 'sil' ? H.edge(k, i, D) : D.at[i] === undefined ? 0 : D.size[D.at[i]];
    e.sprite = t.t === 'sil' ? [f.stop ? STOP7[f.stop] : '×' + n1(worth(n) * T.SIL[t.form || 'plain'].x * f.pair)] : [n ? 'dark ' + n : 'too lit']; e.color = (t.t === 'moon' ? !n : f.stop) ? '#e08a6a' : '#9ab0ff';
  }
  function refreshAll(z) {
    if (!z || z.id !== ZID) return; const h = hs(), P = H.plan(h); P.piped = H.piped(h);
    if (nights(h)) { const at = h.held && HALL.facing(z), k = at && !h.tiles[at] && H.usable(h, at) ? asIf(h, at, h.held) : h; P.show = z._dark = k === h ? P.dark : H.darks(k); P.big = P.dark.size.reduce((m, n, j) => (P.dark.cups[j] ? Math.max(m, n) : m), 0); }
    if (P.piped.size) { P.far = {}; let q = T.OUTLETS.filter((o) => P.piped.has(o)); q.forEach((o) => { P.far[o] = 0; }); while (q.length) { const a = q.shift(); for (const j of H.nb(a)) if (P.piped.has(j) && P.far[j] === undefined) { P.far[j] = P.far[a] + 1; q.push(j); } } }
    for (const e of z.entities) if (e.kind === 'hsq') refresh(e, z, P);
    let ch = false; const hot = H.hot(h);   // the floor of a dark bay is drawn dark, and the squares round a pot glow
    for (let r = 0; r < T.ROWS; r++) for (let c = 0; c < T.COLS; c++) { const lit = H.lit(h, H.id(c, r)); for (let y = GY(r) - 1; y <= GY(r) + 2; y++) for (let x = GX(c) - 3; x <= GX(c) + 4; x++) { if (y < 1 || y > MH - 2 || x > MW - 2 || (y >= 13 && y <= 15)) continue; const k = y * z.w + x, w = lit ? (hot.has(H.id(c, r)) ? (h.held ? 'h' : ':') : P.show && P.show.at[H.id(c, r)] !== undefined ? 'n' : '.') : ','; if (z.cells[k].ch !== w && '.,:hn'.includes(z.cells[k].ch)) { z.cells[k] = z.resolveTile(w); ch = true; } } }
    if (ch) z.invalidate();
    eject(z);
  }
  HALL.refresh = () => refreshAll(W.zone);
  G.registerEntityKind('hsq', {
    layer: 2, remember: true, defaults: { solid: true, glyph: '·', color: '#8a8270', name: 'an empty square', footprintBox: true },   // box: the blank corners of a drawing are part of the machine, or you could be left standing in one
    verb: (e) => { const h = hs(), i = e.tile; return !H.lit(h, i) ? 'light' : H.pillar(h, i) ? null : h.held ? (h.tiles[i] ? 'swap' : 'put down') : h.tiles[i] ? 'look after' : 'build'; },
    onBump(e, z) { bump(e, z); },
  });
  const done = (z, msg, cls) => { if (msg) W.log(msg, cls || ''); refreshAll(z); G.ui.updateCounter(); };

  // ---------------------------------------------------------------- bumping a square
  function bump(e, z) {
    const h = hs(), i = e.tile, t = h.tiles[i];
    if (!H.lit(h, i)) return bayDialog(e, z);
    if (H.pillar(h, i)) return W.logOnce('hall:pillar', 'A pillar. Benches do well beside one, because there\'s somewhere to hang the candles.', 'muted');
    if (h.held) return put && put === W._press && h.tiles[i] ? undefined : HALL.place(i, z);
    if (!t) return buildDialog(e, z);
    if (t.t === 'bench' && !h.pell && !(t.load > 0)) { const r = H.load(h, i); z.float(e.x, e.y - 1, 'loaded', '#ffe9b0', 0.9); W.logOnce('hall:load', 'You load the bench with wicks for ' + fmt(r.n) + ' candles. It stops when they run out.', 'muted'); return done(z); }
    machineDialog(e, z);
  }
  let put = null;   // the key press that last put something down: holding the key doesn't swap it straight back
  HALL.place = (i, z) => {
    put = W._press || null;
    const h = hs(), swap = !!h.tiles[i], r = swap ? H.swap(h, i) : H.putDown(h, i);
    if (!r.ok) return W.log(why(r), 'c-bad');
    const m = h.moves[h.moves.length - 1]; console.log('[hall] put down on', i, swap ? '(swapped)' : '', m ? JSON.stringify(m) : '');
    done(z, swap ? 'You put it down and pick up ' + nameOf(r.t) + '.' : null);
    if (swap || !lifted) return; const L = lifted; lifted = null; settles(L);
  };
  // what a change to the floor did, said once. was: the tiles before it; quiet: nothing said when it made no difference
  const settles = (L, quiet) => {
    const h = hs(), like = (a, b) => !!a === !!b && (!a || (a.t === b.t && a.lv === b.lv && a.form === b.form)); if (H.ALL.every((k) => like(L[k], h.tiles[k]))) return; const now = calm(h), was = calm(Object.assign({}, h, { tiles: L })).light, up = now.light - was, B = cap1(asleep(h) + 'the works ');   // both worked out now, so Bellows waking up in between isn't put down to the move
    if (Math.abs(up) < Math.max(0.5, was * 0.002)) quiet || W.log(B + 'still makes ' + n1(now.light) + ' light a minute, because there ' + HALL.isare(now) + ' ' + HALL.held(now) + '.', 'muted'); else W.log(B + 'will settle at ' + n1(now.light) + ' light a minute, ' + (up > 0 ? 'up' : 'down') + ' from ' + n1(was) + '.', up > 0 ? 'c-good' : 'c-bad'); saved(h);
  };
  // why the works makes less than it was just said to
  const saved = (h) => { const o = H.order(h), s = HALL.savedFor(h); if (s.length && told !== o.id) { told = o.id; W.log( 'It\'ll be less than that until the order in the book has gone, because half of the ' + s.join(' and ') + ' is being put by for it.', 'muted'); } }; let told = null;
  let lifted = null;   // the floor as it was before the machine in your hands was picked up, for saying what the move did
  HALL.lift = (i, z) => { const h = hs(), was = Object.assign({}, h.tiles), r = H.pickUp(h, i); if (r.ok) lifted = was; if (!r.ok) return W.log(why(r), 'c-bad'); console.log('[hall] picked up', r.t.t, 'from', i); h.lifts = (h.lifts || 0) + 1; W.logOnce('hall:lift', 'You pick up ' + nameOf(r.t) + '.' + (h.lifts > 3 ? '' : ' The number on each square is how well it would do there.' + (stands(r.t) ? '' : ' A number in brackets is what it would do for the machines round it, and "stops 1" means it would stop one of them working.')), 'muted'); done(z); };
  // the square you're facing, for the C key
  HALL.facing = (z) => { const p = z.player, [fx, fy] = W.facing(); for (let n = 1; n <= 2; n++) { const e = z.entities.find((q) => q.kind === 'hsq' && !q.hidden && Math.abs(q.x - (p.x + fx * n)) <= 3 && Math.abs(q.y - (p.y + fy * n)) <= 1); if (e) return e.tile; } return null; };

  function bayDialog(e, z) {
    const h = hs(), b = H.bayOf(...H.cr(e.tile)), c = T.BAYS[b];
    if (c.order) return G.ui.sheet('a dark bay', '', [['the mayor has the key to these lamps', '', 'dim']], [{ label: 'leave it', fn() {}, row: {} }]);
    const can = h.light >= c.light && h.goods.brass >= (c.brass || 0);
    G.ui.sheet('a dark bay', '', [['more floor to build on'], ['on the shelf', fmt(Math.floor(h.light)) + ' candles' + (c.brass ? ', ' + fmt(Math.floor(h.goods.brass)) + ' brass' : ''), 'dim']], [{ label: 'light it (' + costText(c) + ')', cls: can ? '' : 'cant', fn: () => light(b, z), row: { name: 'light it', price: price(c) } }, { label: 'leave it', fn() {}, row: {} }]);
  }
  // standing where something has just been put: step out to the nearest free square of floor
  function eject(z) {   // also HALL.stepOut: anything else of the works' that goes up where you may be standing
    const p = z.player, open = (x, y) => z.inside(x, y) && !z.blocked(x, y); if (open(p.x, p.y)) return;
    for (let r = 1; r < 12; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && open(p.x + a, p.y + b)) { p.x += a; p.y += b; z.invalidate(); return; }
  }
  HALL.stepOut = eject;
  function light(b, z) { const r = H.lightBay(hs(), b); if (!r.ok) return W.log(why(r), 'c-bad'); console.log('[hall] bay lit', b); bayLights(z); done(z, b === 'd' ? 'The candles catch along the beams. The walkway is too wide for a machine on this side to be beside one on the other.' : 'The candles catch along the beams, and there\'s more floor.', 'c-good'); }
  const MID = { a: '2,1', b: '7,1', c: '2,4', d: '7,4' };
  function bayLights(z) { for (const b in MID) { const id = 'baylight_' + b, [c, r] = H.cr(MID[b]); if (hs().bays[b] && !z.find(id)) z.spawn({ kind: 'thing', id, x: GX(c), y: GY(r) - 2, hidden: true, solid: false, verb: null, name: 'candles', light: { radius: 13, color: '#ffd59a', intensity: 0.75, flicker: 0.03 } }); } }

  const without = (h, i) => { const k = Object.assign({}, h, { tiles: Object.assign({}, h.tiles) }); delete k.tiles[i]; return k; };
  // ---------------------------------------------------------------- the panels: numbers first (G.ui.sheet; owner, 2026-12-26: "wordy, very much so")
  // one line for each machine in the build list: what it does, and the one thing to know about where it goes
  const SHORT = { bed: 'grows glowcaps. Likes hives', hive: 'makes wax. Likes other hives', bench: 'makes candles. Likes pillars', pot: 'makes glass. Heats what\'s beside it', glazier: 'candles behind glass. Hates heat', forge: 'makes iron. Goes at a pipe\'s end', fitter: 'lamps on gas. Needs a pipe', cup: 'makes nights. Needs the dark', sil: 'nights behind lamps. Beside the dark', chest: 'more room on the shelves', pipe: 'gas. Doubles what\'s beside it', queen: 'hurries machines that stand alone', moon: 'makes the dark count for more' };
  const pct = (v) => '+' + Math.round(v * 100) + '%', GZ = T.GLAZIER;
  const F1 = { carpet: pct(T.LIKE.carpet) + ' to beds beside it', giant: 'giant caps, for fine wax. Needs an empty square', gourd: pct(T.LIKE.gourd) + ', but no hives beside it', quick: 'x' + T.BENCH.quick + ' speed', mould: 'x' + T.BENCH.mould + ' light, uses sand', big: 'x' + T.POT.big.out + ' glass, x' + T.POT.big.coal * T.POT.big.out / T.POT.coal + ' charcoal', slow: 'a third of the charcoal', storm: 'worth ' + GZ.storm.light + ', takes ' + GZ.storm.glass + ' glass', fairy: 'worth ' + GZ.fairy.light + ', takes ' + GZ.fairy.candles + ' candles', colour: 'worth ' + GZ.colour.light + '. Likes other kinds of glazier', hammer: 'x' + T.FORGE.hammer.out + ' ore. Beds and hives beside it stop', hearth: 'no charcoal', street: 'worth ' + T.FITTER.street.x / T.FITTER.plain.x + ' times as much, takes ' + T.FITTER.street.iron + ' iron', covered: 'needs no pipe, makes ' + T.FITTER.covered.out * 100 + '%', deep: 'x' + T.CUP.deep.out + ' nights', curtain: 'its own dark, wherever it stands', mirror: 'half the nights', black: 'x' + T.SIL.black.x + ' light, ' + T.SIL.black.night + ' nights each' };
  // what a machine likes and hasn't got, and what it has: [words, how much for each]
  const WANT = { bed: ['hive', 'a hive', T.LIKE.bedHive], hive: ['hives', 'another hive', T.LIKE.hiveHive], bench: ['pillar', 'a pillar', T.LIKE.benchPillar], pot: ['pots', 'another pot', T.LIKE.potPot] };
  const HAS = { hive: ['hive', T.LIKE.bedHive], hives: ['hive', T.LIKE.hiveHive], carpet: ['carpet bed', T.LIKE.carpet], pillar: ['pillar', T.LIKE.benchPillar], pots: ['pot', T.LIKE.potPot], colour: ['other glazier', T.LIKE.colour] };
  const HASN = { gourd: 'gourd hive', pipe: 'gas pipe', queen: 'the queen', warm: 'warm floor', cool: 'cooling slowly', pair: 'working as a pair' };
  const bonus = ([k, v]) => { const g = HAS[k]; if (!g) return [HASN[k], pct(v)]; const n = Math.round(v / g[1]); return ['beside ' + n + ' ' + g[0] + (n === 1 ? '' : 's'), pct(v)]; };
  // what's holding a machine up, and what the works as a whole is short of
  const HOLD = { 'no caps': 'no glowcaps to eat', 'no wax': 'no wax', full: 'the shelf is full', 'no room': 'needs an empty square beside it', crowded: 'there\'s a hive beside it', 'load me': 'no wicks. Walk into it to load it', 'too hot': 'too hot here', 'no coal': 'no charcoal', 'no sand': 'no sand', 'glass 0': 'no glass', 'no end': 'has to be at the end of a joined pipe', 'no pipe': 'has to be beside a joined pipe', shaken: 'shaken by the drop hammer beside it', 'no ore': 'no iron ore', 'no iron': 'no iron', 'too lit': 'there\'s light on it', 'in dark': 'has to be just outside the dark', 'no dark': 'needs a dark with a night cupboard beside it', 'night 0': 'no nights', stopped: 'benches are switched off in the book' };
  // two of a kind that became different things: what has to stand where (H.pairOf)
  const PAIR = HALL.PAIR = { forge: 'a drop hammer and a gas hearth on the same gas', fitter: 'a street lamp bench and a covered one, side by side', cup: 'a deep one and a curtained one in the same dark', sil: 'a mirror one and a black glass one by the same dark' };
  const WEAK = { bed: ['bed', 'the works is short of glowcaps'], hive: ['hive', 'the works is short of wax'], bench: ['bench', 'there\'s more wax than the benches can use'], pot: ['pot', 'the works is short of glass'], glazier: ['glazier', 'there are more candles than the glaziers can use'], forge: ['forge', 'the works is short of iron'], fitter: ['fitter\'s bench', 'there are more lamps than the fitters can use'], cup: ['night cupboard', 'the works is short of nights'], sil: ['silverer', 'there are more gas lamps than the silverers can use'], ore: [null, 'the works is short of iron ore. ' + HALL.PIPEHINT], coal: [null, 'the works is short of charcoal'] };
  // the whole works' light a minute with a change made, next to now: ['+12 light', is it worse]
  const gain = (h, k) => { const a = calm(h).light, b = calm(k).light, d = b - a; return Math.abs(d) < Math.max(0.5, a * 0.002) ? ['no gain yet', false, true] : [(d > 0 ? '+' : '-') + n1(Math.abs(d)) + ' light', d < 0]; };
  const NOT = { space: 'no empty square beside it', heat: 'too hot here', end: 'not at a pipe\'s end', pipe: 'no joined pipe here', shake: 'a drop hammer is beside it', lit: 'too much light here', dark: 'too dark here', edge: 'no dark with a night cupboard in it here', crowd: 'a hive is beside it' };
  const stopsHere = (h, i, t) => { const L = H.stops(h, i, t); return L.length ? 'would stop ' + (L.length === 1 ? nameOf(L[0]) : L.length + ' machines') : null; };
  // what t would do on square i: [words, is it bad]
  function here(h, i, t) {
    const k = asIf(h, i, t), bad = stopsHere(h, i, t), f = H.makes(t) ? H.fit(k, i, t) : null;
    if (t.t === 'queen') { const Q = H.queenSees(k); if (H.rivals) return ['can see the other queen', true]; const n = [...Q].filter((j) => k.tiles[j] && H.makes(k.tiles[j]) && H.fit(k, j, k.tiles[j], null, Q).alone).length; const g = gain(h, k); return n ? (calm(h).light > 0.5 ? g : ['helps ' + n, false]) : ['helps nothing here', true]; }
    if (t.t === 'moon') { const D = H.darks(k), n = D.at[i] === undefined ? 0 : D.size[D.at[i]]; return n ? ['dark of ' + n, false] : [NOT.lit, true]; }
    if (f && f.stop) return [NOT[f.stop], true]; if (bad) return [bad, true];
    if (t.t === 'pipe') return H.piped(k).has(i) ? ['joined', false] : ['not joined to the wall', true];
    if (!f) return ['', false];
    const g = gain(h, k), a = calm(h).light;
    return a > 0.5 ? g : f.why.length ? [pct(f.m - 1), false] : ['', false];
  }
  const price = (c) => [c.ff ? fmt(c.ff) + ' ff' : null, c.light ? fmt(c.light) + ' candles' : null, c.brass ? fmt(c.brass) + ' brass' : null, c.iron ? fmt(c.iron) + ' iron' : null].filter(Boolean).join(', ') || 'free';
  const cap1 = (x) => x[0].toUpperCase() + x.slice(1), bare = (x) => x.replace(/^(an?|the) /, '');
  // what the works would settle at, with Bellows asleep: a blow makes some changes look better than they'll be ten minutes on
  // counted apart from the jar's own rate, so the mayor's fund doesn't multiply it
  G.addRateSource('worksroof', () => (G.state.hall ? H.roofPays(G.state.hall) : 0), 'own');
  const calm = HALL.calm = (h) => H.flow(H.blowing(h) ? Object.assign({}, h, { blowTill: 0 }) : h), asleep = (h) => (H.blowing(h) ? 'with Bellows asleep, ' : '');
  function buildDialog(e, z) {
    const h = hs(), i = e.tile, c = [], weak = H.count(h, 'bench') ? WEAK[calm(h).weak] : null;
    for (const t of ['bed', 'hive', 'bench'].concat(['pot', 'glazier', 'forge', 'fitter', 'cup', 'sil'].filter((k) => h.recipes[k]), ['chest'], Object.keys(H.STOCK).filter((k) => H.left(h, k) > 0))) {
      const ff = H.buildCost(h, t), free = t === 'queen' || t === 'moon', [g, bad, flat] = here(h, i, { t, lv: 1 });
      c.push({ label: (t === 'queen' ? 'put down ' : t === 'moon' ? 'hang up ' : 'build ') + NAME[t], cls: G.canAfford(ff) ? '' : 'cant', row: { name: bare(NAME[t]), note: SHORT[t], gain: g, bad, flat, price: free ? 'free' : t === 'pipe' ? H.pipesLeft(h) + ' left' : fmt(ff) + ' ff' }, fn: () => {
        const r = act((inv) => H.build(hs(), i, t, inv)); if (!r.ok) { W.log(why(r), 'c-bad'); return buildDialog(e, z); }
        console.log('[hall] built', t, 'on', i, 'for', r.ff); if (r.ff) z.float(e.x, e.y, '-' + fmt(r.ff), '#f4d35e', 1); done(z);
      } });
    }
    c.push({ label: 'leave it', fn() {}, row: {} });
    G.ui.sheet('an empty square', '', weak ? [[weak[1], '', 'dim']] : [], c);
  }

  // what a big change did for the whole works
  function result(h, i, t, was, form) {
    const now = calm(h), stop = H.fit(h, i, t).stop, d = now.light - was.light, name = cap1(bare(nameOf(t)));
    return (form !== undefined ? name : 'Doubled') + ': ' + (stop ? NOT[stop] + ', so it has stopped.' : Math.abs(d) < 0.5 ? 'still ' + n1(now.light) + ' light a minute. There ' + HALL.isare(now) + ' ' + HALL.held(now) + '.' : n1(was.light) + ' to ' + n1(now.light) + ' light a minute.');
  }
  // what goes in and what comes out, at full speed: 'a minute' goes on the right
  function flowText(h, t, q) {
    const n = (v, one, many) => n1(v) + ' ' + (Math.round(v * 10) === 10 ? one : many || one), to = '  ->  ', d = T.GLAZIER[t.form || 'plain'], F = T.FITTER[t.form || 'plain'];
    if (t.t === 'bed') return n(q.out || 0, t.form === 'giant' ? 'giant cap' : 'glowcap', t.form === 'giant' ? 'giant caps' : 'glowcaps');
    if (t.t === 'hive') return n(q.eats, 'glowcap', 'glowcaps') + to + n(q.eats * T.HIVE.wax / T.HIVE.eats, 'wax');
    if (t.t === 'bench') return t.form === 'mould' ? n(q.out, 'wax') + ', ' + n(q.out, 'sand') + to + n1(q.out * T.BENCH.mould) + ' light' : n(q.out, 'wax') + to + n(q.out, 'candle', 'candles');
    if (t.t === 'pot') return n(q.out * T.POT.sand, 'sand') + (q.coal > 0 ? ', ' + n(q.coal, 'charcoal') : '') + to + n(q.out, 'glass');
    if (t.t === 'glazier') return n(q.out * d.candles, 'candle', 'candles') + ', ' + n(q.out * d.glass, 'glass') + to + n1(q.out * d.light) + ' light';
    if (t.t === 'forge') return n(q.out, 'ore') + (q.coalPer ? ', ' + n(q.out * q.coalPer, 'charcoal') : '') + to + n(q.out * q.each, 'iron');
    if (t.t === 'fitter') return n1(q.out * T.FITTER.takes) + ' light of lamps, ' + n(q.out * F.iron, 'iron') + to + n1(q.out * T.FITTER.takes * F.x * q.f.pair) + ' light';
    if (t.t === 'cup') return n(q.out || 0, 'night', 'nights');
    return n1(q.out * T.SIL.takes) + ' light of gas lamps, ' + n(q.out * q.per, 'night', 'nights') + to + n1(q.out * T.SIL.takes * q.each) + ' light';
  }
  let levelled = 0;   // when something last went up a level: a key pressed over and over mustn't choose what it becomes
  function machineDialog(e, z) {
    const h = hs(), i = e.tile, t = h.tiles[i], c = [], L = [];
    if (t.t === 'queen' || t.t === 'moon' || t.t === 'pipe') { L.push([SHORT[t.t], '', 'dim']); const [a, bad] = here(without(h, i), i, t); if (a) L.push([(bad ? '! ' : '') + a, '', bad ? 'warn' : 'good']); if (t.t === 'pipe' && H.piped(h).has(i) && H.piped(h).press < 1) L.push(['! not enough gas: everything on the pipe gets ' + Math.round(H.piped(h).press * 100) + '%', '', 'warn']); }
    else if (t.t === 'chest') L.push(['room for ' + fmt(T.CHEST.room * H.power(t.lv)) + ' more of every material']);
    else {
      const p = H.plan(h), q = p.tiles[i], no = stopped(h, i, t, q), D = p.dark, w = WANT[t.t], weak = WEAK[calm(h).weak];
      if (q.f.stop) L.push([SHORT[t.t], '', 'dim']); else L.push([flowText(h, t, q), 'a minute']);
      for (const x of q.f.why) L.push(bonus(x));
      if (t.t === 'forge' && !q.f.stop) L.push(['pipe behind it: ' + H.piped(h).run[i], n1(q.each) + ' iron an ore']);
      if (t.t === 'cup' && !q.f.stop) L.push(['in a dark of ' + D.size[D.at[i]]]); if (t.t === 'sil' && !q.f.stop) L.push(['beside a dark of ' + q.dark, 'x' + n1(q.each) + ' light']);
      if (w && !q.f.why.some(([k]) => k === w[0]) && t.form !== 'gourd') L.push(['likes ' + w[1] + ' beside it', pct(w[2]), 'dim']);
      if (q.f.seen && !q.f.alone) L.push(['the queen only helps machines that stand alone', '', 'dim']);
      const sv = HALL.savedFor(h), wants = { 'no coal': 'charcoal', 'no sand': 'sand', 'glass 0': 'glass', 'no ore': 'iron ore', 'no iron': 'iron', 'night 0': 'nights' }[no];
      if (no) L.push(['! ' + (HOLD[no] || { sil: 'no gas lamps to silver', fitter: 'no glass lamps to fit', glazier: 'no candles to glaze' }[t.t] || 'waiting') + (wants && sv.includes(wants) ? '. Half is being kept for the order' : ''), '', 'warn']);
      else if (weak && h.rate.made > 0) L.push(weak[0] && WEAK[t.t] === weak && calm(asIf(h, i, Object.assign({}, t, { lv: t.lv + 1 }, H.mustChoose(t) ? { form: H.formsOf(h, t)[0] } : {}))).light > calm(h).light * 1.002 ? [weak[1] + '. Level this up', '', 'good'] : ['! ' + weak[1], '', 'warn']);
    }
    if (!H.STOCK[t.t]) {
      const cost = H.levelCost(t), next = H.power(t.lv + 1) / H.power(t.lv), can = !H.lacks(h, cost, { ff: G.state.fireflies });
      const effect = (ch) => { const u = Object.assign({}, t, ch), k = asIf(h, i, u); if (!H.makes(u)) return ['', false]; const s = H.fit(k, i, u).stop, b = stopsHere(h, i, u); return s ? [NOT[s], true] : b ? [b, true] : gain(h, k); };
      const line = (name, note, ch, pr) => { const [g, bad, flat] = effect(ch); return { name, note, gain: g, bad, flat, price: pr }; };
      const up = (form) => () => { const was = calm(h); const r = act((inv) => H.level(hs(), i, inv, form)); if (!r.ok) return W.log(r.why === 'brass' && (cost.brass || 0) > H.cap(h) ? 'The shelves only hold ' + fmt(H.cap(h)) + ' brass. You\'d need a chest first.' : why(r), 'c-bad') || machineDialog(e, z); console.log('[hall]', t.t, i, 'level', t.lv, t.form || ''); levelled = Date.now(); z.float(e.x, e.y - 1, r.doubled ? 'DOUBLED' : 'level ' + t.lv, r.doubled ? '#fff2a8' : '#c8e8a0', r.doubled ? 1.6 : 0.9); done(z, r.doubled ? result(h, i, t, was, form) : null, 'c-good'); machineDialog(e, z); };
      if (H.mustChoose(t)) { L.push(['level ' + (t.lv + 1) + ' doubles it, and you pick what it becomes', '', 'dim']); if (PAIR[t.t]) L.push([PAIR[t.t] + ': ' + pct(T.LIKE.pair) + ' each', '', 'dim']); for (const f of H.formsOf(h, t)) c.push({ label: 'make it ' + FORM[f][0], cls: can ? '' : 'cant', fn: up(f), row: Object.assign(line(bare(FORM[f][0]), F1[f], { lv: t.lv + 1, form: f }, price(cost)), { slow: Date.now() - levelled < 700 }) }); }
      else c.push({ label: 'level ' + (t.lv + 1), cls: can ? '' : 'cant', fn: up(), row: line('level ' + (t.lv + 1), 'x' + next.toFixed(2).replace(/\.?0+$/, '') + (t.t === 'chest' ? ' room' : ' output'), { lv: t.lv + 1 }, price(cost)) });
      const others = H.formsOf(h, t).filter((f) => f !== t.form && (t.form || t.t === 'hive' || H.unchosen(t))).concat(t.form === 'gourd' ? [null] : []);
      for (const f of others) { const F = f ? FORM[f] : [NAME.hive], rc = H.changeCost(t); c.push({ label: 'turn it into ' + F[0], cls: G.canAfford(rc.ff) ? '' : 'cant', row: line('change to ' + bare(F[0]), f ? F1[f] : 'likes other hives', { form: f || undefined }, price(rc)), fn: () => { const was = calm(h), r = act((inv) => H.rebuild(hs(), i, inv, f)); if (!r.ok) return W.log(why(r), 'c-bad'); console.log('[hall] rebuilt', i, 'as', f); done(z, result(h, i, t, was, f)); } }); }
    }
    c.push({ label: 'pick it up', fn: () => HALL.lift(i, z), row: { name: 'pick up', note: 'or press C', price: 'free' } });
    if (t.t === 'pipe') c.push({ label: 'put it away', row: { name: 'put away' }, fn: () => down(e, z, t) });
    else if (t.t !== 'queen' && t.t !== 'moon') { const back = fmt(H.refund(h, t)) + ' ff back'; c.push({ label: 'take it apart', row: { name: 'take apart', note: back, sure: 'take it apart for ' + back + '? Press again' }, fn: () => down(e, z, t) }); }
    c.push({ label: 'leave it', fn() {}, row: {} });
    G.ui.sheet(nameOf(t), H.STOCK[t.t] ? '' : 'level ' + t.lv, L, c);
  }
  function down(e, z, t) { const i = e.tile, was = Object.assign({}, hs().tiles), r = act((inv) => H.takeDown(hs(), i, inv)); if (r.ok) { console.log('[hall] took apart', t.t, i); done(z, t.t === 'pipe' ? 'You put the pipe back with the rest.' : 'You take it apart, and get ' + fmt(r.ff) + ' fireflies back.', 'muted'); settles(was, true); } }

  // ---------------------------------------------------------------- the zone
  HALL.stockRows = () => { const h = hs(), cap = H.cap(h), G1 = [['caps', 'n', '#6fd8b8'], ['giant', '▓', '#8ae0c8'], ['wax', '◘', '#e8c87a'], ['fine', '◙', '#fff0b8'], ['sand', ':', '#d8c08a'], ['brass', '¤', '#c89a4a'], ['coal', '▪', '#9a8a90'], ['glass', '◇', '#a8d8e8'], ['ore', '●', '#b08a7a'], ['iron', '■', '#a8b0bc'], ['night', '☾', '#8a98e8']]; return [{ glyph: 'i', color: '#ffe9b0', name: 'candles', n: h.light, key: 'light' }].concat(G1.filter(([k]) => ['caps', 'wax'].includes(k) || h.goods[k] >= 1 || h.seen && h.seen[k]).map(([k, glyph, color]) => { (h.seen = h.seen || {})[k] = true; return { glyph, color, name: HALL.NAME[k], n: h.goods[k], cap, key: k }; })).concat(H.gas(h) && h.pipes ? [{ glyph: '≈', color: '#8ab8ff', name: 'machines on gas', n: H.piped(h).users, cap: H.gas(h), key: 'light' }] : []).concat(h.walk ? [{ glyph: '☼', color: '#ffd27a', name: 'on the round', n: H.round(h).n, cap: H.KINDS.length, key: 'light' }] : []).concat(h.walk && h.hooks ? [{ glyph: '☼', color: '#ffd27a', name: 'called on twice', n: H.round(h).twice, cap: H.KINDS.length, key: 'light' }] : []).concat(h.bag ? [{ glyph: 'i', color: '#ffe9b0', name: 'on you, for outside', n: h.bag, key: 'bag' }] : []); };
  HALL.enter = (at) => { G.ui.unlockTab('outside'); const p = G.data.zones[ZID].entries[at || 'door']; G.enterZone(ZID, p.x, p.y); G.ui.switchTab('outside'); };
  const MAP = (() => { const K = G.mapkit.grid(MW, MH, '#', 5); K.rect(1, 1, MW - 2, MH - 2, '.'); K.set(0, 14, '.'); return K.rows(); })();
  G.registerZone({
    id: ZID, name: 'the lantern works', scale: 2, map: MAP, music: 'lantern-works', ambient: 0.13, ambientColor: '#c9a87a', dayDark: true,
    stock: () => HALL.stockRows(), nextLine: () => G.book.line(), hudLine: () => { const h = hs(); const f = H.count(h, 'bench') ? H.flow(h) : null; return ['makes', n1(h.rate.made) + ' light a minute' + (f ? ', short of ' + { bed: 'glowcaps', hive: 'hives', bench: 'benches', pot: 'glass', glazier: 'glaziers', forge: 'iron', fitter: 'fitter\'s benches', ore: 'iron ore', coal: 'charcoal', cup: 'nights', sil: 'silverers' }[f.weak] : '')]; },
    travel: { name: 'the lantern works', x: 40, y: 11, at: 'hatch', links: ['village'] },
    spawn: { x: 2, y: 14 }, entries: { door: { x: 2, y: 14 }, hatch: { x: 41, y: 15 } },
    legend: {
      '#': { tile: '#', name: 'a brick wall', color: ['#6a4a3a', '#62443a'], desc: 'The wall of the old lantern works.' },
      ':': { tile: '_', name: 'hot floor', glyph: '.', color: ['#8a4a2a', '#7e4226'], desc: 'The stone is hot enough to feel through your boots.' },
      h: { tile: '_', name: 'hot floor', glyph: ':', color: ['#d8683a', '#c85e34'], desc: 'The stone is hot enough to feel through your boots.' },
      '.': { tile: '_', name: 'the works floor', glyph: '.', color: ['#5a5042', '#52493c'], desc: 'Swept stone.' },
      n: { tile: '_', name: 'the dark', glyph: '.', color: ['#262c4c', '#222846'], desc: 'No light gets to this part of the floor.' },
      ',': { tile: '_', name: 'dark floor', glyph: '.', color: ['#241f1a', '#201c18'], desc: 'You can\'t see what you\'d be putting things on.' },
    },
    entities: [
      { kind: 'exit', id: 'hall_out', x: 0, y: 14, glyph: '+', color: '#b07a40', name: 'the door', desc: 'Back out to the village.', to: 'village', at: 'works' },
      { kind: 'thing', id: 'hall_hatch', x: HATCH.x, y: HATCH.y, glyph: '□', sprite: ['╔═╗', '║▒║'], spriteAnchor: { x: 1, y: 1 }, color: '#c8a870', name: 'the hatch', verb: 'open', solid: true, desc: 'A hatch in the floor.', light: { radius: 6, color: '#ffd59a', intensity: 0.7, flicker: 0.05 }, onBump: () => G.dark.travel(ZID) },
      { kind: 'thing', id: 'hall_gas', x: 0, y: 7, glyph: '╠', color: '#d0a050', name: 'the gas pipe', verb: null, desc: 'A brass pipe comes through the wall here, with a cap screwed on the end.' },
      { kind: 'thing', id: 'hall_gas2', x: 1, y: 7, glyph: '═', color: '#d0a050', name: 'the end of the gas pipe', verb: null, solid: false },
      { kind: 'thing', id: 'hall_gas3', x: MW - 1, y: GY(4), glyph: '╣', color: '#d0a050', name: 'the second gas pipe', verb: null, desc: () => (H.piped(hs()).has(T.OUTLETS[1]) ? 'Another brass pipe, with your pipe joined to it. It\'s warm.' : 'Another brass pipe, with a cap on the end. Pipe laid in the square beside it would join on.') },
      { kind: 'thing', id: 'hall_book', x: 45, y: 14, glyph: '▤', color: '#e8dcb8', name: 'the order book', verb: 'read', solid: true, desc: 'The order book, on its stand.', light: { radius: 5, color: '#ffd59a', intensity: 0.7, flicker: 0.05 }, onBump: () => G.ui.switchTab('workbook') },
      { kind: 'thing', id: 'hall_shelf', x: 52, y: 14, glyph: '▥', sprite: ['┌─────┐', '│iiiii│'], spriteAnchor: { x: 3, y: 1 }, footprint: true, color: '#d8b888', name: 'the candle shelf', verb: 'take from', solid: true, desc: 'The shelf where the candles go.', light: { radius: 5, color: '#ffd59a', intensity: 0.7, flicker: 0.05 }, onBump: () => G.bag.shelf() },
      { kind: 'thing', id: 'hall_box', x: 34, y: 14, glyph: '▣', color: '#a8b0bc', name: 'the ironstone box', verb: 'empty', solid: true, when: () => !!hs().posts.e1, desc: () => 'A box by the hatch for the good lumps that come up with the ore. There ' + (Math.floor(hs().lumps || 0) === 1 ? 'is one' : 'are ' + (Math.floor(hs().lumps || 0) || 'none')) + ' in it.',
        onBump(e, z) { const h = hs(), n = Math.floor(h.lumps || 0); if (!n) return W.logOnce('hall:box', 'There\'s nothing in the box yet. One lump in a few hundred is good enough for a blacksmith, and they get put aside in here while the ore post is burning.', 'muted'); h.lumps -= n; G.give('ironstone', n); console.log('[hall] ironstone box', n); W.log('You take ' + (n === 1 ? 'a lump' : n + ' lumps') + ' of ironstone out of the box.', 'c-good'); G.save(); } },
      ...H.ALL.map((i) => { const [c, r] = H.cr(i); return { kind: 'hsq', id: 'sq_' + c + '_' + r, tile: i, bayMid: MID[H.bayOf(c, r)], x: GX(c), y: GY(r) }; }),
    ],
    onEnter(z) {
      // a pillar can stand on a bay's middle square: the sign for a dark bay goes on the middle square whatever is there
      bayLights(z); refreshAll(z);
      warmAir(z); stars(z); const h = hs();
      if (!h.told && h.converted) { h.told = true; HALL.movedIn(); }
      if (!h.told) { h.told = true; W.log('There was a note pinned to the door: "To whoever keeps sorting out the monsters round here: you may as well have the works, because nobody else can see in there. Key under the mat. - Toll." The key was under the mat.', 'muted'); }
      G.discover('n_works'); if (!G.tabUnlocked('workbook')) G.ui.unlockTab('workbook');
      if (h.held) W.hint('You\'re carrying ' + nameOf(h.held) + '. Walk into an empty square to put it down.', 'hall:held');
      else HALL.hint();
      console.log('[hall] entered; light', Math.round(h.light), 'machines', H.machines(h));
    },
    onFrame(z, dt) { z._ht = (z._ht || 0) + dt; if (z._ht > 0.35) { z._ht = 0; refreshAll(z); } z._hh = (z._hh || 0) + dt; if (z._hh > 2) { z._hh = 0; HALL.hint(); } },
  });
  // Bellows blowing up through the hatch: warm air you can see, over the whole floor, for as long as it lasts
  const warmAir = (z) => W.fx.add(z, { life: 1e9, layer: 'air', still: () => !H.blowing(hs()), draw(pen, t, k, zz) {
    if (!H.blowing(hs())) return;
    for (let i = 0; i < 70; i++) { const a = W.fx.hash(i, 3, 1) * 6.283, s = (W.fx.hash(i, 7, 2) + zz.t * (0.16 + W.fx.hash(i, 1, 4) * 0.12)) % 1, r = s * 46, x = Math.round(41 + Math.cos(a) * r), y = Math.round(14 + Math.sin(a) * r * 0.5); pen.put(x, y, s < 0.3 ? '\'' : s < 0.7 ? '~' : '-', [255 - 90 * s, 190 - 80 * s, 120 - 40 * s]); }
  } });
  // the dark is a pool of blue on the floor, and stars come out over one of ten squares or more, between the machines
  const stars = (z) => W.fx.add(z, { life: 1e9, layer: 'ground', still: () => !(z._dark && z._dark.size.some((n) => n >= 10)), draw(pen, t, k, zz) {
    const D = zz._dark; if (!D) return;
    for (const i in D.at) { const [c, r] = H.cr(i); for (let y = GY(r) - 1; y <= GY(r) + 2; y++) for (let x = GX(c) - 3; x <= GX(c) + 4; x++) if (x < MW - 1 && y > 0 && y < MH - 1) pen.glow(x, y, [30, 44, 150], 0.3); }
    for (const i in D.at) { if (D.size[D.at[i]] < 10) continue; const [c, r] = H.cr(i); for (let n = 0; n < 2; n++) { const a = W.fx.hash(c * 7 + n, r, 5), b = W.fx.hash(c, r * 5 + n, 9), x = GX(c) - 3 + Math.floor(a * 8), y = b < 0.5 ? GY(r) + 2 : GY(r) - 1 + Math.floor(b * 3), w = 0.5 + 0.5 * Math.sin(zz.t * (0.6 + a) + b * 40); if (y > MH - 2 || y < 1 || zz.entityAt(x, y, (e) => e.kind !== 'hsq' || !!(e.sprite && e.sprite.length > 1 && !e.hidden))) continue; pen.put(x, y, w > 0.75 ? '*' : '·', [110 + 120 * w, 120 + 115 * w, 190 + 60 * w]); } }
  } });
  // pinned over the log only while you're carrying something. What to do next is the order book's (G.book.line, on the side panel)
  const CARRY = 'Walk into a square to put it down, or press C.'; let hinted = false;
  HALL.hint = () => { const on = !!hs().held; if (on && W.hintLine !== CARRY) W.hint(CARRY); else if (!on && hinted && W.hintLine === CARRY) W.hintLine = null; hinted = on; };
})();
