// Map toolkit for big outdoor zones (wilds-1: meadow, forest). Builds a zone `map` (array of
// strings) deterministically from a seed, so maps never change between loads (fog of war and
// entity positions stay valid). Nothing here touches game state.
//   const K = G.mapkit.grid(w, h, fillChar, seed)
//   K.set/get, K.rect, K.disc, K.stamp(x, y, lines), K.walk(ax, ay, bx, by, opts) -> cells carved,
//   K.nearest(x, y, pred) -> {x, y}, K.rows() -> map strings.
(function () {
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function grid(w, h, fill, seed) {
    const c = [];
    for (let y = 0; y < h; y++) c.push(new Array(w).fill(fill));
    const K = { w, h, c, r: rng(seed || 1) };
    K.in = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
    K.get = (x, y) => (K.in(x, y) ? c[y][x] : null);
    K.set = (x, y, ch) => { if (K.in(x, y)) c[y][x] = ch; };
    K.rect = (x0, y0, x1, y1, ch, pred) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!pred || pred(K.get(x, y), x, y)) K.set(x, y, ch); };
    // filled ellipse; pred(oldChar, x, y) may veto a cell
    K.disc = (cx, cy, rx, ry, ch, pred) => {
      for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1 && (!pred || pred(K.get(x, y), x, y))) K.set(x, y, ch);
      }
    };
    // copy lines onto the grid; `skip` characters are transparent
    K.stamp = (x, y, lines, skip = ' ') => { lines.forEach((row, j) => Array.from(row).forEach((ch, i) => { if (ch !== skip) K.set(x + i, y + j, ch); })); };
    // A wandering corridor from a to b. opts: {ch, width (1|2), wiggle 0..1, keep(oldChar) -> true to not overwrite}
    // Returns the list of centre cells walked, in order (used as wisp paths).
    K.walk = (ax, ay, bx, by, o = {}) => {
      const ch = o.ch || '.', wig = o.wiggle == null ? 0.35 : o.wiggle, width = o.width || 1;
      let x = ax, y = ay; const path = [{ x, y }];
      const put = (px, py) => { if (!K.in(px, py) || px < 1 || py < 1 || px > w - 2 || py > h - 2) return; if (o.keep && o.keep(K.get(px, py))) return; K.set(px, py, ch); };
      let guard = 0, lastSide = 0;
      while ((x !== bx || y !== by) && guard++ < 4000) {
        const dx = Math.sign(bx - x), dy = Math.sign(by - y);
        let sx = 0, sy = 0;
        if (K.r() < wig) {
          // sidestep perpendicular to the main direction, keep going the same side for a bit
          const horizMain = Math.abs(bx - x) >= Math.abs(by - y);
          if (!lastSide || K.r() < 0.3) lastSide = K.r() < 0.5 ? -1 : 1;
          if (horizMain) sy = lastSide; else sx = lastSide;
        } else if (Math.abs(bx - x) >= Math.abs(by - y)) sx = dx; else sy = dy;
        if (!sx && !sy) { if (dx) sx = dx; else sy = dy; }
        const nx = x + sx, ny = y + sy;
        if (nx < 2 || ny < 2 || nx > w - 3 || ny > h - 3) continue;
        x = nx; y = ny; path.push({ x, y });
        put(x, y);
        if (width >= 2) { if (sx) put(x, y + 1); else put(x + 1, y); }
      }
      if (x !== bx || y !== by) throw new Error('[mapkit] walk from ' + ax + ',' + ay + ' could not reach ' + bx + ',' + by + ' (end points must be at least 2 cells from the map edge)');
      put(ax, ay);
      return path;
    };
    // nearest cell (breadth-first by ring) satisfying pred(char, x, y)
    K.nearest = (x, y, pred) => {
      for (let r = 0; r < Math.max(w, h); r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        const X = x + i, Y = y + j;
        if (K.in(X, Y) && pred(K.get(X, Y), X, Y)) return { x: X, y: Y };
      }
      throw new Error('[mapkit] no cell near ' + x + ',' + y + ' matches');
    };
    K.rows = () => c.map((r) => r.join(''));
    return K;
  }
  G.mapkit = { rng, grid };
})();
