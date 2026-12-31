// OUTLINES AND ARRANGEMENTS for the big rooms a random area builds by code (`features`; docs/wiki/76-repeatable-areas.md). For places somebody built: every edge is straight. The pattern
// for using it is cellars-big.js. Why: two rooms of one kind should look different at a glance, so a room rolls its outline here and then puts its things where the outline has room for them.
//   const R = FAR.dice(r)                       { r, ri(a, b), of(list), yes(p) }: rolls. All of them in make(r): a piece's draw(P) may have none
//   const L = FAR.plan(shape, w, h, R, { n, s, w, e, up })    an outline w x h; n, s, w, e: how many rows or columns of solid wall to keep on a side (for things that hang on that wall),
//     up: false keeps an apse's narrow end at the top (and a tee's bar), true puts it at the bottom; left out, it's rolled
//     shapes: box, ell (a corner missing), two (two rooms with a wide opening), apse (a narrower end), octagon (corners cut in steps), cross, tee, step (three parts, each further down), piers
//     (stubs of wall along both long sides), ring (a block of wall in the middle). Which corner, which end and so on are rolled
//   L.has(x, y)                                 is this cell floor
//   L.doors                                     the middle of each side the outline touches, for the piece's `doors`; L.sides('swe') only those sides. Nothing solid is let within reach of one.
//     L.sides('') first and L.more() when everything is in: doors wherever there's still a clear stretch, so they don't push things out of the way
//   L.take(x, y, w, h, o?) -> true or false     claims a box for something solid, if it fits: on floor, clear of what's there and of the doors. A clear ring is left round it, so as long as
//     everything solid goes through here, NOTHING CAN CUT THE ROOM IN TWO. o: { gap: [cols, rows] to other things (3, 1), wall: [cols, rows] to walls (as gap), on: 'n' it stands against
//     the wall on that side (n, s, w or e), soft: true: it can be walked over, so it may lie by a door }. L.free(...) asks without claiming
//   L.run(x, w) -> [y0, y1]                     the tallest stretch of floor that is open right across these columns, so that things follow an outline that steps up and down
//   L.span(y, h) -> [x0, x1]                    the same the other way: the widest stretch open for all of these rows
//   L.claim(x, y, w, h, soft?)                  takes a box without asking: for the one thing a room is about, put where you know it fits
//   L.inner(x, y, dx, dy)                       is everything within dx columns and dy rows of here floor: a basin or a carpet that follows the outline
//   L.lattice(bw, bh, gx, gy, o?) -> [[x, y, column, row]]   boxes in rows and columns, as many as fit, already claimed
//   L.stand((x, y) => ok?) -> [x, y]            a clear corner for a candle stand, claimed: a feature's first mark. Ask for it last. The test is for ground it mustn't be on, such as water
//   L.whole((x, y) => solid?) -> true or false  is all the floor still in one piece, round what's claimed (or what you say is solid). Ask it when anything big went in by L.claim
//   L.floor(P, tile)                            draws the ground
// FAR.place(q, b): where a box { x, y, w, h } of a piece's own numbers is in the area, in a mirrored one too. So a piece can carry lists of what is in it (q.p.gates, q.p.lines) for its use.
(function () {
  const FAR = G.farground;
  FAR.dice = (r) => ({ r, ri: (a, b) => a + Math.floor(r() * (b - a + 1)), of: (a) => a[Math.floor(r() * a.length)], yes: (p) => r() < p });
  FAR.place = (q, b) => { const w = b.w || 1, h = b.h || 1; return { x: q.x + (q.flip ? q.w - b.x - w : b.x), y: q.y + b.y, w, h }; };

  // each gives [floor boxes, blocks of wall in them]
  const SHAPES = {
    box: (w, h) => [[[0, 0, w, h]]],
    ell(w, h, { ri }) { const a = ri(Math.round(w * 0.34), Math.round(w * 0.5)), b = ri(Math.round(h * 0.36), Math.round(h * 0.48)); return [[[0, 0, w - a, h], [0, b, w, h - b]]]; },
    two(w, h, { ri }) { const a = ri(Math.round(w * 0.4), Math.round(w * 0.54)), d = ri(3, Math.max(3, Math.floor(h * 0.24))), j = Math.max(5, h - 2 * d - 4); return [[[0, 0, a, h - d], [a + 4, d, w - a - 4, h - d], [a - 1, d + ((h - 2 * d - j) >> 1), 6, j]]]; },
    apse(w, h, { ri }) { const a = ri(4, 5), b = Math.round(w * 0.16), c = Math.round(w * 0.27); return [[[0, a, w, h - a], [b, a - 2, w - 2 * b, 3], [c, 0, w - 2 * c, a]]]; },
    octagon: (w, h) => { const a = Math.round(w * 0.1), b = Math.round(w * 0.2); return [[[0, 4, w, h - 8], [a, 2, w - 2 * a, h - 4], [b, 0, w - 2 * b, h]]]; },
    cross(w, h, { ri }) { const a = ri(Math.round(w * 0.2), Math.round(w * 0.28)), b = ri(3, Math.max(3, Math.round(h * 0.26))); return [[[0, b, w, h - 2 * b], [a, 0, w - 2 * a, h]]]; },
    tee(w, h, { ri }) { const a = ri(Math.round(w * 0.2), Math.round(w * 0.28)), b = ri(Math.round(h * 0.5), Math.round(h * 0.6)); return [[[0, 0, w, b], [a, 0, w - 2 * a, h]]]; },
    step(w, h, { ri }) { const s = ri(2, Math.max(2, Math.floor(h * 0.18))), t = Math.floor(w / 3); return [[[0, 0, t + 2, h - 2 * s], [t, s, t + 2, h - 2 * s], [2 * t, 2 * s, w - 2 * t, h - 2 * s]]]; },
    piers(w, h, { ri }) { const n = ri(2, 4), g = w / n, holes = []; for (let k = 0; k < n; k++) { const x = Math.round(g * (k + 0.5) - 2.5); if (Math.abs(x + 2 - w / 2) >= 8) holes.push([x, 0, 5, 3], [x, h - 2, 5, 2]); } return [[[0, 0, w, h]], holes]; },
    ring(w, h) { const a = Math.round(w * 0.3), b = Math.round(h * 0.36); return [[[0, 0, w, h]], [[a, b, w - 2 * a, h - 2 * b]]]; },
  };

  FAR.plan = (shape, w, h, R, pad = {}) => {
    const n = pad.n || 0, l = pad.w || 0, W = w - l - (pad.e || 0), H = h - n - (pad.s || 0); let [rects, holes = []] = SHAPES[shape](W, H, R);
    const up0 = R.yes(0.5), up = pad.up == null ? up0 : pad.up, over = R.yes(0.5), turn = ([x, y, a, b]) => [l + (over ? W - x - a : x), n + (up && shape !== 'piers' ? H - y - b : y), a, b]; rects = rects.map(turn); holes = holes.map(turn);
    const on = new Uint8Array(w * h), busy = new Uint8Array(w * h);   // busy: 1 something solid, 2 kept clear for a door, 3 something you can walk over
    const cut = (l1, v) => { for (const [x, y, a, b] of l1) for (let j = y; j < y + b; j++) on.fill(v, j * w + x, j * w + x + a); }; cut(rects, 1); cut(holes, 0);
    const L = { shape, w, h, rects, has: (x, y) => x >= 0 && y >= 0 && x < w && y < h && on[y * w + x] === 1 };
    const longest = (n, ok) => { let best = null; for (let i = 0; i < n; i++) { if (!ok(i)) continue; let j = i; while (j + 1 < n && ok(j + 1)) j++; if (!best || j - i > best[1] - best[0]) best = [i, j]; i = j; } return best; };
    // the longest open stretch of a side, with a little clear floor behind it
    const side = (k) => {
      const flat = k === 'n' || k === 's', m = flat ? w : h, ok = (i) => { for (let d = 0; d < (flat ? 2 : 3); d++) { const x = flat ? i : k === 'w' ? d : w - 1 - d, y = flat ? (k === 'n' ? d : h - 1 - d) : i; if (!L.has(x, y) || busy[y * w + x] === 1 || busy[y * w + x] === 3) return false; } return true; };
      const best = longest(m, ok); if (!best || best[1] - best[0] < (flat ? 6 : 2)) return null; const c = (best[0] + best[1]) >> 1; return flat ? [c, k === 'n' ? 0 : h - 1] : [k === 'w' ? 0 : w - 1, c]; };
    L.doors = []; const has = new Set(), open = (which) => { for (const k of which) { const c = !has.has(k) && side(k); if (!c) continue; has.add(k); L.doors.push(c); for (let j = -2; j <= 2; j++) for (let i = -5; i <= 5; i++) if (L.has(c[0] + i, c[1] + j) && !busy[(c[1] + j) * w + c[0] + i]) busy[(c[1] + j) * w + c[0] + i] = 2; } return L.doors; };
    L.sides = (which) => { for (let i = 0; i < w * h; i++) if (busy[i] === 2) busy[i] = 0; L.doors = []; has.clear(); return open(which); }; L.more = (which = 'nswe') => open(which);
    L.free = (x, y, a, b, o = {}) => {
      const gap = o.gap || [3, 1], wall = o.wall || gap, X = Math.max(gap[0], wall[0]), Y = Math.max(gap[1], wall[1]), by = o.on;
      for (let j = -Y; j < b + Y; j++) for (let i = -X; i < a + X; i++) {
        const u = x + i, v = y + j, dx = i < 0 ? -i : i >= a ? i - a + 1 : 0, dy = j < 0 ? -j : j >= b ? j - b + 1 : 0, k = L.has(u, v) ? busy[v * w + u] : 1;
        if (!dx && !dy) { if (k === 1 || k === 3 || k === 2 && !o.soft) return false; continue; }
        if (by === 'n' && j < 0 || by === 's' && j >= b || by === 'w' && i < 0 || by === 'e' && i >= a) { if (dx + dy === 1 && L.has(u, v)) return false; continue; }
        if (dx <= wall[0] && dy <= wall[1] && !L.has(u, v)) return false; if (dx <= gap[0] && dy <= gap[1] && L.has(u, v) && (k === 1 || k === 3 && o.soft)) return false; }
      return true; };
    L.claim = (x, y, a, b, soft) => { for (let j = Math.max(0, y); j < Math.min(h, y + b); j++) for (let i = Math.max(0, x); i < Math.min(w, x + a); i++) busy[j * w + i] = soft ? 3 : 1; };
    L.take = (x, y, a, b, o) => { if (!L.free(x, y, a, b, o)) return false; L.claim(x, y, a, b, o && o.soft); return true; };
    L.inner = (x, y, dx, dy) => { for (let j = -dy; j <= dy; j++) for (let i = -dx; i <= dx; i++) if (!L.has(x + i, y + j)) return false; return true; };
    L.run = (x, a) => longest(h, (v) => { for (let i = x; i < x + a; i++) if (!L.has(i, v)) return false; return true; }); L.span = (y, b) => longest(w, (u) => { for (let j = y; j < y + b; j++) if (!L.has(u, j)) return false; return true; });
    L.lattice = (bw, bh, gx, gy, o) => { const nx = Math.floor((w + gx - 4) / (bw + gx)), ny = Math.floor((h + gy - 2) / (bh + gy)), x0 = (w - nx * (bw + gx) + gx) >> 1, y0 = (h - ny * (bh + gy) + gy) >> 1, out = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * (bw + gx), y = y0 + j * (bh + gy); if (L.take(x, y, bw, bh, o)) out.push([x, y, i, j]); } return out; };
    L.stand = (dry = () => true) => { let best = null; for (let y = 1; y < h - 1; y++) for (let x = 2; x < w - 2; x++) { let ok = true; for (let j = -1; j <= 1 && ok; j++) for (let i = -2; i <= 2 && ok; i++) if (!L.has(x + i, y + j) || busy[(y + j) * w + x + i]) ok = false; if (!ok || !dry(x, y)) continue; const d = Math.min(x, w - 1 - x) + 2 * Math.min(y, h - 1 - y); if (!best || d < best[2]) best = [x, y, d]; } if (!best) return [w >> 1, h >> 1]; busy[best[1] * w + best[0]] = 1; return best.slice(0, 2); };
    L.floor = (P, tile = 'floor') => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on[y * w + x]) P.set(x, y, tile); };
    L.whole = (shut = (x, y) => busy[y * w + x] === 1) => { const all = []; for (let i = 0; i < w * h; i++) if (on[i] && !shut(i % w, Math.floor(i / w))) all.push(i); const open = new Set(all), l = all.slice(0, 1); open.delete(l[0]); for (const i of l) for (const j of [i + w, i - w, i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1]) if (open.delete(j)) l.push(j); return l.length === all.length; };
    L.sides('nswe'); return L;
  };
})();
