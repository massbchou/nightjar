// Field notes tab: the player's own notebook (the in-game wiki).
// Entries: G.registerNote({id, title, cat, text}); unlocked with G.discover(id).
// Unread state lives in G.state.notesRead[id]. Text markup (HTML is always escaped first):
//   **bold**   *italic*   {ff|glowing words}   {dim|faded words}
//   [[note-id]] link to another note; shows its title only once discovered, else "(a page you haven't written yet)"
//   newlines are kept.
(function () {
  const CATS = ['places', 'creatures', 'people', 'things', 'secrets'];
  const CAT_DOODLE = { places: '^', creatures: '~', people: 'o', things: '*', secrets: '?' };
  const IN = 31; // inner width of the notebook cover
  const row = (t) => '  |' + (' ' + t).padEnd(IN) + '|';
  const HEAD = [
    '  ' + '.-'.repeat(16) + '.',
    '  |' + ' o'.repeat(15) + ' |',
    row(''),
    row('  ~ field notes ~'),
    row('  Property of: you.'),
    row('  If found, please return.'),
    '  |' + '_'.repeat(IN) + '|',
  ].join('\n');

  let el = null, open = null;
  const E = G.esc;
  const unread = () => Object.keys(G.state.notes).filter(id => !G.state.notesRead[id] && G.data.notes[id]).length;

  G.notesMarkup = (text) => {
    let h = E(text || '');
    h = h.replace(/\[\[([a-z0-9_\-]+)\]\]/gi, (m, id) => {
      const d = G.data.notes[id];
      if (!d) throw new Error('[notes] link to unknown note "' + id + '"');
      if (!G.state.notes[id]) return '<span class="muted">(a page you haven\'t written yet)</span>';
      return '<span class="clickable nt-link" data-note="' + E(id) + '">' + E(d.title) + '</span>';
    });
    h = h.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    h = h.replace(/\*([^*]+)\*/g, '<i>$1</i>');
    h = h.replace(/\{ff\|([^}]*)\}/g, '<span class="c-ff">$1</span>');
    h = h.replace(/\{dim\|([^}]*)\}/g, '<span class="muted">$1</span>');
    return h;
  };

  function entriesByCat() {
    const groups = {};
    const ids = Object.keys(G.state.notes).filter(id => G.data.notes[id]);
    ids.sort((a, b) => G.state.notes[a] - G.state.notes[b]); // order of discovery
    for (const id of ids) { const c = G.data.notes[id].cat || 'things'; (groups[c] = groups[c] || []).push(id); }
    const order = CATS.filter(c => groups[c]).concat(Object.keys(groups).filter(c => !CATS.includes(c)).sort());
    return order.map(c => [c, groups[c]]);
  }

  function read(id) {
    open = id;
    if (!G.state.notesRead[id]) { G.state.notesRead[id] = true; G.ui.renderTabs(); }
    render();
  }

  // The tab is a fixed frame (cover, counts, search box) and a body that re-renders. The search box is
  // built once so typing never loses focus. A playtester found the notes too long to use: categories
  // fold (remembered in G.state.notesFolded), the search filters titles and text, and the page panel
  // stays in view (sticky) and scrolls on its own.
  let bodyEl = null, subEl = null, query = '';
  const textOf = (d) => (typeof d.text === 'function' ? d.text() : d.text) || '';
  const matches = (d) => { if (!query) return true; const q = query.toLowerCase(); return d.title.toLowerCase().includes(q) || textOf(d).toLowerCase().includes(q); };
  function build() {
    el.innerHTML = '';
    el.appendChild(G.ui.el('pre', { class: 'nt-head c-acc' }, E(HEAD)));
    subEl = G.ui.el('div', { class: 'muted nt-sub' });
    el.appendChild(subEl);
    const tools = G.ui.el('div', { class: 'nt-tools' });
    const box = G.ui.el('input', { class: 'nt-search', type: 'text', placeholder: 'search the notes...', spellcheck: 'false' });
    box.value = query;
    box.addEventListener('input', () => { query = box.value.trim(); renderBody(); });
    box.addEventListener('keydown', (ev) => { ev.stopPropagation(); if (ev.key === 'Escape') { box.value = ''; query = ''; renderBody(); } });
    tools.appendChild(box);
    tools.appendChild(G.ui.btn('fold all', () => { for (const [c] of entriesByCat()) G.state.notesFolded[c] = true; renderBody(); }));
    tools.appendChild(G.ui.btn('unfold all', () => { G.state.notesFolded = {}; renderBody(); }));
    el.appendChild(tools);
    bodyEl = G.ui.el('div', { class: 'row nt-body' });
    el.appendChild(bodyEl);
  }
  function render() {
    if (!el) return;
    if (!bodyEl || !el.contains(bodyEl)) build();
    renderBody();
  }
  function renderBody() {
    const total = Object.keys(G.state.notes).length, n = unread();
    subEl.innerHTML = E(total + ' ' + G.pl(total, 'page', 'pages') + ' written') + (n ? ', <span class="c-ff">' + n + ' you haven\'t reread</span>' : '') + '.';
    bodyEl.innerHTML = '';
    const idx = G.ui.el('div', { class: 'nt-index' });
    let shown = 0;
    for (const [cat, ids] of entriesByCat()) {
      const hits = ids.filter((id) => matches(G.data.notes[id]));
      if (!hits.length) continue;
      const folded = !query && G.state.notesFolded[cat]; // a search always shows its hits
      const newIn = hits.filter((id) => !G.state.notesRead[id]).length;
      const head = G.ui.el('div', { class: 'nt-cat clickable' });
      head.innerHTML = E((folded ? '+ ' : '- ') + cat + ' (' + hits.length + ')') + (folded && newIn ? ' <span class="c-ff nt-new">(' + newIn + ' new)</span>' : '');
      head.addEventListener('click', () => { if (G.state.notesFolded[cat]) delete G.state.notesFolded[cat]; else G.state.notesFolded[cat] = true; renderBody(); });
      idx.appendChild(head);
      if (folded) continue;
      for (const id of hits) {
        const d = G.data.notes[id]; shown++;
        const line = G.ui.el('div', { class: 'nt-entry clickable' + (open === id ? ' active' : '') });
        line.innerHTML = E(d.title) + (G.state.notesRead[id] ? '' : ' <span class="c-ff nt-new">(new)</span>');
        line.addEventListener('click', () => read(id));
        idx.appendChild(line);
      }
    }
    if (query && !idx.children.length) idx.appendChild(G.ui.el('div', { class: 'muted' }, 'No page mentions "' + E(query) + '".'));
    bodyEl.appendChild(idx);
    const page = G.ui.el('div', { class: 'nt-page panel' });
    const d = open && G.data.notes[open];
    if (d) {
      page.appendChild(G.ui.el('div', { class: 'c-acc nt-title' }, E(d.title)));
      page.appendChild(G.ui.el('div', { class: 'muted nt-meta' }, E((d.cat || 'things'))));
      page.appendChild(G.ui.el('div', { class: 'nt-text' }, G.notesMarkup(textOf(d))));
      page.querySelectorAll('.nt-link').forEach(a => a.addEventListener('click', () => read(a.dataset.note)));
    } else {
      page.appendChild(G.ui.el('div', { class: 'muted' }, 'Pick a page to read.'));
    }
    bodyEl.appendChild(page);
  }

  G.registerTab({
    id: 'notes', order: 30, music: 'field-notes',   // fixed: the label carries an unread count
    label: () => 'field notes' + (unread() ? ' (' + unread() + ')' : ''),
    init(e) { el = e; },
    show() {
      if (!open || !G.state.notes[open]) {
        const firstUnread = Object.keys(G.state.notes).find(id => !G.state.notesRead[id] && G.data.notes[id]);
        if (firstUnread) { read(firstUnread); return; }
      }
      render();
    },
  });
  G.on('note', () => { G.ui.renderTabs(); if (el && G.state.tab === 'notes') render(); });
  G.on('reset', () => { el = null; open = null; bodyEl = null; query = ''; });
})();
