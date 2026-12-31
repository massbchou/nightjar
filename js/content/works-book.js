// The order book (tab `workbook`, key O): the works' quests as a board of boxes joined by lines, the works' own numbers and switches,
// and what every material is, where it comes from and what it's for. Design: docs/wiki/73-works-quests.md. It only draws: the quests are
// in works-quests.js, who writes and what the buttons do in works-trade.js (G.trade). Owner, 2026-12-10: "the questbook style design
// that minecraft modpacks have with nodes"; 2026-12-26: "good looking and easy to navigate". Logs: '[book]'.
(function () {
  const H = window.HALL_CORE, T = window.HALL_TUNING, WQ = window.WORKS_QUESTS, W = G.world, esc = G.esc, fmt = G.fmt, hs = () => G.hall.state(), TR = G.trade;
  const n1 = (n) => (n < 10 ? String(Math.round(n * 10) / 10) : fmt(n)), BOOK = G.book = {}, NM = G.hall.NAME;
  const btn = (act, label, cls, key) => '<button data-act="' + act + '"' + (key ? ' data-key="' + key + '"' : '') + ' class="btn ' + (cls || '') + '">' + esc(label) + '</button>';
  const bar = (at, of, n) => { const k = Math.max(0, Math.min(n, Math.floor(at / of * n))); return '<span class="c-acc">' + '█'.repeat(k) + '</span><span class="qb-faint">' + '░'.repeat(n - k) + '</span>'; };

  // ---------------------------------------------------------------- the board
  const CW = 7, RH = 4;   // a box is 5 by 3, with a gap of 2 across and 1 down
  const BOX = { 1: '│', 4: '│', 5: '│', 2: '─', 8: '─', 10: '─', 6: '┌', 12: '┐', 3: '└', 9: '┘', 7: '├', 13: '┤', 14: '┬', 11: '┴', 15: '┼' };
  function board(h, ch, sel) {
    const L = WQ.Q.filter((q) => q.ch === ch), Wd = Math.max(...L.map((q) => q.x)) * CW + 6, Hd = Math.max(...L.map((q) => q.y)) * RH + 4;
    const grid = (v) => Array.from({ length: Hd }, () => new Array(Wd).fill(v)), mask = grid(0), lit = grid(false), cell = grid(null), st = {};
    for (const q of L) st[q.id] = WQ.state(h, q);
    // a line, cell by cell, as which sides it leaves each cell from (up 1, right 2, down 4, left 8), so lines that meet join up
    const run = (pts, on) => { for (let i = 1; i < pts.length; i++) { let [x, y] = pts[i - 1]; const [tx, ty] = pts[i], dx = Math.sign(tx - x), dy = Math.sign(ty - y); while (x !== tx || y !== ty) { mask[y][x] |= dx > 0 ? 2 : dx < 0 ? 8 : dy > 0 ? 4 : 1; x += dx; y += dy; mask[y][x] |= dx > 0 ? 8 : dx < 0 ? 2 : dy > 0 ? 1 : 4; if (on) lit[y][x] = lit[y - dy][x - dx] = true; } } };
    const lines = []; for (const q of L) for (const a of q.after) lines.push([WQ.BY[a], q]);
    lines.sort((a, b) => (st[a[0].id] === 'done') - (st[b[0].id] === 'done'));   // the lit ones on top
    for (const [a, b] of lines) {
      const on = st[a.id] === 'done' || st[a.id] === 'ready', ax = a.x * CW, ay = a.y * RH + 1, bx = b.x * CW, by = b.y * RH + 1;
      if (a.x === b.x) run(b.y > a.y ? [[ax + 2, ay + 1], [ax + 2, by - 1]] : [[ax + 2, ay - 1], [ax + 2, by + 1]], on);
      else if (b.x === a.x + 1) run([[ax + 4, ay], [bx - 1, ay], [bx - 1, by], [bx, by]], on);
      else { const lane = b.y < a.y ? ay - 2 : ay + 2; run([[ax + 4, ay], [ax + 5, ay], [ax + 5, lane], [bx - 1, lane], [bx - 1, by], [bx, by]], on); }
    }
    for (const q of L) {
      const s = st[q.id], x = q.x * CW, y = q.y * RH, me = q.id === sel, B = me ? ['╔═══╗', '║ ' + (s === 'hidden' ? '?' : q.icon) + ' ║', '╚═══╝'] : ['┌───' + (s === 'done' ? '✓' : s === 'ready' ? '!' : '┐'), '│ ' + (s === 'hidden' ? '?' : q.icon) + ' │', '└───┘'];
      for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) cell[y + j][x + i] = { ch: B[j][i], cls: 'qb-n qb-' + s + (me ? ' qb-sel' : '') + (j === 1 && i === 2 ? ' qb-i' : ''), id: q.id };
    }
    return cell.map((row, y) => { let o = ''; for (let x = 0; x < Wd;) { const k = (i) => (row[i] ? row[i].cls + row[i].id : mask[y][i] ? (lit[y][i] ? 'on' : 'off') : ''), a = k(x); let t = '', c = row[x]; while (x < Wd && k(x) === a) { t += row[x] ? row[x].ch : BOX[mask[y][x]] || ' '; x++; } o += c ? '<span class="' + c.cls + '" data-act="see:' + c.id + '">' + esc(t) + '</span>' : a ? '<span class="qb-l qb-l' + a + '">' + t + '</span>' : t; } return o; }).join('\n');
  }

  // ---------------------------------------------------------------- one quest
  const wants = (h, o) => { const n = H.need(h, o), L = n.rate ? [['light a minute', h.best, n.rate]] : []; for (const k of ['light', 'sand', 'brass', 'coal', 'glass', 'ore', 'iron', 'night']) if (n[k]) L.push([NM[k], k === 'light' ? h.light : h.goods[k] || 0, n[k], k]);
    if (n.heart) L.push([h.heart ? 'the Bloom\'s heart' : 'something that would do for a spring', h.heart ? 1 : 0, 1]); if (n.sea) L.push(['a big piece of sea glass', Object.keys(h.sea || {}).length ? 1 : 0, 1]); if (n.keeper) L.push(['the slip for Wen\'s jar', h.keeper ? 1 : 0, 1]); return L; };
  const LATER = {
    gas: 'The dry tap by the iron door in the waterworks has started to tick. Old Gulp, at the bottom of the village well, has always had plenty of gas.', post: 'There ought to be ore under the works as well, behind the iron door in the waterworks.',
    winch: 'Hester has something to ask about the mine, once somebody has moved the boulder off the front of it.', evening: () => (G.flag('dawn') ? 'The mine cage goes up as well as down now. There\'s a lookout at the top.' : 'The lamp is for the peak, and the Nightjar is sitting on it. You\'ll have to beat it first.'), cupboard: 'Brannoch would like to see one of the jars from the night store.',
  };
  const later = (h) => { const o = H.order(h); if (o) return 'Whoever this is will wait. ' + TR.WHO[o.id].who.replace(/^Nim and Pim$/, 'The twins') + (TR.WHO[o.id].who === 'Nim and Pim' ? ' have' : ' has') + ' asked for something first, and you can always say "not now" to that.'; const w = H.held3(h), t = w && (w.why === 'flag' ? LATER[w.id] : LATER[w.why]); return (typeof t === 'function' ? t() : t) || 'Nobody has asked for this yet.'; };
  const WHY = { farroad: () => (!hs().figure ? 'They go into the ring, and nobody in the valley knows what\'s on the other side of it. Old Wen might, if there were a night dark enough to see by.' : G.flag('twLogOpen') ? '' : 'Old Wen\'s Hand points at the twilight wood. The beetles in there have been shut out of their own log, and they won\'t carry anything until somebody lets them in.'), saw: () => (G.flag('dawn') ? '' : 'The cage goes up already, but the Nightjar is sitting on the peak. This has to wait until you\'ve beaten it.') };   // what the quest itself can't know (works-quests.js has no G)
  function detail(h, q) {
    const s = WQ.state(h, q), L = [], p = (t, c) => L.push('<div class="' + (c || '') + '">' + t + '</div>');
    if (s === 'hidden') { p('?', 'qb-title'); p('You haven\'t got this far yet.', 'muted'); return L.join(''); }
    p('<span class="qb-badge">' + esc(q.icon) + '</span> ' + esc(q.title), 'qb-title');
    if (q.order) {
      const w = TR.WHO[q.order], o = T.ORDERS.find((x) => x.id === q.order);
      if (s === 'later') { p(esc(later(h)), 'muted'); if (o.need.rate) p('<table><tr><td>light a minute</td><td class="' + (h.best >= o.need.rate ? 'c-good' : 'c-ff') + '">' + fmt(Math.floor(Math.min(h.best, o.need.rate))) + ' / ' + fmt(o.need.rate) + '</td><td>' + bar(h.best, o.need.rate, 8) + '</td></tr></table>', 'qb-want'); return L.join(''); }
      p(esc(w.who), 'c-acc'); p('"' + esc(w.text) + '"');
      if (s !== 'done') p('<table>' + wants(h, o).map(([name, at, of, k]) => '<tr><td>' + (k ? '<span class="qb-m" data-act="mat:' + k + '">' + esc(name) + '</span>' : esc(name)) + '</td><td class="' + (at >= of ? 'c-good' : 'c-ff') + '">' + fmt(Math.floor(Math.min(at, of))) + ' / ' + fmt(of) + '</td><td>' + bar(at, of, 8) + '</td></tr>').join('') + '</table>', 'qb-want');
      p('<span class="muted">' + (s === 'done' ? 'paid with ' : 'pays with ') + '</span>' + esc(w.pays));
      if (s === 'open' && o.need.rate > h.best && H.count(h, 'bench')) { const f = H.flow(h); p('<span class="muted">held back by </span>' + esc(G.hall.held(f)) + (G.hall.PAIR[f.weak] && h.recipes[f.weak] && !H.paired(h, f.weak) ? '<br><span class="muted">' + esc(G.hall.PAIR[f.weak]) + ' help each other</span>' : '')); }
      if (s === 'open' && h.keep === 'next' && h.light < (o.need.light || 0)) p('Ida sells less while this is being saved for.', 'muted');
      if (s === 'open') p(btn('fill:' + q.order, 'send it', H.orderLacks(h, o) ? 'cant' : 'ffbtn qb-go') + btn('away:' + q.order, 'not now'));
      if (s === 'away') p(btn('back:' + q.order, 'ask ' + w.who + ' back', 'qb-go'));
    } else {
      const at = WQ.at(h, q); p('<table><tr><td>' + esc(q.goal) + '</td><td class="' + (at >= WQ.of(h, q) || s !== 'open' ? 'c-good' : 'c-ff') + '">' + fmt(s === 'open' ? at : WQ.of(h, q)) + ' / ' + fmt(WQ.of(h, q)) + '</td>' + (s === 'open' && WQ.of(h, q) > 1 ? '<td>' + bar(at, WQ.of(h, q), 8) + '</td>' : '') + '</tr></table>', 'qb-want');
      p(esc((WHY[q.id] && WHY[q.id]()) || q.why));
      const P = q.pick || [q.gives];
      if (s === 'done') p('Done.', 'muted');
      else if (s === 'ready') p((q.pick ? '<span class="muted">choose one</span><br>' : '') + P.map((g, i) => btn('claim:' + q.id + (q.pick ? ':' + i : ''), (q.pick ? '' : 'take ') + TR.giveText(h, g), 'ffbtn' + (q.pick ? '' : ' qb-go'))).join(q.pick ? '<br>' : ''));
      else p('<span class="muted">pays with </span>' + P.map((g) => esc(TR.giveText(h, g))).join('<span class="muted"> or </span>'));
    }
    if (s === 'open') p(btn('follow:' + q.id, h.follow === q.id ? 'stop following' : 'follow', 'qb-quiet', 'f'));
    return L.join('');
  }
  function door(h) {
    if (h.square < 2) return ''; const c = h.caller; if (!c) return '<div class="qb-door muted">Nobody is at the door just now.</div>';
    const [who, text] = TR.callerOf(c); return '<div class="qb-door"><span class="c-acc">' + esc(who) + '</span> <span class="muted">is at the door:</span> "' + esc(text) + '"<br><span class="muted">wants</span> <span class="' + (h.light >= c.light ? 'c-good' : 'c-ff') + '">' + fmt(c.light) + ' candles</span> <span class="muted">· pays with</span> ' + esc(TR.paysWith(c)) + ' ' + btn('serve', 'send them', h.light >= c.light ? 'ffbtn' : 'cant') + btn('dismiss', 'say no', 'qb-quiet') + '</div>';
  }
  function quests(h, ch) {
    const wait = WQ.waiting(h), easy = wait.filter((q) => !q.pick && !q.gives.level).length;
    return '<div class="qb-row"><pre class="qb-board">' + board(h, ch, sel[ch]) + '</pre><div class="qb-detail">' + detail(h, WQ.BY[sel[ch]]) + '</div></div>' + (easy > 1 ? '<div>' + btn('claimall', 'take ' + easy + ' rewards at once', 'ffbtn') + '</div>' : '') + (ch === lastCh(h) && END(h) && WQ.Q.every((q) => q.ch !== ch || WQ.state(h, q) === 'done') ? '<div class="qb-door muted">' + esc(END(h)[1]) + '</div>' : '') + door(h);
  }
  // a chapter with nothing left in it says where the next one starts: [on the side panel, in the book]
  const lastCh = (h) => WQ.CH.filter((c) => c[2](h)).pop()[0];
  const END = (h) => ({ wax: ['the whispering wood', 'That\'s everything for now. The next chapter starts in the whispering wood, once the thing in the Hollow Tree is dealt with.'], glass: ['the old mine', 'That\'s everything for now. The next chapter starts at the bottom of the old mine.'], round: H.roofOpen(h) ? ['lamps on the roof', 'That\'s every order there is for now. Ida can put what\'s left over into lamps for the roof. That\'s on the works page.'] : null })[lastCh(h)] || null;

  // ---------------------------------------------------------------- the works: numbers and switches
  function works(h) {
    const L = [], cap = H.cap(h), f = H.flow(h), roofing = h.keep !== null && !!(h.roof && h.roof.on), head = (t) => '<div class="qb-h">' + t + '</div>', row = (...c) => '<tr>' + c.map((x) => '<td>' + x + '</td>').join('') + '</tr>', m = (t) => '<span class="muted">' + t + '</span>';
    L.push('<table>' + row(m('light a minute'), '<b class="c-ff">' + n1(h.rate.made) + '</b>', m('best ' + n1(h.best) + ' kept up') + (H.blowing(h) ? ' <span class="c-good">x2 while Bellows blows</span>' : ''))
      + row(m('posts burn'), n1(H.burning(h)), m('a minute')) + row(m(roofing ? 'for the roof' : 'Ida sells'), roofing ? n1(h.rate.roof || 0) : h.keep === null ? 'none' : n1(h.rate.sold), roofing ? m('a minute') : h.keep === null ? '' : m('a minute, for ' + G.rateText(h.rate.sold * H.price(h), 'own') + ' fireflies. The more there are, the less each one fetches'))
      + '</table>' + (H.count(h, 'bench') ? '<div>' + m('held back by ') + esc(G.hall.held(f)) + (f.weak === 'ore' ? m('. ' + G.hall.PIPEHINT) : '') + '</div>' : ''));
    const sv = G.hall.savedFor(h); if (sv.length && H.count(h, 'pot')) L.push('<div class="muted">Half the ' + sv.join(' and ') + ' is being put by for the order.</div>');
    L.push('<div>' + m('Ida ') + btn('keep:next', 'sells what\'s left over', h.keep === null || roofing ? '' : 'qb-on') + (H.roofOpen(h) ? btn('keep:roof', 'puts it on the roof', roofing ? 'qb-on' : '') : '') + btn('keep:null', 'sells none', h.keep === null ? 'qb-on' : '') + (h.keep === null ? '' : m(' leaves ' + fmt(H.keepOf(h)) + ' on the shelf')) + '</div>');
    if (H.roofOpen(h)) { const R = h.roof || { n: 0, at: 0 }, c = H.roofCost(h), per = roofing ? h.rate.roof || 0 : 0, mins = (c - R.at) / per; L.push(head('lamps on the roof') + '<div>' + (R.n ? '<span class="c-good">+' + G.rateText(H.roofPays(h), 'own') + ' fireflies a second</span>' + m(' from ' + R.n + (R.n > 1 ? ' rows' : ' row')) : m('Fireflies would come to them from all over the valley.')) + '</div><table>' + row(m('next row'), n1(R.at) + ' / ' + n1(c) + ' light', bar(R.at, c, 12), '<span class="c-good">+' + G.rateText(T.ROOF.ff, 'own') + ' a second</span>', per > 1 ? m(mins < 90 ? 'about ' + Math.ceil(mins) + ' min' : 'about ' + Math.round(mins / 60) + ' hours') : '') + '</table>'); }
    const up = H.ahead(h).slice(0, 3), name = (o) => { const q = WQ.Q.find((x) => x.order === o.id); return WQ.state(h, q) === 'hidden' ? '?' : q.title; }; if (up.length) L.push(head('bigger jobs') + '<table>' + up.map(([o, n]) => row(m(esc(name(o))), fmt(n) + ' light a minute', bar(h.best, n, 8))).join('') + '</table>');
    const won = Object.keys(T.POSTS).filter((k) => h.posts[k]);
    L.push(head('lamp posts') + (won.length ? '' : '<div class="muted">None lit yet. The hatch is in the middle of the hall.</div>'));
    if (won.length) L.push('<table class="qb-posts">' + won.map((k) => { const p = T.POSTS[k], q = h.posts[k];
      if (p.out) return row('', p.name, m('burns none'), '+' + fmt(H.postSends(h, k)) + ' ' + NM[p.good], '');
      const does = p.pump ? 'x2 all the other posts' : p.bellows ? 'x2 charcoal' : p.cast ? 'gas for ' + T.GAS.cast + ', x2 ore' : '+' + fmt(H.postSends(h, k)) + ' ' + NM[p.good];
      const note = !q.on ? (q.dim ? '<span class="c-bad">went dark: no candles</span>' : '') : q.warm > 0 ? m('warming up, ' + q.warm + ' s') : p.good && h.goods[p.good] >= cap - 0.5 ? '<span class="c-bad">shelf full</span>' : !p.fixed && q.up === (q.max || 0) && q.max < T.TURNS ? m('win it again to turn it up more') : '';
      return row(btn('post:' + k, q.on ? 'put out' : 'light', q.on ? '' : 'ffbtn'), p.name, '<span class="' + (q.on ? 'c-ff' : 'muted') + '">-' + fmt(H.postLight(h, k)) + ' light</span>', '<span class="' + (q.on ? 'c-good' : 'muted') + '">' + does + '</span>', (q.max ? btn('turn:' + k + ':-1', '-', q.up ? '' : 'cant') + btn('turn:' + k + ':1', '+', q.up < q.max ? '' : 'cant') : '') + note); }).join('') + '</table>');
    if (h.three && H.gas(h) && h.pipes) { const P = H.piped(h), gas = H.gas(h), c = H.pipeCost(h), left = H.left(h, 'pipe');
      L.push(head('gas') + '<div><span style="color:#8ab8ff">' + '■'.repeat(Math.min(gas, P.users)) + '</span><span class="muted">' + '□'.repeat(Math.max(0, gas - P.users)) + '</span> ' + P.users + ' of ' + gas + ' machines' + (P.users > gas ? ' <span class="c-bad">too many: each gets ' + Math.round(P.press * 100) + '%</span>' : '') + m(' · pipe ' + (h.pipes - left) + ' of ' + h.pipes + ' laid') + '</div>');
      if (h.orders.forge) L.push('<div>' + (h.wantPipe ? btn('pipe:0', 'never mind the pipe') + m(' half the iron is put by for it') : btn('pipe:1', 'ask for ' + T.PIPE.n + ' more pipe', 'ffbtn')) + m(' ' + c.iron + ' iron, ' + c.brass + ' brass') + (c.iron > cap && h.goods.iron < c.iron ? ' <span class="c-bad">the shelf only holds ' + fmt(cap) + ' iron</span>' : '') + '</div>'); }
    if (h.posts.c3) { const min = (s) => Math.ceil(s / 60) + ' min', b = H.blowing(h), z = h.secs < (h.blowNext || 0); L.push(head('Bellows') + '<div>' + (b ? '<span class="c-good">x2 everything</span>' + m(', ' + min(h.blowTill - h.secs) + ' left') : z ? m('asleep for another ' + min(h.blowNext - h.secs)) : btn('blow', 'feed it', h.goods.coal < T.BLOW.coal ? 'cant' : 'ffbtn') + m(' ' + T.BLOW.coal + ' charcoal · x2 everything for ' + T.BLOW.secs / 60 + ' min')) + '</div>'); }
    if (h.walk) { const r = H.round(h), n = r.n; L.push(head('the evening round') + '<div>' + n + ' of ' + H.KINDS.length + ' kinds of machine ' + m('called on') + (h.hooks ? m(', ') + r.twice + m(' of them twice') : '') + m(' · ') + '<span class="c-good">x' + H.roundWorth(r, h).toFixed(1) + ' light</span></div>'); }
    if ((h.darkSky || 0) >= 3) L.push(head('a jar of night') + '<div>' + (G.has('nightjarred') ? m('You have one with you.') : btn('jar', 'put a night in a jar', (h.goods.night || 0) >= G.quiet.JAR ? 'ffbtn' : 'cant') + m(' ' + G.quiet.JAR + ' nights · uncork it out of doors in the valley')) + '</div>');
    if (G.hall.report) L.push(head('the last time you were away') + '<div>' + G.hall.report.map(esc).join('<br>') + '</div>');
    return L.join('');
  }

  // ---------------------------------------------------------------- materials: [what it is, where it comes from, what it's for]. Where and what for are read again each time
  const has = (k) => hs().recipes[k];
  const MATS = {
    light: ['Every machine is priced in light, and one light is one candle. A lamp is worth more light than a candle.', () => 'Benches make them out of wax' + (has('glazier') ? '. Glaziers, fitters and silverers make them into lamps' : '') + '.', () => 'Orders, lighting the hall, levels from 4 on, and lamp posts. Ida sells the rest.'],
    caps: ['Mushrooms that glow.', () => 'Glowcap beds.', () => 'Hives eat two for each wax.'],
    giant: ['One glowcap as big as a table.', () => 'A bed grown into a giant cap at level 5.', () => 'Hives make fine wax out of them.'],
    wax: ['Beeswax, more or less.', () => 'Hives, out of glowcaps.', () => 'Benches.'],
    fine: ['Wax that burns longer.', () => 'Hives that eat giant caps.', () => 'Benches. It\'s worth more light than plain wax.'],
    sand: ['Clean sand from under the waterworks.', () => 'The sand posts, west of the hatch.', () => 'Moulding benches' + (has('pot') ? ', glass pots' : '') + ' and some orders.'],
    brass: ['Old fittings, melted down.', () => 'The brass posts, east of the hatch.', () => 'Levels from 6 on, and some orders.'],
    coal: ['Charcoal from under the Hollow Tree.', () => 'The charcoal posts, through the cellar north of the hatch.', () => 'Glass pots' + (has('forge') ? ', forges' : '') + (hs().posts.c3 ? ', and Bellows' : '') + '.'],
    glass: ['Clear glass.', () => 'Glass pots, out of sand and charcoal.', () => 'Glaziers put candles behind it. Some orders want it plain.'],
    ore: ['Iron ore, still in the rock.', () => 'The ore post, in the old workings.', () => 'Forges.'],
    iron: ['The works\' own iron. Tempering uses ironstone, which is the raw kind.', () => 'Forges, out of ore and charcoal. A longer pipe gets more of it out of the same ore.', () => 'Fitters\' benches, more pipe, and some orders.'],
    night: ['An hour or so of dark, in a jar.', () => 'Night cupboards' + (hs().posts.n1 ? ' and the night store' : '') + '.', () => 'Silverers put it behind lamps. Some orders want it plain.'],
  };
  for (const k in NM) if (!MATS[k]) throw new Error('[book] "' + k + '" has no materials entry');
  const known = (h) => { const S = h.seenMats || (h.seenMats = {}); for (const k in MATS) if (!S[k] && (k === 'light' || h.goods[k] > 0 || ((k === 'giant' || k === 'fine') && Object.values(h.tiles).some((t) => t.form === 'giant')))) S[k] = 1; return Object.keys(MATS).filter((k) => S[k]); };
  function materials(h) {
    const R = {}; for (const r of G.hall.stockRows()) if (!R[r.key]) R[r.key] = r;   // the gas row is filed under light as well
    const L = known(h); if (!L.includes(sel.materials)) sel.materials = L[0];
    const k = sel.materials, [is, get, use] = MATS[k], ico = (x) => '<span style="color:' + ((R[x] || {}).color || 'inherit') + '">' + esc((R[x] || {}).glyph || '·') + '</span> ';
    return '<div class="qb-row"><div class="qb-mats">' + L.map((x) => '<div class="qb-mat' + (x === k ? ' qb-sel' : '') + '" data-act="mat:' + x + '"><span>' + ico(x) + esc(NM[x]) + '</span><span class="c-ff">' + fmt(Math.floor(x === 'light' ? h.light : h.goods[x] || 0)) + '</span></div>').join('') + '</div><div class="qb-detail"><div class="qb-title">' + ico(k) + esc(NM[k]) + '</div><div>' + esc(is) + '</div><div><span class="muted">from </span>' + esc(get()) + '</div><div><span class="muted">for </span>' + esc(use()) + '</div></div></div>';
  }

  // ---------------------------------------------------------------- the page
  let el = null, sig = '', page = null, from = null; const sel = {};   // from: the page a material was looked up from; Escape goes back to it
  W.pageBack.workbook = () => { if (!from || page !== 'materials') return false; page = from; from = null; BOOK.render(true); return true; };
  const pages = (h) => WQ.CH.filter((c) => c[2](h)).map((c) => [c[0], c[1]]).concat([['works', 'the works'], ['materials', 'materials']]);
  // where the book opens: on the quest the side panel names, or one with a reward waiting
  const start = (h) => { for (const [c] of WQ.CH) { const L = WQ.Q.filter((q) => q.ch === c), q = L.find((x) => x.id === sel[c] && WQ.state(h, x) === 'open') || L.find((x) => WQ.state(h, x) === 'ready') || L.find((x) => WQ.state(h, x) === 'open') || L.find((x) => x.id === sel[c]) || L[0]; sel[c] = q.id; } };
  BOOK.show = (id) => { const h = hs(), q = WQ.BY[id]; if (q) { page = q.ch; sel[q.ch] = id; } else if (MATS[id]) { page = 'materials'; known(h); h.seenMats[id] = 1; sel.materials = id; } else if (pages(h).some((x) => x[0] === id)) page = id; };
  BOOK.open = (id) => { G.ui.unlockTab('workbook'); G.ui.switchTab('workbook'); if (id) BOOK.show(id); BOOK.render(true); };
  function html() {
    const h = hs(), P = pages(h), wait = (c) => WQ.waiting(h).some((q) => q.ch === c); if (!P.some((x) => x[0] === page)) page = P[0][0];
    return '<div class="qb-pages">' + P.map(([id, name], i) => btn('page:' + id, name + (wait(id) ? ' !' : ''), (id === page ? 'qb-on' : ''), String(i + 1))).join('') + '</div>'
      + (page === 'works' ? works(h) : page === 'materials' ? materials(h) : quests(h, page))
      + '<div class="qb-keys muted">' + (page === 'works' ? '' : 'arrows look around · ' + (page === 'materials' ? '' : 'enter takes or sends · ')) + 'o or esc closes the book</div>';
  }
  BOOK.render = (force) => { if (!el || !G.state.hall) return; const t = html(); if (!force && t === sig) return; sig = t; el.innerHTML = '<div class="qb">' + t + '</div>'; };
  const press = (act) => {
    const i = act.indexOf(':'), a = i < 0 ? act : act.slice(0, i), x = act.slice(i + 1);
    if (a === 'page') from = null; if (a === 'see') sel[page] = x; else if (a === 'page') page = x; else if (a === 'mat') { if (page !== 'materials') from = page; BOOK.show(x); } else { TR.DO[a](i < 0 ? '' : x); BOOK.check(); } TR.redraw();
  };
  // the nearest box that way; straight ahead counts for more than off to the side
  const step = (dx, dy) => { const c = WQ.BY[sel[page]], L = WQ.Q.filter((q) => q.ch === page && q !== c && (dx ? Math.sign(q.x - c.x) === dx : Math.sign(q.y - c.y) === dy)); if (!L.length) return; const far = (q) => (dx ? Math.abs(q.x - c.x) + Math.abs(q.y - c.y) * 3 : Math.abs(q.y - c.y) + Math.abs(q.x - c.x) * 3); L.sort((a, b) => far(a) - far(b)); sel[page] = L[0].id; };
  document.addEventListener('keydown', (e) => {
    if (!el || !G.ui.current() || G.ui.current().id !== 'workbook' || G.ui.dialogOpen() || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || !G.state.hall) return;   // defaultPrevented: the key has just closed a dialog over the book
    const k = e.key.toLowerCase(), D = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k], P = pages(hs());
    if (P[+k - 1]) { page = P[+k - 1][0]; from = null; }
    else if (D && page === 'materials') { const L = known(hs()), i = L.indexOf(sel.materials) + (D[0] || D[1]); sel.materials = L[(i + L.length) % L.length]; }
    else if (D && WQ.CH.some((c) => c[0] === page)) step(D[0], D[1]);
    else if (k === 'enter' && !e.repeat) { const b = el.querySelector('.qb-go'); if (!b) return; e.preventDefault(); return press(b.dataset.act); }
    else if (k === 'f' && !e.repeat) { const b = el.querySelector('[data-key="f"]'); if (!b) return; return press(b.dataset.act); }
    else return;
    e.preventDefault(); BOOK.render(true);
  });
  G.registerTab({ id: 'workbook', order: 26, label: () => { const n = G.state.hall ? WQ.waiting(G.state.hall).length : 0; return 'order book' + (n ? ' (' + n + ')' : ''); },
    init(e) { el = e; sig = ''; e.addEventListener('click', (ev) => { const t = ev.target.closest('[data-act]'); if (t) press(t.getAttribute('data-act')); }); },
    show() { from = null; const h = hs(), q = WQ.now(h); start(h); if (q) { page = q.ch; sel[q.ch] = q.id; } BOOK.render(true); } });

  // ---------------------------------------------------------------- ticking them off, wherever you are
  BOOK.check = () => {
    const h = G.state.hall; if (!h || !G.tabUnlocked('workbook')) return; const first = !h.quests, L = WQ.check(h); if (!L.length) return;
    for (const q of L) console.log('[book] quest done:', q.id);
    if (first && L.length > 3) G.ui.toast('The order book has quests in it now, and you\'ve done ' + L.length + ' of them already.'); else for (const q of L) if (!q.order) G.ui.toast('Done: ' + q.title + '. [o] for the book');
    G.save(); G.ui.renderTabs();
  };
  // the line on the side panel
  BOOK.line = () => { const h = G.state.hall; if (!h) return null; const c = h.caller, L = next() || []; return c && h.square >= 2 ? L.concat(['door', (h.light >= c.light ? 'they want ' + fmt(c.light) + ', and you have it' : 'somebody, for ' + fmt(c.light) + ' candles')]) : L.length ? L : null; };
  const next = () => {
    const h = G.state.hall, n = WQ.waiting(h).length, q = WQ.now(h); if (!q) return n ? ['next', n + ' waiting in the book'] : END(h) ? ['next', END(h)[0]] : null;
    if (q.id === 'saw' && !G.flag('dawn')) return ['next', 'beat the Nightjar'];   // the main story comes first here, and the book has to say so: a blind player thought they'd run out of game
    if (!q.order) return ['next', q.title.replace(/^(A|An|The) (?=[a-z])/, (a) => a.toLowerCase()) + (WQ.of(h, q) > 1 ? ' ' + fmt(WQ.at(h, q)) + '/' + fmt(WQ.of(h, q)) : '')];
    const L = wants(h, T.ORDERS.find((o) => o.id === q.order)), w = L.find((x) => x[1] < x[2]); return ['next', TR.WHO[q.order].who.replace(/^A page.*/, 'the peak') + ': ' + (w ? w[0] + (w[2] > 1 ? ' ' + fmt(Math.floor(w[1])) + '/' + fmt(w[2]) : '') : 'ready to send')];
  };
  // drawn again once a second, but never while a button is being pressed (a press lasts ~100 ms and would be lost)
  let down = false; window.addEventListener('mousedown', () => { down = true; }, true); window.addEventListener('mouseup', () => { setTimeout(() => { down = false; }, 0); }, true);
  G.on('tick', () => { BOOK.check(); if (!down && G.ui.current() && G.ui.current().id === 'workbook') BOOK.render(); });
  W.pageKey('o', 'workbook', (z) => (z && ['works', 'waterworks', 'roots', 'workings', 'nightstore'].includes(z.id) ? 'order book' : null));
  G.on('stockClick', (k) => { if (MATS[k]) { console.log('[book] opened from the side panel:', k); BOOK.open(k); } });
})();
