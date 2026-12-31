// The `outside` tab: hosts the world engine view (map + HUD + log).
// Unlocked by content calling G.ui.unlockTab('outside') and G.enterZone(id). While another tab
// is showing, the loop does not call this tab's frame(), so the world is paused (no enemy
// movement) while the idle counter keeps running.
(function () {
  const W = G.world;
  let charW = 0, charH = 0;

  G.registerTab({
    id: 'outside', label: 'outside', order: 10,
    init(el) {
      el.innerHTML = '';
      const wrap = G.ui.el('div', { class: 'world' });
      const row = G.ui.el('div', { class: 'world-row' }), left = G.ui.el('div', { class: 'world-left' });
      // the map: a framed, clipped window (frame > clip) holding the grid, which slides by fractions of a
      // cell, and the player overlay (me), which glides between cells (smooth movement, engine.js)
      const frame = G.ui.el('div', { class: 'world-map' });
      const clip = G.ui.el('div', { class: 'world-clip' });
      const map = G.ui.el('pre', { class: 'world-grid' });
      const me = G.ui.el('pre', { class: 'world-me' }, '@');   // a pre, so it shares the map's font rules (style.css pre)
      // the canvas the map is drawn on (engine.js W.render, drawCanvas); the <pre> stays for measuring and messages
      const grid = G.ui.el('canvas', { class: 'world-canvas' });
      clip.appendChild(map); clip.appendChild(grid); clip.appendChild(me); frame.appendChild(clip);
      const hud = G.ui.el('pre', { class: 'world-hud' });
      // a stock row in the panel (zoneDef.stock rows with a key) was pressed: whoever documents that stock opens it
      // (works-book.js: the materials index). pointerdown, because the panel is redrawn several times a second.
      hud.addEventListener('pointerdown', (ev) => { const r = ev.target.closest && ev.target.closest('[data-stock]'); if (r) G.emit('stockClick', r.getAttribute('data-stock')); });
      const log = G.ui.el('div', { class: 'world-log' });
      // the pinned hint (W.hint), between the map and the log
      const hint = G.ui.el('div', { class: 'world-hint' }); hint.style.display = 'none';
      // the fight strip: your hp and your target's, big, right under the map, only while fighting
      // (owner: hard to watch the fight and read the HUD at the same time)
      const fight = G.ui.el('div', { class: 'world-fight' });
      // the log goes under the map and not under the side panel, which can be taller than the map
      for (const x of [frame, fight, hint, log]) left.appendChild(x);
      row.appendChild(left); row.appendChild(hud); wrap.appendChild(row);
      el.appendChild(wrap);
      W.view = { map, hud, log, hint, fight, me, clip, grid };
      // hover a cell to read what it is (only things you can see or remember)
      clip.addEventListener('mousemove', (ev) => {
        if (!charW) measure(map);
        const r = (grid.style.display !== 'none' && grid.width ? grid : map).getBoundingClientRect();   // the drawn grid's box (it slides), so cells line up
        const vx = Math.floor((ev.clientX - r.left) / charW), vy = Math.floor((ev.clientY - r.top) / charH);
        const d = vx >= 0 && vy >= 0 && vx < W.VIEW_W && vy < W.VIEW_H ? W.describeCell(vx, vy) : null;
        if (d !== W.hover) { W.hover = d; W._logDirty = true; }
      });
      clip.addEventListener('mouseleave', () => { W.hover = null; W._logDirty = true; });
    },
    show() {
      W.visible = true;
      if (!W.zone && G.state.zone) {
        if (!G.data.zones[G.state.zone]) {
          console.error('[outside] saved zone "' + G.state.zone + '" is not registered');
          W.view.map.textContent = '\n\n   [error] the saved zone "' + G.state.zone + '" does not exist in this build.';
          return;
        }
        const def = G.data.zones[G.state.zone];
        let p = G.state.pos || {};
        // The zone was rebuilt since this save (its map size changed): the old coordinates mean nothing
        // in the new layout, even if that cell happens to be walkable, so start at the zone's spawn.
        const mem = (G.state.zoneMemory || {})[G.state.zone], rows = def.map;
        if (mem && mem.w && Array.isArray(rows) && (mem.w !== rows[0].length || mem.h !== rows.length)) {
          console.warn('[outside] zone', G.state.zone, 'changed size since this save (' + mem.w + 'x' + mem.h + ' -> ' + rows[0].length + 'x' + rows.length + '): entering at its spawn');
          p = def.spawn;
        }
        // a spot that no longer exists, is now a wall or is cut off: W.enterSaved stands you at the nearest good one
        try { W.enterSaved(G.state.zone, p); }
        catch (e) {
          // keep the rest of the game running (boot calls show); show the failure loudly in the map
          console.error('[outside] could not enter saved zone', G.state.zone, e);
          W.view.map.textContent = '\n\n   [error] could not enter "' + G.state.zone + '": ' + e.message;
          return;
        }
      }
      fitWidth();
      W.render(true);
    },
    hide() { W.visible = false; W.held.clear(); if (W.zone) W.zone.flushSeen(); fitWidth(); },
    frame(dt) { W.update(dt); W.render(); },
  });

  // One cell's size in px (10 columns x 10 lines of a probe in the grid's font), shared with the engine as
  // W.cellPx for smooth scrolling, and the clip window sized to exactly VIEW_W x VIEW_H cells.
  function measure(map) {
    const probe = G.ui.el('span', {}, ('M'.repeat(10) + '\n').repeat(10));
    probe.style.visibility = 'hidden'; probe.style.position = 'absolute'; probe.style.left = '0'; probe.style.top = '0';
    map.appendChild(probe);
    const r = probe.getBoundingClientRect();
    probe.remove();
    if (!r.width) return;   // not laid out yet (tab hidden)
    charW = r.width / 10; charH = r.height / 10;
    const cs = getComputedStyle(map);
    W.cellPx = { w: charW, h: charH, font: cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily };
    const clip = W.view && W.view.clip;
    if (clip) { clip.style.width = (W.VIEW_W * charW).toFixed(2) + 'px'; clip.style.height = (W.VIEW_H * charH).toFixed(2) + 'px'; }
  }
  window.addEventListener('resize', () => { charW = 0; if (W.view) { fitWidth(); if (W.view && !charW) measure(W.view.map); if (W.zone && W.visible) W.render(true); } });
  // A scale-2 zone draws an 89-column map (W.VIEW_W); widen the page while it shows so the HUD
  // still fits beside it (css/world.css body.world-wide). The cell size is measured again too.
  // A scale-3 zone draws up to 133 x 47 (the same view distance on a finer grid): the page widens further
  // (body.world-wide3); on a smaller window the view shows fewer columns and rows at the same letter size, so the map,
  // the HUD beside it and the log below all stay on screen (W.viewFit; owner, 2026-12-19). Desktop first; phones are
  // not designed for at scale 3 yet.
  function fitWidth() {
    charW = 0;
    const sc = W.visible ? W.scale() : 1;
    document.body.classList.toggle('world-wide', sc > 1);
    document.body.classList.toggle('world-wide3', sc > 2);
    W.viewFit = null;
    if (!W.view || !W.visible) return;
    W.view.map.style.fontSize = ''; W.view.log.style.maxHeight = '';
    measure(W.view.map);   // the view size changes with the zone's scale
    if (sc > 2 && charW) {
      // the letters keep their normal size; the view shows fewer columns (beside the HUD) and fewer rows (above the
      // log) when the window is smaller (owner, 2026-12-19: "fewer cells doesn't mean smaller letters ... just you see
      // less"). Odd counts keep you in the middle.
      const full = W.VIEW_SIZES[3], hud = 30 * charW + 48, roomW = Math.min(window.innerWidth, 1880) - hud - 32;
      const over = document.documentElement.scrollHeight - window.innerHeight;
      let rows = full[1], cols = Math.min(full[0], Math.floor(roomW / charW));
      if (over > 0) rows = Math.max(21, full[1] - Math.ceil((over + 8) / charH));
      rows -= 1 - (rows % 2); cols -= 1 - (cols % 2);
      if (rows !== full[1] || cols !== full[0]) { W.viewFit = [cols, rows]; charW = 0; measure(W.view.map); }
      console.log('[world] scale-3 view ' + W.VIEW_W + 'x' + W.VIEW_H + ' at ' + W.view.map.style.fontSize + ' in a ' + window.innerWidth + 'x' + window.innerHeight + ' window');
    }
  }
  // the newest line of the log is always on the screen: when the window is short, the older ones go off the top
  W.fitLog = () => { const l = W.view && W.view.log; if (!l || !W.visible) return; const room = window.innerHeight - (l.getBoundingClientRect().top + window.scrollY) - 6; const line = l.firstChild ? parseFloat(getComputedStyle(l.firstChild).lineHeight) || 18 : 18, n = Math.floor(room / line); const h = n >= 2 ? (n * line).toFixed(1) + 'px' : ''; if (l.style.maxHeight !== h) l.style.maxHeight = h; };
  G.on('zone', fitWidth);
})();
