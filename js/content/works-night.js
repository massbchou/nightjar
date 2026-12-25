// The night store (zone `nightstore`, section 4 of the works): two stores in the same place, one where the store's own light falls and an
// orchard where it doesn't (docs/wiki/59-works-night.md "Underground"). Map, gaps, puzzles and their numbers: works-night-core.js (NIGHT_CORE).
// Here: whose light it is, what each square looks like, the counter, the aisles, the moths, the doors. The pond and the trolleys:
// works-night-ways.js. The fight: works-keeper.js. State: hs().night { on: [the bracket lamps], back, shelf, pair, first }. Logs: '[night]'.
(function () {
  const W = G.world, N = window.NIGHT_CORE, D = window.DARK_CORE, H = window.HALL_CORE, T = window.HALL_TUNING, DARK = G.dark, ZID = N.ZID, hs = () => G.hall.state();
  const NS = G.night = { ZID, fight: null, frames: [], enters: [], paints: [], solid: [] };
  const st = () => { const h = hs(); return h.night || (h.night = { on: N.start().on }); };
  const P = N.POND, Q = N.STRETCH, F = N.SHELF, far = (x, y, u, v) => Math.hypot(x - u, (y - v) * N.A);
  const inR = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
  const nodeAt = NS.nodeAt = (x, y) => { for (const k in N.NODES) { const n = N.NODES[k]; if (Math.abs(x - n[0]) <= n[2] && Math.abs(y - n[1]) <= n[3]) return k; } return null; };
  const here = () => (W.zone && W.zone.id === ZID ? W.zone : null);

  // ---------------------------------------------------------------- whose light it is
  // which part of the place a square is in: 'shop' the counter and the aisles, 'pond', 'stretch', 'shelf', 'staff' the back way, 'path'
  const part = NS.part = (x, y) => (inR(F, x, y) ? 'shelf' : inR(Q, x, y) ? 'stretch' : x <= 71 && y <= 33 ? 'pond' : (x >= 76 && y <= 43) || (x >= 115 && y >= 44) ? 'shop' : (y === 45 || y === 46 || y === 47) && x >= 76 ? 'staff' : 'path');
  const spot = (z, k) => { const l = z._n.lamps[k]; if (l === 'cold') return null; return l === 'hand' ? [z.player.x, z.player.y] : N.NODES[l]; };
  const shining = (z) => { const S = []; for (let k = 0; k < N.LAMPS.length; k++) { const s = spot(z, k); if (s) S.push([s[0], s[1]]); } N.BRACKETS.forEach((b, k) => { if (z._n.on[k]) S.push(N.NODES[b.at]); }); return S; };
  const inDark = (z, x, y) => z._n.darks.some((d) => ((x - d.x) / d.rx) ** 2 + ((y - d.y) / d.ry) ** 2 <= 1);
  // the one question: is this square lit? Walls, creatures and the drawing all ask it here
  const lit = NS.lit = (z, x, y) => {
    const g = z._n.gap.get(y * z.w + x); if (g) return g.lit;
    switch (part(x, y)) {
      case 'shop': return z._n.src.some((s) => far(s[0], s[1], x, y) <= N.LAMP);
      case 'stretch': return !hs().keeper && !inDark(z, x, y);   // his lantern fed the lamps in there
      case 'staff': return true;
      case 'shelf': return NS.shelfLit ? NS.shelfLit(z, x, y) : !inDark(z, x, y);
      case 'pond': return !!z._n.moon && y <= P.water[1] && P.lit(z._n.moon[0], z._n.moon[1], x, y);
    }
    return false;
  };
  NS.inDark = inDark;
  // is a gap's square shut just now
  const shut = NS.shut = (z, x, y) => { const g = z._n && z._n.gap.get(y * z.w + x); return g ? !g.open : lit(z, x, y) && !(NS.fallen && NS.fallen(z, x, y)); };
  // the lights have changed: work the gaps out again, and put you out of one that has just shut
  const relight = NS.relight = (z) => {
    const n = z._n, S = { lamps: n.lamps, on: n.on }; n.src = shining(z);
    for (const g of N.GAPS) { if (g.k === '.') continue; g.lit = n.src.some((s) => far(s[0], s[1], g.x, g.y) <= N.LAMP); g.open = g.k === 'T' ? g.lit : !g.lit && (g.k !== 'N' || !S.on.some(Boolean)); }
    z.dmapKey = ''; stepOut(z);
  };
  const stepOut = NS.stepOut = (z) => {
    const n = z._n, p = z.player; if (n.from && z.tileSolid(p.x, p.y)) { const tree = z._n.raw[p.y][p.x] === 'T'; W.teleport(n.from[0], n.from[1]); W.log(tree ? 'There\'s a tree where you were standing. You\'ve stepped back out of its way.' : 'There\'s a shelf where you were standing. You\'ve stepped back out of its way.', 'c-acc'); }
  };

  // ---------------------------------------------------------------- the lamps, the hooks and the cords
  const LAMPN = ['the clerk\'s lamp', 'the stockman\'s lamp'], BR = [{ name: 'fern', color: '#9ad8a0' }, { name: 'fish', color: '#f0a888' }], GOLD = '#ffd98a';
  const held = (z) => z._n.lamps.indexOf('hand');
  function dress(z) {   // hooks, cords and bracket lamps as they are now
    const n = z._n;
    for (const e of z.entities) {
      if (e.hook) { const k = n.lamps.indexOf(e.hook), cold = e.hook === N.LAMPS[1].cold, on = k >= 0; e.glyph = on ? 'Ö' : cold ? 'o' : 'J'; e.color = on ? GOLD : cold ? '#a89878' : '#c8b088'; e._rgb = W.rgb(e.color); e.name = on ? LAMPN[k] : cold ? 'a lamp, not lit' : 'a hook'; e.hidden = cold && n.lamps[1] !== 'cold'; e.solid = !e.hidden;
        e.desc = on ? 'A brass lamp with a glass shade, hanging on its hook.' : cold ? 'A brass lamp, standing on the floor. There\'s oil in it.' : 'A brass hook. It\'s worn bright from having a lamp hung on it.'; }
      if (e.bracket !== undefined) { const b = BR[e.bracket], on = n.on[e.bracket]; e.glyph = on ? 'Ö' : 'O'; e.color = on ? b.color : '#6a6458'; e._rgb = W.rgb(e.color); e.name = 'the ' + b.name + ' lamp' + (on ? '' : ', out'); }
    }
  }
  const change = (z) => { st().lamps = z._n.lamps.slice(); relight(z); dress(z); };
  function onHook(e, z) {
    const n = z._n, k = n.lamps.indexOf(e.hook), hand = held(z), cold = e.hook === N.LAMPS[1].cold;
    if (k >= 0 || (cold && n.lamps[1] === 'cold')) {
      const q = k >= 0 ? k : 1; if (hand >= 0) return W.log('You have one lamp in your hand already.', 'muted');
      n.lamps[q] = 'hand'; change(z); console.log('[night] took', LAMPN[q], 'from', e.hook);
      if (cold) W.log('You pick up the lamp and it lights by itself. The trees near you turn into shelves.', 'c-acc'); else W.log('You take ' + LAMPN[q] + ' down.', 'muted');
      if (q === 0 && !st().told) W.hint('Where the store\'s light falls, it\'s a store. Where it doesn\'t, it\'s an orchard. The lamp only hangs on hooks.', 'night:lamp');
      return;
    }
    if (hand < 0) return W.log('A brass hook, for hanging a lamp on.', 'muted');
    if (!N.LAMPS[hand].hooks.includes(e.hook)) return W.log('The chain on ' + LAMPN[hand] + ' isn\'t long enough to reach this hook.', 'muted');
    n.lamps[hand] = e.hook; change(z); W.log('You hang ' + LAMPN[hand] + ' on the hook.', 'muted'); console.log('[night] hung', LAMPN[hand], 'at', e.hook);
  }
  function onCord(e, z) {
    const n = z._n, k = e.cord; n.on[k] = !n.on[k]; st().on = n.on.slice(); change(z); G.save(); const s = z.find('ns_br' + k);
    z.float(e.x, e.y, 'clack', '#e8d8b0', 0.6); W.fx.wave(z, s.x, s.y, { r: 16, t: 0.5, color: BR[k].color, glyphs: n.on[k] ? '*·' : '·.' });
    W.log('You pull the cord with a brass ' + BR[k].name + ' on the end of it, and the ' + BR[k].name + ' lamp ' + (n.on[k] ? 'comes on.' : 'goes out.'), 'c-acc'); console.log('[night] cord', BR[k].name, n.on[k]);
  }
  function ring(z) { z._n.lamps = N.LAMPS.map((l) => l.from); change(z); z.float(z.player.x, z.player.y - 2, 'ting', '#ffe9a0', 0.9); W.log('You ring the bell. There\'s a rattle of chain a long way off, and the lamps are back where they belong.', 'c-acc'); console.log('[night] bell'); }
  // C does nothing with a works lamp here: it's for the hook beside you, if there is one
  const lampKey = (z) => {
    const p = z.player, e = z.entities.find((q) => q.hook && !q.hidden && Math.abs(q.x - p.x) <= 2 && Math.abs(q.y - p.y) <= 1);
    if (e) onHook(e, z); else if (held(z) >= 0) W.log('It won\'t stand up on its own. It wants a hook.', 'muted'); else { z.float(p.x, p.y, 'fff', '#9aa8c8', 0.7); W.logOnce('night:naked', 'Your lamp goes out before it\'s lit. The store only puts up with its own lamps.', 'muted'); } return true;
  };

  // ---------------------------------------------------------------- what it looks like
  // The store is straight lines in warm brown and cream; the orchard is round clumps in cold blue and silver. No character is in both.
  const hash = (x, y, n) => W.fx.hash(x, y, n), hex = (c, k) => W.hex(Math.min(255, c[0] * k), Math.min(255, c[1] * k), Math.min(255, c[2] * k));
  const SHOP = { floor: [40, 29, 19], rack: [66, 45, 26], wood: [150, 108, 64], jar: [[120, 142, 214], [98, 122, 196], [150, 160, 224]], shelf: [104, 72, 38], edge: [238, 210, 158] };
  const WOOD = { grass: [10, 16, 32], blade: [66, 90, 128], hedge: [15, 28, 38], leaf: [[58, 96, 100], [48, 82, 96], [72, 112, 112]], tree: [38, 54, 78], silver: [186, 206, 232], trunk: [128, 134, 150] };
  // one gap, as a thing: in which row and column of it this square is, and how big it is
  const box = (z, x, y, ch) => { const g = z._n.gap.get(y * z.w + x); if (g) return [x - g.x0, y - g.y0, g.x1 - g.x0 + 1, g.y1 - g.y0 + 1]; const R = z._n.raw; let a = x, b = x, c = y, d = y; while (R[y][a - 1] === ch) a--; while (R[y][b + 1] === ch) b++; while (R[c - 1][x] === ch) c--; while (R[d + 1][x] === ch) d++; return [x - a, y - c, b - a + 1, d - c + 1]; };
  const shelfAt = (i, j, w, h) => { const t = j === 0, b = j === h - 1, l = i === 0, r = i === w - 1; return t ? (l ? '╔' : r ? '╗' : '═') : b ? (l ? '╚' : r ? '╝' : '═') : l || r ? '║' : j % 2 ? '▪' : '─'; };
  const treeAt = (i, j, w, h) => { const u = (i + 0.5) / w * 2 - 1, v = (j + 0.5) / h * 2 - 1, r = u * u + v * v; return r > 1.55 ? null : Math.abs(u) < 0.5 && Math.abs(v) < 0.45 ? '♠' : i === 0 ? '(' : i === w - 1 ? ')' : '♣'; };
  function look(z, x, y, ch, L, out) {   // out: [glyph, colour, background]
    const g = z._n.gap.get(y * z.w + x), gap = ch === 'S' || ch === 'T' || ch === 'N', r = hash(x, y, 4);
    if (L) {
      out[0] = r < 0.05 ? '·' : ' '; out[1] = [112, 84, 54]; out[2] = (y & 1) ? SHOP.floor : [44, 32, 21];
      if (ch === '%') { out[2] = SHOP.rack; if (y % 3 === 0) { out[0] = '═'; out[1] = SHOP.wood; } else if (y % 3 === 2 && r < 0.62) { out[0] = 'oōu'[Math.floor(r * 40) % 3]; out[1] = SHOP.jar[Math.floor(r * 90) % 3]; } else { out[0] = x % 8 === 0 ? '║' : ' '; out[1] = SHOP.wood; } }
      else if (gap && ch !== 'T' && (!g || !g.open)) { const [i, j, w, h] = box(z, x, y, ch); out[0] = shelfAt(i, j, w, h); out[1] = SHOP.edge; out[2] = SHOP.shelf; }
      else if (ch === 'T') { const [i, j, w, h] = box(z, x, y, ch); if (treeAt(i, j, w, h) && r < 0.4) { out[0] = '‚'; out[1] = [122, 140, 120]; } }   // leaves on the boards: a tree stands here in the dark
    } else {
      out[0] = r < 0.07 ? '"' : r < 0.16 ? '\'' : r < 0.24 ? ',' : ' '; out[1] = WOOD.blade; out[2] = WOOD.grass;
      if (ch === '%') { out[2] = WOOD.hedge; const u = hash(x >> 2, y >> 1, 9); out[0] = r < 0.5 ? '♣' : r < 0.7 ? '&' : ' '; out[1] = WOOD.leaf[Math.floor(u * 3)]; }
      else if (ch === 'T') { const [i, j, w, h] = box(z, x, y, ch), t = treeAt(i, j, w, h); out[2] = WOOD.tree; out[0] = t || ' '; out[1] = t === '♠' ? WOOD.trunk : WOOD.silver; }
      else if (gap && g && !g.open) { const [i, j, w, h] = box(z, x, y, ch); out[0] = shelfAt(i, j, w, h); out[1] = [150, 140, 128]; out[2] = [46, 40, 40]; }   // the one that waits for every bracket lamp
      else if (gap) { const [i, j, w, h] = box(z, x, y, ch); if ((i === 0 || i === w - 1) && (j === 0 || j === h - 1)) { out[0] = '¨'; out[1] = [120, 116, 124]; } }   // four marks in the grass where its feet were
    }
    return out;
  }
  NS.look = look;
  function paint(z, v) {
    const n = z._n; if (!n) return; const out = [' ', null, null], taken = new Set(), blink = z.t < n.blink, p = z.player;
    for (const e of z.entities) if (!e.dead && !e.hidden && !e.sprite) taken.add(e.y * z.w + e.x);
    for (let b = 0; b < v.VH; b++) for (let a = 0; a < v.VW; a++) {
      const x = v.ox + a, y = v.oy + b; if (!z.inside(x, y)) continue; const i = y * z.w + x, ch = n.raw[y][x], k = b * v.VW + a; if (ch === '#' || !z.seen[i]) continue;
      const see = z.los[i] === 1 ? 1 : 0.45; let L = lit(z, x, y), f = see; if (blink && !L && far(p.x, p.y, x, y) < 15) { L = true; f *= 0.7; }
      let done = false; for (const q of NS.paints) if (q(z, x, y, ch, L, out)) { done = true; break; }
      if (!done) look(z, x, y, ch, L, out);
      if (L && ch !== 'S' && ch !== '0' && z.inside(x - 1, y) && (!lit(z, x - 1, y) || !lit(z, x + 1, y)) && n.raw[y][x - 1] !== '#' && n.raw[y][x + 1] !== '#') out[2] = [out[2][0] * 1.7 + 20, out[2][1] * 1.7 + 14, out[2][2] * 1.5 + 6];   // where the light stops
      v.bgc[k] = hex(out[2], f); if (!taken.has(i)) { v.ch[k] = out[0]; v.col[k] = out[1] ? hex(out[1], f) : null; }
    }
  }

  // ---------------------------------------------------------------- moths as big as geese, which are ledgers in the light
  const M = { hp: 70, dmg: 26, see: 15, speed: 6, tell: 0.45, every: 1.8 };
  const FLY = [['╲╲ ╱╱', ' ¨Y¨ '], ['     ', '══Y══']], BOOK = ['     ', ' ▐█▌ '], homeOf = (e) => (e.home2 || (e.home2 = N.NODES[e.room] ? { x0: N.NODES[e.room][0] - N.NODES[e.room][2] + 1, x1: N.NODES[e.room][0] + N.NODES[e.room][2] - 1, y0: N.NODES[e.room][1] - N.NODES[e.room][3], y1: N.NODES[e.room][1] + N.NODES[e.room][3] } : e.rect));
  G.registerEnemy({
    id: 'gmoth', name: 'moth as big as a goose', glyph: 'Y', color: '#b8c4dc', hp: M.hp, atk: M.dmg, attackSpeed: 0.01, speed: M.speed, sight: 0, dayOk: true, sprite: FLY[0], spriteAnchor: { x: 2, y: 1 }, footprint: true, spriteWhole: true,
    drops: { fireflies: [220, 320] }, deathText: 'The moth comes apart into loose pages and a good deal of dust.', desc: 'A moth the size of a goose, with columns of figures down its wings.',
    ai(e, z, dt) {
      const p = z.player, L = lit(z, e.x, e.y), R = homeOf(e); e.stun = 0; e.cd = (e.cd || 0) - dt; e.beat = (e.beat || 0) + dt;
      if (L) { if (!e.book) { e.book = true; e.sprite = BOOK; e.name = 'a ledger'; e.color = '#a87848'; e._rgb = W.rgb(e.color); if (z.canSee(e.x, e.y)) W.logOnce('night:book', 'The light touches the moth and it drops to the floor. It\'s a ledger, and it\'s shut.', 'c-good'); } e.engaged = false; e.dive = 0; return; }
      if (e.book) { e.book = false; e.name = 'moth as big as a goose'; e.color = '#b8c4dc'; e._rgb = W.rgb(e.color); e.cd = 0.8; }
      e.sprite = FLY[Math.floor(e.beat * (e.dive > 0 ? 14 : 6)) % 2]; const d = far(p.x, p.y, e.x, e.y), near = inR({ x0: R.x0 - 3, x1: R.x1 + 3, y0: R.y0 - 1, y1: R.y1 + 1 }, p.x, p.y); e.engaged = d < M.see && near;
      if (e.dive > 0) { e.dive -= dt; if (e.dive <= 0) { const hit = Math.abs(p.x - e.x) <= 3 && Math.abs(p.y - e.y) <= 1; if (hit) { W.hurtPlayer(W.afterDef(M.dmg), 'a moth\'s wing', { hit: true, by: e, down: 0.7, knock: { dx: Math.sign(p.x - e.x) || 1, dy: 0, n: 1 } }); W.logOnce('night:wing', 'It hits you with a wing and you sit down.', 'c-bad'); } } return; }
      if (e.engaged && Math.abs(p.x - e.x) <= 3 && Math.abs(p.y - e.y) <= 1) {
        if (e.cd <= 0) { e.cd = M.every; e.dive = M.tell; const C = []; for (let b = -1; b <= 1; b++) for (let a = -3; a <= 3; a++) if (z.inside(e.x + a, e.y + b) && !z.tileSolid(e.x + a, e.y + b)) C.push({ x: e.x + a, y: e.y + b }); z.telegraph(C, M.tell, () => {}, '#8898c0', { style: 'shadow' }); } return;
      }
      if (e.moveCd > 0) return; const t = e.engaged ? p : { x: (R.x0 + R.x1 >> 1) + Math.round(Math.sin(z.t * 0.6 + e.x) * 4), y: R.y0 + R.y1 >> 1 }, sx = Math.sign(t.x - e.x), sy = Math.sign(t.y - e.y);
      for (const [a, b] of Math.abs(t.x - e.x) > Math.abs(t.y - e.y) ? [[sx, 0], [0, sy]] : [[0, sy], [sx, 0]]) if ((a || b) && e.x + a >= R.x0 && e.x + a <= R.x1 && e.y + b >= R.y0 && e.y + b <= R.y1 && W.ai.step(e, z, a, b)) return;
    },
    onDamage(e, amount, opts, z) { if (e.book) { z.float(e.x, e.y - 1, 'thup', '#c8a878', 0.6); W.logOnce('night:thup', 'It\'s a ledger, and all you get out of it is dust.', 'muted'); return 0; } return amount; },
    onFlash() { return undefined; },
  });

  // ---------------------------------------------------------------- somebody small, who keeps out of the light
  G.registerEntityKind('nsmall', { layer: 1, verb: () => null, defaults: { solid: false, glyph: '¨', color: '#e8ecff', name: 'two eyes', desc: 'Two eyes, about as high up as your knee. They\'re looking at you and not at the light.' } });
  function follow(z) {
    const n = z._n, p = z.player, s = z.find('ns_small'); if (!s) return; const last = n.trail[n.trail.length - 1];
    if (!last || last[0] !== p.x || last[1] !== p.y) { n.trail.push([p.x, p.y]); if (n.trail.length > 60) n.trail.shift(); }
    const t = n.trail[n.trail.length - 13], ok = t && !st().pair && p.y < 53 && !lit(z, t[0], t[1]) && !z.tileSolid(t[0], t[1]) && Math.abs(t[0] - p.x) + Math.abs(t[1] - p.y) > 4; s.hidden = !ok; if (ok) { s.x = t[0]; s.y = t[1]; if (far(p.x, p.y, s.x, s.y) < 24) W.logOnce('night:eyes', 'Something small is coming along behind you. It stops when you stop.', 'muted'); }
  }

  // ---------------------------------------------------------------- doors, the counter, what's lying about
  function door(id, x, y, more) { return Object.assign({ kind: 'thing', id, x, y, solid: true, glyph: '+', color: '#c89858', verb: 'open' }, more); }
  const openDoor = (z, id) => { const e = z.find(id); if (!e || !e.solid) return; e.solid = false; e.glyph = '\''; e.verb = null; e.name = 'an open door'; z.dmapKey = ''; };
  function staffDoor(e, z) {
    const p = z.player, within = part(p.x, p.y) === 'staff'; if (!within && p.x >= 76) return W.log('A door marked STAFF. It\'s bolted on the other side.', 'muted');
    st().back = true; openDoor(z, 'ns_dpath'); openDoor(z, 'ns_dcounter'); W.log(within ? 'You draw the bolts at both ends of the passage. Now it goes straight through, from the path to the counter.' : 'You draw the bolt. There\'s a passage behind the shelves that goes straight back to the counter.', 'c-good'); G.save(); console.log('[night] staff way open');
  }
  const LEDGER = () => 'NIGHTS OUT\n\nThe Hollowmere pit, day shift: eleven nights, weekly. Returned.\nMrs. Orrin, for the baby: one, with owls. Returned, with a note of thanks and one owl short.\nA moth: one, small. Eaten.\nWen, telescope: one, clear. Overdue 14,610 days.'
    + (hs().keeper ? '\n\nWen, telescope: one, clear. Returned. No charge.' : (st().lost || 0) ? '\n\nVisitor, no card: ' + (st().lost > 1 ? 'found in the light ' + st().lost + ' times.' : 'found in the light, by the third shelf.') : '');
  const jarText = () => (hs().flags.jar ? 'Rows of clean jars, upside down on a cloth.' : 'A big glass jar with a wide mouth, washed and left upside down to dry. The label says NIGHT, ONE, and nothing else.');
  function takeJar() {
    const h = hs(); if (h.flags.jar) return W.log(jarText(), 'muted');
    G.ui.say('an empty jar', jarText() + '\n\nBrannoch could copy this, if he had one to look at.', [{ label: 'take it', cls: 'ffbtn', fn: () => { h.flags.jar = true; G.save(); W.log('You send the jar up the pipe to the works, wrapped in your spare shirt.', 'c-good'); W.log('Brannoch will want something for his trouble. It\'s in the order book.', 'c-acc'); console.log('[night] jar taken'); } }, { label: 'leave it', fn() {} }]);
  }
  const thing = (id, x, y, glyph, color, name, desc, more) => Object.assign({ kind: 'thing', id, x, y, glyph, color, name, desc, solid: true, verb: null }, more);
  // only there in the light, or only in the dark: `inLight` true or false
  const some = (id, x, y, glyph, color, name, desc, inLight, more) => thing(id, x, y, glyph, color, name, desc, Object.assign({ inLight, solid: false }, more));
  const node = (k) => N.NODES[k], hookOf = (k) => ({ kind: 'thing', id: 'ns_hook_' + k, hook: k, x: k === 'desk' ? 140 : node(k)[0], y: k === 'desk' ? 55 : node(k)[1] - node(k)[3], solid: true, glyph: 'J', color: '#c8b088', name: 'a hook', verb: (e) => (here() && (here()._n.lamps.includes(k) || (k === N.LAMPS[1].cold && here()._n.lamps[1] === 'cold')) ? 'take' : 'hang the lamp on'), onBump: onHook });
  const hookNodes = [...new Set(N.LAMPS.flatMap((l) => l.hooks.concat(l.cold || [])))];

  G.registerNote({ id: 'n_nightstore', cat: 'places', title: 'the night store', text: () => 'Behind the iron door at the end of the brass galleries, where the works kept nights in jars and lent them out.\n\nThe nights have got out. **Where the store\'s own light falls it\'s a store, and where it doesn\'t it\'s an orchard at night.** A **shelf** is only there in the light and a **tree** is only there in the dark, so there\'s usually a way through one or the other. My own lamps go out at the door. The store\'s lamps can be carried, but they only hang on hooks.\n\nThe moths are ledgers when they\'re lit.' + (hs() && hs().keeper ? '\n\nThe Keeper has sat down.' : '') });
  G.registerSecret('works_firstnight', 'the first night in a jar');
  const TILE = (name, desc, more) => Object.assign({ tile: '_', name, glyph: ' ', color: '#5a5048', desc }, more), say = (z, x, y, a, b) => W.log(lit(z, x, y) ? a : b, 'muted');
  const gapTile = (kind) => ({ tile: '#', opaque: false, name: kind === 'T' ? 'a tree' : 'a shelf', glyph: ' ', color: '#8a8070', desc: kind === 'T' ? 'There\'s a tree here in the dark, and nothing in the light.' : 'There\'s a shelf here in the light, and nothing in the dark.', solid: (z, x, y) => !!z._n && shut(z, x, y),
    onBump: (z, x, y) => W.log(kind === 'T' ? 'A tree, with cold bark. It\'s only here in the dark.' : kind === 'N' ? (lit(z, x, y) ? 'A shelf, and a heavy one. It\'s only here in the light.' : 'A shelf. There\'s no light on it, but it\'s still here, and somewhere behind the wall a lamp on a bracket is buzzing.') : 'A shelf full of jars. It\'s only here in the light.', 'muted') });
  G.registerZone({
    id: ZID, name: 'the night store', scale: 2, map: N.build(G.mapkit), ambient: 1, ambientColor: '#ffffff', sky: false, dayDark: true, music: 'lantern-works', spawn: { x: 156, y: 57 }, entries: { door: { x: 156, y: 57 } }, respawn: { x: 150, y: 57 }, lampKey, paint, flashShows: true,
    hudLine: (z) => (NS.hud && NS.hud(z)) || (held(z) >= 0 ? ['in your hand', LAMPN[held(z)]] : ['in your hand', 'nothing, so it\'s ' + (lit(z, z.player.x, z.player.y) ? 'the store' : 'the orchard') + ' you\'re in']),
    legend: {
      '#': { tile: '#', name: 'brick', color: ['#5a4640', '#52403a'], desc: 'Brick. It\'s the same by day and by night.' },
      '%': { tile: '#', opaque: false, name: 'racks', glyph: ' ', color: '#6a5a4a', desc: 'Racks of jars in the light and thick hedge in the dark. There\'s no way through either.', onBump: (z, x, y) => say(z, x, y, 'Racks of jars, floor to ceiling, each with a night in it and a label.', 'A hedge, thick and wet.') },
      '.': TILE('the floor', 'Floorboards in the light and grass in the dark.'), S: gapTile('S'), T: gapTile('T'), N: gapTile('N'),
      '~': { tile: '#', opaque: false, name: 'reeds', glyph: ' ', color: '#46607a', desc: 'Black water with reeds standing in it.' }, c: { tile: '#', opaque: false, name: 'black water', glyph: ' ', color: '#2a3a5a', desc: 'A lane of open water between the reeds.' }, 0: { tile: '#', opaque: false, name: 'a stone', glyph: ' ', color: '#8a92a8', desc: 'A flat stone, just above the water.' },
      h: { tile: '#', opaque: false, name: 'a hedge', glyph: ' ', color: '#4a7070', desc: 'A long hedge.' },
    },
    entities: [
      { kind: 'exit', id: 'ns_out', x: 161, y: 57, glyph: '+', color: '#b07a40', name: 'the iron door', desc: 'The door back to the waterworks.', to: DARK.ZID, at: 'night' },
      { kind: 'sign', id: 'ns_rules', x: 158, y: 52, glyph: '¶', color: '#e8d0a0', name: 'the rules of the store', text: 'THE NIGHT STORE\n\nNO NAKED LIGHTS. Works lamps, sparks and flares will go out at the door. Please don\'t argue with it.\nA peg is provided for gas lamps.\nThe store\'s lamps belong on the store\'s hooks.\nNights are lent for one night.' },
      thing('ns_peg', 160, 52, '¬', '#c8b088', 'a peg', 'A peg by the door, with a brass plate that says GAS LAMPS.', { onBump: () => W.log(G.has('gaslamp') ? 'You hang your gas lamp on the peg. It will be here when you go out.' : 'A peg by the door, with a brass plate that says GAS LAMPS.', 'muted') }),
      ...[137, 138, 139, 141, 142, 143].map((x, k) => thing('ns_top' + k, x, 55, '▬', '#c89858', 'the counter', 'A long counter, worn smooth in the middle.')),
      { kind: 'sign', id: 'ns_ledger', x: 138, y: 54, glyph: '≡', color: '#f0e0b8', name: 'the ledger', text: LEDGER }, thing('ns_bell', 139, 54, '∩', '#ffe08a', 'a bell', 'A brass bell for getting somebody\'s attention.', { verb: 'ring', onBump: (e, z) => ring(z) }),
      thing('ns_jar', 142, 54, 'U', '#b8d0f0', 'an empty jar', '', { verb: 'look at', desc: jarText, onBump: takeJar }),
      ...hookNodes.map(hookOf),
      ...N.BRACKETS.map((b, k) => thing('ns_br' + k, node(b.at)[0] - 4, node(b.at)[1] - 2, 'O', '#6a6458', '', 'A lamp on a bracket, with a ' + BR[k].name + ' cut into the glass. It\'s too high to reach.', { bracket: k })),
      ...N.BRACKETS.map((b, k) => thing('ns_cord' + k, node(b.cord)[0] + 4, node(b.cord)[1] - 2, '¡', BR[k].color, 'a cord with a brass ' + BR[k].name, 'A cord going up into the dark, with a brass ' + BR[k].name + ' on the end of it.', { cord: k, verb: 'pull', onBump: onCord })),
      door('ns_dpath', N.DOORS.path[0], N.DOORS.path[1], { name: 'a door marked STAFF', desc: 'A door marked STAFF.', onBump: staffDoor }), door('ns_dcounter', N.DOORS.counter[0], N.DOORS.counter[1], { name: 'a door marked STAFF', desc: 'A door marked STAFF.', onBump: staffDoor }),
      door('ns_dshelf', N.DOORS.shelf[0], N.DOORS.shelf[1], { name: 'a door marked THE LONG SHELF', desc: 'A door marked THE LONG SHELF.', onBump: (e, z) => { if (z.player.y <= N.DOORS.shelf[1]) return W.log('A door marked THE LONG SHELF. It\'s bolted on the other side.', 'muted'); st().shelf = true; openDoor(z, 'ns_dshelf'); G.save(); W.log('You draw the bolt. It opens on the staff passage.', 'c-good'); } }),
      ...[['in1', 'ns_m1'], ['b4', 'ns_m2'], ['c2', 'ns_m3']].map(([room, id]) => ({ kind: 'enemy', enemy: 'gmoth', id, x: node(room)[0], y: node(room)[1] + 1, room, when: () => !hs().keeper })),
      ...[[73, 12], [73, 38]].map(([x, y], k) => ({ kind: 'enemy', enemy: 'gmoth', id: 'ns_m' + (4 + k), x, y, rect: { x0: 73, x1: 74, y0: y - 6, y1: y + 6 }, when: () => !hs().keeper })),
      { kind: 'nsmall', id: 'ns_small', x: 120, y: 57, hidden: true },
      some('ns_coat', 154, 66, '¥', '#a89080', 'a row of coats', 'Winter coats, all buttoned up on their hangers. Behind them the cupboard goes on for longer than it should.', true), some('ns_coat2', 154, 66, '♣', '#5a8088', 'a row of small trees', 'Small trees in a row, each with its branches held close. One has a name tape in it.', false),
      thing('ns_bed', 138, 66, '╤', '#8a7ab0', 'a bed', 'A bed made up on the grass, with a miner\'s helmet hung on the end of it. It\'s been slept in, and there\'s a tally on the pillow that says JORY.'),
      some('ns_owl', 158, 27, '°', '#f0e8c0', 'an owl', 'An owl, asleep. There\'s a luggage label on its foot that says ORRIN, BABY.', false), some('ns_steps', 152, 14, 'H', '#c8a070', 'a pair of library steps', 'A pair of steps on wheels, for the top shelves.', true),
      some('ns_pear', 118, 27, '♠', '#c8d8f0', 'a pear tree', 'The pears are cold and quite black, and there\'s a star in each of them where the core would be.', false), some('ns_box', 101, 7, '□', '#d8b888', 'a box of labels', 'Labels, not yet written on. The printed ones say CLEAR, CLOUDY and WITH FOXES.', true),
      { kind: 'chest', id: 'ns_tin', x: 158, y: 7, name: 'a lost property tin', fireflies: 9000, text: 'A tin marked LOST PROPERTY. There are nine thousand fireflies in it, all of them handed in.' },
      thing('ns_first', 99, 39, 'U', '#a8b8ff', 'a jar on a shelf by itself', '', { verb: 'read', light: { radius: 3, color: '#8a9aff', intensity: 0.7 }, desc: 'A jar on a shelf by itself. It\'s small, and not very well made.', onBump: () => { G.ui.say('the first night', 'A small jar, not very well made, with a night in it. You can see the corner of a field and a gate.\n\nThe label is in the same handwriting as the plate on the statue in the square: "The first one. It was only a Tuesday, but I liked it. H. Mere."', [{ label: 'put it back', fn() {} }]); if (!st().first) { st().first = true; G.findSecret('works_firstnight'); G.gain(12000); W.log('Twelve thousand fireflies have been keeping it company, and they come away with you.', 'c-ff'); G.save(); } } }),
    ],
    // each room of the shop is kept whole in the view
    viewIn: (z, x, y) => (part(x, y) !== 'shop' ? null : y <= 33 ? [76, 1, 161, 31] : y <= 43 ? [94, 33, 161, 46] : [115, 46, 163, 72]),
    camera: (z, x, y) => (part(x, y) === 'pond' && y >= P.bank[0] - 1 ? [0, -9 * G.clamp((74 - x) / 8, 0, 1)] : [0, 0]),   // by the pond it looks up at the water
    onEnter(z) {
      // coming in puts the lamps back on their own hooks. A save made further in keeps them where they were: with the lamp gone from there, two of the rooms would have no way out
      const s = st(), p0 = z.player, far0 = part(p0.x, p0.y) === 'shop' && !['door', 'desk'].includes(nodeAt(p0.x, p0.y)) && s.lamps;
      const n = z._n = { raw: NS.rows, lamps: far0 ? s.lamps.slice() : N.LAMPS.map((l) => l.from), on: s.on.slice(), darks: [], gap: new Map(), src: [], trail: [], from: null, blink: 0, moon: null };
      for (const g of N.GAPS) if (g.k !== '.') for (let y = g.y0; y <= g.y1; y++) for (let x = g.x0; x <= g.x1; x++) n.gap.set(y * z.w + x, g);
      W.fx.clear(z); DARK.reset(); change(z); if (s.back) { openDoor(z, 'ns_dpath'); openDoor(z, 'ns_dcounter'); } if (s.shelf) openDoor(z, 'ns_dshelf');
      handLamp(z);
      for (const f of NS.enters) f(z);
      // a save made in a gap that has shut again since (a trolley's night, a bay he has lit): back to the side you came in by, and not to the counter
      const b = s.from; if (b && z.tileSolid(p0.x, p0.y) && far(p0.x, p0.y, b[0], b[1]) < 40 && !z.tileSolid(b[0], b[1])) { n.from = b; stepOut(z); }
      half(z); G.discover('n_nightstore');
      W.logOnce('night:first', 'Your lamp goes out as you step in. There\'s a shop counter with a lamp on it, and all round the edge of the lamplight there are trees.', 'c-acc'); console.log('[night] entered; bracket lamps', n.on.join());
    },
    onFrame(z, dt) {
      const n = z._n, p = z.player; DARK.cool(dt); if (z.dying) return; half(z);
      const moved = n.px !== p.x || n.py !== p.y; if (moved) { n.px = p.x; n.py = p.y; const ch = n.raw[p.y][p.x]; if (ch !== 'S' && ch !== 'T' && ch !== 'N') n.from = [p.x, p.y]; else if (n.from) st().from = n.from; }   // the last bit of floor before a gap is saved: see onEnter
      if (moved && held(z) >= 0) relight(z); follow(z); for (const f of NS.frames) f(z, dt); if (NS.fight) NS.fight(z, dt);
    },
  });
  // the lamp in your hand. The fight clears the pictures over the map, and puts this one back
  const handLamp = NS.handLamp = (z) => W.fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen, t, k, zz) { if (held(zz) >= 0) { const p = zz.player; pen.put(p.x + 1, p.y, 'ö', [255, 224, 150]); } } });
  // what's only there lit or only there dark
  function half(z) { for (const e of z.entities) if (e.inLight !== undefined) e.hidden = lit(z, e.x, e.y) !== e.inLight; }
  // the one hint, until you're past the first aisle
  NS.frames.push((z) => { if (st().told || z.player.y > 43) return; st().told = true; if (/^Where the store/.test(W.hintLine || '')) W.hintLine = null; });
  NS.rows = N.build(G.mapkit); NS.st = st; NS.held = held; NS.openDoor = openDoor;
  DARK.ZONES.push(ZID);
  // a flash shows you the store for a blink. It's a look, and it never counts
  G.on('flash', (z) => { if (z && z.id === ZID && z._n) { z._n.blink = z.t + 0.45; W.logOnce('night:flash', 'For a blink the orchard is a store, with aisles and numbers on the shelves, and then it\'s an orchard.', 'muted'); } });

  // ---------------------------------------------------------------- the iron door at the end of the brass galleries
  const V = G.data.zones[DARK.ZID], E = N.OUTSIDE; V.entries = Object.assign(V.entries || {}, { night: { x: E.x, y: E.y + 1 } });
  V.entities.push({ kind: 'thing', id: 'dk_night', x: E.x, y: E.y, solid: true, glyph: '+', color: '#8a94c0', name: 'an iron door', verb: () => (hs().nightKey ? 'go through' : 'read'), desc: 'An iron door with white letters on it: NIGHT STORE. KEEP SHUT.', onBump: (e, z) => {
    if (z._stand) return; if (hs().nightKey) { if (!hs().flags.nightOpen) { hs().flags.nightOpen = true; W.log('Wen\'s key turns as if somebody had oiled the lock this morning.', 'c-good'); } G.enterZone(ZID, 156, 57); return; }
    G.ui.say('an iron door', 'An iron door with white letters on it: NIGHT STORE. KEEP SHUT.\n\nThere\'s a slip of paper sticking out from under it. "One night, clear. Overdue 14,610 days. Please return to the counter."', [{ label: 'push it back under', fn() {} }]);
  } });
})();
