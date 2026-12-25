// WAKING THE MAZE: what you go back into the hedge maze for. docs/wiki/47-long-log.md section 1; numbers REALM_TUNING.WILD.
// In the chamber three hollows burn on the stone snake, one for each bowl. Put your hand in one and that part of the maze
// comes back to life for this visit, with wild shoots standing in its far end and silk in its nests. What you cut is a
// bundle on your back, and it isn't yours until you have walked it out: to the porch, or back to the chamber. Die or go off
// by the map and it lies where you stood, once.
// Saved in zoneData('tw_maze'): bundle {twcutting, twsilk, x, y} on you; left {..., x, y} lying about; wakings (a count: the
// repeat wants use it).
(function () {
  const W = G.world, WT = window.REALM_TUNING.WILD, Z = window.TWILIGHT_MAZE, TWL = G.twilight, RFX = TWL.rfx, L = TWL.life, fx = W.fx, OX = 16, AS = W.CELL_ASPECT;
  const CH = { x: Z.CHAMBER.x + OX, y: Z.CHAMBER.y, r: Z.CHAMBER.r }, MATS = ['twcutting', 'twsilk'], GREEN = '#a8f070';
  const NAMES = { b: 'the walks and the rings', n: 'the webs', s: 'the clipped lawns' }, SHAPE = { b: 'three rings, one inside the other', n: 'a spider', s: 'a dog, sitting' };
  const safe = (p) => p.x < OX || Math.hypot(p.x - CH.x, (p.y - CH.y) * 1.8) < CH.r || (Math.abs(p.x - TWL.MAZE.knotDoor.x) < 4 && p.y < 5);
  const count = (b) => (b ? MATS.reduce((a, k) => a + (b[k] || 0), 0) : 0);

  G.registerItem({ id: 'twcutting', name: 'a cutting', plural: 'cuttings', color: GREEN, meta: { cat: 'ingredients', art: '\n   \\|/\n  --*--\n   /|\n    |\n   _|_' }, desc: 'A wild shoot out of the hedge maze. It has gone on growing since you cut it.' });
  G.registerItem({ id: 'twsilk', name: 'a skein of hedge silk', plural: 'skeins of hedge silk', color: '#d8e0f0', meta: { cat: 'ingredients', art: '\n   .--.\n  /=~=~\\\n |~=~=~=|\n  \\=~=~/\n   \'--\'~~.' }, desc: 'Silk off a nest in the hedge maze, wound up. It\'s green if you hold it one way.' });

  // ---------------------------------------------------------------- the hollows
  G.registerEntityKind('twhollow', { layer: 2, remember: true, verb: () => 'put your hand in it', defaults: { solid: true, glyph: '●', color: '#ffd27a', name: 'a burning hollow', light: { radius: 3, color: '#ffc880', intensity: 0.9, flicker: 0.15 } },
    init(e) { e.sprite = ['~(*)~']; e.spriteAnchor = { x: 2, y: 0 }; e.footprint = true; e.spriteColor = (c) => (c === '~' ? '#8a8498' : null); },
    descExtra: (e) => 'One of the three hollows on the stone snake\'s back. ' + SHAPE[e.ward][0].toUpperCase() + SHAPE[e.ward].slice(1) + ' cut under it.',
    onBump(e, z) {
      if (z.awake === e.ward) { W.logOnce('hollow:' + e.ward + ':on', 'The hollow is dark, and cold enough to hurt.', 'muted'); return; }
      G.ui.dialog([{ who: '', text: 'The fire in the hollow leans away from your hand. There\'s ' + SHAPE[e.ward] + ' cut in the stone under it.' }], [{ label: 'put your hand in it', fn: () => wake(z, e) }, { label: 'leave it', esc: true, fn: () => {} }]);
    } });
  const dark = (e, on) => { e.color = on ? '#4a4858' : '#ffd27a'; e._rgb = W.rgb(e.color); e.sprite = on ? ['~( )~'] : ['~(*)~']; e.light = on ? null : W.prepLight({ radius: 3, color: '#ffc880', intensity: 0.9, flicker: 0.15 }); W.zone.invalidate(); };
  function sleep(z) { for (const e of z.wild || []) if (!e.dead && z.entities.includes(e)) z.remove(e); for (const e of z.entities.slice()) if (e.kind === 'twshoot' || (e.enemy === 'twling' && e.nest !== 'brood')) z.remove(e); z.wild = []; const h = z.awake && z.find('tw_hollow_' + z.awake); if (h) dark(h, false); z.awake = null; }
  function wake(z, e) {
    const k = e.ward, m = TWL.mazeNow(), was = z.awake; sleep(z); z.awake = k; z.data.wakings = (z.data.wakings || 0) + 1; dark(e, true);
    z.wild = TWL.mazeWake(z, m, OX, k, { spiders: WT.moreSpiders[k], hounds: WT.moreHounds[k], silk: WT.silk, broodSilk: WT.broodSilk }); const n = shoots(z, m, k);
    fx.wave(z, e.x, e.y, { r: 60, t: 1.2, glyphs: '·\'"', color: GREEN, thick: 4 }); fx.shake(z, 2, 0.4); G.discover('n_twwild');
    W.log((was ? 'One part of the maze goes quiet again, and another ' : 'The fire goes up your sleeve and out along the hedge, and part of the maze ') + 'starts to rustle. It\'s coming from ' + NAMES[k] + ', ' + whereTo(z, m, k) + '.', 'c-acc'); console.log('[wild] woken', k, 'with', n, 'shoots,', z.wild.length, 'creatures; waking', z.data.wakings);
  }
  // which way that is from the stone snake
  function whereTo(z, m, k) {
    const L0 = m.nodes.filter((q) => (q.ward === 'w' ? 'b' : q.ward) === k), dx = L0.reduce((a, q) => a + q.x + OX, 0) / L0.length - CH.x, dy = (L0.reduce((a, q) => a + q.y, 0) / L0.length - CH.y) * 2, ns = dy < 0 ? 'north' : 'south', ew = dx < 0 ? 'west' : 'east', r = Math.abs(dx) / (Math.abs(dy) || 1);
    return 'off to the ' + (r > 2.4 ? ew : r < 0.42 ? ns : ns + '-' + ew);
  }
  // how far every cell is on foot from `from`
  function walks(z, from) { const d = new Int32Array(z.w * z.h).fill(-1), q = [from.y * z.w + from.x]; d[q[0]] = 0; for (const k of q) { const x = k % z.w, y = (k - x) / z.w; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (y + b) * z.w + x + a; if (d[n] < 0 && z.inside(x + a, y + b) && !z.tileSolid(x + a, y + b)) { d[n] = d[k] + 1; q.push(n); } } } return d; }
  function shoots(z, m, k) {
    const a = walks(z, TWL.MAZE.arrive), b = walks(z, { x: CH.x, y: CH.y }), at = (q) => { const i = q.y * z.w + q.x + OX; return a[i] < 0 ? -1 : Math.min(a[i], b[i]); };
    const L0 = m.nodes.filter((q) => (q.ward === 'w' ? 'b' : q.ward) === k && !q.lawn && at(q) >= 0), top = Math.max(...L0.map(at)), out = [], sd = (p, q) => Math.hypot(p.x - q.x, (p.y - q.y) * AS);
    const list = L0.filter((q) => at(q) >= top * WT.from).sort(() => Math.random() - 0.5); let want = WT.shoots[k]; if (G.flag('twBedding')) want += z.entities.filter((e) => e.kind === 'twround' && e.isLit && L0.some((q) => sd({ x: q.x + OX, y: q.y }, e) < 14)).length * WT.posts;
    for (let gap = WT.apart; out.length < want && gap > 6; gap -= 5) for (const q of list) if (out.length < want && !out.includes(q) && out.every((o) => sd(o, q) >= gap)) out.push(q);
    out.forEach((q, i) => z.spawn({ kind: 'twshoot', id: 'tw_shoot' + i, x: q.x + OX, y: q.y })); return out.length;
  }

  // ---------------------------------------------------------------- shoots, silk, and the bundle
  G.registerEntityKind('twshoot', { layer: 2, verb: () => (G.has('twshears') ? 'cut it' : null), defaults: { solid: false, glyph: '♣', color: GREEN, name: 'a wild shoot', desc: 'A shoot as tall as you are, much greener than the hedge behind it.', light: { radius: 8, color: GREEN, intensity: 1.1, flicker: 0.5 } },   // a green glow round the corner: you see it before you see the shoot
    init(e) { e.tw = Math.random() * 3; }, onTick(e, dt, z) { const p = z.player; if (!e.cut && G.has('twshears') && Math.abs(p.x - e.x) <= 1 && (p.y === e.y || p.y === e.y - 1)) { e.cut = true; RFX.later(z, 0, () => { if (z.entities.includes(e)) snip(e, z); }); return; }   /* any part of it you can see is part of it */ e.tw += dt; const f = Math.floor(e.tw * 2) % 3; if (f !== e.f) { e.f = f; e.sprite = [['\\|/', ' Y '], ['.|,', ' Y '], ['\\|,', ' Y ']][f]; e.spriteAnchor = { x: 1, y: 1 }; } },
    onStep(e, z) { if (!e.cut) snip(e, z); } });
  function snip(e, z) {
      if (!G.has('twshears')) { W.logOnce('shoot', 'It bends flat and springs up again behind you.', 'muted'); return; } z.remove(e); if (G.buff('kin')) G.removeBuff('kin');
      fx.bits(z, e.x, e.y, { n: 18, glyphs: ',;\'*', colors: [GREEN, '#e0ffb0'], speed: 22, life: 0.7, up: 6 }); add(z, 'twcutting', WT.each[z.awake] || 1); const n = TWL.mazeStir(z, e, WT.hear, WT.hearMost[z.awake] || 2);
      W.log(n ? 'The shears snap shut, and something heard them.' : 'The shears snap shut, and nothing stirs.', n ? 'c-bad' : 'c-good');
  }
  function add(z, id, n) {
    const b = z.data.bundle = z.data.bundle || {}; b[id] = (b[id] || 0) + n; const p = z.player; b.x = p.x; b.y = p.y;   /* always somewhere: what kills you may land in this same frame */ z.float(p.x, p.y - 1, '+' + n + ' ' + (id === 'twsilk' ? 'silk' : n > 1 ? 'cuttings' : 'cutting'), id === 'twsilk' ? '#d8e0f0' : GREEN, 1.1); drawBundle(z);
    if (!z.data.bundleTold) { z.data.bundleTold = true; W.log('You tie it on your back. It\'s loose, and it catches on everything.', 'muted'); } console.log('[wild] bundle', JSON.stringify(b));
  }
  function drawBundle(z) {   // it is on your back, and it grows
    if (z.bundleFx) return; z.bundleFx = true; fx.add(z, { life: 1e9, layer: 'air', still: true, until: () => { if (count(z.data.bundle)) return false; z.bundleFx = false; return true; }, draw(pen) { const p = z.player, b = z.data.bundle, n = Math.min(4, Math.ceil((b.twcutting || 0) / 2)), g = W.rgb(GREEN); for (let i = 0; i < n; i++) { pen.put(p.x - 1 - (i >> 1), p.y - (i & 1), '♣', g); pen.glow(p.x - 1, p.y, g, 0.15); } if (b.twsilk) pen.put(p.x + 1, p.y, '§', W.rgb('#d8e0f0')); } });
  }
  function bring(z) {   // out with it: now it's yours
    const b = z.data.bundle, p = z.player; z.data.bundle = null; for (const k of MATS) if (b[k]) G.give(k, b[k]); RFX.done(z, p.x, p.y, GREEN); W.log('You untie the bundle and put it in your satchel: ' + MATS.filter((k) => b[k]).map((k) => (b[k] === 1 ? G.item(k).name : b[k] + ' ' + G.item(k).plural)).join(' and ') + '.', 'c-good'); G.emit('bundle', b); console.log('[wild] carried out', JSON.stringify(b));
  }
  G.on('kill', (e, z) => { if (z.id === 'tw_maze' && e.enemy === 'twnest' && e.silk) { add(z, 'twsilk', e.silk); fx.bits(z, e.x, e.y, { n: 20, glyphs: '~§\'', colors: ['#e8f0ff', '#c8dcc0'], speed: 20, life: 0.9, up: 4 }); if (G.buff('kin')) G.removeBuff('kin'); } });
  G.registerEntityKind('twbundle', { layer: 2, remember: true, verb: () => 'pick it up', defaults: { solid: false, glyph: '♣', color: GREEN, name: 'your bundle', desc: 'The bundle you were carrying. It has put a root down.', light: { radius: 4, color: GREEN, intensity: 1, flicker: 0.3 } },
    init(e) { e.sprite = ['♣§♣']; e.spriteAnchor = { x: 1, y: 0 }; },
    onStep(e, z) { const q = z.data.left; z.data.left = null; z.remove(e); if (!q) return; for (const k of MATS) if (q[k]) add(z, k, q[k]); W.log('You pick the bundle up again.', 'c-good'); } });

  // ---------------------------------------------------------------- hooked on to the maze's own entry and frame
  const life = TWL.mazeLife, frame = TWL.mazeFrame;
  TWL.mazeLife = (z, m, ox) => {
    life(z, m, ox); const d = z.data; z.awake = null; z.wild = []; if (!G.flag('twnagaDead')) return;
    if (count(d.bundle)) leave(d);   // blacked out, and woke up in the maze
    if (d.left && !(d.left.x > 0)) Object.assign(d.left, { x: TWL.MAZE.arrive.x, y: TWL.MAZE.arrive.y });
    ['b', 'n', 's'].forEach((k, i) => z.spawn({ kind: 'twhollow', id: 'tw_hollow_' + k, ward: k, x: CH.x - 5 + i * 5, y: CH.y - 5 })); if (d.left) z.spawn({ kind: 'twbundle', id: 'tw_bundle', x: d.left.x, y: d.left.y });
  };
  TWL.mazeFrame = (z, dt) => { frame(z, dt); RFX.run(z); const b = z.data.bundle, p = z.player; if (!count(b) || z.dying) return; if (safe(p)) return bring(z); b.x = p.x; b.y = p.y; };
  // off by the map or the boot with it still on your back: it stays where you stood, and you are told
  function leave(d) {
    const b = d.bundle, was = d.left || {}; d.left = { x: b.x, y: b.y }; for (const k of MATS) if ((b[k] || 0) + (was[k] || 0)) d.left[k] = (b[k] || 0) + (was[k] || 0); d.bundle = null;
    W.log('The bundle came off your back on the way. It\'s in the maze, where you were standing.', 'c-bad'); G.ui.toast('Your bundle is still in the maze, where you were standing.'); console.log('[wild] left behind', JSON.stringify(d.left));
  }
  G.on('zone', (id) => { if (id === 'tw_maze') return; const d = G.zoneData('tw_maze'); if (count(d.bundle)) leave(d); });
  G.on('boot', () => { const def = G.data.zones.tw_maze, prev = def.stock; def.stock = (z) => (prev ? prev(z) || [] : []).concat(MATS.filter((k) => z.data.bundle && z.data.bundle[k]).map((k) => ({ glyph: k === 'twsilk' ? '§' : '♣', color: k === 'twsilk' ? '#d8e0f0' : GREEN, name: k === 'twsilk' ? 'silk on your back' : 'cuttings on your back', n: z.data.bundle[k] }))); });
  G.registerNote({ id: 'n_twwild', cat: 'places', title: 'waking the maze', text: 'The three hollows on the stone snake in the hedge maze. Each one wakes a part of the maze, one part at a time. Wild shoots come up a long way in, for the gardener\'s shears, and the nests have silk in them. Whatever I cut has to be carried out on foot, to the wood or back to the stone snake.' });
  TWL.wild = { wake: (k) => wake(W.zone, W.zone.find('tw_hollow_' + k)), sleep: () => sleep(W.zone), count, add: (id, n) => add(W.zone, id, n), wakings: () => G.zoneData('tw_maze').wakings || 0, safe };
})();
