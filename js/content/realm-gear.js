// GEAR MADE IN THE REALM: what Tansy sews, what Brannoch makes out of older pieces, what the naga leaves at certain wins,
// and the colours. docs/wiki/47-long-log.md 7 and 8. Prices: the shops (longlog-people.js) and REALM_TUNING.PRICE.
// What a piece does that no `ability` hook in the engine covers is here, on the events meleeHit / meleeDealt / playerHurt /
// worldframe / ring / wandSpark, and is looked up by the worn item's id. Everything shows on you: AURA draws it every frame.
(function () {
  const W = G.world, fx = W.fx, TWL = G.twilight, RFX = TWL.rfx, AS = W.CELL_ASPECT, rgb = W.rgb, NG = 'naga', RT = window.REALM_TUNING, V = RT.VENOM;
  const MAKE = TWL.makeCost = (id) => ({ fireflies: RT.MAKE[id][0], items: RT.MAKE[id][1] });
  const worn = (id) => { for (const sl in G.state.equip) if (G.state.equip[sl] === id) return true; return false; }, grade = (id) => G.grades.of(id), dist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * AS);
  const art = (s) => s.replace(/^\n/, ''), M = (cat, a) => ({ cat, art: art(a) }), foe = (e) => e.kind === 'enemy' && !e.dead && !e.hidden;
  Object.assign(G.ABILITIES, {
    line: 'your blow reaches W.LINE_REACH units the way you face; an ordinary creature is pulled to you, towards a heavy one you are pulled (engine W.move, js/content/realm-gear.js; Tansy\'s line)',
    turnback: 'what is thrown or spat at your front goes back, every few seconds (G.turnsBack, js/content/realm-gear.js; the scale shield)',
    leaves: 'leaves take up to 60 off a blow and grow back (js/content/realm-gear.js; the hedge coat)',
    quake: 'as stonebreak, and every fourth blow that lands runs on along the ground (js/content/realm-gear.js; the naga-toothed mattock)',
    bleed: 'a good hit opens a cut (js/content/realm-gear.js; the fanged sword)',
    shed: 'a blow makes you leave your skin behind, and ordinary creatures lose you for a while (js/content/realm-gear.js; the naga-scale leggings)',
    fang: 'what hits you up close is poisoned (js/content/realm-gear.js; the naga\'s tooth on a cord)',
    earshot: 'hidden creatures near you are marked (js/content/realm-gear.js; the ear trumpet)',
    hurry: 'the less hp you have the faster you are (js/content/realm-gear.js; a ring off the naga\'s tail)',
    breathe: 'your flash is a fan of fire the way you face (js/content/realm-gear.js; the split crest)',
    littlenaga: 'a very small naga follows you and takes some of a big blow (js/content/realm-gear.js)',
  });

  // ---------------------------------------------------------------- what Tansy makes
  const I = G.registerItem;
  I({ id: 'twline', name: 'Tansy\'s hook and line', slot: 'weapon', ability: 'line', stats: { atk: 30 }, graded: { by: NG, pct: 0.04 }, color: '#d8e0f0', does: 'you hit things six paces off, and pull them to you, or yourself to them if they\'re too heavy', meta: M('gear', String.raw`
   J
    \
     '-.
        '-.
   (@)-----'`), desc: 'Forty feet of hedge silk with a hook on the end. Tansy was going to hang her washing on it.' });
  I({ id: 'nagashield', name: 'a shield of naga scales', slot: 'offhand', ability: 'turnback', stats: { def: 4 }, graded: { by: NG, pct: 0.06 }, color: '#7ad09a',
    does: () => 'every ' + shieldEvery() + ' seconds or so, something thrown or spat at the front of you goes back where it came from' + (grade('nagashield') >= 4 ? ', and on to somebody else after that' : ''), meta: M('gear', String.raw`
   .-------.
  /(_)(_)(_)\
 |(_)(_)(_)(_)|
  \(_)(_)(_)/
   '.(_)(_).'
     '---'`), desc: 'A shield made of four naga scales on a hazel frame. You can see your face in it, only greener.' });
  I({ id: 'twhedgecoat', name: 'a hedge coat', slot: 'armor', ability: 'leaves', stats: { def: 14, hp: 50 }, graded: { by: NG, pct: 0.06 }, color: '#8ac070', does: 'its leaves take up to 60 off one blow, and grow back in 14 seconds, sooner in the light', meta: M('gear', String.raw`
    ,;\_/;,
  ,;%;:|:;%;,
 /;%;%:|:%;%;\
 |;|%;:|:;%|;|
   |;%:|:%;|
   ',;,',;,'`), desc: 'A coat made of hedge, which is still growing. There\'s an old bird\'s nest in one of the pockets.' });
  I({ id: 'nagalegs', name: 'naga-scale leggings', slot: 'legs', ability: 'shed', stats: { def: 9, hp: 40 }, graded: { by: NG, pct: 0.06, stats: (n) => (n >= 2 ? { hp: 20 } : null) }, color: '#7ac898',
    does: () => 'a blow makes you shed a skin, and ordinary creatures can\'t tell it from you for ' + skinFor() + ' seconds, or until you attack. Every ' + SKIN_EVERY + ' seconds' + (grade('nagalegs') >= 7 ? '. It takes half the blow with it' : ''), meta: M('gear', String.raw`
    .=======.
    |)_)|)_)|
    |_)_|_)_|
    |)_)^)_)|
    |_)| |_)|
    |)_| |)_|
    (__' '__)`), desc: 'Leggings that match the coat. Tansy cut them from one long piece of naga.' });
  I({ id: 'nagafang', name: 'a naga\'s tooth on a cord', slot: 'trinket', ability: 'fang', stats: { atk: 4 }, color: '#e8f0c0', does: 'whatever hits you up close is poisoned for ' + V.secs + ' seconds (not the naga)', meta: M('gear', String.raw`
    .-----.
   (       )
    \     /
     '. .'
     (===)
      \ |
       \|`), desc: 'A tooth with a hole through the root, on a cord of hedge silk. There\'s still a drop of something in it.' });
  I({ id: 'eartrumpet', name: 'Thole\'s spare ear trumpet', slot: 'head', ability: 'earshot', stats: { hp: 25, def: 2 }, color: '#d8b060', does: 'creatures hiding near you are marked, even inside a hedge', meta: M('gear', String.raw`
        __
      /'  )
   __/   /
 ='__   (
     \   \
      '.__)`), desc: 'A brass ear trumpet with a strap to hold it on. Barnaby Thole has three of them, and he says that on a good day he can hear moss with this one.' });

  // ---------------------------------------------------------------- older pieces, better (upgrades below)
  I({ id: 'nagamattock', name: 'the naga-toothed mattock', slot: 'weapon', twoHanded: true, attackMul: 1.25, ability: 'stonebreak', stats: { atk: 36 }, graded: { by: NG, pct: 0.04 }, color: '#8ac8a0', does: 'your blows do double to anything made of stone, and every fourth one that lands runs on along the ground in front of you', meta: M('gear', String.raw`
  ,vVVVVVVv,
 (_________()
      ||
      ||
      || JORY
      ||`), desc: 'Jory\'s mattock with three naga teeth forged into the edge. It still says JORY on the handle.' });
  I({ id: 'scalesword', name: 'the fanged sword', slot: 'weapon', ability: 'bleed', stats: { atk: 38 }, graded: { by: NG, pct: 0.04 }, color: '#a8e0b8', does: 'a good hit leaves a cut that bleeds for four seconds, and a second cut doubles it', meta: M('gear', String.raw`
        /|
       /)|
      /)/
     /)/
  \_/)/
   /\\
  /   `), desc: 'The bone warrior\'s sword with three naga teeth let into one edge. They all point backwards, and it comes out harder than it goes in.' });
  I({ id: 'scalebell', name: 'the scaled bell', slot: 'offhand', ability: 'ring', color: '#a8d890', does: 'now and then, when you swing at something, the bell rings twice, the second time twice as far, and dazes ordinary creatures', meta: M('gear', String.raw`
      _n_
     /   \
    /)))))\
   /)))))))\
  '----o----'`), desc: 'The ringers\' hand bell with a lining of naga scale. It rings a second note by itself, a bit lower than the first.' });
  I({ id: 'silkumbrella', name: 'the silk umbrella', slot: 'offhand', ability: 'brolly', color: '#c8d8f0', does: 'anything that falls on you from above does a quarter of its harm, and when you vault you come down three steps further on', meta: M('gear', String.raw`
     .-'|'-.
   .'   |   '.
  /_,_,_|_,_,_\
        |
        |
        J`), desc: 'Grandpa\'s umbrella, covered again in hedge silk. It weighs nothing at all and pulls upwards a little when it\'s open.' });
  I({ id: 'graftwand', name: 'the grafted wand', slot: 'weapon', ability: 'wand', stats: { atk: 22 }, graded: { by: NG, pct: 0.04 }, color: '#b8f080', does: 'in a fight it throws sparks in pairs at whatever is nearest, and one in five heals you a little', meta: M('gear', String.raw`
    \|/
   --*--
    /|  ,
     | /
     |/
     |`), desc: 'The hazel wand, with seven cuttings grafted up it. It\'s in bud, and it drops a spark now and then.' });
  G.registerUpgrade({ id: 'mattock', who: 'brannoch', from: 'mattock', to: 'nagamattock', cost: MAKE('mattock'), line: '...It hits harder now. Please mind your feet when you swing it.' });
  G.registerUpgrade({ id: 'sword', who: 'brannoch', from: 'twsword', to: 'scalesword', cost: MAKE('sword'), line: 'That\'s the best edge I\'ve put on anything.' });
  G.registerUpgrade({ id: 'bell', who: 'brannoch', from: 'handbell', to: 'scalebell', cost: MAKE('bell'), line: '...It rings twice now, and I don\'t know why.' });
  G.registerUpgrade({ id: 'umbrella', who: 'brannoch', from: 'umbrella', to: 'silkumbrella', cost: MAKE('umbrella'), line: 'I kept the handle, because it\'s a good handle.' });
  G.registerUpgrade({ id: 'wand', who: 'brannoch', from: 'hazelwand', to: 'graftwand', cost: MAKE('wand'), line: 'That wasn\'t really smith\'s work. I only held it still while it grew.' });

  // ---------------------------------------------------------------- what the naga leaves (twilight-court.js: how often, and in what order)
  I({ id: 'nagatooth', name: 'a naga tooth', plural: 'naga teeth', color: '#f0ecd0', meta: M('ingredients', String.raw`
     .--.
     |  |
     \  |
      \ |
       \|
        '`), desc: 'A hollow naga tooth. It has already gone through one of the plates in its box. Brannoch would like to see these.' });
  I({ id: 'nagavenom', name: 'a phial of naga venom', plural: 'phials of naga venom', color: '#c0f050', use: () => envenom(), meta: M('ingredients', String.raw`
      ._.
      |=|
     /   \
    ( ~~~ )
     '---'`), desc: 'A phial of green venom. It leans towards whatever is nearest. (use it: your next ' + V.blows + ' blows poison what they hit for ' + V.secs + ' seconds. It does nothing to a naga)' });
  I({ id: 'nagaring', name: 'a ring off the naga\'s tail', slot: 'ring', ability: 'hurry', color: '#f0dca8', does: 'the less hp you have, the faster you are, up to a third again', meta: M('gear', String.raw`
    .-==-.
   //    \\
  ||      ||
   \\    //
    '-==-'`), desc: 'The last ring off the naga\'s tail. It pinches when you\'re well and fits when you aren\'t.' });
  I({ id: 'nagastatue', name: 'a stone naga', carried: true, color: '#b0b8b0', meta: M('carried', String.raw`
    ,^^.
   ( oo)
    \~ \__
   __\    \
  (________)`), desc: 'A naga made of grey stone, with its mouth shut. It\'s much heavier than it looks. Clement would know where it goes.' });
  I({ id: 'nagaling', name: 'a very small naga', carried: true, ability: 'littlenaga', color: '#8ae0a0', does: () => 'let it take part of a big hit for you: it loses two rings, and you lose ' + 2 * lingTakes() + ' hp less. It grows a ring for every beetle you pick up (it has ' + ling() + ')', onGet: () => { if (!G.count('nagaling')) G.state.counters.nagaling = 5; }, meta: M('carried', String.raw`
      ,^,
     (oo )
      \_ \
   ,-.  | |
  ( ( '-' /
   '-'---'`), desc: 'A very small naga with a very small crest. You found it in the grass where the big one fell, and it isn\'t afraid of you.' });
  I({ id: 'nagagreen', name: 'naga green', carried: true, color: '#58e090', use: () => dye('nagagreen'), meta: M('carried', String.raw`
    .---.
    |___|
   /~~~~~\
  |~~~~~~~|
   '-----'`), desc: 'A pot of colour, green one way and gold the other. (use it: your coat goes green; use it again to go back)' });
  I({ id: 'twstripes', name: 'a striped lantern glass', carried: true, color: '#ff90a0', use: () => { const d = G.zoneData('tw_log'); d.stripes = !d.stripes; G.ui.toast(d.stripes ? 'You fit the striped glass. Your light comes out in bars.' : 'You take the striped glass out again.'); }, meta: M('carried', String.raw`
    ._______.
    |/ / / /|
    | / / / |
    |/ / / /|
    '-------'`), desc: 'A pane of red and white glass, cut to fit a lantern. (use it: your light comes out in stripes; use it again to go back)' });
  W.lightStripe = () => (G.state && G.has('twstripes') && G.zoneData('tw_log').stripes ? ['#ff7080', '#fff4e0'] : null);
  I({ id: 'nagalid', name: 'the naga\'s eyelid', slot: 'jar', ability: 'reveal', stats: { light: 1 }, color: '#d0f0c0', does: 'hidden things stand out in your light', meta: M('gear', String.raw`
    .-----.
   / .---. \
  | ( ( ) ) |
   \ '---' /
    '-----'`), desc: 'The naga has eyelids after all, and they\'re clear like glass. This one fits your jar.' });
  I({ id: 'nagahat', name: 'the naga\'s split crest', slot: 'head', ability: 'breathe', stats: { def: 5, hp: 40, light: 1 }, color: '#ffb060', does: 'when you flash, a fan of fire burns whatever is in front of you', meta: M('gear', String.raw`
   \\ | //
   \\\|///
   _\\|//_
  (_______)`), desc: 'The crest off the naga, split down the middle to go over your ears.' });
  I({ id: 'nagabigscale', name: 'a numbered scale', plural: 'numbered scales', color: '#c8e8a0', meta: M('ingredients', String.raw`
    .-""-.
   /  8   \
  |   __   |
   \  \/  /
    '-..-'`), desc: 'A pale scale with a very small number written on it by hand. Tansy can work one into anything she has made out of naga, and Brannoch can do the same for a blade.' });
  I({ id: 'nagagold', name: 'a gold scale', plural: 'gold scales', color: '#ffd23a', meta: M('ingredients', String.raw`
     .-""-.
   ./ \/  \.
  (  \/\/\/  )
   '\  \/  /'
     '-..-'`), desc: 'A naga scale made of solid gold. Tansy can work it into anything she has made out of naga, and Brannoch can put it in a blade. It lets that piece go two grades past its limit.' });
  I({ id: 'naglure', name: 'a parcel for the naga', plural: 'parcels for the naga', color: '#c8b0ff', meta: M('tools', String.raw`
     _\ /_
   .---X---.
   |   |   |
   |---+---|
   '-------'`), desc: 'A parcel of beetles in a nest of cuttings, tied up with silk. They\'ve settled down for the journey.\n\nEvery time you beat the naga, you get ' + G.knobPct('nagaWin') + ' more fireflies from everything, for good.' });

  // ---------------------------------------------------------------- colours: a thread each, sewn on over whatever you wear
  const DYES = { twred: ['a red thread', '#ff8a70', 'Hawthorn red, the colour Tansy\'s second husband used to wear.'], twblue: ['a blue thread', '#8ab8ff', 'Dyed with sloes, on the third try.'], twpink: ['a pink thread', '#ff9ad0', 'Dyed with the water from a beetroot.'], twgold: ['a gold thread', '#ffd040', 'Hedge silk, dyed with onion skins.'], twwhite: ['a white thread', '#ffffff', 'Plain silk, and very clean.'], twviolet: ['a violet thread', '#c090ff', 'Dyed to match the middle of the sky, where the two ends meet.'] };
  const TINT = Object.assign({ nagagreen: '#70f0a0' }, Object.fromEntries(Object.entries(DYES).map(([k, v]) => [k, v[1]])));
  for (const [id, [name, color, desc]] of Object.entries(DYES)) I({ id, name, carried: true, color, use: () => dye(id), desc: desc + ' (use it: your coat goes that colour; use it again to go back)', meta: M('carried', '\n   .---.\n   |===|\n   |===|~~.\n   |===|  )\n   \'---\' ~\'') });
  function dye(id) { const on = G.state.flags.coatColour !== id; G.state.flags.coatColour = on ? id : null; console.log('[gear] colour', G.state.flags.coatColour); G.ui.toast(on ? 'You\'re wearing ' + G.item(id).name + ' now.' : 'You\'re back in your own colours.'); }
  W.coatTint = () => TINT[G.state.flags.coatColour] || null;

  // ---------------------------------------------------------------- grades: raised at Tansy's (scales) and at Brannoch's (teeth)
  const GRADED = () => Object.values(G.data.items).filter((d) => d.graded && G.has(d.id)), P = RT.PRICE;
  G.on('boot', () => { for (const d of Object.values(G.data.items)) { if (!d.graded) continue; const was = Object.getOwnPropertyDescriptor(d, 'name'), get = was.get || (() => was.value); if (!d.baseName) d.baseName = was.value; Object.defineProperty(d, 'name', { configurable: true, enumerable: true, get: () => get() + (G.state && G.has(d.id) && grade(d.id) > 1 ? ', grade ' + grade(d.id) : '') }); } });
  const tell = (d) => { const n = grade(d.id) + 1, s = d.stats, at = (k) => Math.round((s[k] || 0) * (1 + d.graded.pct * (n - 1))); return Object.keys(s).filter((k) => at(k) !== Math.round(s[k] * (1 + d.graded.pct * (n - 2)))).map((k) => k + ' ' + Math.round(s[k] * (1 + d.graded.pct * (n - 2))) + ' to ' + at(k)).join(', '); };
  const EXTRA = { nagacoat: { 2: 'hp 25 more', 4: 'nothing can hit you while a blow slides you along', 7: 'some of every blow goes back' }, nagashield: { 2: 'the shield is ready again in four seconds instead of six', 4: 'what the shield sends back goes on to hit something else', 7: 'what the shield sends back at the naga cracks two rings' }, nagalegs: { 2: 'hp 20 more', 4: 'the shed skin fools creatures for six seconds instead of three', 7: 'the shed skin takes half of the blow with it' }, nagamattock: {}, scalesword: {} };
  const SMITH = { nagamattock: 1, scalesword: 1 };   // Brannoch's, and they take teeth
  TWL.gradeStock = (...ids) => ids.flatMap((id) => { const d = G.data.items[id], smith = SMITH[id], mat = smith ? 'nagatooth' : 'nagascale'; return [
    { service: true, key: 'grade_' + id, verb: 'raise', if: () => G.has(id) && (G.rematch.wins(d.graded.by) > 1 || grade(id) < G.grades.cap(id)), name: () => d.baseName.replace(/^(a|an) /, 'the ') + ', to grade ' + (grade(id) + 1),
      cost: () => ({ fireflies: P.grade * grade(id), items: smith ? { nagatooth: P.gradeScales } : { nagascale: P.gradeScales, gloambeetle: P.gradeBeetles } }), desc: () => (tell(d) || (smith ? 'Two more naga teeth, in between the ones that are already there.' : 'More scales, laid closer.')) + (EXTRA[id][grade(id) + 1] ? '\n\nAt this grade: ' + EXTRA[id][grade(id) + 1] + '.' : '') + (grade(id) >= G.grades.cap(id) ? (smith ? '\n\nThese teeth have done all they can. It would take harder ones, off a tougher naga.' : '\n\nThe scales you have won\'t go any closer. It would take tougher ones, off a tougher naga.') : ''),
      check: () => (grade(id) >= G.grades.cap(id) ? smith ? 'No. ...I\'d need harder teeth than these.' : 'They won\'t lie any closer than that, dear. I\'d need them off a tougher naga, and I\'m not asking you to go and find one.' : null), onBuy: () => G.grades.raise(id), line: smith ? '...It\'s sharper now. Please mind your fingers when you clean it.' : 'Arms up, dear, while I pin it. Oh, it really does suit you.' },
    { service: true, key: 'over_' + id, verb: 'work in', if: () => G.has(id) && G.has('nagabigscale'), name: () => 'a numbered scale, into ' + d.baseName.replace(/^(a|an) /, 'the '), cost: { items: { nagabigscale: 1 } }, desc: 'This piece can be raised one grade past its limit.', onBuy: () => G.grades.over(id), line: smith ? '...There\'s handwriting on this, and it\'s neater than mine.' : 'Did you know it\'s got a number on it, dear? I\'ve sewn it so the number doesn\'t show.' },
    { service: true, key: 'gold_' + id, verb: 'work in', if: () => G.has(id) && G.has('nagagold'), name: () => 'a gold scale, into ' + d.baseName.replace(/^(a|an) /, 'the '), cost: { items: { nagagold: 1 } }, desc: 'This piece can be raised two grades past its limit.', onBuy: () => G.grades.over(id, RT.NAGA.goldGrades), line: smith ? '...That\'s real gold. I\'ve put it near the hilt, where you can see it.' : 'It\'s real gold, dear, all the way through! I\'ve sewn it over your heart.' }]; });
  // the same for the pieces with nothing of the naga's in them (owner, 2026-12-30: Brannoch's tempering is for things from home, and what comes from the
  // realm has "his own costs/scaling ... appropriate for the area the gear is from"). [when it's raised, when it's as good as it gets]
  const RAISED = {
    twsword: ['It\'s sharper now. ...Somebody looked after this for a long time.', ''],
    graftwand: ['It\'s grown another bud. ...I didn\'t do anything. I only held it.', 'It\'s stopped growing. ...I\'d try again when you\'ve been back to the naga.'],
    twline: ['I\'ve plaited it double and put a new knot on the hook.', 'That\'s as strong as I can plait it. The silk\'s better when the naga has been about, so ask me again after that.'],
    twhedgecoat: ['There, I\'ve filled in the thin places. You\'ll want to water it.', 'There\'s no room for another leaf. It\'ll thicken up when the naga has been about, so ask me again after that.'] };
  TWL.raiseStock = (...ids) => ids.map((id) => { const d = G.data.items[id], [ff, items] = P.raise[id], [line, full] = RAISED[id];
    return { service: true, key: 'grade_' + id, verb: 'raise', if: () => G.has(id) && (grade(id) < G.grades.cap(id) || (!d.graded.most && G.rematch.wins(NG) > 1)), name: () => d.baseName.replace(/^(a|an) /, 'the ') + ', to grade ' + (grade(id) + 1), cost: () => ({ fireflies: ff * grade(id), items }),
      desc: () => (tell(d) || 'A little more of everything.') + '.' + (d.graded.most ? ' Grade ' + d.graded.most + ' is as high as it goes.' : ''), check: () => (grade(id) >= G.grades.cap(id) ? full : null), onBuy: () => G.grades.raise(id), line }; });
  G.addTune('grade', (v) => v);

  // ---------------------------------------------------------------- what they do
  const S = { shield: 0, leaf: 0, blows: 0, slide: 0, skin: 0, skinAt: null, venom: new Map(), cuts: new Map(), trail: [], ringAt: null };   // one visit's worth; nothing here needs saving
  TWL.gearState = S;
  const shieldEvery = () => (grade('nagashield') >= 2 ? 4 : 6);
  const SKIN_EVERY = 12, skinFor = () => (grade('nagalegs') >= 4 ? 6 : 3), skinOut = () => !!S.skinAt && S.skinAt.z === W.zone && W.zone.t < S.skinAt.until;
  G.addTune('kin', (v) => (skinOut() ? 1 : v));   // ordinary creatures take you for something else (engine updateEnemy)
  // venom: on your blade (G.state.flags.venomBlows of them left), or on the tooth round your neck
  const envenom = () => { if (!G.take('nagavenom', 1)) return; G.state.flags.venomBlows = (G.state.flags.venomBlows || 0) + V.blows; console.log('[gear] venom on the blade,', V.blows, 'blows'); G.ui.toast('You smear the venom along your weapon. The next ' + G.state.flags.venomBlows + ' blows are poisoned.'); };
  const poison = (z, e) => { if (!foe(e) || e.dead) return; if (/^twnaga/.test(e.enemy)) return W.logOnce('venom:naga', 'The naga\'s own venom does nothing to it.', 'muted'); if (!S.venom.has(e)) z.float(e.x, e.y - 1, 'poisoned', '#c0f050', 0.7); const c = S.venom.get(e); S.venom.set(e, { left: V.secs, t: c ? c.t : V.tick }); };
  // front: within a quarter turn of the way you face
  const front = (from, p) => { const [a, b] = W.facing(), dx = from.x - p.x, dy = (from.y - p.y) * AS; return Math.hypot(dx, dy) < 3 || dx * a + dy * b > 0.35 * Math.hypot(dx, dy); };
  G.shieldCracks = () => (grade('nagashield') >= 7 ? 2 : 1);
  G.turnsBack = (from, z, what) => {
    const p = z.player; if (S.shield > 0 || !worn('nagashield') || W.status.has('down') || !front(from, p)) return false; S.shield = shieldEvery(); const [a, b] = W.facing();
    fx.bits(z, p.x + a * 2, p.y + b, { n: 22, glyphs: '*·\'+', colors: ['#e8ffd8', '#8ae0a0', '#ffe080'], speed: 34, life: 0.5, dir: Math.atan2(b, a), spread: 0.9 }); fx.wave(z, p.x + a * 2, p.y + b, { r: 8, t: 0.25, glyphs: ')(', color: '#a8f0c0' }); fx.shake(z, 3, 0.15); console.log('[gear] shield sent back', what);
    if (grade('nagashield') >= 4) { const near = z.entities.filter((e) => foe(e) && e.enemy !== 'twnagabody' && z.canSee(e.x, e.y) && dist(e, p) < 30).sort((u, v) => dist(u, p) - dist(v, p))[1]; if (near) { fx.jag(z, [[p.x, p.y], [near.x, near.y]], { t: 0.3, color: '#e0ffe0', glow: '#40c070' }); W.damageEnemy(near, 10 + G.stats().atk, { src: 'spell' }); } }
    return true;
  };
  // the line has nothing to hold on what is hard on the naga: you walk towards it as with any other weapon
  W.cantReach = (e) => { if (!worn('twline') || !((e.enemy === 'twnagabody' && !e.crack && !e.lump) || (e.enemy === 'twnaga' && !e.soft))) return false; W.logOnce('line:hard', 'The hook slides off, because there\'s nothing on those scales for it to catch in.', 'muted'); return true; };
  G.on('meleeHit', (info) => {
    if (!info.reach || !worn('twline')) return;
    const p = info.z.player, to = { x: info.at.x, y: info.at.y }, c = rgb('#e8f0ff'); fx.add(info.z, { life: 0.28, layer: 'air', draw(pen, t, k) { const n = Math.max(Math.abs(to.x - p.x), Math.abs(to.y - p.y)); for (let i = 1; i < n; i++) { const u = i / n; pen.put(p.x + (to.x - p.x) * u, p.y + (to.y - p.y) * u - Math.sin(u * Math.PI) * (1 - k) * 0.8, to.y === p.y ? '─' : '│', fx.fade(c, 1 - k * 0.6)); } } });
  });
  const heavy = (e) => e.boss || e.heavy || /^twnaga/.test(e.enemy) || /^tw(brood|nest|sac)$/.test(e.enemy);
  function pull(z, e, at) {
    const p = z.player, [a, b] = [Math.sign(at.x - p.x), Math.sign(at.y - p.y)]; if (e.dead || z !== W.zone || z.dying) return;
    if (heavy(e)) { let x = p.x, y = p.y; while (!z.blocked(x + a, y + b) && (x + a !== at.x || y + b !== at.y)) { x += a; y += b; } if (x !== p.x || y !== p.y) { fx.bits(z, p.x, p.y, { n: 8, glyphs: '-~', colors: ['#c8d0e0'], speed: 14, life: 0.3 }); W.glideTo && 0; W.teleport(x, y); } return; }
    const w = Math.max(1, e.sprite ? Math.ceil(Math.max(...e.sprite.map((s) => s.length)) / 2) : 1); for (let i = a ? w : 1; i < 8; i++) { const x = p.x + a * i, y = p.y + b * i; if (!z.inside(x, y) || z.tileSolid(x, y)) break; if (x === e.x && y === e.y) break; if (z.entityAt(x, y, (o) => o.solid && o !== e)) continue; e.x = x; e.y = y; break; }
    e.stun = Math.max(e.stun || 0, 0.35); fx.bits(z, e.x, e.y, { n: 8, glyphs: ',.\'', colors: ['#c8d0b0'], speed: 12, life: 0.35 });
  }
  function quake(z) {
    const p = z.player, [a, b] = W.facing(), n = Math.round(W.S(4) / (b ? AS : 1)), atk = Math.round(G.stats().atk * 0.6), hit = new Set(), cells = []; for (let i = 1; i <= n; i++) { const x = p.x + a * i, y = p.y + b * i; if (!z.inside(x, y) || (z.tileSolid(x, y) && z.opaqueAt(x, y))) break; for (let s = -1; s <= 1; s++) cells.push({ x: x + (b ? s : 0), y: y + (a ? s : 0), i }); }
    const cs = ['#d8c8a0', '#8ac8a0'].map(rgb); fx.add(z, { life: 0.75, draw(pen, t) { const head = t / 0.22 * n; for (const c of cells) { const d = head - c.i; if (d < 0) continue; const q = 1 - Math.min(1, d / (n * 1.6)); if (q > 0.05) pen.put(c.x, c.y, d < 2 ? '▓' : '╱╲'[(c.i + c.y) % 2], fx.fade(cs[(c.x + c.y) % 2], 0.3 + 0.7 * q)); } } }); fx.shake(z, 4, 0.22);
    for (const e of z.entities.slice()) if (foe(e) && !hit.has(e)) { const c = W.spriteCells(e).find((q) => cells.some((o) => o.x === q.x && o.y === q.y)); if (c) { hit.add(e); if (/^twnagabody/.test(e.enemy) && [...hit].filter((o) => o.enemy === e.enemy).length > 2) continue; W.damageEnemy(e, atk, { src: 'melee', at: c }); } } console.log('[gear] quake', hit.size, 'hit');
  }
  G.on('cast', () => { S.skinAt = null; });
  G.on('meleeDealt', ({ e, z, crit, at, reach }) => {
    S.skinAt = null;   // you've shown them which one is you
    if (reach && worn('twline')) pull(z, e, at);
    if (worn('nagamattock') && ++S.blows % 4 === 0) quake(z);
    const vb = e.dead ? 0 : G.state.flags.venomBlows || 0; if (vb > 0 && !/^twnaga/.test(e.enemy)) { G.state.flags.venomBlows = vb - 1; poison(z, e); if (vb === 1) W.log('That\'s the last of the venom on your blade.', 'muted'); } else if (vb > 0) poison(z, e);
    if (crit && !e.dead && worn('scalesword')) { const c = S.cuts.get(e); S.cuts.set(e, { left: 4, t: 0.5, n: c ? Math.min(c.n * 2, 24) : Math.max(3, Math.round(G.stats().atk * 0.16)) }); z.float(e.x, e.y - 1, c ? 'deeper' : 'cut', '#ff8a7a', 0.7); }
  });
  G.on('ring', (z, secs, R) => { if (!worn('scalebell')) return; const p = { x: z.player.x, y: z.player.y }; RFX.later(z, 0.55, () => { fx.wave(z, p.x, p.y, { r: R * 2, t: 0.6, glyphs: '♪·', color: '#a8f0b0', thick: 2 }); for (const e of z.entities) if (foe(e) && !e.boss && W.screenDist(e.x - p.x, e.y - p.y) <= R * 2) W.daze(e, secs, '♫'); }); });
  G.on('wandSpark', (t, z) => { if (!worn('graftwand')) return; const p = z.player, light = G.stats().light || 0; RFX.later(z, 0.18, () => { if (t.dead) return; z.projectile({ x: p.x, y: p.y, dx: Math.sign(t.x - p.x), dy: Math.sign(t.y - p.y), speed: 15, range: 12, glyph: '*', color: '#a8ff70', name: 'a spark', damage: 6 + 3 * light, pierce: true, homing: t, wand: true, light: { radius: 2, color: '#a8ff70', intensity: 0.8, flicker: 0.25 } }); }); if (Math.random() < 0.4 && G.state.hp < G.stats().maxHp) { G.heal(8 + light); z.float(p.x, p.y, '+' + (8 + light), '#8ab17d', 0.7); fx.bits(z, p.x, p.y, { n: 6, glyphs: ',\'', colors: [GREEN], speed: 8, life: 0.6, up: 4 }); } });
  const GREEN = '#a8f070';
  G.addTune('fallScale', (v) => (worn('silkumbrella') ? v * 0.5 : v)); G.addTune('vaultMore', (v) => (worn('silkumbrella') ? v + 3 : v));
  G.addTune('downTime', (v) => { if (!(v > 0) || !worn('nagacoat')) return v; S.slide = 1; const z = W.zone; if (z && (z._coat = (z._coat || 0) + 1) <= 2) W.logOnce('coat:slide', 'The blow should have knocked you down, but your coat slides you along and you stay on your feet.', 'c-good'); return 0; });

  // blows on you: the coat's leaves, the small naga, the naga coat's slide
  const ling = () => G.count('nagaling'), lingTakes = () => 25 + 5 * Math.max(0, G.rematch.wins(NG) - 4);
  G.on('playerHurt', (info) => {
    if (!(info.amount > 0)) return; const z = W.zone, p = z.player;
    if (S.slide > 0 && S.slide < 1 && worn('nagacoat') && grade('nagacoat') >= 4 && info.hit) { info.amount = 0; return; }
    if (worn('twhedgecoat') && S.leaf <= 0 && info.amount >= 8) { const n = Math.min(60, info.amount - 1); info.amount -= n; S.leaf = 14; fx.bits(z, p.x, p.y, { n: 30, glyphs: ',;\'%♣', colors: ['#a8f070', '#6ac050', '#e0d060'], speed: 30, life: 0.8, up: 6 }); console.log('[gear] leaves took', n); }
    if (G.has('nagaling') && ling() >= 2 && info.amount >= G.stats().maxHp / 4) { const n = Math.min(info.amount - 1, 2 * lingTakes()); info.amount -= n; G.state.counters.nagaling = ling() - 2; const q = S.trail[4] || p; fx.bits(z, q.x, q.y, { n: 16, glyphs: 'o°(', colors: ['#8ae0a0', '#ffe080'], speed: 24, life: 0.7, up: 5 }); W.logOnce('ling:hit', 'The little naga gets in front of the blow and loses two rings, but it doesn\'t seem to mind.', 'c-good'); console.log('[gear] nagaling took', n, 'left', ling()); }
    if (worn('nagafang') && info.hit && info.by && !info.by.dead && dist(p, info.by) <= W.S(4)) poison(z, info.by);
    if (worn('nagalegs') && info.hit && S.skin <= 0 && info.amount > 0) {
      S.skin = SKIN_EVERY; S.skinAt = { z, x: p.x, y: p.y, until: z.t + skinFor() }; if (grade('nagalegs') >= 7) info.amount = Math.ceil(info.amount / 2);
      fx.bits(z, p.x, p.y, { n: 18, glyphs: '()~', colors: ['#c8e8c0', '#8ac8a0'], speed: 16, life: 0.5 }); W.logOnce('legs:skin', 'You step out of your old skin and leave it standing there.', 'c-good'); console.log('[gear] skin shed for', skinFor(), 's');
    }
    if (worn('nagacoat') && grade('nagacoat') >= 7 && info.by && !info.by.dead && info.amount > 5) W.damageEnemy(info.by, Math.round(info.amount * 0.15), { src: 'thorns' });
  });
  G.on('item', (id, q) => { if (id === 'gloambeetle' && q > 0 && G.has('nagaling') && ling() < 9) { G.state.counters.nagaling = Math.min(9, ling() + q); } });
  G.on('stats', (st) => { if (worn('nagaring')) { const m = Math.max(1, st.maxHp), k = 1 - Math.min(1, (G.state.hp || 0) / m); st.speed += 0.35 * k; } });
  G.on('flash', (z) => {   // the split crest: a fan of fire
    if (!worn('nagahat')) return; const p = z.player, [a, b] = W.facing(), dir = Math.atan2(b * 1, a), R = W.S(6), atk = 14 + Math.round(G.stats().atk * 0.8), cells = []; for (let y = -Math.ceil(R / AS); y <= R / AS; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y * AS), q = Math.atan2(y * AS, x) - dir, w = Math.abs(Math.atan2(Math.sin(q), Math.cos(q))); if (d > 2 && d <= R && w < 0.55 && z.inside(p.x + x, p.y + y) && !z.tileSolid(p.x + x, p.y + y) && z.canSee(p.x + x, p.y + y)) cells.push([p.x + x, p.y + y, d]); }
    fx.add(z, { life: 0.9, layer: 'air', draw(pen, t) { for (const [x, y, d] of cells) { const q = t * 60 - d; if (q > 0 && t < 0.35 + d / 60 + 0.25) fx.fire(pen, x, y, t + d, 1 - Math.max(0, t - d / 60) / 0.6); } } });
    const seen = new Set(cells.map(([x, y]) => x + ',' + y)); let rings = 0; for (const e of z.entities.slice()) if (foe(e)) { const c = W.spriteCells(e).find((o) => seen.has(o.x + ',' + o.y)); if (c && !(e.enemy === 'twnagabody' && ++rings > 2)) W.damageEnemy(e, atk, { src: 'thorns', at: c }); }
  });

  // ---------------------------------------------------------------- every frame, in every zone
  const DRAW = TWL.gearDraw = [];   // fn(pen, t, z, p): the potions add theirs (realm-brews.js)
  let was = null;
  G.on('worldframe', (z, dt) => {
    RFX.run(z); if (was !== z) { was = z; S.cuts.clear(); S.venom.clear(); S.skinAt = null; S.trail = []; S.slide = 0; fx.add(z, { life: 1e9, layer: 'air', still: true, draw(pen, t) { const p = G.realm && G.realm.drawnAt ? G.realm.drawnAt(z) : z.player; if (z.dying || (z.def.bare && z.def.bare(z))) return; for (const d of DRAW) d(pen, z.t, z, p); } }); }
    if (skinOut()) for (const e of z.entities) if (e.kind === 'enemy' && !e.boss && e.angry > 0) e.angry = 0;   // they were after the one that's standing there: neither the blow before it nor the tooth's poison gives you away
    S.shield = Math.max(0, S.shield - dt); S.skin = Math.max(0, S.skin - dt);
    for (const [e, c] of S.venom) { if (e.dead) { S.venom.delete(e); continue; } c.left -= dt; if ((c.t -= dt) <= 0) { c.t = V.tick; W.damageEnemy(e, Math.max(V.least, Math.round(G.stats().atk * V.share)), { src: 'thorns', at: { x: e.x, y: e.y } }); fx.bits(z, e.x, e.y, { n: 3, glyphs: '°.', colors: ['#c0f050'], speed: 5, life: 0.5, up: 5 }); } if (c.left <= 0) S.venom.delete(e); }
    if (S.leaf > 0) S.leaf = Math.max(0, S.leaf - dt * (z.lightAt(z.player.x, z.player.y) > 2.2 || (z.def.ambient || 0) > 0.7 ? 1.4 : 1)); if (S.slide === 1) S.slide = 0.99; else S.slide = Math.max(0, S.slide - dt);
    for (const [e, c] of S.cuts) { if (e.dead) { S.cuts.delete(e); continue; } c.left -= dt; if ((c.t -= dt) <= 0) { c.t = 0.5; W.damageEnemy(e, c.n, { src: 'melee', at: { x: e.x, y: e.y } }); fx.bits(z, e.x, e.y, { n: 4, glyphs: '.,', colors: ['#c83830'], speed: 6, life: 0.4 }); } if (c.left <= 0) S.cuts.delete(e); }
    const p = z.player, h = S.trail[0]; if (!h || h.x !== p.x || h.y !== p.y) { S.trail.unshift({ x: p.x, y: p.y }); if (S.trail.length > 40) S.trail.pop(); }
  });
  DRAW.push((pen, t, z, p) => {
    if (worn('twhedgecoat')) { const g = [rgb('#8ae060'), rgb('#5aa848')]; if (S.leaf <= 0) { pen.put(p.x - 1, p.y, '%', g[0]); pen.put(p.x + 1, p.y, '%', g[1]); } else if (S.leaf < 5) { pen.put(p.x - 1, p.y, ',', g[1]); if (S.leaf < 2.5) pen.put(p.x + 1, p.y, ',', g[1]); } }
    if (skinOut()) { const q = S.skinAt, k = Math.min(1, q.until - t), c = fx.fade(rgb('#c8f0c0'), 0.35 + 0.65 * k); pen.put(q.x, q.y - 1, '∩', c); pen.put(q.x - 1, q.y, '(', c); pen.put(q.x, q.y, '☺', c); pen.put(q.x + 1, q.y, ')', c); pen.glow(q.x, q.y, [140, 220, 150], 0.25 * k); }
    if (worn('nagalegs')) { const c = fx.fade(rgb('#7ac898'), S.skin <= 0 ? 0.85 : 0.3); pen.put(p.x - 1, p.y, '‚', c); pen.put(p.x + 1, p.y, '‚', c); }
    if (G.state.flags.venomBlows > 0) { const [a, b] = W.facing(), c = rgb('#c0f050'); pen.put(p.x + (a || 1), p.y + b, a < 0 ? '\\' : '/', c); pen.glow(p.x + (a || 1), p.y + b, [170, 240, 70], 0.25); }
    if (worn('nagashield')) { const [a, b] = W.facing(), ready = S.shield <= 0, k = ready ? 0.75 + 0.25 * Math.sin(t * 5) : 0.35, c = fx.fade(rgb(grade('nagashield') >= 4 ? '#ffe080' : '#8af0b0'), k); const sx = p.x + (a || 1) * (b ? 1 : 2); if (z.rlCarry || !z.blocked(sx, p.y)) pen.put(sx, p.y, a < 0 ? '(' : ')', c);   /* never over what you're standing next to */ if (ready) pen.glow(p.x + a * 2, p.y + b, c, 0.18); }
    if (worn('eartrumpet')) for (const e of z.entities) { if (e.kind !== 'enemy' || e.dead || !(e.hidden || e.st === 'hide' || (e.enemy === 'twhound' && !e.up)) || dist(e, p) > W.S(7)) continue; const q = 0.5 + 0.5 * Math.sin(t * 4 + e.x); pen.put(e.x - 1, e.y, '(', fx.fade(rgb('#ffd890'), 0.4 + 0.5 * q)); pen.put(e.x + 1, e.y, ')', fx.fade(rgb('#ffd890'), 0.4 + 0.5 * q)); }
    if (G.has('nagaling') && ling() > 0) { const n = ling(), c = [rgb('#8ae0a0'), rgb('#4aa878')]; for (let i = n; i >= 0; i--) { const q = S.trail[2 + i * 2]; if (q) pen.put(q.x, q.y, i ? 'o' : 'ö', i ? c[i % 2] : rgb('#ffe080')); } }
    if (G.state.flags.coatColour) { const c = rgb(TINT[G.state.flags.coatColour] || '#ffffff'); pen.glow(p.x - 1, p.y, c, 0.1); pen.glow(p.x + 1, p.y, c, 0.1); pen.glow(p.x, p.y, c, 0.16); }
  });
  TWL.gear = { worn, grade, S, DYES, TINT, quake, pull, poison, skinOut };
})();
