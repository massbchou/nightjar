// The lantern works' undercroft (`works_under`): the cellar under the great hall, reached by the hatch in the hall floor
// once its wax seal is melted. Design: docs/wiki/54-works-evening.md sections 1.1, 2.2, 3.4 and 4. Rules live in the
// pure core (js/content/works-eve-core.js, WORKS_EVE_CORE); this file is the place: the map, the dampers, the smoke and
// water tiles that follow the core's state, the vault shelves, the old stock, the day book, Pudding and the NIGHT STORE.
//
// Interfaces with works-eve.js (builder E):
// - the hall's hatch `eve_hatch` exits here at entry `stair`; the stair `eve_stair` exits to `works` at entry `hatch`.
// - after any action here this file calls `G.works.eveChanged('under')` if E defines it (E ticks the round book and logs new
//   entries). This file never steps the core or ticks the book itself.
// - state is `G.state.works.eve`, made with WORKS_EVE_CORE.ensure (idempotent, so it works before and after E's deep fill).
//
// Smoke and water: three regions of the map turn solid when the core says they can't be walked (the flue gallery while the
// furnace burns with the gallery damper open; the back flue passage while it's open; the drain while the sluice is shut),
// and clear column by column over T.CLEAR_S seconds after a damper is turned back (the core's `dampers.cool`). So the tiles
// can be walked exactly when WORKS_EVE_CORE.reach says the vault behind them can be reached. Never a trap (spec 11.3 case
// 26): a region only gains solid cells while the player is outside it and not next to the cell; clearing is always allowed.
// Logs use the '[works]' prefix.
(function () {
  const W = G.world, EV = window.WORKS_EVE_CORE, T = window.WORKS_EVE_TUNING;
  if (!EV || !T) throw new Error('[works] works-under.js needs works-eve-tuning.js and works-eve-core.js loaded before it');
  const ZID = 'works_under';
  const fmt = G.fmt;

  // the works' state with its evening part filled in (E.ensure is idempotent)
  const ws = () => { const w = G.works.state(); EV.ensure(w); return w; };
  const ev = () => ws().eve;
  const flags = () => ({ dawn: G.flag('dawn'), moleDead: G.flag('moleDead') });

  // ---------------------------------------------------------------- the map (scale 2, 72 x 22), from the spec's table (2.2)
  const MW = 72, MH = 22;
  const STAIR = { x: 3, y: 2 }, ARRIVE = { x: 4, y: 2 };
  const MAP = (() => {
    const K = G.mapkit.grid(MW, MH, '#', 54);
    K.rect(1, 1, 19, 9, '.');                    // the clerk's office
    K.rect(20, 4, 20, 6, '.');                   // the gallery's west arch
    K.rect(21, 4, 50, 6, 'G');                   // the flue gallery (smoke-able)
    K.rect(51, 4, 51, 6, '.');                   // its east arch
    K.rect(52, 4, 53, 6, 'c');                   // the cold vault's doorway (its door entity stands at 53,5)
    K.rect(54, 1, 70, 8, 'c');                   // the cold vault
    K.set(6, 10, 's');                           // steps down to the drain
    K.rect(1, 11, 9, 15, '.');                   // the drain head
    K.rect(6, 11, 6, 13, 'r');                   // the dry channel head (the gate frame is at 6,13)
    K.rect(6, 14, 49, 15, 'r');                  // the drain channel (water while the sluice is shut)
    K.rect(22, 17, 49, 20, 'd'); K.set(34, 16, 'd');   // the damp vault and its doorway
    K.set(62, 9, 'b');                           // the back flue's mouth, in the cold vault's south wall
    K.rect(62, 10, 62, 16, 'F');                 // the back flue passage (smoke-able)
    K.rect(56, 17, 68, 20, 'm');                 // the warm vault
    return K.rows();
  })();

  // smoke-able / floodable regions: cells in the order they clear (west to east; the flue north to south)
  const cols = (x0, x1, y0, y1) => { const out = []; for (let x = x0; x <= x1; x++) { const c = []; for (let y = y0; y <= y1; y++) c.push({ x, y }); out.push(c); } return out; };
  const REGIONS = [
    { id: 'gallery', base: 'G', solid: 'k', cols: cols(21, 50, 4, 6),
      on: (w) => !!(w.done && w.eve.dampers.gal === 'open'), cool: (w) => w.eve.dampers.cool.gal },
    { id: 'flue', base: 'F', solid: 'j', cols: [10, 11, 12, 13, 14, 15, 16].map((y) => [{ x: 62, y }]),
      on: (w) => !!(w.eve.pudding && w.eve.dampers.back === 'open'), cool: (w) => (w.eve.pudding ? w.eve.dampers.cool.back : 0) },
    { id: 'drain', base: 'r', solid: 'q', cols: cols(6, 49, 14, 15),
      on: (w) => w.eve.dampers.sluice === 'shut', cool: (w) => w.eve.dampers.cool.drain },
  ];
  for (const R of REGIONS) { R.set = new Set(); for (const c of R.cols) for (const p of c) R.set.add(p.y * MW + p.x); }
  // how many leading columns are clear now (the rest should be solid); null when the whole region is clear
  function clearCols(R, w) {
    const n = R.cols.length, cool = R.cool(w);
    if (R.on(w)) return 0;
    if (cool > 0) return Math.floor((1 - cool / T.CLEAR_S) * n);
    return null;
  }
  const near = (p, x, y) => Math.abs(p.x - x) <= 1 && Math.abs(p.y - y) <= 1;
  // bring the region tiles in line with the state; returns how many cells changed
  function syncTiles(z) {
    const w = ws(), p = z.player;
    let n = 0;
    for (const R of REGIONS) {
      const k = clearCols(R, w), inside = R.set.has(p.y * MW + p.x);
      R.cols.forEach((col, i) => {
        const want = k !== null && i >= k;
        for (const c of col) {
          const idx = c.y * z.w + c.x, now = z.cells[idx].ch === R.solid;
          if (want === now) continue;
          if (want && (inside || near(p, c.x, c.y))) continue;   // never on or next to the player, never while they're in it
          z.cells[idx] = z.resolveTile(want ? R.solid : R.base); n++;
        }
      });
    }
    if (n) z.invalidate();
    return n;
  }

  // ---------------------------------------------------------------- words
  const VNAME = { cold: 'the cold vault', damp: 'the damp vault', warm: 'the warm vault' };
  const VDESC = {
    cold: 'A low room with frost on the stone shelves.',
    damp: 'A low room that drips. The shelves have gone green.',
    warm: 'A small room behind the back flue, as warm as standing by an oven door.',
  };
  const VLIGHT = { cold: '#dfe8ff', damp: '#6fa8dc', warm: '#e0b050' };
  const JARC = { cold: ['#5a6070', '#dfe8ff'], damp: ['#3a5068', '#6fa8dc'], warm: ['#6a5530', '#e0b050'] };   // settling, settled
  function whyText(w, why) {
    return {
      galleryOpen: 'the gallery damper is open, so the furnace is warming it',
      sluiceShut: 'the sluice is shut, so the damp is getting in',
      dry: w.eve.dampers.sluice === null ? 'there\'s no gate in the drain, so it\'s dry' : 'the sluice is open, so it\'s dry',
      backShut: 'the back flue is shut',
      noHeat: 'the furnace has no heat for it',
      noShelves: 'there are no shelves in here',
    }[why] || why;
  }
  // why the player can't work at a vault's shelves right now (EV.reach is false)
  function reachText(w, v) {
    const d = w.eve.dampers;
    if (v === 'damp') return d.sluice === null ? 'There\'s nothing to put shelves on in here until the drain has a gate. The damp vault won\'t keep anything while the drain runs dry.' : 'The drain is still emptying. Give it a minute.';
    if (!EV.galleryClear(w)) return w.done && d.gal === 'open' ? 'Smoke is coming in from the gallery, so you can\'t work at the shelves. The gallery damper wants shutting.' : 'The smoke in the gallery is still thinning out. Give it a minute.';
    if (v === 'warm') return d.back === 'open' ? 'Hot air is pouring past from the back flue. It wants shutting before you can work in here.' : 'The back flue is still clearing. Give it a minute.';
    return 'You can\'t get at the shelves just now.';
  }
  // seconds until a jar settles if the vault's condition holds from now (the core's settling rule, 3.4)
  function secsLeft(w, v, s) {
    const vt = w.eve.vaults[v];
    const crowd = T.SETTLE_FLOOR + (1 - T.SETTLE_FLOOR) * vt.jars.length / T.SHELVES.perVault;
    const r = v === 'warm' ? Math.max(1e-6, w.eve.heatRatio || 0) : 1;
    return (T.SETTLE - s) * crowd / r;
  }
  const settledIn = (vt) => vt.jars.filter((s) => s >= T.SETTLE - 1e-9).length;

  // ---------------------------------------------------------------- doing things
  const btn = (label, ok, fn) => ({ label, cls: ok ? 'ffbtn' : 'cant', fn });
  function after(z, msg, cls) {
    if (msg) W.log(msg, cls || 'c-acc');
    if (G.works.eveChanged) G.works.eveChanged('under');
    syncTiles(z); refreshAll(z); G.ui.updateCounter();
  }
  // run a core action that pays from the jar (and the satchel's ironstone); apply what it took
  function paid(fn) {
    const inv = { ff: G.state.fireflies, iron: G.qty('ironstone') };
    const ff0 = inv.ff, iron0 = inv.iron;
    const r = fn(inv);
    if (r.ok) {
      if (ff0 - inv.ff > 0) G.spend(ff0 - inv.ff);
      if (iron0 - inv.iron > 0) G.take('ironstone', iron0 - inv.iron);
    }
    return r;
  }

  // the vault shelves dialog (1.1): the same for each vault; bump any shelf in a vault to open it
  // The damp and warm vaults each have a hatch just outside their hazard (the chute in the drain head, the hatch beside
  // the back flue), so the vault's own working condition (sluice shut, back flue open) doesn't block loading it: the
  // playtest's top complaint. Through them the core's actions run with `via` 'hatch' (EV.canLoad / EV.hatchReach).
  const HATCH = {
    damp: { id: 'eve_chute_damp', at: [8, 11], name: 'the damp vault\'s chute', desc: 'A wooden chute with a basket on a rope, running down beside the drain to the damp vault. You can load the vault from here when the drain is flooded.' },
    warm: { id: 'eve_hatch_warm', at: [64, 8], name: 'the warm vault\'s hatch', desc: 'A little iron hatch beside the back flue, with a basket on a chain that goes down to the warm vault. You can load the vault from here while the flue is open.' },
  };
  function vaultDialog(v, z, hatch) {
    const w = ws(), e = w.eve, vt = e.vaults[v];
    const via = hatch ? 'hatch' : undefined;
    const why = EV.why(w, v), k = settledIn(vt), reach = EV.vaultOpen(w, v) && EV.canLoad(w, v, via);
    const lines = [hatch ? HATCH[v].desc : VDESC[v], 'Shelves: ' + vt.shelves + ' (at most ' + T.SHELVES.perVault + '). Spare shelves in the office: ' + e.shelfFree + '. Settled and ready: ' + k + '.'];
    const going = vt.jars.filter((s) => s < T.SETTLE - 1e-9);
    if (going.length) {
      if (why) lines.push(going.length + ' ' + G.pl(going.length, 'jar', 'jars') + ', not settling: ' + whyText(w, why) + '.');
      else {
        const byMin = {};
        for (const s of going) { const m = Math.max(1, Math.ceil(secsLeft(w, v, s) / 60)); byMin[m] = (byMin[m] || 0) + 1; }
        for (const m of Object.keys(byMin).map(Number).sort((a, b) => a - b)) lines.push(byMin[m] + ' ' + G.pl(byMin[m], 'jar', 'jars') + ': ' + m + ' ' + G.pl(m, 'minute', 'minutes') + ' to go.');
      }
    } else if (why && vt.shelves > 0) lines.push('Not settling: ' + whyText(w, why) + '.');
    else if (vt.shelves === 0) lines.push('Not settling: ' + whyText(w, 'noShelves') + '.');
    if (e.helpers.ida && e.dawnSeen) lines.push(e.idaKeeps[v] ? 'Ida keeps this vault.' : 'Ida leaves this vault alone.');
    if (!reach) lines.push(reachText(w, v) + (HATCH[v] && !hatch && EV.vaultOpen(w, v) ? ' Or load it from ' + HATCH[v].name + '.' : ''));
    if (reach && vt.jars.length < vt.shelves) {
      // where jars come from (playtest: the old jars running out read as jars running out for good)
      if (e.yard.oldJars >= 1) lines.push('The yard has ' + e.yard.oldJars + ' old ' + G.pl(e.yard.oldJars, 'jar', 'jars') + ' left. After those, a new jar is made from ' + T.JAR.plain + ' plain glass.');
      else lines.push('The old jars are all used. A new jar takes ' + T.JAR.plain + ' plain glass from the yard and ' + fmt(T.JAR.ff) + ' fireflies. The yard has ' + Math.floor(e.yard.plain) + ' plain glass.');
    }
    const choices = [];
    if (reach) {
      if (e.shelfFree > 0 && vt.shelves < T.SHELVES.perVault) choices.push(btn('put up a spare shelf (' + e.shelfFree + ' in the office)', true, () => {
        const r = EV.placeShelf(ws(), v, via); if (!r.ok) return after(z, 'The shelf won\'t go up.', 'muted');
        console.log('[works] shelf up in', v, '- now', ws().eve.vaults[v].shelves, 'there,', ws().eve.shelfFree, 'spare');
        after(z, 'You carry a shelf down from the office and put it up in ' + VNAME[v] + '.', 'muted');
      }));
      if (vt.jars.length < vt.shelves) choices.push(btn('take down an empty shelf', true, () => {
        const r = EV.liftShelf(ws(), v, via); if (!r.ok) return after(z, 'Every shelf in here has a jar on it.', 'muted');
        console.log('[works] shelf down in', v, '- now', ws().eve.vaults[v].shelves, 'there,', ws().eve.shelfFree, 'spare');
        after(z, 'You take an empty shelf down and stack it back in the office.', 'muted');
      }));
      if (vt.jars.length < vt.shelves) {
        const old = e.yard.oldJars >= 1;
        const can = G.state.fireflies >= T.JAR.ff && (old || e.yard.plain >= T.JAR.plain);
        choices.push(btn(old ? 'put in a jar (an old jar and ' + fmt(T.JAR.ff) + ' fireflies)' : 'put in a jar (' + T.JAR.plain + ' plain glass, ' + fmt(T.JAR.ff) + ' fireflies)', can, () => {
          const r = paid((inv) => EV.putJars(ws(), v, 1, inv, via));
          if (!r.ok) return after(z, !ws().eve.yard.oldJars && ws().eve.yard.plain < T.JAR.plain ? 'There are no jars in the yard, old or new. A jar takes ' + T.JAR.plain + ' plain glass.' : 'A jar takes ' + fmt(T.JAR.ff) + ' fireflies, and you don\'t have them.', 'c-bad');
          console.log('[works] jar into', v, '- jars', ws().eve.vaults[v].jars.length, 'of', ws().eve.vaults[v].shelves, 'shelves; old jars left', ws().eve.yard.oldJars);
          after(z, 'You fill a jar with ' + fmt(T.JAR.ff) + ' fireflies, stopper it and put it on a shelf in ' + VNAME[v] + '.');
        }));
      }
      if (k > 0) choices.push(btn('take out the settled jars (' + k + ')', true, () => {
        if (!EV.canLoad(ws(), v, via)) return after(z, reachText(ws(), v), 'muted');   // takeSettled itself doesn't check
        const r = EV.takeSettled(ws(), v);
        if (!r.ok) return after(z, 'The ' + EV.SLEEP[v] + ' sleepers shelf in the yard is full (' + T.YARD[EV.SLEEP[v]] + '). Use some first.', 'c-bad');
        console.log('[works] took', r.n, 'settled jars out of', v, '- yard', EV.SLEEP[v], ws().eve.yard[EV.SLEEP[v]]);
        if (!z.data.firstSettledTold) { z.data.firstSettledTold = true; W.log('The fireflies in the jar have stopped moving about. They\'ve gone dim, and they stay that way when you shake it.', 'c-ff'); }
        const left = settledIn(ws().eve.vaults[v]);
        after(z, 'You carry ' + r.n + ' ' + G.pl(r.n, 'jar', 'jars') + ' of ' + EV.SLEEP[v] + ' sleepers up to the yard.' + (left ? ' The yard\'s shelf is full, so ' + left + ' stay down here.' : ''));
      }));
    }
    choices.push({ label: 'leave them', fn: () => {} });
    G.ui.say(hatch ? HATCH[v].name : VNAME[v], lines.join('\n\n'), choices);
  }

  // the vault board by the stair (playtest U2): every vault at a glance, settling or paused and why, jars, time left,
  // and how you can get at it now
  function accessText(w, v) {
    if (!EV.vaultOpen(w, v)) return v === 'damp' ? 'The drain has no gate yet, so it can\'t be used.' : v === 'warm' ? 'It\'s behind the soot in the back flue.' : 'You haven\'t been down the gallery yet.';
    if (EV.reach(w, v)) return 'You can walk in.';
    const d = w.eve.dampers;
    if (v === 'damp' && EV.hatchReach(w, 'damp')) return 'The drain is ' + (d.sluice === 'shut' ? 'flooded' : 'still emptying') + ', so use the chute in the drain head.';
    if (!EV.galleryClear(w)) return 'The gallery is full of smoke' + (w.done && d.gal === 'open' ? '.' : ', thinning out.');
    if (v === 'damp') return 'The drain is ' + (d.sluice === 'shut' ? 'flooded' : 'still emptying') + ', so use the chute in the drain head.';
    if (v === 'warm') return 'The back flue is ' + (d.back === 'open' ? 'open and full of smoke' : 'still clearing') + ', so use the hatch beside it.';
    return 'You can\'t get at it just now.';
  }
  function boardText() {
    const w = ws(), e = w.eve, out = [];
    for (const v of ['cold', 'damp', 'warm']) {
      const vt = e.vaults[v], why = EV.why(w, v), k = settledIn(vt), going = vt.jars.filter((s) => s < T.SETTLE - 1e-9);
      let st;
      if (!EV.vaultOpen(w, v)) st = 'not in use.';
      else if (!vt.jars.length) st = vt.shelves + ' ' + G.pl(vt.shelves, 'shelf', 'shelves') + ', no jars.';
      else {
        st = vt.shelves + ' ' + G.pl(vt.shelves, 'shelf', 'shelves') + ', ' + vt.jars.length + ' ' + G.pl(vt.jars.length, 'jar', 'jars') + (k ? ' (' + k + ' settled and ready)' : '') + '. ';
        if (!going.length) st += 'Every jar is settled.';
        else if (why) st += 'Paused: ' + whyText(w, why) + '.';
        else {
          const t = going.map((s) => secsLeft(w, v, s)), a = Math.max(1, Math.ceil(Math.min(...t) / 60)), b = Math.max(1, Math.ceil(Math.max(...t) / 60));
          st += 'Settling: ' + (a === b ? b + ' ' + G.pl(b, 'minute', 'minutes') + ' to go.' : 'the next in ' + a + ' ' + G.pl(a, 'minute', 'minutes') + ', all in ' + b + '.');
        }
      }
      out.push(VNAME[v].replace('the ', '').toUpperCase() + ' (' + EV.SLEEP[v] + '): ' + st + '\n' + accessText(w, v));
    }
    out.push('Spare shelves in the office: ' + e.shelfFree + '.');
    return out.join('\n\n');
  }

  // the gallery damper (two wheels: the office end and inside the cold vault), the back flue damper, the sluice
  function galWheel(e, z) {
    const d = ev().dampers, lit = !!ws().done, to = d.gal === 'open' ? 'shut' : 'open';
    G.ui.say(e.name, W.txt(e.desc, e), [
      { label: 'turn it to ' + to.toUpperCase(), fn: () => {
        const w = ws(), t = w.eve.dampers.gal === 'open' ? 'shut' : 'open';
        if (!EV.setDamper(w, 'gal', t).ok) return;
        console.log('[works] gallery damper', t, 'from', e.id, '(furnace', w.done ? 'lit' : 'cold', ')');
        after(z, t === 'shut'
          ? (lit ? 'You turn the wheel to SHUT. The smoke goes straight up the chimney now, and the fire upstairs gets less out of its fuel.' : 'You turn the wheel to SHUT. The furnace is cold, so nothing changes down here.')
          : (lit ? 'You turn the wheel to OPEN. The furnace pulls harder, and smoke starts coming along the gallery.' : 'You turn the wheel to OPEN. The furnace is cold, so nothing comes along the gallery yet.'), 'muted');
      } },
      { label: 'leave it', fn: () => {} },
    ]);
  }
  function wheelDesc(which) {
    const d = ev().dampers;
    if (which === 'gal') return 'An iron wheel on the wall with OPEN and SHUT painted round the rim. It\'s set to ' + d.gal.toUpperCase() + '.';
    return 'An iron wheel like the other one, set to ' + (d.back || 'shut').toUpperCase() + '.';
  }
  function backWheel(e, z) {
    if (!ev().pudding) return G.ui.say('the back flue damper', 'An iron wheel like the gallery damper\'s. It won\'t turn, because the flue behind it is packed solid with soot.');
    const d = ev().dampers, to = d.back === 'open' ? 'shut' : 'open';
    G.ui.say('the back flue damper', wheelDesc('back'), [
      { label: 'turn it to ' + to.toUpperCase(), fn: () => {
        const w = ws(), t = w.eve.dampers.back === 'open' ? 'shut' : 'open';
        if (!EV.setDamper(w, 'back', t).ok) return;
        console.log('[works] back flue', t);
        after(z, t === 'open' ? 'You open the back flue. The furnace draws through it and burns brighter, and hot air goes past the little room behind it.' : 'You shut the back flue. The furnace settles down.', 'muted');
      } },
      { label: 'leave it', fn: () => {} },
    ]);
  }
  function sluiceWheel(e, z) {
    const d = ev().dampers, to = d.sluice === 'shut' ? 'open' : 'shut';
    G.ui.say('the sluice', sluiceDesc(), [
      { label: to + ' the sluice', fn: () => {
        const w = ws(), t = w.eve.dampers.sluice === 'shut' ? 'open' : 'shut';
        if (!EV.setDamper(w, 'sluice', t).ok) return;
        console.log('[works] sluice', t);
        after(z, t === 'shut' ? 'You shut the sluice. Water backs up along the drain until it\'s over the floor.' : 'You open the sluice, and the drain empties with a long gurgle.', 'muted');
      } },
      { label: 'leave it', fn: () => {} },
    ]);
  }
  const sluiceDesc = () => 'A wheel that lifts the drain\'s gate. It\'s ' + (ev().dampers.sluice === 'shut' ? 'shut' : 'open') + '.';
  const DRAIN_DESC = 'A brick channel under the vaults, dry, with an empty frame where a sluice gate used to be. It runs west, out towards the sand cut.';
  function drainBump(e, z) {
    const w = ws();
    if (w.eve.dampers.sluice !== null) return W.logOnce('works:gate', 'The gate you made from ironstone sits in the frame. The wheel by the wall lifts it.', 'muted');
    const have = w.eve.yard.iron + G.qty('ironstone');
    G.ui.say('the drain', DRAIN_DESC + (w.eve.found.coldvault ? '' : '\n\nYou haven\'t been through to the vaults yet, so you can\'t tell what the drain is for.'), [
      btn('hang a gate (' + T.SLUICE_IRON + ' old iron or ironstone)', have >= T.SLUICE_IRON && w.eve.found.coldvault, () => {
        const r = paid((inv) => EV.hangGate(ws(), inv));
        if (!r.ok) return after(z, r.why === 'iron' ? 'A gate would take ' + T.SLUICE_IRON + ' lumps of old iron or ironstone. The yard and your satchel have ' + (ws().eve.yard.iron + G.qty('ironstone')) + ' between them.' : 'You can\'t tell what the drain is for yet.', 'c-bad');
        console.log('[works] sluice gate hung; yard iron', ws().eve.yard.iron, 'satchel', G.qty('ironstone'));
        after(z, 'You hammer the ironstone flat enough to make a gate and drop it into the frame. It fits well enough.');
      }),
      { label: 'leave it', fn: () => {} },
    ]);
  }

  // the day book (1.1): six pages in one conversation; afterwards a reminder with a choice to read it all again.
  // After dawn a new last page is read once by itself on the next read (1.3).
  const PAGES = [
    'THE EVENING ROUND. Lanterns out by six and back by seven, and every one of them initialled. O.F., clerk.',
    'Loose flies don\'t keep. Anything that has to burn tomorrow night goes down to the vaults first and sits in the dark until it holds its light. Forty minutes for a full vault, less for a few jars, or it isn\'t settled.',
    'COLD VAULT: gallery damper shut and the drain open, or the damp gets in. White. DAMP VAULT: drain shut. Blue. WARM VAULT: back flue open. Gold, and the furnace pays for it.',
    'Regulars: the ferry, the goat woman up on the hill, the stargazer, and the town hall steps. The town hall wants gold every time and pays late every time.',
    'The back flue is full of soot to the top again. We need a goat.',
    'Night store: shut. Don\'t open it for anybody, and that includes the mayor.',
  ];
  const DAWN_PAGE = 'Lanterns back by seven. Refit what came back empty and send it out again. They pay on the first one back up.';
  function readBook(e, z) {
    const w = ws();
    const first = !w.eve.found.daybook;
    EV.readBook(w);
    const pages = () => PAGES.concat(w.eve.dawnSeen ? [DAWN_PAGE] : []).map((text) => ({ who: 'the day book', text }));
    if (first) { console.log('[works] read the day book'); if (w.eve.dawnSeen) z.data.dawnPage = true; G.ui.dialog(pages()); after(z); return; }
    if (w.eve.dawnSeen && !z.data.dawnPage) {
      z.data.dawnPage = true; console.log('[works] read the day book\'s dawn page');
      return G.ui.say('the day book', 'There\'s a new page at the back:\n\n' + DAWN_PAGE);
    }
    G.ui.say('the day book', 'The day book, open at the page with the most thumbprints on it:\n\n' + PAGES[2], [
      { label: 'read it all again', fn: () => G.ui.dialog(pages()) },
      { label: 'close it', fn: () => {} },
    ]);
  }

  const STOCK_LOG = 'You carry it all up to the yard: ' + T.STOCK.broken + ' pieces of broken glass, ' + T.STOCK.frames + ' lantern frames, ' + T.STOCK.panes + ' panes, ' + T.STOCK.jars + ' jars and ' + T.STOCK.iron + ' lumps of old iron.';
  function stockBump(e, z) {
    if (ev().stockTaken) return;
    G.ui.say('the works\' old stock', 'Broken lantern glass swept into a heap, a stack of old lantern frames, a crate of storm panes, a row of empty jars and a pile of old iron. Nobody threw any of it away.', [
      { label: 'carry it up to the yard', fn: () => {
        const r = EV.takeStock(ws()); if (!r.ok) return;
        console.log('[works] old stock to the yard:', JSON.stringify(T.STOCK));
        after(z, STOCK_LOG);
      } },
      { label: 'leave it', fn: () => {} },
    ]);
  }
  function sparesBump(e, z) {
    const w = ws(), c = T.SHELVES.buy, all = EV.shelvesAll(w.eve);
    const lines = [w.eve.shelfFree ? w.eve.shelfFree + ' spare ' + G.pl(w.eve.shelfFree, 'shelf', 'shelves') + ' stacked against the wall. They go up in any vault you can get into.' : 'There are no spare shelves left in here. They\'re all up in the vaults.',
      'There are ' + all + ' shelves in the undercroft altogether' + (all >= T.SHELVES.max ? ', which is as many as the vaults have room for.' : '.')];
    const choices = [];
    if (all < T.SHELVES.max) choices.push(btn('have a new shelf made (' + c.plain + ' plain glass, ' + fmt(c.ff) + ' fireflies)', w.eve.yard.plain >= c.plain && G.state.fireflies >= c.ff, () => {
      const r = paid((inv) => EV.buyShelf(ws(), inv));
      if (!r.ok) return after(z, r.why === 'cost' ? 'A new shelf takes ' + c.plain + ' plain glass from the yard and ' + fmt(c.ff) + ' fireflies.' : 'The vaults have no room for another shelf.', 'c-bad');
      console.log('[works] bought a shelf; now', EV.shelvesAll(ws().eve), 'in all,', ws().eve.shelfFree, 'spare');
      after(z, 'A new shelf comes down the steps, with glass let into the top so the jars stand level. It goes on the stack in the office.');
    }));
    choices.push({ label: 'leave them', fn: () => {} });
    G.ui.say('the spare shelves', lines.join('\n\n'), choices);
  }
  function puddingBump(e, z) {
    G.ui.say('Pudding', 'Hester\'s goat. She\'s looking at the soot.', [
      { label: 'let her at it', fn: () => {
        const r = EV.letPudding(ws()); if (!r.ok) return;
        console.log('[works] Pudding ate the back flue clear');
        W.log('Pudding eats the soot out of the back flue, and the brush with it. Behind it there\'s a small room, and a draught you can feel from the furnace.', 'c-ff');
        after(z, 'Pudding goes home with soot on her nose.', 'muted');
      } },
      { label: 'leave her be', fn: () => {} },
    ]);
  }

  // ---------------------------------------------------------------- entities
  // shelf positions (10 per vault, along the walls); bumping any opens its vault's dialog
  const SHELF_AT = {
    cold: [[56, 1], [59, 1], [62, 1], [65, 1], [68, 1], [56, 8], [58, 8], [65, 8], [67, 8], [69, 8]],
    damp: [[24, 17], [27, 17], [30, 17], [40, 17], [44, 17], [24, 20], [29, 20], [34, 20], [39, 20], [44, 20]],
    warm: [[57, 17], [59, 17], [65, 17], [67, 17], [57, 20], [59, 20], [61, 20], [63, 20], [65, 20], [67, 20]],
  };
  const DOOR_AT = { cold: [53, 5], damp: [34, 16], warm: [62, 17] };
  const shelfSpecs = [];
  for (const v in SHELF_AT) SHELF_AT[v].forEach(([x, y], i) => shelfSpecs.push({ kind: 'thing', id: 'eve_shelf_' + v + i, vault: v, idx: i, x, y, solid: true, verb: 'look at the shelves', glyph: '_', color: '#3a362e', name: 'a shelf bracket', onBump: (e, z) => vaultDialog(v, z) }));
  // a jar's place on the shelves: the first jars fill the first shelves
  function refreshShelf(e, w) {
    const vt = w.eve.vaults[e.vault];
    if (e.idx >= vt.shelves) { e.glyph = '_'; e.color = '#4a463e'; e.name = 'an empty bracket'; e.desc = 'Two iron brackets on the wall with nothing on them. A shelf would go here.'; }
    else if (e.idx >= vt.jars.length) { e.glyph = '▭'; e.color = '#8a7a60'; e.name = 'a shelf'; e.desc = 'A bare shelf with room for one jar.'; }
    else {
      const done = vt.jars[e.idx] >= T.SETTLE - 1e-9;
      e.glyph = '▣'; e.color = JARC[e.vault][done ? 1 : 0]; e.name = done ? 'a jar of settled fireflies' : 'a jar of fireflies';
      e.desc = done ? 'The fireflies in this jar have gone dim and stopped moving. It\'s ready to go up.' : 'A stoppered jar of fireflies on a shelf, still moving about.';
    }
    e._rgb = W.rgb(e.color);
  }
  function refreshDoor(e, w) {
    const v = e.vault, vt = w.eve.vaults[v];
    const working = EV.vaultOpen(w, v) && vt.jars.some((s) => s < T.SETTLE - 1e-9) && !EV.why(w, v);
    e.light = working ? W.light({ radius: 3, color: VLIGHT[v], intensity: 0.9, flicker: 0.08 }) : null;
    e.color = working ? VLIGHT[v] : '#5a5040'; e._rgb = W.rgb(e.color);
  }
  // things that come and go with the state: present -> drawn and (if solid) blocking. Never made present on the player.
  const PRESENT = {
    eve_sluice: (w) => w.eve.dampers.sluice !== null,
    eve_chute_damp: (w) => EV.hatchReach(w, 'damp'),
    eve_hatch_warm: (w) => !!w.eve.pudding,   // not EV.hatchReach: its clear-gallery part is about walking there, which the smoke already stops
    eve_pudding: (w) => !!(w.eve.orders.hester1 && !w.eve.pudding),
  };
  function refreshAll(z) {
    if (!z || z.id !== ZID) return;
    const w = ws(), p = z.player;
    for (const e of z.entities) {
      if (e.vault && e.id.startsWith('eve_shelf_')) refreshShelf(e, w);
      else if (e.vault) refreshDoor(e, w);
      else if (PRESENT[e.id]) {
        const on = PRESENT[e.id](w);
        if (on && e.hidden && e.x === p.x && e.y === p.y) continue;
        e.hidden = !on; e.solid = on;
      } else if (e.id === 'eve_backflue') {
        const clear = !!w.eve.pudding;
        e.solid = !clear; e.glyph = clear ? '▼' : '▓'; e.color = clear ? '#4a4038' : '#2a2622'; e._rgb = W.rgb(e.color);
        e.name = 'the back flue'; e.verb = null;
        e.desc = clear ? 'A narrow brick flue with the soot eaten off the walls. It goes down to the little room behind the furnace.' : 'A second flue going off behind the furnace, packed solid with old soot.';
      } else if (e.id === 'eve_cullet') {
        // once it's carried up there's nothing left in the corner
        e.hidden = !!w.eve.stockTaken; e.solid = !w.eve.stockTaken;
      }
    }
    z.invalidate();
  }

  const NIGHT_DESC = () => (ev().evening ? 'The iron door marked NIGHT STORE, still locked. Since you lit the evening lamp it has been warm to touch.' : 'An iron door with NIGHT STORE painted across it in white. It\'s locked, and there\'s no keyhole on this side.');
  const ENTITIES = [
    { kind: 'exit', id: 'eve_stair', x: STAIR.x, y: STAIR.y, glyph: '<', color: '#c8b088', name: 'the steps up', desc: 'Stone steps up to the great hall.', to: 'works', at: 'hatch' },
    { kind: 'thing', id: 'eve_daybook', x: 11, y: 2, glyph: '▤', color: '#c8b088', name: 'the clerk\'s desk', verb: 'read the day book',
      desc: 'A tall desk with a stool, and a ledger chained to it so nobody could walk off with it.', onBump: readBook },
    { kind: 'thing', id: 'eve_cullet', x: 12, y: 5, glyph: '▒', color: '#a0b0a8', name: 'the works\' old stock', verb: 'carry it up',
      desc: 'Broken lantern glass swept into a heap, a stack of old lantern frames, a crate of storm panes, a row of empty jars and a pile of old iron. Nobody threw any of it away.',
      sprite: ['∴∴∴', '╫▒◦'], spriteAnchor: { x: 0, y: 1 }, footprint: true, spriteColor: (ch) => (ch === '∴' ? '#8ab0a0' : ch === '◦' ? '#9ab0c0' : ch === '╫' ? '#8a6a48' : null),
      onBump: stockBump },
    { kind: 'thing', id: 'eve_spares', x: 15, y: 8, glyph: '≡', color: '#8a7a60', name: 'the spare shelves', verb: 'look at them',
      desc: () => ev().shelfFree + ' spare ' + G.pl(ev().shelfFree, 'shelf', 'shelves') + ' stacked against the wall.', onBump: sparesBump },
    { kind: 'thing', id: 'eve_nightstore', x: 1, y: 9, glyph: '▓', color: '#c8c8c0', name: 'a door marked NIGHT STORE', verb: 'look at it',
      sprite: ['▓▓'], spriteAnchor: { x: 0, y: 0 }, footprint: true, desc: NIGHT_DESC,
      onBump: (e, z) => { const w = ws(); const first = !w.eve.found.nightstore; EV.seeNightStore(w); if (first) console.log('[works] found the NIGHT STORE door'); W.log(NIGHT_DESC(), 'muted'); after(z); } },
    { kind: 'thing', id: 'eve_galwheel', x: 19, y: 5, glyph: '¤', color: '#a09080', name: 'the gallery damper', verb: 'turn it', desc: () => wheelDesc('gal'), onBump: galWheel },
    { kind: 'thing', id: 'eve_galwheel2', x: 55, y: 6, glyph: '¤', color: '#a09080', name: 'the gallery damper\'s other wheel', verb: 'turn it',
      desc: () => 'The other end of the gallery damper\'s chain. Turning this wheel turns the one in the office too. It\'s set to ' + ev().dampers.gal.toUpperCase() + '.', onBump: galWheel },
    { kind: 'thing', id: 'eve_backwheel', x: 60, y: 8, glyph: '¤', color: '#a09080', name: 'the back flue damper', verb: 'turn it', desc: () => (ev().pudding ? wheelDesc('back') : 'An iron wheel like the gallery damper\'s, for the back flue. It\'s rusted in place while the flue is full of soot.'), onBump: backWheel },
    ...['damp', 'warm'].map((v) => ({ kind: 'thing', id: HATCH[v].id, x: HATCH[v].at[0], y: HATCH[v].at[1], glyph: '╤', color: '#a08a60', name: HATCH[v].name, verb: 'load the vault',
      desc: HATCH[v].desc, onBump: (e, z) => vaultDialog(v, z, true), hidden: true, solid: false })),
    { kind: 'thing', id: 'eve_board', x: 6, y: 1, glyph: '▦', color: '#c8c0b0', name: 'the vault board', verb: 'read it',
      desc: 'A slate by the stairs with the three vaults chalked across the top. You keep it up to date as you go.',
      onBump: () => G.ui.say('the vault board', boardText()) },
    { kind: 'thing', id: 'eve_backflue', x: 62, y: 9, glyph: '▓', color: '#2a2622', name: 'the back flue', verb: null, desc: 'A second flue going off behind the furnace, packed solid with old soot.' },
    { kind: 'thing', id: 'eve_pudding', x: 63, y: 8, glyph: 'g', color: '#e8e0d0', name: 'Pudding', verb: 'let her at it', desc: 'Hester\'s goat. She\'s looking at the soot.', onBump: puddingBump, hidden: true, solid: false },
    { kind: 'thing', id: 'eve_drain', x: 6, y: 13, glyph: '╥', color: '#6a6050', name: 'the drain', verb: () => (ev().dampers.sluice === null ? 'hang a gate' : null),
      desc: () => (ev().dampers.sluice === null ? DRAIN_DESC : 'The gate you made from ironstone, sitting in its frame. The wheel by the wall lifts it.'), onBump: drainBump },
    { kind: 'thing', id: 'eve_sluice', x: 3, y: 12, glyph: '¤', color: '#7a90a0', name: 'the sluice', verb: 'turn it', desc: sluiceDesc, onBump: sluiceWheel, hidden: true, solid: false },
    // the vaults' doors: not solid (they stand in the doorways); lit only while the vault is settling jars (2.2)
    ...['cold', 'damp', 'warm'].map((v) => ({ kind: 'thing', id: 'eve_' + v, vault: v, x: DOOR_AT[v][0], y: DOOR_AT[v][1], solid: false, verb: null, glyph: '∩', color: '#5a5040', name: VNAME[v], desc: VDESC[v],
      onBump: (e, z) => vaultDialog(v, z) })),   // not solid, so walking never bumps it; for scripts that bump the spec's ids
    ...shelfSpecs,
  ];

  // ---------------------------------------------------------------- the zone
  // smoke: thick while its damper is open, thinning while the core's cool-down runs (the gallery 'k', the back flue 'j')
  const smokeDesc = (R) => () => (!R.on(ws()) && R.cool(ws()) > 0 ? 'The smoke is thinning out. Give it a minute.' : 'Hot smoke from the furnace, filling the passage. You can\'t breathe in that.');
  G.registerZone({
    id: ZID, name: 'the undercroft', scale: 2, map: MAP, music: 'lantern-works', ambient: 0.02, ambientColor: '#8a8070', dayDark: true,
    spawn: ARRIVE, entries: { stair: ARRIVE },
    legend: {
      '#': { tile: '#', name: 'a brick wall', color: ['#4a3a30', '#463830', '#503e34'], desc: 'Old brick, black with soot.' },
      '.': { tile: '.', glyph: '.', name: 'flagstones', color: ['#5a564e', '#545048'], desc: 'Cold flagstones, swept at some point.' },
      G: { tile: '.', glyph: '.', name: 'the flue gallery', color: ['#3a3430', '#36302c'], desc: 'A long brick passage under the great hall, black with soot.' },
      F: { tile: '.', glyph: '.', name: 'the back flue', color: ['#3a3430', '#36302c'], desc: 'A narrow brick flue with the soot eaten off the walls.' },
      k: { tile: '#', name: 'flue smoke', glyph: '░', color: '#4a4a4a', desc: smokeDesc(REGIONS[0]) },
      j: { tile: '#', name: 'flue smoke', glyph: '░', color: '#4a4a4a', desc: smokeDesc(REGIONS[1]) },
      r: { tile: '.', glyph: '_', name: 'the drain', color: ['#4e4a44', '#48443e'], desc: 'A brick channel, dry, with a line of old silt along the bottom.' },
      q: { tile: '^', name: 'the flooded drain', glyph: '≈', color: '#2a4a6a', desc: 'Cold water right up to the top of the channel.' },
      s: { tile: '.', name: 'stone steps', glyph: '▿', color: '#6a6458', desc: 'Steps going down to the drain.' },
      c: { tile: '.', glyph: '.', name: 'the cold vault', color: ['#5a6068', '#565c64'], desc: 'A low room with frost on the stone shelves.' },
      d: { tile: '.', glyph: '.', name: 'the damp vault', color: ['#4a5a50', '#46564c'], desc: 'A low room that drips. The shelves have gone green.' },
      m: { tile: '.', glyph: '.', name: 'the warm vault', color: ['#6a5a48', '#665644'], desc: 'A small room behind the back flue, as warm as standing by an oven door.' },
      b: { tile: '.', glyph: '.', name: 'the back flue', color: '#3a3430', desc: 'The mouth of the back flue, in the vault\'s south wall.' },
    },
    entities: ENTITIES,
    onEnter(z) {
      const w = ws();
      if (!w.eve.found.under) W.log('It\'s cold down here and it smells of soot. The furnace\'s flues run under the floor above your head.', 'muted');
      EV.descend(w);
      syncTiles(z); refreshAll(z);
      if (G.works.eveChanged) G.works.eveChanged('under');
      console.log('[works] undercroft: enter; dampers', JSON.stringify(w.eve.dampers), 'vaults', JSON.stringify(Object.fromEntries(Object.entries(w.eve.vaults).map(([k, v]) => [k, v.shelves + ' shelves, ' + v.jars.length + ' jars']))));
    },
    onFrame(z) {
      // tiles follow the core every frame (cheap: only cells whose state differs change); the cold vault is found by walking in
      const w = ws(), p = z.player;
      const key = p.x + ',' + p.y + '|' + REGIONS.map((R) => clearCols(R, w)).join(',');
      if (key !== z._tk) { z._tk = key; syncTiles(z); }
      if (!w.eve.found.coldvault && p.x >= 52 && p.y <= 8 && EV.walkGallery(w).ok) { console.log('[works] walked the gallery to the cold vault'); after(z); }
    },
    onTick(z) {
      const w = ws();
      const e = w.eve, d = e.dampers;
      const key = ['cold', 'damp', 'warm'].map((v) => e.vaults[v].shelves + ':' + e.vaults[v].jars.map((s) => (s >= T.SETTLE - 1e-9 ? 1 : 0)).join('')).join('/')
        + '|' + [z.player.x, z.player.y, e.shelfFree, d.gal, d.back, d.sluice, e.pudding, !!e.orders.hester1, e.stockTaken, !!w.done, e.heatRatio > 0].join(',');
      if (key !== z._ek) { z._ek = key; refreshAll(z); }
    },
  });

  // ---------------------------------------------------------------- load-time check: every vault door and wheel can be walked to
  // from the stair with every region clear (a broken map throws here, naming what can't be reached)
  (function checkMap() {
    const solidCh = new Set(['#', ' ', 'k', 'j', 'q']);
    const block = new Set();
    for (const e of ENTITIES) if (e.solid !== false && e.kind !== 'exit' && !(e.id === 'eve_backflue') && !PRESENT[e.id] && !e.vault) {
      for (let j = 0; j < (e.sprite ? e.sprite.length : 1); j++) for (let i = 0; i < (e.sprite ? e.sprite[j].length : 1); i++) block.add((e.y + j - (e.spriteAnchor ? e.spriteAnchor.y : 0)) * MW + e.x + i - (e.spriteAnchor ? e.spriteAnchor.x : 0));
    }
    for (const e of shelfSpecs) block.add(e.y * MW + e.x);
    for (const id in PRESENT) { const e = ENTITIES.find((q) => q.id === id); block.add(e.y * MW + e.x); }
    const seen = new Set([ARRIVE.y * MW + ARRIVE.x]), q = [ARRIVE];
    while (q.length) {
      const c = q.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = c.x + dx, y = c.y + dy, k = y * MW + x;
        if (x < 0 || y < 0 || x >= MW || y >= MH || seen.has(k) || block.has(k) || solidCh.has(MAP[y][x])) continue;
        seen.add(k); q.push({ x, y });
      }
    }
    const nextTo = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has((y + dy) * MW + x + dx));
    const must = [['the cold vault door', 53, 5, true], ['the damp vault door', 34, 16, true], ['the warm vault door', 62, 17, true], ['the stair', STAIR.x, STAIR.y, true]];
    for (const e of ENTITIES) if (e.solid !== false || PRESENT[e.id]) if (e.kind === 'thing' && !e.sprite) must.push([e.id, e.x, e.y, false]);
    must.push(['the NIGHT STORE door', 1, 9, false], ['the old stock', 12, 5, false]);
    for (const [what, x, y, stand] of must) if (stand ? !seen.has(y * MW + x) : !nextTo(x, y)) throw new Error('[works] undercroft map: ' + what + ' at ' + x + ',' + y + ' can\'t be reached from the stair');
  })();
})();
