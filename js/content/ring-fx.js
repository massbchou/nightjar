// The fairy ring's effects (owner, 2026-12-18: "add a fun effect inside the faerie ring and a transition effect").
// Used by both ends of the way through: Glimmerfield's ring at sunset (meadow.js ringTick/onFrame) and the twilight
// glade's ring (twilight.js). Pure decoration: the way through still happens on the zone's own ticks (two ticks
// standing in the middle), so nothing here changes when or whether you go through.
//   G.ringFx.frame(z, caps, stood, dt)  every frame while you stand in the middle of an open ring. stood: seconds
//        so far. Sparks rise from the caps faster and faster, the caps pulse in a wave round the circle, and the
//        screen takes on a pink tint that deepens until you go.
//   G.ringFx.idle(z, caps, base)         every frame otherwise: the caps settle back to `base` intensity, the tint goes.
//   G.ringFx.through()                   at the moment of going through: a burst of pink light with a swirl of
//        sparks that clears over about 1.4 s onto the place you arrive at.
// With "reduce flicker" on (options, flag reduceFlicker) there are no sparks, pulse or swirl: only the tint and a
// plain fade.
(function () {
  const BUILD = 2;   // seconds to full tint: the ring takes you after two ticks
  const SPARK = ['*', '·', '+', '✦', '˚', '°'];
  const COLOR = ['#ff60b8', '#ffb0e0', '#e8c0ff', '#ffd27a'];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const calm = () => !!G.flag('reduceFlicker');

  let el = null;
  function overlay() {
    if (el && el.isConnected) return el;
    el = document.createElement('div'); el.id = 'ringfx'; el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
    return el;
  }
  const tint = (a) => { const o = overlay(); if (o.classList.contains('burst')) return; o.style.opacity = String(a); };

  function frame(z, caps, stood, dt) {
    const k = Math.min(1, stood / BUILD);
    tint(0.15 + 0.45 * k);
    if (calm() || !caps.length) return;
    z._rfxN = (z._rfxN || 0) + dt * (5 + 20 * k);   // sparks a second
    while (z._rfxN >= 1) { z._rfxN -= 1; const c = pick(caps); z.float(c.x, c.y, pick(SPARK), pick(COLOR), 0.7 + 0.7 * Math.random()); }
    z._rfxW = (z._rfxW || 0) + dt * (2 + 8 * k);    // the wave round the circle speeds up
    caps.forEach((c, i) => { if (c.light) c.light.intensity = 0.2 + (0.4 + 0.6 * k) * (Math.sin(z._rfxW - i * (2 * Math.PI / caps.length)) + 1) / 2; });
  }
  function idle(z, caps, base) {
    if (z._rfxW) { z._rfxW = 0; z._rfxN = 0; for (const c of caps) if (c.light) c.light.intensity = base; }
    if (el && !el.classList.contains('burst') && el.style.opacity !== '0') el.style.opacity = '0';
  }
  function through() {
    const o = overlay();
    o.innerHTML = '';
    if (!calm()) {
      // a ring of sparks that spins out from the middle (css/style.css #ringfx .rfx-swirl)
      const sw = document.createElement('div'); sw.className = 'rfx-swirl';
      for (let i = 0; i < 36; i++) {
        const s = document.createElement('span'), a = (i / 36) * 2 * Math.PI, r = 8 + (i % 4) * 7;
        s.textContent = pick(SPARK); s.style.color = pick(COLOR);
        s.style.left = (50 + r * Math.cos(a)) + '%'; s.style.top = (50 + r * Math.sin(a)) + '%';
        sw.appendChild(s);
      }
      o.appendChild(sw);
    }
    o.classList.remove('clearing'); o.classList.add('burst'); o.style.opacity = '1';
    console.log('[ringfx] through the ring' + (calm() ? ' (reduce flicker: plain fade)' : ''));
    setTimeout(() => { o.classList.add('clearing'); o.style.opacity = '0'; }, 350);
    setTimeout(() => { o.classList.remove('burst', 'clearing'); o.innerHTML = ''; }, 1900);
  }
  G.ringFx = { frame, idle, through, BUILD };
  // a new game or a load must not leave the tint up
  G.on('reset', () => { if (el) { el.classList.remove('burst', 'clearing'); el.innerHTML = ''; el.style.opacity = '0'; } });
})();
