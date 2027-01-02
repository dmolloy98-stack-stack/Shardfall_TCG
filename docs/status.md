# Shardfall at a glance

Written by `node tools/make-status.js` from the project's own files: don't edit it by hand.
Read this first in a new session; then CLAUDE.md, and the files it points to as the task needs.
New to the project? `docs/start-here.md` says where everything lives.

## Version
Update 138: **Update 138** (2027-01-02): The pictures in How to play are new: the last of the old Class badges are gone, and starting health matches the game.

**Update 137** (2027-01-02): Cards no longer have a Class (Warrior, Mage, Student and so on), so there is one less label to learn. Sensei gives all your Martial Artists +1 to all stats, himself included. 5th Degree Master gives all your Martial Artists Parry. Dojo and Fight Choreographer now help Martial Artists, so Master Rat and his Turtles no longer get their bonuses.

**Update 136** (2027-01-02): On a small phone held sideways, the Welcome window now keeps Start the tutorial, Read How to play and Skip in view at the bottom, so Skip is no longer off the screen.

## Waiting on the owner
- **Real phone testing** (round two, step 9). The owner applies for BrowserStack's free open-source account (steps in `docs/real-phones.md`), then does the 15-minute phone checklist there before big releases. Once the account exists, Claude can add automatic runs.
- **Anonymous play numbers** (round two, step 11). Three decisions in `docs/play-numbers.md`: ask players first or count by default, which numbers to count, and who sees them; plus the draft privacy note to reword. Also needs the Firebase project (the same one as Play a Friend). Nothing is collected until then.

## Being built now
Nothing: no round is open in docs/todo.md.

## The game in numbers
- **Cards:** 145 (Spell 42, Area 8, Character 79, Equipment 16).
- **By fracture:** N/A 24, Simple 26, Wild 27, Undead 26, Mortal 26, Cyber 27.
- **Champions:** The Simplistic, The Man Ape, Soul Shepard, IP Man, Boss Level, Cairn.
- **Starter decks:** Simple Starter (Simple), Monkey Starter (Wild), Zombie Starter (Undead), Fighter Starter (Mortal), Digital Starter (Cyber), Scree Starter (N/A).
- **Ability words:** 116 cards have an Effect; only 2 use one-off code (messenger, digitalDrainage).
- **Rules:** a match starts with 25 health and 6 cards; the big shard falls in round 8.

## Balance
<!-- winrates -->
Measured 2027-01-02 with `node tools/winrates.js 20` (20 games per pairing):

```
fighter_starter       53.0%  (106/200)
digital_starter       52.0%  (104/200)
scree_starter         51.5%  (103/200)
simple_starter        51.0%  (102/200)
zombie_starter        46.5%  (93/200)
monkey_starter        46.0%  (92/200)
First player wins: 47.8%
Average game: 12.5 turns (both players' turns counted)
Comebacks: 30.5% of winners were once 8 or more health behind
Ahead on health halfway through: wins 55.4%
Matches where the champion's card is played (goal 20-60%):
The Simplistic        32.0%
The Man Ape           31.0%
Soul Shepard          61.0%  above the goal
IP Man                28.5%
Boss Level            35.5%
Cairn                 36.5%
```
<!-- /winrates -->

## Safety nets
- `node tools/test-all.js` must end EVERYTHING PASSED. It runs: art, cards, champions, combat, data, events, infest, kinds, linked, protected, replay, saves, shard, start, trails, words, every Effect explained, and the automatic games.
- Play fingerprints: computer games (ai 2) **1924214707**, random games (rand 300) **-137504149**. They change only when play is meant to change (`node tools/update-expected.js --write`).
- On every pull request GitHub also runs the balance check, screen tests, picture comparison, speed budget and accessibility check (`ci-check` skill to read them).

## Code
- 66 game scripts, loaded in this order: saves.js, engine.js, rules-combat.js, rules-turns.js, rules-play.js, rules-champions.js, rules-events.js, rules-shard.js, rules-infest.js, effects.js, ai.js, dom.js, tutorial.js, tutorial-steps.js, help.js, guide.js, decks.js, fx.js, previews.js, motion.js, intro.js, art-kit.js, art-unbound.js, art-simple.js, art-wild.js, art-undead.js, art-mortal.js, art-cyber.js, art-scree.js, art-champions.js, art-boards.js, art-skins.js, art-pieces.js, art-intro.js, art-figures.js, art-menu.js, art-worlds.js, art-trails.js, art-badges.js, art-popup.js, cards.js, layout.js, ui.js, board.js, board-marks.js, battle.js, popup.js, popup-attacks.js, input.js, moments.js, shows.js, match-intro.js, sift-show.js, table-effects.js, suspense.js, panels.js, menu.js, storm.js, champions.js, star-map.js, trails.js, trail-map.js, campaign.js, progress.js, end-screen.js, boot.js.
- 46 tools in `tools/` ("Every file" in `docs/code-map.md` lists them).
- Map: `docs/code-map.md` (where things are); why: `docs/how-it-was-built.md`.

## Skills (`.claude/skills/`)
- **ability-words**: Turning a one-off card ability (a "script" in js/effects.js) into general words of the card ability language, or adding a new ability word, without changing how any card plays: the design rules, the side-by-side "same play" check, and updating data/README.md and the card sheet.
- **add-feature**: The building rules for adding or changing anything in Shardfall's code: a new screen, panel, setting, effect, animation or rule.
- **add-or-remove**: Making sure something is added, renamed or removed everywhere in Shardfall, not just where it was noticed: a label on the cards, a skill, a rule, a word players read, a screen or a card.
- **backup**: Shardfall's Google Drive backup, done once per merged pull request: one change-history doc entry, one patch file in a new Versions folder, a full snapshot once a month, and the rebuilt claude.ai playable page.
- **balance**: Measuring how fair Shardfall is: deck win rates, first-player advantage and game length from many computer-vs-computer games, before and after a rule, card or deck change.
- **browser-check**: Opening Shardfall in a real (Playwright) browser at desktop and phone size to check a change on screen: page errors, screenshots, driving a match, measuring animations or speed.
- **bug-report**: What to do with a Shardfall bug report (the text from the game's "Something went wrong" window, or a description from the owner): replay the match, find the cause, fix it, and add a test so it can't come back.
- **card-budget**: What stats and abilities a Shardfall card should get for its cost, judged from the cards already in the game.
- **card-change**: Changing or adding a Shardfall card, skill, deck or game rule that the owner has decided on (cost, stats, ability text, effect, tribe/fracture, deck list, numbers in game_rules.csv).
- **ci-check**: Reading GitHub's results for a Shardfall pull request properly: not just the green or red mark, but the logs of every check (rules tests, balance, screen tests, accessibility, picture comparison, speed budget, status page, documents), what each warning means, and when it is safe to merge.
- **code-map**: Keeping Shardfall's code maps current: docs/code-map.md (the written map, with a line for every file) and the "Shardfall Turn Flow" page on claude.ai.
- **ideas-menu**: Answering Shardfall "what's next / what can be improved / look at other games for ideas" questions: the format the owner likes, the games to draw from, and the list of ideas already turned down or on hold so they aren't offered again.
- **move-words**: Moving one Shardfall screen's words (buttons, titles, messages, hints) out of the code into the editable word table data/ui_text.csv, with T("id"), so the owner can reword them; proven by the picture comparison showing no change.
- **new-mechanic**: Adding a brand-new kind of card, skill or rule to Shardfall (Plot and Flinder's burning are the first in line), or judging how big a job one would be: what the words can already do, every part of the game it touches, hidden cards, teaching the computer, the tutorial, the guide and tests.
- **playtest-log**: Writing down what happened when a person played Shardfall (the owner, a friend or family member) in docs/playtests.md, with what happened kept apart from what they thought, and turning it into a short list of things to try.
- **pr-cycle**: Shardfall's GitHub routine: push every commit to the work branch, decide when a group of changes is ready for a pull request, open it, merge it once GitHub's tests pass, then restart the branch and back up.
- **sheet-sync**: Bringing cards, decks, fractures and skills from the owner's Google Sheet "Shardfall – card and deck builder" into the game's data files, and writing game changes back to the sheet.
- **story-writing**: Writing Shardfall's story text: champion lines and reactions, campaign scenes, card stories (flavor text), the intro, and hidden clues about the Shardfall, with a critique and a first-time reader's check of each draft.
- **tool-check**: Judging whether an outside website, library, GitHub project, AI agent or skill the owner found would help Shardfall (for example animation libraries, code-mapping tools, art generators).
- **worlds-and-tribes**: Renaming or adding a Shardfall fracture (world), tribe or champion: every place a name lives (data, rules, computer play style, card entrances and deaths, board colours, symbols, menus, campaign, tests, guide, docs, story bible, card sheet) and the owner's design rules for them.

General game-making skills, not Shardfall's own: audio-design, card-game, create-game-assets, game-ai, game-feel, game-ui-ux, performance-optimization.

## Documents (`docs/`)
- `docs/code-map.md`
- `docs/decks.md`
- `docs/done.md`
- `docs/dropped-ideas.md`
- `docs/how-it-was-built.md`
- `docs/lesson-cards.md`
- `docs/line-art.md`
- `docs/look.md`
- `docs/online-play.md`
- `docs/play-numbers.md`
- `docs/playtests.md`
- `docs/real-phones.md`
- `docs/start-here.md`
- `docs/status.md`
- `docs/todo.md`
- `docs/world.md`
