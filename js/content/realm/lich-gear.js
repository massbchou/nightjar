// The lich's second set: household linen, the footman's coat, the nightcap, the waxed boots, the reading glasses and the candle snuffer (docs/wiki/78-lich-extension.md section 5).
// Numbers and costs are in REALM_ANCHORS.PIECES (anchors.js). Tests: tools/realm/lich-gear.js.
// Three rules here are for everybody, and a new place joins them with a line in its own file:
//   BURNING GROUND   RL.burningGround.add('the burning rug')   the name a burning floor hurts you under (RL.hurt with hazard: true, W.hurtPlayer without hit)
//   A FLAME TO PUT OUT   snuffs: { lit(e, z), out(e, z) } on an enemy, a kind or one entity; what isn't an entity: RL.snuffable((z) => [{ x, y, out() }])
//   NOT WHAT IT LOOKS LIKE, AND WHAT'S IN IT   really(e, z) and holds(e, z) on an enemy, a kind or one entity, each giving a few words or nothing;
//     what isn't an entity: RL.lensed((z) => [{ x, y, says, holds: true | false }]). An engine chest with `items` or `fireflies` tells by itself, and if its
//     onOpen gives more, put that in onOpen.has: Object.assign(() => ..., { has: (e, z) => ({ items, fireflies }) })
(function () {
  const G = window.G, W = G.world, L = G.lich, RL = G.realm, F = L.flame, fx = W.fx, TWL = G.twilight, AS = W.CELL_ASPECT, dist = L.dist, rgb = W.rgb;
  const art = (cat, s) => ({ cat, art: s.replace(/^\n/, '') }), worn = (id) => Object.values(G.state.equip).includes(id), dead = () => RL.dead('lich'), say = (...a) => console.log('[lich]', ...a), third = (id) => G.grades.of(id) >= 3;
  const N = { linen: 0.25, wait: 2, wait3: 3, calm: 10, calm3: 7, cap: 2, burn: 2, burn3: 4, reach: 20, every: 12, out: 3, see: 40 }, num = G.numWord, part = (n) => ({ 2: 'half', 3: 'a third', 4: 'a quarter' })[n] || '1/' + n;   // cap, burn: what's left of a hurt is one part in so many. Every number in the texts below comes from here
  let clock = 0;
  const cap1 = (t) => t[0].toUpperCase() + t.slice(1);

  // ================================================================ household linen: one servant in four was wearing some worth having
  G.registerItem({ id: 'lichlinen', name: 'household linen', plural: 'pieces of household linen', color: '#e6e2ee', desc: 'A servant\'s apron, washed and starched every Monday for longer than anybody has been alive. (Tansy can make clothes out of it)', meta: art('ingredients', `
    .--..--.
   |   \\/   |
   |  :  :  |
   |  :  :  |
   '--------'`) });
  G.on('kill', (e, z) => { if (e.enemy !== 'lichkept' || e.niche || e.far || fight(z) || Math.random() >= N.linen) return; G.give('lichlinen', 1); z.float(e.x, e.y - 2, '+ linen', '#e6e2ee', 0.9); });

  // ================================================================ the pieces
  Object.assign(G.ABILITIES, {
    staff: 'the lich\'s household leaves you alone until you strike one of them, and ordinary creatures take longer to notice you (js/content/realm/lich-gear.js; the footman\'s coat)',
    nightcap: 'a hurt does half if you haven\'t been hurt for a while (js/content/realm/lich-gear.js; the nightcap)',
    waxed: 'burning ground does half, and you slide a step when you stop (js/content/realm/lich-gear.js; the waxed boots)',
    lenses: 'you see what is really something else, and what is in a chest (js/content/realm/lich-gear.js; the reading glasses)',
  });
  RL.gear({ id: 'lichcoat', name: 'the footman\'s coat', ability: 'staff', color: '#5a6ac0', does: 'the lich\'s household takes you for one of the staff and leaves you alone until you strike one of them; every other ordinary creature takes ' + num(N.wait) + ' seconds longer to notice you', third: 'other creatures take ' + num(N.wait3) + ' seconds longer to notice you',
    desc: 'A blue coat with two rows of brass buttons, made to the lich\'s own pattern. The pockets are sewn shut, because footmen aren\'t allowed to put their hands in them.', meta: art('gear', `
     ___    ___
    /   \\__/   \\
   /  | °  ° |  \\
  /  /| °  ° |\\  \\
 /__/ | °  ° | \\__\\
      | °  ° |
      |__/\\__|
     /__/  \\__\\`) });
  RL.gear({ id: 'lichcap', name: 'the nightcap', ability: 'nightcap', color: '#e6e2ee', does: 'when you haven\'t been hurt for ' + num(N.calm) + ' seconds, the next thing that hurts you does ' + part(N.cap) + ' as much (the bobble lights up when it\'s ready)', third: 'it\'s ready after ' + num(N.calm3) + ' seconds',
    desc: 'A long linen nightcap with a bobble on the end.', meta: art('gear', `
       ____
     .'    '.
    /  .     \\
   /  /  .    \\_
  |__/_______|  \\
  (_________)  (*)`) });
  RL.gear({ id: 'lichboots', name: 'the waxed boots', ability: 'waxed', color: '#d8b878', does: 'burning ground hurts you ' + part(N.burn) + ' as much, and when you stop walking you slide on one more step (never near a creature or anything dangerous)', third: 'burning ground hurts you ' + part(N.burn3) + ' as much',
    desc: 'Linen boots, dipped in candle wax eleven times.', meta: art('gear', `
   .--.   .--.
   |  |   |  |
   |  |   |  |
   |  '-. |  '-.
   (_____)(_____)
    ' '    ' '`) });
  RL.gear({ id: 'lichglasses', name: 'the reading glasses', ability: 'lenses', color: '#e8d8a0', does: 'you can tell when something within ' + num(N.see) + ' steps is really something else, such as a book that throws its pages at you, and you can see what\'s in a chest without opening it',
    desc: 'Junior ground the lenses out of clear wax and set them in wire. He has tried them on everything in his shop, and all his labels are right.', meta: art('gear', `
    .---.     .---.
   /  /  \\_._/  /  \\
  |  /    | |  /    |
   \\_____/   \\_____/`) });

  // ================================================================ the footman's coat
  // The household knows you from the first blow you strike at any of them until you have been out of the house: over every floor, coat or no coat.
  // The ones he raises in his own fight always know you (e.niche, and anybody while he's up and in the room). Nobody is taken in while they are doing a job you lent them for (e.work): that is the same as ever
  const kept = (k) => (G.state.lichTower || {})[k] || null, keep = (k, v) => { if (v) L.mem()[k] = v; else if (G.state.lichTower) delete G.state.lichTower[k]; };
  const house = (z) => (/^tw_lich/.test(z.id) ? 'house' : z.id), S = { calm: 0, wasReady: false, run: 0, px: 0, py: 0, dir: null, at: 0, held: false, z: null, shine: [],
    // these two are in the save, or saving and loading would make them forget: known, the place whose household has seen through you (this visit); snuff, seconds until the snuffer is ready
    get known() { return kept('known'); }, set known(v) { keep('known', v); }, get snuff() { return kept('snuff') || 0; }, set snuff(v) { keep('snuff', v > 0 ? v : null); } };
  const fight = (z) => z.entities.some((q) => q.enemy === 'lich' && !q.dead);
  const said = new Set(), once = (k, t, c) => { if (said.has(k)) return; said.add(k); W.log(t, c || 'c-good'); };   // once a visit (W.logOnce says it again after a few seconds)
  const staff = (z) => worn('lichcoat') && S.known !== house(z), taken = (e, z) => (e.atPeace = staff(z) && !e.niche && !e.work && !fight(z));
  L.taken = taken;   // for the servants in the far cellars (js/content/far/cellars-life.js)
  // the engine has just marked it as fighting you, because it sees you. It isn't: or you'd stop healing beside the staff, and the wand would throw sparks at them
  const calm = (e) => { e.engaged = false; e.noticed = false; };
  const struck = (e, z) => { if (S.known === house(z)) return; S.known = house(z); if (worn('lichcoat')) { W.log('The household can see now that you aren\'t one of the staff, and they won\'t forget it until you\'ve left the grounds.', 'c-bad'); say('the coat is found out'); } };
  G.on('zone', (id, z) => { if (S.known && S.known !== house(z)) S.known = null; if (S.house !== house(z)) { S.house = house(z); said.clear(); } }); G.on('load', () => { S.calm = 0; });
  // about their business: a few steps this way and that, and out of your way when you come up to them (on the hall bridge there's only just room)
  function potter(e, z, dt) {
    calm(e); const p = z.player, d = dist(e, p); e.awake = false; if (e.arm) e.arm = null; const h = e.home || (e.home = { x: e.x, y: e.y });
    if (d < 40) once('nod', cap1(e.name) + ' sees your coat, gives you a nod and goes back to work.');
    if (d < 9 && z.t > (e.wayT || 0)) { const [a, b] = W.facing(), spots = []; for (let y = -5; y <= 5; y++) for (let x = -14; x <= 14; x++) { const X = e.x + x, Y = e.y + y; if (!z.inside(X, Y) || z.tileSolid(X, Y, p) || z.tileAt(X, Y).onStep) continue; const off = Math.abs((X - p.x) * b) + Math.abs((Y - p.y) * a) * AS, on = (X - p.x) * a + (Y - p.y) * b * AS; spots.push([Math.min(off, 9) * 3 + (on < 0 ? 0 : Math.min(on, 12) * 0.5) - Math.hypot(x, y * AS) * 0.4, X, Y]); }
      spots.sort((q, r) => r[0] - q[0]); if (spots.length) { e.to = { x: spots[0][1], y: spots[0][2], v: 24 }; e.wayT = z.t + 1.2; } }
    if (!e.to && z.t > (e.potT || 0)) { e.potT = z.t + 3 + Math.random() * 4; const X = h.x + Math.round((Math.random() - 0.5) * 14), Y = h.y + Math.round((Math.random() - 0.5) * 5); if (z.inside(X, Y) && !z.tileSolid(X, Y, p) && W.lineClear(z, e.x, e.y, X, Y)) e.to = { x: X, y: Y, v: 6, until: z.t + 2.5 }; }
    const t = e.to; if (!t) return; if ((Math.abs(t.x - e.x) < 2 && Math.abs(t.y - e.y) < 1) || (t.until && z.t > t.until)) { e.to = null; return; } if (!L.walk(e, z, t.x, t.y, dt, t.v) && t.v > 6 && z.t > e.wayT) e.to = null;
  }
  // put out with the snuffer there's no flame to run after, so it comes for you as it is. (Knocked out of one, the flame lies there, and it goes for that.)
  function bare(e, z, dt) {
    const p = z.player, K = L.KEPT; if (z.rlCarry) return; if (dist(e, p) > K.SEE) return; if (!L.near(e, p)) return void L.walk(e, z, p.x, p.y, dt, K.SPEED);
    const { side, s, cells } = L.armAt(e, p); e.busy = K.TELL;
    RL.blow(z, { cells, tell: K.TELL, raw: RL.T.raw('lich', 'light'), name: e.name, by: e, color: '#8a52d0', until: () => e.dead, onLand: () => { e.rest = K.REST; if (!e.dead) L.fx.swipe(z, e.x + (side ? s * 5 : 0), e.y - 1 + (side ? 0 : s * 3), side ? s : 0); } });
  }
  const D = G.data.enemies, loose = (e, z) => F.list(z).some((q) => ['lie', 'roll', 'beetle'].includes(q.st) && !q.noDead && F.within(q, e));
  const about = (id, ai) => { const d = D[id], ai0 = d.ai, hurt0 = d.onDamage; d.noWait = true; d.ai = (e, z, dt) => { taken(e, z); return ai(e, z, dt, ai0); }; d.onDamage = (e, n, o, z) => { if (o && o.src !== 'flash') struck(e, z); return hurt0 ? hurt0(e, n, o, z) : n; }; };   // noWait: the two seconds are for everybody else
  about('lichkept', (e, z, dt, ai0) => {
    if (L.has(e)) e.snuffed = false; else if (loose(e, z)) return ai0(e, z, dt);
    if (e.busy > 0 || e.rest > 0) { if (taken(e, z)) calm(e); if (e.snuffed || e.atPeace) { if (e.busy > 0) e.busy -= dt; else e.rest -= dt; return; } return ai0(e, z, dt); }
    if (taken(e, z)) return potter(e, z, dt); if (e.snuffed && !L.has(e)) return bare(e, z, dt); return ai0(e, z, dt);
  });
  // a sleeper puts its head out to see who is walking about, sees a footman, and goes back down
  about('lichriser', (e, z, dt, ai0) => { if (!taken(e, z)) return ai0(e, z, dt); calm(e); if (z.t - e.born < 2.4) return; fx.bits(z, e.x, e.y, { n: 12, glyphs: '.,▪', colors: ['#7a5c44', '#3a2a20'], speed: 10, life: 0.6, up: 4 }); z.remove(e); once('sleeper', 'The sleeper looks at your buttons and lies down again.'); });
  const rise0 = L.rise; L.rise = (z, g) => { const e = rise0(z, g); if (e && taken(e, z)) for (const b of (z.rlBlows || []).slice()) if ((b.by || (b.o && b.o.by)) === e) b.cancel(); return e; };
  about('lichbook', (e, z, dt, ai0) => { if (!taken(e, z)) return ai0(e, z, dt); calm(e); e.cd = Math.max(e.cd || 0, 0.8); });
  // the porter carries the staff up without being rung for
  G.on('zone', (id, z) => { if (!/^tw_lich/.test(id)) return; for (const e of z.entities) { const m = /^lich_porter(\d)$/.exec(e.id || ''); if (!m) continue; const n = m[1], bump = e.onBump, verb = e.verb; e.verb = (q) => (staff(z) ? 'be carried up' : verb(q)); e.onBump = (...a) => { const b = L.mem().bells, was = b[n]; if (!staff(z) || was) return bump(...a); b[n] = 1; try { return bump(...a); } finally { b[n] = was; W.log('The porter sees your coat and takes you up without waiting for the bell.', 'c-good'); } }; } });
  // two seconds' start on every other ordinary creature: the engine's `noticeWait` (updateEnemy)
  // not the small bosses, and not things that only count as creatures: those don't look at anybody (and a bomb or a falling ring has to go on falling)
  G.on('boot', () => { for (const id of ['twpotato', 'twhydrabomb', 'twnest', 'twsac', 'twloosering', 'icecrystal', 'highraven', 'twjoiner', 'twcut', 'snatchroot', 'farfoot', 'farman', 'drip', 'twkingspider', 'twcaptain', 'twyoungnaga']) if (D[id]) D[id].noWait = true; });
  G.addTune('noticeWait', (v) => v + (worn('lichcoat') ? (third('lichcoat') ? N.wait3 : N.wait) : 0));

  // ================================================================ the nightcap and the waxed boots, when something hurts
  const ready = () => S.calm >= (third('lichcap') ? N.calm3 : N.calm);
  RL.burningGround = new Set(['a column of fire', 'the fire in the lake', 'the fire', 'black fire', 'the burning ground', 'the burning line', 'the naga\'s circle of fire', 'the naga\'s line of fire', 'the burning embers', 'a gas jet', 'a burning footprint', 'the flames', 'the burning rain', 'hot wax']);   // the rain is what the ghasts' machine drops on the floor under it (tower-boss.js), the wax what his candles drip in the second rematch (lich-again.js)
  // The halving is done here, before a piece that takes a blow apart (the dragon's shield turns it into 1 now and the rest later). Whether it was used up is settled at
  // boot, after everything that stops a blow altogether: one that never lands doesn't put the bobble out
  let capped = 0, waxed = false;
  G.on('playerHurt', (info) => {
    capped = 0; waxed = false; if (!(info.amount > 0)) return;
    if (!info.hit && worn('lichboots') && RL.burningGround.has(info.src)) { waxed = true; info.amount = Math.max(1, Math.ceil(info.amount / (third('lichboots') ? N.burn3 : N.burn))); }
    if (worn('lichcap') && ready()) { capped = info.amount; info.amount = Math.ceil(info.amount / N.cap); }
  });
  G.on('boot', () => G.on('playerHurt', (info) => {
    if (!(info.amount > 0)) return; const z = W.zone, p = z && z.player; if (!z) return;
    if (waxed) fx.bits(z, p.x, p.y, { n: 6, glyphs: '°·', colors: ['#f0dca8', '#d8b878'], speed: 8, life: 0.5, up: 5 });
    if (capped) { z.float(p.x, p.y - 2, part(N.cap), '#e6e2ee', 0.8); fx.wave(z, p.x, p.y, { r: 8, t: 0.3, glyphs: '°·', color: '#e6e2ee' }); say('the nightcap:', part(N.cap), 'of', capped); }
    S.calm = 0; S.wasReady = false;
  }));
  function cap(z, dt) { if (!worn('lichcap')) { S.calm = 0; S.wasReady = false; return; } S.calm += dt; if (!ready() || S.wasReady) return; S.wasReady = true; const p = z.player; fx.bits(z, p.x + 1, p.y - 1, { n: 5, glyphs: '·*', colors: ['#fff4d0', '#e6e2ee'], speed: 6, life: 0.5, up: 3 }); once('cap', 'The bobble on your nightcap lights up. The next thing that hurts you will do ' + part(N.cap) + ' as much.'); }

  // ---- the step you slide on. For the look of it, so only where nothing could come of it: no creature in sight, no mark, no fire, and nothing at all on the cell or beside it but floor
  const burning = (z) => !!((z._scorch && z._scorch.length) || (z.burns && z.burns.length) || (z._prints && z._prints.length) || (z._lines && z._lines.some((l) => l.on)) || (z.fight && z.fight.fires && z.fight.fires.length) || (z.fireVents && !z.fireVents.cold));
  function mayGlide(z, dx, dy) {
    const p = z.player, st = W.status; if (G.inCombat || z.combatT > 0 || z.telegraphs.length || (z.rlBlows && z.rlBlows.length) || z.def.walk || z.rlCarry || z.sliding || z.dying || burning(z) || st.has('held') || st.has('down') || (G.ui.dialogOpen && G.ui.dialogOpen())) return false;
    if (!W.canWalk(dx, dy) || z.entities.some((e) => e.kind === 'enemy' && !e.dead && !e.hidden && dist(e, p) < 60 && z.canSee(e.x, e.y))) return false;
    const x = p.x + dx, y = p.y + dy; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const t = z.inside(x + a, y + b) && z.tileAt(x + a, y + b); if (!t || t.gap || t.onStep || t.onBump || t.slip) return false; } return !z.entitiesAt(x, y).length && z.tileAt(x, y).name === z.tileAt(p.x, p.y).name;
  }
  function boots(z) {
    const p = z.player; if (!worn('lichboots')) { S.held = false; S.run = 0; return; }
    if (S.px !== p.x || S.py !== p.y) { const a = p.x - S.px, b = p.y - S.py, step = Math.abs(a) <= 1 && Math.abs(b) <= 1; S.run = step && S.dir && S.dir[0] === a && S.dir[1] === b ? S.run + 1 : step ? 1 : 0; S.dir = [a, b]; if (step && S.run % 3 === 0) S.shine.push({ x: S.px, y: S.py, t: z.t }); if (S.shine.length > 4) S.shine.shift(); S.px = p.x; S.py = p.y; S.at = z.t; }
    if (W.held.size || W.queued) { S.held = true; return; } if (!S.held || W.cd.move > 0) return; S.held = false; const run = S.run; S.run = 0; if (run < 4 || z.t - S.at > 0.4 || !mayGlide(z, ...S.dir)) return;
    const [a, b] = S.dir; fx.bits(z, p.x, p.y, { n: 4, glyphs: '-~', colors: ['#f0dca8'], speed: 8, life: 0.3 }); W._press = null; W.move(a, b);
  }

  // ================================================================ the candle snuffer
  const finders = []; RL.snuffable = (fn) => finders.push(fn);
  const own = (e, k) => e[k] || (W.kinds[e.kind] && W.kinds[e.kind][k]) || null;
  function flames(z) {
    const p = z.player, o = []; for (const e of z.entities) { const s = !e.dead && !e.hidden && own(e, 'snuffs'); if (s && s.lit(e, z)) o.push({ x: e.x, y: e.y, out: () => s.out(e, z) }); } for (const f of finders) o.push(...f(z));
    return o.filter((q) => dist(q, p) <= N.reach && (z.canSee(Math.round(q.x), Math.round(q.y)) || W.lineClear(z, p.x, p.y, Math.round(q.x), Math.round(q.y))));
  }
  // the lich's own flame and the pieces of it (not one you lent somebody for a job): in somebody's ribs or on a stand first, then loose. The big one stays lit, whoever has it
  RL.snuffable((z) => F.list(z).filter((f) => f.big ? f.st !== 'you' : ((f.st === 'on' && f.e && !f.e.work) || (['lie', 'roll'].includes(f.st) && !f.noDead))).map((f) => ({ x: Math.round(f.x), y: Math.round(f.y), big: f.big, after: f.st !== 'on', out() { const e = f.e; F.out(f); if (e && e.enemy === 'lichkept') { e.snuffed = true; e.awake = true; e.busy = 0; e.arm = null; once('bare', 'There\'s no flame left to run after, so ' + e.name + ' comes for you instead.', 'muted'); struck(e, z); } } })));
  const pick = (z) => { const p = z.player, [a, b] = W.facing(), rank = (q) => dist(q, p) + (q.big ? 100 : 0) + (q.after ? 12 : 0) + ((q.x - p.x) * a + (q.y - p.y) * b * AS > 0 ? 0 : 6); return flames(z).sort((q, r) => rank(q) - rank(r))[0]; };
  // the cone comes down on it, and the smoke goes up
  const cone = (z, q) => { fx.add(z, { life: 0.4, layer: 'air', draw(pen, t, k) { const y = q.y - 1 - (1 - Math.min(1, k * 2.5)) * 5; ['  .  ', ' /=\\ ', '/___\\'].forEach((r, j) => Array.from(r).forEach((c, i) => c !== ' ' && pen.put(q.x - 2 + i, y - 2 + j, c, [255, 214, 110], [92, 64, 24]))); } }); fx.add(z, { life: 1.6, layer: 'air', delay: 0.2, draw(pen, t, k) { for (let i = 0; i < 6; i++) { const u = k * 9 - i * 0.8; if (u > 0) pen.put(q.x + Math.sin(u * 0.9 + i) * 1.6, q.y - 1 - u, '°~'[i & 1], fx.fade([190, 184, 200], 1 - k)); } } }); };
  G.registerItem({ id: 'lichsnuffer', name: 'the candle snuffer', carried: true, color: '#f0c860', desc: 'A brass cone on the end of a very long handle, for candles you can\'t reach. (use it from your hand: it puts out one flame up to ' + num(N.reach) + ' steps away, and then needs ' + num(N.every) + ' seconds. It works on a servant, a trap, or a burning creature, which goes cold and stands still for ' + num(N.out) + ' seconds)', meta: art('carried', `
      .
     /_\\
    /___\\
      \\\\
       \\\\
        \\\\
         (_)`) });
  RL.hand({ id: 'lichsnuffer', name: 'the candle snuffer', color: '#f0c860', auto: true, anywhere: true, verb: 'put out a flame', can: (z) => G.has('lichsnuffer') && !(S.snuff > 0) && flames(z).some((q) => !q.big),   // his great flame isn't offered: the cone won't go over it
    use(z) {
      const q = pick(z); if (!q || q.big) return false;
      S.snuff = N.every; cone(z, q); q.out(); say('snuffed at', q.x + ',' + q.y); return true;
    } });
  // ---- what else burns. A creature goes cold for N.out seconds and stands there
  const cold = (e, z) => { e.stun = Math.max(e.stun || 0, N.out); z.float(e.x, e.y - 2, 'tsss', '#c8c0d0', 0.8); };
  RL.snuffable((z) => (z.fireVents && !z.fireVents.cold ? z.fireVents.L : []).filter((v) => !v.off && !v.headed && v.st !== 'rest').map((v) => ({ x: v.x, y: v.y, out() { v.st = 'rest'; v.t = 0; v.n = 0; v.wide = false; v.by = null; } })));   // fire-life.js: it has to fill up again from the start. headed: a hydra's head is coming up it, and that is what it's warning you of
  G.on('boot', () => {
    const put = (id, s) => { const d = G.data.enemies[id] || W.kinds[id]; if (!d) throw new Error('[lich] the snuffer knows nothing called ' + id); d.snuffs = s; };
    put('twbaked', { lit: (e) => !!e.lit, out(e, z) { e.lit = false; e.color = '#c0704a'; e._rgb = rgb(e.color); cold(e, z); } });   // its own ai lights it again
    put('labyfire', { lit: () => true, out(e, z) { if (e.st === 'plant' || e.st === 'breathe') { e.fireAt = []; e.st = 'breathe'; e.stT = 9; TWL.rfx.later(z, 0.06, () => !e.dead && cold(e, z)); } else cold(e, z); } });   // a frame of its own ai first, to take its mark up
    put('labyspout', { lit: (e) => !!(e.fire && e.on), out(e, z) { e.on = false; if (z.lb) z.lb.water = (z.lb.water || []).filter((w) => w.e !== e); } });
    put('twhydrabomb', { lit: () => true, out(e, z) { if (e.mark) { e.mark.cancel(); e.mark = null; } z.float(e.x, e.y - 1, 'tsss', '#c8c0d0', 0.8); e.dead = true; z.remove(e); } });
    put('firedog', { lit: (e) => e.warm > 0, out(e, z) { e.warm = 0; e.crisp = 6; e.light = null; e.color = '#d8e0e8'; e._rgb = rgb(e.color); z.float(e.x, e.y - 1, 'tsssk', '#d8e8f0', 0.9); } });   // as still air does it (works-old.js, chill): brittle, and the next blow breaks it
  });

  // ================================================================ the reading glasses
  const lists = []; RL.lensed = (fn) => lists.push(fn);
  const amount = (n) => G.fmt(Math.round(n)) + ' fireflies', thing = G.qtyName;
  const inside = RL.inside = (o) => [...(o.items || []).map((i) => (typeof i === 'string' ? thing(i, 1) : Array.isArray(i) ? thing(i[0], i[1] || 1) : thing(i.id, i.q || 1))), o.fireflies ? amount(o.fireflies) : ''].filter(Boolean).join(', ');
  // a chest: what the engine gives out of it, and what its own onOpen gives as well (which says so in onOpen.has(e, z) -> { items, fireflies })
  const chest = (e, z) => { const h = (e.onOpen && e.onOpen.has && e.onOpen.has(e, z)) || {}; return inside({ items: [...(e.items || []), ...(h.items || [])], fireflies: (e.fireflies ? G.income.pay(e.fireflies) : 0) + (h.fireflies || 0) }); };
  const within = (e, z) => { const h = own(e, 'holds'); return h ? h(e, z) : e.kind === 'chest' && !e.open && !e.hidden ? chest(e, z) : ''; };
  function lensed(z) {
    if (!worn('lichglasses') || z.dying) return []; const p = z.player, o = []; for (const e of z.entities) {
      if (e.dead || dist(e, p) > N.see) continue; const r = own(e, 'really'), a = r && r(e, z), b = !a && within(e, z); if (a || b) o.push({ x: e.x, y: e.y, e, says: a || b, holds: !a });
    } for (const f of lists) for (const q of f(z)) if (dist(q, p) <= N.see) o.push(q); return o.filter((q) => z.canSee(q.x, q.y));
  }
  RL.lensed((z) => {   // the graves nobody has got up out of yet
    if (z.id !== 'tw_lich') return []; return L.GRAVES.filter((g) => !(z._risen || {})[g.x + ',' + g.y]).map((g) => ({ x: g.x, y: g.y, says: 'somebody awake' })); });
  RL.lensed((z) => (z.sw && z.sw.pads || []).filter((p) => p.sham && !p.under).map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), says: 'has hands' })));   // the swamp's false lily pads (swamp-life.js)
  G.on('boot', () => {
    const kind = (id) => { const d = G.data.enemies[id] || W.kinds[id]; if (!d) throw new Error('[lich] the glasses know nothing called ' + id); return d; }, really = (id, fn) => { kind(id).really = fn; }, holds = (id, fn) => { kind(id).holds = fn; };
    really('lichbook', () => 'a false book'); really('stump', (e) => !e.awake && 'it\'s alive'); really('rockling', (e) => e.st !== 'move' && 'it\'s alive'); really('twbaked', (e) => !e.up && 'it\'s alive'); really('snowbear', (e) => !e.up && 'a bear');
    really('holdcrab', (e) => e.hid && 'a crab'); really('swdrowned', (e) => e.st === 'lie' && 'a drowned farmhand'); really('gmoth', (e) => e.book && 'a moth'); really('twhound', (e) => !e.up && 'it\'s alive'); really('twspider', (e) => (e.st === 'hide' || !e.st) && 'a spider');
    really('farclip', () => !(G.farground.trip() || {}).apple && 'it\'s alive'); really('eyes', (e) => (e.real ? 'a wolf' : 'nothing there')); really('farheap', () => 'it\'s getting up'); for (const id of ['twbones', 'twshield', 'twarcher', 'twcaptain']) if (G.data.enemies[id]) really(id, (e) => e.pile && 'it\'s getting up');
    really('twdt', (e, z) => e.what === 'nest' && z.def.nests && !e.broken && 'a nest of broodlings'); really('lichbit', (e, z) => { const m = /^lich_case(\d+)$/.exec(e.id || ''); return m && m[1] % 3 === 1 && !z['_bk' + m[1]] && 'a false book in here'; });
    holds('lichbit', (e) => (e.id === 'lich_chest' && !L.mem().chest ? inside({ items: [['gloambeetle', 4]], fireflies: RL.ff('lich', 'creature', 8) }) : e.id === 'lich_drawer' && !L.mem().drawer ? 'a key' : ''));
    holds('twdt', (e, z) => (e.what === 'chest' && !e.open ? (z.def.chestKey ? thing('twdkey', 1) : inside({ fireflies: RL.ff('tower', 'creature', 2) })) : ''));
    holds('farchest', (e) => { const F0 = G.farground, C = F0.themes[F0.trip().key], lv = F0.floorAt(W.zone, e), b = Object.assign({}, C.chest(e.roll, lv)); if (e.more != null) for (const [i, n] of Object.entries(C.chest(e.more, lv))) b[i] = (b[i] || 0) + n; return G.farground.said(b); });
    holds('smallchest', (e) => { if ((G.zoneData('tw_well1').open || {})[e.k]) return ''; const l = G.realmSmall.LOOT[e.k]; return inside({ items: l.filter((q) => q[0] !== 'ff'), fireflies: l.some((q) => q[0] === 'ff') ? RL.ff('small', 'find') : 0 }); });
  });
  // the places in the random areas: the dice are thrown when you arrive, so it's settled already
  const spiders = (k) => k && k.in === 'spiders' && 'spiders', PLACES = { nook: (k) => k.what === 'awake' && 'something asleep', ship: (k) => k.what !== 'cargo' && 'the crew, still aboard', boot: (k) => k.who === 'bites' && 'something with teeth', supper: (k) => k === 'bite' && 'the ham bites', graves: (k) => k.in && 'two people, awake', camp: (k) => k.who === 'foes' && 'creatures round the fire', mirror: (k) => k === false && 'an angry reflection', well: (k) => k.what === 'grab' && 'something climbing up', coach: (k) => k.full && 'three dead passengers', bed: (k) => k.bad && 'something under it', cage: (k) => k === false && 'a thief', larder: spiders, pond: spiders, glasshouse: (k) => k && k.is === 'bite' && 'something that bites', oak: (k) => k === 'asleep' && 'something asleep' };
  RL.lensed((z) => (z.farUses || []).flatMap(({ q, cells }) => { const f = PLACES[q.id], t = f && q.roll != null && cells.length && !G.farground.isUsed(q) && f(q.roll); if (!t) return []; const c = cells.slice().sort((a, b) => dist(a, z.player) - dist(b, z.player))[0]; return [{ x: c.x, y: c.y, says: t }]; }));

  // ================================================================ every frame, and what shows on you
  G.on('worldframe', (z, dt) => { clock += dt; if (S.snuff > 0 && (S.snuff -= dt) <= 0 && G.has('lichsnuffer')) z.float(z.player.x, z.player.y - 1, '/_\\', '#f0c860', 0.9); if (S.z !== z) { S.z = z; S.px = z.player.x; S.py = z.player.y; S.run = 0; S.held = false; S.shine = []; } if (z.dying) return; cap(z, dt); boots(z); });
  // words over a thing: moved along as far as it takes to have all of it where you can see (a chest in an alcove would lose half of it to the wall)
  const words = (pen, x, y, t, c, b) => { const n = t.length, fits = (a) => { for (let i = 0; i < n; i++) if (!pen.free(a + i, y)) return false; return true; }; let a = x - (n >> 1); for (let k = 0; k <= n; k++) { const q = [a + k, a - k].find(fits); if (q != null) { a = q; break; } } Array.from(t).forEach((g, i) => pen.put(a + i, y, g, c, b)); };
  TWL.gearDraw.push((pen, t, z, p) => {
    if (worn('lichboots')) for (const q of S.shine) { const k = 1 - (t - q.t) / 0.7; if (k > 0) pen.glow(q.x, q.y, [240, 220, 160], 0.22 * k); }
    if (worn('lichcoat')) pen.put(p.x + 1, p.y, ':', [255, 214, 110], [38, 46, 110]);   // two brass buttons on blue
    if (worn('lichcap')) { const on = ready(); pen.put(p.x + 1, p.y - 1, on ? '●' : '•', on ? [255, 250, 225] : [120, 116, 136]); if (on) pen.glow(p.x + 1, p.y - 1, [255, 240, 190], 0.45 + 0.15 * Math.sin(t * 3)); }
    if (worn('lichglasses')) for (const q of lensed(z)) {
      const bad = !q.holds, c = bad ? [255, 150, 130] : [255, 222, 130], e = q.e, cs = e && e.sprite ? W.spriteCells(e) : [q]; let x0 = 1e9, x1 = -1e9, y0 = 1e9; for (const o of cs) { x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); y0 = Math.min(y0, o.y); }
      pen.put(x0 - 1, q.y, '(', c); pen.put(x1 + 1, q.y, ')', c); words(pen, Math.round((x0 + x1) / 2), y0 - 1, q.says, c, bad ? [58, 20, 22] : [52, 40, 14]);
    }
  });

  // ================================================================ where they're made
  const shopIf = (rows, f) => rows.map((r) => Object.assign(r, { if: r.if ? ((g) => () => f() && g())(r.if) : f })), row = (id, line) => ({ id, once: true, verb: 'have made', cost: () => RL.costOf(id), line });
  G.addStock('tansy', shopIf([row('lichcoat', 'It\'s the same pattern the footmen wear, dear, down to the buttons. Stand up straight in it, and they won\'t look twice.'), row('lichcap', 'Pull it right down over your ears, dear, or you\'ll lose it the first time you run.'), row('lichboots', 'Mind how you go on my floor, dear. I\'ve just swept it, and those are very slippery.'), ...RL.gradeStock('lichcoat', 'lichcap', 'lichboots')], dead));
  G.addStock('brannoch', shopIf([row('lichsnuffer', 'The handle comes apart in the middle. ...I couldn\'t get it out of the door until I\'d done that.')], dead));
  G.addStock('junior', shopIf([row('lichglasses', 'Please do not clean them on your sleeve. The lenses are wax, and they are also my best work.')], dead));

  L.gear2 = { N, state: S, staff: () => staff(W.zone), seen: lensed, holds: within, flames, ready: () => { S.snuff = 0; }, clock: () => clock };   // for the tests
})();
