// Touch controls for phones and tablets (docs/wiki/10-tech-contract.md "Touch controls").
// The owner asked for a mobile port that "just has to run and might be kinda wonky": the world is keyboard-driven,
// so on a touch screen this draws an on-screen pad (8 directions) and action buttons while the outdoor map is
// showing, and each button sends the same key events a keyboard would (keydown on press, keyup on release) to
// window, so every control (held walking, diagonals, buffered taps, dialogs closing on a step) works unchanged.
// Shown when the device has a coarse pointer or touch, or with ?touch=1 in the URL (tests, desktop preview);
// ?touch=0 hides it. Menus, shops and dialogs are already click/tap driven and need nothing here.
(function () {
  const q = new URLSearchParams(location.search);
  const forced = q.get('touch');
  const isTouch = forced === '1' || (forced !== '0' && ((window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window));
  G.touch = { on: isTouch };
  if (!isTouch) return;
  document.documentElement.classList.add('touch');
  console.log('[touch] touch controls on (' + (forced === '1' ? '?touch=1' : 'touch device') + ')');

  const send = (type, key) => window.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));
  const root = document.createElement('div');
  root.id = 'touchpad';
  root.setAttribute('aria-label', 'touch controls');
  // the pad: the middle cell is empty; a diagonal holds two keys, as W+D does on a keyboard
  const PAD = [['wa', '↖'], ['w', '↑'], ['wd', '↗'], ['a', '←'], ['', ''], ['d', '→'], ['sa', '↙'], ['s', '↓'], ['sd', '↘']];
  const pad = document.createElement('div'); pad.className = 'tp-pad';
  for (const [keys, label] of PAD) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tp-btn tp-dir'; b.textContent = label;
    if (!keys) { b.disabled = true; b.classList.add('tp-mid'); } else hold(b, keys.split(''));
    pad.appendChild(b);
  }
  const acts = document.createElement('div'); acts.className = 'tp-acts';
  root.append(pad, acts);
  document.body.appendChild(root);

  // press-and-hold: keydown for each key on press, keyup on release (or when the finger slides off / is cancelled)
  function hold(b, keys) {
    let down = false;
    const press = (ev) => { ev.preventDefault(); if (down) return; down = true; b.classList.add('on'); if (b.setPointerCapture && ev.pointerId != null) try { b.setPointerCapture(ev.pointerId); } catch (e) { /* not capturable: release still fires on the button */ } for (const k of keys) send('keydown', k); };
    const release = (ev) => { if (ev) ev.preventDefault(); if (!down) return; down = false; b.classList.remove('on'); for (const k of keys) send('keyup', k); };
    b.addEventListener('pointerdown', press);
    b.addEventListener('pointerup', release);
    b.addEventListener('pointercancel', release);
    b.addEventListener('lostpointercapture', release);
    b.addEventListener('contextmenu', (ev) => ev.preventDefault());   // a long press must not open the phone's menu
  }

  // the action buttons follow what you have now (the HUD's key list): flash, eat, spells 1-4, item verbs 5-0
  let sig = '';
  function actions() {
    const W = G.world, out = [['f', 'flash']];
    out.push(['h', 'eat']);
    if (G.tabUnlocked('map')) out.push(['m', 'map']);
    if (W.spellSlots) for (const [k, s] of Object.entries(W.spellSlots())) out.push([k, s.name]);
    if (W.verbSlots) for (const k of W.VERB_KEYS || []) { const v = W.verbSlots()[k]; if (v) out.push([k, v.name]); }
    if (G.realm && G.realm.keys && W.zone) out.push(...G.realm.keys(W.zone));   // c, b, e, r in the realm after the naga: only the ones that would do something now (js/content/realm/core.js)
    return out;
  }
  function rebuild(list) {
    acts.textContent = '';
    for (const [k, name] of list) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tp-btn tp-act';
      b.innerHTML = '<span class="tp-k"></span><span class="tp-n"></span>';
      b.firstChild.textContent = k; b.lastChild.textContent = String(name).replace(/^(a|an|the) /i, '');
      hold(b, [k]);
      acts.appendChild(b);
    }
  }
  // shown only while the outdoor map is up (W.visible); polled, so no game code has to know about it
  // the map is drawn at a fixed cell size (~600 px wide); on a phone it is shrunk with CSS zoom to the screen's width,
  // so the page never lays out wider than the screen (which made the phone zoom the whole page out, the pad included)
  let mapZoom = 1;
  function fitMap() {
    const m = document.querySelector('.world-map'); if (!m) return;
    const avail = document.documentElement.clientWidth - 16;
    const natural = m.getBoundingClientRect().width / mapZoom;
    const z = natural > avail ? Math.max(0.3, Math.floor((avail / natural) * 100) / 100) : 1;
    if (z !== mapZoom) { mapZoom = z; m.style.zoom = z === 1 ? '' : String(z); console.log('[touch] map zoom', z, '(map ' + Math.round(natural) + ' px, screen ' + avail + ' px)'); }
  }
  // ASCII art wider than the screen (the jar, the world map board, shop art...) is shrunk to fit the same way, one
  // block at a time, so ordinary text keeps its size. Each block remembers its own zoom (data-tz).
  function fitArt() {
    const avail = document.documentElement.clientWidth - 16;
    for (const el of document.querySelectorAll('#app pre, #dialog pre, #cinema pre')) {
      if (el.closest('.world-map') || el.closest('.wm-scroll') || !el.offsetParent) continue;   // the world map's sheet scrolls instead
      const z0 = +el.dataset.tz || 1, natural = el.scrollWidth;   // scrollWidth is in the element's own (unzoomed) px
      const z = natural * 1 > avail ? Math.max(0.35, Math.floor((avail / natural) * 100) / 100) : 1;
      if (z !== z0) { el.dataset.tz = z; el.style.zoom = z === 1 ? '' : String(z); }
    }
  }
  function tick() {
    fitArt();
    const W = G.world, show = !!(W && W.zone && W.visible);
    root.classList.toggle('show', show);
    document.body.classList.toggle('touch-world', show);
    if (show) fitMap();
    if (show) {
      const list = actions(), s = JSON.stringify(list);
      if (s !== sig) { sig = s; rebuild(list); }
    }
  }
  setInterval(tick, 250);
  G.on && G.on('boot', tick);
})();
