# How Shardfall was built, and why

For anyone who joins the project later: a programmer, a future Claude, or the owner looking back.
The code map (`docs/code-map.md`) shows **where** things are. This guide explains **why** they are
built that way, which choices belong to the owner, and the traps already fallen into, so nobody
has to rediscover them the hard way.

## Keeping this guide current (read this first)

**When:** check it with **every change**, as part of the routine before each pull request
(`pr-cycle` skill). Most changes add nothing here. Add or change an entry when a change:

1. **Picks a way of doing something** that future work must follow (a new pattern, a new kind of
   file, a new tool everyone should use). Example: "every move goes through `move()`".
2. **Makes a trade-off**: choosing one approach over another for a reason that isn't obvious from
   the code. Example: "the offline helper asks the network first, so updates show at once".
3. **Fixes a bug that could easily happen again**, or reveals a trap. Example: "a rule must not
   change the game and then say refused". Add it to "Traps" below.
4. **Undoes or replaces** something written here. Then edit or remove the old entry. This guide
   must never describe something the game no longer does.
5. Records an **owner decision** that shapes the code (not every design choice; those live in
   `docs/todo.md` and `docs/world.md`). Add one line under "The owner's decisions that shape the
   code" with the date.

**What does not belong here:** what changed for players (that's `data/whats_new.csv`), where a
function lives (`docs/code-map.md`), step-by-step recipes (`.claude/skills/`), story and clues
(`docs/world.md`), plans and ideas (`docs/todo.md`; finished work `docs/done.md`), or a list of every change (git history and
the Drive change history).

**How to write an entry:** a short bold name, then two to five plain sentences: what we do, why,
and what goes wrong if someone doesn't. Name the file, but keep function names few. Put the date
of the change in brackets at the end when it helps. Keep entries in the section where they fit;
don't add a new section for one entry.

**Then:** update the "Last checked" line at the bottom to today's date and the pull request
number, even when nothing else changed, so it is clear the guide was looked at.

---

## The foundations

**Plain web files, no build step, no libraries.** The game is HTML, CSS and JavaScript files that
run as they are. The owner isn't a professional programmer and edits data on GitHub; GitHub Pages
serves the files directly; and `tools/build-single.js` packs everything into one file for the
claude.ai copy and the Drive backups. A build step or a library would break at least one of these.
A new library needs a very good reason and the owner's agreement.

**Cards are data.** Every card, deck, skill, fracture, event and balance number lives in the CSV
files in `data/`, which mirror the owner's card sheet. What a card does is the Effect column,
written in a small ability language (`js/effects.js`). This way the owner designs cards without
code, and most new cards need no programming. Code is only for a genuinely new kind of ability.
When a one-off ability turns out to be a pattern, it becomes a general ability word (Nov 2026:
`pick`, `take`, `discardDraw`, `drainLife`; 22 Nov: `levelDown`, `statline`, `*`, `has:`, tokens
for `summon`; 22 Dec: `allyEnters` and `allyDies`, with `that` for the character that came or
went). Only two cards still need one-off code: Simple Messenger and Digital Drainage.
Every such move is checked by playing each changed card on the same table in the old and new
versions and comparing the result exactly (`tools/card-equivalence.js`, `ability-words` skill); the big automatic games alone miss cards that no
starter deck holds.

**Words players read live in a table too.** `data/ui_text.csv` holds them, and the code asks with
`T("id")`, so the owner can reword anything without code, and other languages become possible
later. Screens are moved over one at a time; a moved screen is checked with the picture comparison
(the words must look exactly the same) and `tools/words-test.js`. (Nov 2026)

**Data mistakes are named, never hidden.** A mistake in `data/*.csv` that stops the game shows a
message naming the file and the row; one the game can live with (a deck breaking the deck rules)
shows as a note on the menu. `tools/data-test.js` fails GitHub's tests with the same sentence. A
new check of the data should add to `warnings` (in `buildData`) or throw a message starting
`data/<file>.csv, …`, so both reach the screen. (Nov 2026)

**Starter decks are tuned by many games, with fresh shuffles.** A card's worth is measured by
playing thousands of different versions of a deck and comparing the games where the card was drawn.
Two lessons from Dec 2026: every game needs its own seed (reusing one set of seeds against each
opponent repeats the same draws, and a deck swung by 17 points on luck alone), and the best version
of each deck alone is not the goal, because the five drift apart (Monkey to 64%, Cyber to 38%). Tune
them together, then hold the strongest back. (Dec 2026)

**The game files are the master copy.** If the card sheet and the game disagree, the game wins and
the sheet is fixed to match (`tools/sheet-check.js` lists the differences).

**The rules never draw anything.** `js/engine.js` and the other rules files hold the whole game in
one object, `S`, and never touch the screen. They tell the screen what happened through events
(`emit`), which the screen files listen to. Because of this, the computer can try moves on a copy
of the game, the tests run the rules without a browser, and the screen can be redesigned without
risking the rules.

**The whole game is one plain object.** `S` holds only numbers, words, lists and player indexes:
no functions and no screen parts. That makes it safe to copy (`structuredClone`), which Undo, the
computer's look-ahead and keeping a match alive across live page updates all depend on. A new
field in `S` needs a starting value in `baseState()`, so a match saved by an older version still
works.

## Randomness, moves and replays

**One seed per match.** All of a match's luck (shuffles, events) comes from its seed, through the
game's own random numbers (`rand()`), never `Math.random()`. The same seed and the same moves
always give the same match.

**Every move goes through one front door.** Anything a player does is `move(name, …)` in
`js/engine.js`, which writes it down in `S.moves`. With `S.setup` (the seed and both deck lists),
the notes replay a match exactly. Play a Friend will send these notes between browsers; recorded
test matches and bug reports already use them. Calling `playCard()` and friends directly from the
screen or the computer would make matches impossible to replay. (Nov 2026)

**Nothing outside a move may change the game.** The campaign's "champion starts in hand" used to
be done by the screen after the match began; it moved into the rules (`campaignChampion`) so
campaign matches replay too. The tutorial rigs its hands, so lessons are marked as not replayable.

**The computer has its own dice.** Its occasional surprise choice used to draw from the match's
random numbers, so its private thinking changed the match's luck and replays drifted. It now
uses `aiRand()`. (Nov 2026; this changed the play fingerprint once.)

**Random events are off unless a match asks for them.** The owner switched the mini shard falls
off in normal play (27 Nov 2026) and kept them for a later shake-up mode: `newGame({ events: true })`.
New matches write `events: true` or `false` into `S.setup`; a recording made before that has no
`events` and had them, so replays go through `replaySetup()`, which fills in the old default. When on,
an event lasts two rounds (`event_length`), one turn for each player.

**A signature card is tied to its champion in one place.** SignatureCard in
`data/champion_abilities.csv` names the card; the card's own row says nothing special. The link is made
when the data is read (`linkSignatures()`), and one function, `strayCards()`, answers "does this deck
have a signature card without its champion?" for the starter decks' check, the deck builder and saved
decks. The rule is about building a deck only: in a match a signature card is an ordinary card. (22 Dec 2026)

**The board's scenery is a CSS background set on the stage, never part of the board's HTML.** The board
describes itself again after every move, and the scenery region redraws whenever a player's mana
changes. A home (`js/art-boards.js`) is about 12 KB, so `setLands()` writes it to `--land-top` and
`--land-bottom` only when a champion or the player on this side changes. (23 Dec 2026)

**Pictures the style sheet needs are made from recipes when the game loads.** `js/art-pieces.js` draws
the card back, the headstone and the small symbols once and hands them over as `--art-...`, so they use
the same pen and colours as the cards and can change with them later. The attack and health symbols on a
card are pictures now; the numbers beside them are plain text. (23 Dec 2026)

**A new main board moves only the players who were on the old one.** `startSkin()` gives Two Worlds to
new players and to anyone still on Shattered Crystal, and leaves a board someone had picked alone.
`looks` says which update a saved choice was made in; raise it when the main board changes. (23 Dec 2026)

**Home shards roll the match's dice only when they gamble.** How maximum mana grows is a row of
`data/home_shards.csv`, picked for each deck and kept in `S.setup.homeShards`, so a match replays with
the same shards. A shard with no Chance never calls `rand()`: matches without the Restless Shard keep
the luck they had before home shards existed. A shard never gives a card into a full hand or from an
empty deck, where the gift would burn the card or lose the match. (22 Dec 2026)

**Shard Sift is a question at the start of each player's own first turn, not before the match.** The
first player is asked by `newGame()`, the second when their first turn starts (`askSift()` in
`js/rules-turns.js`), so on one device the pass-the-device screen comes first and nobody sees the other
hand. It is an ordinary "choose" question (`CHOICES.sift`), so the window, the computer's answer and
the recording come for free. New matches write `sift: true` into `S.setup`; a recording made before it
has none and replays without it (`replaySetup()`). Tests about other rules start with `sift: false`, and
the screen tests' `quickMatch()` keeps the hand. A tool that starts a match on screen and fast-forwards
must also close the window (`closeModal()`): no tap answered it, so it stays open over the table. (26 Dec 2026)

**The computer's look-ahead must not learn secrets.** It tries moves on a copy of the game. The
counter window never opens on a copy, because that would let the computer learn whether you hold
a counter spell.

## How the rules are organised

**The rules are split by job, and tools load them from one list.** `js/engine.js` is the core;
combat, turns and playing cards have their own files (Nov 2026). Tests and tools load the rules
through `tools/rules-code.js`, which reads `GAME_SCRIPTS`, so a split or a new rules file never
means editing a dozen tools. A split like this is proven by identical fingerprints, every card
playing the same (`tools/card-equivalence.js --all`) and no picture changes.

**Champions, events and the big shard are add-ons.** Each champion is one entry in
`CHAMPION_RULES` (`js/rules-champions.js`) saying what it does at each moment (turn start, battle,
damage, the shard). The core rules never name a champion; they ask `champHook()`. Events and the
big shard have their own files too. A new champion or event is new entries, not edits all over the
core. (Nov 2026)

**Every "choose a card" window is one entry in a table.** What each kind of window does is its entry
in `CHOICES` (`js/rules-play.js`), and how the computer answers it is in `AI_CHOICES` (`js/ai.js`).
Before, the same list of kinds was repeated as if-chains in four files, so a new pick-one card could
easily miss one and leave the computer or the window doing the wrong thing. `tools/cards-test.js`
fails if a window opened anywhere in the code has no entry. (24 Nov 2026)

**One click handler per area, everywhere.** The Almanac's filter rows and the pop-up window
(`#modal`) each had two handlers; they were merged so that every area has exactly one (24 Nov 2026,
found by the `architect-review` agent). The window still had four after that (the deck builder,
the campaign and the "choose a card" window had each added their own), so the rule is now: the one
handler is in `js/panels.js`, and a window from another file gets a branch there that calls a named
function in its own file (`newDeckFrom()`, `builderChoice()`, `campaignClick()`). Calls happen at
click time, so the load order doesn't matter. `tools/screen-test.js` clicks through the choose
window to prove it works (24 Nov 2026).

**Special card rules are switched on by words, not names.** A card that bends the core rules has a
`rule:` clause, and the engine checks for that word, never for a card's name. Renaming a card then
can't break its rule. The same goes for champions: the campaign, the champions' lines
(`CHAMPIONS`), the computer's champion and the tutorial's hands all name cards by CardID, and show
the card's own name, so renaming a champion card changes it everywhere at once (24 Nov 2026).

**A skill counts wherever it comes from.** Every skill checked during play asks `skillNow()`
(`js/engine.js`): printed on the card, or given by equipment or an aura. Before, only Swift and Parry
looked at given skills, so a future card giving Pierce or Cloak would have done nothing (24 Nov 2026).

**One list of where a character's stats come from.** `statSources()` (`js/engine.js`) lists the parts
(the card, equipment, lord, Rally, aura, champion); the rules add them up and the wind-up on screen
names them. A new kind of bonus is added there once. A champion's own short-lived bonus (The Bow's
+2) lives in its entry in `js/rules-champions.js`, with a `turnEnd` moment to clear it, not in the
core turn code (24 Nov 2026).

**Numbers a designer tunes live in data files, and the sheet shows them.** Trophy goals and words
(`data/trophies.csv`), mastery titles (`data/mastery.csv`) and points (`mastery_*` rows), and how the
computer plays each world (`data/ai_styles.csv`) moved out of the code. Each has a read-only "mirror"
tab in the card sheet that `tools/sheet-check.js` compares with the file. What a trophy checks, and
the campaign's story text and the champions' lines, stay in code: story text has its own routine
(`story-writing`) and changes with the story bible (owner left this to Claude, 24 Nov 2026).

**The data tables are read by column name.** `csvTable()` (`js/data.js`) names each value by its
header, so a column can be moved or added in the card sheet without the game reading the wrong one;
a missing column stops the game with a message naming it. Rule numbers a designer might tune (Evolve,
Level Up's limit, Rally, the mana token) are rows in `data/game_rules.csv` (24 Nov 2026).

**Seats and kinds of match each have one home (27 Nov 2026).** Who controls a player is asked
through `isHere(p)` (`js/ui.js`): "here", "computer", or later "away" for Play a Friend. Code that
asked "is it not the computer?" would have shown a far-away friend's choices on this screen. How
the screen treats each kind of match (the pass-the-device screen, counting toward progress,
champion speech, the tutorial running the match) is one row of `MATCH_TYPES`, read with
`matchRule()`, so a new mode is a new row instead of checks spread over six files.

**One entry per champion, one row per world (27 Nov 2026).** Everything about a champion except its
rules is its entry in `CHAMPIONS` (`js/champions.js`): lines, play style, campaign stage and Almanac
notes; the campaign's list is built from them. A world's look (medallion, entrance, death) is named
in its `data/factions.csv` row, and its Name is what players read. Tokens are rows of
`data/tokens.csv`. Each ability clause and "who" word is described once, in `js/effects.js`.

**Blocking is a question to the other player, like a counter spell.** A declared attack sets
`S.combat` and asks the defender with `S.pending = { kind: "block" }`, so the game waits for the
player who isn't taking their turn. The computer answers it at any time (`aiDecide`), the screen
waits for a person, and the move list records it as the defender's move (`decider()`). Only one
attack a turn (`S.attackRound`), so a turn never has two combats to keep apart. Matches recorded
before this change hold the old "attack" move and can't be replayed ("Unknown move"); that is
expected, not a bug, and the shipped recorded matches were made again. (Nov 2026)

## The screen

**Pauses before a fight are asked for, not slept.** Fights on a screen are played one move at a
time by `paceFights()` (`js/battle.js`). Before each one it asks `fightBeat()` (`js/suspense.js`)
how long to hold; the beat works out the fight on a copy of the game (like the fight previews), so it
knows if a card dies or the match ends, starts its look, and returns the wait. A tap anywhere skips
it (`U.beatSkip`). Damage already in the rules but not yet landed on screen is added back by
`drainHold()` when a card is drawn, so health never drops before the blow hits. Anything that wants
a pause between fights should go through the same beat, so tap-to-skip and Heavy effects keep
working (19 Dec 2026).

**Two players on one device: whoever must act holds the device.** The screen remembers who is
holding the device (`U.seat`). Before each redraw, `checkHandOver()` (`js/board.js`) compares it
with the player who must act now (`decider()`: the one answering a question, else the one whose
turn it is), and puts up the pass-the-device screen when they differ; the table then shows the
holder's side. One rule covers the start of a turn, blocking, the way back, and a question on the
other player's turn, so a new kind of question gets its hand-over for free. Before this, the table
flipped to the defender while the attacker held the device, showing each player the other's hand
(29 Nov 2026).

**Fast redraws.** `render()` describes the whole table, split into regions; regions whose HTML
didn't change are skipped, and unchanged pieces are kept. So a value that changes all the time (a
timer, a random number) must never go into the HTML, or that region redraws on every frame and
phones heat up.

**One table, laid out twice.** On a computer the table is 1440x1000, scaled to the screen. On a phone
held sideways that made a character 44 pixels wide, with a third of the screen empty (the owner, 23
Dec 2026: "the screen is still pretty small when playing"). So `phoneLayout()` in `js/layout.js` places
the same pieces for the phone's own size, about twice as big. It is not a second drawing: `render()`,
the effects and the taps are shared, and every position comes from `L`. That is why it was a much
smaller job than the phone-only table of Nov 2026 (`docs/phone-table/`), and why a position must
never be written as a number in an effect. What the phone table leaves out (plates, piles, log,
buttons) stays in the page, hidden, because the side panels read it and press it. (Dec 2026)

**A champion is drawn once for every screen.** The end screen, the campaign map, the menu, the deck tiles
and the speech bubbles all show the same figure (`js/art-figures.js`) in one of three moods. So a pose is
never redrawn for a screen, and a new champion needs one drawing, not five. (Dec 2026)

**No emoji in what players see.** Each phone draws its own emoji, which broke the look. Words may still hold a
sign like ⚔ or 🏆 (it is easy to type in the word table), and `inkText()` swaps it for the game's picture as
the words are put on the screen. A place that sets `textContent` shows the raw sign, so it must use
`innerHTML = inkText(esc(...))`. (Dec 2026)

**Phones decide many choices.** Tap targets are at least 44 pixels on screen. Looping effects are
listed under "Heavy effects", which start off on touch screens, and everything rests ("dozes")
after 20 seconds with nothing happening. These keep phones cool and the battery alive.

**The screen code is split by job.** `js/ui.js` is the core (state, redraws, actions, screens),
`js/board.js` draws the table, `js/input.js` handles taps, drags and keys. A split like this is
proven safe by the picture comparison (no picture changes), the screen tests and the speed budget,
all run against the version before the split. (Nov 2026)

**One place for each list.** Every field of the screen state `U` is declared, with its starting
value and a note, in the `U` object in `js/ui.js`; other files don't add fields with a first
`U.x = …`. The table's fixed pieces (Menu, phase and Pass buttons, the other player's hand) take their
places from `L` in `js/layout.js`. The boards are their own style sheet, `css/skins.css`, loaded
right after `css/style.css` so the rules keep the order they had; the picture comparison has a scene
for each skin to prove a move like this changes nothing. (27 Nov 2026) Since 23 Dec
2026 every board is built the same way: two still pictures (`--land-top`, `--land-bottom`) and a gap whose
colours the board sets, so a board never needs its own shapes, animations or phone rules.

**Deck codes are made of card ids.** A deck code is the deck's name and its `cardId*copies` list
in base64, so a renamed or reworded card keeps working; a card that no longer exists, or copies over
the limit, are left out with a note, never an error. (27 Nov 2026)

**One click handler per area.** Each area of the screen has one handler that reads a `data-…`
attribute and picks a branch. A second handler, or a second branch for the same action, causes
double actions.

**Space presses a keyboard-focused button first (7 Dec 2026).** Space is also the next-step shortcut, and it used to win even when you had tabbed to Menu or Pass turn. The keydown handler in `js/input.js` now skips the shortcut when the target is a keyboard-focused (`:focus-visible`) button or link. A mouse-focused button doesn't count, so clicking something and then pressing Space still steps on. Any new global key shortcut should yield to a focused control the same way.

**The step button ignores a second press for a third of a second.** A quick double tap on "To battle" used to go straight on to "End step" and silently skip the Battle (found by playing, 2 Dec 2026). The guard is in the one `phase` branch of the board click handler (`js/input.js`, `U.phaseAt`); the auto-flow and keyboard Space go through the same click, so they are covered too.

**"Press again to confirm" buttons ignore a double tap.** Restart and Main menu in the game menu, Start over in the campaign, loading a save code and pasting a deck over unsaved changes all ask for a second press. A quick double tap used to count as that second press and threw the match or the progress away (found by playing, 22 Dec 2026). Use `tapConfirmed(button)` from `js/dom.js` for any new button like this: it counts the second press only 0.4 seconds or more after the first.

**The table ignores taps for a third of a second after a match starts.** A quick double tap on the campaign's Begin button (on a phone) started the match and the second tap landed on a hand card, opening its detail window (found by playing, 26 Dec 2026). `startGame` sets `U.matchAt`; the hand's `handDown` and the board's click handler (`js/input.js`) skip taps inside 350 ms, except the pass-the-device screen's tap (`curtain`), which must always count.

**The pop-up's dark edge ignores a tap for 0.4 seconds after the window opens.** A quick double tap on "Pass turn" (or a hand card) opened the window and the second tap, landing on the dark edge, closed it again, so it looked like the button did nothing (found by playing, 16 Dec 2026). The guard is in the one click handler of the window (`js/panels.js`, `modalOpenedAt`). Buttons inside the window are not guarded, only the backdrop.

**While a card is held, the step buttons wait.** On a phone the side buttons (Next step, Pass turn) sit under the other thumb, so a second finger could end the turn or skip a step while a card was being dragged (found by driving the game, 17 Dec 2026). Space and E already did nothing while held; the board click handler (`js/input.js`) now does the same for `phase`, `pass` and `deck` when `drag` is set, and the side buttons go through that same click.

**On a screen, an attack plays out one fight at a time.** The first version resolved every fight in
one instant, so all the attackers swooped at once, piled on top of each other and looked like
faint ghost cards, and nobody could see who hit for how much (the owner's playtest, 1 Dec 2026). Now a match
started by the screen sets `stepFights`: after the blocks, each attacker's fight is its own
`fight` move, and `paceFights()` (`js/battle.js`) plays the next one about a second later. Nothing
else may be done meanwhile (`move()` refuses it). Headless games and the computer's look-ahead
still play them all at once, with the same result; `tools/combat-test.js` checks a stepped match
replays exactly. (Dec 2026)

**A character on the table is updated in place, never rebuilt.** `patchChildren()` (`js/ui.js`) keeps
pieces whose HTML didn't change and replaced the rest. During blocking, every tap changes every
character's look (badges, glows), so every card was thrown away and rebuilt: the attackers flickered
as if they vanished and came back, and on a phone a tap that landed while its card was being
rebuilt was lost, because the card under the finger no longer existed. Now a table character whose
HTML changed is patched in place (`morphInto()`): same element, new attributes, unchanged parts kept.
Don't go back to replacing them (the owner's playtest, 2 Dec 2026).

**Battle picks stay on the screen until they are sent as one move.** Choosing attackers, or
blockers, takes many taps. Those taps only change `U.plan` and `U.blocks` (`js/battle.js`); the
rules see one `declare` move and one `block` move. So Undo takes back a whole attack, a recorded
match has two short notes per combat, and Play a Friend will send each player's whole choice at
once. The badges (how a block ends, the damage still coming) are worked out on a copy of the game,
like the other previews. (Nov 2026)

**The Battle buttons sit beside Pass turn.** All attack, Attack with n and Clear, and Done blocking are
drawn in the bottom bar, left of Pass turn (`L.battleBtns` in `js/layout.js`), not in the middle of the
table, where they were too small to hit (the owner, 2 Dec 2026). On a phone held sideways they are
in the side column (`renderControls()` in `js/help.js`) and the table's copies are hidden, like the
step and Pass buttons. A new Battle button needs both, and a place in the tutorial coach's list of
buttons (`boardBtn` in `js/tutorial.js`), which has no side column.

**The browser's Back button is handled by `trackBackButton()` in `js/ui.js`.** The game is one page,
so Back (and a phone's back swipe) used to leave it and lose the match. Any screen but the menu now
pushes one history step; Back in a match opens the game menu (or closes a pop-up), and Back from the
Almanac returns to where it was opened from. Going back to the menu by a button undoes that step with
`history.back()`, which the `ignorePop` counter keeps from being read as a Back press. A new
full-screen view that should not be lost needs a line in the `popstate` handler. The deck builder
must ask about unsaved changes on Back too (10 Dec): the handler re-pushes the step and calls
`leaveBuilder()`. The menu's deck-choosing view (`U.menuView === "setup"`) counts as a screen too (11 Dec):
`showSetup`/`showMenuHome` call `trackBackButton("menu")`, and Back there returns to the three doors.
Escape outside a match is each screen's own Back button (`js/input.js`). The Rules guide opened from the
game menu was missed at first (15 Dec): it dropped Back to the main menu with the match still alive but
unreachable, so any screen opened from the in-match menu (`almanacReturn`/`guideReturn` = `"game"`) needs its own line in `popstate`. (Dec 2026)

**The pop-up table isn't in 3D, and moves nothing.** Every arrow, flight, drag and damage number uses the
flat table's positions, so a really tilted table would have needed all of them rewritten. Instead each
character keeps its box: the card is drawn lying back at the foot of it and the figure stands in the rest.
Only a crowd changes places (two rows), and it does so through `charSpot()` in `js/layout.js`, which
everything asks. Keep it that way: ask `charSpot()`, never a number. (24 Dec 2026)

**A figure that attacks is a copy.** The board can be redrawn at any moment, so the figure that crosses the
table is a copy in the effects layer (`js/popup-attacks.js`), and the real one is hidden until the copy is
home. The fight is already decided when it sets off; `U.lungeWind` holds back the number, the burst and the
fall until the copy arrives, the same way a wind-up does on the flat table. A new move needs only its
time to the blow (`hit`) and its animations. (24 Dec 2026)

**While a show lies over the table, the match holds: `matchHolds()`.** The match intro and Shard Sift's hungry sky lie
over a table that is already drawn, so anything that starts by itself would start unseen behind them. The computer, the
automatic draw and the choice windows all wait while `matchHolds()` (`js/ui.js`) is true; "Your turn" and the champion's
first words wait for the intro's end. The hold is set before the first draw, because that draw is what opens Shard Sift.
Anything new that starts by itself must ask `matchHolds()` too, and a new show adds its own field there. The end of a
show sets `U.matchAt` again, so the tap that skipped it can't pick a card. A tool or test that starts a match must pass
`intro: false` or tap the intro away, or it looks at the intro instead of the table (26 Dec 2026).

**A show never carries the rules.** Shard Sift is finished before the hungry sky starts: the show only hides the new
cards until their shards land. So skipping is taking the show away, a match replays the same with or without it, and a
bug in an animation can't change a hand. Each step of the show checks that the show is still on before it goes further
(26 Dec 2026).

**The crash is timed by the fall, not by a timer.** On a slow phone the first picture can come a moment late. The
crash waits for the falling world's own animation to end, so the sparks and the jolt always land on the beat. With
reduced motion there is no fall, so a plain timer shows the finished picture instead (26 Dec 2026).

## Saving and loading

**Everything saved is listed in one place.** `SAVE_KEYS` in `js/saves.js` lists every item kept in
the browser. The save code carries exactly those, and a test fails if code saves something not on
the list. When the form of something saved changes, `SAVE_VERSION` goes up and an upgrade step is
added, so nobody's progress breaks. (Nov 2026)

**Loading a save code can't half-wipe a save.** `importSave` remembers the old values first and
puts them back if any write fails (storage full, private window). A test fails storage on purpose
to prove it. Any new "replace the saved data" code should do the same. (Nov 2026)

**The offline helper asks the network first.** `sw.js` keeps a copy of every game file but always
tries the network first, falling back to the copy after 2 seconds or with no internet. Updates
therefore show at once, and an old cached copy can never be mixed with new files (that caused the
"frozen menu" bug in October 2026, see Traps). Its file list is read from `js/data.js`, so it
never needs editing for a new file.

## Testing and safety nets

**Several nets, each catching a different kind of mistake:**
- `tools/test-all.js` runs every rules test; GitHub runs it on each push and pull request.
- The play fingerprints (computer games and random-move games) prove a change didn't alter play
  when it wasn't meant to. They change only on purpose, and then CLAUDE.md, `tools/test-all.js`
  and the recorded matches are updated together.
- Recorded matches (`tools/replay-test.js`) say which move first plays differently.
- `tools/cards-test.js` plays every card at least once.
- The browser check looks at the real screen at desktop and phone size, and the screen tests
  (`tools/screen-test.js`) click and drag through the game on every pull request. They click
  table pieces even while they gently move, as a player would.
- The balance check warns on a pull request if a starter deck leaves 40–60% wins.

**The balance tool asks more than who wins.** A deck can win half its matches while its champion never
reaches the table. So the same games also say how often players come back, how often each champion's card
is played, and which cards stay in the hand (`tools/winrates.js`). `tools/selftest.js` writes those facts
to a file of their own, never into the lines the play fingerprint is made from, so measuring more can't
look like a change in play. (26 Dec 2026)

**Changes are tried in a lab, not in the game.** `tools/balance-lab.js` changes the cards in memory only and plays
today's version beside each idea. It copies the game for the computer's look-ahead in its own quicker way (about twice
as fast), so before every run it plays five matches both ways and stops if they differ. The game keeps the plain
copy, which can't go wrong when a card gets a new field. In the lab a deck is also judged by a "sharp" player (damage
counts for more, and so does the hit back), so it can't look even only because of how the usual computer plays. Things
that didn't make a better player: planning 3 plays ahead instead of 2 (50.5% of 400 matches), and playing out the
enemy's next attack (52.5% of 80, ten times slower). (27 Dec 2026)

**The Drive backups are proven, not assumed.** `tools/restore.js` rebuilds the game from a
monthly snapshot plus the patches after it and runs every test (tried 22 Nov 2026: identical to
update 29). Images aren't in the backups, because the Drive connector can't carry them.

**Picture comparison photographs both versions on the same machine.** Two computers draw fonts
slightly differently, so stored pictures would raise false alarms. Instead, each pull request
photographs `main` and itself side by side (`tools/picture-test.js`), with animations off and fixed
seeds. A change is a warning, not a failure, because many look changes are on purpose. (Nov 2026)

**Speed is measured the same way, side by side.** `tools/speed-budget.js` measures `main` and the
pull request in turns on the same machine and compares the middle results, because one machine's
speed varies too much from run to run to compare with a stored number. Over budget is a warning:
a feature may be worth some speed, and a person decides. (Nov 2026)

**Accessibility is checked with axe on every pull request** (`tools/a11y-check.js`), plus a
keyboard walk through the menu. The screens live inside one `<main>` area, scrolling boxes can be
scrolled by keyboard, and icons that speak have a role. Text contrast on gradients can't be
checked automatically and is judged by eye. (Nov 2026)

**A test is never switched off to get a green mark.** A red test means something changed; find out
what.

**Page helpers every screen file uses live in `js/dom.js`,** loaded before all of them (`$`, `byId`,
`esc`). A screen file never defines its own copy; the deck builder and the tutorial each had one
(24 Nov 2026).

**Every test file runs by itself, and the rules tests share one kit.** `tools/test-all.js` runs every
`tools/*-test.js` (the browser ones run on GitHub), so a new test can't be forgotten. The rules
tests start from `rulesCode.kit` (`ok()`, `putCard()`) and the card tests from `rulesCode.cardTable` in `tools/rules-code.js` instead of each
keeping its own copy, which had started to differ (24 Nov 2026).

## Working together

**One page to start from.** `docs/status.md` is written by `tools/make-status.js` from the
project's own files (it can't drift), and `.claude/hooks/session-start.sh` prints a short summary
when a session starts: branch, what's being built, what waits on the owner, quick checks. Long
history lives in `docs/done.md`, so `docs/todo.md` stays short to read. (Nov 2026)


**The owner decides what the game is; Claude decides how it's built.** Story, cards, characters,
look and feel are the owner's: Claude offers two or three options and waits. How to build, split,
test and name things in code are Claude's, and Claude says what was decided. See CLAUDE.md.

**A code health review before structural pull requests.** The `architect-review` agent
(`.claude/agents/architect-review.md`) reads a change and reports whether the layers stay apart,
the patterns are kept, files are growing too big or tangled, and the docs are still true. It only
reports and never edits. The owner picked it from buildwithclaude.com for the game's long-term
health, and it was rebuilt around Shardfall's rules because the original was generic (24 Nov 2026).

**Look choices are shown, not described.** The owner decides the look but wants options and
inspiration, so the `look-advisor` agent builds two or three versions on the real game screen with
`tools/look-mockup.js`, which injects each version into a test browser and photographs it; the game
files are not touched until the owner picks. The owner's vision and decisions are kept in the look
book, `docs/look.md`, so new options stay consistent (24 Nov 2026).

**Every change goes through a pull request,** merged once GitHub's tests pass, then backed up to
Drive (`pr-cycle` and `backup` skills). The work branch is restarted from `main` after each merge.

**Held pull requests wait on the dashboard, and the owner merges them with a button.** The
dashboard's pull-request panel reads the open list from the page's own small database, written
only when a pull request opens, merges or closes, because the page can't ask GitHub itself and the
owner didn't want a timed refresh. **Merge to main** saves a request in that database and wakes the
"Shardfall merge from dashboard" scheduled task, which still merges only when every check is green;
the daily run picks up any request that didn't wake it. The request is saved before the wake-up so
a failed wake-up loses nothing. Republish the dashboard without a `capabilities` field, or the
button stops working (`backup` skill) (27 Nov 2026). The weekly inspiration panel works the same
way: the "Shardfall weekly inspiration" scheduled task writes a summary of each run to the same
database, and the page only shows it. Its database rule was added in the one publish that restated
all the capabilities; adding another rule means restating all of them again, never `{}` (19 Dec 2026).

**Each thing is written down in one place, and a tool checks it.** `docs/start-here.md` says where that place is. The README once said
"five starter decks" and "five matches" after the sixth deck and the star map were in, because the same facts were typed in several
places and nobody was told when one changed. So facts live in one home, other pages link to it, and `tools/docs-check.js`
compares what the documents say with the card tables and the folders before every pull request. If a fact has to be repeated,
add it to that tool. (31 Dec 2026)

**New story secrets stay off GitHub.** The repo is public, and removing a line later doesn't remove it from the history. They go in a
private Google Doc (`story-writing` skill). What was already public stays where it is. (31 Dec 2026)

## The owner's decisions that shape the code

- Fight suspense (the block reveal, standoff, on the brink, match point) is looks and pacing only;
  the fights themselves don't change. The Stormbound ideas of units marching on their own, lanes,
  and a hand that refills were turned down or put on hold (19 Dec 2026).
- A champion's card should be played in 20% to 60% of its deck's matches, depending on the deck (26 Dec 2026).
  The owner got there with cheaper champions (27 Dec 2026), not with a champion that arrives by a set turn.
- Champions' starting health shouldn't differ much, because players read more health as a better champion: Soul
  Shepard stays at 28, and 20 is the lowest (27 Dec 2026).
- Shard Sift, a mulligan of up to 2 cards to the bottom of the deck (26 Dec 2026, idea 2 of the weekly
  inspiration study on openings). The opponent's deck and champion are named in the question.
- Card vocabulary: **Fracture** (where a card is from), **Tribes** (what it is).
  Classes (what it does: Warrior, Mage and so on) were removed on 2 Jan 2027: only four cards used them, and a new player had
  one more label to learn. A tribe does that job now; the old list is in `docs/dropped-ideas.md`. In code the fracture is still `group` and the file is `factions.csv` (Nov 2026).
- Card pictures are line art that Claude draws in code (23 Dec 2026, replacing "art is out of
  scope"). They are recipes, not image files, so a new art style can recolour every card; they rest
  until a card acts, because a table of always-moving pictures dropped to 22 frames a second; and a
  card's HTML holds only a marker (`<card-art>`), because full pictures in it slowed every redraw.
  `morphInto()` compares with `withoutArt()`, or an unchanged card would be rebuilt. Sound and
  painted art are still the owner's.
- The phone table is the sideways one that fills the screen, picked 23 Dec 2026 (option A). Playing
  upright, like Stormbound (option B), was turned down (28 Dec 2026): people should turn their phones. The phone-only table of Nov 2026 is a reference only.
- Play a Friend will use Firebase; the counter window will always pause briefly online when the
  other player has spare mana, so the pause gives nothing away (21 Nov 2026).
- Claude merges a pull request once GitHub's tests pass (Nov 2026).
- Breaking the big shard gives you the table (24 Dec 2026): your world covers both halves and your characters have
  +1 Attack for good. Everything that asks whose half it is goes through `landOf()` (`js/board.js`), and the bonus
  is one more part in `eachStatSource()` (`js/engine.js`), so previews, the wind-up's sum and the computer all
  see it.
- Random events (mini shard falls) are not part of normal play: campaign, Play vs Computer and Two
  players have none. They wait for a later "shake-up" mode. The big shard fall stays (27 Nov 2026).
- Going second is made up for in three ways: the first player skips a draw, and the second starts
  with an extra card and a one-time mana token. Starting health belongs to the champion, so a
  champion can be balanced without touching a card (`startingHealthOf()`; ask it, never
  `RULES.startingHealth`, for a real player). (22 Dec 2026)
- Champion leveling means the champions' passive abilities (`CHAMPION_RULES`) level up; a champion
  card never transforms into another version, so no "levelled card" state is needed (27 Nov 2026).
- Combat is attack-and-block, like Magic and Legends of Runeterra (29 Nov 2026): attackers all go
  for the player (or the big shard), the defender picks blockers, several may share one attacker,
  a Tower blocks two, attacking tires a character until its next turn, Challenge pulls in a
  blocker, damage stays. The automatic 3-character Protected rule is off; the skill stays. With
  several blockers, the defender chooses their order and the attacker's blow follows it (29 Nov).
  Challenge may pull in a tired enemy (the owner confirmed it, 29 Nov). After attack-and-block,
  Fighter read 45.4% and the owner chose no Fighter card change.
- Both players falling at once (damage to everything: Fire Storm, Flame Surge, Zombombadier) is a
  draw. A draw counts as neither a win nor a loss on a deck's record (29 Nov 2026).
- Peek is a skill that does its own thing, like Signal: any character with it peeks as it enters
  (it only looks: keep the card on top or put it on the bottom, no draw)
  (`triggerPeek()` in `js/engine.js`), so a new Peek card needs only the word in its Skills column,
  no Effect (2 Dec 2026).
- Every skill has a drawn symbol (`SKILL_ART` in `js/art-pieces.js`, 23 Dec 2026), filed by SkillID so
  the owner's card sheet didn't have to change. IconKey is only the fallback for a skill nobody has
  drawn yet. All symbols go through `skillIconHTML()` or `skillPic()`.
- Two players on one device pass the device before and after blocking, not only between turns, so
  neither sees the other's hand (29 Nov 2026).
- 24 Dec 2026: there is no limit on characters on the table, now or later: Monkeys and future decks live by
  the swarm. Anything that draws the table must cope with a crowd.
- An extra card is bought with spare mana, not given (25 Dec 2026). The hand runs dry late in a match, but a
  hand that refills by itself was on hold because the owner feared mana would get too scarce. Paying 3 mana for a
  card (`payDraw()`, `pay_draw_cost`) uses mana that would be lost, so win rates hardly move. The button stays in
  its place all through Setup and only dims: on a phone, buttons that come and go move the others under a thumb.

- The Scree (27 Dec 2026): every one of them except Milktooth has Infest, a Milktooth bites for 1 (2 was way too
  powerful when the owner played it), Cairn starts at 26 health, and its
  ability levels up on 5 Milktooths at once (counting 8 dead Scree, the first idea, almost never happened).
- Runt (27 Dec 2026): can't attack or block, and never above its printed Attack and Health. It is read from the
  printed card as well as the live skills, because disabling a Runt would otherwise make it stronger.
- Healing can take Cairn's player above their starting health, with no limit (27 Dec 2026): the `overheal` entry in
  `js/rules-champions.js`. Nobody else can.

## Traps already fallen into

- **Don't animate a tilted card.** On the pop-up table the card is tilted in 3D, and while it trembled ("on the
  brink") the browser lost taps on it for a few hundredths of a second. Move the figure, never the card's `.shape`
  (28 Dec 2026; a screen test failed about one time in fifteen, and it was a real lost tap).
- **Hitting a table one row at a time.** Damage to everything finished the first player's row before touching the
  second's, so a Milktooth left by a dying Scree was hit or not depending on who went first. Damage everyone
  first (`hurtCharacter`), then see who falls (`settleDamage`), and test from both seats (27 Dec 2026).
- **A character on the wrong side.** A Milktooth sits in its host's row but works for the other player, so
  "everyone in `p.field.chars`" is no longer "p's characters". Use `crewOf(p)` for a player's own characters,
  `pestsOn(p)` for the Milktooths on them and `masterOf(c)` for who it works for (`js/rules-infest.js`).
  New rules, counts and computer-play code must pick one of these on purpose (27 Dec 2026).
- **A simulation that reads the live files.** A long test of rule ideas ran while the rules were being changed,
  and its later matches used the new rules too. Run it on a frozen copy (`git archive HEAD`) (24 Dec 2026).
- **Two big messages in one place hide each other.** Claiming the big shard showed a banner and a callout at
  the same moment in the middle of the table, so the prize was never readable. Anything with news for the
  player goes through `bigMoment()` (`js/moments.js`), which waits for its turn (23 Dec 2026).
- **The computer ignores what `evaluate()` doesn't count.** It judges a card by how the position looks
  right after playing it. Maximum mana wasn't in the score, so it never played Early Harvest, and win
  rates would have said nothing about the card. When a new card does something new, check in test games
  that the computer plays it (22 Dec 2026; `manaValue()` in `js/ai.js`).
- **Win rates that flatter themselves.** Two ways, both on 22 Dec 2026. Seeds that sit close together
  and repeat between pairings made `tools/winrates.js` say the first player won 59% when fresh games
  said 52%; it now gives every game its own spread-out seed. And champion health tuned and then
  measured on the same matches looked like 47-53%, but fresh matches gave 46-57%. Tune on one set of
  seeds, then quote numbers only from a set that wasn't used for tuning.
- **The order fights happen in is a rule, not a look.** Overwhelm, and abilities that go off when a
  character dies, can give a different result in another order. Fight suspense wanted "the biggest
  fight last"; it gives the biggest fight the longest pause instead and keeps the declared order
  (`js/suspense.js`, Dec 2026). Reordering fights for drama would change who wins.
- **Turning a rule's number to 0 can switch off more than the rule.** `isProtected()` checked the
  "3 characters" number first, so setting it to 0 silently switched off the Protected skill too
  (caught Nov 2026 before release). When a number turns a rule off, test the things that should
  still work without it (`tools/protected-test.js` does now).

- **A duplicate click branch** stopped played cards from being counted. One branch per action.
- **Stale cached files froze the menu** after an update (pull request #9). The stylesheet and
  loader are fetched fresh, and the offline helper asks the network first.
- **A rule that changes the game and then reports "refused"** breaks replays: drawing from an empty
  deck ended the match but said refused (fixed Nov 2026). If a rule changes anything, it must
  report success.
- **The computer used the match's random numbers** for its own choices (fixed Nov 2026).
- **A card-sheet cell starting with `+`, `-` or `=`** is read as a sum by Google Sheets and shows
  `#ERROR!`. Write it with a leading `'`.
- **Words on the screen that repeat a card's numbers** ("Strike 3", "you gain 2 HP") go stale when
  the card changes. Screen words that depend on a card take the number from its play clause
  (`playAmount()` in `js/effects.js`) and their wording from `data/ui_text.csv` (Nov 2026).
- **The rules choosing the words and colours on screen.** Floating words ("EVOLVE!") were written in
  the rules with their colours, so they couldn't be reworded and the screen matched skills by their
  words. The rules now send which one (`emit("text", { uid, say: "evolve" })`); the words are
  `float_<say>` rows in `data/ui_text.csv` and the colours are `FLOATS` in `js/table-effects.js`.
- **A misspelt word in an Effect matched nothing**, silently ("allies.Monky"). Each narrowing word
  is now checked when the cards are read, and a mistake stops the game naming the card.
- **Code that listens for the words shown on screen** breaks when they are reworded: the Grave Robber
  trophy counted the floating word "REANIMATE". Listen for a game event instead (`reanimate`).
- **Renaming a world or tribe** leaves old names in many places (pull request #27 found
  leftovers). Use the `worlds-and-tribes` skill's full list.
- **A green GitHub check can hide a crash** when a step sends its output through `tee`: only the
  last command counts. Such steps use `shell: bash`, which fails on any part of the pipe. And a
  second `npm install --no-save` removes what an earlier one added, so the test tools are
  installed in one command (found on pull request #30, before merging).
- **Looping animations** must be added to the Heavy effects list in `css/style.css`, or phones run
  hot.
- **The computer can make two moves in one step** (strike with a blade, then pick the target). The
  recorded-match tool once checked the table after each step, so the check stored for the first
  move was really the table after both, and a correct replay looked wrong. It now takes each check
  by playing the moves again one at a time (27 Nov 2026).
- **Screen readers and the banner.** The big banner ("Your turn") flashes and hides after 1.5
  seconds, which a screen reader can miss, so `banner()` also writes the words into a hidden
  polite live region (`#sr-live`, class `sr-only`). Anything new that flashes a message should go
  through `banner()` rather than make its own. The hint box is not a live region on purpose: it is
  redrawn on every render, which would make a reader repeat it (27 Nov 2026 run, #47).
- **An old saved match** can lack a newer field and crash (fixed Nov 2026). Every field in `S`
  needs a default in `baseState()`.
- **Checking for a winner after each player is hit** made damage to everyone unfair: the first
  player's fall ended the match at once, so the second player always won and was never hurt, and
  the draw end screen could never show (found in the 29 Nov 2026 review). Damage that hits both
  players at once is dealt with `together` and checked once, after both (`damageEverything()`).
- **A redraw can replace the card you are holding** (fixed 4 Dec 2026). The hand is redrawn by
  patching, and a card whose element is replaced stops hearing the finger, so a dragged card's
  ghost stayed stuck on the screen. `js/input.js` now also listens on the whole page while a card
  is held, and Space and E wait until you let go. Any new "hold and drag" input should do the same.
  The same goes for Escape: dragging an attacker (`dragAtk`) is cancelled by `cancelAttackDrag()`
  (5 Dec 2026), so every hold-and-drag needs its own Escape and cancelled-touch path. A second finger on another
  hand card while one is held is ignored (`handDown`, 6 Dec 2026); before, it replaced the held
  card's record and the first ghost stayed on the screen for good.
- **Buttons that throw a match away ask twice** (8 Dec 2026). In the game menu, Restart and Main
  menu change their words to "Press again…" on the first press and only act on the second (the
  same two-press idea as the save code window). Before, one slip next to Resume lost the match.
  Any new button that abandons a match should ask the same way (`data-sure`, `js/panels.js`).
- **A glow switched on by a tap flashes on phones** (fixed 8 Dec 2026). With Heavy effects off (every
  phone at first), looping animations play once, so a pulse added by a class (`.attackable`) plays one
  flash each time the class comes and goes. The attackers being blocked were also dimmed as "spent",
  and the pulse's brightness replaced the dim, so on every tap the whole enemy row went dark, bright,
  dark: cards seemed to vanish and come back. Don't dim a card that the player is meant to tap, and
  look at a new state with Heavy effects off. A related lesson from the same playtest: when a tapped
  piece stays picked for a second tap (a Tower's second attacker), its picked look must win over any
  other glow, and tapping it again must not undo what it already did.
- **Cards that set each other off can loop forever** (found 21 Dec 2026 while testing draft cards in a
  copy). `levelUp()` tells every other character through `allyLevelUp` straight away, so a card that
  answers a Level Up with a Level Up never stops once Boss Level (no level cap) is on the table, and
  the game freezes. The owner decided against a reaction limit for now. So before adding a card that
  reacts to something, check that what it causes can't lead back to what it reacts to, and try two
  copies of it together.

**Slow glows on tilted cards.** On the pop-up table a mass attack on a slowed phone first ran at 10 to 12
frames a second. The `drop-shadow` filter around each tilted card cost the most. They use a `box-shadow` in
the state's colour (`--gc`) instead, and with that and ready-made figure pictures the same attack runs at
about the flat table's speed or better. Measure before guessing: the drawings looked like the main cause,
and weren't. (24 Dec 2026)

**Setting a CSS variable on the whole page during an animation.** It makes the browser work out the style of
everything again. Pictures the board names once can live there (`figureVar`); a moving figure is handed its
picture directly. (24 Dec 2026)

**An animation that plays again after a hit.** When a class such as `hit` swaps an element's animation and
goes away, the element's first animation starts over. The pop-up is on the picture inside the figure, and what
happens to the figure is on the figure. (24 Dec 2026)

**A box bigger than what you see steals taps.** In a crowd on the pop-up table the cards are drawn small, but
each box stayed full size, so the front row's empty boxes lay over the back row: some cards couldn't be
tapped at all. It was missed because the tests asked for a card by its name and clicked "anyway". To test taps, tap
where the player sees the card and ask what is there (`elementFromPoint`), with a full table. (24 Dec 2026)

**Health before and after isn't the damage.** The fight preview showed "−0" and "−−3" for characters that fall
and come back (Reanimate) or grow during the fight (Soul Shepard). (24 Dec 2026)

**The menu can't scroll, so check its height as well as its width.** On a phone held sideways the "What's new"
line sat 33 pixels below the bottom of the screen and nobody could tap it. The test only checked the menu's
width. The doors' pictures now shrink with the screen height (`--pic-h` in the short-screen rules of
`css/style.css`), and the phone menu test checks that the doors, the buttons and that line are all on the
screen. (25 Dec 2026)

**A window that opens as a match starts needs the same first-moment guard as the table.** Shard Sift
opens at once, so the second tap of a double tap on Begin landed in it and picked a card. Its clicks are
ignored for the same first third of a second as the table's (`U.matchAt`, `chooseClick()` in
`js/panels.js`). GitHub's test machine is faster than that, so its press on Done was ignored and 41 screen
tests waited forever: a screen test waits out the first moment first (`pastFirstMoment()`). (26 Dec 2026)

**A window that shows a whole hand can't have cards of a fixed size.** On a phone held sideways, player 2's
seventh card wrapped onto a second row and pushed Shard Sift's Done button out of sight. The cards there now
take the biggest size that fits the screen in one, two or three rows (`.sift-cards` in `css/style.css`; the code
only passes how many cards there are). It measures the screen in `dvh`, the height you really see: `vh` on an
iPhone also counts the part behind Safari's bars. (26 Dec 2026)

**The star map only draws; the campaign decides.** `js/star-map.js` is told which worlds are mended and
moves them; it never reads or saves progress. `js/campaign.js` compares the champions beaten
(`campaign`) with the worlds already seen mending (`mendedWorlds`) and plays what is missing, one after
another, the next time the map opens. So a win followed by "Main menu", or a page closed halfway, never
loses the moment. (29 Dec 2026)

**A mending plays even with Heavy effects off or reduced motion.** At rest the map follows both and holds
still. The owner's own computer asks for less motion, and a mock-up that obeyed it everywhere showed him
nothing: worlds jumped to mended and the ending never played. The mending is the reward, happens once and
can be skipped, so it always plays; reduced motion leaves out the shaking, the white flash and the worlds
being thrown outward. (29 Dec 2026)

**No `html:has(...)` or `body:has(...)` in the style sheet.** A rule that starts at the top of the page makes the
browser check it again after every change anywhere, so one line that hid the menu behind the star map made
each redraw of the table 23% slower, in matches that never show the map. GitHub's speed budget caught it. Put
a class on the element instead. (29 Dec 2026)

**The campaign is saved as the champions beaten, not how many.** Worlds open in steps and can be beaten in
different orders, so a number no longer says which. Save version 2 turns the old number into the list.
A new champion can now go anywhere in the order without moving anyone's progress. (29 Dec 2026)

**A trail is data; its screen knows no world.** `js/trails.js` says what stands on a trail, where, what opens it
and what is said there; `js/trail-map.js` only draws and walks it. The next world is a new entry in `TRAILS` and a
land in `js/art-trails.js`. A world with no entry still opens its champion's story card, so trails can be added
one at a time. A stop opens when any **one** of the stops it `needs` is done, which is how a path splits and
joins. (30 Dec 2026)

**A trail's map stays put and its land overflows.** The stops stand on a 1280 x 720 stage that always fits the
screen; the picture behind is drawn wider and taller than that. So nothing is cropped on a long phone and there
are no empty bars on a square window. (30 Dec 2026)

**A small fight gives no trophies.** With 10 to 15 health to beat, "win without being hurt" would be handed out on
the first stop. `trail` is its own row in `MATCH_TYPES`. It isn't in the deck's record of wins either, which
one trophy reads. It does count for deck mastery, because the owner wants
campaign matches to earn progress. (30 Dec 2026)

**Hard decks beat high health for short matches.** With plain villager decks the computer in the player's seat won
98 to 100% even at 18 health. The approved 10, 12 and 15 health stayed, and stronger decks brought it to 94, 92 and
95% (1,020 matches each; lowest deck 89%, highest 98%).
(30 Dec 2026)

**Long windows on a short screen pin their button.** On a phone held sideways (under 520 px tall) Trophies, What's new and
Settings scroll as one window and `css/style.css` pins their last button row to the bottom; before, Close sat below the fold with
no Escape key to fall back on. A new long window should join that rule (a test at 568x320 checks the three). The save code and deck code windows joined it on 1 Jan 2027 (they hold text boxes, so the rule finds them by `.save-code`). The Welcome window joined it on 2 Jan 2027: its buttons and the Skip link sit in one `.welcome-end` row so they pin together (Skip used to follow the button row, so pinning the buttons left it below the fold).
(31 Dec 2026)

---

Last checked: 2027-01-02 (guide pictures and the find-everywhere tool, pull request #138): nothing new to add.
