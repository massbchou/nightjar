// Section 5, the wood's half: the far workshop and its wall of hooks (zone tw_farshop), docs/wiki/72-works-twilight.md "As built: the workshop".
// The other end of the evening round: the room where the round lanterns were made. It stopped in the middle of an evening. You light the lantern
// that was on the bench, and from then on every place finished in the realm fills a hook on its wall, and every hook makes the round at home
// worth more (H.round: a second machine of a kind). This file also joins the two halves: it counts the lamps lit along the road.
// State, in G.far.s(): shop (it's lit), hung (hooks you've seen filled), eve (the first evening: 'due', 'out', 'done').
// On h, for the rules, which never look at the realm themselves: hooks, along, hookMore (the one Junior pays with), flags.farshop. Logs: '[farshop]'.
(function () {
  const W = G.world, H = window.HALL_CORE, T = window.HALL_TUNING, RL = G.realm, S = G.sky, fx = W.fx, TWL = G.twilight, hs = () => (G.state && G.state.hall) || null, far = () => G.far.s();
  const say = (...a) => console.log('[farshop]', ...a), NB = '\u00a0', GOLD = '#ffd27a', COLD = '#5a5468', FS = G.farshop = {};

  G.ABILITIES.beetlestring = 'a beetle sits on whatever you hit last and lights it up (js/content/works-farshop.js; a string of beetles)';

  // ---------------------------------------------------------------- the hooks, and what they're worth at home
  // [name on the wall, the boss whose place it is, the flag on h that fills it instead, the place's key]. The first is the works' own. A name can
  // be read once you've been there. A new area of the realm adds a line
  const HOOKS = FS.HOOKS = [['THE WORKS'], ['THE LICH', 'lich', 0, 'lich'], ['THE HOLD', 'knights', 0, 'hold'], ['THE TOWER', 'urghast', 0, 'tower'], ['LABYRINTH', 'minotaur', 0, 'laby'], ['THE FIRE', 'hydra', 0, 'fire'], ['THE SNOW', 'yeti', 0, 'snow'], ['THE ICE', 'queen', 0, 'ice'], ['HIGHLANDS', 'giant', 0, 'high'], ['THE CLOCK', 'dragon', 0, 'dragon'], ['CORKS', null, 'hookMore']];
  const legible = FS.legible = (k) => { const [, boss, , key] = HOOKS[k]; return !boss || RL.dead(boss) || RL.been(key); };
  const filled = FS.filled = () => { const h = hs(); if (!h || !far().shop) return []; return HOOKS.map((q, k) => k).filter((k) => { const [, boss, own] = HOOKS[k]; return own ? !!h[own] : !boss || RL.dead(boss); }); };
  // lamps lit past the ring: every post of the evening round in the glade and the realm, the lamps on the crossing (ROUND.far of them at most, so
  // that nobody hangs forty for the money), and once there's a road, every beetle that walked it to the end
  // counted from what's saved, and not from the zones' own lists: the hedge maze puts its posts out itself, and reading a big zone's list draws its map.
  // The four on the crossing light for nothing as the round goes by, so they don't count
  const posts = FS.posts = () => { let n = 0; const M = G.state.zoneMemory || {}; for (const id in M) { const r = id !== 'tw_far' && (M[id].data || {}).round; if (r) for (const k in r) if (r[k]) n++; } return n; };
  const road = FS.road = () => { const f = far(); return Math.min(T.ROUND.far, (f.lamps || []).length) + (f.road ? f.up || 0 : 0); };
  const count = FS.count = () => { const h = hs(); if (!h) return; const a = posts() + road(), k = filled().length, was = [h.along || 0, h.hooks || 0]; h.along = a; h.hooks = k; if (was[0] !== a || was[1] !== k) { say('along the road', a, 'hooks', k); if (h.walk) changed(was, h); } };
  const pc = (n) => '+' + Math.round(n * 100) + '% light';
  function changed(was, h) {
    const z = W.zone; if (!z || !z.player) return; const up = h.along - was[0];
    if (up > 0 && up < 5 && /^tw/.test(z.id)) z.float(z.player.x, z.player.y - 2, pc(up * T.ROUND.lamp) + ' at the works', GOLD, 2.2);
    if (h.hooks > was[1] && was[1] > 0 && z.id !== 'tw_farshop') W.log('Another hook will be filled in the far workshop now.', 'c-acc');
  }
  // the two rows on the round's board
  FS.rows = () => { const f = far(), a = posts(), b = road(), n = (f.lamps || []).length; return [].concat(b ? [['the crossing: ' + n + (n === 1 ? ' lamp' : ' lamps') + (f.road ? ', ' + (f.up || 0) + ' beetles' : ''), pc0(b), 'good']] : [], a ? [['lantern posts lit past the ring: ' + a, pc0(a), 'good']] : []); };
  const pc0 = (n) => '+' + Math.round(T.ROUND.lamp * n * 100) + '%';
  G.on('farRoad', (up) => { const n = road(); count(); W.log((up === 12 ? 'All twelve' : up) + ' at the top and ' + (far().lamps.length) + ' lamps on the way: ' + pc(n * T.ROUND.lamp) + ' at the works.', 'c-good'); });
  // A road that was made in a hurry gets better by itself: every evening one more beetle finds its way to the end of it, and then one more lamp is
  // hung where it's darkest. So being careless costs evenings, and nothing for good
  FS.mend = () => {
    const f = far(); if (!f.road || (W.zone && W.zone.id === 'tw_far')) return null; if (f.up < 12) { f.up++; count(); return 'up'; }
    if (f.lamps.length >= T.ROUND.far) return null; let best = null, bd = 14; for (const q of G.far.road()) { let d = 1e9; for (const l of f.lamps) d = Math.min(d, Math.hypot(l[0] - q[0], (l[1] - q[1]) * 1.86)); if (d > bd) { bd = d; best = q; } }
    if (!best) return null; f.lamps.splice(f.lamps.length - 1, 0, [Math.round(best[0]), Math.round(best[1])]); count(); return 'lamp';   // not last in the list: the last one is where the line stopped
  };
  G.on('roundOut', () => { const what = FS.mend(); if (!what) return; say('the round mends its road:', what); W.log(what === 'up' ? 'One of the beetles that sat down on the crossing has gone over with the round tonight.' : 'The round has hung another lamp on the crossing.', 'c-acc'); });
  // for Oswin, who says something different once the board is up and once the workshop is lit: nothing outside the works' files reads its state
  const tell = () => { if (hs().walk && !G.flag('worksRound')) G.setFlag('worksRound'); if (far().shop && !G.flag('worksFar')) G.setFlag('worksFar'); };
  let at = -9; G.on('tick', () => { if (!hs()) return; const t = G.state.playTime; if (t < at || t - at >= 2) { at = t; count(); tell(); } }); G.on('load', () => { at = -9; });

  // ---------------------------------------------------------------- the room
  const ZW = 86, ZH = 27, FLOOR = 11, DOOR = 17, HX = (k) => 24 + 10 * (k % 6), HY = (k) => (k < 6 ? 3 : 7), B = { x: 44, y: 21 };
  const map = []; for (let y = 0; y < ZH; y++) { let r = ''; for (let x = 0; x < ZW; x++) { const side = x === 0 || x === ZW - 1, gap = x === 0 && y >= DOOR && y < DOOR + 3; r += gap ? '.' : side || y === 0 || y === ZH - 1 ? '#' : y < FLOOR - 1 ? (x >= 4 && x <= 17 && y >= 2 && y <= 7 ? (x === 4 || x === 17 || y === 2 || y === 7 || x === 10 || x === 11 ? 'f' : 'g') : 'w') : y === FLOOR - 1 ? 's' : ','.repeat(fx.hash(x, y, 8) > 0.93 ? 1 : 0) || '.'; } map.push(r); }
  const lit = () => !!far().shop, shown = (z, k) => { const s = z._show; if (!filled().includes(k)) return false; return !s || !s.L.includes(k) || z.t - s.at > s.wait + 0.55 * s.L.indexOf(k); };
  const thing = (o) => Object.assign({ kind: 'thing', solid: true, footprint: true, glyph: '=', color: '#a08468' }, o);
  const BENCH = (top) => [top.padEnd(14), '╒════════════╕', '│            │'], wood = (own) => (c) => own[c] || (/[═╒╕│]/.test(c) ? '#9a7c5c' : '#c8b490');
  const bench = (id, x, y, top, name, desc, own) => thing({ id, x, y: y - 1, glyph: '═', sprite: BENCH(top), spriteAnchor: { x: 6, y: 1 }, spriteColor: wood(own || {}), name, desc, verb: null });

  // the lantern on the last bench. It's the only thing in the room anybody left unfinished, and a wick here only takes from a gloaming beetle
  function lantern(e, z) {
    if (lit()) return W.log('The lantern burns by itself now, and the beetles look up at it as they go past.', 'muted');
    G.ui.dialog([{ who: 'a round lantern', text: 'A finished round lantern, with a new wick that has never been lit. There\'s a cup beside it, standing on a brass plate that says W. HALE, FINISHING.\n\nA beetle has followed you in. It climbs up the leg of the bench and sits down next to the wick.' }],
      [{ label: 'hold the wick for it', cls: 'ffbtn', fn: () => light(z) }, { label: 'not yet', fn() {} }]);
  }
  function light(z) {
    const f = far(), h = hs(); if (f.shop) return; f.shop = true; f.eve = 'due'; h.flags = h.flags || {}; h.flags.farshop = true; count(); f.hung = filled(); G.save(); say('lit, with', f.hung.length, 'hooks');
    if (G.ui.holdFinds) G.ui.holdFinds(9000); z._show = { at: z.t, wait: 4, L: f.hung.slice() }; dress(z); G.discover('n_farshop');
    W.log('The wick catches, and the light climbs up the wall.', 'c-ff');
  }
  const first = (z) => !!z._show && z._show.wait > 1;
  // every hook, every frame it changes: cold, or with a lamp on it
  function dress(z) {
    const s0 = first(z) ? z.t - z._show.at : 99, up = Math.max(0, Math.min(1, (s0 - 1.1) / 1.6)); z.ambient = lit() ? 0.42 + 0.38 * up : 0.42;   // the first time, nothing's lit until the beetle gets there
    for (let k = 0; k < HOOKS.length; k++) {
      const e = z.find('hook' + k); if (!e) continue; const on = shown(z, k); if (e._on === on) continue; const fresh = e._on === false; e._on = on;
      e.sprite = on ? [' ╷ ', '(☼)'] : [' ╷ ', ' ╰ ']; e.color = on ? GOLD : COLD; e._rgb = W.rgb(e.color); e.spriteColor = on ? (c) => (c === '☼' ? '#fff4d0' : c === '╷' ? '#a08468' : GOLD) : () => COLD; e.light = on ? W.prepLight({ radius: 7, color: '#ffc880', intensity: 0.8, flicker: 0.05 }) : null;
      e.desc = on ? 'A round lantern, on the hook marked ' + HOOKS[k][0] + '.' : legible(k) ? 'An empty hook, marked ' + HOOKS[k][0] + '.' : 'An empty hook, with a name painted over it that\'s too faded to read.'; if (on && fresh && z._show) z.float(HX(k), HY(k), '+' + Math.round((k ? T.ROUND.hook : T.ROUND.first) * 100) + '%', GOLD, 2.4); z.invalidate();
    }
    const l = z.find('fs_lantern'), b = lit() && s0 > 1.1; if (l && l._on !== b) { l._on = b; l.color = b ? '#fff0c0' : '#8a8494'; l._rgb = W.rgb(l.color); l.spriteColor = b ? (c) => (c === 'o' ? '#fff8e0' : GOLD) : () => '#8a8494'; l.light = b ? W.prepLight({ radius: 16, color: '#ffc880', intensity: 1.1, flicker: 0.06 }) : null; z.invalidate(); }
    const s = z.find('fs_stove'); if (s && s._on !== b) { s._on = b; s.light = b ? W.prepLight({ radius: 7, color: '#ff9a50', intensity: 0.8, flicker: 0.2 }) : null; z.invalidate(); }
  }
  function wall() {
    const h = hs(), F = filled(), r = h.walk ? H.round(h) : null, each = H.second(h, F.length), one = r && r.twice && F.length < HOOKS.length ? H.flow(h).light * T.ROUND.hook * r.twice / H.roundWorth(r, h) : 0;
    G.ui.sheet('the wall of hooks', F.length + ' of ' + HOOKS.length + ' lit', [['a second machine of a kind on the round', pc(each), F.length ? 'good' : 'dim']].concat(r ? [['kinds it calls on twice', r.twice + ' of ' + H.KINDS.length, r.twice ? '' : 'dim']] : [], one ? [['one more hook', '+' + G.fmt(one) + ' light a minute', 'good']] : []), [{ label: 'step back', row: {}, fn() {} }]);
  }
  function stove(e, z) {
    if (!lit()) return W.logOnce('farshop:cold', 'There\'s water in the kettle, but the fire under it went out a long time ago.', 'muted');
    if (G.state.hp >= G.stats().maxHp) return W.logOnce('farshop:tea', 'The kettle\'s on, but you feel fine without any tea.', 'muted'); G.heal(G.stats().maxHp); W.log('You have a cup of hot tea and a biscuit, and feel completely better.', 'c-good');
  }
  const EXIT = [0, 1, 2].map((k) => ({ kind: 'exit', id: 'fs_out' + k, x: 0, y: DOOR + k, to: 'tw_farhill', at: 'shop', glyph: '<', color: '#9a9ac0', name: 'the door' }));
  G.registerZone(Object.assign({}, TWL.LIGHT, {
    id: 'tw_farshop', name: 'the far workshop', scale: 2, map, ambient: 0.42, spawn: { x: 4, y: DOOR + 1 }, entries: { door: { x: 3, y: DOOR + 1 } }, respawn: { x: 4, y: DOOR + 1 },
    legend: {
      '#': { tile: '#', name: 'the wall', glyph: '█', color: ['#4a3c40', '#46383c'], bg: ['#3a2e34'], desc: 'Thick stone, to keep the weather out and the light in.' },
      w: { tile: '#', opaque: false, name: 'the wall', glyphs: ('│' + NB.repeat(4) + '│' + NB.repeat(3)), color: ['#4a3a3e'], bg: ['#33272e', '#30252b'], desc: 'Boards, gone dark with lamp smoke.' },
      s: { tile: '#', opaque: false, name: 'the wall', glyph: '▄', color: ['#5a4844', '#544440'], bg: ['#33272e'], desc: 'Boards, gone dark with lamp smoke.' },
      f: { tile: '#', opaque: false, name: 'the window', glyph: '▒', color: ['#8a6c54'], bg: ['#5a4640'], desc: 'A wide window, looking back the way you came.' },
      g: { tile: '#', opaque: false, name: 'the window', glyph: NB, color: '#6a5a8a', bg: ['#4a3a62', '#4e3c60', '#463a60'], desc: 'You can see down the hill, and over all of the low ground, to the edge of the wood.' },
      '.': { tile: '.', name: 'floorboards', glyphs: NB.repeat(4) + '─' + NB.repeat(5), color: ['#5c4a44'], bg: ['#3e3234', '#3b3032'], desc: 'Floorboards, with a path worn in them no wider than your hand.' },
      ',': { tile: '.', name: 'floorboards', glyph: '·', color: ['#8a7458'], bg: ['#3e3234'], desc: 'A brass filing, trodden into the floor.' },
    },
    entities: EXIT.concat(HOOKS.map((q, k) => ({ kind: 'thing', id: 'hook' + k, x: HX(k), y: HY(k), glyph: '╰', color: COLD, solid: false, verb: null, name: 'a hook', sprite: [' ╷ ', ' ╰ '], spriteAnchor: { x: 1, y: 1 }, spriteAlways: true, desc: '' })), [
      thing({ id: 'fs_plate', x: 53, y: FLOOR - 1, glyph: '▬', sprite: ['▐▬▬▬▬▌'], spriteAnchor: { x: 3, y: 0 }, spriteColor: () => '#d8a850', color: '#d8a850', name: 'the brass plate under the hooks', verb: 'read', desc: 'A brass plate: ONE FOR EACH PLACE THE ROUND GOES.', onBump: () => wall() }),
      bench('fs_wicks', 31, 15, '  ;;;;;  ╓╖  ', 'the wick bench', 'A bench with a brass plate that says WICKS. They\'re laid out in order of thickness, and the last one is still in the vice.', { ';': '#8aa8ff' }),
      bench('fs_glass', 50, 15, '  o O o ( ) o', 'the glass bench', 'A bench covered in round glasses, packed in straw. The plate says GLASS, and they come in six sizes, down to one that would sit on your thumbnail.', { o: '#9adcf0', O: '#9adcf0', '(': '#9adcf0', ')': '#9adcf0' }),
      bench('fs_feet', 69, 15, '  ,,,, ┴ ,,,,', 'the brass bench', 'The plate on this bench says FEET. There are two boxes of tiny brass ones, one marked L and one marked R.', { ',': '#e0b860', '┴': '#8a8a96' }),
      thing({ id: 'fs_bench4', x: B.x + 2, y: B.y, glyph: '═', sprite: ['╒══════════════════╕', '│                  │'], spriteAnchor: { x: 9, y: 0 }, spriteColor: () => '#9a7c5c', name: 'the last bench', verb: () => (lit() ? 'look at' : 'pick up the lantern'), onBump: lantern, desc: 'The last bench, with a plate that says FINISHING. The stool has been pushed back and there\'s no coat on the hook.' }),
      thing({ id: 'fs_lantern', x: B.x - 1, y: B.y - 1, glyph: '┘', sprite: [' ╭─╮ ', ' (o) ', ' ┘ └ '], spriteAnchor: { x: 1, y: 2 }, spriteAlways: true, color: '#8a8494', name: 'a round lantern', verb: () => (lit() ? 'look at' : 'pick up'), desc: () => (lit() ? 'The first lantern to be finished here since the round stopped.' : 'A round lantern that\'s all ready to go, but has never been lit.'), onBump: lantern }),
      thing({ id: 'fs_cup', x: B.x + 6, y: B.y - 1, glyph: 'u', color: '#d8d0c0', name: 'a cup', verb: null, solid: false, desc: 'A cup with an E on it, which doesn\'t match the others.' }),
      thing({ id: 'fs_stove', x: 10, y: 13, glyph: '▓', sprite: ['    ║ ', '  _ ║ ', '▗(_)╨▖', '▐▒▒▒▒▌'], spriteAnchor: { x: 3, y: 3 }, spriteColor: (c) => (c === '▒' ? (lit() ? '#ff9a50' : '#3a3438') : /[()_]/.test(c) ? '#b8c0c8' : '#7a7480'), name: 'a stove with a kettle on it', verb: () => (lit() ? 'have some tea' : 'look at'), desc: () => (lit() ? 'A stove with a kettle on it, just coming to the boil.' : 'A cold stove with a full kettle on it. There are seven cups beside it, and six of them have a spoon in.'), onBump: stove }),
      { kind: 'thing', id: 'fs_dusk', x: 11, y: FLOOR, glyph: ' ', solid: false, verb: null, name: 'the light from the window', desc: 'The last of the daylight, on the floor.', light: { radius: 12, color: '#9a7cd0', intensity: 0.75, flicker: 0 } },
    ]),
    onEnter(z) {
      const f = far(); z._show = null; for (const e of z.entities) delete e._on; count();
      const now = filled(), fresh = now.filter((k) => !(f.hung || []).includes(k)); if (fresh.length) { z._show = { at: z.t, wait: 0.9, L: fresh }; f.hung = now; G.save(); say('new on the wall:', fresh.map((k) => HOOKS[k][0]).join(', ')); }
      dress(z); picture(z);
      if (!lit()) W.logOnce('farshop:in', 'The workshop is one long room, with the parts of lanterns still out on the benches, as if everybody had got up at once in the middle of their work.', 'c-acc');
    },
    onFrame(z) { dress(z); if (z._show && z.t - z._show.at > z._show.wait + 0.55 * z._show.L.length + 1.5) { const was = first(z); z._show = null; if (was) W.log('The round can come all the way out here again. From tonight it will call on two of the same kind of machine at the works.', 'c-ff'); } },
  }));

  // what's drawn by hand: the names over the hooks, the road in the window, the beetle that lights the wick, and after that the round coming in
  const IN = [[1, DOOR + 1], [20, DOOR + 1], [22, 12], [ZW - 4, 12], [ZW - 4, 18], [58, 18], [40, 18], [22, 24], [1, DOOR + 2]];
  const along = (() => { const A = [0]; for (let k = 1; k < IN.length; k++) A.push(A[k - 1] + Math.hypot(IN[k][0] - IN[k - 1][0], (IN[k][1] - IN[k - 1][1]) * 1.8)); return { len: A[A.length - 1], at(d) { let k = 1; while (k < IN.length - 1 && A[k] < d) k++; const f = (d - A[k - 1]) / (A[k] - A[k - 1]); return [IN[k - 1][0] + (IN[k][0] - IN[k - 1][0]) * f, IN[k - 1][1] + (IN[k][1] - IN[k - 1][1]) * f]; } }; })();
  function picture(z) {
    fx.clear(z);
    fx.add(z, { life: 1e9, layer: 'ground', draw(pen, t) {
      HOOKS.forEach(([n], k) => { const on = shown(z, k), x0 = HX(k) - Math.floor(n.length / 2); const read = legible(k); [...n].forEach((c, i) => { if (c !== ' ' && (read || fx.hash(i, k, 5) > 0.35)) pen.put(x0 + i, HY(k) + 1, read ? c : "·.'"[Math.floor(fx.hash(k, i, 9) * 3)], on ? [232, 196, 130] : read ? [150, 138, 156] : [104, 94, 112]); }); });
      const L = 9; for (let k = 0; k < L; k++) { const x = 5 + k * 1.35 + (k > 3 ? 1.4 : 0), y = 6 - Math.round(k * 0.35 + 0.6 * Math.sin(k * 1.1)); if (x > 9.6 && x < 11.6) continue; const q = first(z) ? (z.t - z._show.at - 2.5 - k * 0.13) : 9; if (q > 0 && q < 0.7) { for (let i = -2; i <= 2; i++) pen.glow(Math.round(x) + i, Math.max(3, y), [255, 220, 150], 0.6 * (1 - q / 0.7) * (1 - Math.abs(i) / 3)); pen.put(Math.round(x), Math.max(3, y), '*', [255, 246, 214]); continue; } pen.put(Math.round(x), Math.max(3, y), '·', fx.hash(k, fx.beat(t, 1.5), 3) > 0.15 ? [255, 210, 130] : [190, 150, 110]); }
      if (first(z)) { const s = z.t - z._show.at; if (s < 1.1) { const f = s / 1.1; pen.put(Math.round(B.x + 6 - 6 * f), B.y - 1, '•', [138, 176, 255]); } else if (s < 2.6) { const r = (s - 1.1) * 46; for (let y = 1; y < ZH - 1; y++) for (let x = 1; x < ZW - 1; x++) { const d = Math.hypot(x - B.x, (y - B.y + 2) * 1.9), w = 1 - Math.abs(d - r) / 9; if (w > 0) pen.glow(x, y, [255, 214, 140], 0.55 * w * (1 - (s - 1.1) / 1.5)); } } }
      if (!lit() || z._show) return; for (let n = 0; n < 5; n++) { const d = (t * 7 + n * along.len / 5) % along.len, [x, y] = along.at(d); if (d < along.len * 0.62) G.round.lamp(pen, x, y, t, n, 5, y < 14); else for (let i = -2; i <= 2; i++) pen.put(Math.round(x) + i, Math.round(y), fx.hash(i, n, fx.beat(t, 7)) < 0.5 ? '.' : ':', i & 1 ? [138, 176, 255] : [232, 144, 200]); }
    } });
  }

  // ---------------------------------------------------------------- the first evening: the next time you're home, every light in the valley goes down but the round's
  const HOME = ['village', 'meadow', 'works'];
  G.on('zone', (id) => {
    const h = hs(); if (!h || !h.far || h.far.eve !== 'due' || !h.walk || !HOME.includes(id) || !S.on() || (G.round.t() !== null && G.round.t() < G.round.secs())) return; h.far.eve = 'out';   // a round that's out finishes first
    S.set(18.05, 'the first evening'); h.far.own = !!h.quiet; /* a night you'd uncorked yourself stays till you cork it */ if (!h.far.own) G.quiet.start('the first evening'); G.round.go(); h.roundOut = true; G.save(); say('the first evening, in', id);
    W.log(id === 'works' ? 'It\'s six o\'clock. Every lamp in the valley goes down, and twelve of yours get up off the shelf.' : 'It\'s six o\'clock. Every lamp in the valley goes down at once, and the door of the works opens. Twelve lamps come out tonight.', 'c-ff');
  });
  G.on('tick', () => {
    const h = hs(); if (!h || !h.far || h.far.eve !== 'out') return; const t = G.round.t();
    if (h.quiet && t !== null && t < G.round.secs()) return; if (h.quiet && !h.far.own) { G.quiet.stop('round'); if (S.hour() < S.SUNSET_TO) S.set(S.SUNSET_TO, 'the end of the first evening'); } /* the lamps come back on at night, and not in daylight */ h.far.eve = 'done'; G.save(); say('the first evening is over');
  });

  G.on('zone', (id) => { if (id === 'works' && hs() && far().eve === 'done') W.logOnce('farshop:seven', 'There\'s a new line on the round board. Under BACK it says "Seven", in new ink.', 'c-acc'); });

  // ---------------------------------------------------------------- Thole and Junior order from the works, and what Thole pays with
  Object.assign(G.trade.WHO, {
    thole: { who: 'Barnaby Thole', text: 'I hear the works is taking orders. I\'d like a lamp for every step of the log, please, and enough night to see them by. I did ask once before, but the answer sounded like a snake.', pays: 'a string of beetles, to wear' },
    corks: { who: 'Junior', text: 'My father supplied the corks for the workshop on the hill, and they gave him a hook there, which is still ours. I\'d like lamps for it, please, and glass, which has to be sent upright.', pays: 'one more hook, on the wall of the far workshop' },
  });
  Object.assign(G.trade.PAID, {
    string: 'Thole says they volunteered. They hold on to each other\'s feet, and it goes round your neck twice. One of them will get off and sit on whatever you hit.',
    hook: 'Junior has sent a label with the money. It says CORKS, and he\'d like it put up straight.',
  });
  G.on('worksOrder', (id) => { if (id === 'thole' && !G.has('farstring')) G.give('farstring'); if (id === 'corks') count(); });
  G.registerItem({ id: 'farstring', name: 'a string of beetles', slot: 'charm', stats: { hp: 60, light: 1 }, ability: 'beetlestring', color: '#8ab0ff', does: 'a beetle sits on whatever you hit last and lights it up for ten seconds, wherever it goes', desc: 'Nine gloaming beetles holding on to each other\'s feet. They change places when they think you aren\'t looking.' });
  let sat = null; const PARKED = ['light', '_lit', '_siltLight', '_airLight'];   // where a creature's light is put by while it's out: the quiet hour, the pike in its silt, Old Gulp in the air
  const off = () => { if (!sat) return; const e = sat.e; for (const k of PARKED) if (e[k] === sat.light) e[k] = sat.was; if (W.zone) W.zone.invalidate(); sat = null; };
  G.on('meleeHit', (info) => {
    if (!G.hasAbility('beetlestring')) return; const e = info.e, z = info.z; if (sat && sat.e === e) { sat.till = z.t + 10; return; } off();
    const s = sat = { e, z, till: z.t + 10, was: e.light || null, light: W.prepLight({ radius: 5 * z.scale / 2, color: '#a8b8ff', intensity: 0.9, flicker: 0.1 }) }; e.light = s.light; z.invalidate();
    fx.add(z, { life: 1e9, layer: 'air', until: () => sat !== s, draw(pen, t) { if (e.dead || z.t > s.till) return off(); pen.put(Math.round(e.x), Math.round(e.y) - 1 - (e.spriteAnchor && e.sprite ? e.spriteAnchor.y : 0), '•', fx.beat(t, 4) & 1 ? [138, 176, 255] : [232, 144, 200]); } });
  });
  G.on('zone', off); G.on('tick', () => { if (sat && sat.z.t > sat.till) off(); });

  G.registerNote({ id: 'n_farshop', cat: 'places', title: 'the far workshop', text: 'At the top of the hill past the wood. The round lanterns were made here, and this is where the evening round was going.\n\nThere\'s a hook on the wall for each place in the realm, and each one is filled when I\'ve finished with that place. For every hook that\'s filled, the round is worth more at home, as long as it can call on **two** of the same kind of machine.' });
})();
