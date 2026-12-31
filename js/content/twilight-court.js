// AFTER THE NAGA: mending its court (once, three jobs you watch happen), the dish and the lure, and what each win leaves.
// docs/wiki/47-long-log.md section 8. The fight itself is twilight-naga.js: in a rematch hp and blows are multiplied by
// G.rematch.scale('naga') (REALM_TUNING.NAGA.pct a win, no end), and `rounds` below is what each one adds (49-naga-again.md).
// Saved: zoneData('tw_court') = { wreck: what lies broken, mended: {columns, hedges, water}, whole, statue: 0..3 }.
(function () {
  const W = G.world, T = window.REALM_TUNING, TWL = G.twilight, NG = TWL.naga, RFX = TWL.rfx, FX = NG.FXN, fx = W.fx, MID = NG.MID;
  const CLEMENT = { x: MID.x - 30, y: MID.y + 4 }, DISH = { x: MID.x - 21, y: MID.y };
  const data = () => G.zoneData('tw_court'), mended = () => data().mended || (data().mended = {});
  const JOBS = [
    { id: 'columns', label: 'the columns', first: 'We\'ll have to do the stone first. There\'s no sense in planting a hedge when there\'s a column lying on it.', ask: 'I\'m sorry, the columns are too heavy for me to start on them for any less than that.', done: 'There we are, that\'s all sixteen, and they\'re straighter than when I first put them in.' },
    { id: 'hedges', label: 'the hedges', after: 'columns', ask: 'I\'ll need a good armful of cuttings, and some beetles to keep the soil loose. The old lines are still in the ground, so the hedges will know where to grow.', done: 'I\'ll trim the tops tomorrow. A new hedge gets ideas if you leave it alone.' },
    { id: 'water', label: 'the water and the lamps', ask: 'The stones round the basin need closing up, and the sixteen braziers need something to live in them. Beetles will do it, if I ask them nicely.', done: 'I used to eat my lunch by that basin, back when the snake only came in the evenings.' },
  ];
  // The first rematch is free once the court is mended (owner, 2026-12-29: "once you unlock rematches, the first rematch is free"): Clement has a
  // parcel for you, and Tansy sells none until it's used. In a save whose court was mended before this, too, if there's been no rematch yet.
  TWL.firstParcel = () => !!data().whole && !data().gaveFirst && G.rematch.wins('naga') === 1 && !G.has('naglure') && !G.rematch.called('naga');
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
    RFX.light(z, MID.x, MID.y, '#ffd9a0', 70, 3); W.log('The court is a garden again, and the lamps are lit all the way round it.', 'c-good'); G.discover('n_twcourtmended'); G.emit('courtwhole');
    const c = z.find('tw_clement'); if (c) z.float(c.x, c.y - 2, 'hm', '#c8e0b0', 1); if (!z.find('tw_dish')) dish(z);
  }

  // ---------------------------------------------------------------- Clement, in his garden
  const say = (t) => ({ who: 'Clement', text: t, art: TWL.people && TWL.people.arts.clement });
  // the things you may ask him, before and after the work
  const ASK = (again) => [
    { label: 'ask how a dead naga can come back', fn: () => G.ui.dialog([say('My father killed it twice, and both times it was back in a month, wanting its supper. If it can smell a parcel, it comes straight away. It used to keep the moles off, so I never minded it much until it moved in.')], null, again) },
    { label: 'ask what the scales are good for', fn: () => G.ui.dialog([say('Aunt Tansy can make armour out of the scales, and Brannoch in Hollowmere puts the teeth into weapons. You\'ll need a lot more of both than it leaves the first time.\n\nIt\'s good for the fireflies, too. A few more of them come out every time it loses.'), { who: '', text: '(Every time you beat the naga, you get ' + G.knobPct('nagaWin') + ' more fireflies from everything, for good. ' + G.rateMore('general', INCOME_KNOBS.nagaWin) + '.)' }], null, again) }];
  function talk() {
    const z = W.zone, d = data(); G.meet('clement'); if (z.busyT > z.t) { G.ui.dialog([say('Mind your feet, please, I haven\'t finished yet.')]); return; }
    const lines = [];
    if (!d.told) {
      if (!mended().columns && !d.whole) lines.push(say(d.metHere ? 'Hello again! I\'m sorry, I should have explained this properly the last time.' : 'You\'ve killed it! Oh, well done! Are you hurt? I\'m Clement Box, the gardener. This was my garden for forty years, until the naga moved in. I\'m trying not to look at the hedges.'));
      if (!d.whole) lines.push(say('I can mend ' + (mended().columns ? 'the rest of it' : 'all this') + ' if you pay for it, and then you could fight the naga again and get more of those scales. You\'d tempt it back with its supper, which Aunt Tansy ties up in a parcel. The first one\'s free, and after that she sells them at her shop in the long log.'));
      d.told = d.metHere = true;
    }
    const left = JOBS.filter((j) => !mended()[j.id]);
    if (!left.length) {
      const n = G.rematch.wins('naga'), o = [], first = TWL.firstParcel(); if (first) { d.gaveFirst = true; G.give('naglure', 1); console.log('[court] the first parcel, free'); }
      if (G.has('nagastatue')) o.push({ label: 'where should this stone snake go?', fn: () => G.ui.dialog([say('Does it have to go in my garden? All right, but please don\'t put it on the lawn.')], ['by the west gate', 'at the east end', 'by the north wall', 'by the south wall'].map((l, k) => ({ label: l, fn: () => putStatue(z, k) })).concat([{ label: 'keep it for now', esc: true, fn: () => {} }])) });
      lines.push(say(first ? 'The garden\'s finished, and Aunt Tansy has sent you the first parcel for free. Put it in the stone dish over there when you want to fight the naga again, but please let me get over the wall first.\n\nAfter this one, you can buy them from her in the long log.' : G.has('naglure') ? 'You\'ve got the parcel! Put it in the stone dish over there, but please let me get over the wall first.' : n > 1 && !d.againTold ? 'Oh, good, you\'re all right! I was listening on the other side of the wall. Aunt Tansy will tie up another parcel if you want one, but it\'ll cost more, because the naga comes back stronger every time.' : 'The garden\'s ready for the naga. If you want to fight it again, ask Aunt Tansy in the long log for a parcel, and put it in the stone dish over there.')); if (n > 1) d.againTold = true;
      G.ui.dialog(lines, o.concat(ASK(talk), [{ label: 'goodbye', esc: true, fn: () => {} }])); return;
    }
    if (!lines.length) lines.push(say(left.length === 3 ? 'Where would you like to start?' : left.length === 2 ? 'It looks better already! What shall we do next?' : 'There\'s only one more job, and then I can sit down.'));
    G.ui.dialog(lines, left.map((j) => ({ label: 'mend ' + j.label + ' (' + G.costText(T.COURT[j.id]) + ')', cls: open(j) && G.canPay(T.COURT[j.id]) ? 'ffbtn' : 'cant', fn: () => {
      if (!open(j)) { G.ui.dialog([say(JOBS[0].first)]); return; } const miss = G.missingFor(T.COURT[j.id]);
      if (miss.length) { G.ui.dialog([say(j.ask), { who: '', text: G.missingText(miss) }]); return; } mend(z, j);
    } })).concat(ASK(talk), [{ label: 'not today', esc: true, fn: () => {} }]));
  }
  const person = (z, at) => z.find('tw_clement') || z.spawn(Object.assign({ kind: 'npc', id: 'tw_clement', x: CLEMENT.x, y: CLEMENT.y, name: 'Clement Box', glyph: '☻', footprint: true, footprintBox: true, desc: 'Clement the gardener, in his brown coat and gardening gloves.', talk }, TWL.LOOKS.clement, at || {}));
  // He comes to you. The naga is hardly down before he's out of a hedge and on his way over, to say that the garden can be mended and that
  // mending it brings the naga back (owner, 2026-12-29: "After the Naga Dies have him show up and talk to you instantly. Very in your face").
  // When the last job is done he comes over with the first parcel. After the first rematch he comes over once more, to say how the next one goes. In a save where the naga is long dead he comes when you walk in.
  const wants = (z) => z && z.id === 'tw_court' && G.flag('twnagaDead') && !z.fight && !z.dying && !G.rematch.called('naga') && (!data().told || TWL.firstParcel() || (G.rematch.wins('naga') > 1 && !data().againTold && !!data().whole));
  // (not G.inCombat: that goes on for four seconds after the last blow, and nothing else lives in the court)
  const quiet = (z) => !W.frozen && !G.ui.dialogOpen() && G.state.tab === 'outside' && !(z.busyT > z.t) && !z.lake /* the garden is still draining */;
  const WAYS = [[1, 0], [-1, 0], [0, 1], [0, -1]], cellOf = (z, x, y) => y * z.w + x;
  // how many steps every cell within r is from `to`, nearest first in `cells`
  function steps(z, to, r) {
    const d = new Map([[cellOf(z, to.x, to.y), 0]]), cells = [[to.x, to.y]];
    for (const [x, y] of cells) {
      const n = d.get(cellOf(z, x, y)); if (n >= r) continue;
      for (const [a, b] of WAYS) { const k = cellOf(z, x + a, y + b); if (d.has(k) || !z.inside(x + a, y + b) || z.tileSolid(x + a, y + b)) continue; d.set(k, n + 1); cells.push([x + a, y + b]); }
    }
    return { d, cells };
  }
  const RUN = { from: 26, r: 60, wait: 1.8, again: 5, near: 9, cells: 34, most: 7 };   // out of a hedge 26 steps off, at 34 cells a second, and never more than 7 s about it
  function setOff(z) {
    let c = z.find('tw_clement'); if (c && !steps(z, z.player, 45).d.has(cellOf(z, c.x, c.y))) { z.remove(c); c = null; }   // a long way off: he comes out of a hedge near you instead
    if (!c) {
      const S = steps(z, z.player, RUN.from + 18), far = S.cells.filter(([x, y]) => S.d.get(cellOf(z, x, y)) >= RUN.from), at = far[Math.floor(Math.random() * far.length)] || S.cells[S.cells.length - 1];
      c = person(z, { x: at[0], y: at[1] }); fx.bits(z, c.x, c.y, { n: 22, glyphs: '♣,\'', colors: ['#6ac07a', '#4a9a5a'], speed: 24, life: 0.7, up: 5 });
    }
    c.solid = false; walk = { z, c, t: z.t, look: -1, call: 0, mv: 0 }; W.log('Clement Box, the gardener, is hurrying across the court to you.', 'c-ff'); console.log('[court] Clement comes over');
  }
  function oneStep(z, c, S) {   // one cell nearer; how much of his speed it used
    const left = (x, y) => { const n = S.d.get(cellOf(z, x, y)); return n == null ? 1e9 : n; }, here = left(c.x, c.y), better = WAYS.filter(([a, b]) => left(c.x + a, c.y + b) < here);
    if (!better.length) return Infinity; const [a, b] = better[Math.floor(z.t * 8) % better.length]; c.x += a; c.y += b; return b ? W.CELL_ASPECT : 1;
  }
  let calm = 0, walk = null;
  G.on('frame', (dt) => {
    const z = W.zone; if (walk && walk.z !== z) walk = null;
    if (!walk) { if (!wants(z)) calm = 0; else if (quiet(z) && (calm += dt) >= (data().told && !TWL.firstParcel() ? RUN.again : RUN.wait)) { calm = 0; setOff(z); } return; }
    const { c } = walk, p = z.player; if (z.fight || z.dying) { c.solid = true; walk = null; return; }
    if (z.t > walk.call) { walk.call = z.t + 0.9; z.float(c.x, c.y - 5, '!', '#ffe08a', 0.8); }
    if (Math.hypot(c.x - p.x, (c.y - p.y) * W.CELL_ASPECT) < RUN.near || z.t - walk.t > RUN.most) { if (quiet(z)) { c.solid = true; walk = null; RFX.stepAside(z); talk(); } return; }
    if (z.t > walk.look) { walk.look = z.t + 0.3; walk.S = steps(z, p, RUN.r); }
    for (walk.mv += dt * RUN.cells; walk.mv >= 1;) walk.mv -= oneStep(z, c, walk.S); if (walk.mv < -9) walk.mv = 0;
  });
  // What the side panel says about it (longlog-news.js): the three steps to the next fight, ticked off, in the court; and in the long log the one that's done there
  TWL.nagaJob = (z) => {
    if (z && G.rematch.called('naga')) return z.id === 'tw_log' || z.id === 'tw_maze' ? { head: 'the naga is back', text: 'Go to the naga\'s court.' } : null;   // called, and then you left
    if (!z || !G.flag('twnagaDead') || z.fight || !data().told) return null; const whole = !!data().whole, lure = G.has('naglure'), first = TWL.firstParcel(), OK = '#8ab17d', row = (done, t) => ({ t: (done ? '✓ ' : '- ') + t, c: done ? OK : undefined });
    if (z.id === 'tw_log') return whole && !lure ? { head: 'fight the naga again', text: first ? 'Clement has a free parcel for you, in the naga\'s court.' : 'Buy the parcel for the naga from Aunt Tansy.' } : null; if (z.id !== 'tw_court') return null;
    return { head: 'fight the naga again', text: lure ? 'Put the parcel in the stone dish.' : first ? 'Get the free first parcel from Clement.' : whole ? 'Buy a parcel from Aunt Tansy in the long log.' : 'Pay Clement to mend his garden.',
      more: [['', [...JOBS.map((j) => row(mended()[j.id] || whole, j.label)), row(lure, 'Aunt Tansy\'s parcel' + (first || !whole ? ' (the first is free)' : '')), row(false, 'the stone dish')]]] };
  };
  // and the same arrow as over the thing that brings any other boss back (RL.arrowOver, realm/rails.js): over Clement, and then over the dish
  G.on('zone', () => { const z = W.zone; if (z && z.id === 'tw_court') fx.add(z, { life: 1e9, layer: 'air', draw(pen) { const j = !walk && TWL.nagaJob(z), e = j && z.find(!data().whole || TWL.firstParcel() ? 'tw_clement' : G.has('naglure') ? 'tw_dish' : ''); if (e) G.realm.arrowOver(z, pen, e); } }); });
  TWL.nagaNews = () => (G.rematch.called('naga') ? 'the naga is back' : G.flag('twnagaDead') && data().told && !data().whole ? 'mend the court' : null);   // on the map, under the maze

  // ---------------------------------------------------------------- the dish, and what comes for what you put in it
  function dish(z) {
    z.spawn({ kind: 'thing', id: 'tw_dish', x: DISH.x, y: DISH.y, solid: true, name: 'a stone dish', glyph: 'U', color: '#b8b0a0', sprite: ['\\_____/'], spriteAnchor: { x: 3, y: 0 }, footprint: true, verb: () => (data().whole && G.has('naglure') && !G.rematch.called('naga') ? 'put the parcel in it' : null), desc: 'A stone dish as wide as a cartwheel, with the rim worn down on the side that faces the wall.',
      onBump() {
        if (z.busyT > z.t) return; if (!data().whole || !G.has('naglure')) { W.logOnce(data().whole ? 'dish:whole' : 'dish', data().whole ? 'The dish has been licked clean. Clement always put one of Tansy\'s parcels in it.' : !G.has('naglure') ? 'The dish has been licked clean.' : 'The dish has been licked clean. The parcel stops humming when you hold it over the dish. The garden round it still needs mending.', 'muted'); return; }
        G.ui.dialog([{ who: '', text: 'The parcel hums louder when you hold it near the dish. If you put it in, the naga will come back for another fight.' }], [{ label: 'put it in the dish', fn: () => call(z) }, { label: 'not yet', esc: true, fn: () => {} }]);
      } });
  }
  function call(z) {
    if (!data().whole || G.rematch.called('naga') || !G.take('naglure', 1)) return false; G.rematch.call('naga'); fresh(z);
    const c = z.find('tw_clement'); if (c) { fx.bits(z, c.x, c.y, { n: 14, glyphs: '.,\'', colors: ['#a8a0b8'], speed: 26, life: 0.5, up: 3 }); z.remove(c); W.log('Clement is already on the other side of the wall.', 'c-acc'); }
    for (let i = 0; i < 5; i++) RFX.later(z, 0.2 + i * 0.5, () => { fx.wave(z, DISH.x, DISH.y, { r: 14 + i * 9, t: 0.7, glyphs: '·°', color: '#8ab0ff' }); z.float(DISH.x, DISH.y - 1, i % 2 ? 'light' : 'twi', '#c0c8ff', 0.8); });
    RFX.later(z, 2.7, () => { fx.shake(z, 4, 0.5); W.log('The naga comes in over the wall, and it takes a long time because there\'s so much of it.', 'c-bad'); round(z, NG.comeOver(z, DISH)); FX.chips(z, MID.x + 46, 2, 30); }); return true;
  }
  // a fight starts from a whole garden, whatever the last one did to it (it has grown back since you were last in)
  function fresh(z) { z.how = { t: z.t, lost: 0, ate: 0 }; }
  TWL.lureEaten = (z) => { const q = z.find('tw_dish'); if (q) z.remove(q); fx.bits(z, DISH.x, DISH.y, { n: 40, glyphs: '•°*·', colors: ['#8ab0ff', '#e890c8', '#c8c0b0'], speed: 34, life: 0.9, up: 8 }); fx.shake(z, 5, 0.3); W.log('The naga eats the parcel, the dish and one of the flagstones, and then it looks up.', 'c-bad'); };
  // what a round is called and looks like: the crest goes from green to gold and then dark
  const CREST = ['#6ac08a', '#9ac86a', '#c8c858', '#e0b848', '#f0a040', '#f08048', '#e06060', '#c850a0', '#a070e0'];
  function round(z, e) { const n = z.def.courtRound ? z.def.courtRound() : G.rematch.wins('naga'); e.color = CREST[Math.min(CREST.length - 1, n)]; e._rgb = W.rgb(e.color); e.name = 'naga'; e.round = n; if (!z.how) fresh(z); e.can = new Set(); NG.moreColumns(z); G.rematch.setup('naga', e, z, n); if (z.def.courtHard) { const k = z.def.courtHard(); e.mul *= k; e.hp = e.maxHp = Math.round(e.maxHp * k); } NG.setArena(z, e); console.log('[court] round', n, 'x' + e.mul.toFixed(2), 'hp', e.hp); }
  TWL.nagaRound = (z, e) => { fresh(z); round(z, e); };
  G.on('playerHurt', (i) => { const z = W.zone; if (z && z.id === 'tw_court' && z.how) z.how.lost += i.amount; });
  G.on('item', (id, q) => { const z = W.zone, d = q < 0 && G.data.items[id]; if (d && d.use && z && z.id === 'tw_court' && z.how) z.how.ate++; });
  TWL.nagaBeaten = (z, e) => {   // from the naga's onDeath, in a rematch only
    const h = z.how || {}, how = { secs: Math.round(z.t - (h.t || z.t)), lost: Math.round(h.lost || 0), ate: h.ate || 0, weapon: G.state.equip.weapon, round: G.rematch.wins('naga') };
    NG.arenaWon(z); z.how = null; RFX.later(z, 4, () => { if (!z.find('tw_dish')) dish(z); if (data().againTold) person(z); RFX.stepAside(z); /* he and the dish are solid, and you may be standing there */ }); const many = (g) => (g.q > 1 ? g.q + ' ' + (G.item(g.id).plural || G.item(g.id).name) : G.item(g.id).name);
    G.rematch.win('naga', how, (got, wins) => {
      W.log('You\'ve beaten the naga again. That\'s ' + wins + ' times now.', 'c-good'); const left = got.filter((g) => !ONE.includes(g.id)).map(many), one = got.find((g) => ONE.includes(g.id));
      W.log('The naga leaves ' + left.slice(0, -1).join(', ') + (left.length > 1 ? ' and ' : '') + left[left.length - 1] + '.', 'c-acc'); if (one) W.log('There\'s something else among the scales: ' + G.item(one.id).name + '.', 'c-acc');
      W.log('You get ' + G.knobPct('nagaWin') + ' more fireflies from everything from now on. (' + G.rateMore('general', INCOME_KNOBS.nagaWin) + ')', 'c-good');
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
      if (Math.random() < NT.gold(n)) out.push({ id: 'nagagold', q: 1 });   // beside whatever else it left
      return out;
    } });
  G.registerFlow({ id: 'naga rematch', from: 'rematch', boss: 'naga', in: ['naglure'], out: ['nagascale', 'nagatooth', 'nagavenom', 'nagabigscale', 'nagagold'].concat(ONE) });
  // a naga beaten before it had teeth to leave: they turn up once, the next time you go anywhere (flag nagaTeeth; the first
  // win sets it too, twilight-naga.js)
  G.on('zone', () => { if (!G.flag('twnagaDead') || G.flag('nagaTeeth')) return; G.setFlag('nagaTeeth'); const q = NT.first.teeth + 2 * (G.rematch.wins('naga') - 1); G.give('nagatooth', q); W.log('There are ' + q + ' naga teeth in the bottom of your satchel, mixed up with the scales.', 'c-acc'); console.log('[court] teeth for the wins already had:', q); });
  function putStatue(z, k) { if (!G.take('nagastatue', 1)) return; data().statue = k; statue(z); W.log('You and Clement shuffle the stone naga into place, and he makes you turn it round twice.', 'c-acc'); }
  const SPOTS = [{ x: 22, y: MID.y - 8 }, { x: 186, y: MID.y - 8 }, { x: MID.x, y: 8 }, { x: MID.x, y: 71 }];
  function statue(z) { const k = data().statue; if (k == null || z.find('tw_stonenaga')) return; const at = SPOTS[k]; z.spawn({ kind: 'thing', id: 'tw_stonenaga', x: at.x, y: at.y, solid: true, name: 'a stone naga', glyph: '&', color: '#b8b4c8', sprite: ['  _^_    ', ' (o_o)   ', '  ) )__  ', ' (_(___) '], spriteAnchor: { x: 4, y: 2 }, footprint: true, verb: () => null, desc: 'A stone naga with its chin on its coils. The beetles like to sit on this one.' }); RFX.stepAside(z); }

  // ---------------------------------------------------------------- when nobody is asleep round the basin
  TWL.courtPeace = (z) => {
    const d = data(); z.how = null;
    dish(z);   // it was always there: Clement points at it before a stone has been put back
    if (d.whole) { for (const q of z.hedge) if (q.b) NG.loose(z, q.x + (q.w >> 1), q.y + (q.h >> 1), q, q.k); statue(z); G.discover('n_twcourtmended'); W.log('The court is a garden again, and Clement has left his mug on the rim of the basin.', 'muted'); }
    if (d.told || d.metHere || G.flag('twLogOpen')) person(z);
  };
  G.registerNote({ id: 'n_twcourtmended', cat: 'places', title: 'the court, mended', text: 'Clement\'s garden, with its hedges, its columns and its lamps back. The stone dish on the plaza is what the naga used to be fed from.' });
  TWL.courtWhole = () => !!data().whole;
  TWL.court = { mend: (id) => mend(W.zone, JOBS.find((j) => j.id === id)), call: () => call(W.zone), JOBS, data, DISH, ONE };
})();
