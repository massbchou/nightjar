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
      const row = G.ui.el('div', { class: 'world-row' });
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
      const log = G.ui.el('div', { class: 'world-log' });
      // the pinned hint (W.hint), between the map and the log
      const hint = G.ui.el('div', { class: 'world-hint' }); hint.style.display = 'none';
      // the fight strip: your hp and your target's, big, right under the map, only while fighting
      // (owner: hard to watch the fight and read the HUD at the same time)
      const fight = G.ui.el('div', { class: 'world-fight' });
      row.appendChild(frame); row.appendChild(hud);
      wrap.appendChild(row); wrap.appendChild(fight); wrap.appendChild(hint); wrap.appendChild(log);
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
        // A save from an older build may point at a spot that no longer exists or is now a wall.
        if (!W.standable(def, p.x, p.y)) {
          // expected after a zone is rebuilt (pilot redesign): a warning, not an error
          console.warn('[outside] saved position', JSON.stringify(p), 'is not walkable in', G.state.zone, '(the zone changed since this save) - entering at its spawn instead');
          p = def.spawn;
        }
        try { G.enterZone(G.state.zone, p.x, p.y); }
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
  window.addEventListener('resize', () => { charW = 0; if (W.view) { measure(W.view.map); if (W.zone && W.visible) W.render(true); } });
  // A scale-2 zone draws an 89-column map (W.VIEW_W); widen the page while it shows so the HUD
  // still fits beside it (css/world.css body.world-wide). The cell size is measured again too.
  function fitWidth() {
    charW = 0; document.body.classList.toggle('world-wide', W.visible && W.scale() > 1);
    if (W.view && W.visible) measure(W.view.map);   // the view size changes with the zone's scale
  }
  G.on('zone', fitWidth);
})();
