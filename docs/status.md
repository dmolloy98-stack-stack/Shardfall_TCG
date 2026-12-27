# Shardfall at a glance

Written by `node tools/make-status.js` from the project's own files: don't edit it by hand.
Read this first in a new session; then CLAUDE.md, and the files it points to as the task needs.

## Version
Update 117: **Update 117** (2026-12-27): Three champions cost less, so you get to play them more often: The Simplistic costs 6 (was 8), The Man Ape 5 (was 7) and Boss Level 5 (was 7).

**Update 114** (2026-12-26): Shard Sift comes alive: the whole sky opens into the void, drags up the cards you send away, and spits out big shards that crash into your hand with your new cards inside. Tap to skip it. Keep your hand and nothing plays.

**Update 113** (2026-12-26): Every match opens with two worlds crashing together: you see your champion, the champion you face, both decks and both healths. It plays in the campaign and with two players too. Tap to skip it.

## Waiting on the owner
- **Real phone testing** (round two, step 9). The owner applies for BrowserStack's free open-source account (steps in `docs/real-phones.md`), then does the 15-minute phone checklist there before big releases. Once the account exists, Claude can add automatic runs.
- **Anonymous play numbers** (round two, step 11). Three decisions in `docs/play-numbers.md`: ask players first or count by default, which numbers to count, and who sees them; plus the draft privacy note to reword. Also needs the Firebase project (the same one as Play a Friend). Nothing is collected until then.
- **Champion health, to even out the decks: package 1 or 2?** (27 Dec) The cheaper champions (Update 117, the owner's pick) reach his goal of 20% to 60%, but push Monkey to about 65% wins. Both packages start The Simplistic at 24 health (was 26), The Man Ape at 18 (was 22) and IP Man at 28 (was 23). Boss Level keeps 29. Tested in copies, 1,000 fresh computer matches each; nothing is built. 1. **Soul Shepard stays at 5 mana**, with 30 health (was 28). The starters win 47% to 54%. Played in: The Simplistic 32%, The Man Ape 32%, Soul Shepard 56%, IP Man 36%, Boss Level 31%. 2. **Soul Shepard costs 6**, with 35 health. The starters win 48% to 53%. Played in 33%, 33%, 39%, 35% and 32%, in the same order. Not good enough (500 matches each): Soul Shepard at 6 or 7 mana with nothing to make up for it (the Zombie deck fell to 34% and 31% wins).
- **The win-rate tool always plays the same matches.** (26 Dec) On those, before Update 117, the starters won 46% to 54%. On 1,400 fresh ones it was Monkey 61%, Simple 56%, Digital 47%, Zombie 47%, Fighter 39%. Measure a change on fresh matches before trusting it.

## Being built now
Nothing: no round is open in docs/todo.md.

## The game in numbers
- **Cards:** 133 (Spell 39, Area 7, Character 71, Equipment 16).
- **By fracture:** N/A 12, Simple 26, Wild 27, Undead 26, Mortal 26, Cyber 27.
- **Champions:** The Simplistic, The Man Ape, Soul Shepard, IP Man, Boss Level.
- **Starter decks:** Simple Starter (Simple), Monkey Starter (Wild), Zombie Starter (Undead), Fighter Starter (Mortal), Digital Starter (Cyber).
- **Ability words:** 105 cards have an Effect; only 2 use one-off code (messenger, digitalDrainage).
- **Rules:** a match starts with 25 health and 6 cards; the big shard falls in round 8.

## Balance
<!-- winrates -->
Measured 2026-12-27 with `node tools/winrates.js 20` (20 games per pairing):

```
simple_starter        59.4%  (95/160)
monkey_starter        52.5%  (84/160)
digital_starter       50.0%  (80/160)
fighter_starter       44.4%  (71/160)
zombie_starter        43.8%  (70/160)
First player wins: 50.5%
Average game: 12.8 turns (both players' turns counted)
Comebacks: 26.0% of winners were once 8 or more health behind
Ahead on health halfway through: wins 58.8%
Matches where the champion's card is played (goal 20-60%):
The Simplistic        38.8%
The Man Ape           26.9%
Soul Shepard          57.5%
IP Man                30.6%
Boss Level            35.6%
```
<!-- /winrates -->

## Safety nets
- `node tools/test-all.js` must end EVERYTHING PASSED. It runs: , every Effect explained, and the automatic games.
- Play fingerprints: computer games (ai 2) **54329423**, random games (rand 300) **1670430016**. They change only when play is meant to change (`node tools/update-expected.js --write`).
- On every pull request GitHub also runs the balance check, screen tests, picture comparison, speed budget and accessibility check (`ci-check` skill to read them).

## Code
- 59 game scripts, loaded in this order: saves.js, engine.js, rules-combat.js, rules-turns.js, rules-play.js, rules-champions.js, rules-events.js, rules-shard.js, effects.js, ai.js, dom.js, tutorial.js, tutorial-steps.js, help.js, guide.js, decks.js, fx.js, previews.js, motion.js, intro.js, art-kit.js, art-unbound.js, art-simple.js, art-wild.js, art-undead.js, art-mortal.js, art-cyber.js, art-champions.js, art-boards.js, art-skins.js, art-pieces.js, art-intro.js, art-figures.js, art-menu.js, art-badges.js, art-popup.js, cards.js, layout.js, ui.js, board.js, board-marks.js, battle.js, popup.js, popup-attacks.js, input.js, moments.js, shows.js, match-intro.js, sift-show.js, table-effects.js, suspense.js, panels.js, menu.js, storm.js, champions.js, campaign.js, progress.js, end-screen.js, boot.js.
- 40 tools in `tools/` (the README's file table lists them).
- Map: `docs/code-map.md` (where things are); why: `docs/how-it-was-built.md`.

## Skills (`.claude/skills/`)
- **ability-words**: Turning a one-off card ability (a "script" in js/effects.js) into general words of the card ability language, or adding a new ability word, without changing how any card plays: the design rules, the side-by-side "same play" check, and updating data/README.md and the card sheet.
- **add-feature**: The building rules for adding or changing anything in Shardfall's code: a new screen, panel, setting, effect, animation or rule.
- **backup**: Shardfall's Google Drive backup, done once per merged pull request: one change-history doc entry, one patch file in a new Versions folder, a full snapshot once a month, and the rebuilt claude.ai playable page.
- **balance**: Measuring how fair Shardfall is: deck win rates, first-player advantage and game length from many computer-vs-computer games, before and after a rule, card or deck change.
- **browser-check**: Opening Shardfall in a real (Playwright) browser at desktop and phone size to check a change on screen: page errors, screenshots, driving a match, measuring animations or speed.
- **bug-report**: What to do with a Shardfall bug report (the text from the game's "Something went wrong" window, or a description from the owner): replay the match, find the cause, fix it, and add a test so it can't come back.
- **card-change**: Changing or adding a Shardfall card, skill, deck or game rule that the owner has decided on (cost, stats, ability text, effect, tribe/class/fracture, deck list, numbers in game_rules.csv).
- **ci-check**: Reading GitHub's results for a Shardfall pull request properly: not just the green or red mark, but the logs of every check (rules tests, balance, screen tests, accessibility, picture comparison, speed budget, status page), what each warning means, and when it is safe to merge.
- **code-map**: Keeping Shardfall's code maps current: docs/code-map.md (the written map) and the "Shardfall File Map" and "Shardfall Turn Flow" pages on claude.ai.
- **ideas-menu**: Answering Shardfall "what's next / what can be improved / look at other games for ideas" questions: the format the owner likes, the games to draw from, and the list of ideas already turned down or on hold so they aren't offered again.
- **move-words**: Moving one Shardfall screen's words (buttons, titles, messages, hints) out of the code into the editable word table data/ui_text.csv, with T("id"), so the owner can reword them; proven by the picture comparison showing no change.
- **playtest-log**: Writing down what happened when a person played Shardfall (the owner, a friend or family member) in docs/playtests.md, with what happened kept apart from what they thought, and turning it into a short list of things to try.
- **pr-cycle**: Shardfall's GitHub routine: push every commit to the work branch, decide when a group of changes is ready for a pull request, open it, merge it once GitHub's tests pass, then restart the branch and back up.
- **sheet-sync**: Bringing cards, decks, fractures and skills from the owner's Google Sheet "Shardfall – card and deck builder" into the game's data files, and writing game changes back to the sheet.
- **story-writing**: Writing Shardfall's story text: champion lines and reactions, campaign scenes, card stories (flavor text), the intro, and hidden clues about the Shardfall.
- **tool-check**: Judging whether an outside website, library, GitHub project, AI agent or skill the owner found would help Shardfall (for example animation libraries, code-mapping tools, art generators).
- **worlds-and-tribes**: Renaming or adding a Shardfall fracture (world), tribe, class or champion: every place a name lives (data, rules, computer play style, card entrances and deaths, board colours, symbols, menus, campaign, tests, guide, docs, story bible, card sheet) and the owner's design rules for them.

General game-making skills, not Shardfall's own: audio-design, card-game, create-game-assets, game-ai, game-feel, game-ui-ux, performance-optimization.

## Documents (`docs/`)
- `docs/code-map.md`
- `docs/done.md`
- `docs/how-it-was-built.md`
- `docs/line-art.md`
- `docs/look.md`
- `docs/online-play.md`
- `docs/play-numbers.md`
- `docs/playtests.md`
- `docs/real-phones.md`
- `docs/status.md`
- `docs/todo.md`
- `docs/world.md`
