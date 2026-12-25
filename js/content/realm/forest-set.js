// The dark forest (62, part 1): what comes home from it, and what there is to go back for. 71, section 6 says which piece does
// what; its numbers and prices are in REALM_ANCHORS. In here: the pale kobold's gloves, a hat for the one in the paper hat,
// Clement's seedling and the tree it makes, hinges for the log's shut stalls and who moves in, the notes, and THE DARK RUN.
// The knights' iron itself (holdiron) and the seedling's place in the atrium are the stronghold's (hold-set.js, hold.js).
// Saved in G.darkwood.mem(): runAt (playTime when the armour was last all walked out), stall (hung). Wants: paperhat1, clement_forest.
(function () {
  const W = G.world, RL = G.realm, TWL = G.twilight, DW = G.darkwood, fx = W.fx, A = W.CELL_ASPECT, { AT, T, st, mem, cand, hyp, foe, go, mode, act, log } = DW, I = G.registerItem;
  const art = (cat, s) => ({ cat, art: s.replace(/^\n/, '') }), met = (id) => G.wants.met(id) > 0, nar = (t) => ({ who: '', text: t }), iron = () => !!G.data.items.holdiron, ordinary = (e) => e && e.kind === 'enemy' && !e.boss && !e.dead;

  // ================================================================ the pale kobold's gloves
  // Your first blow on an ordinary creature has what it throws or shoots with out of its hand, and for five seconds it's looking for another.
  // RL.disarmed(e): is it looking now. Anything that throws by W.lob, z.projectile or RL.hurt from a distance is stopped here already.
  const GLOVES = 'dwgloves', SECS = 5, FAR = 10;
  G.ABILITIES.lightfingers = 'your first blow on an ordinary creature takes what it throws or shoots with out of its hand for five seconds (js/content/realm/forest-set.js; the pale kobold\'s gloves)';
  RL.gear({ id: GLOVES, name: 'the pale kobold\'s gloves', ability: 'lightfingers', color: '#ece8e0', does: 'your first blow on an ordinary creature takes what it throws or shoots with out of its hand, and it\'s five seconds before it has found another', desc: 'Grey silk gloves with only three fingers each, very clean. You can\'t feel anything through them, and neither can anybody else.', meta: art('gear', String.raw`
    _  _
   | || | _
   | || || |
 _ |      ||
| \|      |
 \       /
  |=====|`) });
  RL.disarmed = (e) => !!e && e.dwBare > 0;
  G.on('meleeDealt', ({ e, z }) => {
    if (!ordinary(e) || e.dwPicked || !Object.values(G.state.equip).includes(GLOVES)) return; e.dwPicked = true; if (!THROWS(e)) return; e.dwBare = SECS;
    const p = z.player, s = Math.sign(e.x - p.x) || 1, x = e.x, y = e.y - 1; let lies = { x: x + s * 7, y: e.y + 1 }; if (!z.inside(lies.x, lies.y) || z.tileSolid(lies.x, lies.y)) lies = { x: e.x, y: e.y };
    fx.add(z, { life: SECS, layer: 'air', until: () => e.dead || !(e.dwBare > 0), draw(pen, t) { const k = Math.min(1, t / 0.4); pen.put(x + (lies.x - x) * k, y + (lies.y - y) * k - 9 * k * (1 - k), k < 1 ? '/-\\|'[Math.floor(t * 24) % 4] : '-', k < 1 || Math.floor(t * 4) % 2 ? [240, 236, 226] : [170, 160, 140]); } });
    W.logOnce('dw:bare', 'It looks at its hand, and there\'s nothing in it any more.', 'c-good'); log('light fingers:', e.enemy, 'has nothing to throw for', SECS, 's');
  });
  // who throws things: whoever has been seen to (by the calls below), and our own druids
  const seen = new Set(['twdruid']), THROWS = (e) => seen.has(e.enemy) || !!e.throws;
  G.on('worldframe', (z, dt) => { for (const e of z.entities) if (e.dwBare > 0) e.dwBare -= dt; });
  const stopped = (e) => { if (!ordinary(e)) return false; if (e.enemy) seen.add(e.enemy); return RL.disarmed(e); };
  const lob = W.lob; W.lob = (z, from, to, t, spec) => { if (spec && stopped(spec.by)) { log('nothing thrown:', spec.by.enemy); return null; } return lob(z, from, to, t, spec); };
  const shoot = W.Zone.prototype.projectile; W.Zone.prototype.projectile = function (p) { if (p.fromPlayer === false && stopped(p.by)) { log('nothing shot:', p.by.enemy); return Object.assign({ dead: true }, p); } return shoot.call(this, p); };
  const hurt = RL.hurt; RL.hurt = (z, o) => { const e = o.by; if (ordinary(e) && z.player && hyp(e, z.player) > FAR) { if (e.enemy) seen.add(e.enemy); if (RL.disarmed(e) && !o.heavy) return 'none'; } return hurt(z, o); };

  // ================================================================ a real hat, and what it opens
  I({ id: 'dwhat', name: 'a very small hat', color: '#a8744a', desc: 'A brown felt hat with a green band, made to somebody\'s order. It would fit an apple. Tansy has cut two long slits in the sides, and hasn\'t asked.', meta: art('keepsakes', `
      ___
    .'   '.
    |=====|
 .--'-----'--.
 '--|     |--'`) });
  G.addStock('tansy', [{ id: 'dwhat', verb: 'have made', if: () => asked() && !met('paperhat1') && !G.has('dwhat'), cost: () => RL.costFor('forest', 'thing', { twsilk: 1 }), line: 'It\'s for a what, dear? Well, everybody has a head. How are the ears?' }]);
  const asked = () => !!mem().hatAsked;
  G.registerWant({ id: 'paperhat1', who: 'paperhat', plain: true, order: 50, name: 'the one in the paper hat', if: () => RL.dead('knights') || !!mem().ladder, need: { items: { dwhat: 1 } }, label: 'give it the very small hat', asking: 'look at its hat', short: 'a real hat, with room for ears',
    ask: () => { mem().hatAsked = true; return [nar('The hat has been folded out of somebody\'s letter, and it\'s coming undone. It sees you looking and takes it off. It smooths it flat on its knee, folds it up again, and it\'s worse.'), nar('It points at your head, and then at its own, and holds its hands a long way apart to show you the ears. Somebody who can sew would know what to do.')]; },
    thanks: [nar('It takes the paper hat off with both hands and puts it down on the ground. Then it puts the new one on, and nobody in the whole wood makes a sound.'), nar('It stands up. All the others stand up. It bows to you, so low that the hat comes off, and eleven of them dive for it.'), nar('Behind them somebody white and rather fat is looking at its gloves.')],
    onMet: () => { const z = W.zone; if (z && z.id === 'tw_dark') { const h = z.find('dw-hat'); if (h) DW.newHat(h); fx.bits(z, h ? h.x : z.player.x, (h ? h.y : z.player.y) - 3, { n: 22, glyphs: '·*\'', colors: ['#e8c078', '#a8d098'], speed: 16, life: 1, up: 6 }); } log('the paper hat has a real one'); } });

  // ================================================================ Clement's seedling, and the tree in the street
  I({ id: 'dwseedling', name: 'a seedling from under the ground', color: '#8ac070', desc: 'A small oak in a goblin\'s teacup. It has only ever seen the evening through a crack, and it leans that way. There\'s a gardener who\'d like to know about this.', meta: art('keepsakes', `
      \\,/
    '\\ | /'
      \\|/
     __|__
    |     |)
     '---'`) });
  G.registerWant({ id: 'clement_forest', who: 'clement', plain: true, order: 51, name: 'Clement Box', again: 'clement1', token: () => 1, if: () => G.has('dwseedling'), need: { items: { dwseedling: 1 } }, label: 'give him the seedling', asking: 'show him the seedling', short: 'something to plant in the street that isn\'t a hedge',
    ask: ['What have you got there, in the cup?'], thanks: ['That\'s an oak. Where in the world did you find an oak that small?', nar('You tell him. He looks up at the holes in the roof, and along the street, and paces something out with his heels.'), 'There. It\'ll get the light from the hole till it\'s big enough to go and get its own. I shan\'t clip it. You can tell it I said so.'], onMet: () => tree(W.zone) });
  const SMALL = [' \\,/ ', '  |  ', '\\___/'], BIG = ['   ,;%;,   ', ' ;%;%\\%;%; ', ';%\\%;|;%/%;', ' \';%\\|/%;\' ', '     |     ', '    /|\\    '];
  function tree(z) {
    if (!z || z.id !== 'tw_log' || !met('clement_forest')) return; const old = z.find('tw_oak'); if (old) return; const m = G.zoneData('tw_log'); if (m.oakAt == null) m.oakAt = m.visits || 0; const big = (m.visits || 0) - m.oakAt >= 3, q = RL.freeNear(z, TWL.log.SQ.x + 26, TWL.log.MY - 6, 10); if (!q) throw new Error('[forest] no room in the street for the oak');
    z.spawn({ kind: 'thing', id: 'tw_oak', x: q.x, y: q.y, solid: true, glyph: 'Y', color: '#8ac070', sprite: big ? BIG : SMALL, spriteAnchor: big ? { x: 5, y: 5 } : { x: 2, y: 2 }, spriteColor: (c) => ('|/\\_'.includes(c) ? '#a08058' : c === ';' ? '#7ab060' : '#9ad080'), footprint: !big, name: 'an oak', verb: 'look', desc: big ? 'The oak out of the teacup. It has found the hole in the roof and gone up to have a look, and somebody small has put a chair under it.' : 'A very small oak in the middle of a ring of white stones, with the teacup turned over beside it. A card says PLEASE WALK ROUND.' });
  }

  // ================================================================ hinges for the shut stalls, and who moves in
  I({ id: 'dwhinges', name: 'two pairs of hinges', color: '#a0a4b0', desc: 'Four iron hinges, still warm. Brannoch made them out of a knight\'s breastplate, and one of them has a bit of a crest on it. The two shut stalls in the log have been without for a long time.', meta: art('keepsakes', `
   .--.  .--.
   |o |==| o|
   |  |==|  |
   |o |==| o|
   '--'  '--'`) });
  G.addStock('brannoch', [{ id: 'dwhinges', once: true, verb: 'have made', if: () => iron() && G.has('holdiron') && G.flag('twLogOpen') && !mem().stall, cost: () => RL.costFor('forest', 'thing', { holdiron: 4 }), line: 'Hinges. Everybody wants swords, but I like a hinge.' }]);
  const OPEN = ['/\\/\\/\\/\\/\\/\\/\\/\\/\\/\\/', '} ö  <ö>  oOo  oOo ö {', '[=o=OO=o==oo===O=oo==]'], SWEPT = ['.--------------------.', '|=[ TO LET. DRY. ]===|', '\'--------------------\''];
  I({ id: 'emberbun', name: 'a bun with a coal in it', plural: 'buns with coals in them', heal: 150, color: '#f0a050', desc: 'You break the coal out first. The kobolds don\'t. (heals 150)', meta: art('food', `
     .-~~~-.
    /  . *  \\
   (  * (o)  )
    \\_______/`) });
  G.registerShop({ id: 'kobbaker', who: 'the kobold behind the counter', greet: 'It puts both hands on the counter, stands on something, and comes into view.', poor: 'It counts what you\'ve got, and then counts it again, in case it\'s being unfair.', thanks: 'It wraps it up in somebody\'s letter.', items: [
    { id: 'bramblebread', cost: () => RL.costFor('forest', 'use') }, { id: 'emberbun', cost: () => RL.costFor('forest', 'use') }, { id: 'loaf', cost: () => RL.costFor('forest', 'use') }] });
  function stalls(z) {
    if (z.id !== 'tw_log') return; const a = z.find('tw_stall_shut0'), b = z.find('tw_stall_shut1'); if (!a || !b) return log('the shut stalls are somebody else\'s now');
    if (!mem().stall) { for (const e of [a, b]) { const own = e.onBump || W.kinds.twstall.onBump; e.onBump = (q, zz) => { if (!G.has('dwhinges')) return own(q, zz); G.ui.dialog([nar('The shutter has been propped up with a broom since the hinges went. The other one\'s the same.')], [{ label: 'hang them both', cls: 'ffbtn', fn: () => { if (!G.take('dwhinges', 1)) return; mem().stall = true; dress(zz, a, b); fx.shake(zz, 3, 0.2); for (const k of [a, b]) zz.float(k.x, k.y - 1, 'clack', '#c8a880', 0.7); W.log('They both swing. Before you\'ve put the hammer down somebody has ducked in under your arm with a tray.', 'c-good'); log('hinges on, the kobold moves in'); } }, { label: 'not now', esc: true, fn: () => {} }]); }; } return; }
    dress(z, a, b);
  }
  function dress(z, a, b) {
    Object.assign(a, { sprite: OPEN, color: '#e8c078', _rgb: W.rgb('#e8c078'), spriteBg: '#2e2016', name: 'the kobold\'s bakery', desc: 'The card that said BACK DIRECTLY is on the floor with a tray standing on it.', light: W.prepLight({ radius: 9, color: '#ffb060', intensity: 1, flicker: 0.1 }), verb: () => 'talk', descExtra: () => '', onBump: () => G.openShop('kobbaker') });
    Object.assign(b, { sprite: SWEPT, name: 'a stall to let', desc: 'It has been swept, and the shutter goes up and down with one finger.', descExtra: () => '', onBump: () => W.logOnce('dw:tolet', 'It has been swept, and the shutter goes up and down with one finger. Nobody has taken it yet.') }); z.invalidate();
  }
  TWL.logEnter.push((z) => { stalls(z); tree(z); });
  G.on('want', () => { if (W.zone && W.zone.id === 'tw_log') tree(W.zone); });

  // ================================================================ THE DARK RUN
  // Out in the black, well away from a candle that you stood down yourself, the armour of everybody who ever went looking for the ruin
  // gets up and walks. There is nobody in it. You can't see it: you see the sparks its feet strike, and a slit of cold light where a
  // face would be; let a beetle go and it walks through that light. It can't see you either. It listens. It goes to whatever moved last
  // near it, you or a beetle running, and brings its axe down there. Where candlelight touches it, it's old iron on the ground.
  // e.mode: walk, listen, raise, swung. Six in a night, never more than two about; the last has the others' iron on its back.
  const R = Object.assign(T, { run: { off: 26, first: 5, gap: [3, 7], most: 2, all: 6, again: 600, walk: 15, hears: 72, tell: 0.95, wide: 13, rest: 2.2, listens: 2.6, iron: 1, far: 130, last: 3 } }).run;
  const SUIT = { a: ['  _^_  ', ' [===] ', '/|:H:|T', ' |_H_| ', '  / |  '], b: ['  _^_  ', ' [===] ', '/|:H:|T', ' |_H_| ', '  | \\  '], up: ['  _^_ T', ' [===]|', '/|:H:|/', ' |_H_| ', '  / \\  '], down: ['  _^_  ', ' [===] ', '\\|:H:| ', ' |_H_\\ ', '  / \\_T'] };
  const flip = (rows) => rows.map((r) => [...r].reverse().map((c) => ({ '/': '\\', '\\': '/', '[': ']', ']': '[' }[c] || c)).join('')), poseSuit = (e, k) => { e.sprite = e.left ? (SUIT[k + 'l'] = SUIT[k + 'l'] || flip(SUIT[k])) : SUIT[k]; };
  G.registerEnemy({ id: 'twarmour', dayOk: true, spriteWhole: true, spriteOnly: true, name: 'empty armour', glyph: 'A', color: '#8a90a0', hp: RL.T.hp('forest', 'medium'), atk: RL.T.raw('forest', 'heavy'), def: 0, speed: 1, sight: 0, drops: {}, sprite: SUIT.a, spriteAnchor: { x: 3, y: 4 }, footprint: true, footprintBox: true, ai: () => {},
    spriteColor: (c) => ({ '=': '#bcd4f0', H: '#5e6474', ':': '#5e6474', T: '#c8ccd8', '^': '#a05a4a' }[c] || '#8a90a0'), spriteBg: (c) => ('=:H_'.includes(c) ? '#14161c' : null), desc: 'A suit of armour, walking. You can see right through the slit in the helmet and out at the back.' });
  const own = (c) => c && !c.held && !c.ride, runs = (z) => { const c = cand(z), p = z.player; return own(c) && iron() && RL.been('hold') && mem().stolen && !DW.guarding(z) && hyp(p, c) > c.w / 2 + R.off && !DW.calm(z); };
  // true while the dark is theirs: nobody else is sent (forest-life.js, director)
  DW.darkRun = (z, dt) => {
    const S = st(z), M = mem(), c = cand(z), Q = S.run || (S.run = { t: 0, n: 0, es: [], next: R.first }); Q.es = Q.es.filter((e) => !e.dead);
    for (const e of Q.es.slice()) if (!own(c) || RL.candle.lit(z, e.x, e.y) || DW.safeAt(z, e.x, e.y)) fall(z, e);
    if (!runs(z)) { Q.t = 0; return Q.es.some((e) => !e.dead); }
    if (Q.n >= R.all || (M.runAt != null && G.state.playTime - M.runAt < R.again)) return Q.es.length > 0; Q.t += dt; if ((Q.next -= dt) > 0 || Q.es.length >= R.most) return true;
    const p = z.player, q = DW.spotFor(z, 'wolf', p, 52, (x, y) => !RL.candle.lit(z, x, y)); if (!q) { Q.next = 2; return true; }
    const e = foe(z, 'twarmour', q.x, q.y, { mode: 'walk', heard: { x: p.x, y: p.y, t: z.t }, last: ++Q.n === R.all }); if (e.last) { e.name = 'empty armour with a sack on its back'; } Q.es.push(e); Q.next = R.gap[0] + Math.random() * (R.gap[1] - R.gap[0]);
    W.logOnce('dw:iron', 'Something made of iron is walking about out here. You can hear every step of it.', 'c-bad'); log('empty armour', Q.n, 'of', R.all, 'from', q.x + ',' + q.y, 'candle', Math.round(hyp(p, c)), 'off'); return true;
  };
  function heap(z, e, n) { const x = e.x, y = e.y; fx.add(z, { life: n, anywhere: true, draw(pen, t, k) { [' _[=]_ ', '/_|H|_\\'].forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== ' ') pen.put(x - 3 + i, y - 1 + j, ch, fx.fade(ch === '=' ? [90, 100, 116] : [138, 144, 160], 1 - k)); })); } }); fx.bits(z, x, y - 1, { n: 26, glyphs: '[]=/\\_', colors: ['#8a90a0', '#c8ccd8', '#5e6474'], speed: 20, life: 0.7, up: 6, w: 5, h: 3 }); }
  function fall(z, e) { heap(z, e, 5); z.remove(e); e.dead = true; const Q = st(z).run; if (Q && Q.n > 0) Q.n--;   /* nobody had anything from it, so another gets up in its place */ W.logOnce('dw:ironlit', 'The candlelight gets to it, and it\'s only some old iron that somebody has left in a heap. It\'s rusted right through.'); log('armour comes apart in the light'); }
  G.data.enemies.twarmour.onDeath = (e, z) => {
    heap(z, e, 7); const c = cand(z), n = R.iron + (c && hyp(e, c) > R.far ? 1 : 0) + (e.last ? R.last : 0); if (iron()) { G.give('holdiron', n); W.logOnce('dw:irongot', 'It comes down like a dresser full of saucepans, and there\'s nobody in it. Some of the iron\'s good.', 'c-good'); } log('armour down:', n, 'iron');
    if (e.last) {
      for (const q of st(z).run.es) if (q !== e && !q.dead) { heap(z, q, 7); z.remove(q); q.dead = true; if (iron()) G.give('holdiron', R.iron); }   // whatever is still up comes down with it
      mem().runAt = G.state.playTime; W.log('That was the last of them, with what the others had dropped in a sack on its back. It\'s quiet, right to the far end of the wood.', 'c-good'); G.discover('n_dwiron'); }
  };
  const spark = (z, x, y, n) => { const S = st(z); (S.sparks = S.sparks || []).push({ x, y, t: z.t, n, s: Math.random() }); if (S.sparks.length > 40) S.sparks.shift(); };
  act('twarmour', (e, z, dt) => {
    e.mt = (e.mt || 0) + dt; const p = z.player, S = st(z), v = S.pace || [0, 0], hear = (o, k) => { const d = hyp(e, o); if (d < R.hears && (!e.near || d < e.near)) { e.near = d; e.heard = { x: Math.round(o.x), y: Math.round(o.y), t: z.t, by: k }; } };
    if (e.mode === 'raise') { if (e.mt > R.tell + 3) { mode(e, 'swung'); e.heard = null; } return poseSuit(e, 'up'); } if (e.mode === 'swung') { poseSuit(e, 'down'); if (e.mt > R.rest) mode(e, 'walk'); return; }
    e.near = 0; if (Math.hypot(v[0], v[1] * A) > 5) hear(p, 'you'); for (const b of RL.beetle.out(z)) if (!b.sat) hear(b, 'beetle');
    const h = e.heard, stale = !h || z.t - h.t > R.listens; if (h && Math.abs(h.x - e.x) > 1) e.left = h.x < e.x;
    if (S.run.es.some((q) => q !== e && !q.dead && (q.mode === 'raise' || q.mode === 'swung')) && hyp(e, p) < 20) return poseSuit(e, 'a');   // one axe at a time
    if (!stale && hyp(e, h) < 7) {   // that's where it was
      mode(e, 'raise'); poseSuit(e, 'up'); RL.blow(z, { cells: RL.disc(h.x, h.y, R.wide).filter((c) => z.inside(c.x, c.y) && !z.tileSolid(c.x, c.y)), tell: R.tell, raw: RL.T.raw('forest', 'heavy'), name: 'an axe with nobody holding it', by: e, heavy: true, knock: 2, onLand(zz) {
        if (e.dead) return; mode(e, 'swung'); e.heard = null; fx.shake(zz, 4, 0.2); fx.bits(zz, h.x, h.y, { n: 34, glyphs: '*\'·.', colors: ['#fff0c0', '#ffb050', '#c8ccd8'], speed: 40, life: 0.55, up: 7 }); fx.add(zz, { life: 3, anywhere: true, draw(pen, t, k) { for (let i = -4; i <= 4; i++) pen.put(h.x + i, h.y - Math.round(i / 4), '/', fx.fade([255, 150, 70], (1 - k) * (1 - k))); } });
        for (const b of RL.beetle.out(zz)) if (hyp(b, h) < R.wide / 2) RL.beetle.go(b, Math.random() < 0.5 ? -1 : 1, 0); } }); return;
    }
    if (stale && e.mode !== 'listen') mode(e, 'listen'); if (!stale && e.mode === 'listen') mode(e, 'walk');
    let to = h; if (e.mode === 'listen') { poseSuit(e, 'a'); e.left = Math.sin(e.mt * 2) < 0; if (e.mt < 2) return; if (!e.cast || e.mt - e.castT > 4) { const a = Math.random() * 6.283; e.cast = { x: Math.round(p.x + Math.cos(a) * 22), y: Math.round(p.y + Math.sin(a) * 12) }; e.castT = e.mt; } to = e.cast; }
    const was = e.legs || 0; if (go(e, z, to, e.mode === 'listen' ? R.walk * 0.6 : R.walk, dt, { near: 5 }) === true && e.mode === 'listen') e.castT = -9; poseSuit(e, (e.legs || 0) % 8 < 4 ? 'a' : 'b'); if (Math.floor((e.legs || 0) / 4) !== Math.floor(was / 4)) spark(z, e.x + ((e.legs || 0) % 8 < 4 ? -1 : 1), e.y, 1);
  });
  // what you see of it in the dark: its feet, the slit in its helmet, and the axe when it's up. Called once as the wood is entered
  DW.runPicture = (z) => fx.add(z, { life: 1e9, layer: 'air', anywhere: true, still: () => !(z.dw && z.dw.run && z.dw.run.es.length), draw(pen) {
    const S = st(z), Q = S.run; if (!Q || !Q.es.length) return;
    for (const s of S.sparks || []) { const k = (z.t - s.t) / 0.5; if (k >= 1) continue; for (let i = 0; i < 4; i++) { const a = (s.s + i * 0.27) * 6.283; pen.put(s.x + Math.cos(a) * k * 4, s.y - Math.abs(Math.sin(a)) * k * 1.6, k < 0.3 ? '*' : '·', fx.fade([255, 190, 110], 1 - k)); } pen.glow(s.x, s.y, [255, 160, 80], 0.5 * (1 - k)); }
    for (const e of Q.es) { if (e.dead) continue; const b = 0.6 + 0.4 * Math.sin(z.t * 3 + e._uid); for (let i = -1; i <= 1; i++) pen.put(e.x + i, e.y - 3, '=', [110 + 60 * b, 140 + 60 * b, 190 + 50 * b]); if (e.mode === 'raise') { const s = e.left ? -1 : 1, k = Math.min(1, e.mt / R.tell); pen.put(e.x + 3 * s, e.y - 4, 'T', [255, 170 + 60 * k, 110 + 100 * k]); pen.glow(e.x + 3 * s, e.y - 4, [255, 150, 70], 0.3 + 0.5 * k); } }
  } });

  // ================================================================ the notes
  const N = (id, title, cat, text) => G.registerNote({ id, cat, title, get text() { return text(); } });
  N('n_dwood', 'the dark forest', 'places', () => 'Trees so close that they\'ve made a lid, and it\'s black under it. My lantern won\'t stay lit in there.' + (!G.state ? '' : (RL.candle.have() ? '\n\nThe undying candle does. In my hand it shows me two trunks. If I stand it down and leave it alone it shows me half the wood, and shows the wood me.' : '\n\nI\'d need a better light than mine.') + (RL.dead('knights') ? '\n\nThe knights\' ghosts stand along the road now, holding their own light, and the kobolds have a market under it.' : '')));
  N('n_dwkob', 'the kobolds', 'creatures', () => 'They come up to my knee and they want my candle. They don\'t mean anything by it. They stand it on a flat stone and sit round it, all of them, and look.\n\nThey\'d leave anything for a bit of bread.' + (G.state && met('paperhat1') ? '\n\nThe one in charge has a real hat now.' : ''));
  N('n_dwspider', 'the king spider', 'creatures', () => 'She goes up and down the avenue with somebody in a saddle on her back. The kobolds have tied cords across her lanes, and I can see why.\n\nShe has nothing against me. With nobody in the saddle she only wants to go home, and she\'ll take whoever is sitting there.');
  N('n_dwiron', 'the empty armour', 'creatures', () => 'If I leave the candle standing and walk off into the black, armour gets up and goes about. There\'s nobody in it. It strikes sparks when it walks, and it can\'t see me: it goes by its hearing, and hits whatever moved last.\n\nIt comes to pieces in candlelight, and what\'s left is rust. If I want the good iron I have to leave the light behind.');
  G.on('zone', (id, z) => { if (id === 'tw_dark') { G.discover('n_dwood'); } }); G.on('want', (id) => { if (id === 'paperhat1') G.discover('n_dwkob'); });
})();
