// The 'map' tab (label 'world map'): an ASCII board of the places the player has been, and fast
// travel between them. Agent-facing reference: docs/wiki/11-world-engine.md "World map".
//
// A zone opts in with `travel: {name, x, y, at, links?}` in its G.registerZone def:
//   name   label on the board (lowercase, like zone names)
//   x, y   the node's cell on the BOARD_W x BOARD_H board
//   at     the entry name (def.entries[at]) the player arrives at
//   links  optional zone ids this node is joined to by a drawn path (either side may declare it)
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
    if (G.ui.dialogOpen() || G.ui.dialogParked('outside')) return 'Someone outside is still talking to you.';
    return null;
  };

  // Travel to a known travel zone's `at` entry and show the outside tab. Returns true on success.
  WM.travel = (id) => {
    const def = G.data.zones[id];
    if (!def || !def.travel) throw new Error('[worldmap] travel: "' + id + '" is not a travel zone');
    validate(def);
    if (!visitedMap()[id]) throw new Error('[worldmap] travel: "' + id + '" has not been visited');
    if (id === G.state.zone) { msg = 'You\'re already here.'; render(); return false; }
    const why = WM.blocker();
    if (why) {
      msg = why; render();
      console.log('[worldmap] travel from', G.state.zone, 'to', id, 'refused:', why);
      return false;
    }
    const p = def.entries[def.travel.at];
    console.log('[worldmap] travel from', G.state.zone, 'to', id, 'at entry', def.travel.at, '(' + p.x + ',' + p.y + ')');
    msg = '';
    G.ui.unlockTab('outside');
    G.enterZone(id, p.x, p.y);
    G.ui.switchTab('outside');
    return true;
  };

  // ---- drawing ----
  // A straight path of dots between two nodes (Bresenham), leaving the end cells for the nodes.
  function line(grid, x0, y0, x1, y1) {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, x = x0, y = y0;
    for (;;) {
      if (!(x === x0 && y === y0) && !(x === x1 && y === y1)) grid[y][x] = { ch: '·', cls: 'wm-path' };
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  }
  function render() {
    if (!view) return;
    const known = WM.known();
    known.forEach(validate);
    const grid = [];
    for (let y = 0; y < BOARD_H; y++) { grid.push([]); for (let x = 0; x < BOARD_W; x++) grid[y].push({ ch: ' ', cls: '' }); }
    const isKnown = (id) => known.some((d) => d.id === id);
    for (const d of known) for (const l of d.travel.links || []) {
      if (!isKnown(l)) continue;
      const t = G.data.zones[l].travel;
      line(grid, d.travel.x, d.travel.y, t.x, t.y);
    }
    // places you've heard of but not reached yet (travel.heardIf): a dim '?' joined by a dotted path to the
    // places you know, so the map shows which way they lie; not clickable until you've been
    const heard = WM.zones().filter((d) => !isKnown(d.id) && d.travel.heardIf && d.travel.heardIf());
    for (const d of heard) {
      for (const l of d.travel.links || []) {
        if (!isKnown(l)) continue;
        const tmp = []; for (let y = 0; y < BOARD_H; y++) { tmp.push([]); for (let x = 0; x < BOARD_W; x++) tmp[y].push({ ch: ' ', cls: '' }); }
        const t = G.data.zones[l].travel; line(tmp, d.travel.x, d.travel.y, t.x, t.y);
        for (let y = 0; y < BOARD_H; y++) for (let x = 0; x < BOARD_W; x++) if (tmp[y][x].ch !== ' ' && grid[y][x].ch === ' ') grid[y][x] = { ch: '·', cls: 'wm-heard' };
      }
      const t = d.travel, label = t.name + ' (not been yet)';
      grid[t.y][t.x] = { ch: '?', cls: 'wm-heard' };
      let lx = t.x + 2; if (lx + label.length > BOARD_W) lx = Math.max(0, t.x - 1 - label.length);
      for (let i = 0; i < label.length && lx + i < BOARD_W; i++) grid[t.y][lx + i] = { ch: label[i], cls: 'wm-heard' };
    }
    // nodes and their labels; a label that would run off the right edge goes on the left
    for (const d of known) {
      const t = d.travel, here = d.id === G.state.zone;
      const cls = here ? 'wm-node wm-here' : 'wm-node';
      grid[t.y][t.x] = { ch: here ? '@' : 'o', cls, node: d.id };
      const label = t.name;
      let lx = t.x + 2;
      if (lx + label.length > BOARD_W) lx = Math.max(0, t.x - 1 - label.length);
      for (let i = 0; i < label.length && lx + i < BOARD_W; i++) grid[t.y][lx + i] = { ch: label[i], cls, node: d.id };
    }
    let html = '';
    for (let y = 0; y < BOARD_H; y++) {
      let x = 0;
      while (x < BOARD_W) {
        const c = grid[y][x];
        let run = '';
        while (x < BOARD_W && grid[y][x].cls === c.cls && grid[y][x].node === c.node) { run += G.esc(grid[y][x].ch); x++; }
        html += c.cls ? '<span class="' + c.cls + '"' + (c.node ? ' data-zone="' + G.esc(c.node) + '"' : '') + '>' + run + '</span>' : run;
      }
      html += '\n';
    }
    view.board.innerHTML = html;
    view.msg.textContent = msg;
  }
  WM.render = render;

  G.registerTab({
    id: 'map', label: 'world map', order: 15,
    init(el) {
      el.innerHTML = '';
      const wrap = G.ui.el('div', { class: 'wm' });
      wrap.appendChild(G.ui.el('div', { class: 'wm-head muted' }, 'The places you know. Click one to go there.'));
      const board = G.ui.el('pre', { class: 'wm-board' });
      const m = G.ui.el('div', { class: 'wm-msg c-bad' });
      wrap.appendChild(board); wrap.appendChild(m);
      el.appendChild(wrap);
      view = { board, msg: m };
      // The board is redrawn only on show and after a click, never per frame, so 'click' is safe here.
      board.addEventListener('click', (ev) => {
        const n = ev.target.closest && ev.target.closest('[data-zone]');
        if (n) WM.travel(n.getAttribute('data-zone'));
      });
    },
    show() { msg = ''; render(); },
    // the playtest harness clicks these (12-playtesting.md): one per known place
    agentTargets() {
      return WM.known().slice().sort((a, b) => a.travel.name.localeCompare(b.travel.name)).map((d) => ({
        label: 'travel: ' + d.travel.name + (d.id === G.state.zone ? ' (you are here)' : ''),
        click: () => WM.travel(d.id),
      }));
    },
  });
  G.on('reset', () => { msg = ''; });
})();
