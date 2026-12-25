// WHAT ALL THE PLACES SHARE, round the edges: places and gates, waking, loose finds, prices, calls, cards, nights.
// docs/wiki/71-realm-build.md section 4 "Round the edges" is the contract; the design is 60-realm-spec.md. The map sheets are
// rails-map.js, the plates twilight-tortoise.js, the round lanterns twilight-beetles.js. This file may be loaded with any
// number of places missing: whatever isn't registered is left out of the map and can't be gone to.
// Saved: zoneData('tw_realm') = { been: {place: true}, killed: {boss: step it died at}, dry: {boss: wins since a one-off},
// wake: {group: {zone, x, y}}, loose: {group: {item: n}}, looseAt: {group: {zone, x, y}}, left: [{group, zone, x, y, items}], cards: {boss: true} }.
(function () {
  const W = G.world, T = window.REALM_ANCHORS, RL = G.realm = G.realm || {}, TWL = G.twilight, BEETLE = 'gloambeetle';
  const mem = () => G.zoneData('tw_realm'), book = (k) => { const d = mem(); return d[k] || (d[k] = {}); }, log = (...a) => console.log('[realm]', ...a);
  RL.mem = mem;

  // ---------------------------------------------------------------- the bosses (71, section 2)
  const BOSSES = {
    lich: { place: 'lich', flag: 'twLichDead' }, knights: { place: 'hold', flag: 'twKnightsDead' }, urghast: { place: 'tower', flag: 'twUrghastDead', inner: true },
    minotaur: { place: 'laby', flag: 'twMinotaurDead' }, hydra: { place: 'fire', flag: 'twHydraDead', inner: true }, yeti: { place: 'snow', flag: 'twYetiDead' },
    queen: { place: 'ice', flag: 'twQueenDead', inner: true }, giant: { place: 'high', flag: 'twGiantDead' }, dragon: { place: 'dragon', flag: 'twDragonDead' } };
  const boss = (id) => { const b = BOSSES[id]; if (!b) throw new Error('[realm] no boss "' + id + '". There are: ' + Object.keys(BOSSES).join(', ')); return b; };
  RL.BOSSES = BOSSES;
  RL.dead = (id) => !!G.flag(boss(id).flag);
  RL.finished = () => Object.values(BOSSES).filter((b) => b.inner && G.flag(b.flag)).length;   // branches finished, 0 to 3
  const stepOf = (key) => (RL.step ? RL.step(key) : T.BRANCH[key] ? Object.values(BOSSES).filter((b) => b.inner && T.BRANCH[b.place] !== T.BRANCH[key] && G.flag(b.flag)).length : 0);
  // Call it when a boss dies, the first time and in every rematch. Returns { first, got }: got is what a rematch gave.
  // A win over one that was called back says so in the log by itself, after your own line. `won` in RL.rematch changes that.
  RL.beaten = (id, at, how) => {
    const b = boss(id), first = !G.flag(b.flag), step = stepOf(b.place); let got = [];
    if (first) { book('killed')[id] = step; G.setFlag(b.flag); log(id, 'dead for the first time, at step', step); }
    else if (G.data.rematches[id] && G.rematch.called(id)) { got = G.rematch.win(id, Object.assign({ round: G.rematch.wins(id) }, how)); sayWon(id, got); }
    else log(id, 'beaten again, but it was never called: nothing given');
    G.emit('realmboss', id, first, at || null); return { first, got };
  };

  // ---------------------------------------------------------------- places
  const PLACES = {};
  RL.PLACES = PLACES;
  RL.OUTER = ['lich', 'forest', 'swamp', 'snow'];   // these have four turnings of their own in the wood
  RL.place = (d) => {
    if (!d || !d.key || !d.name || !d.zone || !d.arrive) throw new Error('[realm] a place needs key, name, zone and arrive: ' + JSON.stringify(d && d.key));
    if (PLACES[d.key]) throw new Error('[realm] the place "' + d.key + '" is registered twice');
    const p = PLACES[d.key] = Object.assign({}, d, { inside: [...new Set([d.zone].concat(d.inside || []))] });
    if (RL.OUTER.includes(p.key) || p.lost) { TWL.PLACE_AT[p.key] = Object.assign({ zone: p.zone }, p.arrive); const R = window.TWILIGHT_TUNING.REACHABLE; if (!R.includes(p.key)) R.push(p.key); }   // and a lost walk may end there
    return p;
  };
  RL.placeOf = (zone) => Object.values(PLACES).find((p) => p.inside.includes(zone)) || null;
  RL.been = (key) => !!book('been')[key];
  RL.gate = (key) => { const p = PLACES[key], g = p && p.gate ? p.gate() : null; return g ? { open: !!g.open, why: g.why || '' } : { open: true, why: '' }; };
  // to another place's door. at: a cell {x, y} (and `zone`, another of its zones), or the name of an entry of one of its zones
  RL.go = (key, at) => {
    const p = PLACES[key];
    if (!p) { log('no place "' + key + '" yet'); if (W.zone) W.logOnce('realm:nowhere:' + key, 'There\'s no way through here yet.', 'muted'); return false; }
    const g = RL.gate(key); if (!g.open) { log('the way to', key, 'is shut:', g.why); if (g.why) W.log(g.why, 'muted'); return false; }
    const named = typeof at === 'string' && [p.zone, ...p.inside].find((id) => G.data.zones[id] && (G.data.zones[id].entries || {})[at]);   // an entry of any of its zones, the main one first
    const zone = (at && at.zone) || named || p.zone, def = G.data.zones[zone]; if (!def) throw new Error('[realm] the place "' + key + '" has no zone "' + zone + '"');
    const c = typeof at === 'string' ? (def.entries || {})[at] : at && at.x != null ? at : zone === p.zone ? p.arrive : def.spawn;
    if (!c) throw new Error('[realm] ' + zone + ' has no entry "' + at + '"');
    log('to', key, zone, c.x + ',' + c.y); W.goto(zone, c.x, c.y); return true;
  };
  G.on('zone', (id) => { const p = RL.placeOf(id); if (p && !book('been')[p.key]) { book('been')[p.key] = true; log('first time in', p.key); G.emit('realmplace', p.key); } });

  // ---------------------------------------------------------------- waking where you lit a lantern (zone flag `wakes`)
  // The group is the place a zone belongs to; a zone in no place is a group of its own. `wakes: 'name'` names one.
  const groupOf = (def) => { const p = RL.placeOf(def.id); return typeof def.wakes === 'string' ? def.wakes : p ? p.key : def.id; };
  const freeBy = (z, x, y) => [[0, 1], [1, 0], [-1, 0], [0, -1], [2, 0], [-2, 0], [0, 0]].map(([a, b]) => ({ x: x + a, y: y + b })).find((q) => z.inside(q.x, q.y) && !z.blocked(q.x, q.y) && !stepsOff(z, q)) || { x, y };
  const stepsOff = (z, q) => { const L = z.def.legend && z.def.legend[(z.def.map[q.y] || '')[q.x]]; return !!(L && L.onStep); };
  RL.wakeAt = (z, x, y) => {
    const post = z.entities.find((e) => e.kind === 'twround' && Math.abs(e.x - x) <= 3 && Math.abs(e.y - y) <= 2);
    if (post && !post.isLit && TWL.beetles) TWL.beetles.lightRound(post, z, true);   // the one that lights itself for nothing
    const c = z.blocked(x, y) || (z.player.x === x && z.player.y === y) ? (z.player.x === x && z.player.y === y ? { x, y } : freeBy(z, x, y)) : { x, y }, was = book('wake')[groupOf(z.def)];
    if (was && was.zone === z.id && was.x === c.x && was.y === c.y) return;
    book('wake')[groupOf(z.def)] = { zone: z.id, x: c.x, y: c.y }; log('wakes at', z.id, c.x + ',' + c.y);
  };
  // twilight-beetles.js calls this when you light or touch a round lantern in a zone that `wakes`
  RL.wakeRound = (z, e) => { const c = freeBy(z, e.x, e.y); book('wake')[groupOf(z.def)] = { zone: z.id, x: c.x, y: c.y }; log('wakes by', e.id, c.x + ',' + c.y); restHere(); };
  function wakes(def) {
    if (!def.wakes || def._wakes) return; def._wakes = true; const own = def.respawn;
    Object.defineProperty(def, 'respawn', { enumerable: true, configurable: true, get() {
      const w = G.state && ((mem().wake || {})[groupOf(def)]); if (w && G.data.zones[w.zone]) return Object.assign({}, w);
      if (own) return own; const p = RL.placeOf(def.id); return p ? Object.assign({ zone: p.zone }, p.arrive) : { zone: def.id, x: def.spawn.x, y: def.spawn.y };
    } });
  }

  // ---------------------------------------------------------------- loose finds (zone flag `loose`)
  // On you, but not yours until you walk out of the group's zones on foot. The map leaves them lying where you stood inside.
  // Dying keeps them on you and still loose, wherever you wake: walk out again to have them. Never the thing that opens the way.
  let from = null, died = false, byMap = false, freed = 0;   // the group you were in a moment ago; how you left it; finds the pocket has kept this visit
  const looseOf = (z) => (z && z.def.loose) || null, count = (o) => Object.values(o || {}).reduce((a, n) => a + n, 0);
  const many = (id, n) => (n === 1 ? G.item(id).name : n + ' ' + (G.item(id).plural || G.item(id).name)), list = (o) => { const l = Object.keys(o).map((id) => many(id, o[id])); return l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1]; };
  // G.addTune('looseFree', () => 1): the first find of each visit to the group is yours at once (the pocket sewn shut, 71 section 6)
  RL.loose = (id, q = 1) => {
    G.item(id); const z = W.zone, g = looseOf(z); if (!g) { G.give(id, q); return; }
    if (freed < G.tune('looseFree', 0)) { freed++; G.give(id, q); log('not loose: it went in the pocket', id); return; }
    const b = book('loose'), o = b[g] || (b[g] = {}); o[id] = (o[id] || 0) + q; z.float(z.player.x, z.player.y - 1, '+' + many(id, q), G.item(id).color || '#d8e0f0', 1.1);
    book('looseAt')[g] = { zone: z.id, x: z.player.x, y: z.player.y };
    if (!mem().looseTold) { mem().looseTold = true; W.log('You tuck it under your arm. It isn\'t safe in your satchel until you\'ve walked out with it.', 'muted'); }
    log('loose', id, q, 'in', g);
  };
  // all of it is yours now, without walking out with it (the swamp's rope and basket). -> what went up, or null
  RL.looseHome = (g) => { const b = book('loose'), k = g || looseOf(W.zone), o = k && b[k]; if (!o || !count(o)) return null; delete b[k]; for (const id in o) G.give(id, o[id]); log('sent home', JSON.stringify(o)); G.emit('carriedout', k, o); return Object.assign({}, o); };
  RL.looseNow = (g) => Object.assign({}, book('loose')[g || looseOf(W.zone)]);
  function dropLoose(g) {
    const d = mem(), o = d.loose[g], at = book('looseAt')[g]; delete d.loose[g]; if (!at) { for (const k in o) G.give(k, o[k]); return; }
    d.left = (d.left || []).concat([Object.assign({ group: g, items: o }, at)]);
    W.log('What you were carrying is still where you were standing: ' + list(o) + '.', 'c-bad'); G.ui.toast('You left your finds behind.'); log('left behind by the map', JSON.stringify(d.left[d.left.length - 1]));
  }
  G.registerEntityKind('twleft', { layer: 2, verb: () => 'pick it up', defaults: { solid: false, glyph: '&', color: '#d8c890', name: 'what you left here', desc: 'The things you were carrying, in a heap.', light: { radius: 3, color: '#ffd9a0', intensity: 0.8, flicker: 0.2 } },
    onStep(e, z) { z.remove(e); const d = mem(); d.left = (d.left || []).filter((q) => q !== e.lot); for (const id in e.lot.items) RL.loose(id, e.lot.items[id]); W.log('You pick your things up again.', 'c-good'); } });
  G.on('zone', (id, z) => {
    const here = looseOf(z), d = mem();
    for (const g of Object.keys(d.loose || {})) if (g !== here && count(d.loose[g])) {
      if (byMap) dropLoose(g);
      else if (from === g && !died) { const o = d.loose[g]; delete d.loose[g]; for (const k in o) G.give(k, o[k]); W.log('You\'re out, and it\'s yours: ' + list(o) + '.', 'c-good'); log('carried out', JSON.stringify(o)); G.emit('carriedout', g, o); }
    }
    for (const q of d.left || []) if (q.zone === id && here) z.spawn({ kind: 'twleft', id: 'tw_left' + d.left.indexOf(q), x: q.x, y: q.y, lot: q });
    const at = RL.placeOf(id), key = at ? at.key : null; if (died || key !== lastPlace) rest(died ? 'woke' : key ? 'came in' : 'went out'); lastPlace = key;
    if (here !== from) freed = 0; from = here; died = false; byMap = false;
  });
  // ---- a rest: what "once a rest" counts from, everywhere. Going into a place or out of it, waking, and touching a round lantern (at
  // most once a minute, so nobody fights round one). Things that come back with a rest listen: G.on('rested', (why) => ...)
  let lastPlace = null, restAt = -1e9;
  const rest = RL.rest = (why) => { restAt = W.zone ? W.zone.t : 0; restIn = W.zone && W.zone.id; log('a rest:', why); G.emit('rested', why); };
  let restIn = null; const restHere = () => { const z = W.zone; if (z && (restIn !== z.id || z.t - restAt >= 60)) rest('a round lantern'); };
  G.on('load', () => { from = null; died = false; byMap = false; lastPlace = null; restAt = -1e9; restIn = null; });   // another save: nobody walked out of anything
  G.on('frame', () => { const z = W.zone, g = looseOf(z); if (z && z.dying) died = true; else if (g && count((mem().loose || {})[g])) { const p = z.player, at = book('looseAt'); if (!at[g] || at[g].x !== p.x || at[g].y !== p.y || at[g].zone !== z.id) at[g] = { zone: z.id, x: p.x, y: p.y }; } });
  // the boot that goes home (longlog-people.js) is a way out like the map, not on foot. Only if it really sets off
  G.on('boot', () => { const B = G.data.items.twboot; if (!B || B._loose) return; B._loose = true; const use = B.use; B.use = (...a) => { const to = W.goto; W.goto = (...b) => { byMap = true; return to(...b); }; try { return use(...a); } finally { W.goto = to; } }; });
  if (G.worldmap) { const go = G.worldmap.go; G.worldmap.go = (...a) => { byMap = true; try { return go(...a); } finally { byMap = false; } }; }

  // ---------------------------------------------------------------- what the zone flags need, once every zone is there
  // (once a zone: at boot for all of them; a test that registers a room of its own calls it for that room)
  RL.fitZone = (id) => {
    const def = G.data.zones[id]; wakes(def); if (TWL.beetles && TWL.beetles.fit) TWL.beetles.fit(id);
    if (def.loose) { const prev = def.stock; def.stock = (z) => (prev ? prev(z) || [] : []).concat(Object.entries(book('loose')[def.loose] || {}).map(([i, n]) => ({ glyph: '&', color: G.item(i).color || '#d8e0f0', name: G.item(i).name.replace(/^(a|an|the) /, '') + ' (loose)', n }))); }
  };
  G.on('boot', () => { for (const id in G.data.zones) RL.fitZone(id); });

  // ---------------------------------------------------------------- prices
  const region = (key) => { const r = T.PLACE[key]; if (!r) throw new Error('[realm] no prices for "' + key + '"'); return r; };
  RL.price = (key) => { const r = region(key); return key === 'small' ? T.MAIN.small : r === 'branch' ? T.MAIN.branch[Math.min(2, RL.finished())] : T.MAIN[r]; };
  // what a first death or a creature is worth in fireflies: how is 'boss' or 'creature'
  RL.ff = (key, how) => Math.round(RL.price(key) * T.FF[how]);
  const tidy = (n) => { const k = Math.pow(10, Math.max(0, Math.floor(Math.log10(n)) - 1)); return Math.round(n / k) * k; };   // two figures
  // what a call costs, by wins so far (1: the first rematch), as a cost for G.pay and G.costText
  RL.callPrice = (id, wins) => { const n = Math.max(1, wins != null ? wins : G.data.rematches[id] ? G.rematch.wins(id) : 1); return { fireflies: tidy(RL.price(boss(id).place) * T.CALL.share * Math.pow(T.CALL.rise, n - 1)), items: { [BEETLE]: Math.min(40, 8 + 2 * n) } }; };

  // ---------------------------------------------------------------- the sets (71, section 6): numbers, prices, grades, boughs
  const PC = T.PIECES, SET = T.SET, piece = (id) => { const p = PC[id]; if (!p) throw new Error('[realm] no piece "' + id + '" in REALM_ANCHORS.PIECES'); return p; };
  const near = (key) => Object.keys(T.PLACE).some((k) => (k === key || (T.BRANCH[k] && T.BRANCH[k] === T.BRANCH[key]) || (key === 'dragon' && k === 'castle')) && RL.been(k));
  // Registers a piece of gear: you give name, desc, does, ability, meta, color; slot, numbers and grades come from its row
  RL.gear = (d) => {
    const p = piece(d.id); for (const k of ['slot', 'stats', 'graded', 'twoHanded']) if (k in d) throw new Error('[realm] ' + d.id + ': ' + k + ' comes from REALM_ANCHORS.PIECES');
    if (!d.does) throw new Error('[realm] ' + d.id + ' needs `does`: its one effect in a plain sentence');
    if (d.third && typeof d.third !== 'string') throw new Error('[realm] ' + d.id + ': `third` says in a few words what grade 3 adds to its effect'); const o = Object.defineProperties({ slot: p.slot, realm: p.place }, Object.getOwnPropertyDescriptors(d)); if (p.two) { o.twoHanded = true; if (o.attackMul == null) o.attackMul = T.TWO; }
    Object.defineProperty(o, 'stats', { enumerable: true, get: () => (p.slot === 'weapon' ? Object.assign({ atk: T.edge(p.place, G.state ? RL.finished() : 0, p.two) }, p.stats) : p.stats) });
    if (p.by) Object.defineProperty(o, 'graded', { enumerable: true, get: () => (G.data.rematches[p.by] ? { by: p.by, pct: p.slot === 'weapon' ? SET.grade.weapon : SET.grade.other, stats: p.slot === 'weapon' ? undefined : (n) => ({ hp: SET.grade.hp * (n - 1) }) } : undefined) });   // none until its boss can be called back
    return G.registerItem(o);
  };
  // What making a piece costs today. Give shop rows the function: cost: () => RL.costOf('lichsword')
  RL.costOf = (id) => { const p = piece(id); if (!p.mat) throw new Error('[realm] ' + id + ' is found, not made'); return { fireflies: tidy(RL.price(p.place) * SET.share[p.slot]), items: Object.assign(G.data.items[p.mat] ? { [p.mat]: SET.stuff } : {}, { [BEETLE]: SET.beetles[region(p.place)] }) }; };
  // Anything else a place sells or a want asks for. how: 'thing' (changes the log, or is kept) or 'use' (used up)
  RL.costFor = (key, how, items) => { if (how !== 'thing' && how !== 'use') throw new Error('[realm] costFor(..., "thing" or "use"), not ' + how); return { fireflies: tidy(RL.price(key) * SET[how]), items: items || {} }; };
  // Shop rows that raise a piece a grade, for whoever does it: G.addStock('brannoch', RL.gradeStock('lichsword'))
  const SAID = { brannoch: ['It\'s got more of an edge now. ...So has my thumb.', 'No. ...It won\'t take any more of these. I\'d need them off a harder one.'], tansy: ['Arms out. There, that\'s taken.', 'It won\'t hold another stitch, dear. I\'d want stuff off a tougher one.'] };
  RL.gradeStock = (...ids) => ids.map((id) => {
    const p = piece(id), d = G.item(id), n = () => G.grades.of(id), says = SAID[p.who] || ['There. It\'s better than it was.', 'It\'s as good as it\'ll get with these.']; if (!p.grade) throw new Error('[realm] ' + id + ' has no grades');
    const plain = () => (d.baseName || d.name).replace(/^(a|an|the) /, 'the '), at = (g, k) => { const v = d.stats[k] || 0, x = d.graded && d.graded.stats ? d.graded.stats(g)[k] || 0 : 0; return Math.round(v * (1 + (d.graded ? d.graded.pct : 0) * (g - 1))) + x; }, more = () => [...new Set(Object.keys(d.stats).concat('hp'))].filter((k) => at(n() + 1, k) !== at(n(), k)).map((k) => k + ' ' + at(n(), k) + ' to ' + at(n() + 1, k)).join(', ');
    return { service: true, key: 'grade_' + id, verb: 'raise', if: () => G.has(id) && !!d.graded && (G.rematch.wins(p.by) > 1 || n() < G.grades.cap(id)), name: () => plain() + ', to grade ' + (n() + 1), desc: () => 'It goes from ' + more() + '.' + (n() === 2 && d.third ? '\n\nAt this grade: ' + d.third + '.' : ''),
      cost: () => ({ fireflies: tidy(RL.price(p.place) * SET.grade.share * Math.max(1, n())), items: { [p.grade]: SET.grade.stuff, [BEETLE]: SET.grade.beetles } }), check: () => (n() >= G.grades.cap(id) ? says[1] : null), onBuy: () => G.grades.raise(id), line: says[0] };
  });
  // A bough of the skill tree: RL.bough('shadow', { name, color, desc, buds: ['name', x4], f1: [name, desc, extra?], f2, x, y }).
  // What the flowers and the fork do is yours, by G.skills.has('shadow_f1'). It isn't on the tree until you have stood in one of its places.
  const BUD = { atk: (n) => 'You hit harder. (attack +' + n + ')', hp: (n) => 'You can take more hits before you drop. (max hp +' + n + ')', def: (n) => 'Your skin\'s a bit thicker. (defence +' + n + ')', crit: (n) => 'You find the soft places more often. (good hits +' + Math.round(n * 100) + '%)', regen: (n) => 'You get your breath back sooner. (healing +' + n + ' a second)' };
  const BO = {}, AT = { a: [0, 0], b: [0.24, 1], c: [0.24, -1], f1: [0.52, 1.1], f2: [0.52, -1.1], d: [0.74, 0], x: [1, 0.8], y: [1, -0.8] }, AFTER = { a: [], b: ['a'], c: ['a'], f1: ['b'], f2: ['c'], d: ['f1', 'f2'], x: ['d'], y: ['d'] };
  RL.graftCost = (id, kind) => { const b = T.BOUGHS[id], [share, n, beetles] = SET.graft[kind], have = b.stuff.filter((i) => G.data.items[i]), use = kind === 'fork' ? have : have.slice(kind === 'bud' ? 0 : -1).slice(0, 1); return { fireflies: tidy(RL.price(b.place) * share), items: Object.assign({ [BEETLE]: beetles }, Object.fromEntries(use.map((i) => [i, n]))) }; };
  RL.bough = (id, d) => {
    const b = T.BOUGHS[id]; if (!b) throw new Error('[realm] no bough "' + id + '" in REALM_ANCHORS.BOUGHS'); if (BO[id]) throw new Error('[realm] the bough "' + id + '" is made twice');
    if (!d.name || !d.color || !d.desc || (d.buds || []).length !== 4) throw new Error('[realm] the bough ' + id + ' needs name, color, desc and four bud names');
    const skills = Object.keys(AT).map((k) => {
      const i = 'abcd'.indexOf(k), kind = i >= 0 ? 'bud' : k[0] === 'f' ? 'flower' : 'fork', own = d[k]; if (i < 0 && !(own && own[0] && own[1])) throw new Error('[realm] the bough ' + id + ' needs ' + k + ': [name, desc]');
      const s = i >= 0 ? { name: d.buds[i], desc: Object.entries(b.buds[i]).map(([q, n]) => BUD[q](n)).join(' '), stats: b.buds[i] } : Object.assign({ name: own[0], desc: own[1] }, own[2]);
      return Object.assign({ id: id + '_' + k, bough: id, kind, at: AT[k], after: AFTER[k].map((q) => id + '_' + q), cost: () => RL.graftCost(id, kind) }, kind === 'fork' ? { fork: id, swap: () => RL.graftCost(id, 'prune') } : {}, s);
    });
    const nth = Object.keys(T.BOUGHS).indexOf(id);   // its own place in the fan (longlog-crown.js SLOTS), whichever branch you do first
    G.registerBough({ id, name: d.name, color: d.color, desc: d.desc, order: 10 + nth, slot: [110, 70, 130, 50, 170, 10][nth], where: d.where, if: () => near(b.place) || skills.some((s) => G.skills.has(s.id)) }); for (const s of skills) G.registerSkill(s); BO[id] = true;
  };

  // Two doublings never multiply: call this on `info` in 'meleeHit' instead of info.amount *= 2, and the largest one counts
  RL.times = (info, n) => { const was = info.rlTimes || 1; if (n > was) { info.amount = Math.round(info.amount * n / was); info.rlTimes = n; } return info.amount; };
  // The last grade of any made thing (dragon scale): one step past its limit, once a piece. False if it has had it
  RL.lastGrade = (id) => { if (!G.item(id).graded) throw new Error('[realm] ' + id + ' has no grades'); const b = book('last'); if (b[id]) return false; b[id] = true; G.grades.over(id); return true; };

  // ---------------------------------------------------------------- calling a boss back
  // what a win says when the place says nothing of its own: "The hydra is beaten again. That makes 3. It leaves 4 blue scales and a tooth."
  function sayWon(id, got) {
    const d = RM[id]; if (!d || d.won === false) return; const n = G.rematch.wins(id), they = !!d.several, own = d.won ? d.won(n, got) : null, cap = (t) => t[0].toUpperCase() + t.slice(1);
    const ones = d.drops.oneoffs || [], few = got.filter((g) => !ones.includes(g.id)), one = got.filter((g) => ones.includes(g.id)), sum = (l) => list(l.reduce((o, g) => Object.assign(o, { [g.id]: (o[g.id] || 0) + (g.q || 1) }), {}));
    W.log(own || cap(d.name) + (they ? ' are' : ' is') + ' beaten again. That makes ' + n + '.', 'c-good');
    if (few.length) W.log((d.leaves || (they ? 'They leave' : 'It leaves')) + ' ' + sum(few) + '.', 'c-good'); if (one.length) W.log('There\'s something else lying there: ' + sum(one) + '.', 'c-acc');
  }
  const RM = {}, between = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1)), NT = window.REALM_TUNING.NAGA;
  const DROP = { armour: NT.scales, weapon: NT.teeth, rare: NT.venoms, rareChance: NT.venom, chance: NT.unique, dry: NT.dry };
  const lot = (d, q) => (typeof d === 'string' ? { id: d, q } : Object.assign({ q }, d));
  // the steps the player missed: a boss beaten at step 0 has two still to show, and its first two rematches show them
  const missed = (id) => (T.BRANCH[boss(id).place] ? 2 - Math.min(2, book('killed')[id] || 0) : 0);
  const extra = (id) => Math.max(0, G.rematch.wins(id) - missed(id));
  RL.rematch = (d) => {
    const b = boss(d.boss); if (!d.zone || !d.name || !d.drops) throw new Error('[realm] the rematch of ' + d.boss + ' needs zone, name and drops');
    const r = RM[d.boss] = d, dr = d.drops, arm = dr.armour && lot(dr.armour, DROP.armour), wep = dr.weapon && lot(dr.weapon, DROP.weapon), rare = dr.rare && lot(dr.rare, DROP.rare), ones = dr.oneoffs || [];
    const next = () => ones.find((id) => !G.has(id) && !(G.state.everHad || {})[id]) || null, dry = () => (book('dry')[d.boss] || 0);
    G.registerRematch({ id: d.boss, zone: d.zone, name: d.name, pct: T.WIN, won: () => !!G.flag(b.flag),
      // numbered by wins, as craft.js reads them: yours count from the first rematch after the missed steps
      get rounds() { const o = {}, m = missed(d.boss); for (const k of Object.keys(d.rounds || {})) o[+k + m] = { name: d.rounds[k].name, setup: (e, z) => apply(d.boss, +k, e, z) }; return o; },
      drops(n, how) {
        const out = []; for (const q of [arm, wep]) if (q) out.push({ id: q.id, q: between(q.q(n)) });
        if (rare && Math.random() < (dr.rareChance || DROP.rareChance)) out.push({ id: rare.id, q: between(rare.q(n)) });
        const one = next(), sure = dr.everyWin || dry() >= DROP.dry; if (one && (sure || Math.random() < DROP.chance)) out.push({ id: one, q: 1 });
        return d.more ? out.concat(d.more(n, how) || []) : out;
      } });
    G.registerFlow({ id: d.boss + ' rematch', from: 'rematch', boss: d.boss, in: ['fireflies', BEETLE], out: [arm, wep, rare].filter(Boolean).map((q) => q.id).concat(ones, d.moreOut || []) });
    return r;
  };
  G.on('rematch', (id, wins, how, got) => { if (!RM[id]) return; const ones = RM[id].drops.oneoffs || []; book('dry')[id] = got.some((g) => ones.includes(g.id)) ? 0 : (book('dry')[id] || 0) + 1; });
  // Rounds pile up: every entry up to this round applies, lowest number first, each once to one boss. The same whether
  // G.rematch.setup runs only the entry of this very round (as it did) or every entry up to it.
  function apply(id, k, e, z) {
    const R = RM[id].rounds || {}, done = e._rounds || (e._rounds = []);
    for (const n of Object.keys(R).map(Number).sort((a, b) => a - b)) if (n <= k && !done.includes(n)) { done.push(n); if (R[n].setup) R[n].setup(e, z); }
  }
  RL.again = (id) => !!(G.data.rematches[id] && RL.dead(id) && G.rematch.called(id));   // it has been called and not yet beaten
  RL.standing = (id) => !RL.dead(id) || RL.again(id);                                   // should it be there: `when: () => RL.standing('lich')`
  const up = (s) => { const q = Math.pow(1 + T.STEP, s); return { hp: q, atk: q }; };
  // The fight in hand, first or called back: { again, wins, step, extra, hp, atk, rounds }. Call it once, when the boss is set up;
  // multiply its hp and blows by hp and atk, and use `step` for its extra moves. Runs the rounds on e.
  RL.fight = (id, e, z) => {
    const b = boss(id), again = RL.again(id), wins = again ? G.rematch.wins(id) : 0;
    const step = again && T.BRANCH[b.place] ? Math.min(2, (book('killed')[id] || 0) + wins) : again ? 0 : stepOf(b.place), more = again ? extra(id) : 0;
    const s = !again && RL.scale ? RL.scale(b.place) : up(step), m = 1 + T.WIN * more; let names = [];
    if (again && e) { G.rematch.setup(id, e, z); apply(id, more, e, z); names = (e._rounds || []).map((n) => RM[id].rounds[n].name); }
    const f = { again, wins, step, extra: more, hp: s.hp * (RM[id] && RM[id].tough === false && again ? 1 : m), atk: s.atk * m, rounds: names };
    if (e) { e.rlBoss = id; e.rlAgain = again; }
    log('fight', id, JSON.stringify(f)); return f;
  };
  // A boss the engine killed (its hp ran out) whose place never said RL.beaten: the win counts all the same, on the next frame.
  // A place says RL.beaten itself AT THE LAST BLOW, before any ending it plays: timers and frames stop when you leave, die or reload.
  let fell = null;
  G.on('kill', (e) => { if (e.rlBoss) fell = e; });
  G.on('frame', () => { if (!fell) return; const e = fell, id = e.rlBoss; fell = null; if (e.rlAgain ? !RL.again(id) : RL.dead(id)) return; log(id, 'was killed and its place never said so: RL.beaten called for it'); if (RL.beaten(id, { x: e.x, y: e.y }).first) G.gain(RL.ff(boss(id).place, 'boss')); });
  G.on('load', () => { fell = null; });
  // Ask, take the price, call it. o: { who?, text, label, no?, onCall(z) }. The thing you do it with is never used up.
  RL.call = (id, o) => {
    if (!G.data.rematches[id] || !RL.dead(id) || RL.again(id)) return false; const z = W.zone, c = RL.callPrice(id);
    G.ui.dialog([{ who: o.who || '', text: o.text }], [{ label: o.label + ' (' + G.costText(c) + ')', cls: G.canPay(c) ? 'ffbtn' : 'cant', fn: () => {
      if (!G.pay(c)) { W.log(G.missingText(G.missingFor(c)), 'c-bad'); return; } G.rematch.call(id); log('called', id, G.costText(c)); if (o.onCall) o.onCall(z);
    } }, { label: o.no || 'leave it', esc: true, fn: () => {} }]); return true;
  };

  // ---------------------------------------------------------------- a new thing that pays by night (a night is twelve hours)
  const NIGHT = 12 * 3600, NIGHTS = {};
  RL.NIGHTS = NIGHTS;
  RL.night = (id, name, per, when) => {
    if (NIGHTS[id]) throw new Error('[realm] the income "' + id + '" is registered twice');
    const now = () => (when && !when() ? 0 : typeof per === 'function' ? per() : per); NIGHTS[id] = { id, name, now }; G.addRateSource(id, () => now() / NIGHT);
  };

  // ---------------------------------------------------------------- the dinner cards (60, "The story")
  const CARDS = {}, TORN = { torn: '. .~^~.-~^~-.~^~. .', burnt: '.:%#%:.  .:%##%:. .', chewed: 'v^vV^v^VvV^v^vV^v^v' };
  RL.CARDS = CARDS;
  // the thing to put in your zone's entities: Object.assign(RL.card({...}), { x, y }). torn: 'torn', 'burnt', 'chewed' or false
  RL.card = (d) => {
    boss(d.boss); if (CARDS[d.boss]) throw new Error('[realm] ' + d.boss + ' has two cards'); CARDS[d.boss] = d;
    const card = () => {
      const w = 46, row = (t) => '| ' + t.padEnd(w) + ' |', out = ['.' + '-'.repeat(w + 2) + '.', row(''), row('  Dinner at the castle, at seven.'), row('  Swords at the door, please.')];
      for (const t of wrap(d.text, w - 4)) out.push(row('  ' + t)); const edge = TORN[d.torn];
      if (edge) out.push('|' + edge.repeat(3).slice(0, w + 2) + '|'); else out.push(row('  The dragon will be killed before the soup.'), row(''), "'" + '-'.repeat(w + 2) + "'");
      return out.join('\n');
    };
    return Object.assign({ kind: 'thing', id: 'tw_card_' + d.boss, glyph: '▭', color: '#f0e6d0', name: 'a card', verb: () => 'read it', desc: 'A stiff white card with a crest on it.', solid: true, remember: true,
      onBump() { book('cards')[d.boss] = true; G.discover('n_twcards'); G.ui.dialog([{ who: '', text: d.torn ? 'A card with a crest on it. The bottom of it has been ' + (d.torn === 'torn' ? 'torn off.' : d.torn === 'burnt' ? 'burnt away.' : 'chewed off.') : 'A card with a crest on it, and all of it is there.', art: card() }]); } }, d.x == null ? {} : { x: d.x, y: d.y });
  };
  const wrap = (t, w) => { const out = []; for (const p of String(t).split('\n')) { let l = ''; for (const q of p.split(' ')) { if ((l + ' ' + q).trim().length > w) { out.push(l); l = q; } else l = (l + ' ' + q).trim(); } out.push(l); } return out; };
  G.registerNote({ id: 'n_twcards', cat: 'things', title: 'dinner cards', get text() {
    const read = Object.keys((G.state && mem().cards) || {}).filter((k) => CARDS[k]);
    return 'Cards with a castle on them, asking people to dinner at seven. I keep finding them in the lairs of things that would eat the other guests.' + (read.length ? '\n\n' + read.map((k) => '"' + String(CARDS[k].text).replace(/\s+/g, ' ') + '" (' + ((G.data.rematches[k] || {}).name || k) + ')').join('\n') : ''); } });

  // ---------------------------------------------------------------- plates: RL.plate puts one where you say
  RL.plate = (colour, d) => {
    const PL = TWL.plates; if (!PL.PLATES.some((p) => p.id === colour)) throw new Error('[realm] no plate "' + colour + '"');
    const e = { kind: 'twplate', id: 'tw_plate_' + colour, plate: colour, color: PL.PLATES.find((p) => p.id === colour).color, x: d.x, y: d.y, text: d.text || 'You pick up the ' + colour + ' plate.' }; if (d.when) e.when = d.when;
    PL.place(colour, d.gift); const def = d.zone && G.data.zones[d.zone]; if (d.zone && !def) throw new Error('[realm] no zone "' + d.zone + '" for the ' + colour + ' plate');
    if (def && d.x != null) { if (TWL.beetles) TWL.beetles.add(def, e); else def.entities = (def.entities || []).concat([e]); } return e;
  };
})();
