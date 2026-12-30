# Shardfall

A two-player fantasy trading card game that runs in the browser. Pick one of five starter decks (Simple, Monkey, Zombie, Fighter, Digital), one from each fracture (Simple, Wild, Undead, Mortal, Cyber), and play against the computer or against a friend on the same device.

This is a port of the original LÖVE2D / Lua version (`original-lua/main.lua`, kept for reference).

## Play it

The game loads its cards from the `data/` folder, so it needs to be opened from a web address rather than by double-clicking `index.html`. Either:

- **GitHub Pages (recommended):** in this repository go to Settings → Pages, choose "Deploy from a branch", pick `main` and the root folder, and save. After a minute the game is at `https://dmolloy98-stack-stack.github.io/Shardfall_TCG/`. Every change merged into `main` (including CSV edits) goes live there automatically.
- **On your own computer:** open a terminal in this folder, run `python3 -m http.server`, then visit http://localhost:8000.

## How to play

New players have three kinds of help:

- **Tutorial** (main menu, or `index.html#tutorial`): a five-minute scripted game against a gentle Trainer using Simple cards. A coach box explains one idea at a time, dims the rest of the screen and points at what to tap or drag: reading a card, mana, the four turn steps, playing characters, abilities, equipment, combat, spells, skills (Signal, Rush, Challenge, Tower, Swift) and combining cards.
- **How to play guide** ([`guide.html`](guide.html)): an illustrated page with annotated screenshots of the table, a labelled card, turns, playing cards, battle and how cards work together, plus a skills glossary and beginner words. It's the same page the in-game "How to play" button opens, and it can be shared on its own: `https://dmolloy98-stack-stack.github.io/Shardfall_TCG/guide.html`.
- **Beginner hints**: during a game, a small panel says what you can do right now. Hide it with ✕, turn it off with "Turn off hints", or switch it back on in Settings (main menu or ☰ Menu). The choice is remembered on that device.

**The intro:** every time the game opens, a 20-second cold open in pictures tells how the Shardfall began (tap to go on, **Skip** to leave). First-time visitors are then offered the tutorial. Watch it again from Settings, or skip it with a link ending in `#menu`. The story, tone, champions and hidden clues are collected in [`docs/world.md`](docs/world.md).

**Campaign** (main menu): five matches in a row against the computer, one for each fracture's champion: The Simplistic, The Man Ape, IP Man, Boss Level and finally Soul Shepard. Each champion plays its faction's starter deck and starts with its champion card in hand. A short story card comes before each match and after each win. Beating a champion unlocks the next one; progress is saved in the browser on that device, and **Start over** locks them again. You play the deck chosen on the main menu.

**Your own decks:** on the main menu, **Create your own** opens the deck builder. Start from an empty deck or a copy of a starter, tap cards to add them (filter by fracture and type, tap **i** to read a card), and watch the deck panel: card count against the 35-card minimum, the mana curve, how many characters, spells, equipment and areas, and tips. Copy limits from `data/game_rules.csv` are enforced. A short walkthrough runs the first time and from **? How to build**. Decks are saved in the browser on that device, appear on the main menu with an Edit button, and can't be started until they reach the minimum size. The computer opponent always uses a starter deck.

**On phones** the game works best held sideways, and it asks you to turn the phone if it's upright (with a "Play upright anyway" option). Held sideways, the table fills the whole screen and is laid out for it (`phoneLayout()` in `js/layout.js`): only the two rows of characters, the middle band and your hand, so the cards are about twice as big as on the full table. Areas and equipment sit at the left end of each row. Each player's health, mana, hand, deck and graveyard are in a panel at the left (tap the opponent's panel to aim at them, the headstone to open a graveyard), and the buttons (Menu, Full screen, To battle, Attack, Pass turn, Cancel) are a column at the right. Full screen hides the browser's bars where the phone allows it (not on iPhones; there, adding the game to the home screen does the same). In the tutorial the coach's panel takes the place of the buttons and has each step's button. Page scrolling, zooming and long-press menus are switched off on the game screen; the scenery runs under the notch and everything you tap stays clear of it.

The short version:

- Each player starts with 6 cards from a 35-card deck (7 for the player who goes second) and 25 health, or their champion's own starting health. Reduce the other player to 0 health to win. Drawing from an empty deck loses.
- **Shard Sift:** at the start of your first turn you may send up to 2 cards from your opening hand to the bottom of your deck and draw that many (`sift_max`). The window names the deck and champion you face.
- A hand holds at most 8 cards. A card drawn or returned to a full hand goes to the graveyard instead.
- A spell that needs a target is only paid for once you pick the target, so cancelling leaves it in your hand.
- **Draw → Setup → Battle → End.** Your maximum mana grows by 1 each turn, with no cap (your home shard, picked with your deck, can change that). The player who goes first skips their first draw; the player who goes second starts with an extra card and gets a one-time **+1** mana token beside their mana, usable on any of their turns.
- **Extra card:** once in each of your Setup steps you can pay 3 mana to draw a card (`pay_draw_cost`), if your hand has room and your deck isn't empty.
- **Setup:** drag cards from your hand onto the table, or tap a card and press Play.
- **Battle:** tap the characters you want to attack with, then press Attack (or All attack). They all go for the other player, who chooses blockers: tap one of your characters, then the attacker it should stop. A blocked attacker fights its blocker; both hit at the same time, unless one has **Swift** (»): it strikes first. Attacking tires a character, so it can't block on the other player's next turn.
- Tap or right-click any card to read it. Escape or right-click cancels a choice.

The guide has the full rules.

## Editing cards, decks and rules

All cards, decks, skills and balance numbers are CSV files in the [`data/`](data/) folder, one table per file:

| File | What's in it |
|---|---|
| [`data/cards.csv`](data/cards.csv) | Every card: cost, stats, skills, rarity, ability text, and the Effect that makes it work |
| [`data/decks.csv`](data/decks.csv) | The starter decks and their card lists |
| [`data/skills.csv`](data/skills.csv) | Skill keywords and their descriptions |
| [`data/game_rules.csv`](data/game_rules.csv) | Starting health, hand size, mana growth, field limits, deck-building rules, skill numbers (Evolve, Level Up, Rally), mastery points |
| [`data/whats_new.csv`](data/whats_new.csv) | The "What's new" list: one row per update, newest first; the top row is the version shown on the menu |
| [`data/events.csv`](data/events.csv) | The random events: their names and descriptions (what they do is in `js/rules-events.js`) |
| [`data/trophies.csv`](data/trophies.csv), [`data/mastery.csv`](data/mastery.csv) | Trophy names, wording and goal numbers; each deck's five mastery titles (the points are `mastery_*` rows in `game_rules.csv`) |
| [`data/home_shards.csv`](data/home_shards.csv) | The home shards: how a player's maximum mana grows (the first row is the default) |
| [`data/tokens.csv`](data/tokens.csv) | Tokens: cards made during play (Master Rat's Turtles), same columns as cards.csv |
| [`data/ai_styles.csv`](data/ai_styles.csv) | How the computer plays each fracture's deck: how much it values attacking, its own characters and cards in hand |
| [`data/champion_abilities.csv`](data/champion_abilities.csv) | The champions' abilities: names, what they do, when they level up, and each champion's starting health and signature card (the rules are in `js/engine.js`) |
| [`data/rarities.csv`](data/rarities.csv), [`data/factions.csv`](data/factions.csv) | Colors, symbols, equipment attach costs |
| [`data/phases.csv`](data/phases.csv), [`data/ui_text.csv`](data/ui_text.csv) | Phase names, on-screen instructions, button labels |

GitHub displays each file as a table. Edit it with the pencil icon, or open it in Excel or Google Sheets, then save it as CSV and upload it back. [`data/README.md`](data/README.md) explains every column, and how to write a card's **Effect** from a set of building blocks (damage, buff, levelUp, fetch, summon and so on), so most new cards need no code. In the game, the **Almanac** (on the main menu) shows every card as it currently reads in these files.

Card art is optional: add `assets/cards/<ArtKey>.png` and it replaces the fracture symbol on that card.

**Fractures, tribes and classes.** Every card is from a *fracture* (a whole shattered world where many tribes live: Simple, Wild, Undead, Mortal, Cyber, or Unbound for none; a few are from two). Characters also have *tribes* (what they are: Villager, Human, Monkey, Zombie, Martial Artist, Program, Rat, Plant, Goblin) and *classes* (what they do: Warrior, Mage, Scout, Guardian, Worker, Student, Master, Fighter), one or two of each. Cards can reward any of the three, so characters from different worlds can still work together. They are shown on the card with placeholder symbols and listed in the Almanac, which can filter by all three. The story behind them is in `docs/world.md`.

## Files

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
| `js/art-*.js` | The picture recipes: one file per world, plus Unbound, the Scree (`js/art-scree.js`) and the champions |
| `js/art-boards.js` | The champions' homes: the scenery of the Two Worlds board |
| `js/art-skins.js` | The scenery of the other boards in Settings |
| `js/art-intro.js` | The opening story's pictures |
| `js/art-figures.js` | The champions as little figures, ready, celebrating or taking a loss |
| `js/art-menu.js` | The menu's three doors, the campaign map's stops, the trophies, the home shards and the app icon |
| `js/art-trails.js` | The land of each trail, the signs on its stops, its scenes, and the card backs won there |
| `js/art-worlds.js` | The campaign's broken worlds and the great shard, in the pieces the star map moves |
| `js/art-badges.js` | The tribe and class badges and the worlds' emblems |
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
| `js/champions.js` | The five champions: their one-line tags, their spoken lines (including reactions to the shard, near defeat, and the end-screen line that remembers the match) and how the computer plays each (plain data) |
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
| `docs/code-map.md` | How the files fit together: diagrams of the big picture, one move's path and the screens, plus where to change things |
| `docs/play-numbers.md` | A plan for anonymous play numbers (not built, nothing collected): what could be counted, the owner's decisions, a draft privacy note |
| `docs/playtests.md` | The playtest log: what happened when people played, kept apart from what they thought, and what came of it |
| `docs/real-phones.md` | How to check the game on real phones (a free device cloud for open-source projects) and a checklist of what to look at |
| `docs/status.md` | "Shardfall at a glance": version, what's being built, what waits on the owner, numbers, tests, skills. Written by `tools/make-status.js`; read it first |
| `docs/todo.md` | What is still to do: waiting on the owner, the current round, ideas and what was turned down |
| `docs/done.md` | The history of finished work, with the owner's decisions behind it |
| `docs/how-it-was-built.md` | Why the code is built the way it is, the owner's decisions that shape it, and traps already fallen into. Checked with every change (its top says what belongs in it) |
| `docs/look.md` | The look book: the owner's vision for how the game looks, today's look, the rules every new look keeps, and look decisions |
| `docs/world.md` | The story bible: the Shardfall, Shardkeepers, factions and champions, tone, and the hidden-clue log |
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
| `tools/kinds-test.js` | Checks the fracture, tribe and class rules and the cards built on them (Sensei, Speedrunner, hybrids, infection): `node tools/kinds-test.js .` |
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
| `original-lua/main.lua` | The LÖVE2D source this was ported from |

## The starter decks

Every starter has 35 cards and follows the deck rules: at most 4 copies of a card, and one champion (an Unknown card) with at most 2 copies. Each also has 4 copies of its champion's **signature card**, which only a deck with that champion can use. They are meant as introductions to each faction; custom decks are where the real strategy lives. In computer-vs-computer games, all five starters win 47–55% of their games (1,200 games, 25 Dec 2026, random events off). A game lasts about 13 turns in total (both players' turns counted). With the first-player draw skip, and the second player's extra card and mana token, the first player wins about half of the games. (With Shard Sift, 26 Dec 2026, 1,200 games: the starters win 46–54% and the first player 52%.)

| Deck | Style | Cards costing 0–2 / 3–4 / 5+ | Characters |
|---|---|---|---|
| Simple | Go wide with humble characters and basic tools | 14 / 14 / 7 | 26 |
| Monkey | Synergy: Rally monkeys power each other up | 23 / 6 / 6 | 27 |
| Zombie | Big cost, high reward, slightly spell reliant | 13 / 13 / 9 | 27 |
| Fighter | Martial artists that grow with equipment | 20 / 9 / 6 | 20 |
| Digital | Glass cannons that Level Up | 28 / 4 / 3 | 31 |

### Simple: a very simple way to play

The beginner's deck. Its cards do one clear thing each, so it's the best place to learn how combat, mana and equipment work.

**How it plays:** fill the table early with 1- and 2-mana characters, then make them hit harder with cheap equipment (Sword) and the Simpledom area (+2 to all stats for Simple characters).

**Key cards**
- **Simple Farmer** (4 copies): when played, it pulls another Simple Farmer from your deck into your hand. With three Farmers on the table, **Simpler Farmer** jumps onto the field from your deck, and it gets stronger for each Farmer beside it.
- **Herd** puts three Farmers on the table at once, often enough to call the Simpler Farmer by itself.
- **Simple Baker** gives every Simple character that arrives after it +1/+1, so Farmers and Herd get bigger. **Village Gravedigger** raises a Reanimated Corpse each time another Simple character dies.
- **Simple Wizard** (4 copies) picks off small enemies. **Orchard Hand** grows with every other Simple character beside it.
- **Early Harvest** (4 copies), The Simplistic's signature card, grows your maximum mana, so its ability levels up sooner.
- **Simple Defender** (Challenge and Tower) can block two attackers at once and grows +2 health every turn.
- Finishers: **Simplicity** shrinks the whole enemy side by 2 in every stat and heals you. **The Simplistic** (6 mana, 5/5) gives every Simple card on the table +3 to each stat, makes Simple spells deal or give 3 more, and stops curse spells from targeting Simple cards.

**Strengths and weaknesses:** steady and forgiving, with an answer for most situations, but each card is modest on its own. Area damage like Flame Surge can wipe out a board of 1-health characters.

### Monkey: reliant on synergy

**How it plays:** flood the table with cheap monkeys. Once you control three or more Rally characters of the same faction, each one gets **+1 Attack**, so the swarm hits hard. The deck has 23 Rally characters so Rally switches on in most games.

**Key cards**
- **Baby Monkey, Fat Monkey, Smart Monkey and Chimp** (3 or 4 copies each, 0–1 mana): the Rally swarm.
- **Call the Cousins** (4 copies, 4 mana), The Man Ape's signature card, adds two Baby Monkeys at once.
- **Monkey Apprentice** fetches a **Banana** (+1 health to a character), and each Banana fetches a **Peel** (1 damage, or 2 with three monkeys out). **Howler Monkey** fetches a Banana every time another Monkey arrives.
- **Primate** puts two cheap monkeys from your deck straight onto the table.
- **Graveyard Gibbon** (Rally and Reanimate) gives your other Monkeys Reanimate when it comes back from the dead.
- Finishers: **Gorilla** grows every time it survives damage, and **The Man Ape** defends with +10 to all stats and, after each of your Battle phases, can have another Monkey die protecting it to grow +1 to all stats and heal fully.

**Strengths and weaknesses:** overwhelming when the swarm lands. Most monkeys are small, though, so losing a few characters can switch Rally off for the whole team, and area damage hurts.

### Zombie: big cost, high reward, slightly spell reliant

**How it plays:** survive the early turns behind corpses that come back from the dead, then take over with expensive payoff cards. Zombie is the slowest starter. It wins long games.

**Key cards**
- **Hungry Corpse** and **Reanimated Corpse** have **Reanimate**: they come back once after dying. Hungry Corpse returns stronger.
- **Sneaky Skinbag** makes a new Reanimated Corpse every turn. **Shadow-Stitched Soldier** comes back with +3 to all stats.
- **Gravebell Ringer** deals 1 damage to the opposing player and heals you 1 each time another of your characters dies.
- **Midnight Madness** gives every Undead-world character +2 to all stats.
- Spells: **Fire Storm** clears the table of small characters. **Funeral Procession** (4 copies), Soul Shepard's signature card, trades one of your characters for two Reanimated Corpses, and every death makes Soul Shepard bigger.
- **Soul Shepard** feeds on the fallen: each time another of your Undead characters goes to the graveyard, she absorbs its stats or returns it to your hand.
- Finishers: **Plaguemancer** steals an enemy and gives it Reanimate. **Zombombadier** deals damage to every character and player when it arrives, and Evolves (+3 to all stats) when it reanimates.

**Strengths and weaknesses:** very hard to grind down late in the game, but slow to start. A fast deck can do a lot of damage before the big cards come online.

### Fighter: combat and discipline

**How it plays:** cheap martial artists pick up weapons and grow stronger with every piece of equipment.

**Key cards**
- **White Belt Student** levels up each time equipment enters the field. After three level-ups it becomes a **Black Belt Student**, which becomes a **5th Degree Master** after surviving three combats.
- **Weapons Enthusiast** equips anything for 1 mana, and **Sensei** makes all your equipment free while it's on the table.
- **Bo Staff** (3 copies, 2 mana) has Flash, so you can equip it in the middle of Battle. **Cursed Katana** (4 copies, +3/+1) gives its holder Reanimate, so it comes back once after dying.
- **Armory Keeper** draws a card each time equipment enters your field.
- **Seasoned Monk** and **Black Belt Student** have **Parry** and hit back twice as hard when blocking. **Dojo** gives every Fighter Parry and +2 to all stats.
- **Fight Choreographer** gives every other Fighter +2 to all stats.
- **Come and Spar** (4 copies), IP Man's signature card, gives a character Challenge and Swift for a turn: pick a fight and strike first. It is the deck's way to remove an enemy.
- **IP Man** turns the first hit each turn (on you or on him) back onto an enemy character or player. **Kenshi's Blade** lets the character holding it strike an enemy for 3 once per Battle Phase.

**Strengths and weaknesses:** strong in fights and punishing to attack into because of Parry. Removing a well-equipped character costs it a lot of investment, though.

### Digital: glass cannons that Level Up

**How it plays:** fragile, hard-hitting characters that grow with **Level Up** (+1 to all stats, up to 3 times, and each Level Up heals the character fully). Get cheap characters out, level them quickly, and win before their low health catches up with them.

**Key cards**
- **Glitch** (Level Up, Rush and Swift) and **Speedrunner** (Rush and Swift) attack the turn they arrive and strike first.
- Level Up triggers: **Spam Bot**, **Digital Girlfriend**, **Continue?** (4 copies; Boss Level's signature card, twice for 3 of your health), **Beta Tester** (levels itself every End Phase) and **Pro Gamer** (each time it attacks).
- **Packet Sniffer** deals 1 damage to the opposing player each time another of your characters Levels Up.
- **Data Collector** gains +1 Health each time another of your characters levels up, growing into a Challenge wall.
- Finisher: **Boss Level** (5 mana, 6/4) has no limit on Level Up.

**Strengths and weaknesses:** explosive if your characters survive long enough to level, but nearly all of them have 1 health. Area damage and fast removal hit Digital hardest.

The design sheet left some Digital slots blank; these were filled in to fit the deck's style: Noob, Glitch, Spam Bot, Gaming Headset, Speedrunner, Beta Tester, Pro Gamer, Hacker, the name and cost of Overclocker (7+1), and the name Server Farm (1+6 Tower). Rarities were assigned to all Digital cards. Three cards were interpreted where the sheet's wording left a choice:
- **Secure the Data** grants Cloak until the start of your next turn, since spells cannot be cast on the other player's turn yet.
- **Digital Drainage** lowers each opposing character's Attack by the number of Levels on your highest-Attack Level Up character.
- **Data Transfer** levels up your strongest Level Up character at the end of your turn. Its once-per-turn "remove a Level for 2 HP" is used by tapping the area during Setup.

## Changes from the Lua version

- **The first player skips their first draw**, to offset the advantage of going first.
- **No Speed stat.** Cards have Attack and Health only. Fights are simultaneous, and the **Swift** skill (») strikes first and takes no damage back if its blow is lethal. Swift is on Speedrunner, Hacker, Glitch, Smart Monkey, Seasoned Monk and Simple Bowman, and Zippy Shoes (now +2 Health) and the Bow give it. Jungle gives Monkeys +1 Attack, Sweep the Leg removes Swift and 1 Attack, and Zombombadier is 1/2 so its blast still deals 3. In 4,800 computer games, every starter won 46–53% and games got slightly shorter.
- **Rally** gives +1 Attack (not health). Play-testing showed +1 to all stats made Monkey decks too strong.
- **New:** a computer opponent, and a pass-the-device screen between turns in two-player mode.
- **Attack and block (Nov 2026, the owner's change, in the style of Magic and Legends of Runeterra):** characters no longer pick an enemy to fight. Once a turn you choose which ready characters attack, all at once, and they all go for the other player (or the big shard). The defender chooses blockers: any character that isn't tired can block one attacker, a **Tower** can block two, and several blockers can gang up on one attacker. Attacking tires a character until its next turn, so it can't block. **Challenge** now lets its attacker pull in an enemy that must block it. Damage still stays on characters. The old "3 or more characters makes you Protected" rule is off; the Protected skill still works. It moved the balance (Digital, full of 1-Health characters, fell to 39.5%), so Glitch and Speedrunner became 2/2 instead of 2/1 (the owner's pick).
- **Balance changes** (tested in computer-vs-computer games): Zombie's Sneaky Skinbag and Shadow-Stitched Soldier cost 4 instead of 5, and Hungry Corpse is 2/1 instead of 1/1 (a 27 Nov 2026 step to Skinbag 3 and Corpse 2/2 was undone on 29 Nov, once Soul Shepard's new level-up made Zombie strong again). Monkey's Ape costs 4 instead of 5, Gorilla 5 instead of 6, and Baby Monkey is 1/1 instead of 0/1. Simple's Staff is 2/1 instead of 3/1, and Herd costs 5 instead of 4. Fighter's Seasoned Monk is 2/1 instead of 1/1, and Black Belt Student costs 3 instead of 4.
- **Starter decks tuned** (about 100 deck versions tried over roughly 27,000 computer-vs-computer games, each change kept only when it helped against the other four decks). Simple: 2 Simple Messengers out, 2 Simple Wizards in. Monkey, a cheaper swarm: Orangutans, Tree Branches and Banana Tree out; one more each of Smart Monkey, Baby Monkey, Chimp and Fat Monkey, and a second Man Ape. Digital, a faster glass cannon: Server Farm, API Key, Data Collector, Gaming Headset, Digital Drainage and Catfish out; 2 more each of Speedrunner, Noob and Digital Girlfriend. Fighter: Crane Kicks out, 2 more Bite the Ear; and Seasoned Monk is now 2/2 (was 2/1) and White Belt Student 1/1 (was 0/1). Zombie is unchanged. Changing how the computer plays each deck made almost no difference, so the play styles stay as they were.
- **Starter decks rebuilt around the best cards** (22 Dec 2026, about 50,000 computer-vs-computer games, after 15 new cards joined the game). Thousands of deck versions were played to see how much each card helps its deck win, then the strongest versions were trimmed so no starter runs away with it. The strongest Monkey deck found won about 80% against the old starters, so the one in the game holds some of that back.
- **Starter decks evened out** (27 Dec 2026, about 25,000 computer-vs-computer games). With The Simplistic, The Man Ape and Boss Level now cheaper, small changes brought the decks together: The Simplistic starts at 24 health, The Man Ape at 20 and IP Man at 27, Funeral Procession costs 2 instead of 3, and the Monkey starter has 3 Fat Monkeys and 3 Gorillas. Every starter won 49–52% in 6,000 fresh games.
- **Frontline and backline:** characters stand on the frontline, with no limit on how many. Areas and stored equipment share the backline behind it (up to 10 cards, set by `max_field_backline` in `game_rules.csv`) instead of two separate rows of 5. The row names come from `zone_frontline` and `zone_backline` in `ui_text.csv`.
- **The look: shattered crystal.** Shardfall is a world that broke into shards, and the whole game now looks like it: cool ice-blue on near-black. Cards are frosted crystal tinted by their fracture, with pale facets and one fine glowing crack; buttons are faceted blue glass with a bright rim (the main button stays amber); panels are dark crystal with an ice rim; the menu backdrop is falling ice-blue shards. A card played from no particular fracture assembles out of light.
- **Pop-up table** (Settings, off to start with): the table tilts back and characters stand up off their cards like a pop-up book. Each world attacks in its own way and each champion has its own big attack. Past five characters a side, the ones waiting lie down so the numbers stay readable; in two rows the ones standing are small until they attack, and a swarm nobody blocks charges together. It changes only how the table looks.
- **Board skins:** the main board is **Two Worlds** (since 23 Dec 2026): each half is the home of that player's champion, drawn in the cards' line art, with light coming through the crack between them. Settings (on the main menu or in ☰ Menu) also offers Shattered Crystal (the main board before that), Stained Glass, Crystal Altar, Shattered Battlefield (floating islands, each the land of its deck's world) and War Map, all redrawn in the same line art. Mana is a row of 10 crystals (lit, spent, or not earned yet), health is a life crystal that is green from 75% health, orange down to 35%, then red and cracked, card backs carry a shard emblem, played cards sparkle, defeated characters shatter, and a shard falls into the turn crystal when the turn passes.
- **Shard falls.** **Mini shard falls** (the random events) are **switched off** in the campaign, Play vs Computer and Two players (since 27 Nov 2026); they are kept for a later "shake-up" mode. In a match that has them (`newGame({ events: true })`), they hit the table in rounds 4 and 12 (a round is one player's turn) for both players and last two rounds, one turn each: Spell Surge (spells cost 1 less), Tremor (every character takes 1 damage), Windfall (each player draws an extra card) or Amplified Areas (area bonuses are doubled). Each is announced two rounds ahead on a small card in the middle of the table. The names and descriptions are in `data/events.csv`; the rounds are `event_rounds` and the length `event_length` in `data/game_rules.csv`. **The big shard fall** comes in round 8, once a match: a purple, blue and green crystal with 10 health crashes into the middle of the table, and the table cracks open and glows for the rest of the match. Characters can attack it in Battle (it never hits back, Challenge and Tower don't protect it, spells can't touch it). Its health is shared, and whoever breaks it claims it: their world takes over both halves of the table and all their characters have +1 Attack for the rest of the match (since 24 Dec 2026), and they draw a card and get their champion's shard bonus (The Simplistic: all its characters fully healed; The Man Ape: a free 2/2 Monkey, a Chimp with +1 Attack; IP Man: its strongest character gets Swift for good; Boss Level: its next phase; Soul Shepard: its last fallen character returns to its hand). A deck with no champion draws 2 cards instead. Tap the shard to read this in a match. The numbers are the `shard_` rows in `data/game_rules.csv`. The tutorial has neither.
- **Protected.** A player with a character that has the **Protected** skill (▣) takes half damage, rounded up. (Until Nov 2026, 3 or more characters did this too; that rule is off since blocking came in.) Every Challenge character has the Protected skill. The **Pierce** skill (↠) ignores it; Sensei, 5th Degree Master, Hacker and Overclocker have it. The number is `protected_min_characters` in `data/game_rules.csv` (0 turns it off). In 1,250 test games it made matches about one turn longer (13.2 to 14.2) with every deck between 45% and 53%. The Almanac's Skills tab explains it. On the table, a Protected player's health gem sits inside a shell of light-blue shards (it snaps together, chips when a hit is halved, and breaks apart when lost), and a ring of glowing blue runes travels around each card with the Protected skill.
- **Champion abilities.** A deck that holds a champion (its Unknown card) gets that champion's ability from turn one, even before the champion is drawn. A deck with no champion gets nothing. Every ability is always on; four of them **level up once** in a match. Progress is shown under the player's name, and tapping it explains the ability. **The Simplistic** (Humble Beginnings): nothing at first; when your maximum mana reaches 6, all Simple characters get +1/+1. **The Man Ape** (Chest Thump): while you have more characters than your opponent, your characters get +1 Attack on your turn; once 4 of your Monkeys have died (in fights or protecting it) it levels up (Troop Tribute) and works on both players' turns. **IP Man** (The Bow): at the start of your Battle phase your strongest ready attacker gets +2 Attack for the turn; after you win 5 fights (your character survives, the enemy is knocked out), your two strongest do. **Boss Level** (Boss Phases): at 2/3 of the starting health or less (16 of 25) it enters PHASE 2 and draws 1 extra card each turn; at 1/3 or less (8) FINAL PHASE also gives its characters +1 Attack and +1 Health; a phase never goes back. **Soul Shepard** has Challenge and gets +1 Health each time any character dies (is sent to a graveyard from the table), on either side, counted from the start of the match (so it is already bigger when drawn); after 10 have died its ability levels up and each one gives +1 Attack instead. The words are in `data/champion_abilities.csv`. The tutorial match has none switched on, but it explains them near the end. The Almanac has a **Champions** tab that explains each ability in full, with before-and-after pictures drawn from the real cards.
- **Main menu:** purple and white crystal shards fall like meteors instead of the original rain and lightning.
- **Game feel:**
  - **Aiming:** choosing an attacker draws an aiming line to your finger or mouse, and you can drag straight onto a target. Each enemy you could attack shows how the fight would end (Defeats it, Both fall, Yours falls, or the damage dealt; ⚡ means you strike first).
  - **Impacts:** attackers swoop into their target, and hits land with a flash, a ring, and a screen shake sized to the damage. Damage numbers get bigger with the hit and say OVERKILL. Chips fly off a player's life crystal when it's hit.
  - **Level Up on the table:** characters that can level show stars for their levels (★★☆), Boss Level shows its level number, and the card glows brighter with each level.
  - **Deaths by world:** Undead cards sink back into the ground, Cyber cards break into pixels and glitch out, Wild cards tumble off the table, Mortal cards are cut in two by a clean strike, and everything else shatters like crystal.
  - **Big moments:** cards costing 6 or more are shown large in the middle before they land with a shockwave. A skill's icon pops when it takes effect (Level Up, Evolve, Transform, Reanimate, Rally). Each world's cards enter the table their own way.
  - **A living board:** cards breathe, playable cards shimmer, and each side of the Crystal Altar glows in its deck's color, brighter as its mana grows. When someone drops into red health, the edges pulse and the shards fall faster.
  - **The finale:** slow motion on the winning blow and a shattering crystal. The end screen shows cards played, damage dealt, the biggest hit, and badges like Flawless, Comeback, First win with a deck and Massive hit.
  - All of this respects the device's "reduce motion" setting.
- **Newly working cards** (they had text but no effect in Lua): Area Denial, Call Back, Disable, Simplicity, Simple Messenger, Ripen, Arboreal Intelligence, Call of the Jungle, Rise from the Dead, They Just Keep Coming, Rotten Finger (now lets you pick the discard), Baboon, The Man Ape (defending bonus) and Tree Branch (cost reduction).
- **Fix:** characters now die when their *displayed* health reaches 0, so area bonuses count toward survival.
- **Champions finished:** The Simplistic, The Man Ape's protecting Monkeys, Soul Shepard, IP Man and Kenshi's Blade now do what their cards say (they had no effect in Lua). Spells are either **buff spells** (they help) or **curse spells** (they hurt or steal); a spell's details say which.
- **Counter spells:** Nullify, Nope for One, Nope for All, Return to Sender and Try Again answer a card the other player plays. When the computer (or the other player) plays a character or spell that one of your counters can stop, and you left enough mana unspent on your turn, the game asks whether to counter it. A countered card is paid for and goes to the graveyard without doing anything. The computer does the same to you when it holds one. They are in no starter deck; add them in the deck builder.
- The Undo and mana/draw testing tools are in the in-game menu under "Testing tools".
