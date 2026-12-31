// Item categories and drawings for the satchel (js/scenes/satchel.js). Loaded after every content file
// (index.html, just above <!-- @content-end -->), so every G.registerItem has run.
//
// EVERY NEW ITEM NEEDS AN ENTRY: here as META[id] = { cat, art }, or on its own def as `meta: { cat, art }`. Boot validation (bottom of this file)
// throws '[items] ...' from a timer for any registered item with no category or no art, so playtests fail.
//   cat: one of the ids in G.ITEM_CATS. Derived defaults apply only when an entry leaves cat out:
//        a def with `slot` -> 'gear', a permanent item (`key`, `passive` or `carried: true`) -> 'carried', a def
//        with `ingredient: true` -> 'ingredients'. Nothing else is derived. 'carried' is for permanent items and
//        only them: an item is in 'carried' if and only if G.isPermanent(def) (docs/wiki/33-items-v2.md section 4;
//        the satchel shows them on its collection screen, with an empty frame for each one not found yet).
//   art: an ASCII drawing, at most ART_MAX_W columns x ART_MAX_H rows (written with String.raw so
//        backslashes stay literal; never use a backtick or "${" inside one). The satchel colors it with the
//        item def's own `color` when it has one, adjusted for contrast against the current theme.
// Ids starting with '_t_' (zone test fixtures) or 'pt-' (tools/playtest.js fixtures) are exempt.
// An entry whose item is not registered (yet) is fine: it is only a gap the other way round that fails.
(function () {
  G.ITEM_CATS = [
    { id: 'gear', label: 'gear' },
    { id: 'carried', label: 'collection' },   // permanent items: they work while you carry them (docs/wiki/33-items-v2.md 4)
    { id: 'food', label: 'potions & food' },
    { id: 'ingredients', label: 'ingredients' },
    { id: 'tools', label: 'tools' },
    { id: 'papers', label: 'pages & letters' },
    { id: 'keepsakes', label: 'keepsakes' },
  ];
  const ART_MAX_W = 22, ART_MAX_H = 8;

  // Trims the leading newline a template literal starts with, and trailing spaces on each line.
  const A = (s) => s.replace(/^\n/, '').replace(/\n\s*$/, '').split('\n').map(l => l.replace(/\s+$/, '')).join('\n');

  // Sheet music scraps: one big note on a scrap of paper, labelled with its syllable. Each scrap has
  // its own edges (soggy, folded, slate...), passed as e = {t: top edge, b: bottom edge, l/r: sides}.
  function scrap(word, e) {
    const body = [
      '      |\\      ',
      '      | \\     ',
      '      |       ',
      '   .--|       ',
      "   '--'  " + ('"' + word + '"').padEnd(5) + '',
    ];
    const w = 15;
    const rows = [' ' + e.t.repeat(w).slice(0, w)];
    for (const line of body) rows.push(e.l + line.padEnd(w).slice(0, w) + e.r);
    rows.push(e.l + e.b.repeat(w).slice(0, w) + e.r);
    return rows.join('\n');
  }

  const META = {
    // ---- gear ----
    broom: { cat: 'gear', art: A(String.raw`
        ||
        ||
        ||
       _||_
      /||||\
     /||||||\
    /|||'||||\
`) },
    coat: { cat: 'gear', art: A(String.raw`
    .--.__.--.
   /  | \/ |  \
  /_/ |  o | \_\
      |  o |
      |  o |
      |____|
`) },
    lantern: { cat: 'gear', art: A(String.raw`
       .--.
      _|__|_
      | *  |
      |  * |
      |*_ *|
     [______]
`) },
    // ---- found gear with an identity (docs/wiki/32-gear.md); the zone files register the items ----
    colander: { cat: 'gear', art: A(String.raw`
     _.------._
   .'  o  o  o '.
  (  o  o  o  o  )==
   '. o  o  o  .'
     '-.____.-'
`) },
    goggles: { cat: 'gear', art: A(String.raw`
    ____      ____
   /    \____/    \
  |  ()  |--|  ()  |
   \____/    \____/
  ~~'          '~~
`) },
    mitts: { cat: 'gear', art: A(String.raw`
    ____      ____
   / ___\    /___ \
  | /  ~~|  |~~  \ |
  | |~~~~|  |~~~~| |
   \_____/  \_____/
    |___|    |___|
`) },
    smithgloves: { cat: 'gear', art: A(String.raw`
  _ _ _      _ _ _
 | | | |_   | | | |_
 |  ...  |  |  ...  |
 | :::: /   | :::: /
  \____/     \____/
   |##|       |##|
`) },
    slippers: { cat: 'gear', art: A(String.raw`
     .--------.
    ( ~  ~  ~  )--.
     '-----------'
        .--------.
       ( ~  ~  ~  )--.
        '-----------'
`) },
    wellies: { cat: 'carried', art: A(String.raw`
   ____     ____
  |    |   |    |
  |    |   |    |
  |    |   |    |
  |    '-. |    '-.
  |_______)|_______)
`) },
    flippers: { cat: 'carried', art: A(String.raw`
     __        __
    |  |      |  |
    |  |      |  |
   /    \    /    \
  / |  | \  / |  | \
 /__|__|__\/__|__|__\
`) },
    divinghelm: { cat: 'gear', art: A(String.raw`
      .-""""-.
    .'  ____  '.
   /  .'/   '.  \
  |  |  / /  |  |
  |  '.____.'   |
   \  o    o   /
    '-.______.-'
`) },
    minerhelm: { cat: 'gear', art: A(String.raw`
          _
        _|o|_
      .' |_| '.
     /         \
    |___________|
   (_____________)
`) },
    // ---- mine and summit finds (js/content/mine.js, js/content/summit.js; docs/wiki/32-gear.md) ----
    crystallamp: { cat: 'gear', art: A(String.raw`
        _||_
       /    \
      |  /\  |
      | <  > |
      |  \/  |
       \____/
        |__|
`) },
    donkeyjacket: { cat: 'gear', art: A(String.raw`
    .--.____.--.
   /##|  ||  |##\
  /_/ |  ||  | \_\
      | o||o |
      |  ||  |
      |__||__|
`) },
    cairnlamp: { cat: 'gear', art: A(String.raw`
       _/\_
      |____|
      |#  #|
      | ** |
      |#**#|
      |____|
        ||
`) },
    bobblehat: { cat: 'gear', art: A(String.raw`
         @
       .---.
      /~~~~~\
     |~~~~~~~|
     |=DOT===|
`) },
    grandpasocks: { cat: 'gear', art: A(String.raw`
   ___      ___
  |   |    |   |
  |~~~|    |~~~|
  |   |    |   |
  |   '-.  |   '-.
  '-x---'  '-x---'
`) },
    moleclaw: { cat: 'carried', art: A(String.raw`
    (    (    (
     \    \    \
      |    |    |
   .--'----'----'-.
   [==============]
`) },
    jorytin: { cat: 'keepsakes', art: A(String.raw`
    _____________
   /  J O R Y    \
  |______\/_______|
  |               |
  |_______________|
`) },
    kite: { cat: 'keepsakes', art: A(String.raw`
       /\
      /  \
     <    >
      \  /
       \/
        \
         ~
          ~
`) },
    quickboots: { cat: 'gear', art: A(String.raw`
          ____
     ____/ /\ \__
    /  _  _  _   \___
   (__/=/=/=/=_______)
`) },
    livecoal: { cat: 'tools', art: A(String.raw`
      .  '  .
    '   (  )  '
       ( '. )
      (  **  )
       '-..-'
`) },
    scarf: { cat: 'gear', art: A(String.raw`
  .-~~~~~~~~~~-.
 ( o  .  o  .   )
  '-~~~~~~~~-.  |
             |o |
             |  |
             |o_|
             ''''
`) },
    poker: { cat: 'gear', art: A(String.raw`
      _
     (_)
      |
      |
      |
      |\
      |/
`) },
    hatchet: { cat: 'gear', art: A(String.raw`
  ______
 |      \___
 |       ___|
 |______/ ||
          ||
          ||
          ||
`) },
    ironsword: { cat: 'gear', art: A(String.raw`
        /\
       |  |
       |  |
       |  |
    ___|__|___
       |  |
       (__)
`) },
    sunblade: { cat: 'gear', art: A(String.raw`
    \   /\   /
       |**|
   --  |**|  --
       |**|
    ___|**|___
   /   |  |   \
       (__)
`) },
    apron: { cat: 'gear', art: A(String.raw`
      .----.
      |    |
    __|____|__
   /  |    |  \
      |  []|
      |    |
      '----'
`) },
    mail: { cat: 'gear', art: A(String.raw`
    .--.__.--.
   /oooooooooo\
  /_/oooooooo\_\
    |oooooooo|
    |oooooooo|
    '--------'
`) },
    mothcloak: { cat: 'gear', art: A(String.raw`
      _.--._
    .'  ()  '.
   / (O)  (O) \
  |    .--.    |
  |   /    \   |
  '._/      \_.'
`) },
    hagstone: { cat: 'carried', art: A(String.raw`
        |
        |
     .-'"'-.
    /  .-.  \
   |  (   )  |
    \  '-'  /
     '-...-'
`) },
    twshears: { cat: 'carried', art: A(String.raw`
      \\    //
       \\  //
        \\//
        (oo)
        //\\
       //  \\
      (_)  (_)
`) },
    red_glass: { cat: 'carried', art: A(String.raw`
     .----.
   .' '    '.
  |  '       |
  |          |
   '.      .'
     '----'
`) },
    nightfeather: { cat: 'gear', art: A(String.raw`
   *      ,
       ,/|   .
   . ,/ */
   ,/ * / *
 ,/ * /'
/_,/'    .
`) },
    crampons: { cat: 'carried', art: A(String.raw`
   ___________
  |  _______  |==.
  |_|_______|_|  |
   V V V V V V  G
`) },
    strawhat: { cat: 'gear', art: A(String.raw`
        _______
       /       \
   ___/  _____  \___
  (______\ o  /______)
          '--'
`) },
    fieldgloves: { cat: 'carried', art: A(String.raw`
    _ _ _       _ _ _
   | | | |     | | | |
   | | | |_   _| | | |
   |  ..  / \ \  ..  |
    \    /   \ \    /
     |__|     |__|
`) },
    thimble: { cat: 'gear', art: A(String.raw`
      .---.
     /:::::\
    |:::::::|
    |:::::::|
    |_______|
`) },
    wispjar: { cat: 'gear', art: A(String.raw`
      _[]_
     /    \
    |  ~*  |
    | (oo) |
    |  ~~  |
     \____/
`) },
    antler: { cat: 'gear', art: A(String.raw`
  \   /    \  /
   \_/  \_/  /
     \   |  /
      \  | /
       \ |/
        \|
         |
`) },
    grandmas_locket: { cat: 'gear', art: A(String.raw`
       (  )
        ||
      .-''-.
     / .--. \
    | ( ^^ ) |
     \ '--' /
      '-..-'
`) },
    lampfish: { cat: 'carried', art: A(String.raw`
          o
          |
    |\  .-'-.
    | >(  @  o>
    |/  '-.-'
`) },
    crown: { cat: 'gear', art: A(String.raw`
   .   /\   .
   /\_/  \_/\
   |  o  o  |
   |  ____  |
   |________|
`) },

    // ---- potions & food ----
    healpotion: { cat: 'food', art: A(String.raw`
      _[]_
      )  (
     /  o \
    | o  . |
    |  . o |
     \____/
`) },
    shinepotion: { cat: 'food', art: A(String.raw`
   \  _[]_  /
      )  (
  -- /  * \ --
     | ** |
    /|____|\
`) },
    strengthpotion: { cat: 'food', art: A(String.raw`
      _[]_
     |    |
    /      \
   |  /\/\  |
   |  \  /  |
    \__\/__/
`) },
    breathpotion: { cat: 'food', art: A(String.raw`
    o   _[]_
   o    )  (
      ./ o  \.
      | o  o |
      |  o   |
      '------'
`) },
    sleepytea: { cat: 'food', art: A(String.raw`
      ) ) )
     ( ( (
   .-------.
   |       |]
   \       /
    '-----'
`) },
    moonjam: { cat: 'food', art: A(String.raw`
    .------.
    |______|
    |   _  |
    |  ( ' |
    |   '  |
    '------'
`) },
    bootsoup: { cat: 'food', art: A(String.raw`
       __
      |  |__
   ___|_____|__
   \~~~~~~~~~~/
    \        /
     '------'
`) },
    philosludge: { cat: 'food', art: A(String.raw`
   *   _[]_   *
       (  )
   *  / ** \  *
      \ ** /
       '--'
`) },
    bun: { cat: 'food', art: A(String.raw`
     .------.
   .' .--.  '.
  (  ( @ )   )
   '. '--'  .'
     '------'
`) },
    honeycake: { cat: 'food', art: A(String.raw`
     ________
    /~~~~~~~~\
   /__________\
   |##########|
   |__________|
`) },
    frozensandwich: { cat: 'food', art: A(String.raw`
     *  .  *
    _________
   /========/|
  /~~~~~~~~/ |
 /________/ /
 |________|/
`) },
    fish: { cat: 'food', art: A(String.raw`
        ___
   |\  /   \_
   | >(  o  <)
   |/  \___/
`) },

    // ---- ingredients ----
    glowcap: { cat: 'ingredients', art: A(String.raw`
     .  '  .
   .-'~~~~'-.
  ( o  .  o  )
   '--.  .--'
      |  |
     _|__|_
`) },
    riverweed: { cat: 'ingredients', art: A(String.raw`
   )  (    )
  (    )  (
   )  (    )
  (    )  (
   \  |   /
 ~~~\~|~~/~~
`) },
    glowfish: { cat: 'ingredients', art: A(String.raw`
       ,--.
   |\ /  * '.
   | >( *   o>
   |/ \____.'
`) },
    owlfeather: { cat: 'ingredients', art: A(String.raw`
          ,
        ,/|
      ,/ /|
    ,/ / /'
  ,/ / /'
 / ,/'
'
`) },
    crystal: { cat: 'ingredients', art: A(String.raw`
      /\
     /  \  /\
    / /\ \/  \
   /_/  \_\/\_\
    \  \/  /  /
     \____/__/
`) },
    frogleg: { cat: 'ingredients', art: A(String.raw`
  .--.
 (    '-._
  '-._    '-.__
      '-.____  '=-<
             '=-<
`) },
    sludge: { cat: 'ingredients', art: A(String.raw`
      _[]_
     /    \
    | @  @ |
    |~~~~~~|
    |@~@~@~|
     \____/
`) },
    mothdust: { cat: 'ingredients', art: A(String.raw`
    .  '  .  '
  '  .  :  .
     . :.: .
   ..:.:.:.:..
`) },
    oldboot: { cat: 'ingredients', art: A(String.raw`
    ____
   |    |
   |    |
   |    |____
   |  ~~ ~~  \
   '---------'
`) },

    // ---- tools ----
    tinykey: { cat: 'tools', art: A(String.raw`
    __
   /  \
  | () |=======.
   \__/    |_|_|
`) },
    pickaxe: { cat: 'carried', art: A(String.raw`
  .-~~~~~~~~~-.
 /      ||     \
'       ||      '
        ||
        ||
        ||
       (__)
`) },
    rod: { cat: 'carried', art: A(String.raw`
              ,
            ,' |
          ,'   |
        ,'     |
      ,'       J
  (O)'
`) },
    net: { cat: 'carried', art: A(String.raw`
   .--------.
  ( ######## )
   \########/
    \######/
     '-..-'
       ||
       ||
`) },
    bignet: { cat: 'carried', art: A(String.raw`
 .----------------.
( ################ )
 \################/
  \##############/
   '-..______..-'
        ||
        ||
`) },
    goldnet: { cat: 'carried', art: A(String.raw`
 *  .--------.  *
   ( ######## )
 *  \########/  *
     \######/
      '-..-'
        ||
        ||
`) },
    village_key: { cat: 'tools', art: A(String.raw`
  _  _
 ( \/ ) .--.
  \  / ( () )======.
   \/   '--'   |_|_|
`) },
    mothbell: { cat: 'carried', art: A(String.raw`
       _
      (_)
     /   \
    /     \
   /_______\
       o
`) },

    // ---- pages & letters ----
    letter: { cat: 'papers', art: A(String.raw`
  ____________
 |\          /|
 | \        / |
 |  \  ()  /  |
 |   '----'   |
 |____________|
`) },
    page1: { cat: 'papers', art: A(String.raw`
  ___________
 |~~~~ ~~~~  |
 |~~  @@@  ~ |
 |~ @@@@@@ ~ |
 |~~  @@@ ~~ |
 |___________|
`) },
    page2: { cat: 'papers', art: A(String.raw`
  _________
 |~~~~~~~ /|
 |~~~~ ~~/_|
 |~~~ ~~~~~|
 |~~~~ ~~~ |
 |_________|
`) },
    page3: { cat: 'papers', art: A(String.raw`
  ___________
 |:~~~~~~~~ :|
 |:~~~ ~~~~ :|
 |: ~~~~~~~ :|
 |:~~~~ ~~  :|
 |___________|
`) },
    page4: { cat: 'papers', art: A(String.raw`
  _____________
 | ===== ===== |
 | ==== ====== |
 | ===   /\_/\ |
 |      ( o.o )|
 |_____________|
`) },
    note_do: { cat: 'papers', art: scrap('do', { t: '_', b: '_', l: '|', r: '|' }) },
    note_re: { cat: 'papers', art: scrap('re', { t: '_', b: '~', l: '(', r: ')' }) },
    note_mi: { cat: 'papers', art: scrap('mi', { t: '_', b: '_', l: ':', r: ':' }) },
    note_fa: { cat: 'papers', art: scrap('fa', { t: '_', b: '_', l: '|', r: '/' }) },
    note_sol: { cat: 'papers', art: scrap('sol', { t: '~', b: '~', l: '(', r: ')' }) },
    note_la: { cat: 'papers', art: scrap('la', { t: '#', b: '#', l: '#', r: '#' }) },
    note_ti: { cat: 'papers', art: scrap('ti', { t: '_', b: 'v', l: '|', r: '|' }) },

    // ---- keepsakes ----
    brokenlantern: { cat: 'keepsakes', art: A(String.raw`
       .--.
      _|__|_
      |    |
      |    |
      |____|
     [______]
`) },
    lanternglass: { cat: 'keepsakes', art: A(String.raw`
      ____
     (    )
     | '  |
     |    |
     |    |
     (____)
`) },
    well_iron: { cat: 'keepsakes', art: A(String.raw`
   ______________
  /  .   .     /|
 /_____________/ |
 |  .  .    .  | /
 |_____________|/
`) },
    heartwood: { cat: 'keepsakes', art: A(String.raw`
    _________
   /  ____  /|
  /  ( @@ )/ |
 /________/  |
 |   |    |  /
 |___|____| /
`) },
    lens: { cat: 'carried', art: A(String.raw`
     .--------.
   .'          '.
  |   '          |
  |              |====
   '.          .'
     '--------'
`) },
    sunshard: { cat: 'keepsakes', art: A(String.raw`
    \    |    /
       .'.
   -- /   \ --
      \   /
       '.'
    /    |    \
`) },
    spoon: { cat: 'keepsakes', art: A(String.raw`
   .--.
  /    \__________
  \    /__________)
   '--'
`) },
    spectacles: { cat: 'keepsakes', art: A(String.raw`
   ____      ____
  /    \____/    \
 |      |  |      |
  \____/    \____/
`) },
    mags_ring: { cat: 'keepsakes', art: A(String.raw`
       __
      (<>)
    .'    '.
   (        )
    '.    .'
      '--'
`) },
    bucket: { cat: 'keepsakes', art: A(String.raw`
    .--------.
   /          \
  |------------|
  |  ,     ,   |
   \    '     /
    '--------'
`) },
    clapper: { cat: 'keepsakes', art: A(String.raw`
       ()
       ||
       ||
       ||
      (  )
     (    )
      '--'
`) },

    // ---- more to find in the meadow, the lake, the Sunken Bell and the hills (docs/wiki/32-gear.md "Built: meadow, lake, bell, hills finds") ----
    farmlamp: { cat: 'gear', art: A(String.raw`
        _/\_
       |____|
     .-|(  )|
    (  | )( |
     '-|(__)|
       |____|
       /____\
`) },
    corndolly: { cat: 'gear', art: A(String.raw`
        (\/)
        (oo)
       /|::|\
      ' |~~| '
        /::\
       /::::\
      /||||||\
`) },
    sanctuarylamp: { cat: 'gear', art: A(String.raw`
         |
         |
     ____|____
     \ (   ) /
      \ ) ( /
       \___/
         V
`) },
    fishgloves: { cat: 'carried', art: A(String.raw`
   _ _ _      _ _ _
  |:|:|:|_   |:|:|:|_
  |.:.:.: |  |.:.:.: |
  |:.:.:./   |:.:.:./
   \____/     \____/
    |TT|       |TT|
`) },
    rightboot: { cat: 'keepsakes', art: A(String.raw`
         ____
        |    |
        |    |
        |    |
     .-'     |
    (________|
`) },
    lakeboots: { cat: 'gear', art: A(String.raw`
   ____       ____
  |    |     |    |
  | ~~ |     |    |
  |    |     |    |
  |    '-. .-'    |
  |_______)(______|
`) },
    skimstone: { cat: 'carried', art: A(String.raw`
      _..------.._
    .'            '.
   (                )
    '-.._______..-'
`) },
    grancoat: { cat: 'gear', art: A(String.raw`
    .-~~-.__.-~~-.
   /~~ ~ \/ ~ ~~~\
  /~/ ~ ~ o ~ ~ \~\
    |~ ~ ~o~ ~ ~|
    | ~ ~ o ~ ~ |
    |~ ~ ~ ~ ~ ~|
    |___________|
`) },
    granletter: { cat: 'papers', art: A(String.raw`
   ________________
  |  Hester,       |
  |  ~~~ ~~~~ ~~ ~ |
  |  ~~ ~~~~~ ~~~  |
  |  ~~~~ ~ ~~~ ~  |
  |       Gran  ,-'
  |_________,-'
`) },

    // ---- more to find in the pilot zones (house, village, well, forest, Hollow Tree; docs/wiki/32-gear.md "Item rework") ----
    umbrella: { cat: 'gear', art: A(String.raw`
       .-'''''-.
     .'  .' '.  '.
    /___/_____\___\
          |
          |
          |
        \_/
`) },
    bullseye: { cat: 'gear', art: A(String.raw`
       _.--._
      |  ()  |
     .-------.
     | .---. |
     |( (o) )|
     | '---' |
     '-------'
`) },
    foxfire: { cat: 'gear', art: A(String.raw`
        |
        |
     .-~~~-.
    ( ~ . ~ )
   ( .  ~  . )
    ( ~ . ~ )
     '-~~~-'
`) },
    knitgloves: { cat: 'gear', art: A(String.raw`
   _ _ _      _ _ _
  ( | | )_  _( | | )
  |xxxxx| )( |xxxxx|
  |xxxxx|/  \|xxxxx|
   \___/      \___/
   |===|      |===|
`) },
    feltboots: { cat: 'gear', art: A(String.raw`
    ____      ____
   |::::|    |::::|
   |::::|    |::::|
   |::::'-.  |::::'-.
   |:::::::) |:::::::)
   '-------' '-------'
`) },
    fennickhat: { cat: 'gear', art: A(String.raw`
          .
         / \
        / * \
       /  ~  \__
      / *   ~ \ '.
  ___/_________\___
 (_________________)
`) },
    jerkin: { cat: 'gear', art: A(String.raw`
    .--.    .--.
   /    \__/    \
  /_/|  ABE   |\_\
     |  ::::  |
     | #    # |
     |________|
`) },
    grandpasketch: { cat: 'papers', art: A(String.raw`
  .--------------.
  | ^^  ^ * ^ ^^ |
  | ^ ~~~~:  ^   |
  |  ^ (oo) : ^  |
  | ^^  ^  ^: ^^ |
  '--------------'
`) },
    oddglove: { cat: 'keepsakes', art: A(String.raw`
      _ _ _
     ( | | )_
     |xxxxx| )
     |xxxxx|/
      \___/
      |===|
`) },
    woodenduck: { cat: 'keepsakes', art: A(String.raw`
       __
     <(o )___
      ( ._> /
       '---'
      (o)  (o)~~~~
`) },
    wellcoin: { cat: 'keepsakes', art: A(String.raw`
      .-""-.
     / .--. \
    | ( 1W ) |
     \ '--' /
      '-..-'
`) },

    // ---- coming in js/content/cauldron.js (another change); entries wait here until those items exist ----
    lampwax: { cat: 'ingredients', art: A(String.raw`
      .---.
   .-'  ~  '-.
  (  ~     ~  )
  (    ~   ~  )
   '-._____.-'
`) },
    ironbark: { cat: 'food', art: A(String.raw`
      _[]_
      |  |
     /    \
    | #### |
    | #  # |
     \____/
`) },
    swiftdraught: { cat: 'food', art: A(String.raw`
      _[]_
  ==  )  (
 ==  /  > \
  == | >  |
     |____|
`) },
    lanternoil: { cat: 'food', art: A(String.raw`
      _[]_
      |  |
     /    \
    | oil  |
    |  ~~  |
    |______|
`) },
    jarseal: { cat: 'keepsakes', art: A(String.raw`
     .-~~-.
   .' .--. '.
  (  ( <> )  )
   '. '--' .'
     '-~~-'
`) },
    curiousdraught: { cat: 'food', art: A(String.raw`
      _[]_
      )  (
     /  ? \
    |  ?   |
    |    ? |
     \____/
`) },
    // ---- Stag agent (docs/wiki/51-bosses-economy.md 1.2, js/content/hollow.js) ----
    hartshorn: { cat: 'ingredients', art: A(String.raw`
        \  /
     \   \/
      \  /
       \/
       ||
       ||
`) },
    // ---- Rook agent (docs/wiki/51-bosses-economy.md 1.3, js/content/meadow.js) ----
    ravenfeather: { cat: 'keepsakes', art: A(String.raw`
            /\
           / /
          / /|
         / //
        / //
       //|/
      //
`) },
    // ---- the tortoise's plates and gifts (js/content/twilight-tortoise.js, docs/wiki/44-twilight-tortoise-maze.md) ----
    twcolours: { cat: 'carried', art: A(String.raw`
  .-----------.
  | ◆ ◇ ◆ ◇ ◆ |
  | ◇ ◆ ◇ ◆ ◇ |
  '-----------'
`) },
    twlaces: { cat: 'gear', art: A(String.raw`
    __       __
   |∞ \_    |∞ \_
   |∞   \   |∞   \
   '-----'  '-----'
`) },
    twgloves: { cat: 'gear', art: A(String.raw`
    ,||||  ||||,
   -|    |-|    |-
   -|%&%&| |&%&%|-
    '----' '----'
`) },
    twbutton: { cat: 'carried', art: A(String.raw`
     .-----.
    /  o o  \
   |         |
    \  o o  /
     '-----'
`) },
    twmatchbox: { cat: 'carried', art: A(String.raw`
   .-----------.
   | · · · · · |
   |===========|
   | \|/ \|/ \||
   '-----------'
`) },
    twapple: { cat: 'food', art: A(String.raw`
        /)
     .-~|~-.
    /       \
   |         |
    \       /
     '-._.-'
`) },
    twcore: { cat: 'food', art: A(String.raw`
       |
     \___/
      ) (
      )·(
     /___\
`) },
    twyoungraven: { cat: 'carried', art: A(String.raw`
      .--.
     ( o  >
    /|  \
   / |   |
     '-.-'
       ^^
`) },
    twcrown: { cat: 'gear', art: A(String.raw`
    ♣  ♣♣  ♣
   ♣♣♣♣♣♣♣♣♣♣
    \♣♣♣♣♣♣/
     '----'
`) },
    twshell: { cat: 'carried', art: A(String.raw`
      .-----.
    /◇\_◇_/◇\
   |_◇_|◇|_◇_|
    \_◇_|_◇_/
      '---'
`) },
    nagacoat: { cat: 'gear', art: A(String.raw`
     __/~~\__
    /∪∪∪||∪∪∪\
   /_|∪∪||∪∪|_\
     |∪∪||∪∪|
     |∪∪||∪∪|
     '--''--'
`) },
    twplate_grey: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / /    \ \
    \ \    / /
     \ '--' /
      '------'
`) },
    twplate_gold: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / /    \ \
    \ \    / /
     \ '--' /
      '------'
`) },
    twplate_green: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / /    \ \
    \ \    / /
     \ '--' /
      '------'
`) },
    twplate_white: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / /    \ \
    \ \    / /
     \ '--' /
      '------'
`) },
    twplate_blue: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / /    \ \
    \ \    / /
     \ '--' /
      '------'
`) },
    twplate_red: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / /    \ \
    \ \    / /
     \ '--' /
      '------'
`) },
    twplate_black: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / /    \ \
    \ \    / /
     \ '--' /
      '------'
`) },
    twplate_purple: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / /    \ \
    \ \    / /
     \ '--' /
      '------'
`) },
    twplate_orange: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / / () \ \
    \ \ () / /
     \ '--' /
      '------'
`) },
    twplate_yellow: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / / ## \ \
    \ \ ## / /
     \ '--' /
      '------'
`) },
    twplate_lime: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / / \/ \ \
    \ \ \/ / /
     \ '--' /
      '------'
`) },
    twplate_pink: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / / >< \ \
    \ \ >< / /
     \ '--' /
      '------'
`) },
    twplate_magenta: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / / nn \ \
    \ \ nn / /
     \ '--' /
      '------'
`) },
    twplate_cyan: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / / == \ \
    \ \ == / /
     \ '--' /
      '------'
`) },
    twplate_lilac: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / / ++ \ \
    \ \ ++ / /
     \ '--' /
      '------'
`) },
    twplate_brown: { cat: 'keepsakes', art: A(String.raw`
      .------.
     / .--. \
    / / %% \ \
    \ \ %% / /
     \ '--' /
      '------'
`) },
    // ---- the naga (js/content/twilight-naga.js, docs/wiki/44-twilight-tortoise-maze.md) ----
    nagascale: { cat: 'ingredients', art: A(String.raw`
      .-----.
     / .---. \
    | /     \ |
    | |  |  | |
     \ \ | / /
      '.\|/.'
        '-'
`) },
    nagatrophy: { cat: 'keepsakes', art: A(String.raw`
     |\  /\  /|
     | \/  \/ |
     |  *  *  |
     '.  ..  .'
       '----'
`) },
    twmap: { cat: 'papers', art: A(String.raw`
  .----------------.
  | gate  .        |
  |   |   .  N     |
  |   '--.  .--.   |
  |      '--'  X   |
  |   O.F.         |
  '----------------'
`) },
    // ---- gloaming beetles (js/content/twilight-beetles.js, docs/wiki/43-twilight-wood.md "Gloaming beetles") ----
    gloambeetle: { cat: 'keepsakes', art: A(String.raw`
        \  /
       .-''-.
      / .''. \
      |  ||  |
      \ '..' /
       '-..-'
       /    \
`) },
    twroundlamp: { cat: 'gear', art: A(String.raw`
        _||_
       /____\
       |.**.|
       |*oo*|
       |'**'|
       \____/
`) },
    twbroth: { cat: 'food', art: A(String.raw`
      .----.
     (______)
     |~~~~~~|
     | ~  ~ |
     |______|
`) },
    twsword: { cat: 'gear', art: A(String.raw`
        /|
       | |
       | |
       |.|
    ___|_|___
       |#|
       (_)
`) },
    rookfeather: { cat: 'keepsakes', art: A(String.raw`
            /|
           / |
          /|/
         /|/
        /|/
       //
      /
`) },
    // ---- Pike agent (docs/wiki/51-bosses-economy.md 1.4, js/content/bell.js) ----
    boathook: { cat: 'gear', art: A(String.raw`
            __
           /  )
          |  /
          | |
         /
        /
       /
      /
`) },
    pikescale: { cat: 'keepsakes', art: A(String.raw`
      .------.
     /  ''''  \
    |  ''''''  |
     \  ''''  /
      '.____.'
`) },
    // ---- Gulp agent (docs/wiki/51-bosses-economy.md 1.1, js/content/well.js) ----
    toadstone: { cat: 'keepsakes', art: A(String.raw`
       .----.
     .'  ()  '.
    (   .--.   )
     '.      .'
       '----'
`) },
    // ---- economy agent (docs/wiki/51-bosses-economy.md sections 3-5, js/content/economy.js and its shops) ----
    penny: { cat: 'keepsakes', art: A(String.raw`
      .-""-.
     / .--. \
    | (    ) |
     \ '--' /
      '-..-'
`) },
    scalecoat: { cat: 'gear', art: A(String.raw`
    .-._    _.-.
   /  ))\__/((  \
  /_/ (( )( )) \_\
    | )) () (( |
    | (( )( )) |
    |_))_()_((_|
`) },
    rooknet: { cat: 'carried', art: A(String.raw`
 v  .--------.  v
   ( XXXXXXXX )
 v  \XXXXXXXX/  v
     \XXXXXX/
      '-..-'
        ||
        ||
`) },
    toadring: { cat: 'gear', art: A(String.raw`
       .-""-.
      ( (oo) )
    .-'------'-.
   /            \
  |              |
   \            /
    '-.______.-'
`) },
    lamppie: { cat: 'food', art: A(String.raw`
        _i_
       (___)
    .-'''''''-.
   (  ~  ~  ~  )
   |'---------'|
    '.________.'
`) },
    // ---- the lantern works (js/content/works-damper.js, works-market.js) ----
    taper: { cat: 'gear', art: A(String.raw`
             *
            /
          /
        /
      /
    /
`) },
    bigbottle: { cat: 'carried', art: A(String.raw`
      ||
      ||
     /  \
    /    \
   | ~~~~ |
    \____/
`) },
    seaglass: { cat: 'keepsakes', art: A(String.raw`
       __
    __/ .\__
   (  .    _)
    \__.__/
`) },
    bigsea_red: { cat: 'keepsakes', art: A(String.raw`
     .-----.
    /  .  / \
   |  /  /   |
   |    /  . |
    \__/____/
`) },
    bigsea_green: { cat: 'keepsakes', art: A(String.raw`
     .-----.
    /  .  / \
   |  /  /   |
   |    /  . |
    \__/____/
`) },
    bigsea_blue: { cat: 'keepsakes', art: A(String.raw`
     .-----.
    /  .  / \
   |  /  /   |
   |    /  . |
    \__/____/
`) },
    farstring: { cat: 'gear', art: A(String.raw`
      .o-o-o.
     o       o
     '       '
      o     o
       'o-o'
`) },
    seabeads: { cat: 'gear', art: A(String.raw`
     .--o--.
    o       o
    |       |
     o     o
      'o-o'
`) },
    gaslamp: { cat: 'gear', art: A(String.raw`
      _
     (_)
    /___\
    |###|
    |###|
    \___/
     |=|
`) },
    colliersflask: { cat: 'carried', art: A(String.raw`
      _n_
     (___)
    /     \
   |  ~~~  |
   |       |
    \_____/
`) },
    overduestamp: { cat: 'gear', art: A(String.raw`
       ___
      (   )
       | |
    ___| |___
   |_________|
   |#OVERDUE#|
`) },
    nightjarred: { cat: 'keepsakes', art: A(String.raw`
      _____
     (_____)
    /  *  . \
   |  .   *  |
   | *  .    |
   |    .  * |
    \_______/
`) },
    foundersclogs: { cat: 'gear', art: A(String.raw`
    ___      ___
   |   \____|   \___
   |_______)|______)
   =======  =======
`) },
    smallhat: { cat: 'gear', art: A(String.raw`
      ___
     /(o)\
   _/_____\_
     ' - '
`) },
    colliersbellows: { cat: 'gear', art: A(String.raw`
     ____
    /    \
   | ~<=  |
    \____/
      )(
      ||
      \/
`) },
    bentspoon: { cat: 'carried', art: A(String.raw`
      .--.
     (    )
      '--'\
           |
       ___/
      '
`) },
    candletin: { cat: 'carried', art: A(String.raw`
     ____________
    /__________ /|
    | iiiiiiiii| |
    |__________|/
`) },
    barblesshook: { cat: 'carried', art: A(String.raw`
          o
          |
          |
     .    |
      '--'
`) },
    luckyknot: { cat: 'carried', art: A(String.raw`
       .-. .-.
    ~~( o X o )~~
       '-' '-'
`) },
    nightbun: { cat: 'food', art: A(String.raw`
         i
      .--^--.
     (  ~ ~  )
      '-----'
`) },
    smokedfish: { cat: 'food', art: A(String.raw`
       ~  ~
         ~
    .-""""""-.  /|
   <  ////// ><  |
    '-......-'  \|
`) },
    glowbobber: { cat: 'carried', art: A(String.raw`
        *
       (o)
       / \
      |___|
      |   |
       \_/
        |
`) },
    keepnet: { cat: 'carried', art: A(String.raw`
      ||
   .--||--.
   |##||##|
   |##><##|
   |######|
   |##><##|
    '----'
`) },
    luckyfloat: { cat: 'carried', art: A(String.raw`
        |
       .-.
      (   )
      |---|
      (___)
        |
        '
`) },
    smellingsalts: { cat: 'food', art: A(String.raw`
       _[]_
      (    )
      /    \
     | :::: |
     | :::: |
      \____/
`) },
    fellingaxe: { cat: 'gear', art: A(String.raw`
     ____
    /    \__
   |      __|=========
    \____/
`) },
    // ---- King agent (docs/wiki/51-bosses-economy.md 1.5, js/content/mine.js) ----
    ironstone: { cat: 'keepsakes', art: A(String.raw`
       ______
     _/ .  ' \_
    / '  .  .  \
   |  .   '  .  |
    \_ ' .  ._ /
      '------'
`) },
    kingsclaw: { cat: 'keepsakes', art: A(String.raw`
          __
         /  )
        /  /
       /  /
     _/  /
    (___/
`) },
    mattock: { cat: 'gear', art: A(String.raw`
   ______________
  (______  ______)
         ||
         ||
         ||
         ||
         ||
`) },
    // ---- village agent, items v2 step 2 (docs/wiki/33-items-v2.md section 8; js/content/village.js, js/scenes/attic.js) ----
    buckler: { cat: 'gear', art: A(String.raw`
      .------.
     /  .--.  \
    |  ( () )  |
     \  '--'  /
      '------'
`) },
    hobnails: { cat: 'gear', art: A(String.raw`
     __      __
    |  |    |  |
    |  |__  |  |__
    |_____) |_____)
     ' ' '   ' ' '
`) },
    burnlid: { cat: 'gear', art: A(String.raw`
     .--------.
    ( .------. )
    | ( (()) ) |
    ( '------' )
     '--------'
`) },
    funnel: { cat: 'gear', art: A(String.raw`
    ____________
    \          /
     \        /
      \      /
       \____/
        |  |
        |__|
`) },
    herbgloves: { cat: 'gear', art: A(String.raw`
    _ _ _     _ _ _
   | | | |_ _| | | |
   |  ,  /   \  ,  |
   | (  /     \  ) |
    \__/       \__/
`) },
    mirror: { cat: 'carried', art: A(String.raw`
      .----.
     / .--. \
    | |    | |
     \ '--' /
      '-..-'
        ||
        ||
`) },
    hourglass: { cat: 'carried', art: A(String.raw`
     ________
     \      /
      \    /
       )  (
      /    \
     /______\
    ~~~~~~~~~~
`) },
    handbell: { cat: 'gear', art: A(String.raw`
        __
       (  )
       |  |
      /    \
     /      \
    (________)
        ()
`) },
    tuningfork: { cat: 'carried', art: A(String.raw`
     |   |
     |   |
     |   |
      \_/
       |
       |
       o
`) },
    pinlid: { cat: 'gear', art: A(String.raw`
     .--------.
    ( . . . .  )
    ( . . . .  )
     '--------'
`) },
    mothlid: { cat: 'gear', art: A(String.raw`
     .--------.
    (  \ /\ /  )
    (   (oo)   )
     '--------'
`) },
    // ---- meadow + lake + bell agent, items v2 step 2 (docs/wiki/33-items-v2.md section 8; js/content/meadow.js, lake.js, bell.js) ----
    // (the same agent switched fieldgloves, lampfish, fishgloves and skimstone above to 'carried': they are permanent now)
    strawcoat: { cat: 'gear', art: A(String.raw`
     _.-'''''-._
    / ,'|   |', \
   |_/  |' '|  \_|
     |  |' '|  |
     | ,|' '|, |
     |/v|v v|v\|
`) },
    signet: { cat: 'gear', art: A(String.raw`
       .----.
      ( [##] )
     .-'----'-.
    /          \
    \          /
     '-.____.-'
`) },
    scarecrow: { cat: 'carried', art: A(String.raw`
         ^
       (o o)
    ---+-+-+---
       |###|
       |   |
       |   |
      /     \
`) },
    flare: { cat: 'carried', art: A(String.raw`
       \ | /
        \|/
       .-'-.
       |FLR|
       |   |
       |   |
       '---'
`) },
    anglerlure: { cat: 'gear', art: A(String.raw`
          __
     ()--'  '--.
                \
                 \
                  \
                   \
`) },
    drownedring: { cat: 'gear', art: A(String.raw`
      .-~~~~-.
     / .----. \
    | |      | |
     \ '----' /
      '-~~~~-'
`) },
    // ---- well + forest agent, items v2 step 2 (docs/wiki/33-items-v2.md section 8; js/content/well.js, forest.js, hollow.js) ----
    potlid: { cat: 'gear', art: A(String.raw`
          _
        _(_)_
     .-'     '-.
    (___________)
`) },
    hazelwand: { cat: 'gear', art: A(String.raw`
              \ /
               Y
              /
             /
            /
           /
`) },
    vaultpole: { cat: 'carried', art: A(String.raw`
                    /
                  /
                /
              /
            /
          /
   ABE  /
`) },
    // ---- hills + mine + summit agent, items v2 step 2 (docs/wiki/33-items-v2.md section 8; js/content/hills.js, mine.js, summit.js) ----
    // (the same agent switched hagstone above to 'carried': it is the `look` verb item now)
    weathercock: { cat: 'carried', art: A(String.raw`
         ___
     .-'' > )
    (  ===  /__
     '-.__.'  /
        ||
     ---++---
        ||
`) },
    whiteheather: { cat: 'carried', art: A(String.raw`
      * o *
     o * o *
      * o *
       \|/
        |
       /|
`) },
    coilspring: { cat: 'carried', art: A(String.raw`
     .--------.
    (__________)
    (__________)
    (__________)
    (__________)
     '--------'
`) },
    iceaxe: { cat: 'carried', art: A(String.raw`
    ___
   (   '--.____
    '--.  |
        | |
        | |
        |_|
        (o)
`) },
  };

  const CAT_IDS = new Set(G.ITEM_CATS.map(c => c.id));
  const isFixture = (id) => id.startsWith('_t_') || id.startsWith('pt-');

  G.itemMeta = META;
  // An item may bring its own entry instead (`meta: { cat, art }` on its def), so a new area's files need no change here.
  const metaOf = (id) => META[id] || (G.data.items[id] && G.data.items[id].meta) || null;
  G.trimArt = A;
  // The item's category id, or undefined (only possible for exempt fixtures; boot validation covers the rest).
  G.itemCat = (id) => {
    const m = metaOf(id), d = G.data.items[id];
    if (m && m.cat) return m.cat;
    if (d && d.slot) return 'gear';
    if (d && G.isPermanent(d)) return 'carried';
    if (d && d.ingredient) return 'ingredients';
    return undefined;
  };
  G.itemArt = (id) => { const m = metaOf(id); return m && m.art ? A(m.art) : null; };

  // Problems with the table for the items registered right now (an empty list means all good).
  G.validateItemMeta = () => {
    const errs = [];
    for (const id of Object.keys(G.data.items)) {
      if (isFixture(id)) continue;
      const m = metaOf(id);
      if (!m) { errs.push(id + ' has no entry in js/content/item-meta.js (needs a category and art)'); continue; }
      const cat = G.itemCat(id);
      if (!cat) errs.push(id + ' has no category');
      else if (!CAT_IDS.has(cat)) errs.push(id + ' has unknown category "' + cat + '"');
      else if ((cat === 'carried') !== G.isPermanent(G.data.items[id])) errs.push(id + (cat === 'carried' ? ' is in "carried" but is not a permanent item (`key`, `passive` or `carried: true`)' : ' is a permanent item (`key`, `passive` or `carried: true`), so its category must be "carried"'));
      if (!m.art) { errs.push(id + ' has no art'); continue; }
      const lines = m.art.split('\n'), w = Math.max(...lines.map(l => l.length));
      if (lines.length > ART_MAX_H || w > ART_MAX_W) errs.push(id + ' art is ' + w + 'x' + lines.length + ', over ' + ART_MAX_W + 'x' + ART_MAX_H);
    }
    return errs;
  };
  // Errors thrown inside G.emit listeners are only logged, so the throw happens from a timer as an
  // uncaught error (a page error in playtests), the same way js/content/cauldron.js reports.
  G.on('boot', () => {
    const errs = G.validateItemMeta();
    if (errs.length) setTimeout(() => { throw new Error('[items] ' + errs.join('; ')); });
  });
})();
