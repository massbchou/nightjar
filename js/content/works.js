// The lantern works: the firefly-keeping pillar, tier 1 (docs/wiki/53-works.md). A building in the south-east of
// the village that opens once Old Gulp is beaten (par: minute 32). Inside you light rooms, build glowcap beds, hives and
// benches on marked spots, and make candles to light the next room, up to relighting the furnace.
// Economy: js/content/works-core.js (shared with tools/works-model.js); numbers: js/content/works-tuning.js.
// State: G.state.works. Logs use the '[works]' prefix.
(function () {
  const W = G.world, T = window.WORKS_TUNING, C = window.WORKS_CORE, S = T.STATIONS;
  const ZID = 'works';
  const fmt = G.fmt;
  const r1 = (n) => (Math.round(n * 10) / 10).toString();
  const perMin = (n) => r1(n * 60);

  // ---------- state ----------
  // G.state.works is null in a fresh save (state.js); it is made on first use, and fields a later version adds
  // are filled in from C.fresh() when a save is loaded.
  let checked = null;
  function ws() {
    const s = G.state;
    if (!s.works) s.works = C.fresh();
    // a deep fill (plain objects filled key by key; arrays and saved values are never replaced), so a save from stage 1
    // gets the evening round's whole `eve`, and an older evening save gets the keys added since
    if (checked !== s.works) { fill(s.works, C.fresh()); checked = s.works; }
    return s.works;
  }
  function fill(dst, src) { for (const k in src) { if (!(k in dst)) dst[k] = src[k]; else if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) && dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k])) fill(dst[k], src[k]); } }
  // afterStep: hooks run after stage 1's step with (w, dt, jar), in the live tick and in every chunk of time away, so
  // the evening round (js/content/works-eve.js) burns the candles and wax made in the same moment
  G.works = { state: ws, core: C, tuning: T, afterStep: [] };
  // what the side panel lists in every works room (engine.js renderHud, zoneDef.stock): the shelves' three stocks with
  // their room caps, then (works-eve.js) the yard's, by G.works.yardStock
  const STOCK = [['caps', 'glowcaps', 'n', '#6fd8b8'], ['wax', 'wax', '●', '#e8c87a'], ['candles', 'candles', '♁', '#ffd27a']];
  G.works.stockRows = () => {
    const w = ws(); if (!w.open) return [];
    const cap = C.storeCap(w);
    return STOCK.map(([k, name, glyph, color]) => ({ glyph, color, name, n: w.store[k], cap: cap[k] })).concat(G.works.yardStock ? G.works.yardStock() : []);
  };

  // ---------- the map (scale 2): four rooms in a row, joined by archways ----------
  const MW = 98, MH = 22;
  const ROOM_X = [[1, 21], [23, 43], [45, 69], [71, 96]];   // inner x range of each room, west to east
  const roomOf = (x) => ROOM_X.findIndex(([a, b]) => x >= a && x <= b);
  const DOOR = { x: 11, y: MH - 1 };
  const MAP = (() => {
    const K = G.mapkit.grid(MW, MH, '#', 7);
    ROOM_X.forEach(([a, b], i) => K.rect(a, 1, b, MH - 2, i === 3 ? 'h' : '_'));
    for (const x of [22, 44, 70]) for (let y = 9; y <= 12; y++) K.set(x, y, 'a');
    K.set(DOOR.x, DOOR.y, '+');
    K.set(97, 15, 'y');   // the door from the great hall out to the works yard (js/content/works-eve.js)
    return K.rows();
  })();

  // marked spots for stations; the front room's bench is fixed (slot 'bench0')
  const SLOTS = [
    // rows of squares four cells apart, so neighbours (T.SLOT_ROWS) stand visibly side by side
    ['f1', 9, 6], ['f2', 13, 6], ['f3', 9, 15], ['f4', 13, 15],
    ['d1', 29, 5], ['d2', 33, 5], ['d3', 37, 5], ['d4', 29, 16], ['d5', 33, 16], ['d6', 37, 16],
    ['s1', 51, 5], ['s2', 55, 5], ['s3', 59, 5], ['s4', 63, 5], ['s5', 51, 16], ['s6', 55, 16], ['s7', 59, 16], ['s8', 63, 16],
  ].map(([id, x, y]) => ({ id, x, y, room: roomOf(x) }));
  const ROOM_NAMES = ['the front room', 'the drying room', 'the long shed', 'the great hall'];
  const LAMPS = [{ x: 11, y: 11 }, { x: 33, y: 10 }, { x: 57, y: 10 }, { x: 78, y: 10 }];
  const roomLit = (i) => ws().rooms > i;

  // ---------- running it: live ticks, background catch-up ticks (real ticks) and time away ----------
  let pellBrokeT = -1e9;
  function run(dt) {
    const w = ws();
    if (!w.rooms) return null;
    const jar = { ff: G.state.fireflies };
    const out = C.step(w, dt, jar);
    for (const f of G.works.afterStep) f(w, dt, jar);
    // one jar for both steps: pay what they took together
    const spent = G.state.fireflies - jar.ff;
    if (spent > 0) G.spend(spent);
    if (w.pell && !w.off && !(w.eve && w.eve.pell === 'cart') && C.rates(w).bench > 0 && out.candles < 1e-9 && w.store.candles < C.storeCap(w).candles - 1) {
      // Pell has nothing to work with: say why, now and then, while you're in the works
      if (W.zone && W.zone.id === ZID && G.state.playTime - pellBrokeT > 60) {
        pellBrokeT = G.state.playTime;
        W.log(w.store.wax < S.bench.wax ? 'Pell is waiting for wax. The hives haven\'t made enough yet.' : 'Pell is waiting for fireflies. Your jar is empty.', 'muted');
      }
    }
    return out;
  }
  G.on('tick', () => { if (!G.paused && G.state.works && G.state.works.rooms) run(1); });
  // time away (js/core/loop.js G.applyOffline emits 'offline' with the seconds it granted, capped at 12 h)
  G.on('offline', (secs) => {
    const w = G.state.works; if (!w || !w.rooms || !(secs > 0)) return;
    const before = { caps: w.store.caps, wax: w.store.wax, candles: w.store.candles, ff: G.state.fireflies };
    for (let left = secs; left > 0; left -= 60) run(Math.min(60, left));
    const got = { caps: Math.round(w.store.caps - before.caps), wax: Math.round(w.store.wax - before.wax), candles: Math.round(w.store.candles - before.candles) };
    console.log('[works] away', secs, 's: shelves', JSON.stringify(got), 'Pell spent', Math.round(before.ff - G.state.fireflies), 'ff');
    if (got.candles > 0 || got.wax > 0) setTimeout(() => G.ui.toast('At the lantern works, the shelves have ' + fmt(w.store.candles) + ' ' + G.pl(w.store.candles, 'candle', 'candles') + ' and ' + fmt(w.store.wax) + ' wax on them now.', 6000), 900);
  });

  // ---------- describing things ----------
  const NAMES = { bed: 'a glowcap bed', hive: 'a hive', bench: 'a chandler\'s bench' };
  const LOOK = {
    bed: { glyph: '≈', color: '#6fd8b8', light: { radius: 2, color: '#4fd1b5', intensity: 0.45, flicker: 0.05 } },
    hive: { glyph: '⌂', color: '#ffd27a', light: { radius: 3, color: '#ffd27a', intensity: 0.7, flicker: 0.25 } },
    bench: { glyph: '╦', color: '#b08a5a', light: { radius: 2, color: '#ffc070', intensity: 0.5, flicker: 0.18 } },
  };
  function stationLine(w, s, id) {
    const r = C.rates(w);
    if (s.type === 'bed') { const h = C.hivesBeside(w, id); return 'It grows ' + perMin(C.bedCaps(w, id)) + ' glowcaps a minute' + (h ? ', with the light from the ' + (h === 1 ? 'hive' : 'two hives') + ' beside it.' : '. Glowcaps grow faster in firefly light, so a hive next to it would help.'); }
    if (s.type === 'hive') {
      const fedNow = w.store.caps >= 1 || r.caps >= r.eat;
      const eats = S.hive.eats * s.level * 60;
      return 'It eats ' + perMin(S.hive.eats * s.level) + ' ' + G.pl(eats, 'glowcap', 'glowcaps') + ' a minute and makes ' + perMin(C.hiveWax(w, s.level)) + ' wax a minute'
        + (fedNow ? '.' : ', but there are no glowcaps on the shelves, so it only makes a fifth of that.');
    }
    return 'It makes ' + perMin(s.level / S.bench.every) + ' candles a minute, each from ' + S.bench.wax + ' wax and ' + S.bench.ff + ' fireflies.';
  }
  const DESC = {
    bed: 'A tray of damp earth with glowcaps coming up in rows.',
    hive: 'A wooden hive with holes drilled in the front. Fireflies go in and out, and it smells of warm wax.',
    bench: 'A chandler\'s bench with a pot for the wax and a rack of wicks.',
  };

  // ---------- the order book: what to do next (pinned as the hint line in the works) ----------
  // an order's text as shown now: by day the grate order names the works' old iron too (by day the rocklings are gone)
  const orderText = (o) => (o.day && G.flag('dawn') ? o.day : o.text);
  const ORDERS = [
    { id: 'light', text: 'Light the lamp in the front room.', done: (w) => w.rooms >= 1 },
    { id: 'bed', text: 'Build a glowcap bed on one of the chalk squares. Beds grow the glowcaps that hives eat.', done: (w) => C.count(w, 'bed') >= 1 },
    { id: 'hive', text: 'Build a hive. Hives eat glowcaps and make wax.', done: (w) => C.count(w, 'hive') >= 1 },
    { id: 'load', text: 'Load the chandler\'s bench by the north wall. It turns wax and fireflies into candles.', done: (w) => w.made > 0 || w.queue > 0 },
    { id: 'pell', text: 'Save up 25 candles and ask Pell to run the benches for you (here in the order book).', done: (w) => w.pell },
    { id: 'drying', text: 'Light the drying room, through the arch to the east (25 candles).', done: (w) => w.rooms >= 2 },
    { id: 'hives4', text: 'Keep four hives. Hives of fireflies that flash in time make more wax.', done: (w) => C.count(w, 'hive') >= 4 },
    { id: 'shed', text: 'Light the long shed (80 candles).', done: (w) => w.rooms >= 3 },
    { id: 'ida', text: 'Ask Ida to look after the hives (40 candles, here in the order book).', done: (w) => w.ida, open: () => G.flag('rookDead') || G.flag('dawn'), later: 'Ida would help with the hives, but her mother won\'t let her out of the village while the big crow is about.' },
    { id: 'hall', text: 'Light the great hall at the far end (200 candles).', done: (w) => w.rooms >= 4 },
    { id: 'grate', text: 'Fit a new grate in the furnace. It takes 8 lumps of ironstone: the rusty red seams in the crags of the grey hills come out with a pickaxe, and rocklings and molemen carry lumps of it.',
      day: 'Fit a new grate in the furnace. It takes 8 lumps of iron: the works\' old iron, carried up from under the hall, or ironstone from the seams in the grey hills.', done: (w) => w.grate },
    { id: 'furnace', text: 'Feed the furnace, a bit at a time, until it lights: ' + T.FURNACE.candles + ' candles, ' + fmt(T.FURNACE.wax) + ' wax and ' + fmt(T.FURNACE.ff) + ' fireflies.', done: (w) => w.done },
  ];
  function currentOrder() {
    const w = ws();
    for (const o of ORDERS) {
      if (w.orders[o.id]) continue;
      if (o.done(w)) { w.orders[o.id] = G.state.playTime; console.log('[works] order done:', o.id); continue; }
      if (o.open && !o.open()) continue;
      return o;
    }
    return null;
  }
  // stage 1's open order (or null), so js/content/works-eve.js pins one NOW at a time (blind playtest E1)
  G.works.orderNow = currentOrder;
  G.works.orderText = orderText;
  function pinOrder() {
    if (!W.zone || W.zone.id !== ZID) return;
    const o = currentOrder();
    if (o) { const t = orderText(o); if (W.hintLine !== t) W.hint(t); }
    else W.hintLine = null;
  }

  function after(z, msg, cls) {
    if (msg) W.log(msg, cls || 'c-acc');
    refreshAll(z); pinOrder(); G.ui.updateCounter();
  }
  const pay = (ff) => { if (!G.spend(ff)) { W.log('You don\'t have ' + fmt(ff) + ' fireflies.', 'c-bad'); return false; } return true; };
  const btn = (label, ok, fn) => ({ label, cls: ok ? 'ffbtn' : 'cant', fn });

  // ---------- slots and stations ----------
  function refreshSlot(e) {
    const w = ws(), s = w.st[e.slot];
    if (!s) {
      e.glyph = '□'; e.color = roomLit(e.room) ? '#8a8270' : '#4a463e'; e.name = 'a chalk square';
      e.desc = roomLit(e.room) ? 'A square chalked on the floor, with a number in the corner. Something could go here.' : 'A square chalked on the floor. It\'s too dark in here to keep anything yet.';
      e.light = null;
    } else {
      const L = LOOK[s.type];
      e.glyph = L.glyph; e.color = L.color; e.name = NAMES[s.type] + (s.level > 1 ? ' (level ' + s.level + ')' : '');
      e.desc = DESC[s.type] + ' ' + stationLine(w, s, e.slot);
      e.light = W.light(Object.assign({}, L.light, { radius: L.light.radius + Math.min(3, (s.level - 1) * 0.5) }));
    }
    e._rgb = W.rgb(e.color);
  }
  G.registerEntityKind('wslot', {
    layer: 2, remember: true,
    verb: (e) => (ws().st[e.slot] ? 'look after' : 'build'),
    defaults: { solid: true, glyph: '□', color: '#8a8270', name: 'a chalk square' },
    init(e) { refreshSlot(e); },
    onTick(e, dt) { if ((e._t = (e._t || 0) + dt) > 0.5) { e._t = 0; const w = ws(), r = C.rates(w); const k = JSON.stringify(w.st[e.slot] || null) + roomLit(e.room) + w.ida + (w.store.caps >= 1) + r.caps.toFixed(3) + r.wax.toFixed(3) + w.rooms; if (k !== e._k) { e._k = k; refreshSlot(e); } } },
    onBump(e, z) { slotDialog(e, z); },
  });

  function slotDialog(e, z) {
    const w = ws(), s = w.st[e.slot];
    if (!s) {
      if (!roomLit(e.room)) return W.logOnce('works:dark', 'It\'s too dark in here to keep anything. ' + (e.room === w.rooms ? 'This room\'s lamp is in the middle of the floor.' : 'Light the rooms before this one first.'), 'muted');
      const what = [
        ['bed', 'a glowcap bed', 'grows ' + perMin(S.bed.caps) + ' glowcaps a minute, half as many again for each hive beside it'],
        ['hive', 'a hive', 'eats ' + perMin(S.hive.eats) + ' glowcap a minute, makes ' + perMin(S.hive.wax) + ' wax a minute'],
        ['bench', 'another bench', 'makes ' + perMin(1 / S.bench.every) + ' candles a minute'],
      ];
      G.ui.say('a chalk square', 'A chalked square on the floor. What goes here?\n\n' + what.map(([t, n, does]) => n + ': ' + does + ', ' + fmt(C.buildCost(w, t)) + ' fireflies').join('\n'), [
        ...what.map(([t, n]) => { const c = C.buildCost(w, t); return btn('build ' + n + ' (' + fmt(c) + ' fireflies)', G.canAfford(c), () => {
          if (ws().st[e.slot] || !pay(c)) return;
          w.st[e.slot] = { type: t, level: 1 };
          console.log('[works] built', t, 'on', e.slot, 'for', c, '- now', C.count(w, t));
          const nt = C.count(w, t);
          if (t === 'hive' && T.SYNC.hive.includes(nt) && nt !== T.SYNC.hive[0]) W.log('With ' + nt + ' hives, more of the fireflies flash together, and every hive makes a quarter more wax again.', 'c-ff');
          if (t === 'bed' && T.SYNC.bed.includes(nt)) W.log('With ' + nt + ' beds, the glowcaps\' roots meet under the floorboards, and every bed grows a quarter more.', 'c-ff');
          z.float(e.x, e.y, '-' + fmt(c), '#f4d35e', 1);
          after(z, BUILT[t](w));
        }); }),
        { label: 'leave it', fn: () => {} },
      ]);
      return;
    }
    const L = s.level, c = C.levelCost(s.type, L);
    const lines = [DESC[s.type] + (L > 1 ? ' It\'s at level ' + L + '.' : ''), stationLine(w, s, e.slot)];
    if (s.type === 'hive' || s.type === 'bed') { const n = C.count(w, s.type), next = (T.SYNC[s.type] || []).find((t) => t > n); if (next) lines.push(s.type === 'hive' ? 'You have ' + n + ' ' + G.pl(n, 'hive', 'hives') + '. At ' + next + ' their fireflies start flashing in time, and every hive makes a quarter more wax.' : 'You have ' + n + ' ' + G.pl(n, 'bed', 'beds') + '. At ' + next + ' the beds\' roots join up under the floor, and every bed grows a quarter more.'); }
    const top = L >= C.maxLevel(w);
    if (top) lines.push('It won\'t go any higher in this light. Lighting another room would let you improve it further.');
    const choices = top ? [] : [btn('improve it to level ' + (L + 1) + ' (' + fmt(c) + ' fireflies)', G.canAfford(c), () => {
      if (s.level >= C.maxLevel(ws()) || !pay(c)) return;
      s.level++;
      console.log('[works] improved', s.type, 'on', e.slot, 'to', s.level, 'for', c);
      z.float(e.x, e.y, '-' + fmt(c), '#f4d35e', 1);
      after(z, IMPROVED[s.type]);
    })];
    if (s.type === 'bench') benchChoices(w, choices, z, lines);
    if (e.slot !== 'bench0') {
      // taking it down: half of what the last one of its kind cost, back to the jar; its levels are lost
      const back = Math.floor(T.REFUND * S[s.type].build * Math.pow(S[s.type].buildGrow, C.count(w, s.type) - 1 - (s.type === 'bench' ? 1 : 0)));
      choices.push({ label: 'take it down (' + fmt(back) + ' fireflies back)', fn: () => {
        if (ws().st[e.slot] !== s) return;
        delete w.st[e.slot]; G.gain(back);
        console.log('[works] took down', s.type, 'level', s.level, 'on', e.slot, '; refund', back);
        z.float(e.x, e.y, '+' + fmt(back), '#f4d35e', 1);
        after(z, 'You take ' + NAMES[s.type] + ' apart and stack the pieces by the wall. The chalk square is empty again.', 'muted');
      } });
    }
    choices.push({ label: 'leave it', fn: () => {} });
    G.ui.say(NAMES[s.type], lines.join('\n\n'), choices);
  }
  const BUILT = {
    bed: (w) => (C.count(w, 'bed') === 1 ? 'You tip a sack of earth into the square and press a few spores in. By the time you\'ve wiped your hands, the first glowcap is up.' : 'You set out another bed of earth and spores.'),
    hive: (w) => (C.count(w, 'hive') === 1 ? 'You put the hive together and open the front. A few fireflies from your jar go and look inside, and then they all do.' : C.count(w, 'hive') === T.SYNC.hive[0] ? 'With four hives, the fireflies inside them start flashing at the same moment, all together, and the wax comes faster.' : 'You set up another hive, and fireflies move in.'),
    bench: () => 'You set up another chandler\'s bench, with its own pot and wicks.',
  };
  const IMPROVED = {
    bed: 'You turn the earth over and add another layer. The glowcaps come up thicker.',
    hive: 'You add another storey to the hive, and more fireflies move in.',
    bench: 'You sharpen the knives and add more wicks to the rack. The bench works faster.',
  };

  // the bench: loading by hand (before Pell), switching the benches off and on
  function benchChoices(w, choices, z, lines) {
    if (w.pell) lines.push(w.off ? 'Pell has stopped the benches, because you asked her to.' : 'Pell keeps every bench going, taking wax from the shelves and fireflies from your jar.');
    else {
      lines.push(w.queue >= 1 ? 'There are ' + Math.floor(w.queue) + ' candles\' worth of wax in the pot, waiting to be made.' : 'The pot is empty.');
      const n = C.canLoad(w, G.state.fireflies);
      const cap = T.BENCH_QUEUE * C.count(w, 'bench');
      if (n > 0) choices.unshift(btn('load ' + n + ' ' + G.pl(n, 'candle', 'candles') + ' (' + n * S.bench.wax + ' wax, ' + fmt(n * S.bench.ff) + ' fireflies)', true, () => {
        const k = C.canLoad(w, G.state.fireflies); if (!k) return;
        const ff = C.load(w, k); G.spend(ff);
        console.log('[works] loaded', k, 'candles (', ff, 'ff); queue', w.queue);
        after(z, 'You melt ' + k * S.bench.wax + ' wax into the pot and drop in ' + fmt(ff) + ' fireflies to make the candles light themselves.');
      }));
      else lines.push(w.queue >= cap ? 'The pot is full.' : w.store.wax < S.bench.wax ? 'You need at least ' + S.bench.wax + ' wax on the shelves to make a candle. The hives make it, so come back in a minute or two.' : 'You need ' + S.bench.ff + ' fireflies for each candle.');
    }
    choices.push({ label: w.off ? 'start the benches again' : 'stop all the benches', fn: () => { w.off = !w.off; console.log('[works] benches', w.off ? 'off' : 'on'); after(z, w.off ? 'You put the lids on the wax pots. The benches stop.' : 'You take the lids off the wax pots and the benches start again.', 'muted'); } });
  }

  // ---------- room lamps ----------
  const lampLight = (i) => W.light({ radius: i === 3 ? 16 : 11, color: '#ffc070', intensity: 1.2, flicker: 0.12 });
  function refreshLamp(e) {
    const lit = roomLit(e.room);
    e.glyph = lit ? '♦' : '◊'; e.color = lit ? '#ffd27a' : '#6a6050';
    e.name = 'the ' + ['front room', 'drying room', 'long shed', 'great hall'][e.room] + '\'s lamp';
    e.desc = lit ? 'A big iron lamp on a post, lit.' : 'A big iron lamp on a post, cold, with a candle socket where the wick should be.';
    e.light = lit ? lampLight(e.room) : null; e._rgb = W.rgb(e.color);
  }
  G.registerEntityKind('wlamp', {
    layer: 2, remember: true, verb: (e) => (roomLit(e.room) ? null : 'light'),
    defaults: { solid: true, glyph: '◊', color: '#6a6050', name: 'a big lamp' },
    init(e) { refreshLamp(e); },
    onBump(e, z) {
      const w = ws(), i = e.room;
      if (roomLit(i)) return W.logOnce('works:lamp' + i, 'The lamp is lit.', 'muted');
      if (w.rooms < i) return W.logOnce('works:order', 'You\'d want the rooms nearer the door lit first. They\'re where the candles get made.', 'muted');
      if (i === 0) {
        const c = T.ENTRY_FF;
        return G.ui.say('a big lamp', 'A big iron lamp on a post, the kind the works used to burn all night. It would take ' + fmt(c) + ' fireflies to fill it.', [
          btn('fill it with fireflies (' + fmt(c) + ')', G.canAfford(c), () => { if (roomLit(0) || !pay(c)) return; lightRoom(z, 0); }),
          { label: 'not now', fn: () => {} },
        ]);
      }
      const need = T.ROOMS[i].candles;
      G.ui.say('a big lamp', 'A big iron lamp on a post, with a socket for candles. It takes ' + need + ' candles to light it properly. You have ' + Math.floor(w.store.candles) + ' on the shelves.', [
        btn('light it (' + need + ' candles)', w.store.candles >= need, () => { if (roomLit(i) || ws().store.candles < need) return; w.store.candles -= need; lightRoom(z, i); }),
        { label: 'not now', fn: () => {} },
      ]);
    },
  });
  const LIT_LINES = [
    'The lamp catches, and you can see the front room properly for the first time: chalk squares on the floor, an old bench by the north wall, and shelves by the door with nothing on them.',
    'The drying room lights up. There are racks along the walls where the wicks used to hang, and more chalk squares on the floor.',
    'The long shed lights up from end to end. It\'s bigger than it looked from outside.',
    'The great hall lights up. At the far end is the furnace, which is the size of a cottage and stone cold, with its grate rusted through.',
  ];
  function lightRoom(z, i) {
    const w = ws(); w.rooms = Math.max(w.rooms, i + 1); w.open = true;
    console.log('[works] lit room', i, '(' + T.ROOMS[i].id + '); shelves now', JSON.stringify(C.storeCap(w)));
    z.invalidate();
    after(z, LIT_LINES[i], 'c-ff');
  }

  // ---------- the shelves, the order book (and hiring), the furnace ----------
  function shelvesText() {
    const w = ws(), cap = C.storeCap(w), r = C.rates(w);
    const hives = r.eat > 0;
    return 'Glowcaps: ' + Math.floor(w.store.caps) + ' of ' + cap.caps + '\nWax: ' + Math.floor(w.store.wax) + ' of ' + cap.wax + '\nCandles: ' + Math.floor(w.store.candles) + ' of ' + cap.candles
      + '\n\nEvery minute the beds grow ' + perMin(r.caps) + ' glowcaps' + (hives ? ', the hives eat ' + perMin(r.eat) + ' and make ' + perMin(r.wax) + ' wax' : '')
      + ', and the benches can make ' + perMin(r.bench) + ' candles' + (w.off ? ' (they\'re stopped)' : '') + '.'
      + (hives && r.caps < r.eat ? '\n\nThe hives eat more than the beds grow, so they\'ll go hungry once the shelves are empty. A hungry hive makes a fifth of its wax.' : '')
      + (w.pell && !w.off && r.bench > 0 ? '\n\nWhile the benches run, Pell takes up to ' + fmt(Math.round(r.bench * 60 * S.bench.ff)) + ' fireflies a minute from your jar for them.' : '')
      + '\n\nWhen a shelf is full, nothing more goes on it until you use some.';
  }
  // the shelves also take glowcaps and lamp wax from your satchel (T.FROM_SATCHEL): the world feeding the works
  function shelvesBump(e, z) {
    const w = ws(), cap = C.storeCap(w), choices = [];
    for (const id in T.FROM_SATCHEL) {
      const k = T.FROM_SATCHEL[id], room = Math.floor((cap[k.to] - w.store[k.to]) / k.each), n = Math.min(G.qty(id), room);
      const label = (q) => 'put in ' + q + ' ' + G.pl(q, 'lump', 'lumps') + ' of lamp wax from your satchel';
      // one at a time as well as all: lamp wax is a cauldron ingredient (and the moth's lid), and nothing comes back out
      for (const want of (n > 1 ? [1, n] : [n])) if (G.qty(id) > 0) choices.push(btn(label(want), want > 0, () => {
        const q = Math.min(want, G.qty(id), Math.floor((C.storeCap(w)[k.to] - w.store[k.to]) / k.each)); if (q <= 0 || !G.take(id, q)) return;
        w.store[k.to] += q * k.each;
        console.log('[works] put', q, id, 'from the satchel on the shelves (+' + q * k.each, k.to + ')');
        after(z, 'You put the lamp wax on the shelf. It melts down the same as the hives\' wax.', 'muted');
      }));
    }
    choices.push({ label: 'leave them', fn: () => {} });
    G.ui.say('the shelves', shelvesText(), choices);
  }
  const HELP = [
    { id: 'pell', who: 'Pell', cost: T.HELPERS.pell.candles, open: () => true,
      text: 'Pell, at the bakery, keeps ovens going all night. She could keep the benches going too: she takes the wax from the shelves and the fireflies from your jar as she needs them.',
      hired: 'You send a note to the bakery with ' + T.HELPERS.pell.candles + ' candles. Pell turns up with her apron still on, looks the benches over and says she could run them in her sleep.' },
    { id: 'ida', who: 'Ida', cost: T.HELPERS.ida.candles, open: () => G.flag('rookDead') || G.flag('dawn'),
      text: 'Ida catches more fireflies than anyone in Hollowmere. She knows what they like, and the hives would make half as much wax again with her looking after them.',
      hired: 'Ida comes running with her net and goes round every hive, tapping on the sides and listening, and tells you the fireflies in the end one were bored.' },
  ];
  function bookText() {
    const w = ws(), cur = currentOrder();
    // dialogs show plain text (no notes markup), so the marks are words
    const rows = ORDERS.map((o) => (w.orders[o.id] ? '(done) ' + orderText(o) : o === cur ? '> NOW: ' + orderText(o) : o.open && !o.open() ? '(later) ' + o.later : '- ' + o.text));
    // the evening round's pages (js/content/works-eve.js), once the great hall is lit
    const eve = w.rooms >= 4 && G.works.eveBook ? '\n\n' + G.works.eveBook() : '';
    return 'The works\' order book. The old foreman\'s pages are mostly crossed out, so you\'ve been writing your own.\n\n' + rows.join('\n') + eve;
  }
  function bookBump(e, z) {
    const w = ws(), choices = [];
    for (const h of HELP) {
      if (w[h.id] || !h.open() || !w.rooms) continue;
      choices.push(btn('ask ' + h.who + ' to help (' + h.cost + ' candles; you have ' + Math.floor(w.store.candles) + ')', w.store.candles >= h.cost, () => {
        if (ws()[h.id] || ws().store.candles < h.cost) return;
        w.store.candles -= h.cost; w[h.id] = true;
        console.log('[works] hired', h.id);
        spawnHelpers(z);
        after(z, h.hired, 'c-ff');
      }));
    }
    const help = HELP.filter((h) => !w[h.id] && h.open() && w.rooms).map((h) => h.text).join('\n\n');
    // the evening round's buttons (glazing, the twins), from js/content/works-eve.js once the great hall is lit
    const eve = w.rooms >= 4 && G.works.eveBookChoices ? G.works.eveBookChoices(z) : [];
    G.ui.say('the order book', bookText() + (help ? '\n\n' + help : ''), choices.concat(eve, [{ label: 'close it', fn: () => {} }]));
  }

  const F = T.FURNACE;
  function furnaceText() {
    const w = ws(), f = w.furnace;
    if (w.done) return 'The furnace is roaring. It\'s hot enough in here now to melt sand.';
    if (!roomLit(3)) return 'A furnace the size of a cottage, stone cold.';
    if (!w.grate) return 'A furnace the size of a cottage. The grate inside has rusted through, so anything you put in would fall straight out the bottom. A new one would take ' + F.ironstone + ' lumps of ironstone, and you have ' + G.qty('ironstone') + '. Ironstone is the rusty red stone in the crags of the grey hills, which a pickaxe gets out, and rocklings and molemen carry lumps of it.';
    return 'The furnace, with its new grate. To get it going it needs ' + F.candles + ' candles, ' + fmt(F.wax) + ' wax and ' + fmt(F.ff) + ' fireflies, but not all at once. So far it has had ' + Math.floor(f.candles) + ' candles, ' + fmt(Math.floor(f.wax)) + ' wax and ' + fmt(Math.floor(f.ff)) + ' fireflies.';
  }
  function furnaceBump(e, z) {
    const w = ws(), f = w.furnace, choices = [];
    if (!roomLit(3) || w.done) return G.ui.say('the furnace', furnaceText());
    if (!w.grate) choices.push(btn('fit a new grate (' + F.ironstone + ' ironstone, you have ' + G.qty('ironstone') + ')', G.qty('ironstone') >= F.ironstone, () => {
      if (ws().grate) return;
      if (!G.take('ironstone', F.ironstone)) return W.log('It takes ' + F.ironstone + ' lumps of ironstone, and you have ' + G.qty('ironstone') + '.', 'muted');
      w.grate = true; console.log('[works] grate fitted');
      after(z, 'You hammer the ironstone into bars and lay them across the bottom of the furnace. It will hold a fire.');
    }));
    else {
      // amounts worked out again on the click: Pell keeps using wax and fireflies while the dialog is open
      const amounts = () => [Math.min(Math.floor(w.store.candles), F.candles - f.candles), Math.min(Math.floor(w.store.wax), F.wax - f.wax), Math.max(0, Math.min(Math.floor(G.state.fireflies), F.ff - f.ff))];
      const [c0, x0, y0] = amounts();
      choices.push(btn('feed it what you have (' + c0 + ' candles, ' + fmt(x0) + ' wax, ' + fmt(y0) + ' fireflies)', c0 + x0 + y0 > 0, () => {
        if (ws().done) return;
        const [c, x, y] = amounts();
        if (y > 0 && !G.spend(y)) return;
        f.candles += c; w.store.candles -= c; f.wax += x; w.store.wax -= x; f.ff += y;
        console.log('[works] fed the furnace', c, 'candles', x, 'wax', y, 'ff; now', JSON.stringify(f));
        if (f.candles >= F.candles && f.wax >= F.wax && f.ff >= F.ff) return lightFurnace(z);
        after(z, 'The furnace takes it. It\'s warm now, and a dull red glow comes up through the grate.');
      }));
    }
    choices.push({ label: 'leave it', fn: () => {} });
    G.ui.say('the furnace', furnaceText(), choices);
  }
  function lightFurnace(z) {
    const w = ws(); w.done = true;
    z.ambient = 0.35;   // the engine reads a zone's ambient on entry only
    console.log('[works] THE FURNACE IS LIT: tier 1 done at playTime', G.state.playTime);
    G.findSecret('works_furnace');
    G.discover('n_works');
    z.invalidate();
    after(z, 'The furnace catches with a thump you feel through your boots, and roars. Heat rolls down the hall, every lamp in the works flares up, and outside, the chimney glows over the village.', 'c-ff');
    G.ui.toast('The furnace at the lantern works is lit.', 6000);
  }

  // helpers standing in the works once hired
  const HELPER_SPECS = [
    { kind: 'npc', id: 'w_pell', x: 13, y: 4, name: 'Pell', glyph: '☻', color: '#f0d8a8', desc: 'Pell, in her apron, running the benches.', when: () => ws().pell,
      lines: () => [ws().off ? 'You asked me to stop the benches, so I\'ve stopped them. Tell me when you want them going again.' : 'It\'s just like baking, really. Wax goes in, candles come out, and you mustn\'t open the door too early.'] },
    { kind: 'npc', id: 'w_ida', x: 30, y: 11, name: 'Ida', glyph: '☻', color: '#f4a261', desc: 'Ida, with her net over her shoulder, listening at a hive.', when: () => ws().ida,
      lines: () => ['They like it when you talk to them. It doesn\'t matter what about, they just like the noise.'] },
  ];
  function spawnHelpers(z) { for (const h of HELPER_SPECS) if (h.when() && !z.find(h.id)) z.spawn(Object.assign({}, h)); }

  function refreshAll(z) {
    if (!z || z.id !== ZID) return;
    for (const e of z.entities) { if (e.kind === 'wslot') { e._k = null; refreshSlot(e); } else if (e.kind === 'wlamp') refreshLamp(e); }
    const fur = z.find('furnace'); if (fur) refreshFurnace(fur);
    z.invalidate();
  }
  function refreshFurnace(e) {
    const w = ws();
    e.light = w.done ? W.light({ radius: 22, color: '#ff9a4a', intensity: 1.6, flicker: 0.2 }) : w.grate && (w.furnace.candles || w.furnace.wax || w.furnace.ff) ? W.light({ radius: 4, color: '#c0502a', intensity: 0.6, flicker: 0.3 }) : null;
    e.desc = furnaceText();
  }

  // ---------- the zone ----------
  const FURNACE_SPRITE = ['▄█████▄', '██▀▀▀██', '██▒▒▒██', '▀▀▀▀▀▀▀'];
  G.registerZone({
    id: ZID, name: 'the lantern works', scale: 2, map: MAP, music: 'lantern-works',
    stock: () => G.works.stockRows(),
    get ambient() { return ws().done ? 0.35 : 0.02; }, ambientColor: '#c9a87a',
    spawn: { x: DOOR.x, y: DOOR.y - 1 }, entries: { door: { x: DOOR.x, y: DOOR.y - 1 } },
    travel: { name: 'the lantern works', x: 40, y: 11, at: 'door', links: ['village'] },
    legend: {
      '#': { tile: '#', name: 'a brick wall', color: ['#6a4a3a', '#62443a', '#704e3e'], desc: 'A brick wall, black with old soot.' },
      '_': { tile: '_', name: 'floorboards', color: ['#5a4a3a', '#54453a'] },
      h: { tile: '.', glyph: '▫', name: 'flagstones', color: ['#5e5a52', '#58544c'], desc: 'Big flagstones, worn smooth.' },
      a: { tile: '_', name: 'an archway', glyph: '_', color: '#5a4a3a', desc: 'An open archway through to the next room.' },
      '+': { tile: '_', glyph: '+', color: '#b07a40', name: 'the door', desc: 'The door back out to the village.' },
      y: { tile: '_', glyph: '+', color: '#b07a40', name: 'the yard door', desc: 'A door out to the yard behind the works.' },
    },
    entities: [
      ...SLOTS.map((s) => ({ kind: 'wslot', id: 'slot_' + s.id, slot: s.id, room: s.room, x: s.x, y: s.y })),
      { kind: 'wslot', id: 'slot_bench0', slot: 'bench0', room: 0, x: 11, y: 3 },
      ...LAMPS.map((p, i) => ({ kind: 'wlamp', id: 'wlamp_' + i, room: i, x: p.x, y: p.y })),
      { kind: 'thing', id: 'orderbook', x: 4, y: 19, glyph: '▤', color: '#c8b088', name: 'the order book', desc: 'A big ledger on a desk by the door.', verb: 'read', onBump: bookBump },
      { kind: 'thing', id: 'shelves', x: 18, y: 19, glyph: '≡', color: '#a08060', name: 'the shelves', desc: 'Shelves by the door, for whatever the works makes.', verb: 'look at', onBump: shelvesBump },
      { kind: 'thing', id: 'furnace', x: 88, y: 9, glyph: '█', color: '#7a4a3a', name: 'the furnace', desc: () => furnaceText(), verb: 'look at', onBump: furnaceBump,
        sprite: FURNACE_SPRITE, spriteAnchor: { x: 3, y: 2 }, footprint: true, spriteColor: (ch, i, j) => (ch === '▒' ? (ws().done ? '#ffb050' : ws().grate ? '#8a3a2a' : '#3a2a22') : ch === '▀' && j === 3 && ws().done && ws().eve && ws().eve.dampers.back === 'open' ? '#ff8a3a' : null) },
      { kind: 'exit', id: 'works_out', x: DOOR.x, y: DOOR.y, glyph: '+', color: '#b07a40', name: 'the door', desc: 'Back out to the village.', to: 'village', at: 'works' },
      ...HELPER_SPECS,
    ],
    onEnter(z) {
      if (!ws().open) W.log('There was a note pinned to the door: "To whoever keeps sorting out the monsters round here: you may as well have the works, because nobody else can see in there. Key under the mat. - Toll." The key was under the mat.', 'muted');
      ws().open = true; z.ambient = ws().done ? 0.35 : 0.02;
      console.log('[works] enter; rooms', ws().rooms, 'stations', Object.keys(ws().st).length, 'shelves', JSON.stringify(ws().store));
      G.discover('n_works');
      refreshAll(z); pinOrder();
    },
    // the engine calls a zone's onTick once a second with no dt (engine.js), so this runs every call
    onTick(z) { const f = z.find('furnace'); if (f) refreshFurnace(f); pinOrder(); },
  });

  G.registerSecret('works_furnace', 'the furnace at the lantern works');
  G.registerNote({ id: 'n_works', cat: 'places', title: 'the lantern works',
    text: () => 'The old lantern works, the long brick building east of the apothecary. It has been shut since the night began.\n\n'
      + 'Glowcap beds grow food for the hives, hives make **wax**, and the chandler\'s bench turns wax and {ff|fireflies} into **candles**. Candles light the next room.'
      + (ws().done ? '\n\nThe furnace in the great hall is lit again. It\'s hot enough to melt sand.' : '') });

  // ---------- the way in, from the village ----------
  // The works' door and its outside are added to the village zone from here, so the pillar stays in one file.
  // Gate: Old Gulp, the frog at the bottom of the well (the owner's call, 2026-12-07). Every route past the well
  // beats him (every savestate past the well has gulpDead), so the gate can't lock the works.
  const worksOpen = () => G.flag('gulpDead');
  G.works.opens = worksOpen;
  const V = G.data.zones.village;
  const OUT = { x: 158, y: 57 };   // the door cell in the village (a gap in the building's front wall); you come out one step south
  V.entries.works = { x: OUT.x, y: OUT.y + 1 };
  V.entities.push(
    { kind: 'thing', id: 'works_building', x: OUT.x - 3, y: OUT.y - 3, glyph: '▐', color: '#6a4a3a', name: 'the lantern works', verb: null,
      desc: () => (ws().done ? 'The old lantern works, with its chimney glowing.' : 'The old lantern works: a long brick building with a tall chimney and soot round every window.'),
      sprite: ['    ▐█▌        ', '▄▄▄▄███▄▄▄▄▄▄▄▄', '█▒▒█▒▒█▒▒█▒▒█▒█', '███████ ███████'], spriteAnchor: { x: 4, y: 0 }, footprint: true,
      spriteColor: (ch) => (ch === '▒' ? (ws().done ? '#ffb050' : '#2a2a3a') : null) },
    { kind: 'exit', id: 'to_works', x: OUT.x, y: OUT.y, glyph: '+', color: '#b07a40', name: 'the works door', to: ZID, at: 'door',
      desc: () => (worksOpen() ? 'The door of the old lantern works, with a note pinned to it.' : 'The door of the old lantern works, with a chain through the handles.'),
      requires: () => worksOpen(),
      lockedText: 'The door of the old lantern works is chained shut. A notice on it says: "CLOSED UNTIL THE MORNING. - A. TOLL, MAYOR"' },
    { kind: 'thing', id: 'works_chimney', x: OUT.x - 2, y: OUT.y - 3, hidden: true, solid: false, verb: null, name: 'the works chimney',
      light: { radius: 8, color: '#ff9a4a', intensity: 1, flicker: 0.2 }, when: () => ws().done },
  );
  // a pointer the first time you're back in the village once it opens (state-based, so old saves get it too)
  G.on('zone', (id) => {
    if (id !== 'village' || !worksOpen() || ws().open || G.flag('worksPointed')) return;
    G.setFlag('worksPointed');
    W.hint('Someone has pinned a note to the door of the old lantern works, the long brick building east of the apothecary.');
  });
})();
