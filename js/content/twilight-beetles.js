// Gloaming beetles: the twilight realm's second currency, beside fireflies (docs/wiki/43-twilight-wood.md "Gloaming
// beetles"; numbers in TWILIGHT_TUNING.BEETLES and .PRICES). Owner, 2026-12-19: players arrive here with millions of
// fireflies and nothing to spend them on; a second currency that only playing the realm earns "helps alleviate the
// hoarding issue, forces the player to interact with the new area, and provides a second thing to do". Most worthwhile
// things here cost both. One kind of beetle only (owner: "idk about multiple beetle types").
//
// What this file adds:
//   - the item `gloambeetle` and a "beetles" row in the HUD of every twilight zone (zoneDef.stock)
//   - beetles out in the grass of the glade and the bramble path (kind `twbeetle`): they run from you a few times, you
//     catch one by stepping on it, and a caught one's spot has a beetle again after BEETLES.refill seconds of play
//   - the evening round's lanterns (kind `twround`): cold until you light one with fireflies and beetles; a lit one
//     draws a beetle of its own and makes the beetles near it come back sooner
//   - beetles in the bone creatures' ribs (enemy drops) and in the trail caches (twilight-house.js TRAILS)
//   - Oswin's trade (shop `oswin`, opened from his talk in twilight-house.js) and his count of beetles traded
(function () {
  const W = G.world, T = TWILIGHT_TUNING, BT = T.BEETLES, PR = T.PRICES;
  const BEETLE = 'gloambeetle', BLUE = '#8ab0ff', PINK = '#e890c8';
  const cost = (k) => ({ fireflies: PR[k][0], items: { [BEETLE]: PR[k][1] } });

  G.registerItem({ id: BEETLE, name: 'a gloaming beetle', plural: 'gloaming beetles', color: BLUE,
    desc: 'A beetle the size of your thumbnail. Its back is the colour of the sky here, blue at one end and pink at the other, and it never sits still.' });
  G.registerItem({ id: 'twroundlamp', name: 'a round lantern', slot: 'lantern', stats: { light: 7 }, color: '#ffd27a', lightColor: '#ffe0b0',
    desc: 'A lantern from the evening round at the lantern works, the kind Oswin carried. It burns brighter than anything you can buy at home, and the beetles don\'t run from it.' });
  G.registerItem({ id: 'twsword', name: 'a bone warrior\'s sword', slot: 'weapon', stats: { atk: 34 }, color: '#d8d0c0',
    desc: 'A long sword from one of the garden\'s bone warriors, cleaned up and sharpened. It\'s lighter than it looks.' });
  G.registerItem({ id: 'nagacoat', name: 'a coat of naga scales', slot: 'armor', stats: { def: 18, hp: 60 }, ability: 'slippery', graded: { by: 'naga', pct: 0.06, stats: (n) => (n >= 2 ? { hp: 25 } : null) }, color: '#6ac08a', does: () => 'nothing can hold on to you for long, and a blow that would knock you down slides you along on your feet' + (G.grades.of('nagacoat') >= 4 ? '; nothing can hit you while you slide' : '') + (G.grades.of('nagacoat') >= 7 ? ', and some of every blow goes back into whoever gave it' : ''),
    desc: 'A long coat of green and gold scales, sewn by Oswin with a needle that will go through anything. It slides off whatever takes hold of it.' });
  // Oswin's own food: the realm's big heal (owner 2026-12-19: "better / more consumables ... we expect the player to have")
  G.registerItem({ id: 'twbroth', name: 'a jar of evening broth', plural: 'jars of evening broth', heal: 220, color: '#c89a60',
    desc: 'A jar of Oswin\'s broth, made from what he grows behind the house. It\'s still warm, and it stays warm. (heals 220)' });
  G.registerNote({ id: 'n_twbeetles', cat: 'creatures', title: 'gloaming beetles',
    text: 'Little beetles in the grass in the twilight realm, the colour of the sky. They run if you come at them, but not far. Oswin wants every one I can catch, and he will trade for them.' });

  const isTw = (id) => id === 'twilight' || /^tw_/.test(id);
  const mem = (z) => (z.data.beetles = z.data.beetles || {});
  // the round's lanterns keep their own record, not the engine's `lit` (G.econ.litLamps counts every `lit` entry for the
  // lamplighters' society: income and wax for lamps; review 2026-12-19)
  const litRec = (z) => (z.data.round = z.data.round || {});
  const near = (a, b, r) => Math.abs(a.x - b.x) <= r && Math.abs(a.y - b.y) <= r;

  // ---------------------------------------------------------------- where things go (read from each zone's map)
  // the round's lanterns stand at the edge of the way; targets are rough, the nearest path-edge cell is used
  const LAMPS = { twilight: [[73, 14]], tw_path: [[73, 64], [60, 116], [86, 96]], tw_back: [[62, 24]], tw_grove: [[44, 24]] };
  const isWood = (id) => /^tw_wood_/.test(id);
  const GRASS = { twilight: '",b', tw_path: '"b.', tw_back: ',fb', tw_grove: ',b' };
  // in the wood (docs/wiki/43, design review 2026-12-19): spots at least 5 units from every gap, and a beetle never
  // strays more than BT.homeWood units from its spot, so a chase can't carry you onto a gap (a step of the code)
  // a zone can say it itself: grass: the map characters beetles may sit on, beetles: how many, round: [[x, y]] of its lanterns
  const grassOf = (id) => GRASS[id] || (isWood(id) ? ',b' : '') || G.data.zones[id].grass || '';
  const charAt = (def, x, y) => (def.map[y] && def.map[y][x]) || ' ';
  function lampCells(def) {
    // a zone's own `round`: exactly where it says, with a beetle beside it where there's grass
    if (def.round) return def.round.map(([x, y]) => ({ at: { x, y }, beetle: [[2, 0], [-2, 0], [0, 1], [0, -1], [3, 0], [-3, 0]].map(([a, b]) => ({ x: x + a, y: y + b })).find((c) => def.beetles && grassOf(def.id).includes(charAt(def, c.x, c.y))) || null }));
    return (LAMPS[def.id] || []).map(([tx, ty]) => {
      let best = null, bd = 1e9;
      for (let y = 1; y < def.map.length - 1; y++) for (let x = 1; x < def.map[y].length - 1; x++) {
        if (charAt(def, x, y) !== ':') continue;
        if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => charAt(def, x + a, y + b) !== ':' && charAt(def, x + a, y + b) !== '.')) continue;
        const d = Math.hypot(x - tx, (y - ty) * 1.8); if (d < bd) { bd = d; best = { x, y }; }
      }
      if (!best) throw new Error('[beetles] no path edge near ' + tx + ',' + ty + ' in ' + def.id);
      // the lantern's own beetle: on the path two cells in from it
      const inward = [[2, 0], [-2, 0], [0, 1], [0, -1]].map(([a, b]) => ({ x: best.x + a, y: best.y + b })).find((c) => charAt(def, c.x, c.y) === ':');
      return { at: best, beetle: inward };
    });
  }
  function spotCells(def, n, avoid) {
    let seed = 7919 * def.id.length + 104729, out = [];
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const cand = [], map = def.map, grass = grassOf(def.id);
    for (let y = 2; y < map.length - 2; y++) for (let x = 2; x < map[y].length - 2; x++) if (grass.includes(map[y][x] || ' ')) cand.push({ x, y });
    const R = isWood(def.id) ? 15 : 8;   // cells: in the wood, five units clear of every way out
    for (let tries = 0; out.length < n && tries < 4000; tries++) {
      const c = cand[Math.floor(r() * cand.length)];
      if (avoid.some((a) => near(a, c, R)) || out.some((o) => near(o, c, 14))) continue;
      out.push(c);
    }
    if (out.length < n) console.log('[beetles] only', out.length, 'of', n, 'spots fit in', def.id);
    return out;
  }

  // ---------------------------------------------------------------- the round's lanterns
  // where you wake: the hedge maze keeps its own record, any other zone with `wakes` the realm's (realm/rails.js)
  const wakes = (z) => z.id === 'tw_maze' || !!z.def.wakes, wakeBy = (z, e) => (z.id === 'tw_maze' ? G.twilight.wakeHere(z, e) : G.realm.wakeRound(z, e));
  function lightRound(e, z, silent) {
    e.isLit = true; e.solid = false; e.ownLight = true;   /* it lights the ground in a lightCap zone too */ e.color = '#ffd27a'; e._rgb = W.rgb(e.color);
    e.light = W.prepLight({ radius: 5 * z.scale * W.LAMP_GROW, _scaled: true, color: '#ffc880', flicker: 0.12, intensity: 1.3 });
    litRec(z)[e.id] = true;
    if (silent) return;
    z.invalidate();
    console.log('[beetles] round lantern lit', e.id, 'in', z.id);
    if (z.id === 'tw_maze') { G.twilight.wakeHere(z, e); return W.log('The lantern takes, and the hedges round it come up out of the dark and stay there. You\'d find your way back to this one.', 'c-ff'); }
    const b = z.def.entities.find((s) => s.lamp === e.id);
    if (wakes(z)) { wakeBy(z, e); W.log('The lantern takes, and it throws a round of yellow light on the ground. You\'d find your way back to this one.' + (b ? ' Something small and blue comes walking in towards it.' : ''), 'c-ff'); if (b && !z.find(b.id)) z.spawn(Object.assign({}, b)); return; }
    W.log('The lantern takes. Its light goes a long way out over the ' + (z.id === 'tw_path' ? 'brambles' : 'grass') + ', and something small and blue comes walking in towards it.', 'c-ff');
    // its beetle comes now, not on the next visit
    if (b && !z.find(b.id)) z.spawn(Object.assign({}, b));
  }
  G.registerEntityKind('twround', {
    layer: 2, remember: true, verb: (e) => (e.isLit || G.inCombat ? null : 'light it'),   // no offer in a fight: onBump turns it down then
    defaults: { glyph: 'i', color: '#b0a48c', solid: true, name: 'a lantern post' },
    init(e, z) { if (litRec(z)[e.id]) lightRound(e, z, true); e.watchT = 0; },
    // the zone's first lantern also keeps the grass stocked while you're here (playtest 2026-12-19: beetles only came
    // back when you left and came in again, so a lit lantern looked like it did nothing)
    onTick(e, dt, z) {
      if (!/0$/.test(e.id) || (e.watchT -= dt) > 0) return;
      e.watchT = BT.watchEvery;
      for (const s of z.def.entities) {
        if (s.kind !== 'twbeetle' || z.find(s.id) || (s.lamp && !litRec(z)[s.lamp])) continue;
        const t = mem(z)[s.id], lamp = lampNear(s, z);
        if (t != null && G.state.playTime - t < (lamp ? BT.refillLit : BT.refill)) continue;
        // near a lit lantern it walks in from the lantern, where you can see it come
        const b = z.spawn(Object.assign({}, s, lamp && !s.lamp ? { x: lamp.x, y: lamp.y } : {}));
        if (b && lamp && !s.lamp) { b.walkTo = { x: s.x, y: s.y }; b.walked = 0; b.home = { x: s.x, y: s.y }; }
        console.log('[beetles] back', s.id, 'in', z.id, lamp ? '(by ' + lamp.id + ')' : '');
      }
    },
    descExtra: (e) => (e.isLit ? 'One of the evening round\'s lanterns, lit again.' : 'An iron post with a lantern hung on it, cold. There\'s a little brass plate on it: EVENING ROUND.'),
    // lit, you can walk over it, and that takes note of it: in a zone with `wakes` you choose where you wake by going there
    onStep(e, z) { if (e.isLit && z.def.wakes) { wakeBy(z, e); W.logOnce('twround:' + e.id, 'The round\'s lantern is lit. You take note of where it stands, to come back to.', 'c-ff'); } },
    onBump(e, z) {
      if (e.isLit) { if (wakes(z)) { wakeBy(z, e); return W.logOnce('twround:' + e.id, 'The round\'s lantern is lit. You take note of where it stands, to come back to.', 'c-ff'); } return W.logOnce('twround:' + e.id, 'The round\'s lantern is lit. Beetles like it.', 'c-ff'); }
      if (G.inCombat) return W.logOnce('twround:' + e.id, 'The lantern swings on its post. This isn\'t the moment to light it.', 'muted');   // brushed past in a fight: no question in the middle of it
      const c = cost('roundLamp');
      G.ui.dialog([{ who: 'a lantern post', text: 'An old lantern from the evening round, cold, with a brass plate that says EVENING ROUND. It takes fireflies to burn, and the wick is the dry, blue kind that only takes from a gloaming beetle.' + (z.id === 'tw_maze' ? ' With this one lit you\'d know this corner again, and you\'d wake up here if anything happened to you.' : wakes(z) ? ' With this one lit you\'d wake up here if anything happened to you.' : '') + '\nLight it with ' + G.costText(c).replace(/, (?=\S+ [^,]*$)/, ' and ') + '?' }], [
        { label: 'light it', fn: () => {
          if (!G.pay(c)) { W.log(G.missingText(G.missingFor(c)), 'c-bad'); return; }
          lightRound(e, z, false);
        } },
        { label: 'not now', fn: () => {} },
      ]);
    },
  });

  // ---------------------------------------------------------------- beetles in the grass
  const lampNear = (e, z) => z.entities.find((o) => o.kind === 'twround' && o.isLit && near(o, e, 6 * z.scale));
  const refillFor = (e, z) => (lampNear(e, z) ? BT.refillLit : BT.refill);
  // a free cell: open ground with nothing on it at all (not an exit, which would send you off before you caught it)
  // a tile that does something when you step on it (a way out of a wood clearing) is never open to a beetle
  const stepTile = (z, x, y) => { const L = z.def.legend && z.def.legend[(z.def.map[y] || '')[x]]; return !!(L && L.onStep); };
  const open = (z, x, y, e) => z.inside(x, y) && !z.tileSolid(x, y) && !stepTile(z, x, y) && !(z.player.x === x && z.player.y === y) && !z.entities.some((o) => o !== e && !o.dead && (W.occupies ? W.occupies(o, x, y) : o.x === x && o.y === y));
  G.registerEntityKind('twbeetle', {
    layer: 1, verb: () => 'catch',
    defaults: { glyph: '•', color: BLUE, solid: false, name: 'a gloaming beetle' },
    init(e, z) {
      if (e.lamp && !litRec(z)[e.lamp]) return false;
      const t = mem(z)[e.id];
      if (t != null && G.state.playTime - t < refillFor(e, z)) return false;
      e.home = { x: e.x, y: e.y }; e.moves = 0; e.runT = 0; e.tw = Math.random() * 3;
      e.light = { radius: 1.8, color: '#a88ae8', intensity: 0.95, flicker: 0.45 };   // brighter: playtest 2026-12-19 found them hard to see in the grass
    },
    onTick(e, dt, z) {
      e.tw += dt;
      const pink = Math.floor(e.tw * 1.6) % 3 === 0;
      if (pink !== e._pink) { e._pink = pink; e.color = pink ? PINK : BLUE; e._rgb = W.rgb(e.color); }
      const p = z.player;
      // coming in from a lantern: a step at a time back to its place in the grass
      if (e.walkTo) {
        e.runT -= dt; if (e.runT > 0) return; e.runT = BT.walkEvery;
        const sx = Math.sign(e.walkTo.x - e.x), sy = Math.sign(e.walkTo.y - e.y);
        const step = [[sx, sy], [sx, 0], [0, sy]].find(([a, b]) => (a || b) && open(z, e.x + a, e.y + b, e));
        if (step) { e.x += step[0]; e.y += step[1]; }
        // there, or the way is shut (brambles): it settles where it is; tries counts so it never wanders forever
        if (!step || (e.x === e.walkTo.x && e.y === e.walkTo.y) || ++e.walked > 60) e.walkTo = null;
        return;
      }
      // they come to the round's light: with Oswin's lantern you can walk right up to them
      if (G.state.equip && G.state.equip.lantern === 'twroundlamp') return;
      if (e.moves >= BT.scurryMoves || !near(p, e, Math.round(BT.scurry * z.scale * (G.hasAbility('catfoot') ? 0.4 : 1)))) return;
      e.runT -= dt; if (e.runT > 0) return;
      // one step to the free neighbour furthest from you, never far from home
      let best = null, bd = Math.hypot(e.x - p.x, (e.y - p.y) * 1.8);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const x = e.x + a, y = e.y + b;
        if ((a || b) && open(z, x, y, e) && near({ x, y }, e.home, (isWood(z.id) ? BT.homeWood : BT.home) * z.scale)) { const d = Math.hypot(x - p.x, (y - p.y) * 1.8); if (d > bd) { bd = d; best = { x, y }; } }
      }
      e.runT = BT.scurryEvery;
      if (!best) return;
      e.x = best.x; e.y = best.y; e.moves++;
      if (e.moves === BT.scurryMoves) z.float(e.x, e.y, '…', BLUE, 0.8);
    },
    onStep(e, z) { take(e, z); },
  });
  // a beetle caught: by you, or fetched by the young raven (by 'raven': the matchbox only counts what you catch yourself)
  function take(e, z, by) {
      const n = 1 + (!by && G.data.items.twmatchbox && G.qty('twmatchbox') && Math.random() < 0.5 ? 1 : 0) + (!by && G.hasAbility('twobeetles') && Math.random() < 1 / 3 ? 1 : 0);   // the beetle box: longlog-people.js
      G.give(BEETLE, n); mem(z)[e.id] = G.state.playTime; z.remove(e);
      z.float(e.x, e.y, '+' + n, BLUE, 1.1);
      const first = !G.state.notes || !G.state.notes.n_twbeetles;
      G.discover('n_twbeetles');
      W.log(first ? 'You cup the little beetle in your hands. Its back is blue at one end and pink at the other, like the sky. You keep it.' : by ? 'The young raven brings you a gloaming beetle.' : n > 1 ? 'You catch a gloaming beetle, and there\'s another one with it.' : 'You catch a gloaming beetle.', 'c-acc');
      console.log('[beetles] caught', e.id, 'in', z.id, by || '', '; carrying', G.qty(BEETLE));
  }

  // ---------------------------------------------------------------- the zones: spots, lanterns, the HUD row
  const fitted = new Set();
  // once for every twilight zone: now, and at boot for the ones registered after this file
  function fit(zid) {
    if (!isTw(zid) || fitted.has(zid)) return; fitted.add(zid);
    const def = G.data.zones[zid];
    const prev = def.stock;
    def.stock = (z) => (prev ? prev(z) || [] : []).concat(G.qty(BEETLE) || (G.state.notes && G.state.notes.n_twbeetles)
      ? [{ glyph: '•', color: BLUE, name: 'beetles', n: G.qty(BEETLE) }] : []);
    if (!LAMPS[zid] && !BT.spots[zid] && !def.round && !def.beetles) return;
    if (!def.lateMap) return place(zid, def);
    // a map that isn't drawn yet (G.mapkit.late): worked out when somebody first asks what's in the zone; from then on `entities` is a plain list
    const own = def.entities, more = [], plain = (v) => Object.defineProperty(def, 'entities', { value: v, writable: true, enumerable: true, configurable: true });
    waiting.set(def, more); Object.defineProperty(def, 'authored', { get: () => own.concat(more) });   // what its own files put there, for whoever goes through every zone at boot (economy.js)
    Object.defineProperty(def, 'entities', { enumerable: true, configurable: true, get() { waiting.delete(def); plain(own); place(zid, def); return (def.entities = def.entities.concat(more)); }, set: plain });
  }
  // one more thing in a zone, from a file that loads after this one: it doesn't make a waiting zone draw its map
  const waiting = new Map(), add = (def, e) => { if (waiting.has(def)) waiting.get(def).push(e); else def.entities = (def.entities || []).concat([e]); };
  function place(zid, def) {
    const lamps = lampCells(def), avoid = [def.spawn].concat(Object.values(def.entries || {}), lamps.map((l) => l.at)).filter(Boolean);
    // in the wood, every cell of every gap (they are six cells wide): spots keep five units from all of them
    if (isWood(zid)) def.map.forEach((row, y) => { for (const m of row.matchAll(/[NESW]/g)) avoid.push({ x: m.index, y }); });
    const add = [];
    lamps.forEach((l, k) => {
      add.push({ kind: 'twround', id: 'tw_round_' + zid + k, x: l.at.x, y: l.at.y });
      if (l.beetle) add.push({ kind: 'twbeetle', id: 'tw_beetle_' + zid + '_lamp' + k, x: l.beetle.x, y: l.beetle.y, lamp: 'tw_round_' + zid + k });
    });
    if (def.round) for (const [x, y] of def.round) if (!W.standable(def, x, y)) throw new Error('[beetles] ' + zid + ': the round lantern at ' + x + ',' + y + ' stands in something solid');
    if (def.beetles && !def.grass && !GRASS[zid]) throw new Error('[beetles] ' + zid + ' has beetles and no `grass` (the map characters they sit on)');
    spotCells(def, BT.spots[zid] || def.beetles || 0, avoid).forEach((c, k) => add.push({ kind: 'twbeetle', id: 'tw_beetle_' + zid + '_' + k, x: c.x, y: c.y }));
    def.entities = (def.entities || []).concat(add);
  }
  for (const zid of Object.keys(G.data.zones)) fit(zid);

  // ---------------------------------------------------------------- beetles in the bone creatures
  for (const id of ['twbones', 'twshield', 'twarcher', 'twcaptain', 'twraven']) {
    const d = G.data.enemies[id], dr = d.drops = d.drops || {};
    const q = id === 'twcaptain' ? BT.capt : id === 'twraven' ? BT.raven : 1, chance = q > 1 ? 1 : BT.fight;
    dr.items = (dr.items || []).concat([{ id: BEETLE, q, chance }]);
  }

  // ---------------------------------------------------------------- Oswin's trade
  // He counts every beetle traded (zone data tw_house.counted); what he says as the count grows: twilight-house.js
  const counted = (n) => { const d = G.zoneData('tw_house'); d.counted = (d.counted || 0) + n; console.log('[beetles] Oswin has counted', d.counted); };
  const sale = (id, k, extra) => Object.assign({ id, cost: () => cost(k), onBuy: () => counted(PR[k][1]) }, extra || {});
  G.registerShop({
    id: 'oswin', who: 'Oswin',
    greet: () => G.pick(['Beetles, is it? Let me count them.', 'What can I find you? Most of it\'s from the house. The bones don\'t miss it.', 'Fireflies and beetles. I\'ve no use for one without the other.']),
    poor: 'You\'re short. Come back when you\'ve caught a few more.',
    thanks: () => G.pick(['There. Into the ledger they go.', 'Thank you. I\'ll count them again later, to be sure.']),
    items: [
      sale('twroundlamp', 'lantern', { once: true }),
      sale('twsword', 'sword', { once: true }),
      // the naga's scales, sewn (docs/wiki/44): the only armour with `slippery`
      { id: 'nagacoat', once: true, if: () => G.qty('nagascale') >= T.PLATES.coat.scales, cost: () => ({ fireflies: T.PLATES.coat.ff, items: { [BEETLE]: T.PLATES.coat.beetles, nagascale: T.PLATES.coat.scales } }), onBuy: () => counted(T.PLATES.coat.beetles) },
      sale('healpotion', 'healpotion'),
      sale('honeycake', 'honeycake'),
      sale('ironbark', 'ironbark'),
      sale('twbroth', 'broth'),
    ],
  });
  G.twilight = G.twilight || {};
  G.twilight.beetles = { fit, add, lightRound, take, BEETLE, lampCells, counted };
})();
