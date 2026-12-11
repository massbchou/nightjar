// The lantern works' evening round (docs/wiki/54-works-evening.md): the great hall's new things (the hatch, the pots,
// the cooling oven, the heat panel on the furnace, the door to the yard), the works yard, the lamp-houses and lanterns
// pushed into other zones (with placement asserts), the round book's pages, the dawn handler, the late arrival's grate,
// the evening lamp on the peak, and the round's ticking (live and while away) through the core's step.
// Rules: js/content/works-eve-core.js (WORKS_EVE_CORE); numbers: js/content/works-eve-tuning.js (WORKS_EVE_TUNING).
// State: G.state.works.eve (made by works.js's ws() deep fill). Logs use the '[works]' prefix.
// Other files of the round: js/content/works-under.js (the undercroft, builder U), js/content/works-sandcut.js (the sand
// cut and the spar face, builder S). They use G.works.eve (below) for state, the book and the lines' helpers.
(function () {
  const W = G.world, T = window.WORKS_EVE_TUNING, E = window.WORKS_EVE_CORE, C = window.WORKS_CORE;
  const fmt = G.fmt;
  const ws = G.works.state;
  // the round's state; only call it where the works exists (ws() makes stage 1's state on first use)
  const ev = () => E.ensure(ws());
  // the round is open once the great hall is lit (D15). Read without making state.
  const open = () => !!(G.state.works && G.state.works.rooms >= 4);
  const flags = () => ({ dawn: G.flag('dawn'), moleDead: G.flag('moleDead') });
  const day = () => !!(G.state.works && G.state.works.eve && G.state.works.eve.dawnSeen);
  const BYID = {}; for (const g of T.BOOK) BYID[g.id] = g;
  const btn = (label, ok, fn) => ({ label, cls: ok ? 'ffbtn' : 'cant', fn });
  const leave = (label) => ({ label: label || 'leave it', fn: () => {} });
  const n0 = (x) => Math.floor(x + 1e-9);
  const mins = (s) => Math.max(1, Math.ceil(s / 60));

  // Core actions take `inv` = {ff, iron} (the jar and the satchel's ironstone) and change it; this pays the difference.
  function act(fn) {
    const inv = { ff: G.state.fireflies, iron: G.qty('ironstone') };
    const r = fn(inv);
    if (r && r.ok) {
      const dff = G.state.fireflies - inv.ff; if (dff > 0) G.spend(dff);
      const di = G.qty('ironstone') - inv.iron; if (di > 0) G.take('ironstone', di);
    }
    return r;
  }
  // reasons the core gives (r.why) as lines for the player
  const WHY = {
    candles: 'There aren\'t enough candles on the works\' shelves.', cost: 'You can\'t pay for that yet.', iron: 'You need more ironstone.',
    full: 'There\'s no room for any more.', max: 'That\'s as many as there can be.', notYet: 'That isn\'t ready yet.',
    noOld: 'There are no old frames and panes left.', glassShort: 'There isn\'t enough glass of that kind on the yard shelves. A lantern takes 3.',
    fill: 'There are no sleepers of that kind on the yard shelves.', ff: 'You don\'t have the fireflies for it.',
    dayLoose: 'There aren\'t any loose fireflies to put in it. They\'ve all gone home.', lanterns: 'You haven\'t got the right lanterns made up.',
    noSilver: 'There\'s no silver sand to melt clear glass from. It comes from the shallows at the sand cut.',
    noFlint: 'Nobody here knows how to make flint glass yet.', cold: 'The furnace isn\'t lit.', parts: 'You haven\'t got any of the parts it still needs.',
    notOpen: 'Nobody has asked for that yet.', done: 'That\'s done already.', same: 'It\'s set that way already.',
  };
  const why = (r) => WHY[r && r.why] || 'That can\'t be done now.';

  // ---------------------------------------------------------------- the book
  const isDay = (g) => g.gate === 'day';
  // what the round book shows: entries that are offered now or done; day entries are hidden before dawn (D11)
  const shown = (w, g) => w.eve.book[g.id] || (!(isDay(g) && !day()) && E.open(w, g.id, flags()));
  // stage 1's order book has the NOW while it has an open order (blind playtest E1: one pinned NOW at a time); the
  // round's `furnace` entry is stage 1's last order, so the round points past it
  const stage1Now = () => (G.works.orderNow ? G.works.orderNow() : null);
  // the optional upgrades (cart, dredge, glazing) only take the NOW line when nothing on the main line is open,
  // or a player who skips the cart sees "Fit out Pell's sand cart" pinned all day (end-to-end run 2026-12-08)
  const OPTIONAL = { cart: 1, dredge: 1, glaze1: 1, glaze2: 1, glaze3: 1, glaze4: 1 };
  function current(w) {
    const s1 = !!stage1Now();
    const ok = (g) => g.kind !== 'mastery' && !w.eve.book[g.id] && !(s1 && g.id === 'furnace') && E.open(w, g.id, flags());
    return T.BOOK.find((g) => ok(g) && !OPTIONAL[g.id]) || T.BOOK.find(ok) || null;
  }
  // an entry's text as the book shows it: the furnace entry names the grate while there isn't one; spar says why it waits
  function entryText(w, g) {
    if (g.id === 'furnace' && !w.grate) return 'Fit a new grate in the furnace, then feed it until it lights.';
    return g.text;
  }
  const sparLater = (w, g) => g.id === 'spar' && !w.eve.book.spar && !E.storyOk(g, flags());
  function bookText() {
    const w = ws(); ev();
    const cur = current(w), mark = stage1Now() ? '> NEXT IN THE ROUND: ' : '> NOW: ';
    const row = (g) => (sparLater(w, g) ? '(later) ' + g.text + ' The way down is open once the Mole King is beaten, or by day.'
      : (w.eve.book[g.id] ? '(done) ' : g === cur ? mark : '- ') + entryText(w, g));
    const main = T.BOOK.filter((g) => g.kind !== 'mastery' && (shown(w, g) || sparLater(w, g))).map(row);
    const stamps = T.BOOK.filter((g) => g.kind === 'mastery' && shown(w, g)).map((g) => (w.eve.book[g.id] ? '(stamped) ' : '- ') + g.text);
    return 'THE EVENING ROUND\n\n' + main.join('\n') + (stamps.length ? '\n\nSTAMPS\n' + stamps.join('\n') : '');
  }
  G.works.eveBook = bookText;
  function tickBook() {
    const w = G.state.works;
    if (!w || !w.eve || w.rooms < 4) return [];
    const now = E.updateBook(w, flags());
    for (const id of now) {
      const g = BYID[id];
      console.log('[works] round book:', id, 'done at playTime', Math.round(G.state.playTime));
      if (id === 'dawn') continue;   // the dawn lines say it
      if (id === 'm_refit' && !w.eve.counts.refits) continue;   // a late arrival had nothing out at dawn: stamped quietly
      if (g.kind === 'mastery') G.ui.toast('A stamp in the round book: ' + g.text, 5000);
      else W.log('The round book: ' + g.text + ' Done.', 'c-ff');
    }
    if (now.length && W.zone && W.zone.id === 'works_yard') pin();
    return now;
  }
  // the current entry is the hint line in the yard, and in the works once stage 1's order book has nothing left
  function pin() {
    const z = W.zone; if (!z || !open()) return;
    if (!(z.id === 'works_yard' || (z.id === 'works' && G.state.works.done))) return;
    const o = stage1Now();   // in the works itself works.js pins stage 1's order; in the yard this pins the same one
    const t = o ? G.works.orderText(o) : (current(ws()) ? entryText(ws(), current(ws())) : null); if (!t) return;
    if (W.hintLine !== t) W.hint(t);
  }

  // ---------------------------------------------------------------- ticking: live and away (works.js calls afterStep)
  // `away` collects what happened during a time-away catch-up (chunks longer than a live tick) for one toast
  let away = { glass: 0, settled: 0, on: false };
  G.works.afterStep.push((w, dt, jar) => {
    if (!w.eve || w.rooms < 4) return;
    if (G.flag('dawn') && !w.eve.dawnSeen) eveDawn('step');   // a hall lit after dawn, while standing in it
    if (dt <= 1.5) spawnDue(W.zone);
    const cart0 = w.eve.cartT, sand0 = w.eve.yard.sand;
    const out = E.step(w, dt, jar);
    if (dt <= 1.5 && w.eve.cartT < cart0 && W.zone && /^works/.test(W.zone.id)) { const n = Math.round(w.eve.yard.sand - sand0); W.log('Pell\'s cart comes in from the cut and tips ' + (n > 0 ? n + ' dune sand onto the heap.' : 'its load by the heap, but the heap is full.'), 'muted'); }
    if (dt > 1.5) { away.on = true; away.glass += out.glass; away.settled += out.settled; }
    tickBook();
  });
  G.on('offline', (secs) => {
    if (!away.on) return;
    const a = away; away = { glass: 0, settled: 0, on: false };
    console.log('[works] evening round away', secs, 's: glass', Math.round(a.glass), 'jars settled', a.settled);
    if (a.glass >= 1 || a.settled) setTimeout(() => G.ui.toast('While you were away the works made ' + n0(a.glass) + ' glass' + (a.settled ? ' and settled ' + a.settled + ' ' + G.pl(a.settled, 'jar', 'jars') + ' of fireflies' : '') + '.', 6000), 1500);
  });

  // ---------------------------------------------------------------- dawn (spec 7.1): idempotent, on dawn, load and boot
  function eveDawn(why) {
    const w = G.state.works;
    if (!G.flag('dawn') || !w) return;
    const e = E.ensure(w);
    if (e.dawnSeen) return;
    const r = E.dawn(w);
    console.log('[works] dawn (' + why + '): loose lanterns back', r.back, 'sleeper lanterns staying', r.stay, w.done ? '' : '(the furnace is not lit: a late start)');
    e.told.dawnBack = Object.values(e.returned).reduce((a, n) => a + n, 0); e.told.dawnYard = r.back - e.told.dawnBack; e.told.dawnStay = r.stay;
    tickBook();
  }
  G.on('dawn', () => eveDawn('dawn'));
  G.on('load', () => eveDawn('load'));
  G.on('boot', () => eveDawn('boot'));
  function dawnLines() {
    const w = G.state.works;
    if (!w || w.rooms < 4 || !w.eve || !w.eve.dawnSeen || w.eve.dawnTold) return;
    if (!G.sky.sunUp()) return;   // told by day only (js/content/sky.js); stays untold until a morning
    const e = w.eve; e.dawnTold = true;
    W.log(e.glazed ? 'The works is full of sun. It\'s coming in through the windows you glazed, and the furnace is drawing better for it.' : 'The sun is coming in round the edges of the boarded windows.', 'c-ff');
    if (e.told.dawnBack) W.log('The lanterns you hung last night are stacked by the yard gate, and every one of them is empty. The loose fireflies went home.');
    if (e.told.dawnYard) W.log('The lanterns of loose fireflies you left in the yard are empty. The loose fireflies went home.');
    if (e.told.dawnStay) W.log('The lanterns you filled from the vaults are still hanging where you put them.');
    console.log('[works] dawn lines shown');
  }

  // ---------------------------------------------------------------- the great hall
  const WZ = G.data.zones.works;
  WZ.entries.hatch = { x: 83, y: 17 };   // up the stair from the undercroft
  WZ.entries.yard = { x: 96, y: 15 };    // back in from the yard
  const POTS = [[75, 4], [79, 4], [75, 16], [79, 16]];
  const POT_COLOR = { plain: '#9ab89a', clear: '#bfe0f0', flint: '#f0f0f0' };
  const lit = () => !!(G.state.works && G.state.works.done);

  function hatchDesc() { return ev().hatch ? 'Stone steps going down under the great hall.' : 'A wooden hatch set into the flagstones and sealed all round with a thick ring of wax. The wax is stamped O.F.'; }
  function hatchStep(e, z) {
    const w = ws(), v = ev();
    if (v.hatch) {
      const d = G.data.zones.works_under, at = d && d.entries && d.entries.stair;
      if (!at) { console.error('[works] the undercroft zone (works_under, js/content/works-under.js) is not loaded'); return W.logOnce('eve:under', 'The steps go down into the dark.', 'muted'); }
      E.descend(w); tickBook();
      return W.goto('works_under', at.x, at.y);
    }
    const have = Math.floor(w.store.candles);
    G.ui.say('a hatch in the floor', hatchDesc() + (have < T.HATCH_CANDLES ? '\n\nYou\'d need ' + T.HATCH_CANDLES + ' candles to melt that much wax. The shelves have ' + have + '.' : ''), [
      btn('melt the seal (' + T.HATCH_CANDLES + ' candles)', have >= T.HATCH_CANDLES, () => {
        const r = E.meltSeal(ws());
        if (!r.ok) return W.log(r.why === 'candles' ? 'You\'d need ' + T.HATCH_CANDLES + ' candles to melt that much wax. The shelves have ' + Math.floor(ws().store.candles) + '.' : why(r), 'muted');
        console.log('[works] the hatch seal melted; candles left', Math.floor(ws().store.candles));
        W.log('You stand candles round the hatch and let them burn down. The wax runs off into the cracks between the flagstones, and the hatch lifts.', 'c-ff');
        refreshHall(z);
      }), leave()]);
  }
  G.registerEntityKind('eve_hatch', {
    layer: 2, remember: true, verb: () => (ev().hatch ? 'go down' : 'look at'),
    defaults: { solid: false, glyph: '▣', color: '#a08050', name: 'a hatch in the floor' },
    init(e) { refreshHatch(e); },
    onStep(e, z) { hatchStep(e, z); },
  });
  function refreshHatch(e) { const o = ev().hatch; e.glyph = o ? '▼' : '▣'; e.color = o ? '#8a7a60' : '#c8a050'; e.desc = hatchDesc(); e._rgb = W.rgb(e.color); }

  // pots: four squares by the furnace; the first two are there once the furnace is lit, the others are bought
  function potName(i) {
    const p = ev().pots[i];
    if (!p) return 'an empty pot square';
    if (!p.kind) return 'an empty pot';
    return 'a pot of ' + p.kind + ' glass (' + n0(p.made) + ' of ' + T.BATCH + ')';
  }
  function potLine(w, p) {
    const e = w.eve;
    if (!p.kind) return 'A fireclay pot by the furnace, empty. It can be set to melt plain, clear or flint glass.';
    const src = { plain: 'It melts broken glass while the yard has any, then dune sand, 2 to a glass. It never takes silver sand.', clear: 'It melts silver sand, 2 to a glass.', flint: 'It melts 2 silver sand and 1 spar to a glass.' }[p.kind];
    let state;
    if (p.warm > 0) state = 'It\'s coming up to heat for the new kind: ' + Math.ceil(p.warm) + ' seconds to go.';
    else if (p.made >= T.BATCH - 1e-9) state = 'The batch is done and waiting for room in the cooling oven.';
    else if (!E.input(w, p.kind)) state = 'There\'s nothing on the yard shelves for it to melt.';
    else state = 'It has ' + n0(p.made) + ' of ' + T.BATCH + ' glass in this batch' + (e.heatRatio < 1 - 1e-6 ? ', and it\'s running at ' + Math.round(e.heatRatio * 100) + '% because the furnace is short of heat.' : '.');
    return 'A pot of ' + p.kind + ' glass. ' + src + ' ' + state;
  }
  function potBump(e, z) {
    const w = ws(), v = ev(), i = e.pot, p = v.pots[i];
    if (!lit()) return W.logOnce('eve:pot', 'An empty pot square, chalked out next to the furnace. It needs the furnace lit.', 'muted');
    if (!p) {
      const c = T.POTS.buy;
      if (i !== v.pots.length) return W.logOnce('eve:potsq', 'An empty pot square, chalked out next to the furnace. Fill the square nearer the furnace first.', 'muted');
      return G.ui.say('an empty pot square', 'An empty pot square, chalked out next to the furnace. A pot costs ' + c.plain + ' plain glass and ' + fmt(c.ff) + ' fireflies.', [
        btn('have a pot made (' + c.plain + ' plain glass, ' + fmt(c.ff) + ' fireflies)', v.yard.plain >= c.plain && G.canAfford(c.ff), () => {
          const r = act((inv) => E.buyPot(ws(), inv)); if (!r.ok) return W.log(why(r), 'muted');
          console.log('[works] bought pot', ws().eve.pots.length);
          W.log('A new fireclay pot goes into the square by the furnace.', 'c-acc'); refreshHall(z);
        }), leave()]);
    }
    const kinds = [['plain', true], ['clear', v.found.silver], ['flint', !!v.orders.wen1]];
    const choices = kinds.filter(([k, ok]) => ok && p.kind !== k).map(([k]) => btn('melt ' + k + ' glass' + (p.kind && (p.made > 1e-9) ? ' (the batch in it is lost)' : ''), true, () => {
      const r = E.setPot(ws(), i, k); if (!r.ok) return W.log(why(r), 'muted');
      console.log('[works] pot', i + 1, 'set to', k);
      W.log('You set the pot for ' + k + ' glass. It takes a minute to come up to heat.', 'c-acc'); refreshHall(z);
    }));
    if (p.kind) choices.push({ label: 'let it go cold' + (p.made > 1e-9 ? ' (the batch in it is lost)' : ''), fn: () => { if (E.setPot(ws(), i, null).ok) { console.log('[works] pot', i + 1, 'cold'); W.log('You let the pot go cold.', 'muted'); refreshHall(z); } } });
    choices.push(leave());
    G.ui.say(potName(i), potLine(w, p), choices);
  }
  function refreshPot(e) {
    const v = ev(), p = v.pots[e.pot];
    e.name = potName(e.pot);
    e.glyph = p ? '◘' : '□'; e.color = p && p.kind ? POT_COLOR[p.kind] : p ? '#7a7466' : '#4a463e';
    e.desc = !p ? 'An empty pot square, chalked out next to the furnace. A pot costs ' + T.POTS.buy.plain + ' plain glass and ' + fmt(T.POTS.buy.ff) + ' fireflies.' : potLine(ws(), p);
    e._rgb = W.rgb(e.color);
  }
  G.registerEntityKind('eve_pot', {
    layer: 2, remember: true, verb: () => 'look at',
    defaults: { solid: true, glyph: '□', color: '#4a463e', name: 'an empty pot square' },
    init(e) { refreshPot(e); },
    onTick(e, dt) { if ((e._t = (e._t || 0) + dt) > 0.5) { e._t = 0; refreshPot(e); } },
    onBump(e, z) { potBump(e, z); },
  });

  // the cooling oven ("lehr" in code only)
  function lehrText() {
    const v = ev(), L = v.lehr;
    const rows = [];
    for (let k = 0; k < L.slots; k++) {
      const b = L.busy[k];
      rows.push('Slot ' + (k + 1) + ': ' + (!b ? 'empty' : b.n + ' ' + b.kind + ' glass, ' + (b.held ? 'cool, and waiting for room on the yard shelf' : mins(b.t) + ' ' + G.pl(mins(b.t), 'minute', 'minutes') + ' to go')));
    }
    return 'A long brick oven where new glass cools slowly, so it doesn\'t crack. A batch takes ' + T.LEHR.cool / 60 + ' minutes, and then it goes out to the yard shelves.\n\n' + rows.join('\n');
  }
  G.registerEntityKind('eve_lehr', {
    layer: 2, remember: true, verb: () => 'look at',
    defaults: { solid: true, glyph: '▄', color: '#8a5a3a', name: 'the cooling oven', sprite: ['▄▄▄', '█▒█'], spriteAnchor: { x: 1, y: 0 }, footprint: true },
    init(e) { e.desc = lehrText(); },
    onTick(e, dt) {
      if ((e._t = (e._t || 0) + dt) < 0.5) return; e._t = 0;
      const on = ev().lehr.busy.length > 0;
      if (on !== !!e.light) { e.light = on ? W.light({ radius: 2, color: '#ff9a4a', intensity: 0.5, flicker: 0.1 }) : null; }
      e.desc = lehrText();
    },
    spriteColor: (ch) => (ch === '▒' ? (G.state.works && G.state.works.eve && G.state.works.eve.lehr.busy.length ? '#ff9a4a' : '#3a2a22') : null),
    onBump(e, z) {
      const v = ev(), c = E.slotCost(ws());
      const choices = v.lehr.slots < T.LEHR.max ? [btn('add a slot (' + c.plain + ' plain glass, ' + fmt(c.ff) + ' fireflies)', v.yard.plain >= c.plain && G.canAfford(c.ff), () => {
        const r = act((inv) => E.addSlot(ws(), inv)); if (!r.ok) return W.log(why(r), 'muted');
        console.log('[works] cooling oven slots', ws().eve.lehr.slots);
        W.log('The oven gets another slot, bricked in with glass from the yard.', 'c-acc');
      })] : [];
      G.ui.say('the cooling oven', lehrText(), choices.concat([leave()]));
    },
  });

  // the heat panel and the late grate, on stage 1's furnace (its own bump is kept until this round has something to say)
  const BURN_NAME = { candles: 'candles first', wax: 'wax first', waxOnly: 'wax only' };
  function heatLine() {
    const w = ws(), v = ev(), d = E.demand(w), r = v.heatRatio, sun = E.sun(w);
    const per = Math.round(T.HEAT.CANDLE * E.mult(w));
    const got = Math.min(d.total, d.total * r);
    const state = v.bound === 'cap' ? 'Short at the cap.' : v.bound === 'fuel' ? 'Short of fuel.' : 'Enough.';
    return 'Heat ' + (Math.round(got * 10) / 10) + ' a second of ' + (Math.round(d.total * 10) / 10) + ' wanted (pots ' + (Math.round(d.pots * 10) / 10) + ', cooling oven ' + d.lehr + ', warm vault ' + d.warm + ').'
      + (sun ? ' The sun gives ' + sun + ' of it.' : '') + ' Fuel: ' + BURN_NAME[v.burn] + ', ' + per + ' a candle with the dampers as they are. ' + state + ' Everything runs at ' + Math.round((d.total ? r : 1) * 100) + '%.';
  }
  const fur = WZ.entities.find((x) => x.id === 'furnace');
  const furnaceBump0 = fur.onBump;
  fur.onBump = (e, z) => {
    const w = ws();
    if (w.rooms >= 4 && !w.grate && day()) return lateGrate(e, z);
    if (!(w.rooms >= 4 && w.done)) return furnaceBump0(e, z);
    const v = ev();
    G.ui.say('the furnace', 'The furnace is roaring. It\'s hot enough in here now to melt sand.\n\n' + heatLine(), [
      ...T.BURN.filter((b) => b !== v.burn).map((b) => ({ label: 'burn ' + BURN_NAME[b], fn: () => {
        if (!E.setBurn(ws(), b).ok) return;
        console.log('[works] burn setting', b);
        W.log(b === 'candles' ? 'You tell the furnace to have candles first, and wax only when the candles run out.' : b === 'wax' ? 'You tell the furnace to have the wax first, and candles only when the wax runs out.' : 'You tell the furnace to have wax only. The candles stay on the shelf.', 'muted');
      } })), leave()]);
  };
  // REVISION-1 item 10: by day there is nothing left to drop ironstone, so the yard's old iron will fit the grate
  function lateGrate(e, z) {
    const v = ev(), F = G.works.tuning.FURNACE;
    const bag = G.qty('ironstone'), old = n0(v.yard.iron), need = T.GRATE_IRON;
    G.ui.say('the furnace', 'A furnace the size of a cottage. The grate inside has rusted through, so anything you put in would fall straight out the bottom. A new one would take ' + need + ' lumps of iron: ironstone from your satchel, or the works\' old iron from the yard. You have ' + bag + ' ironstone, and the yard has ' + old + ' old iron.' + (v.stockTaken ? '' : ' The works must have kept old iron somewhere. Try under the hatch in the floor.'), [
      btn('fit a new grate (' + need + ' iron: you have ' + bag + ' ironstone and ' + old + ' old iron)', bag + old >= need, () => {
        const r = act((inv) => E.fitGrateMix(ws(), inv, flags()));
        if (!r.ok) return W.log(r.why === 'iron' ? 'It takes ' + need + ' lumps, and you have ' + G.qty('ironstone') + ' ironstone and ' + n0(ev().yard.iron) + ' old iron.' : why(r), 'muted');
        console.log('[works] grate fitted by day (old iron first, then the satchel); satchel', G.qty('ironstone'), 'old iron left', ev().yard.iron);
        W.log('You hammer the iron into bars and lay them across the bottom of the furnace. It will hold a fire.', 'c-acc');
      }), leave()]);
  }

  // The engine checks an entity's `when` only on zone entry. Things that become due while you stand in the works or
  // the yard (the pots and cooling oven when the furnace lights, the hatch and yard door when the hall is lit) are
  // spawned here, once a tick (code review, 2026-12-08: they used to appear only after leaving and coming back).
  function spawnDue(z) {
    if (!z || (z.id !== 'works' && z.id !== 'works_yard')) return;
    let n = 0;
    const shut = open() && z.find('eve_yarddoor_shut'); if (shut) { z.remove(shut); n++; }
    for (const spec of G.data.zones[z.id].entities) {
      if (!spec.id || typeof spec.when !== 'function' || z.find(spec.id) || !spec.when(z)) continue;
      if (z.spawn(spec, true)) { n++; console.log('[works] now here:', spec.id, 'in', z.id); }
    }
    if (n) { if (z.id === 'works') refreshHall(z); z.invalidate(); }
  }
  function refreshHall(z) {
    if (!z || z.id !== 'works') return;
    for (const e of z.entities) { if (e.kind === 'eve_pot') refreshPot(e); else if (e.kind === 'eve_hatch') refreshHatch(e); }
    z.invalidate();
  }
  WZ.entities.push(
    { kind: 'eve_hatch', id: 'eve_hatch', x: 82, y: 17, when: open },
    ...POTS.map(([x, y], i) => ({ kind: 'eve_pot', id: 'eve_pot' + (i + 1), pot: i, x, y, when: () => open() && lit() })),
    { kind: 'eve_lehr', id: 'eve_lehr', x: 93, y: 15, when: () => open() && lit() },
    // Until the great hall is lit the yard door is shut: bumping it says so (a playtester took it for the way out).
    // spawnDue swaps it for the real exit below once the hall is lit.
    { kind: 'thing', id: 'eve_yarddoor_shut', x: 97, y: 15, glyph: '+', color: '#8a6440', name: 'the yard door', desc: 'A door out to the yard behind the works. It\'s bolted.', verb: 'try',
      when: () => !open(), onBump: () => W.log('The yard door is bolted on the other side. It will open once the great hall is lit. The way back to the village is the door in the front room.', 'muted') },
    { kind: 'exit', id: 'eve_yarddoor', x: 97, y: 15, glyph: '+', color: '#b07a40', name: 'the yard door', desc: 'A door out to the works yard.', to: 'works_yard', at: 'west', when: open },
  );

  // ---------------------------------------------------------------- the works yard (works_yard)
  const YW = 40, YH = 18;
  const YMAP = (() => { const K = G.mapkit.grid(YW, YH, '#', 11); K.rect(1, 1, YW - 2, YH - 2, '_'); K.set(0, 9, '+'); return K.rows(); })();
  const KIND_NAME = { plain: 'plain', clear: 'clear' };
  function lanternWord(l, n = 1) {
    const one = n === 1;
    return (l.old ? (one ? 'an old storm lantern' : n + ' old storm lanterns') : (one ? 'a ' : n + ' ') + KIND_NAME[l.glass] + ' glass ' + (one ? 'lantern' : 'lanterns'))
      + (l.fill === 'loose' ? ' of loose fireflies' : ' with ' + l.fill + ' sleepers');
  }
  function lanternList(v) {
    if (!v.yard.lanterns.length) return 'No lanterns are made up.';
    const c = {}; for (const l of v.yard.lanterns) { const k = lanternWord(l); c[k] = c[k] || { l, n: 0 }; c[k].n++; }
    return 'Lanterns made up: ' + Object.values(c).map(({ l, n }) => lanternWord(l, n)).join(', ') + '.';
  }
  function shelvesText() {
    const v = ev(), y = v.yard, Y = T.YARD;
    return 'Sand: ' + n0(y.sand) + ' of ' + Y.sand + ' dune sand, ' + n0(y.silver) + ' of ' + Y.silver + ' silver sand'
      + '\nGlass: ' + n0(y.broken) + ' broken, ' + n0(y.plain) + ' plain, ' + n0(y.clear) + ' clear, ' + n0(y.flint) + ' flint (' + Y.plain + ' of each at most)'
      + '\nSpar: ' + n0(y.spar) + ' of ' + Y.spar
      + '\nSleepers: ' + y.white + ' white, ' + y.blue + ' blue, ' + y.gold + ' gold (' + Y.white + ' of each at most)'
      + '\nOld stock: ' + y.frames + ' lantern frames, ' + y.panes + ' panes, ' + y.oldJars + ' old jars'
      + '\nOld iron: ' + n0(y.iron) + ' of ' + Y.iron + ' (the works\' own, kept in the yard; works jobs that take ironstone use it first, then your satchel\'s)'
      + '\n\n' + lanternList(v) + ' The yard holds ' + Y.lanterns + '.';
  }
  // what you carry from the sand cut and the mine goes onto the shelves as soon as you're in the yard
  function unload() {
    const v = ev(), c0 = { ...v.carry };
    if (!(c0.sand + c0.silver + c0.spar > 0)) return;
    E.unload(ws());
    const put = ['sand', 'silver', 'spar'].map((g) => [g, n0(c0[g] - v.carry[g])]).filter(([, n]) => n > 0);
    if (!put.length) return W.logOnce('eve:yardfull', 'The yard shelves are full, so you keep what you\'re carrying.', 'muted');
    console.log('[works] unloaded at the yard', JSON.stringify(put), 'still carrying', JSON.stringify(v.carry));
    W.log('You tip out ' + put.map(([g, n]) => n + ' ' + (g === 'sand' ? 'dune sand' : g === 'silver' ? 'silver sand' : 'spar')).join(' and ') + ' onto the yard shelves.' + (v.carry.sand + v.carry.silver + v.carry.spar > 0 ? ' The rest won\'t fit.' : ''), 'c-acc');
    tickBook();
  }

  // the lantern table: pick the glass, then the fill. Each click makes one lantern (the core re-checks everything).
  function tableBump(z) {
    const v = ev(), y = v.yard;
    const back = (k) => (y.back[k] ? ' or one that came back' : '');
    const glass = [
      ['old', 'an old storm lantern (1 frame, ' + T.OLD.panes + ' panes, ' + T.OLD.candles + ' candles)', y.frames >= 1 && y.panes >= T.OLD.panes, y.frames > 0],
      ['plain', 'a plain glass lantern (' + T.LANTERN.glass + ' plain glass' + back('plain') + ')', y.back.plain > 0 || y.plain >= T.LANTERN.glass, true],
      ['clear', 'a clear glass lantern (' + T.LANTERN.glass + ' clear glass' + back('clear') + ')', y.back.clear > 0 || y.clear >= T.LANTERN.glass, true],
    ].filter((g) => g[3]);
    G.ui.say('the lantern table', 'A bench with a vice, a box of wicks and a pot of putty for the panes. ' + lanternList(v) + ' The yard holds ' + T.YARD.lanterns + '.'
      + (y.frames ? '\n\nThe old frames take the salvage panes, which are as good as clear glass.' : ''), [
      ...glass.map(([g, label, ok]) => btn('make ' + label, ok, () => fillDialog(z, g))), leave()]);
  }
  function fillDialog(z, g) {
    const v = ev(), y = v.yard, d = day();
    const fills = [];
    if (!d) fills.push(['loose', 'fill it with ' + T.LANTERN.loose + ' loose fireflies', G.canAfford(T.LANTERN.loose)]);
    for (const k of ['white', 'blue', 'gold']) if (y[k] >= 1 || d) fills.push([k, 'fill it with a jar of ' + k + ' sleepers (' + y[k] + ' on the shelf)', y[k] >= 1]);
    G.ui.say('the lantern table', d ? 'There aren\'t any loose fireflies to put in it. They\'ve all gone home. It needs a jar of sleepers.' : 'Loose fireflies go home in the morning. A jar of sleepers stays lit.', [
      ...fills.map(([f, label, ok]) => btn(label, ok, () => {
        const r = act((inv) => E.makeLantern(ws(), g, f, inv));
        if (!r.ok) return W.log(why(r), 'muted');
        const l = ws().eve.yard.lanterns[ws().eve.yard.lanterns.length - 1];
        console.log('[works] made a lantern', g, f, '; the yard has', ws().eve.yard.lanterns.length);
        W.log('You make ' + lanternWord(l) + '.', 'c-acc');
        fillDialog(z, g);   // again, so a whole order can be made in a row
      })), leave('that will do')]);
  }

  // the return rack: refit the lanterns that came back at dawn and send them out again from the yard (D8: no walk)
  const SITE_WHO = { dree: 'Dree', hester: 'Hester', wen: 'Old Wen', mayor: 'the mayor' };
  const REFIT_LINE = {
    dree: (n) => 'Dree rows ' + n + ' silver sand over from the cut for the lantern.',
    hester: (n) => 'Hester leaves ' + (n === 1 ? 'a lump' : n + ' lumps') + ' of iron by the yard gate for the lantern. It goes on the works\' old iron pile.',
    wen: (n) => 'Old Wen sends down ' + (n === 1 ? 'a lump' : n + ' lumps') + ' of the spar she used to keep her charts flat.',
  };
  function rackText() {
    const v = ev();
    const waiting = Object.keys(T.REFIT).filter((s) => v.returned[s] > 0);
    if (!day()) return 'A rack by the gate for lanterns that come back. It\'s empty.';
    if (!waiting.length) return 'A rack by the gate for lanterns that come back. Everything that came back has gone out again.';
    return 'Lanterns that came back empty at dawn: ' + waiting.map((s) => v.returned[s] + ' of ' + SITE_WHO[s] + '\'s').join(', ') + '. Refit one with its customer\'s sleepers (blue for Dree, white for Hester and Old Wen) and it goes straight back out, and the customer pays for it.';
  }
  function rackBump(z) {
    const v = ev();
    const choices = day() ? Object.keys(T.REFIT).filter((s) => v.returned[s] > 0).map((s) => {
      const R = T.REFIT[s];
      return btn('refit one for ' + SITE_WHO[s] + ' with ' + R.kind + ' sleepers and send it out', v.yard[R.kind] >= 1, () => refit(z, s));
    }) : [];
    G.ui.say('the return rack', rackText(), choices.concat([leave()]));
  }
  function refit(z, site) {
    const w = ws(), v = ev(), R = T.REFIT[site];
    if (!(v.returned[site] > 0)) return;
    // the empty lantern off the rack: Dree's float lamps can be plain, Hester's and Wen's are clear
    const g = site === 'dree' ? (v.yard.back.plain > 0 || (v.yard.back.clear < 1 && v.yard.plain >= T.LANTERN.glass) ? 'plain' : 'clear') : 'clear';
    let l = v.yard.lanterns.find((x) => x.fill === R.kind && (site === 'dree' || x.glass === 'clear'));
    if (!l) { const m = act((inv) => E.makeLantern(w, g, R.kind, inv)); if (!m.ok) return W.log(why(m), 'muted'); }
    const r = act((inv) => E.refit(w, site, inv));
    if (!r.ok) return W.log(why(r), 'muted');
    const n = Object.values(r.got)[0] || 0;
    console.log('[works] refit for', site, 'paid', JSON.stringify(r.got), '; still to refit', JSON.stringify(v.returned));
    W.log('You refit the lantern with ' + R.kind + ' sleepers and send it back out. ' + (n > 0 ? REFIT_LINE[site](n) : SITE_WHO[site].replace(/^./, (c) => c.toUpperCase()) + ' sends something for it, but the yard has no room left to put it.'), 'c-ff');
    tickBook(); rackBump(z);
  }

  // Pell's cart (after `sand` and `firstmelt`; Pell must be at the works)
  // when the next cart load is due, counted from the start of this trip (blind playtest E8: a ceiling made the time
  // jump from "2 minutes" to "4 minutes" as one load came in and the next trip started)
  function cartEta(v) {
    const left = Math.max(0, T.CART.trip - v.cartT);
    const when = left < 45 ? 'any moment now' : left < 90 ? 'in about a minute' : 'in about ' + Math.round(left / 60) + ' minutes';
    return 'The next load of ' + T.CART.load + ' dune sand is due ' + when + '.';
  }
  function cartBump(z) {
    const w = ws(), v = ev();
    if (!v.cart) {
      const desc = 'A cart with the wheels off, propped up on bricks. The sides are full of holes where the panes used to be.';
      if (!(v.found.sandcut && v.book.firstmelt && w.pell)) return G.ui.say('a cart', desc);
      return G.ui.dialog([{ who: '', text: desc }, { who: 'Pell', text: 'There\'s a cart in the yard with the wheels off. If you glaze the sides for me so the sand doesn\'t blow out, I\'ll fetch sand from the banks at the cut. Not the silver stuff, that\'s under water. The cart lamp burns 5 candles a trip, and while I\'m out with the cart I\'m not at the benches, so you\'d have to load them yourself.' }], [
        btn('fit out the cart (' + T.CART.plain + ' plain glass, ' + fmt(T.CART.ff) + ' fireflies)', v.yard.plain >= T.CART.plain && G.canAfford(T.CART.ff), () => {
          const r = act((inv) => E.fitCart(ws(), inv)); if (!r.ok) return W.log(why(r), 'muted');
          console.log('[works] cart fitted out');
          W.log('You glaze the cart\'s sides and Pell puts the wheels back on. It\'s ready when she is.', 'c-ff'); tickBook();
        }), leave()]);
    }
    const out = v.pell === 'cart';
    const status = !out ? 'Pell is on the benches. The cart is ready when you want her to take it out.'
      : w.store.candles < T.CART.candles && v.cartT >= T.CART.trip - 1e-9 ? 'Pell is waiting for candles: the cart lamp takes ' + T.CART.candles + ' a trip.'
        : 'Pell is out at the cut with the cart. ' + cartEta(v) + ' Each trip takes ' + T.CART.trip / 60 + ' minutes. Load the benches yourself while she\'s out.';
    G.ui.say('Pell\'s sand cart', 'Pell\'s cart, with glass sides. A trip brings ' + T.CART.load + ' dune sand and burns ' + T.CART.candles + ' candles from the shelves.\n\n' + status, [
      { label: out ? 'put Pell back on the benches' : 'send Pell for sand', fn: () => {
        const r = E.setPell(ws(), out ? 'benches' : 'cart'); if (!r.ok) return W.log(r.why === 'noPell' ? 'Pell isn\'t working at the works yet.' : why(r), 'muted');
        console.log('[works] Pell on the', ws().eve.pell);
        W.log(out ? 'Pell puts the cart away and goes back to the benches.' : 'Pell lights the cart lamp and sets off for the sand cut.', 'muted');
      } }, leave()]);
  }

  // Ida keeps the vaults by day (after the `ida` order she works from the yard)
  const VNAME = { cold: 'the cold vault', damp: 'the damp vault', warm: 'the warm vault' };
  function idaYard(z) {
    const v = ev();
    const keeps = Object.keys(VNAME).map((k) => VNAME[k] + ': ' + (v.idaKeeps[k] ? 'yes' : 'no')).join(', ');
    G.ui.dialog([{ who: 'Ida', text: G.pick(['They\'re all lined up and none of them is going anywhere. When a jar\'s done I\'ll bring it up and put a new one in. You can go out if you like.', 'I\'ve written every jar down in my book. The blue ones are my favourite.', 'I only go where you could go. If there\'s smoke in the passage or water in the drain, I wait.']) },
      { who: '', text: 'Ida takes the settled jars up to the yard from any vault she can walk to, and puts new jars in the vaults you ask her to keep. Keeping now: ' + keeps + '.' }],
    Object.keys(VNAME).map((k) => ({ label: (v.idaKeeps[k] ? 'stop keeping ' : 'keep ') + VNAME[k], fn: () => { E.setIdaKeeps(ws(), k, !ev().idaKeeps[k]); console.log('[works] Ida keeps', k, ev().idaKeeps[k]); idaYard(z); } })).concat([leave('that\'s all')]));
  }
  function idaOrderOpen() { return open() && day() && !ev().orders.ida && E.open(ws(), 'ida', flags()) && ws().ida; }
  function idaOrder() {
    const v = ev();
    G.ui.say('Ida', 'If the fireflies are going to sleep in the cellar all day, somebody has to keep an eye on them. I\'ll do it. I\'ve counted a lot of fireflies. Can I have a jar of white ones first? I want to see what they look like asleep.', [
      btn('give her a jar of white sleepers (' + v.yard.white + ' on the yard shelf)', v.yard.white >= 1, () => {
        const r = E.giveIda(ws(), flags()); if (!r.ok) return W.log(why(r), 'muted');
        console.log('[works] ida order done: Ida keeps the vaults');
        G.ui.say('Ida', 'They\'re all lined up and none of them is going anywhere. When a jar\'s done I\'ll bring it up and put a new one in. You can go out if you like.');
        tickBook();
      }), leave('not now')]);
  }
  // stage 1's Ida in the drying room asks for the jar by day; once she keeps the vaults she works from the yard
  const idaSpec = WZ.entities.find((x) => x.id === 'w_ida');
  if (idaSpec) {
    const when0 = idaSpec.when, lines0 = idaSpec.lines;
    idaSpec.when = () => when0() && !(G.state.works.eve && G.state.works.eve.orders.ida);
    idaSpec.talk = () => (idaOrderOpen() ? idaOrder() : G.ui.dialog(lines0().map((t) => ({ who: 'Ida', text: t }))));
  }

  // the yard's stock for the side panel (works.js G.works.stockRows): only what the player has, so it stays short
  const YARD_STOCK = [['sand', 'dune sand', '∴', '#d8c08a'], ['silver', 'silver sand', '∴', '#c8d0d8'], ['spar', 'spar', '◆', '#b8e0f0'],
    ['broken', 'broken glass', '⁂', '#8aa0a0'], ['plain', 'plain glass', '▫', '#a8c8c0'], ['clear', 'clear glass', '▫', '#e8f4f4'],
    ['flint', 'flint glass', '▫', '#c0b0e0'], ['frames', 'old frames', '▯', '#a08060'], ['panes', 'salvage panes', '▫', '#c0d8d0'],
    ['oldJars', 'old jars', 'u', '#a8c8c0'], ['iron', 'iron', '▪', '#9a9aa4'], ['white', 'white sleepers', 'o', '#f0f0e8'],
    ['blue', 'blue sleepers', 'o', '#7aa8f0'], ['gold', 'gold sleepers', 'o', '#f0c850']];
  G.works.yardStock = () => {
    const v = ws().eve; if (!v) return [];
    const rows = YARD_STOCK.filter(([k]) => v.yard[k] >= 1).map(([k, name, glyph, color]) => ({ glyph, color, name, n: v.yard[k], cap: T.YARD[k] }));
    if (v.yard.lanterns.length) rows.push({ glyph: '♦', color: '#ffd27a', name: 'lanterns', n: v.yard.lanterns.length, cap: T.YARD.lanterns });
    return rows;
  };

  G.registerZone({
    id: 'works_yard', name: 'the works yard', scale: 2, map: YMAP, music: 'lantern-works',
    stock: () => G.works.stockRows(),   // one name for all the works (MUSIC.md names none of its later places)
    get ambient() { return day() ? 1 : 0.02; }, ambientColor: '#c9a87a',
    spawn: { x: 1, y: 9 }, entries: { west: { x: 1, y: 9 } },
    legend: {
      '#': { tile: '#', name: 'the yard wall', color: ['#6a4a3a', '#62443a'], desc: 'A brick wall round the works yard, with broken glass along the top.' },
      '_': { tile: '_', name: 'the yard', glyph: '.', color: ['#5a5048', '#544a42'], desc: 'Packed earth with sand blown into the corners.' },
      '+': { tile: '_', glyph: '+', color: '#b07a40', name: 'the door', desc: 'The door back into the great hall.' },
    },
    entities: [
      { kind: 'exit', id: 'eve_yard_out', x: 0, y: 9, glyph: '+', color: '#b07a40', name: 'the door', desc: 'Back into the great hall.', to: 'works', at: 'yard' },
      { kind: 'thing', id: 'eve_shelves', x: 12, y: 2, glyph: '≡', color: '#a08060', name: 'the yard shelves', verb: 'look at',
        desc: () => 'Long shelves along the yard wall for whatever the furnace and the vaults turn out.', onBump: () => { unload(); G.ui.say('the yard shelves', shelvesText()); } },
      { kind: 'thing', id: 'eve_table', x: 8, y: 4, glyph: '╥', color: '#b08a5a', name: 'the lantern table', verb: 'make lanterns',
        desc: 'A bench with a vice, a box of wicks and a pot of putty for the panes.', light: { radius: 4, color: '#ffc070', intensity: 0.8, flicker: 0.12 }, onBump: (e, z) => tableBump(z) },
      { kind: 'thing', id: 'eve_rack', x: 30, y: 9, glyph: '‡', color: '#8a7a60', name: 'the return rack', verb: 'look at', desc: () => rackText(), onBump: (e, z) => rackBump(z) },
      { kind: 'thing', id: 'eve_heap', x: 24, y: 14, glyph: '▲', color: '#d8c89a', name: 'the sand heap', verb: null,
        desc: () => 'Where the cart and the dredge tip their sand. There\'s ' + n0(ev().yard.sand) + ' dune sand in it and ' + n0(ev().yard.silver) + ' silver sand.' },
      { kind: 'thing', id: 'eve_cart', x: 33, y: 14, glyph: '▬', color: '#9a7a50', name: 'a cart', verb: 'look at',
        desc: () => (ev().cart ? 'Pell\'s sand cart, with glass sides.' : 'A cart with the wheels off, propped up on bricks.'), onBump: (e, z) => cartBump(z) },
      { kind: 'npc', id: 'eve_ida', x: 6, y: 12, name: 'Ida', glyph: '☻', color: '#f4a261', desc: 'Ida, with a notebook, counting jars.', when: () => day() && !!ev().orders.ida, talk: (e, z) => idaYard(z) },
      { kind: 'npc', id: 'eve_nim', x: 18, y: 12, name: 'Nim', glyph: '☻', color: '#9ad1c0', desc: 'Nim, waiting to carry lanterns.', when: () => !!ev().helpers.twins,
        talk: () => G.ui.dialog([{ who: 'Nim', text: 'We carry them out for you. I carry the heavy end.' }, { who: 'Pim', text: 'There isn\'t a heavy end. They\'re lanterns.' }, { who: '', text: 'Finish an order in the round book and they take the lanterns out from here.' }]) },
      { kind: 'npc', id: 'eve_pim', x: 19, y: 12, name: 'Pim', glyph: '☻', color: '#c0d19a', desc: 'Pim, waiting to carry lanterns.', when: () => !!ev().helpers.twins,
        talk: () => G.ui.dialog([{ who: 'Pim', text: 'The mayor said we volunteered. We did, after he said it.' }]) },
    ],
    onEnter(z) {
      const v = ev();
      console.log('[works] enter the yard; yard', JSON.stringify({ sand: n0(v.yard.sand), silver: n0(v.yard.silver), plain: n0(v.yard.plain), clear: n0(v.yard.clear), lanterns: v.yard.lanterns.length }));
      G.discover('n_evening');
      eveDawn('zone'); dawnLines(); unload(); pin();
    },
  });

  // ---------------------------------------------------------------- lamp-houses and lanterns in other zones (2.5)
  // Placement asserts (spec 2): each cell must be a walkable char of that zone, with no other entity on it; a failure
  // throws at load naming the zone, the cell and the char. Lamp-houses and lanterns are never `kind: 'lamp'`, never
  // `fightLight` or `shelter` (D10), and have no light in the lake or the hills before dawn.
  function assertCell(zid, s, ok) {
    const d = G.data.zones[zid];
    if (!d) throw new Error('[works] zone ' + zid + ' is not registered, so ' + s.id + ' cannot be placed');
    const ch = (d.map[s.y] || '')[s.x];
    if (ch === undefined || !ok(ch, d.legend || {})) throw new Error('[works] ' + s.id + ' in ' + zid + ' at ' + s.x + ',' + s.y + ' would stand on "' + ch + '", which is not walkable floor there');
    const o = d.entities.find((e) => (e.x === s.x && e.y === s.y) || (e.sprite && e.footprint && W.spriteCells(e).some((c) => c.x === s.x && c.y === s.y)));
    if (o) throw new Error('[works] ' + s.id + ' in ' + zid + ' at ' + s.x + ',' + s.y + ' would stand on ' + (o.id || o.kind));
  }
  function place(zid, specs, ok) { for (const s of specs) assertCell(zid, s, ok); G.data.zones[zid].entities.push(...specs); }
  const SITES = {
    dree: { zone: 'lake', post: [154, 41], cells: [[150, 42], [151, 42], [152, 42], [153, 42], [154, 42], [155, 42], [156, 42], [157, 42]], ok: (ch) => ch === '=',
      tag: 'A post on the jetty with hooks for eight lanterns, put up by the works. The tag on it says DREE, FERRY.' },
    // Hester's post: off the road, 4 cells from the bridge lamp (133,40), so hanging lanterns doesn't scrape its wax
    hester: { zone: 'hills', post: [131, 44], ok: (ch) => ch === ':' || ch === ',' || ch === '"',
      cells: [[132, 38], [131, 36], [126, 36], [129, 34], [122, 34], [125, 32], [118, 32], [120, 31], [114, 30], [110, 29]],
      tag: 'A post by the path up the hill with hooks for ten lanterns. The tag on it says HESTER, ON THE HILL.' },
    wen: { zone: 'observatory', post: [9, 12], cells: [[8, 11], [10, 11], [8, 13], [10, 13]], ok: (ch) => ch === '_',
      tag: 'A lantern stand by the desk with hooks for four reading lamps. The tag on it says OBSERVATORY, MIND THE CHARTS.' },
    mayor: { zone: 'village', post: [106, 25], cells: [[106, 24], [107, 24], [108, 24], [112, 24], [113, 24], [114, 24]],
      ok: (ch, L) => ch === ':' || !!(L[ch] && L[ch].name === 'the town hall steps'),
      tag: 'A post at the foot of the town hall steps with hooks for six lanterns. The tag on it says TOWN HALL, GOLD, and someone has written PAYS LATE under it in pencil.' },
  };
  for (const s in SITES) if (SITES[s].cells.length < T.SITES[s]) throw new Error('[works] ' + s + ' has ' + SITES[s].cells.length + ' lantern cells for ' + T.SITES[s] + ' lanterns');
  const FILL_COLOR = { loose: '#ffd27a', white: '#dfe8ff', blue: '#6fa8dc', gold: '#e0b050' };
  // light only where it can't help a fight: the observatory any time, everywhere after dawn (then it's cosmetic)
  const lightOk = (zid) => zid === 'observatory' || day();
  function refreshLantern(e, z) {
    const st = G.state.works, l = st && st.eve && st.eve.hung[e.site][e.i];
    if (!l) { if (!e.hidden) { e.hidden = true; e.light = null; z.invalidate(); } return; }
    const flick = st.eve.told.flickerAt != null && G.state.playTime - st.eve.told.flickerAt < 3 && Math.floor(G.state.playTime * 4) % 2 === 0;
    e.hidden = false;
    e.glyph = '¤'; e.color = flick ? '#ffffff' : FILL_COLOR[l.fill] || '#ffd27a';
    e.name = l.fill === 'loose' ? 'a lantern of loose fireflies' : 'a lantern with ' + l.fill + ' sleepers';
    e.desc = l.fill === 'loose' ? (l.old ? 'An old storm lantern from the works, hung here with loose fireflies in it.' : 'A works lantern of ' + l.glass + ' glass with loose fireflies in it. They move about inside.')
      : 'A works lantern of ' + l.glass + ' glass with a jar of ' + l.fill + ' sleepers in it. The light doesn\'t move about the way loose fireflies do.';
    const want = lightOk(z.id) ? (e.site === 'wen' ? 4 : 2) : 0;
    if (want !== (e._lr || 0)) { e._lr = want; e.light = want ? W.light({ radius: want, color: e.site === 'wen' ? '#ffd8a0' : FILL_COLOR[l.fill], intensity: 0.6, flicker: l.fill === 'loose' ? 0.2 : 0.04 }) : null; z.invalidate(); }
    e._rgb = W.rgb(e.color);
  }
  function refreshLanterns() { const z = W.zone; if (z) for (const e of z.entities) if (e.kind === 'eve_lantern') refreshLantern(e, z); }
  G.registerEntityKind('eve_lantern', {
    layer: 1, remember: false, verb: () => 'look at',
    defaults: { solid: false, glyph: '¤', color: '#ffd27a', name: 'a lantern' },
    init(e, z) { refreshLantern(e, z); },
    onTick(e, dt, z) { if ((e._t = (e._t || 0) + dt) > 0.25) { e._t = 0; refreshLantern(e, z); } },
    onStep() {},
  });

  // the customers' lines (spec 1.2, 1.4); `night` and `day` are the order lines, `done` the delivered line
  const pike = () => G.flag('pikeDead');
  const LINES = {
    dree1: { who: 'Dree',
      night: () => (pike() ? 'You\'re the one who opened the works? Good. I want float lamps out on the water where the big thing used to bump the boat. It\'s gone now, but I still row round the spot. Three would do it, and plain glass is fine, they only have to float.'
        : 'You\'re the one who opened the works? Good. Something big lives under the middle of the lake and bumps the boat, so I row round the spot. I want float lamps out on the water to mark where it is. Three would do it, and plain glass is fine, they only have to float.'),
      day: () => 'I still row round that spot out of habit. I want float lamps there for tonight, three of them, with the kind of light that keeps. Blue, so they look like water.',
      done: 'There. Now I can row straight across like a normal person. There\'s an old dredge sunk at the end of the sand cut, past the west beach. It was the works\'. Get the water up and get it going, and I\'ll row its sand over to you.' },
    dree2: { who: 'Dree', day: () => 'Five more for tonight, with blue in them. When it gets dark again I want to see the whole crossing.', done: 'That\'s lamps all the way over. I\'ll bring your sand across twice as often, I\'m out on the water anyway.' },
    hester1: { who: 'Hester',
      night: () => 'The rest of my goats are up the top, and I go up every night to see if they\'ll come. Four lamps along the path would do it, so I don\'t walk off the edge. Storm lamps, mind, in clear glass. The wind up here puts plain ones out.',
      day: () => 'The goats came down this morning with sunburned noses, and tonight they\'ll want the path again. I want lamps that keep. White ones, so I can see the goats against them.',
      done: 'I can get up and down that path without falling now. Pudding ate one of the ropes. You\'ve got soot in your hair, by the way. If you\'ve a chimney that wants clearing, she\'ll eat soot. She\'ll eat anything.' },
    hester2: { who: 'Hester', day: () => 'Six for the pen, white ones, for tonight. The goats are all back down now.', done: 'That\'s lovely. There\'s ironstone in the pen that Pudding didn\'t fancy. I\'ll leave any she finds by your yard gate.' },
    wen1: { who: 'Old Wen',
      night: () => 'I need two reading lamps for the charts. Candles drip on them and fireflies wander off across the page. Clear glass, please, or I\'ll be reading through bubbles.',
      day: () => 'The sun makes the eyepiece swim, so I\'ll be working from dusk again. Two reading lamps that keep, please, white ones. A warm light wobbles in the eyepiece.',
      done: 'Lovely. I can read my own handwriting again. The works poured the big glass for my telescope, years ago, and they made it of flint glass with spar in it. The spar came out of the white face in the Mole King\'s hall, at the bottom of the old mine. If you find any, I\'ll write down how they melted it.' },
    wen2: { who: 'Old Wen', day: () => 'Two more reading lamps for dusk, please, white ones like the first.', done: 'These are just right. They\'ll keep me company while I wait for it to get dark.' },
    mayor: { who: 'the mayor', day: () => 'Citizen! The town hall steps will be lit tonight with lamps that keep, and they will be gold, because the town hall has always had gold lamps, as recorded in the minutes. Six, please. The town will pay.',
      done: 'Splendid. Payment will follow in due course. In the meantime I have volunteered the twins to carry your lanterns out for you. They volunteered as well, after some discussion.' },
  };
  const SITE_ORDERS = { dree: ['dree1', 'dree2'], hester: ['hester1', 'hester2'], wen: ['wen1', 'wen2'], mayor: ['mayor'] };
  const nextOrder = (site) => SITE_ORDERS[site].find((id) => !ev().orders[id] && E.open(ws(), id, flags())) || null;
  function orderWants(id) {
    const o = T.ORDERS[id];
    return o.n + ' ' + (o.glass === 'clear' ? 'lanterns of clear glass (old storm lanterns will do)' : 'lanterns of plain glass or better') + (day() ? ', each with ' + o.day + ' sleepers' : '');
  }
  // night orders: what the customer will want once loose fireflies stop working (their day kind; rules unchanged)
  const DUSK = {
    dree: 'Dree says that come dusk tomorrow she\'ll want lamps that keep, with blue sleepers in them, so they look like water.',
    hester: 'Hester says that once it\'s light she\'ll want lamps that keep: white sleepers, so she can see the goats against them.',
    wen: 'Old Wen says that by day she\'ll want reading lamps that keep, with white sleepers. A warm light wobbles in the eyepiece.',
  };
  // what each order gives, said when it's delivered (blind playtest E3: a visible payoff)
  const GIVES = {
    dree1: 'Dree says the sunk dredge at the sand cut could be raised, once the drain under the works has a gate.',
    hester1: 'In the round book: Pudding will come and clear the soot from the back flue under the great hall.',
    wen1: 'In the round book: a pot can be set to flint glass, from silver sand and spar.',
    dree2: 'Dree will look after the dredge: once it\'s raised, its sand comes over twice as fast.',
    hester2: 'Hester will leave a lump of iron by the yard gate every few minutes, for the works\' old iron pile.',
    wen2: 'One of the five orders the evening lamp waits on is done.',
    mayor: 'The twins will carry lanterns out for you: send them from the order book.',
  };
  function deliver(id) {
    const w = ws(), v = ev(), L = LINES[id];
    const r = E.deliver(w, id, flags());
    if (!r.ok) {
      if (r.why === 'plainInWind') return G.ui.say(L.who, 'Those\'ll blow out the first time the wind gets up. It has to be clear glass.');
      return W.log(why(r), 'muted');
    }
    console.log('[works] order delivered:', id, 'hung at', T.ORDERS[id].site, v.hung[T.ORDERS[id].site].length);
    refreshLanterns();
    G.ui.say(L.who, L.done);
    if (GIVES[id]) W.log(GIVES[id], 'c-ff');
    tickBook();
  }
  function postStep(e, z) {
    const site = e.site, S = SITES[site];
    if (!open()) return W.logOnce('eve:post' + site, S.tag, 'muted');
    if (site === 'wen' && greatOpen()) return greatDialog();
    const id = nextOrder(site), v = ev();
    const extra = v.yard.lanterns.some((x) => x.fill && x.fill !== 'loose' && (site === 'dree' || site === 'mayor' || x.glass === 'clear')) && E.spare(ws(), site) >= 1 && SITE_ORDERS[site].some((o) => v.orders[o]);
    if (!id) {
      if (!extra) return W.logOnce('eve:post' + site, S.tag + ' ' + (v.hung[site].length ? 'It has ' + v.hung[site].length + ' ' + G.pl(v.hung[site].length, 'lantern', 'lanterns') + ' on it.' : 'Nothing is hung on it yet.'), 'muted');
      return G.ui.say('a lantern post', S.tag, [{ label: 'hang a lantern with sleepers in it', fn: () => { if (E.hangExtra(ws(), site).ok) { console.log('[works] extra lantern hung at', site); refreshLanterns(); W.log('You hang another lantern on the post.', 'c-acc'); tickBook(); } } }, leave()]);
    }
    const L = LINES[id], o = T.ORDERS[id];
    const fit = v.yard.lanterns.filter((l) => E.fits(ws(), id, l)).length;
    const lines = [{ who: L.who, text: (day() ? L.day : L.night || L.day)() },
      { who: '', text: 'Wanted: ' + orderWants(id) + '. You have ' + fit + ' made up that would do.' + (fit < o.n ? ' Lanterns are made at the lantern table in the works yard, through the door at the east end of the great hall.' : '')
        + (!day() && DUSK[o.site] ? ' ' + DUSK[o.site] : '') }];
    G.ui.dialog(lines, [btn('hang ' + o.n + ' lanterns', fit >= o.n || (o.glass === 'clear' && v.yard.lanterns.length >= o.n), () => deliver(id)), leave('not yet')]);
  }
  G.registerEntityKind('eve_post', {
    layer: 2, remember: true, verb: () => 'look at',
    defaults: { solid: false, glyph: 'ǂ', color: '#a08a68', name: 'a lantern post' },
    init(e) { e.desc = SITES[e.site].tag; },
    onStep(e, z) { postStep(e, z); },
  });
  for (const site in SITES) {
    const S = SITES[site];
    place(S.zone, [{ kind: 'eve_post', id: 'eve_post_' + site, site, x: S.post[0], y: S.post[1], when: open }], S.ok);
    // spawned whenever the round is open (spec `when` is only checked on entering a zone) and shown or hidden by
    // refreshLantern as lanterns are hung, so a lantern appears the moment it's hung, while you stand there
    place(S.zone, S.cells.slice(0, T.SITES[site]).map(([x, y], i) => ({ kind: 'eve_lantern', id: 'eve_lan_' + site + i, site, i, x, y, hidden: true, when: open })), S.ok);
  }

  // ---------------------------------------------------------------- Old Wen's great glass (after dawn; via her post)
  function greatOpen() { const v = ev(); return day() && (E.open(ws(), 'greatglass', flags()) && !(v.great.ready && v.told.greatTold)); }
  function greatDialog() {
    const v = ev(), y = v.yard;
    if (v.great.ready) {
      v.told.greatTold = true; console.log('[works] great glass collected from Wen');
      return G.ui.say('Old Wen', 'Here it is. It\'s too good for the telescope, so I\'m not putting it in. Put it on a lamp where the whole valley can see it. There\'s a flat place on the peak rim by the Nightjar\'s rock, and you can see it from every window down here.');
    }
    if (v.great.given) return G.ui.say('Old Wen', 'It isn\'t done yet. Come back in ' + mins(v.great.left) + ' ' + G.pl(mins(v.great.left), 'minute', 'minutes') + '.');
    G.ui.say('Old Wen', 'The big glass in my telescope has a bubble in it the works never owned up to. Pour me a new blank in flint, and bring some spar to polish it with, and I\'ll grind it. I\'ve nothing else to do in the daytime.', [
      btn('give her ' + T.GREAT.flint + ' flint glass and ' + T.GREAT.spar + ' spar (the yard has ' + n0(y.flint) + ' and ' + n0(y.spar) + ')', y.flint >= T.GREAT.flint && y.spar >= T.GREAT.spar, () => {
        const r = E.giveGreat(ws(), flags()); if (!r.ok) return W.log(why(r), 'muted');
        console.log('[works] great glass given to Wen; grind', T.GREAT.grind, 's');
        G.ui.say('Old Wen', 'This will take a while. Come back in twenty minutes.');
      }), leave('not yet')]);
  }

  // ---------------------------------------------------------------- the evening lamp (summit2, after dawn)
  const PART_NAME = { great: 'the great glass', clear: 'clear glass', iron: 'ironstone or old iron', white: 'white sleepers', blue: 'blue sleepers', gold: 'gold sleepers' };
  function plinthWantText() {
    const want = E.plinthWants(ws());
    const list = Object.keys(want).filter((k) => want[k] > 0).map((k) => (k === 'great' ? PART_NAME[k] : want[k] + ' ' + PART_NAME[k]));
    return list.length ? 'It still needs ' + list.join(', ').replace(/, ([^,]*)$/, ' and $1') + '.' : '';
  }
  function plinthDesc() {
    const st = G.state.works;
    if (st && st.eve && st.eve.evening) return 'The evening lamp, on the rim by the Nightjar\'s rock. The sleepers in it are dim, waiting for it to get dark.';
    return 'A flat place on the rim of the peak, by the Nightjar\'s rock. You can see every window in the valley from here.' + (st && st.eve && E.open(st, 'evening', flags()) ? ' ' + plinthWantText() : '');
  }
  function plinthStep(e, z) {
    if (!G.state.works || !open()) return W.logOnce('eve:plinth', plinthDesc(), 'muted');
    const v = ev();
    if (v.evening || !E.open(ws(), 'evening', flags())) return W.logOnce('eve:plinth', plinthDesc(), 'muted');
    const y = ev().yard;
    G.ui.say('a flat place on the rim', plinthDesc() + '\n\nParts go on as you have them, from the yard shelves, the yard\'s old iron and your satchel\'s ironstone. You have ' + n0(y.clear) + ' clear glass, ' + n0(y.iron) + ' old iron, ' + G.qty('ironstone') + ' ironstone, and ' + y.white + ' white, ' + y.blue + ' blue and ' + y.gold + ' gold sleepers.', [
      { label: 'put the lamp\'s parts on', fn: () => {
        const r = act((inv) => E.fitEvening(ws(), inv, flags()));
        if (!r.ok) return W.log(why(r), 'muted');
        console.log('[works] evening lamp: put on', r.n, 'parts; plinth', JSON.stringify(ws().eve.plinth));
        if (ws().eve.evening) return lightEvening(e, z);
        W.log('You put on what you have. ' + plinthWantText(), 'c-acc'); refreshPlinth(e, z);
      } }, leave()]);
  }
  function lightEvening(e, z) {
    const v = ev();
    v.told.flickerAt = G.state.playTime;
    console.log('[works] THE EVENING LAMP IS LIT at playTime', Math.round(G.state.playTime), 'ending', G.flag('endingFight') ? 'fight' : 'lullaby');
    G.findSecret('works_evening');
    refreshPlinth(e, z); tickBook();
    W.log('You set the great glass on the lamp and turn it to the sun. Every sleeper in it wakes at once, just for a moment, and down in the valley every lantern you hung flickers back at it.', 'c-ff');
    if (G.flag('endingFight')) G.ui.say('the small nightjar', 'That is a very large lamp for such a small dusk. I suppose I will be able to find the mountain.');
    else G.ui.say('the Nightjar', 'A lamp. That is fine. I will sleep with my back to it, and when I go out at night I will know which way is home.');
    G.ui.toast('The evening lamp is lit.', 6000);
  }
  function refreshPlinth(e, z) {
    const st = G.state.works, done = !!(st && st.eve && st.eve.evening);
    e.name = done ? 'the evening lamp' : 'a flat place on the rim'; e.desc = plinthDesc();
    e.glyph = done ? '☼' : '▪'; e.color = done ? '#ffe9a0' : '#9a9aa8'; e._rgb = W.rgb(e.color);
    const want = done ? 3 : 0;
    if (want !== (e._lr || 0)) { e._lr = want; e.light = want ? W.light({ radius: want, color: '#ffe9a0', intensity: 0.7, flicker: 0.05 }) : null; if (z) z.invalidate(); }
  }
  G.registerEntityKind('eve_plinth', {
    layer: 2, remember: true, verb: () => 'look at',
    defaults: { solid: false, glyph: '▪', color: '#9a9aa8', name: 'a flat place on the rim' },
    init(e, z) { refreshPlinth(e, z); },
    onTick(e, dt, z) { if ((e._t = (e._t || 0) + dt) > 1) { e._t = 0; refreshPlinth(e, z); } },
    onStep(e, z) { plinthStep(e, z); },
  });
  place('summit2', [{ kind: 'eve_plinth', id: 'eve_plinth', x: 43, y: 12, when: () => G.flag('dawn') }], (ch) => ch === '.');

  // ---------------------------------------------------------------- the round book: works.js shows these pages and buttons
  const ROOMS = ['the front room', 'the drying room', 'the long shed', 'the great hall'];
  G.works.eveBookChoices = (z) => {
    const w = G.state.works; if (!w || w.rooms < 4) return [];
    const v = ev(), out = [];
    const g = T.GLAZE[v.glazed];
    if (g && E.open(w, 'glaze' + (v.glazed + 1), flags())) out.push(btn('glaze ' + ROOMS[v.glazed] + '\'s window (' + g.plain + ' plain glass, ' + fmt(g.ff) + ' fireflies)', v.yard.plain >= g.plain && G.canAfford(g.ff), () => {
      const room = ROOMS[ev().glazed];
      const r = act((inv) => E.glaze(ws(), inv)); if (!r.ok) return W.log(why(r), 'muted');
      console.log('[works] glazed', room, '; glazed', ws().eve.glazed, 'level limit', C.maxLevel(ws()));
      W.log('You fit new panes in ' + room + '\'s window. They\'re a bit green, but you can see out. Stations in the works can go one level higher now.', 'c-ff');
      tickBook();
    }));
    // after the mayor's order the twins take lanterns out from the yard
    if (v.helpers.twins) for (const id of Object.keys(T.ORDERS)) {
      if (v.orders[id] || !E.open(w, id, flags())) continue;
      const o = T.ORDERS[id];
      if (v.yard.lanterns.filter((l) => E.fits(w, id, l)).length >= o.n) out.push({ label: 'send the twins out with ' + SITE_WHO[o.site] + '\'s ' + o.n + ' lanterns', fn: () => {
        const r = E.deliver(ws(), id, flags()); if (!r.ok) return W.log(why(r), 'muted');
        console.log('[works] the twins delivered', id);
        if (GIVES[id]) W.log(GIVES[id], 'c-ff');
        W.log('Nim and Pim take ' + SITE_WHO[o.site] + '\'s lanterns out, arguing about who carries more.', 'c-ff');
        tickBook();
      } });
    }
    return out;
  };

  // ---------------------------------------------------------------- the works zones: dawn lines, the hint, the book
  G.on('zone', (id, z) => {
    if (id === 'works' && open()) { eveDawn('zone'); dawnLines(); tickBook(); refreshHall(z); pin(); }
  });
  G.on('tick', () => { if (!G.paused && W.zone && (W.zone.id === 'works' || W.zone.id === 'works_yard') && open()) pin(); });

  G.registerSecret('works_evening', 'the evening lamp on the peak');
  G.registerNote({ id: 'n_evening', cat: 'places', title: 'the evening round',
    text: () => 'The works used to send lanterns out every evening and fetch them back in the morning. The round book in the front room lists who wants what.\n\n'
      + 'The furnace melts **glass** from broken glass or sand. Lanterns are made at the table in the yard, from 3 glass and a fill: loose {ff|fireflies}' + (day() ? ', which go home in the morning,' : '') + ' or a jar of **sleepers** settled in the vaults under the great hall.'
      + (G.state.works && G.state.works.eve && G.state.works.eve.evening ? '\n\nThe evening lamp is lit on the peak rim.' : '') });

  // ---------------------------------------------------------------- the interface for works-under.js and works-sandcut.js
  // works-under.js and works-sandcut.js call this after anything that can tick a round book entry
  G.works.eveChanged = (why) => { console.log('[works] changed:', why && why.id ? 'in ' + why.id : why); return tickBook(); };
  G.works.eve = {
    core: E, tuning: T, state: ev, isOpen: open, isDay: day, flags, act, why, btn, leave, tickBook, eveDawn,
    // a short reason line for a core failure (`r.why`), shared so all three files word it the same
    whyLine: why,
  };
})();
