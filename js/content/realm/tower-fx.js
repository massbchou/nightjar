// The dark tower and the ur-ghast (63): pictures. Decoration only: nothing here decides a hit.
// Design: docs/wiki/63-dark-tower.md. How it plugs in: 71-realm-build.md.
//
// THE UR-GHAST'S BODY. Everything about it hangs on one number, `alt`: how many rows it floats above the deck. The map is
// looked at from the south and above, so something `alt` rows up is drawn `alt` rows further north than its shadow. High
// (19) you see its shadow round you, its feelers going up out of the view like columns, and its skirt over your head; at 12
// it's a ceiling with the floor showing through; at 3 it's a wall. Nothing else changes between the heights, so it can come
// down a storey in one movement. The same sum says where a feeler puts you when it lifts you, and where you land.
//   g = { sx, sy: the middle of its shadow on the deck; alt; look: -1..1, where the face is turned; eyes: 'shut'|'open'|'one';
//         mouth: 0..1; feelers: [{ u, v, cut, curl, lean }]; lit: 0..1 the cracks; sore: 0..3 how cracked; tip: [x, y] -1..1;
//         ride: you're on its back }
(function () {
  const W = G.world, DT = G.dtower, fx = W.fx, { hash, mix, fade } = fx;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const RX = 52, TOP = 21, LOW = 12, SRY = 17;   // half its width; rows from its middle up to the crown and down to the skirt; the shadow's half height
  const NB = '\u00a0';   // blank that still counts as a letter: a cell that is only its colour
  const HIDE = [232, 224, 208], BRICK = [176, 62, 44], FIRE = [255, 150, 70], DARK = [10, 7, 12];
  const GH = DT.ghast = { RX, TOP, LOW, SRY, ALT: { 3: 19, 2: 12, 1: 3 } };
  // half its width at a row, dy from its middle: a round crown, straight cheeks, tucked in a little at the skirt
  const half = (dy) => { if (dy < -TOP || dy > LOW) return -1; if (dy <= 0) { const q = -dy / TOP; return RX * Math.pow(1 - Math.pow(q, 2.5), 1 / 2.2); } const q = dy / LOW; return RX * (1 - 0.13 * q * q); };
  // the skirt hangs in scallops, one to a gore
  const skirt = (u) => LOW - 1 + Math.round(1.6 * Math.abs(Math.sin((u + 1) * 4.5 * Math.PI)) - 3.2 * u * u * u * u);
  GH.half = half; GH.skirt = skirt;
  GH.middle = (g) => ({ x: g.sx, y: g.sy - g.alt });
  GH.covers = (g, x, y) => { const c = GH.middle(g), dx = x - c.x, dy = y - c.y, h = half(dy); return h >= 0 && Math.abs(dx) <= h && dy <= skirt(dx / RX); };
  const inShade = (g, x, y) => ((x - g.sx) / (RX * 0.98)) ** 2 + ((y - g.sy) / SRY) ** 2;
  GH.under = (g, x, y) => inShade(g, x, y) <= 1 || GH.covers(g, x, y);

  // cracks: branching lines across it, in fractions of its size, the same ones all through the fight. sore: how many show
  const CRACKS = [
    [[-.62, -.55], [-.5, -.32], [-.55, -.1], [-.38, .06], [-.42, .3]], [[-.5, -.32], [-.3, -.42], [-.16, -.3]],
    [[.18, -.82], [.26, -.55], [.14, -.36], [.3, -.12]], [[.26, -.55], [.46, -.5], [.6, -.28], [.78, -.24]],
    [[.6, -.28], [.56, .02], [.7, .24]], [[-.82, -.12], [-.7, .1], [-.76, .34]],
    [[-.2, -.86], [-.24, -.62], [-.08, -.56], [.02, -.72]], [[.3, -.12], [.42, .1], [.36, .36]], [[-.16, -.3], [-.04, -.14], [-.2, .02]],
  ];
  const crackCells = (() => { const cache = {}; return (n) => { if (cache[n]) return cache[n]; const m = new Map(); CRACKS.slice(0, n).forEach((line, li) => { for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], [c, d] = line[i], X0 = a * RX, Y0 = b * TOP, X1 = c * RX, Y1 = d * (d > 0 ? LOW : TOP), st = Math.ceil(Math.max(Math.abs(X1 - X0), Math.abs(Y1 - Y0) * 2)); for (let s = 0; s <= st; s++) { const k = s / st, j = (hash(s >> 2, li, i) - 0.5) * 2.4, x = Math.round(X0 + (X1 - X0) * k + j), y = Math.round(Y0 + (Y1 - Y0) * k), key = y * 1000 + x; if (!m.has(key)) m.set(key, fx.strokeOf(X1 - X0, Y1 - Y0)); if (!m.has(key + 1) && hash(x, y, 4) < 0.45) m.set(key + 1, '▒'); } } }); return cache[n] = m; }; })();
  GH.CRACKS = CRACKS;
  GH.crackAt = (g, x, y) => { const c = GH.middle(g); return crackCells(3 + 2 * (g.sore || 0)).has((y - Math.round(c.y)) * 1000 + x - Math.round(c.x)); };

  // its face: `%` is painted dark (a socket, a mouth, a shut lid), `@` the pupil, `;` a run of tears. Small for the size of it
  const FACES = {
    shut: ['      __                  __      ', '  _.-\'                      \'-._  ', '  %                          %    ', '   %%      %          %      %%   ', '     %%%%%%            %%%%%%     ', '       ;;       __       ;;       ', '       ;;     .\'  \'.     ;;       ', '       ;;                ;;       '],
    open: ['      __                  __      ', '  _.-\'                      \'-._  ', '    %%%%%%%          %%%%%%%      ', '   %%%%@@%%%        %%%%@@%%%     ', '    %%%%%%%          %%%%%%%      ', '       ;                 ;        ', '       ;      .-""-.     ;        ', '                                  '],
    cry: ['      __                  __      ', '  _.-\'                      \'-._  ', '    %%%%%%%          %%%%%%%      ', '   %%%%@@%%%  .--.  %%%%@@%%%     ', '    %%%%%%%  /####\\  %%%%%%%      ', '       ;    |######|     ;        ', '       ;     \\####/      ;        ', '              `--\'                '],
    wail: ['      __                  __      ', '  _.-\'                      \'-._  ', '  %%         %      %         %%  ', '    %%%%%%%%%  .--.  %%%%%%%%%    ', '       ;;;    /####\\    ;;;       ', '       ;;;   |######|   ;;;       ', '       ;;;   |######|   ;;;       ', '       ;;;   |######|   ;;;       ', '       ;;;    \\####/    ;;;       '],
    one: ['      __                  __      ', '  _.-\'                      \'-._  ', '    %%%%%%%          %      %     ', '   %%%%@@%%%          %%%%%%      ', '    %%%%%%%            ;;         ', '       ;                ;;        ', '       ;      .-""-.    ;;        ', '                                  '],
  };
  // the shadow: soft and pale high up, dark with a hard edge low down
  function shadow(pen, g) {
    const low = 1 - clamp((g.alt - 3) / 16, 0, 1), dark = 0.56 + 0.2 * low, soft = 0.3 - 0.24 * low, k = 1;
    for (let y = Math.floor(g.sy - SRY - 2); y <= g.sy + SRY + 2; y++) for (let x = Math.floor(g.sx - RX - 3); x <= g.sx + RX + 3; x++) {
      const r = Math.sqrt(inShade(g, x, y)) / k; if (r > 1.06) continue; const e = 1 - smooth(1 - soft, 1.04, r + (hash(x, y, 9) - 0.5) * 0.12); if (e > 0.02) pen.mix(x, y, DARK, dark * e);
    }
  }
  // one feeler: thick as a tree under the skirt, thin at the foot, jointed, never straight, and hooked at the end like its
  // letter. `j` is used for nothing else in the tower. Only its foot is on the deck: what is above that is in the air, and
  // goes thin round you so that you can see where you're standing
  function feeler(pen, g, f, i, t, p) {
    if (f.cut) return; const c = GH.middle(g), hook = f.hook || (i % 2 ? 1 : -1), foot = GH.foot(g, f), rx = g.sx + f.u * RX * 0.86, ry = Math.min(foot.y - 3, c.y + skirt(f.u) - 1), n = Math.max(3, Math.round(foot.y - ry));
    const slow = t * 0.8 + i * 1.7, sway = (f.lean || 0) * 9 + Math.sin(slow) * Math.min(3, n / 7), X = (k) => rx + (foot.x - rx) * k * k + Math.sin(k * Math.PI) * sway + Math.sin(k * 7 - slow * 1.6 + i) * 1.5 * k * Math.min(1, n / 14);
    for (let dx = -8; dx <= 8; dx++) for (let dy = -2; dy <= 2; dy++) { const r = (dx / 8) ** 2 + (dy / 2.2) ** 2; if (r <= 1) pen.mix(foot.x + dx, foot.y + dy, DARK, 0.62 * (1 - r * 0.6)); }
    for (let q = 0; q < n; q++) {
      const k = q / n, y = Math.round(ry + q), x = Math.round(X(k)), nx = Math.round(X((q + 1) / n)), joint = 5 + (i % 3), knee = q % joint === joint - 1, w = Math.max(1, Math.round((3.6 - 2.3 * k) * Math.min(1, 0.5 + n / 24))) + (knee ? 1 : 0), hang = n - q > 4;
      for (let d = -w; d <= w; d++) {
        const roll = (d + w) / (2 * w || 1), s = (0.6 - 0.36 * roll) * (0.95 - 0.25 * k), edge = Math.abs(d) === w, near = hang ? Math.hypot(x + d - p.x, (y - p.y) * 1.86) : 99;
        if (near < 9) { pen.mix(x + d, y, fade(HIDE, s), 0.16); if (edge) pen.put(x + d, y, d < 0 ? '(' : ')', fade(HIDE, 0.6)); continue; }
        const ch = edge ? (knee ? (d < 0 ? '(' : ')') : nx > x ? '\\' : nx < x ? '/' : '│') : knee ? '─' : d === 0 && q % 2 ? 'j' : NB; pen.put(x + d, y, ch, knee && !edge ? mix(HIDE, BRICK, 0.75) : fade(HIDE, edge ? 0.95 - 0.35 * roll : 0.5), fade(HIDE, knee ? s * 0.8 : s));
      }
    }
    const fx0 = Math.round(foot.x), fy0 = Math.round(foot.y), toe = f.curl ? [] : [[0, 0, 'j'], [hook, 0, 'j'], [hook * 2, 0, 'j'], [hook * 3, 0, 'j'], [hook * 4, 0, hook > 0 ? ')' : '('], [-hook, 0, hook > 0 ? '(' : ')'], [hook * 4, -1, hook > 0 ? '/' : '\\'], [hook * 3, -1, '_']];
    for (const [a, b, ch] of toe) pen.put(fx0 + a, fy0 + b, ch, HIDE, fade(HIDE, b ? 0.24 : 0.36));
  }
  GH.foot = (g, f) => ({ x: g.sx + f.u * RX * 0.9 + (f.dx || 0), y: g.sy + f.v * SRY + (f.dy || 0) });
  // how much of the floor its body hides at a cell, 0..1. When you're under it, it's an outline with the floor showing
  // through; when you're beside it, it's solid
  function cover(g, p, x, y) { if (g.ride) return 1; const v = g.veil == null ? (GH.covers(g, p.x, p.y) ? 1 : 0) : g.veil; if (!v) return 1; const d = Math.hypot(x - p.x, (y - p.y) * 1.86); return 1 - v * (1 - 0.1 - 0.42 * smooth(22, 62, d)); }
  // the seams laced with chain: g.open has the ones being pulled (k: how far, 0..1); the rest of this height's still have their chain
  const laced = (g, j) => (g.open || []).find((o) => o.j === j) || (g.laced && g.laced().includes(j) ? { k: 0 } : null);
  function body(pen, g, t, p) {
    const c = GH.middle(g), cx = Math.round(c.x), cy = Math.round(c.y), tip = g.tip || [0, 0], cr = crackCells(3 + 2 * (g.sore || 0)), lit = g.lit || 0, F = facePos(g), breath = Math.sin(t * 0.8) * 0.5;
    for (let dy = 1 - TOP; dy <= LOW + 2; dy++) {
      const h = Math.round(half(Math.min(dy, LOW)) + (dy < 0 ? breath : 0)); if (h < 0) continue; const above = half(dy - 1), below = half(dy + 1);
      for (let dx = -h; dx <= h; dx++) {
        const u = dx / RX, sk = skirt(u); if (dy > sk) continue; const x = cx + dx, y = cy + dy, rim = Math.abs(dx) >= h - 1 || Math.abs(dx) > above || dy >= sk, a = cover(g, p, x, y);
        // light from the upper left; gores like a balloon's, meeting at the crown; the bottom third in its own shade
        const nx = h ? dx / h : 0, ny = dy / (dy < 0 ? TOP : LOW), up = 0.62 - 0.3 * nx - 0.24 * ny + 0.25 * (tip[0] * nx + tip[1] * ny), gore = Math.asin(clamp(nx, -1, 1)) / (Math.PI / 2) * 5, seam = Math.abs(gore - Math.round(gore)) < 2.6 / Math.max(14, h) && Math.abs(nx) < 0.97;
        const s = clamp(up, 0.2, 0.95), k = !g.ride && x > F.x - 2 && x < F.x + F.w + 1 && y >= F.y - 1 && y <= F.y + F.h ? null : cr.get(dy * 1000 + dx);
        let ch = ' ', col = fade(HIDE, 0.5 + 0.5 * s), bg = fade(HIDE, 0.16 + 0.42 * s);
        if (seam) { ch = nx < -0.08 ? '(' : nx > 0.08 ? ')' : '│'; col = fade(HIDE, 0.2 + 0.36 * s); bg = fade(HIDE, 0.12 + 0.36 * s); }
        else if (hash(x - cx, dy, 3) < 0.05) { ch = dy < 0 ? '\'' : ','; col = fade(HIDE, 0.3 + 0.35 * s); }
        const J = Math.round(gore), O = seam && laced(g, J); if (O && dy >= -13 && dy <= 6) { if ((dy + 13) / 19 < O.k) { ch = (dy + Math.floor(t * 6)) & 1 ? '≈' : '^'; col = [255, 220, 150]; bg = mix([150, 40, 22], FIRE, 0.25 + 0.25 * Math.sin(t * 5 + dy)); } else if (g.ride) { ch = dy & 1 ? '8' : 'o'; col = [214, 190, 160]; } }
        if (k) { ch = k; col = mix(BRICK, FIRE, lit); bg = mix(fade(BRICK, 0.42 + 0.2 * s), fade(FIRE, 0.6), lit); }
        if (rim) { const slope = dy < 0 ? (nx < 0 ? '/' : '\\') : '│'; ch = dy >= sk ? (skirt((dx - 1) / RX) > sk ? '/' : skirt((dx + 1) / RX) > sk ? '\\' : '_') : dy <= -TOP + 1 ? '_' : dy < -TOP * 0.45 ? (Math.abs(dx) > above + 1 ? '-' : slope) : nx < 0 ? '(' : ')'; col = HIDE; bg = fade(HIDE, a > 0.6 ? 0.5 : 0.3); }
        if (a > 0.97 || rim || (k && a > 0.3)) pen.put(x, y, ch, col, bg);
        else { pen.mix(x, y, fade(HIDE, 0.2 + 0.4 * s), a); if (k || (seam && hash(x, y, 2) < 0.5)) pen.put(x, y, k || '·', k ? fade(BRICK, 0.9) : fade(HIDE, 0.45)); }
      }
    }
    if (!g.ride) face(pen, g, t, p);
  }
  const facePos = (g) => { const art = FACES[g.face || 'shut'], c = GH.middle(g); return { art, x: Math.round(c.x + clamp(g.look || 0, -1, 1) * RX * 0.46 - art[0].length / 2), y: Math.round(c.y) - 2 + Math.round((g.lookY || 0) * 2), w: art[0].length, h: art.length }; };
  GH.facePos = facePos;
  function face(pen, g, t, p) {
    const f = facePos(g), under = GH.covers(g, p.x, p.y), ink = under ? fade(HIDE, 0.95) : [44, 28, 30];
    f.art.forEach((r, j) => Array.from(r).forEach((ch, i) => { const x = f.x + i, y = f.y + j; if (ch === ' ' || (under && Math.hypot(x - p.x, (y - p.y) * 1.86) < 7)) return;
      if (ch === '#') pen.put(x, y, g.heat ? '^' : NB, FIRE, mix([20, 6, 8], fade(FIRE, 0.75), (g.heat || 0) * (0.55 + 0.45 * hash(i, j, Math.floor(t * 8)))));
      else if (ch === '%') pen.put(x, y, NB, DARK, [22, 12, 16]); else if (ch === '@') pen.put(x, y, '●', [255, 96, 70], [120, 22, 18]);
      else if (ch === ';') pen.put(x, y, (Math.floor(t * 6) + j + i) % 3 ? '¦' : '\'', [190, 222, 250], [70, 96, 128]); else pen.put(x, y, ch, ink); }));
  }
  // on its back: the deck is a long way down and dim, and the hill you're on has folds in it
  function below(pen, z, v) { const VW = W.VIEW_W, VH = W.VIEW_H, p = z.player, ox = clamp(p.x - (VW >> 1), 0, Math.max(0, z.w - VW)), oy = clamp(p.y - (VH >> 1), 0, Math.max(0, z.h - VH)); for (let y = oy - 2; y <= oy + VH + 2; y++) for (let x = ox - 2; x <= ox + VW + 2; x++) pen.mix(x, y, [30, 24, 44], v); }
  const FOLDS = [[-.6, -.2, 16], [-.12, -.55, 20], [.34, -.32, 18], [-.28, .2, 22], [.5, .16, 15], [.06, -.08, 14]];
  function folds(pen, g) { const c = GH.middle(g); for (const [u, v, n] of FOLDS) for (let i = 0; i < n; i++) { const k = i / (n - 1) - 0.5, x = c.x + u * RX + i - n / 2, y = c.y + v * (v > 0 ? LOW : TOP) + k * k * 6; if (GH.crackAt(g, Math.round(x), Math.round(y))) continue; pen.put(x, y, Math.abs(k) > 0.3 ? (k < 0 ? '`' : '\'') : '~', fade(HIDE, 0.36), fade(HIDE, 0.27)); pen.mix(x, y + 1, DARK, 0.22); } }
  const WEEPER = GH.WEEPER = { shut: [' .--. ', '( -- )', ' )  ( ', ' j  j '], open: [' .--. ', '( oo )', ' )()( ', ' j  j '] };
  function sleeper(pen, x, y, open, t, i) { const a = WEEPER[open ? 'open' : 'shut']; a.forEach((r, j) => Array.from(r).forEach((ch, k) => { const edge = '._-(' .includes(ch) || k === 5; if (ch === ' ' && (j === 0 || j === 3 || k === 0 || k === 5)) return; pen.put(x - 3 + k, y - 2 + j + (Math.sin(t + i) > 0.9 && j === 0 ? 0 : 0), ch === ' ' ? NB : ch, edge ? [250, 246, 236] : [70, 44, 48], fade(HIDE, 0.82 - 0.08 * j)); })); }
  GH.sleeper = sleeper;
  GH.draw = (z, g) => {
    fx.add(z, { life: 1e9, anywhere: true, layer: 'ground', until: () => g.gone, draw: (pen) => { if (!g.ride) shadow(pen, g); } });
    fx.add(z, { life: 1e9, anywhere: true, layer: 'air', until: () => g.gone, clearOf: () => !g.ride, draw: (pen) => {
      const t = z.t; if (g.ride) below(pen, z, 0.62);
      const order = g.feelers.map((f, i) => [f, i]).sort((a, b) => a[0].v - b[0].v), low = g.alt < 8;
      if (!low) { for (const [f, i] of order) feeler(pen, g, f, i, t, z.player); if (g.ride) below(pen, z, 0.4); }
      body(pen, g, t, z.player); if (g.ride) { folds(pen, g); (g.cling || []).forEach(([u, v, o], i) => { const c = GH.middle(g); sleeper(pen, Math.round(c.x + u * RX), Math.round(c.y + v * TOP), o, t, i); }); }
      if (low && !g.ride) for (const [f, i] of order) if (f.v > 0.3 || f.held || f.tied) feeler(pen, g, f, i, t, z.player);
    } });
    return g;
  };
  GH.feelers = () => [[-.86, .1], [-.66, .5], [-.45, -.05], [-.24, .7], [.0, .3], [.22, .74], [.42, .02], [.63, .46], [.87, .2]].map(([u, v]) => ({ u, v }));
})();
