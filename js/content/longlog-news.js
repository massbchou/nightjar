// HOW YOU FIND OUT ABOUT THE LONG LOG, AND WHAT'S NEW IN IT. docs/wiki/47-long-log.md, "Being told, and seeing what you can pay".
// Owner, 2026-12-28: it was "pretty contrived. It should be really obvious and/or spelled out by somebody considering how integral
// to the game"; "even clearer than following the beetle, it's gotta be *really* obvious"; "this is the area that expands as you
// clear more stuff"; and, of the side panel, "display your material inventory here ... so it's easy to see if you can afford stuff".
// Four parts, all of which work from the shops, wants and boughs as registered. A new area adds a line here only for somebody new: a
// seller in WHO, a person with wants in HOMES (their place on the map) and in WHERE (what the board says):
//   1. Tolliver flies to wherever you are once the naga is dead, says what the log is, and offers to send you there. From then on it
//      is on the map and one click away (twilight-course.js reads TWL.town.told); the beetle at the gate is still there to follow.
//   2. The job box in the side panel: go there; then what opens the shops; then what's new since you last looked (zoneDef.job).
//   3. News: a row in a shop, a want or a bough that wasn't there before. It shows as a toast, on the map under the place the
//      person lives, on the map's tab, in the job box, and as `new` on the row itself, until you've been to see them.
//   4. The materials in the side panel: what the people here take today, with how many you have, none included (zoneDef.stock).
// Saved: flag twLogTold; zoneData('tw_log') = { known: {who: {key: 1}}, news: [{who, key, text, seen?}] }.
(function () {
  const W = G.world, fx = W.fx, TWL = G.twilight, WM = G.worldmap, BEETLE = 'gloambeetle';
  const flag = (f) => !!G.flag(f), log = () => G.zoneData('tw_log'), met = (id) => G.wants.met(id) > 0, opened = () => flag('twLogOpen'), told = () => flag('twLogTold') || opened();
  const cost = (c) => { const v = (typeof c === 'function' ? c() : c) || {}; return { fireflies: v.fireflies || 0, items: v.items || {} }; };

  // ---------------------------------------------------------------- who does what
  // at: the place on a map they're found at (a place of the twilight's sheet, or a zone of Hollowmere's). first: the want that opens them.
  // shop: whose rows are watched for news. Tolliver's aren't: his lots change all the time, and he says so.
  const WHO = [
    { who: 'tolliver', name: 'Tolliver Pye', does: 'three odd things at a time, and the racing', at: 'log', first: 'tolliver1' },
    { who: 'tansy', name: 'Aunt Tansy', does: 'armour and clothes', at: 'log', shop: 'tansy', first: 'tansy1', race: true },
    { who: 'junior', name: 'Junior', does: 'potions', at: 'log', shop: 'junior', first: 'junior1', race: true },
    { who: 'clement', name: 'Clement Box', does: 'grafts, which make you stronger for good', at: 'log', shop: 'clement', first: 'clement1', race: true },
    { who: 'brannoch', name: 'Brannoch the smith', does: 'weapons', at: 'village', where: 'home in Hollowmere', shop: 'brannoch', first: 'brannoch1' },
    { who: 'oswin', name: 'Oswin', does: 'the naga coat, and broth', at: 'house', where: 'the clerk\'s house', shop: 'oswin' },
  ];
  const HOMES = { thole: 'log', mayor: 'village', mags: 'village', pell: 'village', dree: 'lake' }, person = (who) => WHO.find((p) => p.who === who);   // others who ask for things
  const placeOf = (who) => (person(who) ? person(who).at : HOMES[who] || null);
  const isOpen = (p) => (p.first ? met(p.first) : true);
  const short = (id) => { const n = cost(G.data.wants[id].need).items, i = Object.keys(n)[0]; return { id: i, n: n[i], show: !!G.data.wants[id].show }; };
  const state = (p) => {
    if (isOpen(p)) return 'open'; if (p.race && !flag('twRaced')) return 'opens after your first race';
    const q = short(p.first); return (q.show ? 'wants to see ' : 'wants ') + G.qtyName(q.id, q.n);
  };
  const facts = () => WHO.map((p) => [p.name + (p.where ? ' (' + p.where + ')' : '') + ': ' + p.does, state(p), isOpen(p) ? 'good' : '']).concat([['Mrs Stott (the weighing yard, by the far hedges): pays ' + G.farground.pays(), 'open', 'good']]).concat(G.darkwood && G.darkwood.mem().stall ? [['the kobold\'s bakery (in the dark forest): bread and buns', 'open', 'good']] : []).concat(met('castlecaptain') ? [['the captain (in the castle): what came off the hill', 'open', 'good']] : []);
  const page = () => ({ who: 'who does what', facts: facts(), text: '' });

  // ---------------------------------------------------------------- news
  // a row counts when it's a thing of its own to have: grades, tempering, ready-made bottles and the like come and go too often
  const rows = (p) => { const sh = p.shop && G.data.shops[p.shop], b = sh ? G.state.flags['shop_' + p.shop] || {} : {}; return sh ? sh.items.filter((it) => (!it.service || /^up_/.test(it.key)) && (!it.if || it.if()) && !(it.once && b[it.service ? it.key : it.id])) : []; };
  const rowName = (it) => (it.service ? (typeof it.name === 'function' ? it.name() : it.name) : G.item(it.id).name), rowKey = (it) => (it.service ? it.key : it.id);
  const here = () => log().news || [], still = (n) => { if (n.want) { const w = G.data.wants[n.key.slice(2)]; return !!w && G.wants.open(w); } const p = person(n.who); return /^b:/.test(n.key) || !p || rows(p).some((it) => rowKey(it) === n.key); }, fresh = () => here().filter((n) => !n.seen && still(n));   // not once it's gone again: the silk that gave Dree an idea may be spent
  function check() {
    if (!opened()) return; const d = log(), known = d.known || (d.known = {}), got = []; d.news = d.news || [];
    const see = (who, book, list) => { const old = known[book], k = known[book] = old || {}; for (const [key, text] of list) if (!k[key]) { k[key] = 1; if (old) got.push({ who, key, text }); } };   // the first look at anybody is no news: they tell you themselves
    for (const p of WHO) if (p.shop && isOpen(p)) see(p.who, p.who, rows(p).map((it) => [rowKey(it), rowName(it)]));
    if (met('clement1')) see('clement', 'boughs', G.skills.boughs().map((b) => ['b:' + b.id, 'a new bough to graft on, ' + b.name]));
    see('', 'wants', []); for (const w of G.wants.all()) if (placeOf(w.who) && !w.offBoard && !WHO.some((p) => p.first === w.id) && G.wants.open(w)) { const k = known.wants; if (!k[w.id]) { k[w.id] = 1; if (d.wantsRead) got.push({ who: w.who, key: 'w:' + w.id, text: 'wants ' + w.short, want: true }); } }
    d.wantsRead = true; if (!got.length) return;
    d.news = d.news.filter((n) => !n.seen).concat(got); console.log('[log] news:', got.map((n) => n.who + ' ' + n.key).join(', ')); bar();
    G.ui.toast((got.some((n) => placeOf(n.who) === 'log') ? 'New in the long log. ' : 'New. ') + say(got[0]) + (got.length > 1 ? ' And ' + (got.length - 1) + ' more: see the map.' : ''));
  }
  const called = (who) => (person(who) || {}).name || (G.data.wants && (Object.values(G.data.wants).find((w) => w.who === who) || {}).name) || who;
  const say = (n) => called(n.who) + (n.want ? ' ' + n.text : ' has ' + n.text) + '.';
  let label = null; const bar = () => { const t = mapWord(); if (t !== label) { label = t; G.ui.renderTabs(); } };
  // you've been to see them: it stops being news, but the rows keep their mark until you go somewhere else
  const visited = (who) => { let n = 0; for (const q of here()) if (q.who === who && !q.seen) { q.seen = true; n++; } if (n) bar(); };
  const at = (place) => { const names = [...new Set(fresh().filter((n) => placeOf(n.who) === place).map((n) => called(n.who)))]; return names.length ? 'new: ' + (names.length > 2 ? names.length + ' people' : names.join(', ')) : null; };   // three names ran into the label beside it on the map
  const mapWord = () => ((told() && !opened()) || fresh().length || G.farground.unseen().length ? 'world map (new)' : 'world map');
  G.shopNew = (shop, key) => here().some((n) => n.key === key && (person(n.who) || {}).shop === shop);   // js/core/shop.js marks the row
  { const open = G.openShop; G.openShop = (id, ...a) => { check(); const p = WHO.find((q) => q.shop === id); const r = open(id, ...a); if (p) visited(p.who); return r; }; }
  { const ask = TWL.askFor; TWL.askFor = (who, ...a) => { visited(who); return ask(who, ...a); }; }   // its choices are in front of you now
  let due = 0; for (const ev of ['want', 'realmboss', 'realmplace', 'rematch', 'upgrade', 'carriedout']) G.on(ev, () => { due = 1.5; });
  G.on('item', () => { due = Math.max(due, 1.5); }); G.on('zone', () => { const d = log(); if (d.news) d.news = d.news.filter((n) => !n.seen); check(); bar(); }); G.on('load', () => { label = null; pye = null; calm = 0; });

  // ---------------------------------------------------------------- the job box
  const need = (id) => { const q = short(id); return G.qtyName(q.id, q.n) + (q.show ? '' : ' (you have ' + G.fmtHave(G.qty(q.id), q.n) + ')'); };
  function job(z) {
    const climb = G.lich.climbJob(z); if (climb) return climb;   // the lich's tower until he's dead (js/content/realm/lich-small.js)
    const again = TWL.nagaJob(z) || G.realm.againJob(z); if (again && (z.id !== 'tw_log')) return again;   // what brings a beaten boss back
    if (!flag('twnagaDead') && !opened()) return null;
    if (!opened()) return !told() ? null : z.id === 'tw_logdoor' ? { head: 'the long log', text: 'Knock on the round door.' } : { head: 'go to the long log', text: 'It\'s a town in a fallen tree, with shops that make things out of what you\'ve found. To go there, press m and click it.' };
    if (z.id !== 'tw_log') return null;
    if (!met('tolliver1')) return { head: 'get the shops open', text: 'Talk to Tolliver Pye, the magpie in the square. He wants ' + need('tolliver1') + '.' };
    if (!flag('twRaced')) return { head: 'get the shops open', text: 'Run a race, win or lose. The stairs are in the square.' };
    const shut = WHO.filter((p) => p.first && !isOpen(p) && (p.who !== 'brannoch' || G.qty('nagascale') > 0)), news = fresh();
    const L = shut.map((p) => p.name + (p.where ? ', ' + p.where + ',' : '') + (short(p.first).show ? ' wants to see ' : ' wants ') + need(p.first) + '.');
    if (news.length) L.push(...news.slice(0, 3).map((n) => (shut.length ? 'New: ' : '') + say(n)), ...(news.length > 3 ? ['And ' + (news.length - 3) + ' more.'] : []));
    return L.length ? { head: shut.length ? 'get the shops open' : 'new', text: L.join('\n') } : again;
  }

  // ---------------------------------------------------------------- the materials in the side panel
  const plain = (id) => G.qtyName(id, 2).replace(/^2 (\w+ of )?/, '');   // 'grave wax', not '2 lumps of grave wax'
  let order = null; const place = (id) => (order || (order = Object.fromEntries(Object.keys(G.data.items).map((k, i) => [k, i]))))[id];
  function takes(who) {   // what these people would take today, always in the same order
    const n = {}, add = (c) => { for (const i in cost(c).items) if (i !== BEETLE) n[i] = (n[i] || 0) + 1; };
    for (const w of who) {
      const sh = G.data.shops[w], b = sh ? G.state.flags['shop_' + w] || {} : {};
      if (sh) for (const it of sh.items) if (it.cost && (!it.if || it.if()) && !(it.once && b[it.service ? it.key : it.id])) add(it.cost);
      for (const q of G.wants.of(w)) if (!q.show) add(q.need);
      if (w === 'clement') for (const s of G.skills.all()) if (!G.skills.has(s.id) && !G.skills.rival(s)) add(s.cost);
    }
    return Object.keys(n).sort((a, b) => place(a) - place(b));
  }
  const line = (id) => ({ glyph: G.item(id).glyph || '♣', color: G.item(id).color || '#d8e0f0', name: plain(id), n: G.qty(id) });
  const PANEL = {
    tw_log: () => takes(['tansy', 'junior', 'clement', 'tolliver']), tw_oswin: () => takes(['oswin']),
    tw_court: (z) => (!opened() || z.fight ? [] : [...new Set(Object.values(window.REALM_TUNING.COURT).filter(() => !TWL.courtWhole()).flatMap((c) => Object.keys(c.items || {})).filter((i) => i !== BEETLE).concat('nagascale', 'nagatooth'))]),
    village: (z) => { const e = opened() && z.find('brannoch'); return e && Math.hypot(e.x - z.player.x, (e.y - z.player.y) * W.CELL_ASPECT) < W.S(14) ? takes(['brannoch']) : []; } };
  // worked out twice a second: the panel is drawn eight times a second, and this goes through every row of every shop
  let was = { z: null, t: 0, l: [] };
  const stock = (z) => { const t = performance.now(); if (was.z !== z || t - was.t > 500) was = { z, t, l: PANEL[z.id](z) }; return was.l.map(line); };

  G.on('boot', () => {
    for (const def of Object.values(G.data.zones)) {
      if ((def.id === 'twilight' || /^tw_/.test(def.id) || def.id === 'village') && !def.job) def.job = job;
      if (PANEL[def.id]) { const prev = def.stock; def.stock = (z) => (prev ? prev(z) || [] : []).concat(stock(z)); }
    }
  });

  // ---------------------------------------------------------------- Tolliver comes to find you
  const BIRD = [[' \\\\   ', '<(o)>=', ' //   '], ['      ', '<(o)>=', ' "" "" ']], INK = W.rgb('#d0d8f0'), MARK = W.rgb('#8ab0ff');
  let pye = null, calm = 0;
  const quiet = (z) => z && !z.dying && !z.fight && !G.inCombat && !W.frozen && !G.ui.dialogOpen() && G.state.tab === 'outside';
  const wanted = (z) => flag('twnagaDead') && !told() && z && !z.def.side && z.id !== 'tw_logdoor' && z.id !== 'tw_court' /* Clement has just told you a lot there */ && (z.def.job === job);   // the zones with this file's job box: nowhere that has a job of its own
  function draw(pen, z) {   // in over the top of the screen, down beside you, and off again
    const p = z.player, s = pye, dt = z.t - s.t, land = 1.3, up = s.off ? (z.t - s.off) / 1.2 : 0, k = Math.min(1, dt / land), e = 1 - (1 - k) * (1 - k);
    const x = p.x + 7 + (1 - e) * 60 + up * up * 70, y = p.y - 1 - (1 - e) * 24 - up * up * 26, art = BIRD[k < 1 || up ? Math.floor(z.t * 9) % 2 : 1]; if (up >= 1) return;
    art.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ') pen.put(Math.round(x) + i, Math.round(y) + j - 1, c, i > 3 ? MARK : INK); })); pen.glow(Math.round(x) + 2, Math.round(y), INK, 0.35);
  }
  G.on('frame', (dt) => {
    if (due > 0 && (due -= dt) <= 0) { due = 0; check(); }
    const z = W.zone; if (pye && pye.z !== z) pye = null;
    if (pye) { if (!pye.said && z.t - pye.t > 1.5) { if (quiet(z)) tell(z); else if (!G.ui.dialogOpen()) { pye.off = pye.off || z.t; pye.said = true; } } if (pye.off && z.t - pye.off > 1.3) pye = null; return; }
    if (!wanted(z) || !quiet(z)) { calm = 0; return; }
    if ((calm += dt) < 2) return;
    calm = 0; pye = { z, t: z.t }; const me = pye; fx.add(z, { life: 1e9, layer: 'air', until: () => pye !== me, draw: (pen) => { if (pye === me) draw(pen, z); } }); console.log('[log] Tolliver comes to find you in', z.id);
  });
  const door = () => TWL.course.go('the long log', 'tw_logdoor', TWL.PLACE_AT.log).fn();
  function tell(z) {
    const art = TWL.people.arts.tolliver, t = (text) => ({ who: 'Tolliver Pye', text, art }), away = () => { if (pye) pye.off = z.t; };
    pye.said = true; log().pye = 1; G.setFlag('twLogTold'); G.ui.unlockTab('map'); bar(); console.log('[log] told about the long log');
    G.ui.dialog([t('There you are! I\'m Tolliver Pye. That snake\'s had us shut in for years, and when I heard you\'d killed it I flew straight out through the hole in the roof. We live in the long log, which is a whole town inside a fallen tree.'),
      t('We make armour, potions and all sorts out of scales, teeth, silk and cuttings, and you\'ll have some of that on you now. It\'s on your map: press m and click it. Then knock on the round door and tell Barnaby Thole the naga\'s dead, or he won\'t open it.')],
    [{ label: 'go to the long log now', cls: 'ffbtn', fn: () => { away(); door(); } }, { label: 'later', esc: true, fn: away }]);
  }
  G.on('zone', (id) => { if (id === 'tw_logdoor' && flag('twnagaDead') && !told()) { G.setFlag('twLogTold'); bar(); } });   // found it on your own

  // ---------------------------------------------------------------- where somebody is: in words, and pointed out in the street
  const WHERE = { thole: 'by the round door', tolliver: 'by the barrow in the square', tansy: 'at the stall on the top side of the street', junior: 'at the stall on the bottom side of the street', clement: 'at the far end, under the crown', brannoch: 'at the forge in Hollowmere', oswin: 'in the clerk\'s house', mags: 'in Hollowmere', pell: 'in Hollowmere', winnie: 'in the snowy forest', dree: 'in the boat on the lake', mayor: 'in the square in Hollowmere', twcaptain: 'in the castle', twlord: 'in the castle', paperhat: 'in the dark forest', smallyoung: 'at the redcaps\' hill' };
  const where = (w) => w.where || (w.who === 'oswin' && canShow('oswin') ? 'in the square' : WHERE[w.who]) || '', find = (z, who) => z && (z.find('tw_stall_' + who) || z.find('tw_' + who)), canShow = (who) => !!(W.zone && W.zone.id === 'tw_log' && find(W.zone, who)), opens = (id) => { const p = WHO.find((q) => q.first === id); return !!(p && p.shop); };
  let shown = 0;
  function show(who) {   // a line of dots to them and an arrow over them, until you get there or half a minute is up
    const z = W.zone, e = find(z, who), me = ++shown; if (!e) return; console.log('[log] showing the way to', who); const c = W.rgb('#ffe08a'), t0 = z.t, near = () => Math.hypot(e.x - z.player.x, (e.y - z.player.y) * W.CELL_ASPECT) < W.S(4);
    fx.add(z, { life: 1e9, layer: 'air', until: () => shown !== me || z.t - t0 > 30 || near(), draw(pen) {
      const p = z.player, dx = e.x - p.x, dy = e.y - p.y, n = Math.max(1, Math.round(Math.hypot(dx, dy * W.CELL_ASPECT) / 4)), k = (z.t * 5) % 1, bob = Math.round(Math.sin(z.t * 5));
      for (let i = 1; i < n; i++) { const u = (i + k) / n, x = Math.round(p.x + dx * u), y = Math.round(p.y + dy * u); pen.put(x, y, '•', c); pen.glow(x, y, c, 0.15); }
      for (const [i, j, g] of [[0, -4, '|'], [-1, -3, '\\'], [0, -3, '|'], [1, -3, '/'], [0, -2, 'V']]) { pen.put(e.x + i, e.y + j + bob, g, c); pen.glow(e.x + i, e.y + j + bob, c, 0.3); }
    } });
  }

  WM.fresh = at; WM.word = mapWord;   // js/scenes/worldmap.js
  TWL.town = { told, opened, page, facts, at, check, fresh, visited, mapWord, job, takes, wanted, where, canShow, opens, show, called, metPye: () => !!log().pye };
})();
