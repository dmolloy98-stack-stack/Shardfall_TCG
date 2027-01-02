# Done

The history of finished work, newest first, moved here from `docs/todo.md` so the to-do list
stays short. Each entry keeps the owner's decisions, because they explain why things are the way
they are. (What changed for players is `data/whats_new.csv`; why the code is built as it is,
`docs/how-it-was-built.md`.)

## Class removed from the game (2 Jan), built

The owner asked what else defines a card besides tribes and classes, then decided to drop Class: one less thing to learn, and only four cards
used it. **Sensei and 5th Degree Master help all Martial Artists** now, and Dojo and Fight Choreographer say "Martial Artist" instead of
"Fighter". Master Rat and his Turtles lose those bonuses. The old list is in `docs/dropped-ideas.md`.
The owner asked for a check that it was gone everywhere: five guide pictures still showed class badges (fixed in Update 138). So there is now
a tool that looks in every corner, `tools/find-everywhere.js`, and the `add-or-remove` skill.
In 3,000 fresh computer matches each way (1,000 for each deck, give or take 3 points), Fighter went from 46.9% to 49.9% and every deck
stayed within 42% to 56%. IP Man's card is played a little less, 24% of matches (29% before).
Claude's own choice, for the owner to overrule: Sensei's +1 counts for himself too, because he is a Martial Artist.

## The Champion intake form (1 Jan), built

The owner asked for a form for new champion ideas, in Google Sheets. It has ten questions anyone can answer, optional detail, a review
Claude fills in, and the owner's call (Approved, Later or No). He approved the layout and added the act question, because the act
decides who a champion cares about. Flinder is the first one on it. Steps: the `worlds-and-tribes` skill.

## The documents reorganized (31 Dec), built

The owner asked for a set of documents a new team member can use without asking.
- **One way in:** `docs/start-here.md`, with a path for each job, a "where is it?" list and a glossary. The README is short now.
- **One home for each thing:** deck guides in `docs/decks.md`, every file's one-line summary in `docs/code-map.md`, full plans that were
  turned down in `docs/dropped-ideas.md`, and the differences from the Lua version at the end of this page.
- **Story secrets** (owner's pick): new ones go in a private Google Doc; `docs/world.md` stays the master for everything else.
- **Two new skills:** `card-budget` (what stats a card should have for its cost) and `new-mechanic` (adding a new kind of rule).
- **It keeps itself true:** `tools/docs-check.js` compares the documents with the game before every pull request.

## Simple's trail (30 Dec), built

The first trail inside a world: 6 stops and 1 secret. The owner liked that the stops "look pretty simple, like the deck is supposed
to be played", but found the storytelling overall lacking. It was nearly all clues, with nobody to care about. So **the Simple
Wanderer** now runs through it, and gets out at the end (owner's pick; it turns up in later worlds). Every word was approved.
- **Stops:** Simple Farmer (10 health), then the edge of the village (story) or Simple Swordsman (12), the scarecrow (a turnip
  card back), Simple Defender (15), The Simplistic, and a cellar in the hill that opens after the Defender.
- **Writing tools:** the `story-writing` skill gained a critique and a first-time reader, adapted from a free GitHub project.

## The campaign's star map (29 Dec), built

The owner's idea: a mix of how Destiny travels between worlds, Legends of Runeterra's campaign, and Mario and Sonic's maps.
He picked floating worlds from three star maps, then asked for them "more cracked and broken, with falling shards like the
main menu", and picked the version with the whole sky cracked.
- **Worlds open in steps** (Update 128): The Simplistic; then The Man Ape and IP Man in either order; then Boss Level; then
  Soul Shepard and Cairn in either order.
- **Smoke comes out of the cracks**, gray, green and purple. It is the unknown thing.
- **Beating a champion mends its world**, very obviously: it slams together, gold light seals its crack, the shard pulls
  itself together, and the next worlds light up. The smoke is pulled into the shard (owner: "Sure").
- **The ending:** all is healed for about three seconds ("long enough"), then the shard explodes and everything breaks again,
  and another sky begins to crack.

## Champions played more often, and even starter decks (27 Dec), built

The owner's goal: a champion's card is played in 20% to 60% of its deck's matches, depending on the deck. Three were below
it (The Man Ape at about 1 match in 10).
- **Cheaper champions (Update 117):** The Simplistic 6 (was 8), The Man Ape 5 (was 7), Boss Level 5 (was 7). Picked over a
  champion that arrives by turn 5. Soul Shepard stays at 5: at 6 the Zombie deck fell to 34% wins.
- **Even decks (Update 117), option A:** The Simplistic starts at 24 health (was 26), The Man Ape at 20 (was 22), IP Man at
  27 (was 23); Boss Level stays at 29 and Soul Shepard at 28. **Funeral Procession costs 2** (was 3), and the Monkey starter
  swaps 1 Fat Monkey for a third Gorilla. In 6,000 fresh matches: Simple 52%, Monkey 52%, Zombie 49%, Fighter 49%, Digital
  49% (in 3,000 with only the cheaper champions: 57%, 60%, 42%, 43% and 49%). Champions are played in 30% to 55% of matches.
- The 6,000 are two runs of 3,000. Zombie won 51% in one and 46% in the other, Fighter 47% and 52%, with nothing changed:
  even 3,000 matches can be 2 or 3 points off for a deck.
- The owner's words on health: players will see more health on a champion and assume it is better, so champions shouldn't
  differ much. Soul Shepard stays at 28, and 20 feels like the lowest.
- Not picked: option B, The Man Ape at 18 with the Monkey deck as it was (47% to 52%, just as even).
- Tried and dropped: Fat Monkey at 1/2 (even, but the same card as Chimp), Fat Monkey at 0/3 and Baby Monkey at 0/1
  (Monkey fell to 46-47%), Lurker at 1/2 and Hungry Corpse at 2/2 (no real help for Zombie), Soul Shepard with 30 or 35
  health.
- Still one-sided: Monkey beat Fighter about 2 times in 3 in a small early test.

## The match intro, "Worlds collide" (26 Dec), built

After a couple of games the owner asked for a loading screen that says you are going into a match and which champion
you face, like MTG Arena or BTD Battles, and for a Shard Sift animation, each as options to choose from.
- **Worlds collide (Update 113)** plays before every match, about 3.5 seconds: the enemy's world falls in from above
  and yours from below, they crash along the crack, both champions land, ribbons name them with their deck and
  health, and the picture gives way to the table. Picked over "Face-off" and "Out of the shard".
- The owner's answers: a tap skips it (any key does too), and it plays in the campaign, after the story window.
- The match waits for it: "Your turn", Shard Sift and the computer all start when it is over.
- **Shard Sift plays "The hungry sky" (Update 114)**, about 3.4 seconds. The owner liked "The void" and "Shatter and
  join", asked for three more versions of each, and picked 1A. The sift is done before the show starts, so skipping it
  changes nothing. All nine versions stay on the options page (https://claude.ai/artifact/ESQ2SLDJ1EArTjZzZTKKWR).

## Shard Sift (26 Dec), built

From the weekly inspiration study on openings (26 Dec 2026), the owner liked only idea 2: a mulligan.
- **Shard Sift (Update 111).** At the start of your first turn, tap up to 2 cards in your opening hand to
  send them to the bottom of your deck, and draw that many. Tap none to keep the hand. The window names
  the opponent's deck and champion. `sift_max` in `data/game_rules.csv` sets the 2 (0 turns it off).
- In 1,200 computer matches each way, the starter decks win 46% to 54% (47% to 55% before) and the first
  player 52% (51%).
- **It fits a phone (Update 112).** The whole hand and Done show without scrolling, with 6 or 7 cards, sideways and
  upright. The cards are as big as the screen allows, so 7 are a little smaller than 6. (The owner asked, 26 Dec.)
- Not picked from the same study: Opening Rift, Opening Vows, The First Crack, Dawn cards, and the
  "Bottom of the Barrel" sample card.
- Claude's own choices, for the owner to overrule: the second player sifts at the start of their own first
  turn (so on one device the hand stays hidden, and they have seen the first player's turn); you draw before
  the sent cards go under the deck, so they can't come straight back; off in the tutorial; the computer
  sends back its most expensive cards costing 5 or more (never its champion) when it holds fewer than 2
  cards costing 2 or less; the words in the window and its Done button.

## An extra card for 3 mana (25 Dec), built

The owner ran out of cards in long matches and felt he had no options. Tests showed why: one draw a turn while
mana keeps growing, and only one card in the five starter decks says "draw a card". From about a player's 8th
turn, 1 turn in 10 starts with one card or none, and 7 or 8 mana.
- **Extra card (Update 109).** Once in each of your Setup steps, pay 3 mana to draw a card. He picked it from
  three ideas. In 1,200 computer matches each way, the starter decks win 47% to 55% (45% to 55% before) and the
  first player 51% (50%).
- Not picked: a second card when your turn starts with an empty hand, and real draw cards in every deck.
- Claude's own choices, for the owner to overrule: the button's name, place and glow, only in Setup, never into a
  full hand or from an empty deck, and that the computer only pays when nothing in its hand can be played.

## The big shard takes the table (24 Dec), built

The owner asked if the big shard could do more to the whole field, and picked one of four ideas.
- **Your world takes over (Update 107).** Whoever breaks the big shard gets both halves of the table, and all
  their characters have +1 Attack for the rest of the match, on top of the card and the champion's bonus. In
  1,800 computer matches with the old rule and 1,800 with the new, the shard is broken in 59% of the matches it
  falls in (it was 53%) and the breaker wins 65% (57%). The starter decks are about as even as before: 44% to
  59% (44% to 57%). The first 600 matches made them look more even than that, and the owner was told so before
  the longer test showed otherwise.
- **A bigger deal that it is there (Update 107).** Its shadow, its fall, its size and light, and what the table
  does when it breaks (`docs/look.md`).
- Not picked (600 matches each): a blast that hurts the other side when it breaks, +1 Attack for everyone while
  it stands (it was broken less often), and a shockwave when it lands (it knocked out half of a Monkey side).

## Pop-up table (24 Dec), built

The owner's idea, from the card game in *Adventure Time*. He saw three versions of a mock-up first and picked
pop-up figures over real 3D models. It is a switch in Settings, off to start with; the flat table stays.
- **Characters stand up off their cards (Update 104).** The table tilts back, and the characters always face
  the player (the owner's pick).
- **Each world attacks in its own way, and each champion has its own big attack (Update 104).** The owner
  wanted attacks split by world, and the champions to feel special. Claude drafted the moves and their names.
- **No limit on characters (Update 104).** The owner's rule: Monkeys and future decks live by the swarm. Past
  five a side the waiting characters lie down, a big crowd sits in two rows, champions always stand, and
  attackers nobody blocks charge together.
- **A crowd is easy to tap and read (Update 106).** The owner's first match on it showed two problems. Cards
  in front caught the taps meant for the ones behind (Claude's bug: some couldn't be tapped at all), and the
  attackers standing in front hid the numbers behind. He picked small figures in a crowd, from three mock-ups.
- Claude's own choices, for the owner to overrule: a champion's whole attack plays on its first attack of the
  match and on a finishing blow, otherwise a quick version; the cut-off of five; the scenery.

## Champions in the big moments (23 Dec), built

- **Champions jump in when they level up, and hold up the shard when you claim it (Update 102).** The words
  that say what the shard gave you can be read now. The computer's aiming arrow, the home shards and the
  picture that shows when the link is shared are new too.
- **Two new winning poses (Update 101).** The owner asked for The Simplistic's thumbs up and Soul Shepard's
  wicked grin. The grin is a false trail (clue log in `docs/world.md`).
- **Pictures in the windows that only had words, and the dashboard's new look (Update 103).** The welcome,
  your champion's ability and the big shard's rules.

## The whole game in line art (23 Dec), built

The owner picked bold line art (thick ink over flat colour) from three styles, one style for every deck, and
asked for everything to match: "everything needs the new art style to keep consistent". Other styles will be
something to unlock (`docs/todo.md`). The look decisions are in `docs/look.md`.
- **Every card has its own picture (Update 91).** All 133 cards. They move when the card does something, and
  the five champions fill their whole card.
- **The Two Worlds board (Update 92).** The owner's pick of three: each half of the table is that player's
  champion's home.
- **The health shard and the other table pieces (Update 93).** Crystals, the big shard, Protected, card backs,
  the deck, the graveyard and the buttons.
- **The menu's falling shards and the skill symbols (Update 94).** Every skill has its own small picture.
- **The opening story in pictures (Update 96).** One for each line; the words are the same.
- **The end screens, campaign map, menu, trophies and badges (Update 98).** Also the app icon. The emoji are
  gone.
- **Hits, deaths and the five older boards (Update 99).** Each world throws its own things.

## A bigger table on phones, and small fixes (22 and 23 Dec), built

- **Cards almost twice as big on a phone held sideways (Update 97).** The owner's pick (option A): the table
  fills the whole screen, with health, mana, deck and graveyard in panels at the left.
- **The campaign's Fight button fits on a phone (Update 100).** Update 98 had pushed it off the screen.
- **The tutorial can't get stuck any more (Update 96).** It could stop for good after a block, depending on
  how fast you tapped. That had been possible since Update 80.
- **A quick double tap no longer confirms the "press again" buttons (22 Dec, pull request 85).** Such as
  Restart, Main menu and Start over.

## Signature cards (22 Dec), built

From the Magic Spellslingers study (idea 6): each champion has one card that helps its ability and
that only a deck with that champion can use. (Spellslingers had three each; the owner wanted one.) He
approved the five samples and their stories: **Early Harvest** (The Simplistic), **Call the Cousins**
(The Man Ape), **Come and Spar** (IP Man), **Continue?** (Boss Level) and **Funeral Procession** (Soul
Shepard). None of the stories hides a clue.
- A deck can hold 4 copies, like other cards (the owner's pick, over 2 like a champion).
- **Each starter deck has 4 copies.** The owner asked whether that is too much, so it was tested, 320
  games for each version: fine for four of them, but at 2 mana Call the Cousins took Monkey from 51%
  to 73% (68% with only 2 copies, and still 67% at 3 mana). He picked 4 mana, which gives 54%.
- Taken out to make room: Simple 2 Helm, Nope for One, Simple Barkeep. Monkey Ape, Banana, Arboreal
  Intelligence, Smart Monkey. Zombie Infection, Village Gravedigger, Sneaky Skinbag, Plaguemancer.
  Fighter 2 Black Belt Student, Bo Staff, Bite the Ear. Digital Hacker, Packet Sniffer, Gymfluencer,
  Pro Gamer. They were among the cards that helped their deck least in 1,500 games.
- **All five tested together, then Boss Level raised to 29 health.** In 2,000 fresh games: Monkey 57%, Zombie 56%, Simple 50%, Fighter 45%, Digital 42%,
  and the first player wins 51%. Digital was the weakest, so the owner raised Boss Level's starting
  health from 27 to 29 the same night and asked for no new test games. (These win rates are from
  before that. By the usual rule of thumb, 2 health is worth about 4 points.)
- The computer now knows that maximum mana is worth something. Before, it never played Early Harvest.

The same day the owner settled the last two questions about **Plot** (see `docs/todo.md`): the
opponent's view of your mana stays the same until your next turn, and a face-down Plot counts toward
the backline limit.

## Going second, champion health and home shards (22 Dec), built

From the Magic Spellslingers study (Drive doc "Shardfall – Magic Spellslingers game study"). The owner
went through its eight ideas and picked three to build now:
- **The player who goes second starts with 7 cards** instead of 6. He is fine with the second player
  being slightly ahead.
- **Each champion has its own starting health** (StartingHealth in `data/champion_abilities.csv`); a
  deck with no champion stays at 25. The numbers can be tweaked later. The study's
  numbers were measured before Update 86 rebuilt the starter decks, and no longer fit (Fighter had gone
  from weakest to one of the strongest), so the owner picked re-tuned ones the same day: The Simplistic
  26, The Man Ape 22, Soul Shepard 28, IP Man 23, Boss Level 27. In 2,000
  fresh computer games: Zombie 57%, Monkey 52%, Fighter 49%, Simple 47%, Digital 46% (with 25 each it
  was 42-62%), and the first player wins 52%. (The owner was first told 47-53%. That came from the same
  matches the numbers were tuned on, which flattered them.)
- **A home shard for each deck**, like Spellslingers' lands: the Steady Shard (today's mana, the
  default) and the Restless Shard (a 30% chance each turn of a card instead of mana growth). Two to
  start with; he thinks there could be three standard ones, and isn't sure worlds or champions need
  their own. The Restless Shard starts at a player's turn 6, because in tests an earlier start was a
  bad trade (Simple lost 16 points of win rate from turn 4). The computer always brings the Steady Shard.

The rest went to `docs/todo.md`: signature cards (samples to review), and Plot, Case Files, poison
and borrowed shards as deck ideas.

## Stories for the 15 new cards (22 Dec), built

Claude drafted one line for each card and the owner approved all 15 as written. Two hide a clue
(Simple Baker and Harvest Bot; see the clue log in `docs/world.md`). The owner saw a version of
Harvest Bot with no clue and kept the one with it.

## 15 new cards and rebuilt starter decks (22 Dec), built

From the Bazaar study. The owner asked for one linked card per world (a combo with how that world's
deck already plays) and two cards per deck that talk to two worlds, then approved all 15 drafts and
asked for the decks to be optimized for the best cards. The cards needed two new ability words,
`allyEnters` and `allyDies`. The decks came from about 50,000 computer-vs-computer games: random
versions first, to measure how much each card helps, then better and better versions, then milder
ones of the strong decks so no starter runs away. Kept on purpose: each deck's style, one
champion, plenty of cheap cards, at least 16 Rally cards in Monkey. Cyber stays the weakest: no
version of it with today's cards did clearly better. Not in any starter, because
they lowered its win rate: Monkey Swordsmith, Backup Ghost, Cybernetic Trainer, Village Blacksmith,
Harvest Bot and Button Masher.

## Weekly inspiration on the dashboard (19 Dec), built

The owner set up a weekly scheduled task, "Shardfall weekly inspiration" (Saturdays about 2 am
Arizona time), that studies other card games and emails him ideas for Shardfall. At his request
the dashboard now has a "Weekly inspiration" panel with a short summary of the latest run (date,
focus, headline idea, the ideas, games studied, games to play) and a link to the inspiration log
sheet, where he marks each idea Yes, No or Later. The task writes the summary to the dashboard's
own database after each run.

## Fight suspense (19 Dec), built

From the Stormbound ideas: the owner wanted the suspense of units killing or damaging each other,
not a board that moves by itself, and picked all four. Looks and pacing only, in `js/suspense.js`:
the block reveal (blockers step in one at a time, NO BLOCK on an unblocked attacker), the standoff
before a fight where a card falls or the attack's biggest fight (health counts down, BARELY! on 1
health), on the brink (cracks and a tremble in the Battle step; the player braces for a big attack),
and match point before the winning blow. Tap to skip; shorter with Heavy effects off. Fights keep
the order the attacker chose: reordering them ("biggest last") would change results, so the
biggest fight gets the longest pause instead.

## Bigger tap areas on the Almanac and the Back buttons (14 Dec), built

On a phone the Almanac tabs and filter chips (32-33 px tall) and the Back buttons (38 px) were smaller
than the 44 px the game aims for. They look the same, but each now has an invisible thumb-sized area
around it (same trick as the table buttons; chips stop at 40 px so rows never overlap). Only on touch
screens. Covered by a phone screen test.

## Back on the deck-choosing screen (11 Dec), built

The browser Back button (and a phone's back swipe) on Quick match, Two players and My Decks used to leave
the whole page. It now returns to the three doors. Covered by a screen test.

## Zombie changes undone — the owner's call (29 Nov), built

After the champion level-ups (#48) Zombie read 57.5% (60.6% in GitHub's quick run), so the owner had
the 27 Nov Zombie changes undone: Sneaky Skinbag costs 4 again, Hungry Corpse is 2/1 again. In 2,000
games: Digital 55.8, Monkey 54.3, Fighter 48.3, Simple 47.8, Zombie 44.0; first player 57.3%.

## Champion level-ups — the owner's design (28 Nov), built

- **The Man Ape:** Chest Thump levels up (named Troop Tribute by Claude; the owner may rename it)
  once 4 of the player's Monkeys have died, in fights or sacrificed. Then the +1 Attack works on
  both players' turns.
- **Soul Shepard:** Keeper of the Fallen counts every character that dies (is sent from the table to
  a graveyard), either side. The first 10 give +1 Health; then it levels up and each gives +1 Attack.
- **Boss Level:** unchanged; its phases already work as a level-up.
- Win rates (2,000 games): Zombie 57.5% (was 52.3), Digital 51.8, Monkey 50.8, Simple 45.5,
  Fighter 44.5; first player 57.3%.

## Zombie balance — chosen by the owner (27 Nov), built

With random events off, Zombie won only 38%. Of six changes tested, the owner picked both of the
two that helped: Sneaky Skinbag costs 3 (was 4) and Hungry Corpse is 2/2 (was 2/1). In 2,000
games every starter now wins 45–53% (Digital 53.3, Zombie 52.3, Monkey 52.0, Simple 47.8,
Fighter 44.8); the first player wins 57.2%. Champion leveling was also settled: the passive
abilities level up, the champion cards don't (see docs/todo.md).

## Events off, deck codes and code tidying — chosen by the owner (27 Nov), built

- **Random events off in normal play.** Campaign, Play vs Computer and Two players have no mini
  shard falls; they wait for a later shake-up mode. When on, an event lasts two rounds so both
  players get it. The big shard fall stays.
- **Deck codes.** The deck builder's Deck code button shows the deck as one line of text to copy,
  and "Use a deck code" (there, and in Create your own deck) opens a pasted code as a new deck.
- **Code tidying from the 24 Nov review:** the table's fixed button places are in `L`; every field
  of `U` is declared in `js/ui.js`; the board skins are `css/skins.css`; `cards-test.js` and
  `card-equivalence.js` share their card table (`rulesCode.cardTable`). No play or picture change.
- Found on the way: the recorded-match tool stored a wrong check when the computer made two moves
  in one step (a blade strike); fixed.

## Protected look that hints at the Shardfall — owner's idea, built 24 Nov

The owner's idea: the Protected runes and the shell on the health gem should hint at what caused
the Shardfall, and clearly belong together. The look advisor offered three versions on
https://claude.ai/artifact/Dx8gNozoyzmjKntUztDwGK (A pixel runes, B loading ring, C level-up
marks). **The owner picked B**, because it cuts visual clutter. A band of light fills the ring
around a Protected card and stops at 99%; tick marks replace the runes; the shell's shards light
one by one and one never lights. Logged in the clue log (`docs/world.md`) and the look book
(`docs/look.md`).

## Round three — chosen by the owner (23 Nov), built

The owner picked 5 to 18 of the "what's next" list. Nothing here changes how the game plays.

5. **Built (23 Nov).** **Finish splitting the rules file**: combat, turns and phases, and playing cards in their own files.
6. **Built (23 Nov).** **Plain-English errors when card data is wrong**, on screen and in GitHub's tests.
7. **Built (23 Nov).** **An "explain this Effect" tool**: a card's Effect text in plain English.
8. **Built (23 Nov).** **A permanent "same play" check** for card changes (old and new versions side by side).
9. **Built (23 Nov).** **One command for "play is meant to change"**: fingerprints and recorded matches together.
10. **Built (23 Nov).** **Small upkeep**: GitHub's building blocks updated before they stop working.
11. **Built (23 Nov).** **A "project at a glance" page** (`docs/status.md`), rewritten by a tool with each pull request.
12. **Built (23 Nov).** **Split the to-do list**: finished work in `docs/done.md`, live items here.
13. **Built (23 Nov).** **A short summary when each session starts** (branch, tests, waiting on the owner).
14. **Built (23 Nov): https://claude.ai/artifact/VC8opzKwdKLh5srrGCBwcr.** **A "Shardfall dashboard" for the owner** (a claude.ai page), updated with each pull request.
15. **Built (23 Nov).** **`ability-words` skill**.
16. **Built (23 Nov).** **`move-words` skill**.
17. **Built (23 Nov).** **`bug-report` skill**.
18. **Built (23 Nov).** **`ci-check` skill**.

## Background improvements, round two — chosen by the owner (22 Nov), built

The owner picked all thirteen. Build order: 3, 7, 13, 12, 5, 6, 8, 4, 1, 2, 10, then 9 and 11,
which need the owner. Mark each one built as it lands.

1. **Built (22 Nov): js/ui.js split into ui.js, board.js and input.js.** **Split the screen code into smaller files** by job. Nothing on screen changes.
2. **Started (22 Nov).** **Player words move into the editable word table** (`data/ui_text.csv`), a screen at a time.
   Done: the start menu, Settings, the save code window, the game menu, What's new, the
   "Something went wrong" window, the "pass the device" screen and the end of a match.
   Still in the code, one screen at a time from here: the deck builder, the Almanac and card
   details, the battle log and hints, the board's buttons and prompts, the campaign and trophies,
   the champions' lines, the tutorial, and the intro.
3. **Built (22 Nov).** **A version number and "What's new" list in the game.**
4. **Built (22 Nov): five of seven; Simple Messenger and Digital Drainage stay as code.** **General ability words for the last seven one-off cards** where a pattern is reusable.
5. **Built (22 Nov).** **Automatic screen tests** on every pull request.
6. **Built (22 Nov).** **Picture comparison**: screenshots flagged when they change unexpectedly.
7. **Built (22 Nov).** **The card sheet checks itself against the game** (a tool listing differences).
8. **Built (22 Nov).** **A speed budget**: GitHub warns when loading or a turn gets noticeably slower.
9. **Prepared (22 Nov): `docs/real-phones.md`.** **Real phone testing.** Waiting on the owner to apply for
   BrowserStack's free open-source account. Automatic runs come after, from its current instructions.
10. **Built (22 Nov).** **Accessibility check** (contrast, sizes, keyboard), with simple fixes. Fixed: the
    What's new list and the battle log can be scrolled by keyboard, the computer's "thinking" dots
    speak properly, and the screens sit in one main area. Not checkable automatically: text
    contrast on gradients (most text); judge it by eye.
11. **Planned (22 Nov): `docs/play-numbers.md`.** **Anonymous play numbers.** Needs the owner's decisions
    on what to collect (three questions in the plan), and the Firebase project. Nothing is collected.
12. **Built (22 Nov).** **One-button restore** from the Drive backups, proven by running every test.
13. **Built (22 Nov).** **A "how this was built" guide** (`docs/how-it-was-built.md`): the why behind the code. Kept
    current with every change that involves a "why" (CLAUDE.md, `pr-cycle`).

## Behind-the-scenes groundwork for long-term growth — chosen by the owner (20 Nov), built

The owner picked all twelve. Nothing here changes how the game plays. Build order: 1+2, 9, 6, 7,
8, 10, 4, 5, 3, 11, 12. Mark each one built as it lands.

1. **Built (20 Nov).** **Every move written down as a short note** (a move list). With the match seed it replays a
   match exactly. Needed for Play a Friend, recorded test matches and bug reports.
2. **Built (20 Nov).** **One front door for moves.** Taps, the computer and the tutorial all send moves through one
   entrance into the rules; a friend's moves online will use it too.
3. **Written (20 Nov): `docs/online-play.md`.** **A written plan for hidden cards online**, so a browser can't peek at the other hand.
4. **Built (20 Nov).** **Champions, events and shard bonuses in their own files**, so a new one is "add a file".
5. **Built (20 Nov).** **More words in the card ability language**, so fewer future cards need custom code.
6. **Built (20 Nov).** **A test that plays every card at least once.**
7. **Built (20 Nov).** **A version number on saved progress**, with an upgrade step for old saves.
8. **Built (20 Nov).** **Save code: export and import progress** (copy a code, paste it on another device).
9. **Built (20 Nov).** **Recorded test matches** (needs 1), replayed in every test run.
10. **Built (20 Nov).** **"Copy bug report" button** when the game hits an error (seed and moves).
11. **Built (20 Nov).** **Balance check on every pull request** (warn if a starter deck leaves about 40–60% wins).
12. **Built (20 Nov).** **Quicker loading and offline play** (one bundled file; add to home screen).

## The big shard fall — built (17 Nov)

Built from the owner's design: once a match in round 8 a 10-health shard (15 at first; lowered to 10 after balance tests) falls into the middle of
the table; whoever breaks it draws a card (2 with no champion; it was +5 and +10 health at first) and gets their champion's bonus. The
random events became "mini shard falls" in rounds 4 and 12 only. The table cracks and glows after the
big fall. Chest Thump replaced The Troop Remembers and Boss Phases replaced LEVEL UP.

## Random events every 5 rounds — built

Built on the owner's decisions: an event every 5 rounds (rounds 6, 11, 16 ...; a round is one
player's turn), announced two rounds ahead with a one-line description, lasting one round.
The four events the owner chose: Spell Surge, Tremor, Windfall, Amplified Areas (names are
working names; the owner can rename them in `data/events.csv`). More events are the owner's
design; each needs code in `js/rules-events.js` (it was `js/engine.js` when this was written).

## Champion abilities — built, first tuning done

All five champions have an ability, from the owner's choices: The Simplistic (Humble Beginnings),
The Man Ape (The Troop Remembers), IP Man (The Bow), Boss Level (LEVEL UP), and Soul Shepard
(Challenge, and +1 Health for every Undead that dies, either side, from turn one; no levels).
They work from turn one without the champion on the table. The tutorial explains them on two
pages near its end. Words: `data/champion_abilities.csv`. Rules: `js/rules-champions.js` (first in `js/engine.js`).

**Decided by the owner (16 Nov).**
- Second tuning: Humble Beginnings has no starting part any more, only the level-up at 6 mana.
  In a 1,250-game test this put Simple at about 51% (it was 65% with the starting part).
- First tuning: Humble Beginnings only for Simple characters costing 1 (was 2 or less), and The
  Troop Remembers' level 2 gives +1 Attack (was +2). The first version made Simple win 69%.
- The Bow picks automatically (the strongest ready attacker).
- The Troop Remembers does not stack: two fallen Monkeys before the next is played is one discount.
- A won fight for IP Man: its character survives and the enemy character is knocked out.
  Fights against the player's face don't count.
- The name "Humble Beginnings" stays. ("Start small, then level up" is a hidden clue in
  `docs/world.md`, so it is not used.)

## How the browser game differs from the first version (Lua), and how the Digital deck was filled in

Moved here from the README on 31 Dec 2026. It is history: some of it has changed since. What is true today
is in `guide.html` (rules), `docs/look.md` (looks) and `docs/decks.md` (decks).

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

**The Digital deck.** The design sheet left some Digital slots blank; these were filled in to fit the deck's style: Noob, Glitch, Spam Bot, Gaming Headset, Speedrunner, Beta Tester, Pro Gamer, Hacker, the name and cost of Overclocker (7+1), and the name Server Farm (1+6 Tower). Rarities were assigned to all Digital cards. Three cards were interpreted where the sheet's wording left a choice:
- **Secure the Data** grants Cloak until the start of your next turn, since spells cannot be cast on the other player's turn yet.
- **Digital Drainage** lowers each opposing character's Attack by the number of Levels on your highest-Attack Level Up character.
- **Data Transfer** levels up your strongest Level Up character at the end of your turn. Its once-per-turn "remove a Level for 2 HP" is used by tapping the area during Setup.
