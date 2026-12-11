// THE ENDING: inside the Nightjar, the lullaby, DAWN, credits. See docs/wiki/40-ending.md.
// Entry points (called by the summit zone):
//   G.ending.startInside()   - fight ending, phase 3: the player is swallowed
//   G.ending.lullaby(onFail) - lullaby minigame; on success goes straight to dawn
//   G.ending.dawn(kind)      - 'fight' | 'lullaby'
(function () {
  const E = G.ending = {};
  // Tuned from cold playtests: a late-game jar is ~15-60 ff/s and holds ~20k when you get here.
  // Inside, the sun pulls fireflies in: the jar fills 3x faster (rate source 'inside'), so the
  // segment is a few minutes, not a quarter of an hour.
  const SUN_TARGET = 30000;
  const insideNow = () => G.flag('inside') && !G.flag('dawn') && G.state.tab === 'inside';
  G.addRateSource('inside', () => insideNow() ? 2 * G.totalRateBase() : 0, { multiplier: true });
  // The sun's pull: whatever the sun still needs (beyond what is fed, in flight or in the jar) arrives
  // within PULL_SECONDS, so the segment is never a long wait (a cold playtest found it 'mostly waiting').
  // A bigger jar still finishes sooner: the pull only tops up the jar's own 3x rate. Computed from
  // totalRateBase (multiplier-type source) so it never feeds back into itself.
  // A deadline, not a rate proportional to the gap (that decays forever): by PULL_SECONDS of time
  // spent inside (counter insideT, saved, so a reload doesn't restart it) the jar has received what
  // the sun still needs. Before that, it tops up at gap / time left.
  const PULL_SECONDS = 50;
  G.on('tick', () => { if (insideNow()) G.addCount('insideT'); });
  G.addRateSource('sunpull', () => {
    if (!insideNow()) return 0;
    const left = Math.max(3, PULL_SECONDS - G.count('insideT'));
    // fireflies swallowed by motes don't count as on their way: ignoring the motes never stalls the
    // sun (popping them still finishes it sooner)
    const need = SUN_TARGET - G.count('sunFed') - (G.count('sunAir') - heldByMotes()) - G.ff();
    return need > 0 ? Math.max(0, need / left - 3 * G.totalRateBase()) : 0;
  }, { multiplier: true });
  G.registerCast({ id: 'sun', name: 'the sun', role: 'itself', line: 'It overslept, and would like everyone to stop bringing it up.', order: 999 });
  G.registerSecret('sun_snooze', 'five more minutes');
  G.registerNote({ id: 'n_inside', cat: 'places', title: 'inside the nightjar', text: () => G.flag('dawn') ? 'It was quiet in there, and full of stars. The sun was curled up in the middle of it all, snoring softly, until you woke it up.' : 'It\'s quiet in here, and full of stars. Curled up in the middle of it all, snoring softly, is the sun.' });

  // ---------------------------------------------------------------- inside
  const W = 76, H = 24;
  let stars = [], motes = [], flying = [], el, preEl, msgEl, btnEl, barEl, etaEl, t0 = 0;
  const fed = () => G.count('sunFed');
  const progress = () => G.clamp(fed() / SUN_TARGET, 0, 1);
  // fireflies swallowed by shadow motes and not yet popped back out (they count in sunAir too)
  const heldByMotes = () => motes.reduce((a, m) => a + (m.ate || 0), 0);
  E._insideStats = () => ({ fed: fed(), air: G.count('sunAir'), held: heldByMotes(), jar: G.ff(), motes: motes.length });

  function initStars() {
    stars = [];
    for (let i = 0; i < 90; i++) stars.push({ x: G.irand(0, W - 1), y: G.irand(0, H - 1), ph: Math.random() * 6, c: G.pick(['.', '.', '.', '*', "'"]) });
  }

  function sunArt(p, t) {
    const face = p < 0.25 ? ['-   -', '  o  ', ' zZz '] : p < 0.5 ? ['-   -', '  ~  ', '  zZ '] : p < 0.75 ? ['o   -', '  ~  ', '     '] : p < 0.97 ? ['o   o', '  -  ', '     '] : ['O   O', ' \\_/ ', '     '];
    const core = [
      "   .-'''''-.   ",
      "  /         \\  ",
      " |   " + face[0] + "   | ",
      " |    " + face[1] + "  | ",
      "  \\   " + face[2] + " /  ",
      "   '-.....-'   ",
    ];
    // 16 rays, evenly spaced; they lengthen as the sun wakes (none at all while fast asleep)
    const rays = [];
    if (p > 0.08) for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + t * 0.05;
      const len = p * 3.2 + Math.sin(t * 2 + i) * 0.4 * p;
      rays.push({ a, len });
    }
    return { core, rays };
  }

  function renderInside(t) {
    const grid = []; const col = [];
    for (let y = 0; y < H; y++) { grid.push(new Array(W).fill(' ')); col.push(new Array(W).fill(null)); }
    const p = progress();
    for (const s of stars) {
      const tw = Math.sin(s.ph + t * 1.3);
      if (tw > -0.3) { grid[s.y][s.x] = s.c; col[s.y][s.x] = tw > 0.6 ? 'var(--fg)' : 'var(--dim)'; }
    }
    const cx = 38, cy = 11;
    const sun = sunArt(p, t);
    for (const r of sun.rays) {
      for (let d = 4.5; d < 4.5 + r.len; d += 0.5) {
        const x = Math.round(cx + Math.cos(r.a) * d * 2), y = Math.round(cy + Math.sin(r.a) * d * 0.9);
        if (x >= 0 && y >= 0 && x < W && y < H) { grid[y][x] = Math.abs(Math.cos(r.a)) > 0.7 ? '-' : Math.abs(Math.sin(r.a)) > 0.7 ? '|' : (Math.cos(r.a) * Math.sin(r.a) > 0 ? '\\' : '/'); col[y][x] = 'var(--ff)'; }
      }
    }
    const glow = Math.round(60 + 195 * p);
    const sunCol = 'rgb(' + glow + ',' + Math.round(glow * 0.8) + ',' + Math.round(40 + 60 * p) + ')';
    sun.core.forEach((line, j) => { for (let i = 0; i < line.length; i++) { const x = cx - 7 + i, y = cy - 3 + j; if (line[i] !== ' ' || (j > 0 && j < 5 && i > 1 && i < 13)) { grid[y][x] = line[i]; col[y][x] = sunCol; } } });
    for (const f of flying) { const x = Math.round(f.x), y = Math.round(f.y); if (x >= 0 && y >= 0 && x < W && y < H) { grid[y][x] = '*'; col[y][x] = 'var(--ff)'; } }
    for (const m of motes) { const x = Math.round(m.x), y = Math.round(m.y); if (x >= 0 && y >= 0 && x < W && y < H) { grid[y][x] = m.full ? '@' : 'o'; col[y][x] = '#6b4f8a'; } }
    let html = '';
    for (let y = 0; y < H; y++) {
      let run = '', rc;
      const flush = () => { if (run) html += rc ? '<span style="color:' + rc + '">' + G.esc(run) + '</span>' : G.esc(run); run = ''; };
      for (let x = 0; x < W; x++) { const c = grid[y][x], cc = c === ' ' ? rc : col[y][x]; if (cc !== rc) { flush(); rc = cc; } run += c; }
      flush(); html += '\n';
    }
    preEl.innerHTML = html;
    const bars = 40, fill = Math.round(p * bars);
    barEl.innerHTML = 'the sun: [<span class="c-ff">' + '#'.repeat(fill) + '</span>' + '.'.repeat(bars - fill) + '] ' + Math.floor(p * 100) + '%';
  }

  function feed(n) {
    if (n <= 0 || !G.spend(n)) return;
    G.state.released += n;
    // `flying` and `motes` live only in memory; G.count('sunAir') tracks the fireflies they hold, so a
    // reload can hand them back to the jar instead of losing them (see the boot handler below).
    G.addCount('sunAir', n);
    const vis = Math.min(n, 40);
    for (let i = 0; i < vis; i++) flying.push({ x: G.rand(10, 66), y: H - 1, w: n / vis, ph: Math.random() * 6 });
    G.ui.updateCounter(); refreshInside();
  }

  const sunLines = [
    [0.05, 'The sun mumbles something. It sounds like "mmf."'],
    [0.15, 'The sun rolls over. "Five more minutes," it says.'],
    [0.3, 'It\'s getting warmer in here.'],
    [0.5, 'One of the sun\'s eyes opens, then closes, then opens again. It squints at you.'],
    [0.7, '"Is it morning?" says the sun. You nod. "Huh," it says. "Feels like it."'],
    [0.9, 'The sun stretches, and everything turns gold. The Nightjar\'s insides creak.'],
  ];
  function refreshInside() {
    if (!btnEl) return;
    const specs = [[1, 'let one go'], [10, 'let ten go'], [100, 'let a hundred go'], [1000, 'let a thousand go']]
      .map(([n, label]) => ({ label, fn: () => feed(n), cls: 'ffbtn', disabled: G.ff() < n }));
    specs.push({ label: 'let them all go', fn: () => feed(G.ff()), cls: 'ffbtn', disabled: G.ff() < 1 });
    G.ui.syncButtons(btnEl, specs); // never rebuild per tick: see ui.syncButtons
    // how long until the sun wakes, at the current rate (counting what is already in the jar)
    if (etaEl) {
      const need = SUN_TARGET - fed() - G.count('sunAir') - G.ff(), r = G.totalRate();
      etaEl.textContent = fed() >= SUN_TARGET ? '' : need <= 0 ? 'You have enough in the jar. Let them go.' :
        // plain words, not a readout (a playtester found the old numbers 'like a spreadsheet')
        'The sun needs more light than you hold. In here your jar fills fast: about ' + Math.max(1, Math.ceil(need / Math.max(1, r) / 60)) + ' ' + G.pl(Math.ceil(need / Math.max(1, r) / 60), 'minute', 'minutes') + ' more should do it. Let them go whenever you like; every one counts.';
    }
    if (G.ff() >= 1 && msgEl.textContent.startsWith('Your jar is empty')) msgEl.textContent = 'The jar is filling again. Let them go.';
    if (G.ff() < 1 && fed() < SUN_TARGET) msgEl.textContent = 'Your jar is empty, but fireflies are still finding it, even in here. Wait for them. The sun isn\'t going anywhere.';
  }

  function stepInside(dt, t) {
    // fireflies fly toward the sun; motes intercept them
    for (const f of flying) {
      const dx = 38 - f.x, dy = 11 - f.y, d = Math.hypot(dx, dy);
      f.x += (dx / d) * dt * 18 + Math.sin(t * 5 + f.ph) * dt * 4; f.y += (dy / d) * dt * 9;
      if (d < 4) { f.done = true; G.addCount('sunFed', f.w); G.addCount('sunAir', -f.w); }
      for (const m of motes) if (!f.done && Math.hypot(m.x - f.x, (m.y - f.y) * 2) < 2) { f.done = true; m.ate = (m.ate || 0) + f.w; m.full = m.ate > 200; }
    }
    flying = flying.filter(f => !f.done);
    // motes drift; a few always swirl. More as the sun wakes (the night fights back).
    const want = 3 + Math.floor(progress() * 8);
    if (motes.length < want && Math.random() < dt * 0.5) motes.push({ x: G.pick([2, 73]), y: G.rand(3, 20), vx: 0, vy: 0, ph: Math.random() * 6 });
    for (const m of motes) {
      m.vx += (38 - m.x) * 0.02 * dt + G.rand(-3, 3) * dt; m.vy += (11 - m.y) * 0.04 * dt + G.rand(-2, 2) * dt;
      // orbit, don't hit the sun
      const d = Math.hypot(m.x - 38, (m.y - 11) * 2); if (d < 14) { m.vx += (m.x - 38) * 0.1 * dt; m.vy += (m.y - 11) * 0.2 * dt; }
      m.vx *= 0.98; m.vy *= 0.98; m.x += m.vx * dt * 3; m.y += m.vy * dt * 1.5;
      m.x = G.clamp(m.x, 0, W - 1); m.y = G.clamp(m.y, 0, H - 1);
    }
    const p = progress();
    for (const [th, line] of sunLines) if (p >= th && !G.flag('sunline_' + th)) { G.setFlag('sunline_' + th); msgEl.textContent = line; if (th === 0.15) G.findSecret('sun_snooze'); }
    if (p >= 1 && !G.flag('dawn') && !E._dawning) { E._dawning = true; setTimeout(() => E.dawn('fight'), 1500); msgEl.textContent = 'The sun opens both eyes. It\'s VERY bright in here.'; }
  }

  function clickMote(ev) {
    const r = preEl.getBoundingClientRect();
    const cw = r.width / W, ch = r.height / H;
    const x = (ev.clientX - r.left) / cw, y = (ev.clientY - r.top) / ch;
    for (const m of motes) if (Math.hypot(m.x - x, (m.y - y) * 2) < 2.5) popMote(m);
    motes = motes.filter(m => !m.dead);
  }
  function popMote(m) {
    m.dead = true;
    if (m.ate) { const back = Math.floor(m.ate); G.addCount('sunFed', back); G.addCount('sunAir', -m.ate); msgEl.textContent = 'You pop a shadow. ' + G.fmt(back) + ' stolen fireflies tumble out and dive into the sun.'; }
    else msgEl.textContent = G.pick(['Pop.', 'The shadow bursts.', 'Got one.']);
  }

  G.registerTab({
    id: 'inside', order: 95, label: 'inside',
    init(e) {
      el = e; e.innerHTML = '';
      preEl = G.ui.el('pre', { class: 'clickable-none' }); barEl = G.ui.el('div', { class: 'muted' });
      msgEl = G.ui.el('div', { id: 'inside-msg' }); btnEl = G.ui.el('div'); etaEl = G.ui.el('div', { class: 'muted' });
      e.append(preEl, barEl, msgEl, btnEl, etaEl);
      // mousedown, not click: the pre is re-rendered every frame (see the attic for why click fails)
      preEl.addEventListener('mousedown', (ev) => { if (ev.button === 0) clickMote(ev); });
      initStars();
    },
    show() { document.body.classList.add('cinematic'); refreshInside(); },
    hide() { document.body.classList.remove('cinematic'); },
    frame(dt) { const t = performance.now() / 1000; stepInside(dt, t); renderInside(t); },
    // playtest harness: the motes are clicked by position, so list them as clickable things
    agentTargets: () => (progress() >= 1 ? [] : motes).map((m) => ({ label: 'a shadow mote' + (m.ate ? ' (full of stolen fireflies)' : ''), click: () => { popMote(m); motes = motes.filter((q) => !q.dead); } })),
  });
  G.on('tick', () => { if (G.state.tab === 'inside') refreshInside(); });

  E.startInside = () => {
    console.log('[ending] swallowed: inside the nightjar');
    G.setFlag('inside');
    G.discover('n_inside');
    G.ui.unlockTab('inside');
    G.ui.switchTab('inside');
    msgEl.textContent = 'The Nightjar swallows you whole. It\'s dark at first, and then you see there are stars in here. In the middle of them, curled up and snoring softly, is the sun.\n\nThe jar is still in your hands. Let them go. The shadows in here will try to catch them: click a shadow to pop it.';
  };
  // Resume inside after a reload
  G.on('boot', () => {
    const air = Math.floor(G.count('sunAir'));
    if (air > 0) {
      G.state.counters.sunAir = 0; G.gain(air);
      console.log('[ending] reload inside: returned', air, 'in-flight/stolen fireflies to the jar');
      setTimeout(() => G.ui.toast(G.fmt(air) + ' fireflies that were still in the air (or in a shadow) find their way back to your jar.', 6000), 500);
    }
    if (G.flag('inside') && !G.flag('dawn')) { G.ui.unlockTab('inside'); G.ui.switchTab('inside'); if (msgEl && !msgEl.textContent) msgEl.textContent = 'You\'re still inside the Nightjar, and the sun is still asleep. Let them go.'; } });

  // ---------------------------------------------------------------- lullaby
  // Notes scroll in; press 1-7 when each reaches the line. Forgiving: 5 of 7 needed... no: all 7, but generous windows and you can retry.
  const NOTES = ['do', 're', 'mi', 'fa', 'sol', 'la', 'ti'];
  E.lullaby = (onFail) => {
    console.log('[ending] lullaby started');
    const ov = G.ui.el('div', { id: 'cinema' });
    (document.querySelector('#app') || document.body).appendChild(ov);
    const pre = G.ui.el('pre'); const msg = G.ui.el('div', { class: 'cin-msg' });
    ov.append(pre, msg);
    msg.textContent = 'You take out the seven scraps of music. The Nightjar tilts its enormous head. (Press each note\'s number as it reaches the line: 1 = do ... 7 = ti.)';
    const seq = [0, 1, 2, 3, 4, 5, 6, 4, 2, 0]; // a little tune, ending on do
    let i = 0, pos = -6, hits = 0, misses = 0, done = false;
    function draw() {
      let s = '\n\n';
      let line = new Array(72).fill(' ');
      for (let k = i; k < seq.length; k++) { const x = Math.round(20 + (k - i) * 9 - pos); if (x >= 0 && x < 68) { const nm = (seq[k] + 1) + ':' + NOTES[seq[k]]; for (let c = 0; c < nm.length; c++) if (x + c < 72) line[x + c] = nm[c]; } }
      s += '        ' + line.join('') + '\n';
      // the note line is printed with an 8-space margin, so the hit point (x = 20) is column 28
      s += '                            ^\n                            |  sing here\n';
      s += '\n   ' + '~'.repeat(Math.min(60, hits * 6)) + '\n';
      pre.textContent = s;
    }
    const speed = 7; // chars per second
    let last = performance.now();
    function frame(now) {
      if (done) return;
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      pos += dt * speed;
      if (pos > 4) { misses++; i++; pos -= 9; msg.textContent = G.pick(['A note slips by. The Nightjar blinks.', 'You miss a note. The Nightjar frowns.']); }
      if (i >= seq.length) return finish();
      draw(); requestAnimationFrame(frame);
    }
    function onKey(e) {
      const n = parseInt(e.key, 10); if (!(n >= 1 && n <= 7) || done) return;
      e.preventDefault();
      if (n - 1 === seq[i] && Math.abs(pos) <= 3.5) { hits++; i++; pos -= 9; msg.textContent = G.pick(['The Nightjar sways a little.', 'The Nightjar\'s eyes droop.', 'You aren\'t a good singer, but it doesn\'t seem to mind.', 'Softly, softly.']); }
      else { misses++; msg.textContent = 'A wrong note. The Nightjar ruffles its feathers.'; }
      if (i >= seq.length) finish();
    }
    function finish() {
      done = true; document.removeEventListener('keydown', onKey);
      const ok = hits >= seq.length - 2;
      console.log('[ending] lullaby result hits', hits, 'misses', misses);
      if (ok) {
        msg.textContent = 'The last note fades, and the Nightjar gives an enormous yawn. Out of its open beak, gently, rolls the sun.';
        setTimeout(() => { ov.remove(); E.dawn('lullaby'); }, 4500);
      } else {
        msg.textContent = 'The song falls apart. The Nightjar shakes its head, wide awake and annoyed. (You can try again.)';
        setTimeout(() => { ov.remove(); if (onFail) onFail(); }, 3000);
      }
    }
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(frame);
  };
  // test hook: G.ending._skipLullaby() resolves the minigame successfully (agent playtests can't do rhythm)
  E._skipLullaby = () => E.dawn('lullaby');

  // ---------------------------------------------------------------- dawn
  const VILLAGE = [
    "                          _                                    ",
    "              /\\         | |        _/\\_                       ",
    "    __       /  \\    ____|_|___    /    \\      __      /\\      ",
    "   /  \\  /\\ /    \\  /  _   _  \\  /  []  \\ /\\ /  \\    /  \\     ",
    "__/ [] \\/  \\| [] |_/  |_| |_|  \\_|      |/  \\ [] \\__/ [] \\____",
  ];
  E.dawn = (kind) => {
    if (G.flag('dawn')) return;
    console.log('[ending] DAWN, ending =', kind);
    G.setFlag(kind === 'lullaby' ? 'endingLullaby' : 'endingFight');
    G.setFlag(kind === 'lullaby' ? 'endingFight' : 'endingLullaby', false); // only one ending, even after a reload mid-sunrise
    G.paused = true;
    const ov = G.ui.el('div', { id: 'cinema' });
    (document.querySelector('#app') || document.body).appendChild(ov);
    const pre = G.ui.el('pre'); const msg = G.ui.el('div', { class: 'cin-msg' });
    ov.append(pre, msg);
    const start = performance.now();
    const Wd = 64, Hd = 16;
    function frame(now) {
      const t = (now - start) / 1000;
      const k = G.clamp(t / 12, 0, 1); // sunrise progress
      const rows = []; for (let y = 0; y < Hd; y++) rows.push(new Array(Wd).fill(' '));
      // sun rises from below the rooftops
      const sy = Math.round(13 - k * 10), sx = 32;
      const disc = [" .-''-. ", "/      \\", "\\      /", " '-..-' "];
      disc.forEach((l, j) => { for (let i = 0; i < l.length; i++) { const y = sy + j, x = sx - 4 + i; if (y >= 0 && y < Hd && l[i] !== ' ') rows[y][x] = l[i]; } });
      if (k > 0.3) for (let r = 0; r < 12; r++) { const a = r / 12 * Math.PI * 2 + t * 0.1, d = 6 + k * 3; const x = Math.round(sx + Math.cos(a) * d * 2), y = Math.round(sy + 1.5 + Math.sin(a) * d); if (y >= 0 && y < Hd - 5 && x >= 0 && x < Wd) rows[y][x] = '.'; }
      VILLAGE.forEach((l, j) => { const y = Hd - VILLAGE.length + j; for (let i = 0; i < Math.min(l.length, Wd); i++) if (l[i] !== ' ') rows[y][i] = l[i]; else if (j === VILLAGE.length - 1) rows[y][i] = '_'; });
      pre.textContent = rows.map(r => r.join('')).join('\n');
      if (t > 4 && !document.body.classList.contains('dawn')) { document.documentElement.classList.add('fade'); document.body.classList.add('dawn'); G.setFlag('dawn'); }
      msg.textContent = t < 4 ? (kind === 'lullaby' ? 'The Nightjar sleeps. Far below, the village is still dark.' : 'You tumble out of the Nightjar in a flood of gold.') :
        t < 9 ? 'And then, over the rooftops of Hollowmere, for the first time in a long time:' : 'Morning.';
      if (t < 14) requestAnimationFrame(frame); else credits(ov, pre, msg, kind);
    }
    requestAnimationFrame(frame);
  };

  function credits(ov, pre, msg, kind) {
    const s = G.state;
    const notes = ['note_do', 'note_re', 'note_mi', 'note_fa', 'note_sol', 'note_la', 'note_ti'].filter(n => G.data.items[n] && G.has(n)).length;
    const h = Math.floor(s.playTime / 3600), m = Math.floor((s.playTime % 3600) / 60);
    const L = [];
    L.push('', '', '                N  I  G  H  T  J  A  R', '', '', '               with, in order of appearance:', '');
    L.push('   you ........................ ' + (kind === 'lullaby' ? 'a terrible singer, a good friend' : 'the one who let them go'));
    for (const c of G.metCast()) L.push('   ' + (c.name + ' ').padEnd(28, '.') + ' ' + (c.role || ''), '        "' + c.line + '"');
    L.push('   ' + 'the fireflies '.padEnd(28, '.') + ' ' + G.fmt(s.totalCaught) + ' of them', '');
    L.push('', '               ~ the long night, in numbers ~', '');
    L.push('   time it took ............... ' + (h ? h + 'h ' : '') + m + 'm');
    L.push('   fireflies caught ........... ' + G.fmt(s.totalCaught));
    L.push('   fireflies let go ........... ' + G.fmt(s.released));
    L.push('   hands warmed on ............ ' + G.fmt(s.warmed));
    L.push('   times the dark took you .... ' + G.count('deaths'));
    // no 'N / total' here: a cold playtest read '1 / 43' as a demo scoreboard. The twins in the
    // village give hints for the ones still missing.
    L.push('   secrets found .............. ' + G.secretsFound() + (G.secretsFound() >= G.secretsTotal() ? '   (all of them)' : ''));
    L.push('   song notes ................. ' + notes + ' / 7');
    L.push('   how it ended ............... ' + (kind === 'lullaby' ? 'you sang it to sleep' : 'you went in after the sun'));
    L.push('', '', '', '                       THE END', '', '', '', '               (But the day is long.)', '', '', '');
    let off = 0;
    const Hc = 18;
    msg.textContent = '';
    const iv = setInterval(() => {
      const view = [];
      for (let i = 0; i < Hc; i++) view.push(L[off + i - Hc + 1] || '');
      pre.textContent = view.join('\n');
      off++;
      if (off > L.length + 2) {
        clearInterval(iv);
        const b = G.ui.btn('step outside', () => {
          ov.remove(); G.paused = false;
          G.state.tabsUnlocked = G.state.tabsUnlocked.filter(t => t !== 'inside');
          document.body.classList.remove('cinematic');
          G.ui.unlockTab('outside');
          G.ui.switchTab('jar');
          G.atticSay && G.atticSay('The clock says 12:00, which is noon. It was 11:59 in the morning the whole time.');
          G.setFlag('creditsSeen');
          G.emit('dawn', kind);
          G.save();
        });
        msg.innerHTML = ''; msg.appendChild(b);
      }
    }, 650);
    console.log('[ending] credits rolling');
  }

  // A reload between the sunrise (flag dawn) and "step outside" would leave the player stuck in a
  // cinematic tab with no tab bar: roll the credits again instead.
  G.on('boot', () => {
    if (!G.flag('dawn') || G.flag('creditsSeen')) return;
    const kind = G.flag('endingLullaby') ? 'lullaby' : 'fight';
    console.log('[ending] reloaded before the credits finished; rolling them again');
    G.paused = true;
    document.body.classList.add('cinematic');
    const ov = G.ui.el('div', { id: 'cinema' });
    (document.querySelector('#app') || document.body).appendChild(ov);
    const pre = G.ui.el('pre'); const msg = G.ui.el('div', { class: 'cin-msg' });
    ov.append(pre, msg);
    credits(ov, pre, msg, kind);
  });
  // dawn persists: light theme on load
  G.on('boot', () => { if (G.flag('dawn')) document.body.classList.add('dawn'); });
  G.on('reset', () => { document.body.classList.toggle('dawn', !!G.flag('dawn')); });
})();
