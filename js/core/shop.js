// Generic shop: G.registerShop({id, who, art?, greet: string|fn, bye?, poor?, thanks?, leave?, items:[...]})
// G.openShop(id) shows the picker (js/core/ui.js pickView): the wares as rows, the highlighted one's description
// and cost on the right, a press to highlight and another to buy. `once` items disappear after purchase (persisted in
// G.state.flags['shop_' + id][itemKey] = times bought).
//
// A shop item:
//   {id, price?, cost?, service?, key?, name?, desc?, verb?, if?, once?, line?, onBuy?, check?}
//   price: number | fn -> number. Fireflies only (the old form; still fine).
//   cost:  {fireflies?, items?: {itemId: qty}} | fn -> that. One price can be fireflies plus materials, or
//          pennies only, or fish only (docs/wiki/51-bosses-economy.md section 6). Give `price` or `cost`, not both.
//   service: true -> nothing is given: onBuy does the work (wishes, tempering, spell ranks, fund projects).
//          A service needs `key` (its record id in the bought map, unique in the shop), `name` (the row's
//          thing) and `desc` (the picker's detail pane); `id` is not used.
//   check: fn -> null | 'reason' (optional): a refusal that is not about the cost (e.g. "the lid is full").
//          Refused purchases take nothing.
//   verb: the button's first word (default 'buy'). Labels list every part of the cost:
//          "buy: a coat of pike scales (6,000 fireflies, 10 pike scales, 4 lumps of ironstone)".
// Helpers: G.costOf(it), G.costText(cost), G.canPay(cost), G.missingFor(cost), G.pay(cost).
(function () {
  const norm = (c) => {
    const out = { fireflies: c.fireflies || 0, items: Object.assign({}, c.items || {}) };
    if (!(out.fireflies >= 0)) throw new Error('[shop] a cost has fireflies ' + c.fireflies);
    for (const id in out.items) { G.item(id); if (!(out.items[id] > 0)) throw new Error('[shop] a cost asks for ' + out.items[id] + ' of ' + id); }
    return out;
  };
  G.costOf = (it) => {
    if (it.price != null && it.cost != null) throw new Error('[shop] item ' + (it.key || it.id) + ' has both price and cost');
    if (it.cost != null) return norm(typeof it.cost === 'function' ? it.cost() : it.cost);
    if (it.price != null) return norm({ fireflies: typeof it.price === 'function' ? it.price() : it.price });
    throw new Error('[shop] item ' + (it.key || it.id) + ' has no price or cost');
  };
  // "2 pike scales": an item's name without its article, with a plural for q > 1 (item def `plural`, or +s)
  const bare = (d) => d.name.replace(/^(a|an|the|some) /, '');
  const many = (n) => (/(s|x|ch|sh)$/.test(n) ? n + 'es' : /[^aeiou]y$/.test(n) ? n.slice(0, -1) + 'ies' : n + 's');   // sandwiches, berries
  G.qtyName = (id, q) => {
    const d = G.item(id);
    if (q === 1) return d.name;
    return G.fmt(q) + ' ' + (d.plural || bare(d).replace(/^(.*?)( of .*)?$/, (t, n, of) => many(n) + (of || '')));
  };
  G.costText = (cost) => {
    const parts = [];
    if (cost.fireflies > 0 || !Object.keys(cost.items).length) parts.push(G.fmt(cost.fireflies) + ' ' + G.pl(cost.fireflies, 'firefly', 'fireflies'));
    for (const id in cost.items) parts.push(cost.items[id] === 1 ? '1 ' + bare(G.item(id)) : G.qtyName(id, cost.items[id]));
    return parts.join(', ');
  };
  // the same as HTML: the price, and where you're short it is red and says what you have: "6 skeins of hedge silk (you have 2)". Never as 2/6: that
  // "looks like I have a fraction amount of items" (owner, 2026-12-29). long: a line for each, always with what you have
  G.costHtml = (cost, long) => {
    const parts = [], put = (ok, t) => parts.push('<span class="' + (ok ? 'c-have' : 'c-short') + '">' + G.esc(t) + '</span>');
    if (cost.fireflies > 0 || !Object.keys(cost.items).length) put(G.canAfford(cost.fireflies), G.fmt(cost.fireflies) + ' ' + G.pl(cost.fireflies, 'firefly', 'fireflies') + (long && cost.fireflies ? ' (you have ' + G.fmtHave(G.ff(), cost.fireflies) + ')' : ''));
    for (const id in cost.items) { const n = cost.items[id], q = G.qty(id); put(q >= n, (n === 1 ? '1 ' + bare(G.item(id)) : G.qtyName(id, n)) + (long || q < n ? ' (you have ' + G.fmtHave(q, n) + ')' : '')); }
    return parts.join(long ? '\n' : ', ');
  };
  G.missingFor = (cost) => {
    const miss = [];
    if (!G.canAfford(cost.fireflies)) miss.push({ id: 'fireflies', need: cost.fireflies, have: G.ff() });
    for (const id in cost.items) if (G.qty(id) < cost.items[id]) miss.push({ id, need: cost.items[id], have: G.qty(id) });
    return miss;
  };
  G.canPay = (cost) => G.missingFor(cost).length === 0;
  // Takes the whole cost or nothing.
  G.pay = (cost) => {
    if (!G.canPay(cost)) return false;
    if (cost.fireflies > 0 && !G.spend(cost.fireflies)) return false;
    for (const id in cost.items) G.take(id, cost.items[id]);
    return true;
  };
  // "You need 3 more pike scales." for whatever is short, materials first (fireflies are the usual lack).
  G.missingText = (miss) => {
    const mats = miss.filter((m) => m.id !== 'fireflies'), ff = miss.find((m) => m.id === 'fireflies');
    const parts = mats.map((m) => G.qtyName(m.id, m.need - m.have).replace(/^(a|an) /, '1 '));
    if (ff) parts.push(G.fmt(ff.need - ff.have) + ' more ' + G.pl(ff.need - ff.have, 'firefly', 'fireflies'));
    return parts.length ? 'You\'re short of ' + parts.join(' and ') + '.' : '';
  };
  const itemKey = (it) => (it.service ? it.key : it.id);
  const itemName = (it) => (it.service ? (typeof it.name === 'function' ? it.name() : it.name) : G.item(it.id).name);
  const itemDesc = (it) => {
    if (it.service || it.desc) return typeof it.desc === 'function' ? it.desc() : it.desc;
    const d = G.item(it.id); return typeof d.desc === 'function' ? d.desc() : d.desc;
  };
  const checkItem = (sh, it) => {
    if (it.service && !(it.key && it.name && it.desc && it.onBuy)) throw new Error('[shop] ' + sh.id + ': a service needs key, name, desc and onBuy (' + JSON.stringify(it.key || it.name) + ')');
    if (!it.service) G.item(it.id);
  };

  const REDRAW_GUARD_MS = 300;
  let justBought = false;
  G.openShop = (id, msg) => {
    const sh = G.data.shops[id];
    if (!sh) throw new Error('Unknown shop ' + id);
    G.shopOpen = id;   // which shop's dialog is up (music: js/content/music-tracks.js); cleared there once no dialog is open
    const bought = G.state.flags['shop_' + id] || (G.state.flags['shop_' + id] = {});
    const greet = msg || (typeof sh.greet === 'function' ? sh.greet() : sh.greet);
    const choices = [];
    const openedAt = Date.now(), redraw = justBought; justBought = false;   // this open is the redraw right after a purchase
    const shown = sh.items.filter((it) => { checkItem(sh, it); return (!it.if || it.if()) && !(it.once && bought[itemKey(it)]); });
    for (const it of shown) {
      const d = it.service ? null : G.item(it.id);
      const cost = G.costOf(it);
      // gear shows what it would change against what you wear now (it replaces it): "atk 9 -> 15"
      let cmp = '';
      if (d && d.slot && d.stats) {
        const at = G.slotFor(d), cur = G.equipped(at), cs = cur ? G.pieceStats(cur.id) : {};
        const tst = G.TEMPER_STAT[d.slot], curId = G.state.equip[at];
        if (tst && curId && G.econ) cs[tst] = (cs[tst] || 0) + G.econ.temperOf(curId);   // a tempered piece counts its levels
        const LBL = { atk: 'atk', def: 'def', hp: 'hp', light: 'light', regen: 'regen', crit: 'crit', speed: 'speed' };
        cmp = Object.keys(d.stats).filter(k => LBL[k]).map(k => LBL[k] + ' ' + (cs[k] || 0) + ' -> ' + d.stats[k]).join(', ');
        if (cmp) cmp = ' [' + cmp + ']';
      }
      const name = itemName(it);
      choices.push({
        // the picker's row is the thing's name; its detail is the description, and what you're short of
        ware: { name, tag: G.shopNew && G.shopNew(id, itemKey(it)) ? 'new' : '', price: G.costText(cost), cost, dear: (cost.fireflies || 0) >= 1e6, note: cmp ? 'if you wear it: ' + cmp.slice(2, -1) : '', act: it.verb || 'buy',
          detail: () => [itemDesc(it), d && d.slot && G.doesText(d) ? 'While you wear it: ' + G.doesText(d) + '.' : '', G.canPay(cost) ? '' : G.missingText(G.missingFor(cost))].filter(Boolean).join('\n\n') },
        // 'buy:' so nobody buys a thing while trying to read about it (cold playtest pF)
        label: (it.verb || 'buy') + ': ' + name + ' (' + G.costText(cost) + ')' + cmp,
        cls: G.canPay(cost) ? 'ffbtn' : 'cant',
        fn: () => {
          // the next item in a chain (fund project, temper level, wish) lands on the same button after a
          // redraw: a held number key or a double click must not buy it too
          if (redraw && Date.now() - openedAt < REDRAW_GUARD_MS) { console.log('[shop]', id, 'ignored a press', Date.now() - openedAt, 'ms after the redraw'); justBought = true; return G.openShop(id, msg); }
          const now = G.costOf(it);   // prices can move between drawing the button and pressing it
          const refuse = it.check ? it.check() : null;
          if (refuse) { console.log('[shop]', id, 'refused', itemKey(it) + ':', refuse); return G.openShop(id, refuse); }
          const miss = G.missingFor(now);
          if (miss.length || !G.pay(now)) {
            console.log('[shop]', id, 'could not sell', itemKey(it), 'for', G.costText(now), 'missing', JSON.stringify(miss));
            const poor = typeof sh.poor === 'function' ? sh.poor(d || it, miss) : sh.poor;
            const mats = miss.some((m) => m.id !== 'fireflies');
            // a shop's `poor` line is about fireflies; a missing material always says which and how many
            return G.openShop(id, mats || !poor ? G.missingText(miss) : poor);
          }
          bought[itemKey(it)] = (bought[itemKey(it)] || 0) + 1;
          if (!it.service) G.give(it.id, 1);
          console.log('[shop]', id, it.service ? 'did' : 'sold', itemKey(it), 'for', G.costText(now));
          // the log keeps a record of what you bought (playtest 2026-12-19: a purchase only showed as a toast)
          if (G.world && G.world.log) G.world.log((it.service ? 'You pay ' + G.costText(now) + ': ' + name : 'You buy ' + name + ' for ' + G.costText(now)) + '.', 'c-ff');
          if (it.onBuy) it.onBuy();
          G.ui.updateCounter();
          justBought = true;
          const line = it.line || (sh.thanks && (typeof sh.thanks === 'function' ? sh.thanks(d || it) : sh.thanks)) || 'Thank you.';
          G.openShop(id, typeof line === 'function' ? line() : line);
        },
      });
    }
    choices.push({ label: sh.leave || 'leave', fn: () => { if (sh.bye) G.ui.toast(typeof sh.bye === 'function' ? sh.bye() : sh.bye); } });
    G.ui.dialog([{ who: sh.who, text: greet, art: typeof sh.art === 'function' ? sh.art() : sh.art }], choices);
  };
})();
