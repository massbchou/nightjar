// The 'map' tab (label 'world map'): drawn maps (sheets) of the places the player has been, and fast
// travel between them. The twilight's sheet is js/content/twilight-course.js. Agent-facing reference: docs/wiki/11-world-engine.md "World map".
//
// A zone opts in with `travel: {name, x, y, at, links?}` in its G.registerZone def:
//   name   label on the board (lowercase, like zone names)
//   x, y   where it goes, in the cells of a BOARD_W x BOARD_H board; used until it has a drawing (G.worldmap.art)
//   at     the entry name (def.entries[at]) the player arrives at
//   links  optional zone ids this node is joined to by a drawn path (either side may declare it)
//   heardIf  optional: true once the player has been told of it; drawn dim until they go
// A node shows once the player has entered that zone (G.state.travelVisited[zoneId] = true, set on
// the 'zone' event). The tab unlocks when two registered travel zones have been visited.
// Travel is allowed mid-fight (owner: the old games let you bail). It is refused (and the tab says why) while dying, while the world is
// frozen by a cutscene (G.world.frozen), or while a dialog is open or waiting on the outside tab.
(function () {
  const W = G.world;
  const BOARD_W = 60, BOARD_H = 18;
  const WM = G.worldmap = { BOARD_W, BOARD_H };
  let view = null;     // {board, msg} elements
  let msg = '';        // last refusal, shown under the board until the next show or travel

  const visitedMap = () => G.state.travelVisited || (G.state.travelVisited = {});
  WM.zones = () => Object.values(G.data.zones).filter((d) => d.travel);
  WM.known = () => WM.zones().filter((d) => visitedMap()[d.id]);
  // Saves from before the world map existed: a travel zone whose fog of war shows the player saw
  // cells there was visited. Recorded once per load, so the map is right for long-time players.
  function backfill() {
    const zm = G.state.zoneMemory || {};
    for (const d of WM.zones()) if (!visitedMap()[d.id] && zm[d.id] && zm[d.id].seen) { visitedMap()[d.id] = true; console.log('[worldmap] visited before the map existed:', d.id); }
    if (G.ui && G.ui.tabs.map && !G.tabUnlocked('map') && WM.known().length >= 2) { G.ui.unlockTab('map'); console.log('[worldmap] map unlocked: ' + WM.known().map((d) => d.id).join(', ')); }
  }
  G.on('boot', backfill); G.on('load', backfill);

  // Programmer errors in a zone's `travel` block throw with the zone id (fail loudly).
  function validate(def) {
    const t = def.travel, where = '[worldmap] zone ' + def.id + ' travel: ';
    if (!t.name || typeof t.name !== 'string') throw new Error(where + 'needs a name');
    if (!Number.isInteger(t.x) || !Number.isInteger(t.y) || t.x < 0 || t.y < 0 || t.x >= BOARD_W || t.y >= BOARD_H)
      throw new Error(where + 'x, y must be whole numbers inside the ' + BOARD_W + 'x' + BOARD_H + ' board, got ' + t.x + ',' + t.y);
    if (!t.at || !(def.entries && def.entries[t.at])) throw new Error(where + 'at "' + t.at + '" is not one of its entries');
    const p = def.entries[t.at];
    if (!W.standable(def, p.x, p.y)) throw new Error(where + 'entry "' + t.at + '" (' + p.x + ',' + p.y + ') is not a walkable cell of its map');
    for (const l of t.links || []) if (!G.data.zones[l] || !G.data.zones[l].travel) throw new Error(where + 'links to "' + l + '", which is not a travel zone');
  }

  // Record visits and unlock the tab with the second known place.
  G.on('zone', (id) => {
    const def = G.data.zones[id];
    if (!def || !def.travel) return;
    if (!visitedMap()[id]) { visitedMap()[id] = true; console.log('[worldmap] first visit to', id, '(' + def.travel.name + ')'); }
    if (!G.tabUnlocked('map') && WM.known().length >= 2) {
      G.ui.unlockTab('map');
      console.log('[worldmap] map unlocked: ' + WM.known().map((d) => d.id).join(', '));
    }
  });

  // Why travel is not possible right now (a sentence for the player), or null.
  WM.blocker = () => {
    // travel out of a fight is allowed on purpose: the old games let you bail mid-fight (owner)
    if (W.zone && W.zone.dying) return 'You can\'t travel while you\'re out cold.';
    if (W.frozen) return 'You can\'t travel right now.';
    G.ui.leaveParked('outside');
    if (G.ui.dialogOpen() || G.ui.dialogParked('outside')) return 'Someone outside is still talking to you.';
    return null;
  };

  // Travel to a known travel zone's `at` entry and show the outside tab. Returns true on success.
  WM.travel = (id) => {
    const def = G.data.zones[id];
    if (!def || !def.travel) throw new Error('[worldmap] travel: "' + id + '" is not a travel zone');
    validate(def);
    if (!visitedMap()[id]) throw new Error('[worldmap] travel: "' + id + '" has not been visited');
    return WM.go(id, def.entries[def.travel.at], def.travel.at);
  };
  // The move itself, for WM.travel and for sheets whose places have no `travel` block (the twilight's): to cell p of a
  // zone, unless something is in the way. `before` runs once it is certain to happen.
  WM.go = (id, p, at, before) => {
    if (id === G.state.zone) { msg = 'You\'re already here.'; render(); return false; }
    const why = WM.blocker();
    if (why) {
      msg = why; render();
      console.log('[worldmap] travel from', G.state.zone, 'to', id, 'refused:', why);
      return false;
    }
    console.log('[worldmap] travel from', G.state.zone, 'to', id, 'at', at, '(' + p.x + ',' + p.y + ')');
    msg = ''; if (before) before();
    G.ui.unlockTab('outside');
    G.enterZone(id, p.x, p.y);
    G.ui.switchTab('outside');
    return true;
  };

  // ---- drawing ----
  // The board is SHEET_W x SHEET_H cells. A sheet is a drawn map of one part of the world:
  //   WM.sheet({ id, name, order, when?(), has?(zoneId), terrain?(), paint?(put, speck), places(), note?() })
  // paint(put(x, y, char, colour), speck(x, y, n) -> 0..1, the same every time): ground that isn't an ellipse, over the terrain.
  // terrain() -> [{ cx, cy, rx, ry, tex: [[chars, colour, share]] }]: an ellipse with a ragged edge, sown with `tex`.
  // places() -> [{ id, label, lx, ly, art?: { x, y, rows, color, colors? }, road?: [x, y], links?: [ids], heard?, here?,
  //   marked?, sub?, act?: { label, fn } }]. heard: told of, not been: dim and not clickable. marked: the course is set
  //   for it. act: what a click does. A new area is one more entry; draw it where there is room (the art below the
  //   label is cleared of terrain, so entries only need to keep off each other).
  const SHEET_W = 112, SHEET_H = 34;
  WM.SHEET_W = SHEET_W; WM.SHEET_H = SHEET_H;
  const sheets = [];
  WM.sheet = (d) => { sheets.push(d); sheets.sort((a, b) => a.order - b.order); };
  WM.sheets = () => sheets.filter((q) => !q.when || q.when());
  let open = null, sel = null;   // the sheet showing; the place the keys have picked
  const sheetNow = () => WM.sheets().find((q) => q.id === open) || WM.sheets()[0];
  WM.show = (id) => { open = id; sel = null; if (G.state.tab === 'map') { msg = ''; render(); centre(); } };
  // the same scatter every time the map is drawn
  const speck = (x, y, k) => { const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return n - Math.floor(n); };

  // The home sheet: every zone with a `travel` block. Its drawing is G.worldmap.art[zoneId] (js/content/map-art.js); one
  // without a drawing is an `o` at its x, y (in the 60 x 18 cells of `travel`, stretched to the sheet).
  WM.art = WM.art || {};
  const spot = (t) => [Math.round(t.x * (SHEET_W - 1) / (BOARD_W - 1)), Math.round(t.y * (SHEET_H - 1) / (BOARD_H - 1))];
  WM.sheet({ id: 'home', name: 'Hollowmere', order: 1,
    terrain: () => WM.known().map((d) => WM.art[d.id] && WM.art[d.id].land).filter(Boolean),
    places: () => WM.zones().filter((d) => visitedMap()[d.id] || (d.travel.heardIf && d.travel.heardIf())).map((d) => {
      validate(d);
      const t = d.travel, a = WM.art[d.id], known = !!visitedMap()[d.id], [x, y] = spot(t), name = t.name + (known ? '' : ' (not been yet)');
      const p = { id: d.id, label: name, heard: !known, here: known && d.id === G.state.zone, links: t.links, act: known ? { label: 'travel: ' + t.name, fn: () => WM.travel(d.id) } : null };
      if (a) return Object.assign(p, { lx: a.lx, ly: a.ly, road: a.road, art: known ? a.art : null });
      return Object.assign(p, { lx: x + 2 + name.length > SHEET_W ? Math.max(0, x - 1 - name.length) : x + 2, ly: y, road: [x, y], art: { x, y, rows: [known ? 'o' : '?'], color: '#c8b070' } });
    }) });

  function draw(sheet) {
    const g = []; for (let y = 0; y < SHEET_H; y++) { g.push([]); for (let x = 0; x < SHEET_W; x++) g[y].push({ ch: ' ', c: '', node: '', cls: '' }); }
    const put = (x, y, ch, c, node = '', cls = '') => { if (x >= 0 && y >= 0 && x < SHEET_W && y < SHEET_H) g[y][x] = { ch, c, node, cls }; };
    for (const r of sheet.terrain ? sheet.terrain() : []) for (let y = Math.floor(r.cy - r.ry); y <= r.cy + r.ry; y++) for (let x = Math.floor(r.cx - r.rx); x <= r.cx + r.rx; x++) {
      const d = Math.hypot((x - r.cx) / r.rx, (y - r.cy) / r.ry); if (d > 0.82 + speck(x >> 1, y, 1) * 0.18) continue;
      let q = speck(x, y, 2); for (const [chars, c, share] of r.tex) { if (q < share) { put(x, y, chars[Math.floor(speck(x, y, 3) * chars.length)], c); break; } q -= share; }
    }
    if (sheet.paint) sheet.paint(put, speck);
    const list = sheet.places(), by = {}; for (const p of list) by[p.id] = p;
    // roads: dots from place to place, bowed a bit so they look walked
    const drawn = new Set();   // either side may declare a link, or both
    for (const p of list) for (const l of p.links || []) {
      const q = by[l], key = [p.id, l].sort().join(); if (drawn.has(key)) continue; drawn.add(key); if (!q || !p.road || !q.road || (p.heard && q.heard)) continue;
      const [x0, y0] = p.road, [x1, y1] = q.road, n = Math.max(Math.abs(x1 - x0) / 2, Math.abs(y1 - y0)), bow = (x0 + y1) % 2 ? 1 : -1;
      for (let i = 0; i <= n; i++) { const t = i / (n || 1), w = Math.sin(t * Math.PI) * bow; put(Math.round(x0 + (x1 - x0) * t + (Math.abs(y1 - y0) > 3 ? w * 2 : 0)), Math.round(y0 + (y1 - y0) * t + (Math.abs(y1 - y0) > 3 ? 0 : w)), '.', p.heard || q.heard ? '#55504a' : '#a08a60'); }
    }
    for (const p of list) if (p.art) p.art.rows.forEach((row, j) => {
      const a = row.search(/\S/), b = row.trimEnd().length; if (a < 0) return;   // the picture hides the land behind it, from its first mark to its last
      for (let i = a; i < b; i++) put(p.art.x + i, p.art.y + j, row[i], (p.art.colors && p.art.colors[row[i]]) || p.art.color, p.id);
    });
    for (const p of list) {
      if (!p.label) continue;   // only a picture
      const cls = p.heard ? 'wm-heard' : p.here ? 'wm-node wm-here' : p.marked ? 'wm-node wm-marked' : p.act ? 'wm-node' : 'wm-name';
      const text = (p.here ? '@ ' : p.marked ? '> ' : '') + p.label, x0 = Math.max(0, Math.min(SHEET_W - text.length, p.lx - (text.length - p.label.length)));
      put(x0 - 1, p.ly, ' ', ''); put(x0 + text.length, p.ly, ' ', '');
      Array.from(text).forEach((ch, i) => put(x0 + i, p.ly, ch, '', p.id, cls));
      if (p.sub) Array.from(p.sub).forEach((ch, i) => put(p.lx + i, p.ly + 1, ch, '', p.id, 'wm-sub'));
    }
    return { g, list };
  }
  function render() {
    if (!view) return;
    const sheet = sheetNow(), { g, list } = draw(sheet), acts = list.filter((p) => p.act); view.list = acts;
    if (sel && !acts.some((p) => p.id === sel)) sel = null;
    let html = '';
    for (const row of g) {
      for (let x = 0; x < SHEET_W;) {
        const c = row[x], can = c.node && acts.some((p) => p.id === c.node); let run = '';
        while (x < SHEET_W && row[x].c === c.c && row[x].node === c.node && row[x].cls === c.cls) { run += G.esc(row[x].ch); x++; }
        html += c.cls || c.c || c.node ? '<span' + (c.cls || can ? ' class="' + c.cls + (can ? ' wm-go' : '') + '"' : '') + (c.c ? ' style="color:' + c.c + '"' : '') + (c.node ? ' data-zone="' + G.esc(c.node) + '"' : '') + '>' + run + '</span>' : run;
      }
      html += '\n';
    }
    view.board.innerHTML = html;
    view.msg.textContent = msg;
    view.tabs.innerHTML = '';
    const all = WM.sheets();
    if (all.length > 1) for (const q of all) view.tabs.appendChild(G.ui.btn(q.name, () => WM.show(q.id), q === sheet ? 'wm-open' : ''));
    if (sheet.extra) for (const b of sheet.extra()) view.tabs.appendChild(G.ui.btn(b.label, () => { b.fn(); render(); }));
    view.head.textContent = sheet.note ? sheet.note() : 'The places you know. Click one to go there.';
    light();
  }
  WM.render = render;
  // the whole place lights up under the pointer or the keys, not only the part of it you touch
  let over = null;
  function light() { if (view) for (const el of view.board.querySelectorAll('[data-zone]')) el.classList.toggle('wm-lit', el.classList.contains('wm-go') && (el.dataset.zone === over || el.dataset.zone === sel)); }
  const doPlace = (id) => { const p = (view.list || []).find((q) => q.id === id); if (p) p.act.fn(); };
  WM.pick = doPlace;
  // arrows (or wasd) go to the nearest place that way, Enter goes there, m or Escape puts the map away
  const DIR = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || G.state.tab !== 'map' || !view || e.metaKey || e.ctrlKey || e.altKey || G.ui.dialogOpen() || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
    const k = e.key.toLowerCase();
    if (k === 'm' || k === 'escape') { if (e.repeat || !G.tabUnlocked('outside')) return; e.preventDefault(); G.ui.switchTab('outside'); return; }
    if (k === 'enter') { if (sel && !(e.target && e.target.tagName === 'BUTTON')) { e.preventDefault(); doPlace(sel); } return; }
    if (!DIR[k]) return; e.preventDefault(); over = null;
    const [dx, dy] = DIR[k], list = view.list, mid = (p) => [p.lx + p.label.length / 2, p.ly * 2], here = draw(sheetNow()).list.find((p) => p.here), from = list.find((p) => p.id === sel) || here;
    if (!from) { sel = list.length ? list[0].id : null; return light(); }
    const [fx, fy] = mid(from); let best = null, bd = 1e9;
    for (const p of list) { if (p.id === from.id) continue; const [x, y] = mid(p), along = (x - fx) * dx + (y - fy) * dy, off = Math.abs((x - fx) * dy) + Math.abs((y - fy) * dx); if (along <= 0 || off > along * 2) continue; const d = along + off * 1.5; if (d < bd) { bd = d; best = p; } }
    if (best) sel = best.id; else if (!sel) sel = from.act ? from.id : null; light();
  });
  // where the screen is narrower than the sheet (a phone), start with where you are in the middle
  function centre() {
    const at = view.board.querySelector('.wm-here') || view.board.querySelector('.wm-node'), sc = view.scroll;
    if (at && sc.scrollWidth > sc.clientWidth) sc.scrollLeft = Math.max(0, at.offsetLeft + at.offsetWidth / 2 - sc.clientWidth / 2);
  }
  // the outdoor map's m key (engine.js) and the button on a phone
  WM.openFromWorld = () => { if (!G.tabUnlocked('map')) return false; G.ui.switchTab('map'); return true; };

  G.registerTab({
    id: 'map', label: 'world map', order: 15,
    init(el) {
      el.innerHTML = '';
      const wrap = G.ui.el('div', { class: 'wm' }), head = G.ui.el('div', { class: 'wm-head muted' }), tabs = G.ui.el('div', { class: 'wm-tabs' });
      const board = G.ui.el('pre', { class: 'wm-board' }), scroll = G.ui.el('div', { class: 'wm-scroll' });
      const m = G.ui.el('div', { class: 'wm-msg c-bad' });
      wrap.appendChild(head); wrap.appendChild(tabs); scroll.appendChild(board); wrap.appendChild(scroll); wrap.appendChild(m);
      el.appendChild(wrap);
      view = { board, msg: m, head, tabs, scroll };
      // The board is redrawn only on show and after a click, never per frame, so 'click' is safe here.
      board.addEventListener('click', (ev) => {
        const n = ev.target.closest && ev.target.closest('.wm-go');
        if (n) doPlace(n.getAttribute('data-zone'));
      });
      board.addEventListener('mouseover', (ev) => { const n = ev.target.closest && ev.target.closest('.wm-go'); const id = n ? n.dataset.zone : null; if (id !== over) { over = id; if (id) sel = null; light(); } });
      board.addEventListener('mouseleave', () => { over = null; light(); });
    },
    show() {
      msg = ''; sel = null; over = null;
      const s = WM.sheets().find((q) => q.id !== 'home' && q.has && q.has(G.state.zone)); open = s ? s.id : 'home';
      render(); centre();
    },
    // the playtest harness clicks these (12-playtesting.md): one per place on the sheet you can do something with
    agentTargets() {
      const { list } = draw(sheetNow());
      return list.filter((p) => p.act).sort((a, b) => a.label.localeCompare(b.label)).map((p) => ({ label: p.act.label + (p.here ? ' (you are here)' : ''), click: () => p.act.fn() }));
    },
  });
  G.on('reset', () => { msg = ''; });
})();
