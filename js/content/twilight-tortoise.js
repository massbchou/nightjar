// THE TORTOISE'S GROVE (zone tw_grove): Marjoram, her sixteen shell plates, and what she gives for them. Spec and intent:
// docs/wiki/44-twilight-tortoise-maze.md. This file: the plates and gifts (data and the gifts' effects), the grove, Marjoram,
// and the grey plate (under her own foot). The other plates' challenges are twilight-plates.js (glade, bramble path, clerk's
// store, wood, back garden, roost) and twilight-knot.js (the knot garden in the maze). State: zoneData('tw_grove') =
// { met, given: { colour: true }, light, appleT, hellos }. A plate you carry is the item twplate_<colour>.
(function () {
  const W = G.world, T = window.TWILIGHT_TUNING, P = T.PLATES, TWL = G.twilight;
  const { LIGHT, WOOD_LEGEND } = TWL, mem = () => { const d = G.zoneData('tw_grove'); d.given = d.given || {}; return d; };

  // ---------------------------------------------------------------- the plates, in shell order (row by row)
  // where: which place it's in and no more (owner, 2026-12-23: "at best it should indicate what's left where"); what to
  // do there is for the place to show. Half a sentence, joined by whereabouts(). gift: the item she gives. Only the
  // ones in PLATES.now (twilight-tuning.js), and those a later place has put down (`place`), can be found (docs/wiki/44 "Adding a plate")
  const PLATES = [
    { id: 'grey', color: '#a8a8b0', gift: 'twcolours', where: 'the grey one\'s round here somewhere' },
    { id: 'gold', color: '#f0c84a', gift: 'twlaces', where: 'a hare has the gold one, in the glade' },
    { id: 'green', color: '#5ab05a', gift: 'twgloves', where: 'the green one\'s in the worst of the thorns' },
    { id: 'white', color: '#f0f0f0', gift: 'twbutton', where: 'the white one\'s in the tower with the graveyard' },
    { id: 'blue', color: '#5a80e0', gift: 'twmatchbox', where: 'the blue one\'s in the wood' },
    { id: 'red', color: '#e05a4a', gift: 'twapple', where: 'the red one\'s by a pond' },
    { id: 'black', color: '#5a5068', gift: 'twyoungraven', where: 'the black one\'s at the raven\'s roost' },
    { id: 'purple', color: '#a070d0', gift: 'twcrown', where: 'the purple one\'s in the hedge maze' },
    // the later places' (60 "The plates"). Their challenges are the places' own: G.realm.plate puts one down, says it can be
    // found, and names the gift. The order here is the shell's, and saves and pictures go by it
    { id: 'orange', color: '#e8904a', where: 'something\'s ringing over the orange one' },
    { id: 'yellow', color: '#f0e070', where: 'the yellow one was at dinner before I was' },
    { id: 'lime', color: '#a0e060', where: 'I dropped the lime one down a well, or up it' },
    { id: 'pink', color: '#f0a0c0', where: 'the pink one went down a hole after a fish' },
    { id: 'magenta', color: '#d050b0', where: 'the magenta one\'s under a hill that hums' },
    { id: 'cyan', color: '#50c8d0', where: 'somebody\'s playing with the cyan one' },
    { id: 'lilac', color: '#c8b0e0', where: 'soldiers have the lilac one' },
    { id: 'brown', color: '#9a6a4a', where: 'the brown one\'s holding up a wall' },
  ];
  // MADE: can be handed in (all of them); NOW: can be found at present. `late` ones are only spoken of once the naga is dead, and one with `heard` when that says so too
  const MADE = PLATES, known = () => NOW.filter((p) => !p.late || (G.flag('twnagaDead') && (!p.heard || p.heard()))), NOW = PLATES.filter((p) => P.now.includes(p.id)), isNow = (id) => P.now.includes(id), item = (id) => 'twplate_' + id;
  const given = (id) => !!mem().given[id], got = (id) => given(id) || G.qty(item(id)) > 0;
  for (const p of MADE) G.registerItem({ id: item(p.id), name: 'a ' + p.id + ' shell plate', color: p.color, desc: 'A six-sided plate of ' + p.id + ' shell, as big as a dinner plate.' });
  // every challenge ends here, once
  function win(id, text) {
    if (got(id)) return false;
    G.give(item(id)); if (text) W.log(text, 'c-acc'); G.discover('n_twplates'); console.log('[plates] won', id); return true;
  }

  // ---------------------------------------------------------------- the gifts
  const GF = P.gifts;
  G.registerItem({ id: 'twcolours', name: 'a box of coloured glass', passive: true, color: '#c8a0e0', does: 'make your light any colour Marjoram has back (ask her)', desc: 'A flat box of coloured glass that fits in a lantern. There\'s a piece for every plate Marjoram has got back.' });
  G.registerItem({ id: 'twlaces', name: 'the hare\'s laces', slot: 'feet', stats: { speed: GF.laces }, color: '#f0c84a', desc: 'A pair of soft shoes that used to belong to a hare, with laces that tie themselves.' });
  G.registerItem({ id: 'twgloves', name: 'bramble gloves', slot: 'hands', stats: { atk: 2 }, color: '#5ab05a', does: 'whatever strikes you up close gets the thorns (' + GF.thorns + ')', desc: 'Gloves plaited out of bramble, with the thorns on the outside.' });
  G.registerItem({ id: 'twbutton', name: 'a shell button', passive: true, stats: { hp: 15 }, color: '#f0f0f0', desc: 'A big white button cut from the edge of a tortoise\'s shell.' });
  G.registerItem({ id: 'twmatchbox', name: 'a moss-lined matchbox', passive: true, color: '#6a9a6a', does: 'catch two beetles at once, about half the time', desc: 'A matchbox with moss in the bottom and air holes in the lid.' });
  G.registerItem({ id: 'twapple', name: 'an evergreen apple', heal: GF.apple, color: '#e05a4a', desc: 'A red apple. When you eat it, the core grows back into an apple in about five minutes. (heals ' + GF.apple + ')' });
  G.registerItem({ id: 'twcore', name: 'an apple core', color: '#a08a5a', desc: 'The core of the evergreen apple, already going red at one end.' });
  G.registerItem({ id: 'twyoungraven', name: 'a young raven', passive: true, color: '#6a5a9a', does: 'send a young raven after the beetles near you, in the twilight, by walking about', desc: 'A young raven that follows you about in the twilight and fetches beetles for you.' });
  G.registerItem({ id: 'twcrown', name: 'a crown of box leaves', slot: 'head', stats: { hp: 20, regen: 0.5, def: 1 }, color: '#8ac08a', desc: 'A crown clipped out of a box hedge. It\'s still growing, so it needs a trim now and then.' });
  G.registerItem({ id: 'twshell', name: 'a shell of your own', passive: true, color: '#b0a070', does: 'get down behind it by standing still and doing nothing, and blows only hurt you half as much', desc: 'A small round shell with eight colours in it. Most of you fits behind it, as long as you keep still.' });

  // the apple: eaten (the note below; not when it is stolen), it leaves the core, and the core is an apple again GF.regrow seconds of play later
  G.on('tick', () => {
    if (!G.qty('twcore') || G.state.playTime - (mem().appleT || 0) < GF.regrow) return;
    G.take('twcore', 1); G.give('twapple', 1, true); if (W.zone) W.log('The apple core in your satchel is an apple again.', 'c-good');
  });
  // the gloves: a creature that strikes you from beside you takes the thorns, a moment later (never inside its own blow)
  const thorned = [];
  G.on('playerHurt', (info) => {
    const e = info.by, z = W.zone; if (!e || !info.hit || !z || e.dead || e.kind !== 'enemy' || !G.state.equip || G.state.equip.hands !== 'twgloves') return;
    const c = e.sprite ? W.spriteCells(e) : [e], p = z.player; if (c.some((q) => Math.abs(q.x - p.x) <= 2 && Math.abs(q.y - p.y) <= 2)) thorned.push({ e, z });
  });
  // the shell: its own clock, because the engine's stillness clock doesn't notice blows, spells or eating. Being down or
  // held is not standing still
  let idle = 0; const note = W.habit.note; W.habit.note = (...a) => { if (a[0] === 'eat' && a[1] && a[1].item === 'twapple') { G.give('twcore', 1, true); mem().appleT = G.state.playTime; } if (a[0] !== 'still') idle = 0; return note.apply(W.habit, a); };
  G.on('frame', (dt) => {
    while (thorned.length) { const t = thorned.shift(); if (t.z === W.zone && !t.e.dead) W.damageEnemy(t.e, GF.thorns, { src: 'thorns' }); }
    idle = !W.zone || W._stillT < idle || W.cd.attack > 0 || W._eat || W.status.has('down') || W.status.has('held') ? 0 : idle + dt;
  });
  G.on('playerHurt', (info) => {
    if (!(info.amount > 1) || !info.hit || Math.min(idle, W._stillT) < GF.still || !G.qty('twshell')) return;
    info.amount = Math.ceil(info.amount / 2); W.logOnce('twshell', 'You get down behind the shell, and the worst of it goes over you.', 'c-water');
  });
  // the lantern's colour (engine playerLight asks W.lightTint)
  W.lightTint = () => { const c = G.state && G.qty('twcolours') && mem().light; const p = c && PLATES.find((q) => q.id === c); return p ? p.color : null; };
  // the young raven: flies along behind you in the realm; while you are walking it goes and gets a beetle near you
  const isTw = (id) => id === 'twilight' || /^tw_/.test(id);
  G.registerEntityKind('twyoung', { layer: 5, verb: () => null, defaults: { solid: false, glyph: 'v', color: '#8a7ab8', name: 'your young raven', desc: 'Your young raven, which hops along behind you and tries to eat the gravel.' },
    init(e) { e.fx = e.x; e.fy = e.y; e.cd = GF.fetch; },
    onTick(e, dt, z) {
      const p = z.player; e.cd -= dt;
      if (e.cd <= 0 && !e.after && W._stillT < 4 && !G.inCombat) e.after = z.entities.filter((b) => b.kind === 'twbeetle' && !b.dead && Math.abs(b.x - p.x) <= 24 && Math.abs(b.y - p.y) <= 12)[0] || null;
      if (e.after && (e.after.dead || !z.entities.includes(e.after))) e.after = null;
      const to = e.after || { x: p.x - 4, y: p.y - 1 }, dx = to.x - e.fx, dy = to.y - e.fy, d = Math.hypot(dx, dy * W.CELL_ASPECT), v = Math.min(d, (e.after ? 34 : Math.max(14, d * 2)) * dt);
      if (d > 0.5) { e.fx += dx / d * v; e.fy += dy / d * v; e.x = Math.max(0, Math.min(z.w - 1, Math.round(e.fx))); e.y = Math.max(0, Math.min(z.h - 1, Math.round(e.fy))); }
      e.glyph = Math.floor(z.t * 6) % 2 && d > 1 ? '^' : 'v';
      if (e.after && d < 2) { const b = e.after; e.after = null; e.cd = GF.fetch; TWL.beetles.take(b, z, 'raven'); }
    } });
  G.on('zone', (id, z) => { if (isTw(id) && G.qty('twyoungraven') && !z.find('tw_young')) z.spawn({ kind: 'twyoung', id: 'tw_young', x: z.player.x, y: z.player.y }); });

  // ---------------------------------------------------------------- Marjoram
  // four rows of four plates; [=] is a plate. The rim sticks out at the back (left): the four cells under it are open
  // ground, and nothing that falls can land there
  const ART = [
    '      .-""""""""""""-.        ',
    '    .\':[=][=][=][=]::\'.  ___  ',
    '   /::[=][=][=][=]::::\\/ o \\ ',
    '  |::[=][=][=][=]::::::|  _/  ',
    '  |::[=][=][=][=]:::::_|-\'    ',
    '.___|_________________/       ',
    '    (__)         (__)         ',
  ].map((r) => r.padEnd(30).slice(0, 30));
  const COL0 = [0, 7, 6, 5, 5];
  const colour = (ch, i, j) => { if (j >= 1 && j <= 4) { const k = i - COL0[j]; if (k >= 0 && k < 12) { const p = PLATES[(j - 1) * 4 + Math.floor(k / 3)]; return given(p.id) ? p.color : '#4e5048'; } } return ch === ':' ? '#5a6248' : null; };
  const AT = { x: 62, y: 18 };   // the sprite's top left cell
  // where nothing that falls can land: under the back rim, and under her between the front and back feet
  const RIM = [0, 1, 2, 3, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((k) => ({ x: AT.x + k, y: AT.y + 6 }));
  // HOW SHE TALKS (docs/wiki/44 "How Marjoram talks"; owner, 2026-12-23: "give majoram a distinct speaking style ... No, AI
  // prose is not a speaking style"): everything takes her ages and she doesn't mind. She is always a conversation behind,
  // and to her your week away was a moment. Plain full sentences, no wisdom, no pet names.
  const say = (t) => ({ who: 'Marjoram', text: t });
  const THANKS = ['Thank you! I\'d only just started thinking about what to give you for it, but I hope you\'ll like this.', 'Oh, thank you, that\'s the itchy one! I\'ve got something for you, too.', 'That one fell off while I was having my lunch, and I was going to look round for it as soon as I\'d finished. Thank you, and this is for you.', 'How kind of you! I\'ve been keeping your present under my chin. Wait there while I lift my head.'];
  // HELLOS: the first talk after you've been away; STILL: any more in the same visit
  const HELLOS = ['Hello again! Did you have a nice time? You look as if you\'ve been running.', 'Oh, have you been out? I was still getting round to saying goodbye.', 'Hello again! I found some dandelions while you were out, and I\'ve saved you a stalk.', 'You\'re back! A beetle has been walking up my neck since you left, and I think it wants to sit on my head.', 'Hello! It\'s a lovely evening, isn\'t it? It was yesterday as well, and I expect it will be tomorrow.', 'Hello again! I\'ve walked over to that fern and back, and now my feet are a bit sore.'];
  const STILL = ['Sorry, I can\'t talk until I\'ve finished this leaf.', 'Are you eating properly? There\'s plenty of clover here, and you\'re welcome to some of mine.', 'I\'m going to scratch my ear today, so I\'ve started lifting my foot.', 'I do like having my shell washed, but it never rains here.'];
  const ALMOST = 'I can remember a tree next to one of the other plates, but that\'s as far as I\'ve got.';   // some plates can't be found yet
  const count = () => PLATES.filter((p) => given(p.id)).length;
  // a plate whose present isn't in the game (yet): she gives it on the first visit it is
  function owed() { const d = mem(), now = (d.owed || []).filter((id) => { const g = PLATES.find((p) => p.id === id).gift; return g && G.data.items[g]; }); if (now.length) d.owed = d.owed.filter((id) => !now.includes(id)); return now.map((id) => PLATES.find((p) => p.id === id).gift); }
  function handIn(lines) {
    const d = mem(); const have = MADE.filter((p) => G.qty(item(p.id)) > 0), gifts = owed(); if (!have.length) { if (gifts.length) lines.push(say('I\'ve found that present I owed you!')); return gifts; }
    const thanks = have.length > 1 ? 'Goodness, all of those at once? I\'d only thought of one present so far, but I\'ll find you the others too.' : THANKS[count() % THANKS.length];
    for (const p of have) { G.take(item(p.id), 1); d.given[p.id] = true; if (p.gift && G.data.items[p.gift]) gifts.push(p.gift); else { (d.owed = d.owed || []).push(p.id); } console.log('[plates] handed in', p.id); }
    lines.push({ who: '', text: have.length === 1 ? 'You fit the ' + have[0].id + ' plate back onto her shell, and it clicks into place.' : 'You fit the plates back onto her shell, and they click into place.' });
    lines.push(say(thanks));
    if (count() >= P.shellAt && !G.qty('twshell')) { gifts.push('twshell'); lines.push(say('That\'s half of them back already! You ought to have a shell too. When something\'s coming to hit me, I get right down behind mine and don\'t move until it\'s gone away.')); }
    if (count() === PLATES.length) lines.push(...TWL.marjoramWhole());   // realm/rails-tortoise.js
    return gifts;
  }
  const give = (gifts) => { for (const g of gifts) { G.give(g); const p = MADE.find((q) => q.gift === g); W.log(p ? 'For the ' + p.id + ' plate she gives you ' + G.item(g).name + '.' : 'She gives you ' + G.item(g).name + '.', 'c-good'); } if (gifts.includes('twcolours')) G.give('gloambeetle', GF.beetles); };
  function places(again) {
    const d = mem(), all = known().filter((p) => !got(p.id)).map((p) => p.where); if (!all.length) return [];
    // no more than five at a time, the next five when she's asked again
    const from = all.length > 5 && again ? (d.told = ((d.told || 0) + 5) % all.length) : 0, l = all.length > 5 ? [0, 1, 2, 3, 4].map((k) => all[(from + k) % all.length]) : all, rest = PLATES.some((p) => !got(p.id) && !known().includes(p));
    const t = l.length === 1 ? l[0] : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
    return [say(t[0].toUpperCase() + t.slice(1) + (all.length > 5 ? '. There were some others as well. Ask me again when I\'ve got my breath back.' : !rest ? '.' : again ? '. I still can\'t remember where the rest went.' : '. I\'ll remember where the rest went if you give me a few years.'))];
  }
  function lights() {
    const d = mem(), o = [{ label: 'plain', fn: () => { d.light = null; W._pl = null; } }].concat(PLATES.filter((p) => given(p.id)).map((p) => ({ label: p.id, fn: () => { d.light = p.id; W._pl = null; } })));
    G.ui.dialog([say('Which colour would you like? I can wait while you choose.')], o.concat([{ label: 'leave it', esc: true, fn: () => {} }]));
  }
  function talk() {
    const d = mem(), z = W.zone, lines = [], first = !d.met; d.met = true; G.meet('marjoram'); G.discover('n_marjoram');
    if (first) {
      lines.push(say('Hello! I\'m Marjoram. I heard you coming, and I\'ve been waking up ever since.'),
        say('I used to have sixteen plates on this shell, and they\'ve all come off. I\'d look for them myself, but I\'ve only just got back from the hedge maze, and that took me a year. If you bring me any, I\'ll give you something for each one.'));
    }
    const gifts = handIn(lines);
    if (!lines.length) lines.push(say(z.talked ? STILL[((d.hellos || 0) + z.talked) % STILL.length] : known().every((p) => got(p.id)) && count() < PLATES.length && d.hellos % 2 ? ALMOST : HELLOS[(d.hellos || 0) % HELLOS.length]));
    if (!first && !gifts.length && !z.talked) d.hellos = (d.hellos || 0) + 1;
    z.talked = (z.talked || 0) + 1;
    const ch = [];
    if (known().some((p) => !got(p.id))) ch.push({ label: first ? 'where did they come off?' : 'what\'s left?', fn: () => G.ui.dialog(places(!first)) });
    if (given('grey') || gifts.includes('twcolours')) ch.push({ label: 'the lantern glass', fn: lights });
    if (count() === PLATES.length && !gifts.length) ch.push({ label: 'climb on', fn: () => TWL.marjoramRide(z) });
    if (ch.length) ch.push({ label: 'goodbye', esc: true, fn: () => {} });
    G.ui.dialog(lines, ch.length ? ch : undefined);
    give(gifts);   // after the talk is up, so the find cards wait behind it
  }
  G.registerCast({ id: 'marjoram', name: 'Marjoram', role: 'a tortoise', order: 48, line: 'She has started clapping, and should be finished by spring.' });

  // ---------------------------------------------------------------- the grove
  const GW = 140, GH = 50, ARRIVE = { x: 28, y: 25 };
  const map = (() => {
    const K = G.mapkit.grid(GW, GH, 'Y', 9801);
    K.disc(76, 25, 52, 19, ','); for (let i = 0; i < 10; i++) { const a = K.r() * Math.PI * 2; K.disc(76 + Math.cos(a) * 44, 25 + Math.sin(a) * 15, 9 + K.r() * 8, 4 + K.r() * 3, ','); }
    K.rect(0, 23, 34, 27, ',');
    for (let i = 0; i < 420; i++) { const x = 2 + Math.floor(K.r() * (GW - 4)), y = 2 + Math.floor(K.r() * (GH - 4)); if (K.get(x, y) === ',') K.set(x, y, K.r() < 0.55 ? 'b' : K.r() < 0.7 ? 'f' : 'p'); }
    for (let x = 1; x < AT.x - 8; x++) for (let y = 25; y <= 26; y++) K.set(x, y, ':');   // the path in, for the round's lantern
    K.rect(AT.x - 6, AT.y - 1, AT.x + 32, AT.y + 8, ',');
    for (let x = 0; x < GW; x++) { K.set(x, 0, 'Y'); K.set(x, GH - 1, 'Y'); } for (let y = 0; y < GH; y++) { K.set(0, y, 'Y'); K.set(GW - 1, y, 'Y'); }
    for (let y = 23; y <= 27; y++) K.set(0, y, 'W');
    return K.rows();
  })();
  // the grey plate: stand still by her and her tree drops pods on you; under the back rim none can land. She lifts the
  // foot after GR.wait seconds of nobody moving near her
  const GR = P.grey, under = (p) => RIM.some((c) => c.x === p.x && c.y === p.y);
  const nearHer = (p) => p.x >= AT.x - 5 && p.x <= AT.x + 33 && p.y >= AT.y - 3 && p.y <= AT.y + 9;
  function grey(z, dt) {
    if (!mem().met || got('grey')) return; const p = z.player;
    if (!nearHer(p) || W._stillT < GR.settle || (G.ui.dialogOpen && G.ui.dialogOpen())) { if (z.quiet > 2) W.logOnce('tw:foot', 'Marjoram puts her foot down again.', 'muted'); z.quiet = 0; z.footSaid = 0; return; }
    z.quiet = (z.quiet || 0) + dt; z.podT = (z.podT == null ? 0.4 : z.podT) - dt;
    if (z.podT <= 0) {
      z.podT = GR.every; const safe = under(p), to = safe ? { x: AT.x + 4 + Math.floor(Math.random() * 14), y: AT.y + 1 } : { x: p.x, y: p.y };
      const cells = []; for (let a = -2; a <= 2; a++) for (let b = -1; b <= 1; b++) if (z.inside(to.x + a, to.y + b) && !RIM.some((c) => c.x === to.x + a && c.y === to.y + b)) cells.push({ x: to.x + a, y: to.y + b });
      W.lob(z, { x: to.x, y: Math.max(0, to.y - 12) }, to, GR.fall, { cells, glyph: '●', color: '#8a7a4a', damage: 0, name: 'a seed pod', onLand: (zz, cs, onYou) => {
        if (onYou) { zz.quiet = 0; zz.footSaid = 0; W._stillT = 0; W.hurtPlayer(G.hasAbility('brolly') ? Math.ceil(GR.hit / 2) : GR.hit, 'a seed pod'); W.logOnce('tw:pod', 'A seed pod the size of a turnip lands on your head with a BONK. Marjoram had started to lift a foot, but she puts it down again.', 'c-bad'); }
        else if (safe) W.logOnce('tw:podshell', 'A seed pod bounces off the shell over your head.', 'c-good');
      } });
    }
    // she says how it's going, so that waiting in the right place looks different from waiting in the wrong one
    const said = z.quiet > GR.wait * 0.66 ? 2 : z.quiet > GR.wait * 0.27 ? 1 : 0;
    if (said > (z.footSaid || 0)) W.log(said === 1 ? 'It\'s quiet in the grove, and Marjoram\'s back foot moves a little.' : 'Marjoram\'s back foot comes up an inch, and you can see something flat and grey under it.', 'c-ff');
    z.footSaid = said;
    if (z.quiet >= GR.wait) win('grey', 'Marjoram lifts her back foot and nudges a grey plate out to you with her toes.');
  }
  G.registerZone(Object.assign({
    id: 'tw_grove', name: 'a quiet grove', scale: 3, map, spawn: ARRIVE, entries: { wood: ARRIVE },
    legend: { Y: WOOD_LEGEND.Y, ',': WOOD_LEGEND[','], ':': { tile: ':', glyph: '·', color: ['#6a6a86', '#62627e'], name: 'a trodden path', desc: 'A path about as wide as a tortoise.' }, b: WOOD_LEGEND.b, f: WOOD_LEGEND.f,
      p: { tile: '.', glyph: '●', color: ['#6a5e3e'], name: 'a seed pod', desc: 'A seed pod from the big tree, as hard as a cricket ball.' },
      W: { tile: ':', glyph: '·', color: ['#6a6a9a'], name: 'the way back', desc: 'The way back into the wood.', onStep: (z) => TWL.out(z, 'back') } },
    entities: [{ kind: 'npc', id: 'tw_marjoram', x: AT.x + 10, y: AT.y + 3, name: 'Marjoram', glyph: 'T', color: '#a8a070', sprite: ART, spriteAnchor: { x: 10, y: 3 }, spriteWhole: true, footprint: true, spriteColor: colour, nearBg: '#2e2a1c',
      desc: () => 'A tortoise the size of a cart, with room on her shell for sixteen plates.' + (got('grey') ? '' : ' One of her back feet isn\'t quite flat on the ground.'), talk }],
    onEnter() {
      const bk = G.zoneData('tw_back'); G.discover('n_twgrove');
      if (bk.cameIn && mem().met) { W.log('The trees open out into the quiet grove. Marjoram has moved about an inch since last time.', 'c-ff'); bk.cameIn = null; }
      if (bk.cameIn) { W.log(bk.cameIn === 'punt' ? 'You were sure that was the wrong way, but the trees open out into a quiet grove. There\'s something very big asleep in the middle of it.' : 'The trees open out into a quiet grove. There\'s something very big asleep in the middle of it.', 'c-ff'); bk.cameIn = null; }
    },
    onFrame(z, dt) { grey(z, dt); },
  }, LIGHT));
  TWL.PLACE_AT.grove = { zone: 'tw_grove', x: ARRIVE.x, y: ARRIVE.y };
  G.registerNote({ id: 'n_twgrove', cat: 'places', title: 'a quiet grove', text: 'A round clearing in the twilight wood, where Marjoram the tortoise lives.' });
  G.registerNote({ id: 'n_marjoram', cat: 'people', title: 'Marjoram', text: 'A tortoise as big as a cart. Her sixteen shell plates came off on her walks, each a different colour, and she gives me something for every one I bring back.' });
  G.registerNote({ id: 'n_twplates', cat: 'things', title: 'shell plates', get text() { const l = MADE.filter((p) => got(p.id)).map((p) => p.id); return 'Coloured plates off a very big shell, ' + (mem().met ? 'which is Marjoram\'s. ' : 'lying about in the twilight. ') + (l.length ? 'Found so far: ' + l.join(', ') + '.' : ''); } });
  TWL.SPOTS.grove = { arrive: ARRIVE, talk: { x: AT.x + 10, y: AT.y + 7 }, rim: RIM[1] };
  TWL.plates = { PLATES, NOW, MADE, isNow, item, given, got, win, mem, ART, colour, count, known, HELLOS, STILL, ALMOST,
    place: (id, gift) => { const p = PLATES.find((q) => q.id === id); if (gift) p.gift = gift; if (!NOW.includes(p)) { p.late = true; NOW.push(p); } } };
})();
