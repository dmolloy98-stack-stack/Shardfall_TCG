# Code map

How Shardfall's files fit together. For *why* they are built this way, see
[how-it-was-built.md](how-it-was-built.md). Update this page when files are added, split or renamed.
It doesn't need updating for ordinary changes inside a file. For a one-line summary of
every file, see the file table in the [README](../README.md).

## The big picture

All the rules and the whole game state live in `js/engine.js` and the `js/rules-*.js` files beside it. The state is a single object
called `S`: hands, board, health, mana, whose turn it is. The engine never draws anything.
Moves come in from three places, card data comes in from the tables, and the result goes out
to the screen.

```mermaid
flowchart LR
  csv["Card tables<br/>data/*.csv"] -->|read once at start| data["Loader<br/>js/data.js"]
  data -->|Effect column| fx_text["Card abilities<br/>js/effects.js"]
  data -->|DATA| engine
  fx_text -->|abilities, auras, special rules, counters| engine

  you["You<br/>js/ui.js · act()"] -->|play a card, attack, block| engine
  ai["The computer<br/>js/ai.js · aiStep()"] -->|plans ahead, picks a move| engine
  tut["The tutorial<br/>js/tutorial.js"] -->|blocks wrong moves| engine

  engine[["The rules<br/>js/engine.js<br/>S = the whole game"]]

  engine -->|reads S| render["Board drawing<br/>js/board.js · render()"]
  engine -->|"emit('damage', …)"| fx["Effects<br/>js/fx.js"]
  render -->|after each redraw| motion["Cards that travel<br/>js/motion.js"]
  render --> screen(["The screen<br/>1440×1000 board, scaled to fit"])
  fx --> screen
  motion --> screen
```

The rules are split by job: `js/engine.js` (the core: the state `S`, the front door for moves,
stats, skills, entering the field, the counter window), `js/rules-combat.js` (damage, death,
attacking and blocking), `js/rules-turns.js` (players, decks, starting a match, turns and phases),
`js/rules-play.js` (costs, playing a card, targets and choices), `js/rules-champions.js` (one entry
per champion), `js/rules-events.js` (the mini shard falls), `js/rules-shard.js` (the big shard) and
`js/rules-infest.js` (Infest, Drain and the Milktooths that sit on the enemy's side).
Tests and tools load them all through `tools/rules-code.js`, which reads the list from
`GAME_SCRIPTS`, so a new rules file needs no change in the tools. The core never names a champion: it asks the player's
champion whether it does something at this moment (`champHook()`).

Because the engine never draws, the computer can copy `S`, try a move on the copy
(`simulate()`), and throw the copy away. It does this to plan a whole turn: it tries its best
few plays, then the best few follow-ups to each, and takes the first step of the best line.
Undo works the same way: `act()` saves a copy of `S` before every move.

Kept in the player's browser: settings and hints (`js/help.js`), custom decks
(`js/decks.js`), campaign progress (`js/campaign.js`), and mastery, card stories and trophies (`js/progress.js`). Every saved item is listed in
`SAVE_KEYS` in `js/saves.js`, which also holds the save version (`SAVE_VERSION`, with an upgrade
step per version in `SAVE_UPGRADES`) and the save code (`exportSave()`, `importSave()`; the window
is `showSaveCode()` in `js/panels.js`).

## Moves: one front door, written down

Every move, from you, the computer or the tutorial's Trainer, goes through one front door,
`move(name, …)` in `js/engine.js` (the list of names is `MOVES`). Each accepted move is written
down in `S.moves` as a short note, for example `[0, "play", 41]` (player 1 plays the card with
uid 41). `S.setup` holds how the match began: the seed, both deck lists, and the campaign
champion if there is one. Setup and notes together replay the match exactly (`replayMatch()`),
which is what Play a Friend will send between browsers (plan: `docs/online-play.md`).

```mermaid
flowchart LR
  you["You<br/>ui.js · act()"] --> door
  ai["The computer<br/>ai.js"] --> door
  tut["Tutorial Trainer<br/>tutorial.js"] --> door
  friend["A friend (later)"] -.-> door
  door{{"move(name, …)<br/>engine.js"}} --> rules[["The rules<br/>playCard, declareAttack, chooseBlocks, …"]]
  door -->|accepted| notes[("S.moves<br/>+ S.setup")]
  notes --> replay["replayMatch()<br/>tests, bug reports"]
```

Rules for keeping replays exact:
- Real moves go through `move()`. The computer's look-ahead calls the rules directly on a copy,
  which is never written down.
- Nothing outside a move may change `S` (the campaign's champion-in-hand start is
  `campaignChampion()` in the engine for this reason). The tutorial rigs its hands, so lessons
  are marked `S.setup.scripted` and are not replayed.
- The computer's surprise choices use its own dice (`aiRand()` in `js/ai.js`), never the match's.
- A rule must not change the game and then report "refused" (return false).
- Tests: every automatic game in `tools/selftest.js` is replayed from its notes, and
  `tools/replay-test.js` replays recorded matches (`tools/recorded-matches.json`).

## When you play a card

Every move takes the same route, whether it's a card, an attack or an area. Characters and
spells have one extra stop: the other player may counter them.

```mermaid
flowchart LR
  a["1. You drag a card<br/>ui.js"] --> b["2. Save a copy for Undo<br/>ui.js · act()"]
  b --> c[["3. Check mana, pay for it<br/>rules-play.js"]]
  c --> k[["4. Other side may counter<br/>engine.js · offerCounter()"]]
  k --> d["5. Its ability runs<br/>effects.js"]
  d --> e["6. Hits shake, numbers pop<br/>fx.js"]
  e --> f["7. Board is redrawn<br/>board.js · render()"]
  f --> g["8. Computer's turn? It moves<br/>ai.js"]
  k -.->|countered: to the graveyard, nothing happens| f
  g -.->|back through the rules| c
```

Steps 3 and 4 are the only place the rules for playing a card live. If a card does the wrong
thing, the fix is in the rules files (`rules-play.js` for playing it) or the card's Effect text. If it looks wrong, the fix is in
`ui.js`, `fx.js` or `css/style.css`.

**The counter stop.** If the other player holds a counter spell that can stop the card and has
the unspent mana, the game pauses with a "Respond?" choice (`S.pending`, kind `choose`,
`resolve: "counter"`). A person answers in the modal in `panels.js`; the computer answers in
`aiResolveChoice()` in `ai.js`. A spell with a target asks for its target first, then opens the
window. The computer's look-ahead never opens the window, so it can't learn what you hold.

## How a card gets its behaviour

Cards are data. What a card does is the **Effect** column of `data/cards.csv`, written as
clauses separated by `;`. `js/effects.js` reads them once at start, checks them, and turns them
into hooks the engine runs. A mistake stops the game with a message naming the card.

| Clause | What it does | Example |
|---|---|---|
| `play:` | When the spell is cast, the Signal character enters, or the ability is used | `play: damage target 3` |
| `enter:` `endTurn:` `attack:` `hurt:` … | When that happens to the card | `endTurn: levelUp self 1` |
| `cost:` | Changes the mana cost | `cost: reduce 1` |
| `aura:` | A lasting bonus while the character or **area** is on the field | `aura: buff allies.Monkey 1 0` |
| `grants:` | Equipment gives its holder a skill | `grants: Swift` |
| `rule:` | Switches on a special engine rule (champions mostly) | `rule: redirect` |
| `counter:` | Makes the card a counter spell | `counter: character spell` |

The engine asks `cardRule(card, "redirect")` and never looks at a card's name, so a card can be
renamed freely and a new card can reuse a rule. Every rule is listed in `RULE_WORDS` in
`js/effects.js` and in `data/README.md`. Oddball one-off abilities are `script` entries in the
same file. `js/data.js` also checks the card table itself for unknown skills, rarities, types
and factions.

## How the screens connect

```mermaid
flowchart LR
  intro["Intro<br/>intro.js"] --> menu[["Main menu<br/>menu.js · storm.js"]]
  menu -->|Quick Match, Two Players, My Decks| pick["Pick decks and opponent<br/>menu.js"]
  pick -->|Create your own / Edit| builder["Deck builder<br/>decks.js"]
  pick -->|starter or saved deck| match(["The match<br/>engine + ui + fx"])
  menu -->|Campaign door| campaign["Campaign star map<br/>campaign.js · star-map.js"] --> trail["A world's trail<br/>trail-map.js · trails.js"] --> match
  campaign -->|a world with no trail yet| match
  campaign -->|Change deck| pick
  menu --> tutorial["Tutorial<br/>tutorial.js"] --> match
  menu --> guide["How to play<br/>help.js · guide.js"]
  menu --> almanac["Almanac<br/>menu.js"]
  menu --> settings["Settings<br/>panels.js · help.js"]
```

The campaign and the tutorial are wrappers around a normal match. They pick the decks and add
their own story or coaching, then hand over to the same engine.

## Where to change things

| To change… | Go to |
|---|---|
| Card stats, costs, abilities, deck lists, rule numbers | `data/*.csv` (or the card and deck builder sheet) |
| A new column in a table | `js/data.js` (one reader per table; columns are found by their header name) |
| A new kind of card ability | `js/effects.js` |
| A card's fracture, tribes or classes | the Fracture, Tribes and Classes columns of `data/cards.csv`; a bonus for a whole tribe or class is written like `allies.Student` in the Effect column |
| A tribe family (none in use; Undead is now a fracture) | a `tribe_family_<Name>` row in `data/game_rules.csv`; `TRIBE_FAMILIES`, `hasTribe` and `tribesOf` in `js/engine.js`. Rules that name a kind of card (`rule: shepherd Undead`, `rule: sacrifice Monkey`) check it with `isKind` (fracture, then tribe, then class) |
| The badges for tribes and classes, and the worlds' emblems | `TAG_ART` and `EMBLEM_ART` in `js/art-badges.js`; put together by `tagBadge()` and `medal()` in `js/cards.js` |
| A champion's figure (end screen, campaign map, menu, deck tiles, speech bubbles) | `FIGURES` in `js/art-figures.js`, one drawing in three moods; `figureHTML(id, mood)` shows one |
| The win, lose and draw screens | `endScreenHTML()` in `js/end-screen.js`; its words come from `js/progress.js` and `js/campaign.js` |
| Pictures of the menu doors, campaign story windows, trophies, home shards, windows that explain something, app icon | `js/art-menu.js` (the icon: then run `tools/make-icon.js`) |
| What shows when the game's link is shared | the `og:` lines at the top of `index.html`; the picture is `assets/share.jpg`, drawn by `tools/make-icon.js` |
| A small sign in the game's words (⚔ ♥ 🏆 🔒 💡 📜 ☠ 🛡 ★ ✓) | type it in `data/ui_text.csv`; `inkText()` in `js/art-pieces.js` swaps it for its picture (`INK_SIGNS`) |
| How windows, tiles, tabs and chips look | "ink panels" at the end of `css/style.css`: a kind of panel sets only `--face`, `--rim` and `--rim-w` |
| A champion that bends a core rule | its `rule:` clause in the Effect column; the rule itself is in the rules files (`js/rules-combat.js`, `js/rules-play.js` and others; list: `RULE_WORDS` in `js/effects.js`) |
| A skill's symbol | its recipe in `SKILL_ART`, by SkillID, in `js/art-pieces.js`; every place a skill symbol shows calls `skillIconHTML()` there, or `skillPic()` (`js/dom.js`) inside a sentence. A skill with no recipe shows its IconKey character |
| The Peek skill (look at the top of your deck as it enters: keep it on top or put it on the bottom) | `triggerPeek()` in `js/engine.js`; `CHOICES.peek` in `js/rules-play.js`; the computer's answer `AI_CHOICES.peek` in `js/ai.js` |
| An area's bonus, or a skill an area grants | the area's `aura:` clause in the Effect column |
| A counter spell | its `counter:` clause in the Effect column; the window is `offerCounter()` in `js/engine.js` |
| How the game plays: turns, phases, combat, winning | turns and phases `js/rules-turns.js`; attacking (`declareAttack`), blocking (`chooseBlocks`), fights (`resolveAttacker`, `fight`, `shareBlow`; one at a time on a screen: `fightStep`, paced by `paceFights()` in `js/battle.js`), damage and winning `js/rules-combat.js`; playing cards and choices `js/rules-play.js`; the core `js/engine.js` |
| How smart the computer is, or how each world's deck plays | `js/ai.js` (`PLAN_DEPTH`; attacks `aiPlanAttack()`, blocks `aiChooseBlocks()`, danger of a counter-attack `threatAgainst()`); each world's style is `data/ai_styles.csv` |
| What a champion says, or how the computer plays it | `js/champions.js` (`CHAMPIONS`, keyed by the champion card's CardID); the speech bubbles are in `js/campaign.js` |
| Layout, phone layout | `js/layout.js` (where everything sits, `L`; the phone table, `phoneLayout()`; fitting the screen, `fitStage()`); `js/ui.js` (the screen state `U`, screens); what is drawn on the table is `js/board.js` (special pieces: `js/board-marks.js`), taps and drags `js/input.js`; picking attackers and blockers before they are sent, and their badges, `js/battle.js` |
| A card's picture | its recipe in `js/art-<world>.js` (`js/art-champions.js` for champions), the kit in `js/art-kit.js`, the movements in `css/style.css` ("card pictures"); how to: `docs/line-art.md` |
| How a card looks (frames, badges, name fitting) | `cardHTML()` and the rest of `js/cards.js` |
| Pop-up windows: card details, game menu, choices, full log, Settings | `js/panels.js` (`openModal()`, `showDetail()`, `showSettings()`) |
| Deaths, hits and other table reactions to game events | `js/table-effects.js` (`DEATHS`; which one a world uses is its Death column in `data/factions.csv`) |
| The pop-up table: who stands up and who lies down (`popStands`, `POP_ROOM`), the two rows of a crowd (`popSpot`, asked through `charSpot()` in `js/layout.js`), the scenery's places | `js/popup.js`; the looks are "the pop-up table" at the end of `css/style.css`. A character's picture is taken apart by `artPart()` and `figureImage()` in `js/art-kit.js` at its `// figure` line |
| How a world or a champion attacks on the pop-up table | `WORLD_MOVES`, `CHAMPION_MOVES` in `js/popup-attacks.js`; the names that float up are the `attack_…` rows of `data/ui_text.csv`; Cairn's tentacle is drawn frame by frame in `popTentacle()`; what they throw is `POP_THINGS`, and the standing scenery `POP_SCENERY`, in `js/art-popup.js`. A swarm's shared charge is `popRush()` in `js/battle.js` |
| Fight suspense: the block reveal, the pause before a fight that matters (standoff, match point), health counting down, "on the brink" cracks, bracing for a big attack | `js/suspense.js` (`SUSPENSE` holds the timings). `paceFights()` in `js/battle.js` asks `fightBeat()` before each fight and waits that long (a tap skips it); `js/board.js` asks `brinkOf()`; `cardHTML()` in `js/cards.js` adds back `drainHold()` until a blow lands. Looks only: no rules |
| The main menu, deck choice or Almanac | `js/menu.js` |
| The falling-shards menu background | `js/storm.js` |
| Animations and feedback | `js/fx.js` and `css/style.css`; the words that float up from a character are `float_…` rows in `data/ui_text.csv`, their colours `FLOATS` in `js/table-effects.js` |
| Cards moving between deck, hand, table and graveyard; health counting | `js/motion.js` (`motionAfterRender()`, called at the end of `render()`) |
| Where things sit on the table, and card sizes | `L` (`DESK`, `SMALL` or `phoneLayout()`), `FIELD_W`, `BACK_W`, `charX()`, `handPos()`, `plateCenter()` in `js/layout.js` |
| Spots that light up while you drag a card | `setPlacing()` in `js/input.js` (stage classes `placing-…` in `css/style.css`) |
| Health bar and big hits (white chunk, red screen edges, fresh cracks) | `hpBarHTML()`, `bigHit()`, `BIG_HIT` in `js/board.js`; the chunk drains in `js/motion.js` |
| The computer aims before it acts | `aiDecide()` in `js/ai.js` picks the move without making it (`aiStep()` is decide-and-do); `scheduleAI()` in `js/ui.js` shows `aiAim()` (`js/fx.js`) first |
| Heavy attacks wind up, bonuses add up, LETHAL, the killing blow | `windUp()`, `attackParts()`, `finale()` in `js/fx.js`; `fightPreview()` (lethal) in `js/previews.js`; the end screen's numbers and badges in `js/progress.js` |
| A champion levels up, a new Boss Level phase, the big shard falls or is claimed | `bigMoment()` in `js/moments.js` (they queue, and wait for a banner to finish); the words are the `moment_` rows of `data/ui_text.csv`, the poses `win` and `lift` in `js/art-figures.js` |
| What plays before a match (the two worlds crash together, both champions land) | `js/match-intro.js`; `startGame()` in `js/ui.js` sets `U.intro`, and while it is set the match holds (Shard Sift, the computer, the automatic draw, "Your turn"). `startGame({ intro: false })` leaves it out, for the check tools. The words are the `match_intro_` rows of `data/ui_text.csv`; test: the "match intro" screen tests |
| What plays when you send cards back with Shard Sift (the sky swallows them and spits out shards) | `js/sift-show.js`, started by Done in the window (`chooseClick()` in `js/panels.js`). The sift is already done when it starts; `U.sift` is set while it plays. The words are the `sift_show_` rows of `data/ui_text.csv`; tests: the "Shard Sift" screen tests |
| What every show over the whole screen shares (skipping, loose shards), and what waits for one | `js/shows.js`; `matchHolds()` in `js/ui.js` |
| Spell previews on targets, end-of-turn hourglass, cards reacting to deaths | `targetPreview()`, `eotBadge()` in `js/previews.js`; `reactToDeath()` in `js/fx.js` |
| Two players on one device: the pass-the-device screen (between turns, before and after blocking, a question on the other player's turn) | `checkHandOver()`, `curtainKind()`, `curtainHTML()` and `takeDevice()` in `js/board.js`; who holds the device is `U.seat`, and `viewIdx()` in `js/ui.js` shows their side; the words are the `curtain_…` rows in `data/ui_text.csv`; test: the "two players" screen tests |
| Who wins: 0 health, both at once (a draw), an empty deck | `checkHealthWin()` and `deckOut()` in `js/rules-combat.js`; damage to everything at once (`damageEverything()` in `js/engine.js`) hits both players before checking, so both falling is a draw; test: `tools/combat-test.js` |
| Draw and skip by themselves, ask before passing early, keyboard shortcuts | `autoFlow()` and `passTurn()` in `js/ui.js`, the `keydown` handler in `js/input.js`; both settings are in Settings |
| Champions speaking in every match against the computer, the end-screen line, deck mastery titles | `championSay()`, `speakerName()`, `recallHTML()`, `MASTERY_TITLES` and `masteryHTML()` in `js/progress.js` (titles: `data/mastery.csv`); the lines are in `js/champions.js` |
| Turn history (icons along the top of the battle log) | `histAdd()`, `histHTML()`, `showHist()` in `js/board.js` |
| A deck's record and average cost | `deckRecord()` in `js/progress.js` (saved with mastery); shown by `masteryLine()` and the deck builder (`js/decks.js`) |
| Card stories (unlock on first play), the end screen's "new stories" line, the Almanac count | `loreHTML()`, `newLoreHTML()`, `loreCount()` in `js/progress.js`; the text is the Description column of `data/cards.csv` |
| Trophies and the Trophy case | names, words and goal numbers in `data/trophies.csv`; what each checks, `earnTrophy()` and `showTrophies()` in `js/progress.js`; the Trophies button is on the start menu |
| Campaign story cards (scene and the champion's words) | each champion's `campaign` entry in `js/champions.js` (`CAMPAIGN` is built from them) |
| Drawing the board quickly (only changed pieces are replaced; table characters are patched in place by `morphInto()`) | `renderRegions()` and `patchChildren()` in `js/ui.js`; `render()` (`js/board.js`) marks regions with `RG(name)` |
| Dozing (all looping effects pause after 20 seconds with nothing happening) | `wake()` and `DOZE_MS` in `js/ui.js`; `html.doze` in `css/style.css` |
| Heavy effects on/off (the always-on looping effects) | `U.heavyFx` and `applyHeavyFx()` in `js/ui.js` (Settings); the `html.light-fx` rules at the end of `css/style.css`; `js/storm.js` holds still |
| Battle log panel, computer speed | `logPanelHTML()`, `showLog()` in `js/board.js`, `AI_SPEEDS` in `js/ui.js`; both are in Settings |
| Colours and sizes | `css/style.css`; the boards are `css/skins.css` (loaded right after it) |
| Deck codes (a deck as one line of text, to share) | `deckCode()`, `readDeckCode()` and the window `showDeckCode()` in `js/decks.js`; its buttons are `data-dc` in the window's click handler in `js/panels.js`; words are the `deckcode_…` rows in `data/ui_text.csv` |
| Where the table's fixed buttons sit (Menu, phase, Pass turn, the other hand) | `L` in `js/layout.js` (with `boxStyle()` in `js/ui.js`), used by `render()` in `js/board.js` |
| The screen state `U` (everything the screen remembers) | declared in full, with notes, in `js/ui.js` |
| A new menu button | `index.html`, then one line in `MENU_BUTTONS` in `js/menu.js` (the menu has one click handler) |
| A new kind of match (a shake-up mode, Play a Friend) | one row in `MATCH_TYPES` in `js/ui.js` (pass-the-device screen, counts toward progress, champion speech, tutorial-run), read through `matchRule()` |
| Who controls each player (the person here, the computer, a friend far away) | `seatControl()`, `isHere()` and `viewIdx()` in `js/ui.js`; ask `isHere(p)`, never "is it not the computer?" |
| A new world's look | the SymbolKey, Entrance and Death columns of `data/factions.csv` (only a brand-new symbol, entrance or death needs code: `EMBLEM_ART` in `js/art-badges.js`, `.enter-…` in `css/style.css`, `DEATHS` in `js/table-effects.js`) |
| Tokens (cards made during play, like Master Rat's Turtles) | `data/tokens.csv` (same columns as `data/cards.csv`) |
| Intro wording | `js/intro.js` (`INTRO_PANELS`) |
| Intro pictures | `INTRO_ART` in `js/art-intro.js`; how they enter and move: "intro" in `css/style.css` |
| Tutorial steps | `js/tutorial-steps.js` (`TUT_STEPS`); the Trainer and coach box are `js/tutorial.js` |
| Campaign order and story | each champion's `campaign` entry in `js/champions.js`: `stage`, which champions it `needs` beaten first, and its words; the campaign screens are `js/campaign.js` |
| The star map: where a world sits and its cracks | `place` and `map` in the same entry |
| A trail's stops, words, small fights and prizes | `TRAILS` and `REWARDS` in `js/trails.js`. A small fight is `newGame({ villager: { card, health, deck } })` (`campaignVillager()` in `js/rules-turns.js`) |
| A trail's screen, and what opens when | `js/trail-map.js` (`showTrail()`, `trailOpen()`, `openTrailStop()`); how it looks is `TRAIL_LANDS`, `TRAIL_SCENES` and `CARD_BACKS` in `js/art-trails.js` |
| The star map: how the worlds look | `js/art-worlds.js` (`WORLD_COLORS`, `WORLD_HALVES`, one row for each fracture) |
| The star map: the smoke, the mending, the ending and their timing | `js/star-map.js` (`STAR_TIMES`, `stepMend()`, `stepEnd()`); which worlds still have to be shown mending is `showCampaign()` in `js/campaign.js` |
| Deck-building rules | `js/decks.js` and `data/game_rules.csv` |
| Hint wording and settings | `js/help.js` |
| The Protected skill (half damage to its player; the old 3+ characters rule is off, 0) or Pierce | `protected_min_characters` in `data/game_rules.csv`; `isProtected()` and `dealDamageToPlayer()` in `js/rules-combat.js`; the plate line `protLine()` in `js/board.js`; the shard shell on the health gem (`WARD`, `wardHTML()`, `wardHit()`, `wardBreak()`) and the rune ring on Protected cards (`RUNES`, `runeRingHTML()`, `.rune-ring`) in `js/board-marks.js`; their look in `css/style.css`; the Almanac box `protectedRuleHTML()` in `js/menu.js` |
| A "choose a card" window (pick from the graveyard, discard and draw, Soul Shepard, The Man Ape, a counter spell…) | what each kind does is its entry in `CHOICES` in `js/rules-play.js`; the computer's answer is `AI_CHOICES` in `js/ai.js` (kinds without one take the most expensive cards); the window is `showChoose()` in `js/panels.js`; `tools/cards-test.js` checks every kind has an entry |
| A champion's ability or when it levels up | the words and the goal number in `data/champion_abilities.csv`; what each does is its entry in `CHAMPION_RULES` in `js/rules-champions.js` (one entry per champion; the top of that file lists the moments an entry can use, and the engine asks for them with `champHook()`); the line under the player's name is `champLine()` in `js/board.js`, with the text from each entry's `status` or `count` |
| How much health a player starts with | StartingHealth in `data/champion_abilities.csv` (each champion's own), or `starting_player_health` in `data/game_rules.csv` for a deck with no champion; `startingHealthOf()` in `js/rules-champions.js` |
| A champion's signature card, or the rule that ties it to the champion | SignatureCard in `data/champion_abilities.csv` names the card; `linkSignatures()` in `js/data.js` marks it (`card.signatureOf`) and `strayCards()` finds one without its champion; the deck builder's side is `strayText()`, `addCard()` and `deckProblem()` in `js/decks.js`; the Almanac's is in `championsHTML()` (`js/menu.js`) and the card window's in `showDetail()` (`js/panels.js`) |
| What makes up for going second | `second_player_extra_cards` and `mana_token` in `data/game_rules.csv`; the skipped draw is in `newGame()` in `js/rules-turns.js` |
| Paying mana for an extra card | `pay_draw_cost` in `data/game_rules.csv` (0 turns it off); the rule is `canPayDraw()` and `payDraw()` in `js/rules-turns.js`; when the computer does it is `aiPaysToDraw()` in `js/ai.js`; the button is `payDrawHTML()` in `js/board.js` (a phone's copy: `renderControls()`, `js/help.js`) |
| A home shard (how maximum mana grows), or a new one | a row of `data/home_shards.csv`; what the numbers do is `growMana()` in `js/rules-turns.js`; picking one is `#shard-list` in `renderSetup()` (`js/menu.js`), remembered for each deck by `homeShardFor()` and `setHomeShard()` (`js/decks.js`); its name by the mana is `manaHTML()` (`js/board.js`), and the turn banner is in `js/table-effects.js` |
| The Almanac's Champions tab (the full explanation and pictures of each ability) | each champion's `guide` entry in `js/champions.js`, drawn by `championsHTML()` in `js/menu.js`; keep its notes and numbers in step with the rules in `js/rules-champions.js` |
| Runt (can't attack, block or grow) | `isRunt`, `runtMax` and `trimRunt` in `js/engine.js`; any card gets it by having Runt in its Skills in `data/cards.csv` |
| Infest, Drain or the Milktooths | `js/rules-infest.js` (`infest`, `bite`, `drainFor`, `devour`, `squash`); the price of a squash is `squash_cost` in `data/game_rules.csv`; the Squash button is `squashButton()` in `js/board.js`; what the computer thinks a Milktooth is worth is `PEST_WORTH` and `NEST_WORTH` in `js/ai.js`; pictures in `js/art-scree.js` |
| The big shard fall (round 8, once a match) | the numbers in `data/game_rules.csv` (`shard_round`, `shard_health`, `shard_draw`, `shard_draw_no_champion`, `shard_world_attack`); the rules are `js/rules-shard.js` (`shardFall`, `hitShard`, `claimShard`, and `tableOwner()` and `worldBonus()`: the breaker's world has the table; each champion's bonus is the `shard` and `shardText` of its entry in `js/rules-champions.js`; an attacker sent at it is declared with `at: "shard"`, and can be blocked); the computer's interest in it is `SHARD_CHIP` in `js/ai.js`; the crystal, the cracked table and the info window are `shardHTML()`, `shardGroundHTML()` (its shadow and light), `scarHTML()` and `showShard()` in `js/board-marks.js`, where `shardLands()` and `worldTakesOver()` play its landing and its end; whose land each half shows is `landOf()` in `js/board.js`, styled at the end of `css/style.css`; test: `tools/shard-test.js` |
| A random event (a mini shard fall in rounds 4 and 12, two rounds long; off in normal play, only `newGame({ events: true })` has them, for a later shake-up mode) | names and descriptions in `data/events.csv`; what each does is `EVENT_ON_START` and `eventNow()` in `js/rules-events.js` (the top of the file says how to add one), with the cost and area-bonus effects in `costFromEffect` and `auraBonus` in `js/effects.js`; the warning card is `eventPill()` in `js/table-effects.js` |
| A champion's home on the board (the main board, Two Worlds) | its `near` and `far` recipes in `CHAMPION_LANDS`, or its world's in `WORLD_LANDS`, in `js/art-boards.js`; `setLands()` in `js/board.js` puts them on the stage; how to: `docs/line-art.md` |
| How the health shard, mana, the big shard, card backs, piles, the coin or the attack and health symbols are drawn | `js/art-pieces.js` (every crystal is one drawing, `#crystal` in `index.html`, coloured by `--c` in `css/style.css`); how to: `docs/line-art.md` |
| The other boards in Settings (Shattered Crystal, Stained Glass, Crystal Altar, Shattered Battlefield, War Map) | their `near` and `far` recipes in `SKIN_LANDS` in `js/art-skins.js`; the colours of the gap and the light, and a board's own lanes, are the `.skin-*` rules in `css/skins.css`; the list is `SKINS` in `js/board.js`, the one to start with is `startSkin()` in `js/ui.js` |
| What flies when a card is hit or destroyed (bananas, bones, petals, cubes…) | `WORLD_BITS` and `impactAt()` in `js/fx.js`; the pictures are the `bang-`, `bit-` and `spark-` pieces in `js/art-pieces.js` |
| The playable single-file copy | `tools/build-single.js` |
| The version on the menu and the What's new window | `data/whats_new.csv` (top row = the version); `showWhatsNew()` in `js/menu.js`; a row is added with each pull request (`pr-cycle` skill) |
| The "Something went wrong" window and its bug report | `showBugReport()` and `bugReport()` in `js/panels.js` (any uncaught error opens it once per visit); replay a report with `node tools/replay-report.js <file>` |
| Offline play and the home-screen app | `sw.js` (network first, the saved copy after 2 seconds or with no internet; it saves the files listed in `js/data.js` by itself) and `manifest.webmanifest`; registered at the top of `js/boot.js`, only on the real site. Raise `CACHE` in `sw.js` only to throw away every saved copy |
| Something new to save in the browser, or a change to how something is saved | add the key to `SAVE_KEYS` in `js/saves.js`; if old saves need changing, raise `SAVE_VERSION` and add a step to `SAVE_UPGRADES` (test: `tools/saves-test.js`) |
| A new kind of move (anything a player can do) | add it to `MOVES` in `js/engine.js` and send it with `move()`; see "Moves" above |
| Every card played at least once | `tools/cards-test.js` (its table: two plain characters, a Level Up character and an area on each side) |
| Recorded test matches | `tools/replay-test.js`; re-record (with the fingerprints) by `node tools/update-expected.js --write` when play is meant to change |
| Checking a rules or card change broke nothing | `node tools/test-all.js` (every test; GitHub runs it on each push), and `node tools/selftest.js . rand 1000` for a deeper look |
| Checking a screen change in a browser | `node tools/browser-check.js` (uses `tools/serve.js` to load the game from disk and `tools/readability.js` for the "can you read it?" check); the `browser-check` skill in `.claude/skills/` |
| Deck win rates, game length, comebacks, how often champions are played | `node tools/winrates.js` (plays `tools/selftest.js` games and sums them up); `--skill` adds a careful player against a careless one |
| Trying a balance change before making it | `node tools/balance-lab.js versions.json` (fresh matches, today's version beside each idea) |
| What happened when a person played | `docs/playtests.md`, the playtest log (`playtest-log` skill) |
| How smoothly the game runs | `node tools/speed-check.js` |
| Showing the owner look options | the `look-advisor` agent; `node tools/look-mockup.js <plan> <out>` shows versions on the real screen without changing the game; decisions go in `docs/look.md` |

## Size and shape

About 7,900 lines of JavaScript in 34 files (November 2026). Small page helpers (`$`, `byId`, `esc`, `tapConfirmed`) are `js/dom.js`, loaded before every screen file. The largest are `js/engine.js` at about
515, `js/effects.js` at about 490 and `js/board.js` at about 460 (the big
shard, the Protected shell and the rune ring are in `js/board-marks.js`; the fight and spell previews moved from `js/fx.js` to `js/previews.js`, and the tutorial's lessons to `js/tutorial-steps.js`, in Nov 2026) (the rules were split into seven files in Nov 2026; `js/ui.js`, also split, is about 350). The menu, the Almanac, the menu background and the
start-up code used to live in `ui.js`; they are now `menu.js`, `storm.js` and `boot.js`. In
November 2026 the card drawing (`cards.js`), the table effects (`table-effects.js`) and the pop-up
windows and Settings (`panels.js`) moved out of it too. The scripts
load in the order listed in `GAME_SCRIPTS` in `js/data.js`, with `boot.js` last.

An automatic tool, [Graphify](https://github.com/Graphify-Labs/graphify), found the same
structure (400 functions and 921 connections on 13 November). Its busiest functions were
`emit()`, `render()`, `log()`, `hasSkill()`, `playCard()` and `attack()`. A tool like that
becomes worth running regularly once the code is around 20,000 lines.
