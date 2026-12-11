// UI shell: header counter, tabs, toasts, dialog panel.
// Tabs are registered with G.registerTab({ id, label, order, init(el), show(el), hide(el), frame(dt) }).
// Each tab owns a persistent container element (#tab-<id>); init runs once, show on every switch.
(function () {
  const ui = G.ui = {};
  const tabs = {};
  G.registerTab = (def) => { tabs[def.id] = def; return def; };
  ui.tabs = tabs;

  const $ = (sel) => document.querySelector(sel);
  ui.$ = $;
  ui.el = (tag, attrs = {}, html = '') => {
    const e = document.createElement(tag);
    for (const k in attrs) {
      if (k === 'onclick') e.addEventListener('click', attrs[k]);
      else if (k === 'class') e.className = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    if (html) e.innerHTML = html;
    return e;
  };
  // A text button in the CB style: looks like [ text ]
  // Whether the page has the light (daytime) theme: after dawn, unless the "soft daylight" option keeps
  // it dark (css/style.css body.dawn.soft-day). Code that picks colours to read on the page background asks this.
  ui.lightPage = () => document.body.classList.contains('dawn') && !document.body.classList.contains('soft-day') && !document.body.classList.contains('night');
  ui.btn = (label, onclick, cls = '') => {
    const b = ui.el('button', { class: 'btn ' + cls }); b.textContent = label;
    b.addEventListener('click', (ev) => { ev.stopPropagation(); onclick(ev); });
    return b;
  };
  // Buttons refreshed on a timer (every tick) must NOT be rebuilt each time: a browser fires `click`
  // only if mousedown and mouseup hit the same live element, so a button replaced mid-press (a human
  // press takes ~100 ms) silently eats the click. syncButtons keeps the existing elements while the
  // label list is unchanged and only updates their handlers and disabled state.
  // specs: [{label, fn, cls?, disabled?}]
  ui.syncButtons = (container, specs) => {
    const sig = specs.map(s => s.label + '|' + (s.cls || '')).join('\n');
    if (container._btnSig !== sig) {
      container.innerHTML = '';
      for (const s of specs) { const b = ui.btn(s.label, (ev) => b._fn(ev), s.cls || ''); container.appendChild(b); }
      container._btnSig = sig;
    }
    specs.forEach((s, i) => { const b = container.children[i]; b._fn = s.fn; b.disabled = !!s.disabled; });
  };

  ui.build = () => {
    const root = $('#app');
    root.innerHTML = '';
    root.appendChild(ui.el('div', { id: 'top' }, '<div id="counter"></div><div id="tabs"></div>'));
    root.appendChild(ui.el('div', { id: 'main' }));
    root.appendChild(ui.el('div', { id: 'toasts' }));
    root.appendChild(ui.el('div', { id: 'dialog', class: 'hidden' }));
    const main = $('#main');
    const ordered = Object.values(tabs).sort((a, b) => (a.order || 0) - (b.order || 0));
    for (const t of ordered) {
      const c = ui.el('div', { id: 'tab-' + t.id, class: 'tab-pane hidden' });
      main.appendChild(c);
      t._el = c; t._inited = false;
    }
    ui.renderTabs();
    ui.switchTab(G.state.tab && G.tabUnlocked(G.state.tab) ? G.state.tab : 'jar', true);
    ui.updateCounter();
  };

  ui.renderTabs = () => {
    const bar = $('#tabs'); if (!bar) return;
    bar.innerHTML = '';
    const unlocked = Object.values(tabs).filter(t => G.tabUnlocked(t.id)).sort((a, b) => (a.order || 0) - (b.order || 0));
    // Utility tabs (def.utility, e.g. options) sit quietly at the end of the bar and don't count
    // toward the "2+ tabs" rule, so the bar of real places only appears once there are two of them.
    const places = unlocked.filter(t => !t.utility);
    const shown = places.length >= 2 ? unlocked : unlocked.filter(t => t.utility);
    bar.classList.toggle('only-utility', places.length < 2);
    for (const t of shown) {
      const b = ui.el('span', { class: 'tab' + (t.utility ? ' util' : '') + (G.state.tab === t.id ? ' active' : '') + (t._new ? ' new' : '') });
      b.textContent = (typeof t.label === 'function' ? t.label() : t.label);
      b.addEventListener('click', () => ui.switchTab(t.id));
      bar.appendChild(b);
    }
  };

  ui.unlockTab = (id) => {
    if (G.tabUnlocked(id)) return;
    G.state.tabsUnlocked.push(id);
    if (tabs[id]) tabs[id]._new = true;
    ui.renderTabs();
  };

  ui.current = () => tabs[G.state.tab];
  ui.switchTab = (id, force) => {
    const t = tabs[id];
    if (!t) throw new Error('Unknown tab ' + id);
    const prev = tabs[G.state.tab];
    if (prev && prev !== t && prev.hide) prev.hide(prev._el);
    if (prev) swapDialogs(prev.id, id); // dialogs stay with their page
    for (const k in tabs) tabs[k]._el && tabs[k]._el.classList.add('hidden');
    t._el.classList.remove('hidden');
    if (!t._inited) { t._inited = true; if (t.init) t.init(t._el); }
    G.state.tab = id; t._new = false;
    if (t.show) t.show(t._el);
    ui.renderTabs();
    G.emit('tab', id);
  };

  G.on('fireflies', () => ui.updateCounter()); // refresh at once on spend/gain, not on the next tick
  ui.updateCounter = () => {
    const c = $('#counter'); if (!c) return;
    const n = G.ff();
    const custom = G.counterText && G.counterText(n);
    c.innerHTML = custom || ('You have <b class="ff">' + G.fmt(n) + '</b> ' + G.pl(n, 'firefly', 'fireflies') + '.');
  };

  // toasts: short-lived messages bottom-left
  // A find card: the item's picture, name and what it is, top centre, for a few seconds; click-through, so it never blocks a button.
  // Shown once per item ever (G.give tracks state.everHad); not for food, ingredients or papers.
  const FIND_CATS = { gear: 1, tools: 1, carried: 1, keepsakes: 1 };
  ui.found = (id) => {
    const cat = G.itemCat ? G.itemCat(id) : null;
    if (!FIND_CATS[cat] || !document.body) return;
    const d = G.item(id), art = G.itemArt ? G.itemArt(id) : null;
    const desc = typeof d.desc === 'function' ? d.desc() : d.desc;
    let box = $('#finds'); if (!box) { box = ui.el('div', {}); box.id = 'finds'; document.body.appendChild(box); }
    const c = ui.el('div', { class: 'find-card' });
    c.innerHTML = '<div class="find-head">' + (cat === 'carried' ? 'Found, and always with you now:' : cat === 'gear' ? 'Found something to wear:' : 'Found:') + '</div>'
      + (art ? '<pre class="find-art">' + G.esc(art) + '</pre>' : '') + '<div class="find-name">' + G.esc(d.name) + '</div>'
      + (desc ? '<div class="find-desc">' + G.esc(desc) + '</div>' : '');
    // [x] closes it early (owner, 2026-12-07); Escape closes every card (keydown handler below). The
    // rest of the card stays click-through.
    const x = ui.btn('x', () => { c.remove(); console.log('[ui] find card closed:', id); }, 'find-x');
    x.title = 'close (Esc)';
    c.prepend(x);
    box.appendChild(c);
    while (box.children.length > 2) box.firstChild.remove();
    setTimeout(() => c.classList.add('fade'), 7000); setTimeout(() => c.remove(), 8200);
    console.log('[ui] found', id, '(' + cat + ')');
  };
  // Close every find card; true if there were any (so Escape is used up by them).
  ui.closeFinds = () => {
    const cards = document.querySelectorAll('#finds .find-card');
    cards.forEach((c) => c.remove());
    if (cards.length) console.log('[ui] find cards closed with Escape:', cards.length);
    return cards.length > 0;
  };
  // Hotkey label: the key shows in front of the button text (CSS ::before, so textContent, which tests
  // and tools/play.js match on, is unchanged). Hidden on touch screens. The caller handles the key itself.
  ui.hotkey = (b, key) => { (b.querySelector('.w-name') || b).dataset.key = key; return b; };
  ui.toast = (msg, ms = 3200) => {
    const t = $('#toasts'); if (!t) return;
    // sentence case even when a message is built from a name ('new field note: ...')
    const e = ui.el('div', { class: 'toast' }); e.textContent = String(msg).replace(/^([^A-Za-z]*)([a-z])/, (m, pre, c) => pre + c.toUpperCase());
    t.appendChild(e);
    while (t.children.length > 4) t.firstChild.remove(); // cap: never bury the screen
    setTimeout(() => e.classList.add('fade'), ms);
    setTimeout(() => e.remove(), ms + 800);
  };

  // Dialog: a speech panel. lines = [{who, text, art?}] or strings. choices = [{label, fn}]
  // ui.say(who, text, choices) for a single line.
  // A dialog opened while another is showing: if the open one carries choices or an onDone, the new
  // one waits its turn (replacing it used to drop those, e.g. a reward at the end of a speech). A
  // plain open dialog (just text) is simply replaced, so clicking things in quick succession shows
  // the latest text instead of piling up a queue.
  //
  // Dialogs belong to the page (tab) they were opened on: each tab keeps its own open dialog and
  // queue. Switching tabs hides the old tab's dialog and shows the new tab's (if any); coming back
  // shows it again, choices intact. A dialog opened in the same task as a scripted switchTab (e.g. a
  // zone intro opened just before the code switches to 'outside') follows the switch.
  // Dialog portraits by speaker name (the dialog line's `who`), e.g. G.registerPortrait('Ida', '...').
  // Several names may share one portrait (call it once per name). Registered by content files.
  const portraits = {};
  G.registerPortrait = (who, art) => {
    if (!who || typeof art !== 'string') throw new Error('[ui] registerPortrait(who, art) needs a name and a string');
    portraits[who] = art.replace(/^\n+|\n+$/g, '');
  };
  G.portraitOf = (who) => portraits[who] || null;
  G.portraitNames = () => Object.keys(portraits); // for tests (tools/playtest.js 'maps')
  let dialogQueue = null; // the CURRENT tab's open dialog: {lines, choices, onDone, line}
  let waiting = [];       // the CURRENT tab's queue
  const parked = {};      // tabId -> {q, waiting} for tabs that are not showing
  let freshTab = null;    // tab whose dialog was opened in the current task (see switchTab)
  ui.dialog = (lines, choices, onDone) => {
    const q = { lines: lines.slice(), choices, onDone };
    freshTab = G.state.tab; setTimeout(() => { freshTab = null; }, 0);
    if (dialogQueue && (dialogQueue.onDone || (dialogQueue.choices && dialogQueue.choices.length))) {
      waiting.push(q); console.log('[ui] dialog queued behind the open one'); return;
    }
    dialogQueue = q;
    advance();
  };
  // Called by switchTab before the tab changes.
  function swapDialogs(from, to) {
    if (from === to) return;
    if (freshTab === from && dialogQueue) {
      // opened by the action that is switching tabs: carry it along, ahead of anything parked there
      const p = parked[to]; delete parked[to];
      if (p && p.q) { waiting.push(p.q); waiting.push(...p.waiting); }
      console.log('[ui] dialog follows the switch from', from, 'to', to);
      return;
    }
    if (dialogQueue || waiting.length) { parked[from] = { q: dialogQueue, waiting }; console.log('[ui] dialog parked on', from); }
    const p = parked[to]; delete parked[to];
    dialogQueue = p ? p.q : null; waiting = p ? p.waiting : [];
    render();
  }
  ui._swapDialogs = swapDialogs;
  ui.say = (who, text, choices, onDone) => ui.dialog([{ who, text }], choices, onDone);
  ui.dialogOpen = () => !$('#dialog').classList.contains('hidden');
  // Is a dialog waiting on a tab that is not showing? (e.g. the world map refuses travel while the
  // outside tab has a conversation parked: 11-world-engine.md "World map")
  ui.dialogParked = (tabId) => !!(parked[tabId] && (parked[tabId].q || parked[tabId].waiting.length));
  // Move to the next line of the current dialog (or close it after the last one).
  function advance() {
    if (!dialogQueue) { render(); return; }
    const line = dialogQueue.lines.shift();
    if (line === undefined) { close(); return; }
    dialogQueue.line = typeof line === 'string' ? { text: line } : line;
    render();
  }
  // Draw the current tab's dialog as it stands (no line is consumed): used by advance and by tab switches.
  function render() {
    const d = $('#dialog'); if (!d) return;
    if (!dialogQueue) { d.classList.add('hidden'); return; }
    const L = dialogQueue.line;
    d.innerHTML = '';
    d.classList.remove('hidden');
    // A line's own `art` wins; otherwise the speaker's registered portrait (G.registerPortrait), so
    // every conversation with a named character shows their face without each call passing it.
    const art = L.art || (L.who && portraits[L.who]);
    if (art) d.appendChild(ui.el('pre', { class: 'dlg-art' }, G.esc(art)));
    const body = ui.el('div', { class: 'dlg-body' });
    if (L.who) body.appendChild(ui.el('div', { class: 'dlg-who' }, G.esc(L.who)));
    body.appendChild(ui.el('div', { class: 'dlg-text' }, L.html || G.esc(L.text)));
    const row = ui.el('div', { class: 'dlg-choices' });
    if (dialogQueue.lines.length === 0 && dialogQueue.choices && dialogQueue.choices.length) {
      // A choice with `ware: {name, price, note?}` is a shop row: name left, price right, note under it
      // (owner: the smith's menu was 'really messy', long centred labels wrapping). Its text still starts
      // with the name, so tests and number keys see 'buy: <thing>' first.
      const wares = dialogQueue.choices.some((ch) => ch.ware);
      if (wares) row.classList.add('dlg-wares');
      let n = 0; // number keys 1-9 pick the shown choices in order (keydown handler below)
      for (const ch of dialogQueue.choices) {
        if (ch.if && !ch.if()) continue;
        n++;
        const onPick = () => { const fn = ch.fn; close(true); if (fn) fn(); };
        if (ch.ware) {
          const b = ui.btn('', onPick, 'ware ' + (ch.cls || ''));
          b.innerHTML = '<span class="w-name">' + G.esc(ch.ware.name) + '</span><span class="w-price">' + G.esc(ch.ware.price) + '</span>'
            + (ch.ware.note ? '<span class="w-note">' + G.esc(ch.ware.note) + '</span>' : '');
          row.appendChild(b);
          if (n <= 9) ui.hotkey(b, String(n));
        } else {
          const b = row.appendChild(ui.btn(typeof ch.label === 'function' ? ch.label() : ch.label, onPick, ch.cls || ''));
          if (n <= 9) ui.hotkey(b, String(n));
        }
      }
    } else {
      row.appendChild(ui.btn(dialogQueue.lines.length ? '...' : 'ok', advance));
    }
    body.appendChild(row);
    d.appendChild(body);
  }
  function close(skipDone) {
    const q = dialogQueue; dialogQueue = null;
    $('#dialog').classList.add('hidden');
    if (q && q.onDone && !skipDone) q.onDone();
    if (!dialogQueue && waiting.length) { dialogQueue = waiting.shift(); advance(); }
  }
  ui.closeDialog = () => close();
  // The player walked away (a movement key in the world). A plain dialog counts as read: its onDone
  // runs, as if they had clicked through. A dialog with choices closes unanswered (no choice, no
  // onDone): talking to them again asks again. Returns true if no dialog is left showing afterwards
  // (an onDone may open a new one), so the caller knows whether the step may happen.
  ui.walkAway = () => {
    if (!dialogQueue) return true;
    const q = dialogQueue, hasChoices = !!(q.choices && q.choices.some(ch => !ch.if || ch.if()));
    console.log('[ui] walked away from a dialog' + (hasChoices ? ' (choices left unanswered)' : ''));
    if (hasChoices) close(true); else { q.lines.length = 0; close(); }
    return !ui.dialogOpen();
  };
  // Drop everything (new game / load): stale dialogs from the old state must not reappear.
  G.on('reset', () => { waiting = []; dialogQueue = null; for (const k in parked) delete parked[k]; const d = $('#dialog'); if (d) d.classList.add('hidden'); });
  document.addEventListener('keydown', (e) => {
    // A find card sits on top of everything, so Escape closes it before it reaches a dialog.
    if (e.key === 'Escape' && !e.repeat && ui.closeFinds()) { e.preventDefault(); return; }
    if (!ui.dialogOpen()) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
      const btns = document.querySelectorAll('#dialog .dlg-choices .btn');
      if (btns.length === 1) { e.preventDefault(); btns[0].click(); }
      else if (e.key === 'Escape' && !(dialogQueue && dialogQueue.choices)) { e.preventDefault(); close(); }
    }
    const num = parseInt(e.key, 10);
    if (num >= 1 && num <= 9) {
      const btns = document.querySelectorAll('#dialog .dlg-choices .btn');
      if (btns[num - 1]) { e.preventDefault(); btns[num - 1].click(); }
    }
  });
})();
