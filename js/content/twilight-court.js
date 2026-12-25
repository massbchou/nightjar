// AFTER THE NAGA: mending its court (once, three jobs you watch happen), the dish and the lure, and what each win leaves.
// docs/wiki/47-long-log.md section 8. The fight itself is twilight-naga.js: in a rematch hp and blows are multiplied by
// G.rematch.scale('naga') (REALM_TUNING.NAGA.pct a win, no end), and `rounds` below is what each one adds (49-naga-again.md).
// Saved: zoneData('tw_court') = { wreck: what lies broken, mended: {columns, hedges, water}, whole, statue: 0..3 }.
(function () {
  const W = G.world, T = window.REALM_TUNING, TWL = G.twilight, NG = TWL.naga, RFX = TWL.rfx, FX = NG.FXN, fx = W.fx, MID = NG.MID;
  const CLEMENT = { x: MID.x - 30, y: MID.y + 4 }, DISH = { x: MID.x - 21, y: MID.y };
  const data = () => G.zoneData('tw_court'), mended = () => data().mended || (data().mended = {});
  const JOBS = [
    { id: 'columns', label: 'the columns', ask: 'Stone first. There\'s no sense in planting a hedge that\'s going to have a column rolled off it.', done: 'There. That\'s all sixteen, and they\'re straighter than when I put them in.' },
    { id: 'hedges', label: 'the hedges', after: 'columns', ask: 'I\'ll want cuttings, a good armful, and some beetles to keep the soil loose. The old lines are still in the ground, so they know where to grow.', done: 'I\'ll take the tops off tomorrow. They mustn\'t think nobody\'s watching.' },
    { id: 'water', label: 'the water and the lamps', ask: 'The basin wants its stones closing, and sixteen braziers want something to live in them. Beetles will do it, if they\'re asked nicely.', done: 'I used to eat my lunch by that basin. Before it had company.' },
  ];
  const open = (j) => !mended()[j.id] && (!j.after || mended()[j.after]);

  // ---------------------------------------------------------------- the three jobs. The save is right from the first moment;
  // what you see after that is a picture of it (RFX.later), and leaving early loses nothing
  const DO = {
    columns(z) {
      const w = data().wreck, up = (w.cols || []).map((q) => ({ k: q[0], dx: q[1], dy: q[2] })).concat((w.lean || []).map((k) => ({ k, lean: true }))).sort((a, b) => NG.COLS[a.k].x - NG.COLS[b.k].x); w.cols = []; w.lean = []; z.fallen = w.cols;
      up.forEach((c, i) => RFX.later(z, 0.5 + i * 0.42, () => {
        const at = NG.COLS[c.k], foot = { x: at.x, y: at.y, w: NG.CLW, h: NG.CLH }, old = z.find('tw_column' + c.k); if (old) z.remove(old);
        if (!c.lean) {
          const q = NG.strip2(at, c.dx, c.dy); z.low = z.low.filter((o) => !(o.drum && NG.meets(o, q)));
          NG.put(z, q, (x, y) => (NG.waterAt(z, x, y) ? null : z.hedge.some((h) => h.gone && NG.inRect(h, x, y)) ? 'l' : NG.map[y][x]));
          fx.add(z, { life: 0.5, layer: 'air', draw(pen, t, k) { for (let n = 0; n < 5; n++) { const u = (1 - k) * (n + 1) / 5, x = at.x + 2 + c.dx * u * q.w, y = at.y + 1 + c.dy * u * q.h - k * 2; pen.put(x - 1, y, '(', W.rgb('#d8d2e8')); pen.put(x, y, '=', W.rgb('#a49eb4')); pen.put(x + 1, y, ')', W.rgb('#d8d2e8')); } } });
        }
        NG.relay(z, foot); z.spawn({ kind: 'twcolumn', id: 'tw_column' + c.k, k: c.k, x: at.x, y: at.y }); RFX.stepAside(z); FX.chips(z, at.x + 2, at.y + 2, 22); fx.wave(z, at.x + 2, at.y + 2, { r: 9, t: 0.35, glyphs: '░', color: '#a8a2b8' }); fx.shake(z, 3, 0.2); z.float(at.x + 2, at.y - 1, 'tock', '#d8d2e8', 0.7);
      }));
      return 0.5 + up.length * 0.42;
    },
    hedges(z) {
      const w = data().wreck; w.low = []; const g = z.hedge.filter((q) => q.gone), p = z.player, d = (q) => Math.hypot(q.x - p.x, (q.y - p.y) * 2); g.sort((a, b) => d(a) - d(b));
      g.forEach((q, i) => {
        const cells = []; for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) cells.push([x, y, hash(x, y)]); RFX.later(z, 0.3 + i * 0.09, () => RFX.sprout(z, cells, 0.7, ['#6ac07a', '#4a9a5a', '#8ad890'], '·,;♣'));
        RFX.later(z, 1.2 + i * 0.09, () => { q.gone = false; z.low.push(q); NG.relay(z, q); RFX.stepAside(z); if (q.b) NG.loose(z, q.x + (q.w >> 1), q.y + (q.h >> 1), q, q.k); });
      });
      return 1.2 + g.length * 0.09;
    },
    water(z) {
      const w = data().wreck, fires = (w.fires || []).slice(); w.basin = false; w.fires = []; let t = 0.4;
      if (z.wet) {
        const wet = Array.from(z.wet).map((i) => ({ x: i % z.w, y: (i / z.w) | 0 })).sort((a, b) => far(b) - far(a)), n = 14;
        for (let k = 0; k < n; k++) RFX.later(z, t + k * 0.12, () => { for (const c of wet.slice(Math.floor(k * wet.length / n), Math.floor((k + 1) * wet.length / n))) NG.put(z, { x: c.x, y: c.y, w: 1, h: 1 }, NG.map[c.y][c.x]); z.invalidate(); });
        t += n * 0.12; RFX.later(z, t, () => { z.wet = null; NG.relay(z, NG.BASIN); if (!z.find('tw_courtstatue')) lady(z); RFX.stepAside(z); FX.splash(z, NG.BASIN); fx.wave(z, MID.x, MID.y, { r: 26, t: 0.7, glyphs: '~≈', color: '#a8d0ff', thick: 3 }); });
      }
      const from = t + 0.6, order = NG.FIRES.map((c, k) => k).sort((a, b) => Math.atan2(NG.FIRES[a].y - MID.y, NG.FIRES[a].x - MID.x) - Math.atan2(NG.FIRES[b].y - MID.y, NG.FIRES[b].x - MID.x));
      order.forEach((k, i) => RFX.later(z, from + i * 0.22, () => {
        const c = NG.FIRES[k]; if (fires.includes(k) && !z.find('tw_brazier' + k)) { NG.relay(z, { x: c.x - 1, y: c.y - 1, w: 4, h: 3 }); z.spawn({ kind: 'twbrazier', id: 'tw_brazier' + k, k, x: c.x, y: c.y }); RFX.stepAside(z); }
        RFX.toss(z, { x: MID.x, y: MID.y }, { x: c.x, y: c.y }, '•', i % 3 ? '#8ab0ff' : '#e890c8', 0.45); RFX.later(z, 0.45, () => { FX.spill(z, c.x, c.y); RFX.light(z, c.x, c.y, '#ffb060', 16, 1.6); });
      }));
      return from + order.length * 0.22 + 0.5;
    },
  };
  const far = (c) => Math.hypot(c.x - MID.x, (c.y - MID.y) * 2), hash = (x, y) => fx.hash(x, y, 7);
  const lady = (z) => z.spawn(Object.assign({}, NG.LADY));
  function mend(z, j) {
    if (!open(j) || !G.pay(T.COURT[j.id])) return false; mended()[j.id] = true; const whole = JOBS.every((q) => mended()[q.id]); if (whole) data().whole = true;
    console.log('[court] mended', j.id, whole ? '(the court is whole)' : ''); const t = DO[j.id](z); z.busyT = z.t + t;
    RFX.later(z, t + 0.4, () => { W.log('Clement: "' + j.done + '"', 'c-acc'); if (whole) allDone(z); }); return true;
  }
  function allDone(z) {
    RFX.light(z, MID.x, MID.y, '#ffd9a0', 70, 3); W.log('The court is a garden again. The lamps are lit all the way round it.', 'c-good'); G.discover('n_twcourtmended'); G.emit('courtwhole');
    const c = z.find('tw_clement'); if (c) z.float(c.x, c.y - 2, 'hm', '#c8e0b0', 1); if (!z.find('tw_dish')) dish(z);
  }

  // ---------------------------------------------------------------- Clement, in his garden
  const say = (t) => ({ who: 'Clement', text: t });
  function talk() {
    const z = W.zone, d = data(); G.meet('clement'); if (z.busyT > z.t) { G.ui.dialog([say('Mind your feet. It isn\'t done yet.')]); return; }
    const lines = []; if (!d.metHere) { d.metHere = true; lines.push(say('Look at it. Forty years I kept this garden, and every one of those hedges had a name.'), say('It can be put right. It isn\'t a small job, and I shan\'t pretend that it is.'), say('You see the dish on the plaza? That was for the snake. I didn\'t mind it. It came every evening and it kept the moles off. It won\'t come to this, though, and I don\'t blame it.')); }
    const left = JOBS.filter((j) => !mended()[j.id]);
    if (!left.length) {
      const n = G.rematch.wins('naga'), o = [];
      if (G.has('nagastatue')) o.push({ label: 'where should this stone snake go?', fn: () => G.ui.dialog([say('That thing? If it must. Not on the lawn.')], ['by the west gate', 'at the east end', 'by the north wall', 'by the south wall'].map((l, k) => ({ label: l, fn: () => putStatue(z, k) })).concat([{ label: 'keep it for now', esc: true, fn: () => {} }])) });
      lines.push(say(n > 1 ? 'You know it comes over the wall at the same place every time? I\'ve planted holly there.' : 'There. It would come to this. Tansy used to tie up its supper, and I\'d put the parcel in the dish and go home quickly.')); G.ui.dialog(lines, o.length ? o.concat([{ label: 'goodbye', esc: true, fn: () => {} }]) : undefined); return;
    }
    if (!lines.length) lines.push(say(left.length === 3 ? 'Where do you want to start?' : left.length === 2 ? 'That\'s better already. What next?' : 'One more, and I can sit down.'));
    G.ui.dialog(lines, left.map((j) => ({ label: j.label + ' (' + G.costText(T.COURT[j.id]) + ')', cls: open(j) && G.canPay(T.COURT[j.id]) ? 'ffbtn' : 'cant', fn: () => {
      if (!open(j)) { G.ui.dialog([say(JOBS[0].ask)]); return; } const miss = G.missingFor(T.COURT[j.id]);
      if (miss.length) { G.ui.dialog([say(j.ask), { who: '', text: G.missingText(miss) }]); return; } mend(z, j);
    } })).concat([{ label: 'not today', esc: true, fn: () => {} }]));
  }
  const person = (z) => z.spawn({ kind: 'npc', id: 'tw_clement', x: CLEMENT.x, y: CLEMENT.y, name: 'Clement Box', glyph: '☻', color: '#a8c890', sprite: [' ☻ ', '/#\\', '/ \\'], spriteAnchor: { x: 1, y: 1 }, footprint: true, footprintBox: true, desc: 'Clement, in his brown coat and a pair of gardening gloves.', talk });

  // ---------------------------------------------------------------- the dish, and what comes for what you put in it
  function dish(z) {
    z.spawn({ kind: 'thing', id: 'tw_dish', x: DISH.x, y: DISH.y, solid: true, name: 'a stone dish', glyph: 'U', color: '#b8b0a0', sprite: ['\\_____/'], spriteAnchor: { x: 3, y: 0 }, footprint: true, verb: () => (data().whole && G.has('naglure') && !G.rematch.called('naga') ? 'put the parcel in it' : null), desc: 'A stone dish as wide as a cartwheel. The rim is worn down on the side that faces the wall.',
      onBump() {
        if (z.busyT > z.t) return; if (!data().whole || !G.has('naglure')) { W.logOnce(data().whole ? 'dish:whole' : 'dish', data().whole ? 'It\'s licked clean. Clement always put one of Tansy\'s parcels in it.' : !G.has('naglure') ? 'It\'s licked clean.' : 'It\'s licked clean. The parcel stops humming when you hold it over the dish. This isn\'t a garden yet.', 'muted'); return; }
        G.ui.dialog([{ who: '', text: 'The parcel hums louder the nearer you hold it to the dish.' }], [{ label: 'put it in the dish', fn: () => call(z) }, { label: 'not yet', esc: true, fn: () => {} }]);
      } });
  }
  function call(z) {
    if (!data().whole || G.rematch.called('naga') || !G.take('naglure', 1)) return false; G.rematch.call('naga'); fresh(z);
    const c = z.find('tw_clement'); if (c) { fx.bits(z, c.x, c.y, { n: 14, glyphs: '.,\'', colors: ['#a8a0b8'], speed: 26, life: 0.5, up: 3 }); z.remove(c); W.log('Clement is already on the other side of the wall.', 'c-acc'); }
    for (let i = 0; i < 5; i++) RFX.later(z, 0.2 + i * 0.5, () => { fx.wave(z, DISH.x, DISH.y, { r: 14 + i * 9, t: 0.7, glyphs: '·°', color: '#8ab0ff' }); z.float(DISH.x, DISH.y - 1, i % 2 ? 'light' : 'twi', '#c0c8ff', 0.8); });
    RFX.later(z, 2.7, () => { fx.shake(z, 4, 0.5); W.log('Something heavy comes over the wall, and goes on coming.', 'c-bad'); round(z, NG.comeOver(z, DISH)); FX.chips(z, MID.x + 46, 2, 30); }); return true;
  }
  // a fight starts from a whole garden, whatever the last one did to it (it has grown back since you were last in)
  function fresh(z) { z.how = { t: z.t, lost: 0, ate: 0 }; }
  TWL.lureEaten = (z) => { const q = z.find('tw_dish'); if (q) z.remove(q); fx.bits(z, DISH.x, DISH.y, { n: 40, glyphs: '•°*·', colors: ['#8ab0ff', '#e890c8', '#c8c0b0'], speed: 34, life: 0.9, up: 8 }); fx.shake(z, 5, 0.3); W.log('It eats the parcel, the dish and one of the flagstones, and then it looks up.', 'c-bad'); };
  // what a round is called and looks like: the crest goes from green to gold and then dark
  const CREST = ['#6ac08a', '#9ac86a', '#c8c858', '#e0b848', '#f0a040', '#f08048', '#e06060', '#c850a0', '#a070e0'];
  function round(z, e) { const n = G.rematch.wins('naga'); e.color = CREST[Math.min(CREST.length - 1, n)]; e._rgb = W.rgb(e.color); e.name = 'naga'; e.round = n; if (!z.how) fresh(z); e.can = new Set(); NG.moreColumns(z); G.rematch.setup('naga', e, z); NG.setArena(z, e); console.log('[court] round', n, 'x' + e.mul.toFixed(2), 'hp', e.hp); }
  TWL.nagaRound = (z, e) => { fresh(z); round(z, e); };
  G.on('playerHurt', (i) => { const z = W.zone; if (z && z.id === 'tw_court' && z.how) z.how.lost += i.amount; });
  G.on('item', (id, q) => { const z = W.zone, d = q < 0 && G.data.items[id]; if (d && d.use && z && z.id === 'tw_court' && z.how) z.how.ate++; });
  TWL.nagaBeaten = (z, e) => {   // from the naga's onDeath, in a rematch only
    const h = z.how || {}, how = { secs: Math.round(z.t - (h.t || z.t)), lost: Math.round(h.lost || 0), ate: h.ate || 0, weapon: G.state.equip.weapon, round: G.rematch.wins('naga') };
    NG.arenaWon(z); z.how = null; const many = (g) => (g.q > 1 ? g.q + ' ' + (G.item(g.id).plural || G.item(g.id).name) : G.item(g.id).name);
    G.rematch.win('naga', how, (got, wins) => {
      W.log('The naga is beaten again. That makes ' + wins + '.', 'c-good'); const left = got.filter((g) => !ONE.includes(g.id)).map(many), one = got.find((g) => ONE.includes(g.id));
      W.log('It leaves ' + left.slice(0, -1).join(', ') + (left.length > 1 ? ' and ' : '') + left[left.length - 1] + '.', 'c-acc'); if (one) W.log('Something else is lying among the scales: ' + G.item(one.id).name + '.', 'c-acc');
    });
  };

  // ---------------------------------------------------------------- what each win leaves
  // The one-offs come in this order, each once (G.state.everHad: the statue leaves your satchel when you place it). A win has
  // NAGA.unique of a chance of the next, and is sure of it after NAGA.dry wins without: about every third win. Counter nagaDry.
  const ONE = ['nagaring', 'nagastatue', 'nagaling', 'nagagreen', 'nagalid', 'nagahat'], NT = T.NAGA;
  const nextOne = () => ONE.find((id) => !G.has(id) && !(G.state.everHad || {})[id]) || null, between = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));
  G.on('rematch', (id, wins, how, got) => { if (id === 'naga') G.state.counters.nagaDry = got.some((g) => ONE.includes(g.id)) ? 0 : G.count('nagaDry') + 1; });
  G.registerRematch({ id: 'naga', zone: 'tw_court', name: 'the naga', pct: T.NAGA.pct, won: () => !!G.flag('twnagaDead'),
    // what each rematch adds, for good (docs/wiki/49-naga-again.md; the owner's list and order). The names go into e.can and are
    // looked for in twilight-naga-more.js and -young.js; the arenas have numbers of their own (twilight-naga-arenas.js)
    rounds: Object.fromEntries(Object.entries({ 1: ['throw', 'fake'], 2: ['sweep', 'loose'], 3: ['fork'], 4: ['gas', 'potato'], 5: ['young'] }).map(([n, adds]) => [n, { name: adds.join(', '), setup: (e) => adds.forEach((k) => e.can.add(k)) }])),
    drops(n, how) {   // n: wins before this one. `how` is there for challenge drops later. Never anything that pays for a lure (tools/loop-check.js)
      const out = [{ id: 'nagascale', q: between(NT.scales(n)) }, { id: 'nagatooth', q: between(NT.teeth(n)) }], one = nextOne();
      if (Math.random() < NT.venom) out.push({ id: 'nagavenom', q: between(NT.venoms(n)) });
      if (one && (G.count('nagaDry') >= NT.dry || Math.random() < NT.unique)) out.push({ id: one, q: 1 }); else if (n >= NT.numberFrom && Math.random() < NT.number) out.push({ id: 'nagabigscale', q: 1 });
      return out;
    } });
  G.registerFlow({ id: 'naga rematch', from: 'rematch', boss: 'naga', in: ['naglure'], out: ['nagascale', 'nagatooth', 'nagavenom', 'nagabigscale'].concat(ONE) });
  // a naga beaten before it had teeth to leave: they turn up once, the next time you go anywhere (flag nagaTeeth; the first
  // win sets it too, twilight-naga.js)
  G.on('zone', () => { if (!G.flag('twnagaDead') || G.flag('nagaTeeth')) return; G.setFlag('nagaTeeth'); const q = NT.first.teeth + 2 * (G.rematch.wins('naga') - 1); G.give('nagatooth', q); W.log('There are ' + q + ' naga teeth in the bottom of your satchel. They must have come out with the scales.', 'c-acc'); console.log('[court] teeth for the wins already had:', q); });
  function putStatue(z, k) { if (!G.take('nagastatue', 1)) return; data().statue = k; statue(z); W.log('You and Clement walk it into place, a corner at a time. He makes you turn it twice.', 'c-acc'); }
  const SPOTS = [{ x: 22, y: MID.y - 8 }, { x: 186, y: MID.y - 8 }, { x: MID.x, y: 8 }, { x: MID.x, y: 71 }];
  function statue(z) { const k = data().statue; if (k == null || z.find('tw_stonenaga')) return; const at = SPOTS[k]; z.spawn({ kind: 'thing', id: 'tw_stonenaga', x: at.x, y: at.y, solid: true, name: 'a stone naga', glyph: '&', color: '#b8b4c8', sprite: ['  _^_    ', ' (o_o)   ', '  ) )__  ', ' (_(___) '], spriteAnchor: { x: 4, y: 2 }, footprint: true, verb: () => null, desc: 'A stone naga with its chin on its coils. The beetles sit on it, and it hasn\'t eaten one yet.' }); RFX.stepAside(z); }

  // ---------------------------------------------------------------- when nobody is asleep round the basin
  TWL.courtPeace = (z) => {
    const d = data(); z.how = null;
    dish(z);   // it was always there: Clement points at it before a stone has been put back
    if (d.whole) { for (const q of z.hedge) if (q.b) NG.loose(z, q.x + (q.w >> 1), q.y + (q.h >> 1), q, q.k); statue(z); G.discover('n_twcourtmended'); W.log('The court is a garden again. Clement\'s mug is on the rim of the basin.', 'muted'); }
    if (G.flag('twLogOpen')) person(z);
  };
  G.registerNote({ id: 'n_twcourtmended', cat: 'places', title: 'the court, mended', text: 'Clement\'s garden, with its hedges, its columns and its lamps back. There\'s a stone dish on the plaza. The naga used to be fed from it.' });
  TWL.courtWhole = () => !!data().whole;
  TWL.court = { mend: (id) => mend(W.zone, JOBS.find((j) => j.id === id)), call: () => call(W.zone), JOBS, data, DISH, ONE };
})();
