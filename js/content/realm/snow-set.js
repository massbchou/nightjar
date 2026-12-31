// The snowy forest and the alpha yeti (66): what comes home from it: materials, mitts, the fur and its sewing, the lump of old
// ice, the lining, the rug in the log's square, wants, stock, one-offs, the curling broom, the card and the notes.
// Which piece does what is decided in 71, section 6; numbers and prices come from REALM_ANCHORS. The call back: snow-boss.js.
(function () {
  const W = G.world, S = G.realmSnow, RL = G.realm, TWL = G.twilight, fx = W.fx, RFX = TWL.rfx, AS = W.CELL_ASPECT, I = G.registerItem;
  const art = (cat, s) => ({ cat, art: s.replace(/^\n/, '') }), nar = (text) => ({ who: '', text }), met = (id) => G.wants.met(id) > 0, say = (...a) => console.log('[snow]', ...a);
  const worn = (id) => Object.values(G.state.equip).includes(id), sewn = () => !!G.flag('twYetiFur'), dead = () => RL.dead('yeti');

  // ================================================================ materials, and what is only kept
  I({ id: 'snowfur', name: 'a hank of white fur', plural: 'hanks of white fur', color: '#eef3fc', desc: 'A hank of white yeti fur, as long as your arm. One side of it is always warm, but it keeps changing which side. (Tansy has uses for it)', meta: art('ingredients', `
    .~~~~.
   (~ ~~ ~)
  (~~ ~ ~~)
   \\~~ ~~/
    \`||'`) });
  I({ id: 'snowhorn', name: 'the tip of a blue horn', plural: 'tips of blue horn', color: '#7cc0ff', desc: 'The tip of the alpha yeti\'s horn, as long as a carrot and as blue as his hands. (Tansy can sew them into the palms of the mitts)', meta: art('ingredients', `
      /
     //
    ///
   ///
  (__)`) });
  I({ id: 'snowtrophy', name: 'a horn off a yeti', color: '#7cc0ff', desc: 'The first horn that broke off the alpha yeti, and the longest one. If you hold it to your ear, you can hear it snowing.', meta: art('keepsakes', `
          .
         /|
        / /
    __-' /
   (    /
    '--'`) });
  I({ id: 'yetifur', name: 'the alpha\'s fur', color: '#f4f8ff', get desc() { return G.state && sewn() ? 'The alpha\'s fur, sewn into the back of your coat on the inside to keep the wind out.' : 'A big square of white fur that the alpha yeti gave you. No wind would get through your coat if you had this sewn into it. (Winnie sews, and so does Tansy)'; }, meta: art('keepsakes', `
   ~~~~~~~~~~
  (~ ~~  ~~ ~)
  (~~  ~~ ~~~)
  (~ ~~~ ~~ ~)
   ~~~~~~~~~~`) });
  I({ id: 'snowlog', name: 'a log for a stove', plural: 'logs for a stove', color: '#c08a5a', desc: 'A fir log, split and dry on the inside. It fell off its tree when a yeti ran into it.', meta: art('keepsakes', `
    .-------.
   (@)======|
    '-------'`) });
  I({ id: 'snowlump', name: 'a lump of old ice', plural: 'lumps of old ice', color: '#b4e0f4', desc: 'A heavy lump of old ice, blue in the middle. (in the realm, use it from your hand: makes a heap you can stand on, for half a minute)', meta: art('ingredients', `
     ____
   .'/  \\'.
  /_/ .  \\_\\
  \\ \\  . / /
   '.\\__/.'`) });

  // his one-offs, in the order he leaves them. They hang about at home and do nothing useful
  I({ id: 'snowsock', name: 'a very large sock', color: '#a0b8e8', desc: 'One blue sock, darned at the heel and big enough to sleep in. It hangs in the long log, where one of the beetles uses it as a bed.', meta: art('keepsakes', `
    ._____.
    |~~~~~|
    |     |
    |     '--.
    '._____ _)`) });
  I({ id: 'snowwool', name: 'Winnie\'s opinion of you, in wool', color: '#e87a6a', desc: 'A square of red and white knitting with a border of small yetis. It says GOOD ARM and MIND THE DRAUGHT.', meta: art('keepsakes', `
   ._____________.
   |Y Y Y Y Y Y Y|
   |  GOOD  ARM. |
   |MIND  DRAUGHT|
   |Y Y Y Y Y Y Y|
   '-------------'`) });
  I({ id: 'snowsmall', name: 'a small yeti', color: '#ffffff', desc: 'A small yeti that was hiding inside the mitt. It lives in the square of the long log now, and it likes throwing your hat.', meta: art('keepsakes', `
    .-"-.
   ( o o )
   {▾▾▾▾▾}
    || ||`) });

  // ================================================================ the mitts
  Object.assign(G.ABILITIES, { snowthrow: 'pick up a small creature that is reeling, and throw it (js/content/realm/snow-set.js; the yeti\'s mitts)' });
  RL.gear({ id: 'snowmitts', name: 'the yeti\'s mitts', ability: 'snowthrow', color: '#5aa8f0', does: 'pick up a dazed or badly hurt creature of about your size and throw it. What it lands on is hurt as well', third: 'what it lands among is knocked silly too', desc: 'The alpha yeti\'s blue mitts, which come right up to your elbows. He took them off to shake hands with you, and then he gave you the mitts instead.', meta: art('gear', `
    .--.     .--.
   | || |   | || |
   |    |/) (\\|    |
   |     /   \\     |
    \\___/     \\___/
    [===]     [===]`) });
  const M = S.mitts = { REACH: 6, FAR: 30, FLY: 0.6, HOLD: 5, NEAR: 9, HURT: 1.6 };
  const foe = (e) => e.kind === 'enemy' && !e.dead && !e.hidden && !e.gone, wide = (e) => (e.sprite ? Math.max(...e.sprite.map((r) => r.length)) : 1), tall = (e) => (e.sprite ? e.sprite.length : 1);
  const light = (e) => foe(e) && !e.boss && !e.noLift && !e.solidRock && wide(e) <= 15 && tall(e) <= 7;
  const reeling = (e) => (e.stun || 0) > 0 || e.hp <= e.maxHp / 3;
  const apart = (e, p) => { const w = wide(e), h = tall(e), ax = e.spriteAnchor ? e.spriteAnchor.x : 0, ay = e.spriteAnchor ? e.spriteAnchor.y : 0, x0 = e.x - ax, y0 = e.y - ay; return Math.hypot(Math.max(x0 - p.x, 0, p.x - x0 - w + 1), Math.max(y0 - p.y, 0, p.y - y0 - h + 1) * AS); };
  const wearing = () => worn('snowmitts');
  const target = (z) => { let b = null, bd = M.REACH; for (const e of z.entities) if (light(e) && reeling(e)) { const d = apart(e, z.player); if (d < bd) { bd = d; b = e; } } return b; };
  const ink = (v, c, i, j, no) => { const q = typeof v === 'function' ? v(c, i, j) : v; return q ? W.rgb(q) : no; };
  const paint = (pen, e, x, y, upside) => { const a = e.sprite || [e.glyph], n = a.length; a.forEach((row, j) => Array.from(row).forEach((c, i) => { if (c === ' ') return; pen.put(x + i - (Array.from(a[0]).length >> 1), y + (upside ? n - 1 - j : j) - n + 1, c, ink(e.spriteColor, c, i, j, W.rgb(e.color || '#ffffff')), ink(e.spriteBg, c, i, j, undefined)); })); };
  let H = null;   // what is over your head: { e, z, t }
  S.mittsNow = () => H;
  function settle(z, e, x, y) { e.x = e.fx = Math.round(x); e.y = e.fy = Math.round(y); e.hidden = false; e.solid = e._solid; }
  function putDown(z) { if (!H) return; const { e } = H, p = z.player, c = RL.freeNear(z, p.x + 6, p.y + 1) || { x: p.x, y: p.y }; settle(z, e, c.x, c.y); H = null; z.float(e.x, e.y - 3, 'hff', '#c8d8f0', 0.7); }
  function lift(z, e) { H = { e, z, t: z.t }; e._solid = e.solid; e.hidden = true; e.solid = false; e.st = 'stand'; e.sT = 0; e.act = null; for (const b of z.rlBlows || []) if (b.by === e && b.cancel) b.cancel(); z.float(z.player.x, z.player.y - 2, 'hup', '#9ad1ff', 0.6); fx.bits(z, e.x, e.y, { n: 12, glyphs: '·•', colors: ['#dfe8f6'], speed: 16, life: 0.4 }); W.logOnce('snow:lift', 'You lift it up over your head, still kicking. You\'ll throw it whichever way you\'re facing.', 'c-acc'); say('lifted', e.enemy); return true; }
  function toss(z, dx, dy) {
    const { e } = H, p = z.player, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, x0 = p.x, y0 = p.y; let to = null, hole = false, wall = false;
    // as far as it will go: over anything low or high, down on the farthest floor of the way, or down a hole
    for (let n = M.FAR; n >= 3; n--) { const x = Math.round(x0 + ux * n), y = Math.round(y0 + uy * n / AS); if (!z.inside(x, y)) { wall = true; continue; } const t = z.tileAt(x, y); if (t.hole || t.below) { to = { x, y }; hole = true; break; } if (!z.tileSolid(x, y) && z.tileAt(x, y).floor !== false) { to = { x, y }; break; } if (t.fir) wall = true; wall = true; }
    H = null; if (!to) { settle(z, e, x0, y0); return true; } const h = 9, t0 = z.t;
    fx.add(z, { life: M.FLY, layer: 'air', draw(pen, t, k) { const x = x0 + (to.x - x0) * k, y = y0 + (to.y - y0) * k, up = 4 * (1 - k) + h * 4 * k * (1 - k) * 0.6; S.fx.shadow(pen, x, y, up, 7); paint(pen, e, Math.round(x), Math.round(y - up), Math.floor((z.t - t0) * 7) % 2 === 1); } });
    RFX.later(z, M.FLY, () => {
      if (W.zone !== z || e.dead) return; settle(z, e, to.x, to.y); fx.wave(z, to.x, to.y, { r: 14, t: 0.3, glyphs: '•·', color: '#dfe8f6', thick: 2 }); fx.shake(z, 6, 0.25); S.fx.powder(z, to.x, to.y);
      if (hole) { z.float(to.x, to.y, 'aaaah', '#c8d8f0', 1.2); W.damageEnemy(e, e.maxHp * 9, { src: 'throw', pierce: true }); say('thrown down a hole'); return; }
      const n = Math.round((G.stats().atk || 1) * M.HURT); let hit = 0; for (const q of z.entities.slice()) if (q !== e && foe(q) && apart(q, to) < M.NEAR) { hit++; W.damageEnemy(q, q.boss ? Math.round(n / 2) : n, { src: 'throw', at: { x: q.x, y: q.y } }); if (!q.boss && G.grades.of('snowmitts') >= 3) W.daze(q, 2); }
      if (e.dead) return; W.daze(e, 0.8, wall ? '✶' : '?'); W.damageEnemy(e, wall ? n * 1.5 : n, { src: 'throw', at: { x: e.x, y: e.y } });
      if (wall && z.def.realm === 'snow') knockLog(z, to.x, to.y); say('thrown', e.enemy, hit ? 'into ' + hit : '', wall ? 'against something' : '');
    }); return true;
  }
  RL.hand({ id: 'snowmitts', name: 'your mitts', color: '#5aa8f0', get verb() { return H ? 'throw it' : 'pick it up'; }, auto: true, can: (z) => wearing() && (!!H || !!target(z)), use(z, dx, dy) { if (H) return toss(z, dx, dy); const e = target(z); return e ? lift(z, e) : false; } });
  // they come to hand by themselves when there's something to pick up, and give your hand back afterwards
  let before; G.on('worldframe', (z, dt) => {
    if (!z || !G.state) return; if (H && (H.z !== W.zone || H.e.dead)) H = null; const h = G.state.hand; if (!wearing()) { if (H) putDown(z); return; }
    if (H && (z.t - H.t > M.HOLD || z.dying || W.status.has('down'))) putDown(z); if (H) { H.e.x = z.player.x; H.e.y = z.player.y; }
    const on = !!z.def.realm && (!!H || !!target(z)); if (on && h && h.cur !== 'snowmitts') { before = h.cur; h.cur = 'snowmitts'; } else if (!on && h && h.cur === 'snowmitts') { h.cur = before || null; before = null; }
    if (!z.mittsLook) { z.mittsLook = true; fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen, t) {
      if (!wearing() || W.zone !== z) return; const p = z.player; if (H) { const y = p.y - 2; paint(pen, H.e, p.x, y + (Math.floor(t * 9) % 2 ? 0 : -1), true); for (const s of [-1, 1]) { pen.put(p.x + s * 2, p.y - 1, s < 0 ? '\\' : '/', [90, 168, 240]); pen.put(p.x + s * 3, p.y - 2, '█', [90, 168, 240]); } return; }
      if (!z.def.realm) return; for (const e of z.entities) if (light(e) && reeling(e) && W.screenDist(e.x - p.x, e.y - p.y) < 60) { const top = e.y - (e.spriteAnchor ? e.spriteAnchor.y : 0) - 2; for (let n = 0; n < 3; n++) { const a = t * 4 + n * 2.09; pen.put(Math.round(e.x + Math.cos(a) * 5), Math.round(top + Math.sin(a)), '*', [255, 232, 140]); } } } }); }
  });
  G.on('playerHurt', () => { if (H && W.zone === H.z) putDown(H.z); });

  // ================================================================ the lump: a heap you can stand on, anywhere
  const HEAP = { '\ue3a0': { tile: '.', up: 1, glyphs: '\u00a0\u00a0\u00a0·', color: ['#ffffff'], bg: ['#c4dcec'], name: 'a heap of old ice', desc: 'A heap of old ice that you can stand on until it melts.' }, '\ue3a1': { tile: '.', slope: true, glyphs: '╱╲\u00a0', color: ['#cfe6f4'], bg: ['#7fa8c4'], name: 'the side of the heap', desc: 'You can walk up the side of the heap.' } };
  function heap(z, x, y) {
    if (z.def.id === 'tw_snowcave' && S.fightNow()) { const F = S.fightNow(); F.st.heaps.push([x, y]); S.hall.repaint(z, F.st); S.fx.powder(z, x, y); return true; }
    z.def.legend = z.def.legend || {}; for (const c in HEAP) if (!z.def.legend[c]) z.def.legend[c] = HEAP[c]; const was = [];
    for (let j = -3; j <= 3; j++) for (let i = -7; i <= 7; i++) { const d = Math.hypot(i / 7.4, j / 3.3), X = x + i, Y = y + j; if (d > 1 || !z.inside(X, Y)) continue; const t = z.tileAt(X, Y); if (t.solid || t.up || t.slope || t.hole || t.onStep || z.entityAt(X, Y, (e) => e.kind !== 'enemy' && e.kind !== 'pickup')) continue; const n = Y * z.w + X; was.push([n, z.cells[n]]); z.cells[n] = z.resolveTile(d < 0.62 ? '\ue3a0' : '\ue3a1'); was[was.length - 1].push(z.cells[n]); }
    if (was.length < 40) { for (const [n, t] of was) z.cells[n] = t; z.invalidate(); return false; } z.invalidate(); S.fx.powder(z, x, y); fx.shake(z, 7, 0.3); fx.wave(z, x, y, { r: 16, t: 0.35, glyphs: '▒░', color: '#dff0ff', thick: 2 });
    RFX.later(z, 30, () => { for (const [n, t, mine] of was) if (z.cells[n] === mine) z.cells[n] = t; z.invalidate(); fx.bits(z, x, y, { n: 20, glyphs: '·,', colors: ['#b4e0f4'], speed: 8, life: 0.8 }); }); return true;
  }
  RL.hand({ id: 'snowlump', name: 'a lump of old ice', color: '#b4e0f4', verb: 'throw a lump of ice', auto: true, n: () => G.qty('snowlump'), can: () => G.qty('snowlump') > 0,
    use(z, dx, dy) { const p = z.player, L = Math.hypot(dx, dy) || 1, x = Math.round(p.x + dx / L * 15), y = Math.round(p.y + dy / L * 15 / AS); if (!heap(z, x, y)) { W.log('There isn\'t room for a heap of ice there.', 'muted'); return false; } G.take('snowlump', 1); W.logOnce('snow:heap', 'The lump bursts into a heap of ice, and there\'s far more of it than there was before.', 'c-acc'); say('a heap'); return true; } });

  // ================================================================ logs: a yeti that runs into a fir knocks one down
  function knockLog(z, x, y) { if (met('snow_winnie') || G.qty('snowlog') >= 4) return false; G.give('snowlog', 1); z.float(x, y - 3, 'tok', '#e0b080', 1); fx.bits(z, x, y - 2, { n: 18, glyphs: '▪*\'', colors: ['#c08a5a', '#ffffff', '#3a7a5a'], speed: 22, life: 0.8, up: 6 }); W.logOnce('snow:log', 'A log falls out of the tree, and it\'s about the right length for a stove.', 'c-good'); return true; }
  S.knockLog = knockLog;
  G.on('kill', (e, z) => { if (e.enemy !== 'snowyeti' || e.paid || e.far) return; if (Math.random() < 0.5) { G.give('snowfur', 1); z.float(e.x, e.y - 1, '+ fur', '#ffffff', 0.9); } });

  // ================================================================ the fur, sewn in: the only way up the glacier
  S.sew = (who) => { if (sewn() || !G.has('yetifur')) return; G.setFlag('twYetiFur', true); W.log('The fur is in your coat now, and it feels like standing with your back to a stove.', 'c-good'); say('the fur is sewn in by', who); };
  const arts = {}; for (const w of Object.values(G.data.wants)) if (w.art) arts[w.who] = { art: w.art, name: w.name };
  const want = (who, o) => G.registerWant(Object.assign({ who }, arts[who], o));
  const furWant = (who, id, o) => want(who, Object.assign({ id, order: 45, show: true, if: () => G.has('yetifur') && !sewn(), need: { items: { yetifur: 1 } }, label: 'have the fur sewn in', asking: 'show the fur', short: 'to see a fur that keeps the wind out', onMet: () => S.sew(who) }, o));
  furWant('tansy', 'snow_tansy', { ask: ['Goodness, dear, what a lot of fur! Turn round, and I\'ll have it sewn into the back of your coat before you\'ve finished your bun.'], thanks: [nar('It takes her six hands and about a minute.'), 'There you are, dear. You could walk up a glacier in that, but you might get a bit warm indoors.'] });
  furWant('winnie', 'snow_winniefur', { name: 'Winnie', ask: ['Oh, that\'s come off his back! Never mind, he\'ll soon grow some more. He\'s nothing but fur, that one.', 'Give it here and take your coat off, and I\'ll see if I can find my needle.'], thanks: [nar('She sews it in with fishing line, very fast, and bites the end off.'), 'There, that\'ll keep the draught out! You should feel the one up on the ice. It had my best hat off, and I never got it back.'] });
  const WIN = ['  .--.  ', ' (o  o) ', ' /|~~|\\ ', '  "  "  '].join('\n');
  want('winnie', { id: 'snow_winnie', art: WIN, name: 'Winnie', order: 46, if: () => !!G.zoneData('tw_snowcot3').asked, need: { items: { snowlog: 4 } }, label: 'give her four logs', asking: 'ask about her logs', short: 'four logs, instead of the four somebody burnt', give: [{ id: 'snowlump', q: 2 }],
    ask: ['I\'m four logs short, and I can\'t get up the ladder to fetch any more.', 'They fall out of the firs if you hit one hard enough. I used to stand in front of a tree and let a yeti run at me, but you do have to jump out of the way at the end.'], thanks: [nar('She knocks two of them together, listens to them, and puts one in the stove.'), 'Oh, thank you, they\'re as dry as a biscuit! Have a couple of my lumps of old ice. I keep them for the back step, and if you throw one down you\'ll have something to stand on.'] });
  want('thole', { id: 'snow_thole', plain: true, order: 47, if: () => G.has('snowfur') || dead(), need: { items: { snowfur: 2 } }, label: 'give him two hanks of fur', asking: 'ask why he has his collar up', short: 'something for the draught under the door',
    ask: ['A giraffe? Goodness, no, I said a draught! It comes in under the door and goes up all my trousers, and I\'ve got seven pairs on.', 'I\'d love something long and thick to lay along the bottom of the door.'], thanks: [nar('He tucks the fur along the bottom of the door, then lies down on the floor to feel whether anything\'s coming in.'), 'Not a breath! My ankles haven\'t been this warm all evening. Show Tansy some of that fur, won\'t you? She\'s been wanting to line something for forty years.'] });
  want('pell', { id: 'snow_pell', plain: true, name: 'Pell the baker', art: ['  .---.  ', ' (     ) ', '  |o o|  ', '  \\_u_/  '].join('\n'), order: 48, show: true, if: () => G.has('snowmitts'), need: { items: { snowmitts: 1 } }, label: 'lend a hand with the dough, in the mitts', asking: 'ask about the dough', short: 'a thing that throws dough', give: [{ id: 'bun', q: 6 }],
    ask: ['It\'s the throwing I can\'t do! You\'re meant to throw the dough at the table to wake it up, and I\'ve only got these little arms.', 'Ooh, what are those? Are they gloves?'], thanks: [nar('You throw a lump of dough at the table so hard that the table goes through the wall. The dough is wide awake now.'), 'Oh, that\'s PERFECT, look at it! It\'s going to be the lightest batch I ever made! Here, take these buns, they\'re from this morning, and don\'t you worry about the wall.'] });
  // Pell opens a shop as soon as you say hello, so what Pell wants comes first, when there's something to say about it
  G.on('zone', (id, z) => { if (id !== 'village' && id !== 'home_pell') return; for (const e of z.entities) if (e.id === 'pell' && e.talk && !e.snowAsk) { e.snowAsk = true; const own = e.talk; e.talk = (...a) => { const c = TWL.askFor('pell'); if (!c.length) return own(...a); G.ui.dialog([{ who: 'Pell the baker', text: 'Good evening! Come in, come in! Mind the flour, it\'s everywhere!' }], c.concat({ label: 'see what\'s baked', fn: () => own(...a), esc: true })); }; } });

  // ================================================================ what Tansy makes of it
  G.addStock('tansy', RL.gradeStock('snowmitts'));
  G.addStock('tansy', [
    { service: true, key: 'snowlining', once: true, verb: 'have sewn in', name: 'a lining of white fur', desc: 'A lining of white fur for whatever you have on, and it comes with you when you change. Cold, breath and mud won\'t slow you down any more.', if: () => met('snow_thole') && !G.flag('twSnowLining'), cost: () => RL.costFor('snow', 'thing', { snowfur: 4 }), onBuy: () => G.setFlag('twSnowLining', true), line: 'I\'ve wanted to line something for forty years, dear! Walk up and down for me, and let me see how it moves.' },
    { service: true, key: 'snowrug', once: true, verb: 'have made', name: 'a rug for the square', desc: 'A big white rug with a fringe, for the middle of the long log. People would lie down on it.', if: () => dead() && !G.flag('twSnowRug'), cost: () => RL.costFor('snow', 'thing', { snowfur: 5 }), onBuy: () => { G.setFlag('twSnowRug', true); rug(W.zone); }, line: 'I\'ll have it down before you\'re out of the door, dear. I do hope everybody takes their boots off. Some of them have six!' },
  ]);
  const lined = () => !!G.flag('twSnowLining');
  { const add = W.status.add; W.status.add = function (id, o) { if (id === 'slowed' && G.state && lined()) return null; return add.call(this, id, o); }; }

  // the rug, and who is lying on it. A different one of them says something each time you come
  const TALK = [
    ['a beetle on its back', 'I came over here to look at the lamps, and they\'re much better lying down.'],
    ['a woodlouse, rolled up', 'I\'m not asleep, I\'m listening to the floor. There\'s somebody walking about under the castle with a clock.'],
    ['a moth with its boots off', 'My aunt was up on the ice when it froze. She says there\'s a door at the front, but nobody ever thinks of trying it.'],
    ['two ants, sharing', 'We were carrying something, but we put it down to try the rug, and now we can\'t remember what it was.'],
    ['a snail, stuck to the fringe', 'Oh, don\'t get up! My gran met a giant once. He said he was just a person, only nobody had ever told him to stop.'],
    ['a beetle with a pillow', 'If you lie just here you can hear the whole street. Mr Thole is talking about you, and he thinks you\'re called Dennis.'],
  ];
  function rug(z) {
    if (!z || z.id !== 'tw_log' || !G.flag('twSnowRug') || z.find('snow_rug')) return; const Q = TWL.log.SQ, w = 25, h = 5, x = Q.x + 2, y = Q.y;
    z.spawn({ kind: 'thing', id: 'snow_rug', x, y, solid: false, layer: 0, glyph: '\u00a0', color: '#ffffff', name: 'a white rug', desc: 'A white rug, so thick that your boots sink into it up to the ankles.', sprite: Array.from({ length: h }, (_, j) => Array.from({ length: w }, (_, i) => ((j === 0 || j === h - 1) && (i < 2 || i > w - 3) ? ' ' : i === 0 || i === w - 1 ? '≈' : (j === 1 || j === h - 2) && i % 4 === 2 ? '◆' : j === 2 && i % 4 === 0 ? '◇' : '\u2007')).join('')), spriteAnchor: { x: w >> 1, y: h >> 1 }, spriteOnly: true, footprint: true, spriteColor: (c) => (c === '≈' ? '#e6ecf6' : '#4a86c0'), spriteBg: (c, i, j) => (j === h - 1 ? '#7c869e' : (i + j) % 5 ? '#98a2b8' : '#a0aac0') });
    const d = G.zoneData('tw_log'), n = d.snowRug = ((d.snowRug || 0) + 1) % TALK.length, L = ['(oo)==~~', '\\_oo_(@)', '~~==(oo)'];
    [n, (n + 2) % TALK.length].forEach((k, i) => z.spawn({ kind: 'npc', id: 'snow_lying' + i, x: x - 7 + i * 13, y: y + (i ? 1 : -1), glyph: 'n', color: i ? '#e0c0ff' : '#ffc890', sprite: [L[(k + i) % 3]], spriteAnchor: { x: 4, y: 0 }, footprint: true, nearBg: i ? '#4c3a64' : '#5e4028', spriteBg: i ? '#3c2c50' : '#4a3020', name: TALK[k][0], desc: 'Having a nice lie down.', talk: () => G.ui.dialog([{ who: TALK[k][0], text: TALK[k][1] }]) }));
  }
  TWL.logEnter.push((z) => {
    rug(z); const Q = TWL.log;
    if (G.has('snowsock')) z.spawn({ kind: 'thing', id: 'snow_sock', x: 52, y: Math.round(Q.MY - Q.half(52)) + 2, solid: true, glyph: 'S', color: '#a0b8e8', sprite: ['.---.', '|~~~|', '|   \'-.', '\'.zz__)'], spriteAnchor: { x: 2, y: 1 }, footprint: true, name: 'a very large sock', desc: 'A very large sock, hung on a nail by the top. There\'s a beetle asleep in the toe.' });
    if (G.has('snowwool')) z.spawn({ kind: 'thing', id: 'snow_wool', x: 124, y: Math.round(Q.MY - Q.half(124)) + 2, solid: true, glyph: '#', color: '#e87a6a', sprite: ['+-----------+', '| GOOD ARM. |', '+-----------+'], spriteAnchor: { x: 6, y: 1 }, footprint: true, name: 'a square of knitting', desc: 'A square of knitting that says GOOD ARM and MIND THE DRAUGHT, with a border of small yetis.' });
    if (G.has('snowsmall')) z.spawn({ kind: 'npc', id: 'snow_small', x: Q.SQ.x + 15, y: Q.SQ.y + 5, glyph: 'y', color: '#ffffff', sprite: ['.o o.', '{▾▾▾}', ' " " '], spriteAnchor: { x: 2, y: 1 }, footprint: true, spriteBg: (c) => (c === '▾' ? '#1f62b0' : '#8a98b4'), name: 'a small yeti', desc: 'A small yeti that keeps looking at your hat.', talk: () => hat(z) });
  });
  function hat(z) { if (z.hatUp) return; z.hatUp = true; const p = z.player, x0 = p.x, y0 = p.y - 1; z.float(z.find('snow_small').x, z.find('snow_small').y - 2, 'hup!', '#9ad1ff', 0.8); fx.add(z, { life: 1.6, layer: 'air', draw(pen, t, k) { const u = k < 0.5 ? k * 2 : 2 - k * 2, x = x0 - 30 * u, y = y0 - 9 * 4 * k * (1 - k); ['▄█▄'].forEach((r) => Array.from(r).forEach((c, i) => pen.put(Math.round(x) + i - 1, Math.round(y), Math.floor(t * 12) % 2 ? c : '▀', [90, 70, 110]))); } }); RFX.later(z, 1.6, () => { z.hatUp = false; z.float(p.x, p.y - 2, 'plop', '#e8d8a8', 0.8); G.ui.dialog([nar('The small yeti throws your hat the whole way down the street, and one of the ants throws it back.')]); }); }

  // ================================================================ the curling broom, for the cyan plate: you choose how far you slide
  I({ id: 'snowbroom', name: 'a curling broom', carried: true, color: '#e8b070', desc: 'A flat broom for sweeping in front of things that slide. If you sweep the way you\'re sliding, you go further, and if you sweep behind you, you stop. (it works by itself while you carry it)', meta: art('carried', `
         /
        /
       /
      /
   .-/--.
   |||||||`) });
  RL.plate('cyan', { gift: 'snowbroom' });
  G.on('worldframe', (z, dt) => { const g = z && z.rlCarry; if (g && g.o.sweep && !g.short && G.has('snowbroom') && (W.held.has('a') || W.held.has('arrowleft') || W.held.has('ArrowLeft') || (!W.held.size && z.player.x >= g.o.sweep)) && z.t - g.t0sweep > 0.12) { z.float(z.player.x, z.player.y - 1, 'shff', '#cfe6f4', 0.5); RL.endCarry(z); return; } if (g && g.o.sweep && g.t0sweep == null) g.t0sweep = z.t;
    const s = z && z.sliding; if (!s || !G.state || !G.has('snowbroom') || z.rlCarry) { if (z) z.broomT = 0; return; } fx.bits(z, z.player.x + s.dx * 2, z.player.y + s.dy, { n: 1, glyphs: '\'·', colors: ['#dff0ff'], speed: 8, life: 0.25 }); if (W.held.size || W.queued || s.left != null) { z.broomT = 0; return; } z.broomT = (z.broomT || 0) + dt; if (z.broomT > 0.05) { W.slideStop(z); z.float(z.player.x, z.player.y - 1, 'shff', '#cfe6f4', 0.5); } });

  // ================================================================ calling him back: see snow-boss.js
  RL.rematch({ boss: 'yeti', key: 'snow', zone: 'tw_snowcave', name: 'the alpha yeti', again: { at: 'snow_ball', how: 'Throw the big ice bomb straight up, in the middle of the yeti\'s cave.' }, drops: { armour: 'snowfur', weapon: 'snowhorn', rare: 'snowlump', oneoffs: ['snowsock', 'snowwool', 'snowsmall'] },
    rounds: { 1: { name: 'two of his horns break off at a time', setup: (e) => { e.pairs = true; } }, 2: { name: 'two of the stumps are yetis', setup: (e) => { e.stumps = true; } } } });
  S.won = (first) => {
    const L = []; if (first) { const got = ['snowmitts', 'yetifur', 'snowtrophy'], had = G.state.everHad || (G.state.everHad = {}); S.cards = got.filter((i) => !had[i]); for (const i of got) { had[i] = 1; G.give(i, 1); } L.push(['The alpha yeti takes his mitts off to shake hands with you, and then he gives you the mitts instead.', 'c-good'], ['He pushes a big square of white fur over to you with one foot. Somebody with a needle could sew that into the back of your coat.', 'c-good']); } return L;
  };

  // ================================================================ the card, trodden into his floor, and the notes
  const card = RL.card({ boss: 'yeti', torn: 'chewed', text: 'For the Alpha, Under the Mound.\n\nThere are two boxes to tick, Will and Will Not, and one blue footprint covers them both.' });
  // yours from the last blow on, but their cards wait until the others have come in and sat down (or you leave)
  S.showCards = () => { const L = S.cards || []; S.cards = null; for (const i of L) if (G.ui && G.ui.found) G.ui.found(i); };
  G.on('zone', (id) => { if (id !== 'tw_snowcave' && id !== 'tw_snowtop') S.showCards(); });
  S.card = (z) => { if (!z.find(card.id)) z.spawn(Object.assign({}, card, { x: S.hall.MID.x - 30, y: S.hall.HH - 8, solid: false, layer: 1, color: '#f0e6d0', sprite: ['.---.', '|▒▟▖|', "'v^v'"], spriteAnchor: { x: 2, y: 1 }, footprint: true, desc: 'A stiff card with a crest on it, trodden flat into the ice.', onStep() { card.onBump(); } })); };
  const N = (id, cat, title, text) => G.registerNote({ id, cat, title, text });
  N('n_snowyetis', 'creatures', 'yetis', 'Yetis run at whatever\'s on the mark, pick it up, and throw it on the way they were going. It doesn\'t hurt if I land in deep snow. If I hit one while it\'s holding me, it drops me short. They\'ll leave me alone if they can have a beetle instead.');
  G.registerNote({ id: 'n_snowalpha', cat: 'creatures', title: 'the alpha yeti', get text() { return G.state && dead() ? 'The alpha yeti sits in his hall under the mound with his mitts off and half the roof gone, and the other yetis sit round him. He was sent a card about dinner once, and he stood on it.' : 'The alpha yeti lives in the hall under the mound. He\'s so tall that I can only reach his shins from the floor, but the stumps of ice are about as high as his face.'; } });
  N('n_snowwinnie', 'people', 'Winnie Stroud', 'Winnie is ninety, and she\'s snowed in. She taught the yetis to throw straight, and she can sew. She lives in the third cottage, and the way in is down the chimney.');
  G.on('zone', (id) => { if (id === 'tw_snowcave') G.discover('n_snowalpha'); });
})();
