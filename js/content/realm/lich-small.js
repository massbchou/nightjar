// Three small things for the first climb of the lich's tower (docs/wiki/78-lich-extension.md section 7, "Small, with the first release"):
//   1. L.climbJob(z): the job in the side panel, for every room until he's dead (js/content/longlog-news.js asks for it first).
//   2. Three stone busts that fall where you're about to walk, each once (G.state.lichTower.fallen[id]).
//   3. L.shove(e, z, side, s): a servant's blow at somebody with their back to a drop is slower, and puts them over it (lich-life.js, strike).
// Test: node tools/realm/run.js lich --only smallpanel,smallbust,smallshove
(function () {
  const G = window.G, W = G.world, L = G.lich, RL = G.realm, FX = L.fx, fx = W.fx, AS = W.CELL_ASPECT, M = L.mem, MARK = '#8a52d0', FLOORS = /^tw_lich[1-4]$/;

  // ================================================================ 1. the job
  // What you're after in this room and what's in the way of it, true at this moment. Never how a puzzle is solved: only what the room shows
  // you, and what you've already done to it.
  const LIB = L.library, bridging = () => M().cases.filter(([n, dx, dy]) => { const q = L.CASES[n]; for (let i = 0; i < 15; i++) for (let j = 0; j < (dx ? 6 : 5); j++) { const x = dx > 0 ? q.x + 5 + i : dx < 0 ? q.x - 1 - i : q.x + j, y = dy > 0 ? q.y + 6 + i : dy < 0 ? q.y - 1 - i : q.y + j, o = LIB.get(x, y); if (o && (o.k === 'void' || o.k === 'gap')) return true; } return false; }).length;
  const porter = (z, n, to) => M().bells[n] && z.find('lich_porter' + n) && 'The bell has rung upstairs, so the porter will carry you up to ' + to + '.';
  const UP = 'get up to the lich', JOB = {
    tw_lich: () => { const m = M(), head = 'get into the tower';
      if (m.skin >= 6) return { head, text: 'The naga\'s skin is hanging from the lit window, and it\'s strong enough to climb.' + (m.bar ? ' The low door in the crypt is open as well.' : '') };
      if (m.skin) return { head, text: 'Pull the naga\'s skin up to the lit window.', n: m.skin, cap: 6 };
      if (!m.tugged) return { head, text: 'The front door has fallen in. There\'s a lit window higher up, with a rope hanging beside it.' };
      if (G.has('nagaskin')) return { head, text: 'You\'ve got the naga\'s skin with you. You can tie it to the rope by the lit window.' };
      return { head, text: 'The snakeskin sling by the lit window is coming apart, and a new one would have to come off a bigger snake.' + (RL.skin.out() ? ' The naga\'s skin is still over the north wall of its court.' : '') }; },
    tw_lichcrypt: () => (M().bar ? { head: UP, text: 'The low door at the far end goes to the foot of the well. There\'s a rope ladder in there, up to every floor you\'ve been to.' } : { head: 'get into the tower', text: 'The door at the far end is barred on the other side, so the way in is up at the lit window, at the front of the tower.' }),
    tw_lich0: () => ({ head: 'get back up the tower', text: 'The rope ladder by the tree goes up to every floor you\'ve been to.' }),
    tw_lich1: (z) => ({ head: UP, text: z.player.x > 104 ? 'The stair here goes up to the library.' : 'He lives at the top of the tower. The stair up is on the other side of the bridge' + (z.entities.some((e) => e.first && !e.dead) ? ', and one of his servants is guarding it.' : '.') }),
    tw_lich2: (z) => { if (z.player.x < 54) return { head: UP, text: 'The stair up to the household is in the back corner on this side.' }; const n = bridging();
      return { head: 'get across the library', text: porter(z, 3, 'the household') || (n ? 'The stair up is on the far side. You\'ve pushed ' + (n === 1 ? 'one bookcase' : (['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] || n) + ' bookcases') + ' over, and there\'s floor again where ' + (n === 1 ? 'it' : 'they') + ' fell.' : 'The stair up is on the far side, but the middle of the floor has fallen in.') }; },
    tw_lich3: (z) => ({ head: UP, text: z.player.x > 142 ? 'The back stair goes on up from here.' : M().door ? 'The door past the kitchen table is open now, and the back stair is behind it.' : porter(z, 4, 'the next floor') || 'The back stair is behind the door past the kitchen table, which is barred on the other side.' }),
    tw_lich4: () => ({ head: UP, text: M().brake ? 'The brake is off, and the candle wheel will take you up when you stand in the middle of it.' : 'The big candle wheel goes up to his room, but its brake is on. The handle for it is on the top landing, above the baskets.' }),
    tw_lichpics: () => ({ head: UP, text: 'This room only has paintings in it. The way up is from the cold room, back through the curtain.' }),
    tw_lich5: () => ({ head: 'beat the lich', text: 'This is his room, at the top of the tower.' }),
  };
  L.climbJob = (z) => { const f = JOB[z.id]; return f && !RL.dead('lich') ? f(z) : null; };

  // ================================================================ 2. the busts
  // at: the foot of the bust on what it stands on. land: the middle of where it comes down. post: rows of column under it (solid). head:
  // its own drawing. near(p, columns a second): goes at once if true, where the way there is short or has a corner in it: somebody
  // running straight for the stair was on it before the bust landed. tell: its own seconds. It goes when you'd be under it when it lands at the pace you're walking, or are under it already.
  const SECS = 0.85, WIDE = 13, HEAD = ['.-~-.', '(-_-)', '▟███▙'], POST = ['▄▄▄▄▄', ' ▐█▌ ', ' ▐█▌ ', '▟███▙'], BITS = [' .▗▖  ,▖ ', '▗(-_ ▟▙ °', ' \' ▝▀ -)▖'];
  const BUSTS = {
    tw_lich1: { id: 'hall', at: [119, 31], land: [119, 38], post: true, desc: 'A stone bust of a stern old man. The column it\'s standing on isn\'t quite straight.', log: 'A stone bust falls off its column and smashes on the floor.', pair: [119, 43] },
    tw_lich2: { id: 'library', at: [40, 9], land: [46, 15], tell: 0.72, near: (p, vx) => p.x > 58 && p.x <= 68 && p.y > 12 && p.y < 21 && vx < -5, desc: 'A stone bust on a narrow shelf over the stair.', log: 'The stone bust over the stair falls off its shelf and smashes.' },
    tw_lich3: { id: 'household', at: [147, 41], land: [150, 46], near: (p, vx) => p.x >= 136 && p.x <= 141 && p.y > 35 && p.y < 41 && vx > 15, post: true, head: ['_/~~o', '(-_-)', '▟███▙'], desc: 'A stone bust with a real nightcap on its head.', log: 'The stone bust with the nightcap falls off its column and smashes.' },
  };
  const INK = (c) => ('▟█▙▐▌▄'.includes(c) ? '#8f89a6' : '#e4dff0'), BACK = (c, i, j) => (c === ' ' ? null : j === 0 ? '#5a5570' : '#6e6886'), done = () => M().fallen || (M().fallen = {});
  const stands = (z, o) => {
    const one = (id, [x, y], head, desc) => { const post = o.post ? POST : ['▔▔▔▔▔'], rows = (head ? o.head || HEAD : ['     ', '     ', '     ']).concat(post), n = rows.length; z.spawn({ kind: 'lichbit', id, x, y: y + post.length, solid: !!o.post, sprite: rows, spriteAnchor: { x: 2, y: n - 1 }, spriteColor: INK, spriteBg: (c, i, j) => (c === '▔' || (j > 2 && c !== '█') ? null : BACK(c, i, j)), name: head ? 'a stone bust' : 'a stone column', desc }); };
    const f = done()[o.id]; if (!f || o.post) one('lich_ledge', o.at, !f, f ? 'A stone column with nothing on it. The bust that used to stand here is on the floor.' : o.desc);
    if (o.pair) one('lich_ledge2', o.pair, true, 'A stone bust of a stern old man, glued to its column.');
    if (f) bits(z, o);
  };
  const bits = (z, o) => z.spawn({ kind: 'lichbit', id: 'lich_bits', x: o.land[0], y: o.land[1] + 1, solid: false, footprint: false, sprite: BITS, spriteAnchor: { x: 4, y: 2 }, spriteColor: (c) => ('(-_)'.includes(c) ? '#e4dff0' : '#a49dba'), name: 'a broken bust', desc: 'The pieces of a stone bust. The nose is still in one piece.' });
  function drop(z, o) {
    const TELL = o.tell || SECS, [x0, y0] = o.at, [x1, y1] = o.land; done()[o.id] = 1; console.log('[lich] a bust falls:', o.id); for (const id of ['lich_ledge', 'lich_ledge2']) { const e = z.find(id); if (e) z.remove(e); }
    const t0 = z.t, WOB = 0.28; let down = false; stands(z, o); const b = z.find('lich_bits'); z.remove(b);   // the picture falls now, and the pieces are there when it lands
    fx.bits(z, x0, y0 + 1, { n: 10, glyphs: '.,\'', colors: ['#a49dba'], speed: 10, life: 0.6, up: 1 });
    const B = RL.blow(z, { cells: RL.disc(x1, y1, WIDE).filter((c) => !z.tileSolid(c.x, c.y)), tell: TELL, raw: RL.T.raw('lich', 'light'), name: 'a stone bust', hazard: true, heavy: false, color: MARK, onLand: (zz, how) => {
      down = true; bits(z, o); W.log(how === 'hit' ? 'A stone bust falls on your head.' : o.log, how === 'hit' ? 'c-bad' : 'muted');
      fx.bits(z, x1, y1, { n: 34, glyphs: '▪▖▗.,°', colors: ['#e4dff0', '#a49dba', '#6e6886'], speed: 34, life: 0.8, up: 7 }); fx.wave(z, x1, y1, { r: 13, t: 0.3, glyphs: '░·', color: '#b8b0cc' }); fx.shake(z, 5, 0.25);
      for (const e of z.entities) if (e.enemy === 'lichkept' && !e.dead && !e.work && Math.hypot(e.x - x1, (e.y - y1) * AS) < WIDE / 2) W.damageEnemy(e, RL.T.hp('lich', 'light'), { src: 'bust' }); } });
    fx.add(z, { life: 1e9, layer: 'ground', until: () => down || B.done, draw(pen) { const k = Math.min(1, (z.t - t0) / TELL), w = 1.5 + 4 * k * k; for (let j = -2; j <= 2; j++) for (let i = -6; i <= 6; i++) if (Math.hypot(i, j * AS) <= w) pen.put(x1 + i, y1 + j, '░', [40, 26, 62], [18, 12, 28]); } });
    fx.add(z, { life: 1e9, layer: 'air', until: () => down || B.done, draw(pen) { const t = z.t - t0, k = Math.max(0, Math.min(1, (t - WOB) / (TELL - WOB))), wob = t < WOB ? Math.round(Math.sin(t * 34)) : 0, x = x0 + (x1 - x0) * k + wob, y = y0 + (y1 - y0) * k * k, turn = Math.floor(k * 3.99);
      const rows = [o.head || HEAD, ['  _▄▖', '.(-▐█', '~(_▐█', ' `-▝▘'], ['▜███▛', '(-_-)', '\'-~-\''], o.head || HEAD][turn]; rows.forEach((r, j) => Array.from(r).forEach((c, i) => { if (c !== ' ') pen.put(x - 2 + i, y - rows.length + 1 + j, c, W.rgb(INK(c)), [82, 76, 104]); })); } });
  }
  function watch(z) {
    const o = BUSTS[z.id], p = z.player; if (!o || done()[o.id]) return; const TELL = o.tell || SECS; const T = z._trod || (z._trod = []); T.push([z.t, p.x, p.y]); while (T.length > 1 && z.t - T[0][0] > 0.25) T.shift();
    if (z.dying || z.rlCarry || G.inCombat || z.t < 0.3 || z.entities.some((e) => e.enemy === 'lichkept' && !e.dead && e.awake && !e.work && Math.hypot(e.x - p.x, (e.y - p.y) * AS) < 24)) return;   // one thing at a time: not with a servant at you
    const [x, y] = o.land, off = (a, b) => Math.hypot(a - x, (b - y) * AS), [t0, a, b] = T[0], dt = z.t - t0; if (dt < 0.2) return;
    const under = off(p.x, p.y) < WIDE / 2 - 1, soon = [(p.x - a) / dt, (p.y - b) / dt]; if (under ? (z._bustT = z._bustT || z.t, z.t - z._bustT > 0.2) : (z._bustT = 0, off(p.x + soon[0] * TELL, p.y + soon[1] * TELL) < 5.5 && W.lineClear(z, p.x, p.y, x, y) || !!o.near && o.near(p, soon[0]))) drop(z, o);
  }
  for (const id in BUSTS) { const r = L.ROOM_DOES[id] || (L.ROOM_DOES[id] = {}), { enter, frame } = r; r.enter = (z) => { if (enter) enter(z); stands(z, BUSTS[id]); }; r.frame = (z, dt) => { if (frame) frame(z, dt); if (W.zone === z) watch(z); }; }

  // ================================================================ 3. over the edge
  // Which way a blow would put you over a drop from where you stand, or null: on the way the blow goes (six columns, three rows), or off the
  // side of a narrow place if the very next cell there is air. So the middle row of a bridge is safe and its two edges aren't.
  const isAir = (z, x, y) => { const t = z.inside(x, y) && z.tileAt(x, y); return !!t && !!t.air && z.tileSolid(x, y, z.player); };
  const way = (z, side, s) => { const p = z.player, look = (dx, dy, n) => { for (let i = 1; i <= n; i++) { const x = p.x + dx * i, y = p.y + dy * i; if (isAir(z, x, y)) return { dx, dy, n: i }; if (!z.inside(x, y) || z.tileSolid(x, y) || z.entityAt(x, y, (e) => e.solid && e.kind !== 'enemy')) return null; } return null; };
    return side ? look(s, 0, 6) || look(0, 1, 1) || look(0, -1, 1) : look(0, s, 3) || look(1, 0, 2) || look(-1, 0, 2); };
  const SHOVE = 0.85;   // seconds of mark, where the ordinary blow has KEPT.TELL
  L.shove = (e, z, side, s, cells) => {
    if (!FLOORS.test(z.id) || z.fight || e.niche || !(G.knockScale() > 0) || !way(z, side, s)) return false;
    e.arm = { s: side ? s : 0, v: side ? 0 : s, t: z.t }; e.busy = SHOVE; let over = false;
    const B = RL.blow(z, { cells, tell: SHOVE, raw: RL.T.raw('lich', 'light'), name: e.name, by: e, color: MARK, until: () => !L.has(e), onLand: (zz, how) => {
      over = true; e.rest = L.KEPT.REST; e.arm = null; if (!e.dead) FX.swipe(z, e.x + (side ? s * 5 : 0), e.y - 1 + (side ? 0 : s * 3), side ? s : 0);
      const d = how === 'hit' && W.zone === z && !z.dying ? way(z, side, s) : null; if (!d) return; const p = z.player, n = d.n + (d.dx ? 5 : 2); console.log('[lich]', e.name, 'puts you over the edge in', z.id, p.x + ',' + p.y); fx.shake(z, 4, 0.2);
      L.lift(z, [[p.x + d.dx * n, p.y + d.dy * n]], 0.8, () => L.fall(z, e.name.replace(/^t/, 'T') + ' knocks you off the edge, and you fall all the way down the well.'), null, { height: (k) => 2.5 * Math.sin(Math.PI * Math.min(1, k * 2)), thud: false }); } });
    // where it would send you: arrows running from your feet out over the drop
    fx.add(z, { life: 1e9, layer: 'air', until: () => over || B.done, draw(pen) { const d = way(z, side, s); if (!d) return; const p = z.player, k = Math.floor(z.t * 12), g = d.dx ? (d.dx > 0 ? '›' : '‹') : d.dy > 0 ? 'v' : '^', n = d.n + (d.dx ? 5 : 2); for (let i = 1; i <= n; i++) for (const j of d.dx ? [-1, 0, 1] : [-2, -1, 0, 1, 2]) { const hot = (i - k + 99) % 3 === 0; pen.put(p.x + d.dx * i + (d.dx ? 0 : j), p.y + d.dy * i + (d.dx ? j : 0), g, hot ? [255, 250, 255] : [190, 140, 246], hot ? [142, 74, 232] : [52, 26, 92]); } } });
    return true;
  };
})();
