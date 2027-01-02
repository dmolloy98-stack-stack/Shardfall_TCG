# Code map

How Shardfall's files fit together. For *why* they are built this way, see
[how-it-was-built.md](how-it-was-built.md). Update this page when files are added, split or renamed.
It doesn't need updating for ordinary changes inside a file. For a one-line summary of
every file, see [Every file](#every-file) at the end.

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
| A card's fracture or tribes | the Fracture and Tribes columns of `data/cards.csv`; a bonus for a whole tribe is written like `allies.Monkey` in the Effect column (`allies.Martial_Artist` for a two-word name) |
| A tribe family (none in use; Undead is now a fracture) | a `tribe_family_<Name>` row in `data/game_rules.csv`; `TRIBE_FAMILIES`, `hasTribe` and `tribesOf` in `js/engine.js`. Rules that name a kind of card (`rule: shepherd Undead`, `rule: sacrifice Monkey`) check it with `isKind` (fracture, then tribe) |
| The badges for tribes, and the worlds' emblems | `TAG_ART` and `EMBLEM_ART` in `js/art-badges.js`; put together by `tagBadge()` and `medal()` in `js/cards.js` |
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

In November 2026, when this section was written, the game was about 7,900 lines of JavaScript in 34 files; `docs/status.md` has
today's number of files. Small page helpers (`$`, `byId`, `esc`, `tapConfirmed`) are `js/dom.js`, loaded before every screen file. The largest are `js/engine.js` at about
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

## Every file

One line each. Add a row here when a file is added. The documents in `docs/` are listed in
[start-here.md](start-here.md), and the data tables in [`data/README.md`](../data/README.md).

| File | What it does |
|---|---|
| `index.html` | Page structure |
| `guide.html` | The illustrated How to play guide (also shown inside the game) |
| `guide/` | Pictures for the guide, made by `tools/guide-shots.js` |
| `css/style.css` | All styling and animations, except the board skins |
| `css/skins.css` | The board skins (Two Worlds, Shattered Crystal, Stained Glass, Crystal Altar, Shattered Battlefield, War Map); loaded right after `css/style.css` |
| `data/*.csv` | Cards, decks, skills and rules (see above) |
| `js/data.js` | Loads and checks the CSV files, then starts the game |
| `sw.js` | The offline helper: after one visit the browser keeps a copy of the game, so it starts with no internet and doesn't wait long on a slow connection. Its file list comes from `js/data.js` by itself |
| `manifest.webmanifest` | Lets a phone add Shardfall to its home screen as a full-screen app with the icon in `assets/icons/` |
| `js/saves.js` | Everything saved in the browser: the list of saved items, the save version and its upgrade steps, and the save code (Settings → Save code) that copies progress to another device. Loaded first |
| `js/rules-combat.js` | Damage, death and combat: picking attackers, blocking, fights, Protected, Swift, who wins |
| `js/rules-turns.js` | Players and decks, starting a match (`newGame`, the campaign champion), turns and phases |
| `js/rules-play.js` | Costs, playing a card, and the choices a card asks for (targets, pick-a-card windows) |
| `js/rules-champions.js` | Champion abilities: one entry per champion saying what it does at each moment (turn start, battle, fights, damage, the big shard). A new champion is a new entry |
| `js/rules-events.js` | The random events (mini shard falls): when they come and what each does |
| `js/rules-infest.js` | Infest, Drain and the Milktooths that sit on the enemy's side: biting, being eaten, being squashed |
| `js/rules-shard.js` | The big shard fall in round 8: attacking it, claiming it, and the breaker's world taking over the table |
| `js/engine.js` | The rules core: the game state, stats and skills (turns, combat and playing cards are the `rules-*.js` files). Every move comes in through one front door and is written down as a short note; with the match seed (shown in the game log) the notes replay a match exactly |
| `js/effects.js` | Reads each card's Effect from cards.csv, checks it, and runs it; also holds the few one-off card scripts |
| `js/ai.js` | Computer opponent: plans its Setup plays a few steps ahead, picks which characters attack and which block (trying each idea on a copy of the game), and plays each faction in its own style. `aiDecide()` says what it will do before doing it, so the screen can show it aiming |
| `js/art-kit.js` | Turns a card's picture recipe into line art (see `docs/line-art.md`) |
| `js/art-simple.js`, `js/art-wild.js`, `js/art-undead.js`, `js/art-mortal.js`, `js/art-cyber.js`, `js/art-unbound.js`, `js/art-scree.js`, `js/art-champions.js` | The card picture recipes: one file per world, plus Unbound, the Scree and the champions |
| `js/art-boards.js` | The champions' homes: the scenery of the Two Worlds board |
| `js/art-skins.js` | The scenery of the other boards in Settings |
| `js/art-intro.js` | The opening story's pictures |
| `js/art-figures.js` | The champions as little figures, ready, celebrating or taking a loss |
| `js/art-menu.js` | The menu's three doors, the campaign map's stops, the trophies, the home shards and the app icon |
| `js/art-trails.js` | The land of each trail, the signs on its stops, its scenes, and the card backs won there |
| `js/art-worlds.js` | The campaign's broken worlds and the great shard, in the pieces the star map moves |
| `js/art-badges.js` | The tribe badges and the worlds' emblems |
| `js/art-popup.js` | The pop-up table's standing scenery, and the things champions throw |
| `js/art-pieces.js` | The pieces on the table: crystals, the big shard, card backs, the piles, the coin, the skill symbols and other small pictures |
| `js/cards.js` | How a card is drawn: frames, badges, names |
| `js/dom.js` | Small page helpers every screen file uses (`$`, `byId`, `esc`, `tapConfirmed`), loaded before them |
| `js/layout.js` | Where every piece of the table sits (`L`): the full table and the bigger phone table, and fitting it to the screen |
| `js/ui.js` | The screen's core: its state, fast redraws, actions (Undo) and screens |
| `js/board.js` | Everything drawn on the table: players' plates, health, mana, the battle log, turn history and the hand |
| `js/board-marks.js` | Special pieces drawn on the table: the big shard and its cracks, the Protected shell on the health gem, the rune ring on Protected cards |
| `js/battle.js` | Attacking and blocking on screen: the attackers and blockers you have picked, until they are sent as one move, and their previews |
| `js/input.js` | Dragging cards from the hand, taps on the table, and keyboard shortcuts |
| `js/table-effects.js` | Deaths, hits and other reactions on the table |
| `js/suspense.js` | Fight suspense: blockers stepping in, the standoff before a fight, health counting down, cracks on characters one blow from dying, match point |
| `js/popup.js` | The pop-up table (Settings): characters standing up off their cards, who stands and who lies down in a crowd, the scenery's places |
| `js/popup-attacks.js` | How each world and each champion attacks on the pop-up table |
| `js/panels.js` | Pop-up windows and Settings |
| `js/menu.js` | The start menu: three doors (Campaign, Quick Match, Two Players) and the smaller buttons, then a step for picking your deck and the opponent's (or just looking after your decks); and the Almanac |
| `js/storm.js` | The falling-shards animation behind the main menu |
| `js/boot.js` | Starts the game once every script has loaded |
| `js/champions.js` | The champions: their one-line tags, their spoken lines (including reactions to the shard, near defeat, and the end-screen line that remembers the match) and how the computer plays each (plain data) |
| `js/tutorial.js` | The tutorial's machinery: the Trainer, coach box, spotlight and arrows |
| `js/tutorial-steps.js` | The tutorial's lessons, one entry per step |
| `js/help.js` | Beginner hints, the first-visit welcome, the in-game guide screen |
| `js/decks.js` | The deck builder, saved custom decks and its walkthrough |
| `js/intro.js` | The cold open before the main menu: its words, and playing it |
| `js/star-map.js` | Draws and moves the campaign's star map: the cracks and their smoke, a world being mended, and the ending |
| `js/trails.js` | The trails inside the worlds: every stop, its words, its small fight and its prize; and the looks won there |
| `js/trail-map.js` | The trail's screen: the side-on map, the champion walking it, and the windows at its stops |
| `js/campaign.js` | The campaign: one match against each faction's champion, with its story text, saved progress and the champions' speech bubbles (in normal matches too, as the champion of the computer's deck) |
| `js/progress.js` | Progress earned in matches: deck mastery points and titles, each deck's record, card stories, trophies, and the end screen's numbers and badges |
| `js/end-screen.js` | The win, lose and draw screens |
| `js/fx.js` | Game feel: aiming line, impacts sized small, medium or large (shake, hit-stop, rings), Swift blows landing before the reply, big entrances, skill spotlights, wind-ups and the final blow |
| `js/moments.js` | The big moments: a champion jumps into a band across the table when it levels up or its player claims the big shard |
| `js/shows.js` | What the shows over the whole screen share: skipping with a tap or a key, and the loose shards that fly about |
| `js/match-intro.js` | The match intro, "Worlds collide": both worlds crash together and both champions land, with their names, before every match. A tap skips it |
| `js/sift-show.js` | Shard Sift's show, "The hungry sky": the void drags up the cards you send away and spits out shards with your new cards inside. A tap skips it |
| `js/previews.js` | What an attack or spell would do, shown on its target before you commit, and the end-of-turn hint |
| `js/motion.js` | Cards that travel: drawn cards slide out of the deck, played cards fly from the hand to the table (the computer's from its hidden hand), cards drift into the graveyard, the hand closes up smoothly, a cast spell is shown in the middle of the table, and health counts down instead of jumping |
| `js/guide.js` | Fills the guide's rule numbers, skills, rarities and decks from the CSV files |
| `tools/test-all.js` | Runs every test below in one go and says whether all passed: `node tools/test-all.js`. GitHub runs it on every push and pull request (`.github/workflows/tests.yml`) |
| `tools/selftest.js` | Plays many automatic games and reports anything broken: `node tools/selftest.js . ai 4` and `node tools/selftest.js . rand 1000` (needs Node.js). Run it after changing rules or cards |
| `tools/cards-test.js` | Plays every card at least once on a prepared table, then lets the computer play a few turns, and reports any card that crashes, can't be played or breaks the table: `node tools/cards-test.js .` |
| `tools/restore.js` | Rebuilds the whole game from the Drive backups (a monthly snapshot plus the patches after it) and runs every test to prove it worked: `node tools/restore.js <empty folder> <snapshot> <patches…>` |
| `tools/a11y-check.js` | Accessibility check: runs axe on the main screens at desktop and phone size and tries the menu by keyboard; lists problems for players with poor eyesight, colour blindness, a screen reader or no mouse: `node tools/a11y-check.js` (needs `npm install --no-save --no-package-lock axe-core@4.10.2` once). GitHub runs it on every pull request |
| `tools/words-test.js` | Checks that every word the game asks for is in `data/ui_text.csv`: `node tools/words-test.js .` |
| `tools/sheet-check.js` | Compares the owner's card sheet (downloaded as .xlsx) with the game's card, deck, fracture and skill files and lists every difference in plain words: `node tools/sheet-check.js sheet.xlsx` (uses `tools/sheet-export.py`) |
| `tools/explain-effect.js` | Explains a card's Effect in plain English and checks the game can read it: `node tools/explain-effect.js primate`, or an Effect in quotes, or `--all` for every card |
| `tools/make-dashboard.js` | Builds the owner's dashboard page (pull requests not merged yet, with a Merge button; waiting on the owner; the inspiration panel with the deck ideas from `docs/todo.md`, the latest weekly inspiration run and a link to its log; open questions; still to do; recently finished; ideas; balance; skills; links) from the same facts as `docs/status.md`; published to claude.ai with every backup |
| `tools/make-status.js` | Writes `docs/status.md` from the project's files (`--winrates` measures balance again, `--check` says if it is stale, `--brief` is the start-of-session summary) |
| `tools/rules-code.js` | Used by the tests and tools: loads the game's data and rules files (the list comes from `GAME_SCRIPTS` in `js/data.js`); also the shared test kit and the prepared card table that `cards-test.js` and `card-equivalence.js` play every card on |
| `tools/card-equivalence.js` | "Same play" check: plays each card whose Effect changed (or named cards, or `--all`) on the same table in an older version and this one, and says whether it plays the same: `node tools/card-equivalence.js <older game folder>` |
| `tools/update-expected.js` | For a change meant to alter play: updates the play fingerprints, the number in CLAUDE.md and the recorded matches together (`--write`; without it, it only shows what would change) |
| `tools/replay-report.js` | Replays the match inside a player's bug report (the text from the game's "Something went wrong" window, saved to a file) and shows where it breaks: `node tools/replay-report.js report.txt` |
| `tools/saves-test.js` | Checks saving: every saved item is listed, old saves are upgraded, and a save code carries progress exactly: `node tools/saves-test.js .` |
| `tools/replay-test.js` | Replays a few recorded matches (`tools/recorded-matches.json`) and says which move first plays differently: `node tools/replay-test.js .`. When a change is meant to alter play, record them again with `--update` |
| `tools/data-test.js` | Reads the card data the way the game does and says in plain words what is wrong (an unknown skill, an Effect the game can't read, a deck breaking the deck rules): `node tools/data-test.js .` |
| `tools/kinds-test.js` | Checks the fracture and tribe rules and the cards built on them (Sensei, Speedrunner, hybrids, infection): `node tools/kinds-test.js .` |
| `tools/linked-test.js` | Checks the cards that set each other off (Simple Baker, Packet Sniffer...) and the bridge cards between two worlds, and that they can't loop forever: `node tools/linked-test.js .` |
| `tools/events-test.js` | Checks the random events: `node tools/events-test.js .` |
| `tools/trails-test.js` | Checks the campaign's trails: every card, picture and prize they name exists, and every stop can be opened and walked to: `node tools/trails-test.js .` |
| `tools/start-test.js` | Checks how a match starts and how mana grows: each champion's own health, the second player's extra card, and the home shards (their chance, and that they replay the same): `node tools/start-test.js .` |
| `tools/champions-test.js` | Checks the champion abilities: `node tools/champions-test.js .` |
| `tools/combat-test.js` | Checks attacking and blocking: tiring, Challenge pulls, Tower blocking two, gang blocks, Swift, Parry, Overwhelm, the shard and the computer's blocks: `node tools/combat-test.js .` |
| `tools/protected-test.js` | Checks the Protected rule and the Pierce and Protected skills: `node tools/protected-test.js .` |
| `tools/infest-test.js` | Checks the Scree: Infest, Drain, biting, squashing, Cairn eating Milktooths and Dinner Bell: `node tools/infest-test.js .` |
| `tools/shard-test.js` | Checks the big shard fall: when it lands, attacking it, who claims it and each champion's shard bonus: `node tools/shard-test.js .` |
| `tools/make-icon.js` | Turns the app icon's drawing (`APP_ICON` in `js/art-menu.js`) into the files in `assets/icons/`, and draws `assets/share.jpg`, the picture that shows with the game's link in a message: `node tools/make-icon.js` |
| `tools/screen-test.js` | Automatic screen tests: a test browser clicks and drags through the menu, Settings, the Almanac, a match, the campaign, the tutorial and the deck builder, at desktop and phone size: `node tools/screen-test.js`. GitHub runs it on every pull request |
| `tools/picture-test.js` | Picture comparison: photographs the same scenes from an older version and this one and flags any that look different, with before / after / difference pictures in a `report.html`: `node tools/picture-test.js <older game folder>`. GitHub runs it on every pull request against `main` |
| `tools/browser-check.js` | Opens the game in a test browser at desktop and phone size, plays a few rounds, saves screenshots and checks the text is readable: `node tools/browser-check.js <folder>` (needs Node.js and Playwright) |
| `tools/winrates.js` | Plays every starter deck against every other (the decks side by side, using every processor) and prints win rates, game length, comebacks, how often each champion's card is played, and cards mostly left in the hand: `node tools/winrates.js 50`. With `--skill` it also shows how much playing well matters. With `--check` it warns about a deck outside 40–60%; GitHub runs that on every pull request |
| `tools/balance-lab.js` | Tries versions of the cards, decks and champion health side by side on fresh matches, with two kinds of computer player, without changing the game: `node tools/balance-lab.js versions.json` |
| `tools/speed-budget.js` | Speed budget: measures an older version and this one side by side on a slowed processor (loading, starting a match, redrawing, the computer's turn, download size) and warns if this one is more than 15% slower: `node tools/speed-budget.js <older game folder>`. GitHub runs it on every pull request against `main` |
| `tools/speed-check.js` | Measures how smoothly the game runs on a slowed-down computer (like a phone), with Heavy effects on and off: `node tools/speed-check.js` |
| `tools/readability.js` | Used by the browser check: finds text that is too small, overlapping or cut off |
| `tools/look-mockup.js` | Look options for the owner: shows two or three versions of a look on the real game screen (injected into a test browser, never into the game) and takes close-up pictures; used by the look advisor |
| `tools/build-single.js` | Packs the whole game into one HTML file that plays without a server (open it from a download folder or a USB stick): `node tools/build-single.js [out.html]`. With `--page out.html` it makes the page body only, for the claude.ai playable copy (the `backup` skill uses it) |
| `tools/drive-bundle.js` | Makes the one-file Google Drive backups: the changes of a pull request, or a full snapshot |
| `tools/serve.js` | Lets a test browser load the game straight from this folder, without a web server |
| `.claude/skills/` | Step-by-step recipes Claude follows for routine jobs (Drive backup, pull requests, browser checks, balance tests, card changes, story writing and more) |
| `tools/guide-shots.js` | Retakes the annotated guide pictures: `node tools/guide-shots.js` (needs Node.js and Playwright) |
| `tools/art-test.js` | Checks every card's picture recipe and lists what still has to be drawn: `node tools/art-test.js .` |
| `tools/card-budget.js` | Shows what cards get for their cost today, to compare a new card with: `node tools/card-budget.js character 4` |
| `tools/find-everywhere.js` | Lists every place a word is still used (files, every screen and card window, documents) and which pictures to look at, for when something is added, renamed or removed: `node tools/find-everywhere.js Class Classes` |
| `tools/docs-check.js` | Checks the documents against the game: decks, champions, worlds and tribes named right, every file listed here, every file a document names really there: `node tools/docs-check.js` |
| `original-lua/main.lua` | The LÖVE2D source this was ported from |
