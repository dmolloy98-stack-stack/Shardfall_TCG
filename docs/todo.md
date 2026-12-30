# To do

What is still to do, decided or waiting. Finished work moves to `docs/done.md` (the history), so
this list stays short. Design decisions belong to the owner: Claude offers options and waits.
Keep it that way: when an item is built, move it to `docs/done.md` in the same change.

## Waiting on the owner (added 22 Nov)

Things Claude has prepared that need the owner before they can go further. The owner will get to
them; nothing is lost while they wait.

- **Real phone testing** (round two, step 9). The owner applies for BrowserStack's free
  open-source account (steps in `docs/real-phones.md`), then does the 15-minute phone checklist
  there before big releases. Once the account exists, Claude can add automatic runs.
- **Anonymous play numbers** (round two, step 11). Three decisions in `docs/play-numbers.md`: ask
  players first or count by default, which numbers to count, and who sees them; plus the draft
  privacy note to reword. Also needs the Firebase project (the same one as Play a Friend).
  Nothing is collected until then.

## The new campaign (owner, 29 Dec): what is left

The star map, the mending and the ending are built (`docs/done.md`). Next, in this order:
1. **A trail inside each world**, side-on like Mario and Sonic, with **6 stops and 1 secret one**. **Simple's is built** (30 Dec).
   Still to draft (the owner approves), then build: the Wild, Mortal, Cyber, Undead and the Scree. The Simple Wanderer turns up
   in each (owner, 30 Dec).
   - Before the second trail: move the small fights' health and decks from `js/trails.js` to a data file, so the owner can tune them
     (code review, 30 Dec).
   - **Reward art styles are the owner's** (30 Dec 2026): made with Higgsfield or other artists, not drawn by Claude. The first turnip's
     prize waits for one; Claude only adds it to the game once the pictures are here. Players who already found the cellar must get it
     then ("cellar" in their saved `trails`).
2. **Champion shards**: what "experience" is called. Gathered for each champion by playing, campaign matches too. The plan
   the owner saw: a win 5, a loss 2, breaking the big shard 1; rewards at 5 (title), 15 (card back), 30 (board look), 50
   (new champion art) and 75 (art style for the deck), about 15 wins for the top one ("sounds right for now"). It would
   take over from deck mastery, which has the same balance.
3. **Campaign rewards**: looks found only on the trails (art styles, card backs, board looks), kept for good and separate
   from champion shards. **No power-ups.** The looks themselves still have to be designed with the owner.
- Later, not to be built yet: a second universe after the ending, with a new shard, new or the same worlds and new champions.

## Still to do from earlier rounds

- **Player words into the word table** (round two, step 2): done for the start menu, Settings, the
  save code window, the game menu, What's new, the "Something went wrong" window, the "pass the
  device" screen, the end of a match, the beginner hints and the battle log. Still in the code, one screen at a time: the deck
  builder, the Almanac and card details, the big shard window, the board's buttons and
  prompts, the campaign and trophies, the champions' lines, the tutorial, and the intro.
- **Simple Messenger and Digital Drainage** keep their own code (round two, step 4): truly
  one-of-a-kind. Nothing to do unless a future card shares their pattern.
- **Shard Infusions, the "fusions" idea** (owner, 21 Dec): giving a character a gift from another
  world, like an enchantment. The owner likes the idea but not yet how it works, so it waits: he
  will tweak the design before anything is built. The first version is idea 3 in the Drive doc
  "Shardfall – The Bazaar game study".

## New ideas from the owner (added 9 Dec), not designed yet

Both are the owner's ideas. Card, story and look details are the owner's to decide; Claude builds
once they are settled.

### A mystery deck with a new ability, "Plot"
- **The deck:** a new deck and cards with a Sherlock Holmes style mystery theme, most likely in
  the **Mortal** fracture.
- **The champion:** named **Inspector Tock** (owner, 28 Dec 2026), a masked gunslinger-detective in dark
  blue and black. His face is covered by a blank white mask with one glowing keyhole, and the only key
  hangs on his watch chain beside a stopped pocket watch, which is where "Tock" comes from. His gun
  stays in its holster on this picture: a spell card the owner makes later shows him with it out. The feel comes from Cassidy's blue-and-black outfit in Overwatch, the demon detective in
  Invincible, Hellboy and Zilean (League of Legends), but the design must stay original, not a copy of
  any of them. The owner picked look A of three sketches (`docs/look.md`).
- **Plot, as the owner described it:** the card is placed face down where areas and equipment go
  (the backline). It goes off when its effect's condition comes true. Once it is going off, it
  cannot be stopped; it can only be dealt with before it goes off or after it has happened.
- **Decided (owner, 22 Dec): do it the way Magic Spellslingers did its Traps.** (Idea 4 in the Drive
  doc "Shardfall – Magic Spellslingers game study".)
  - A condition printed on the card sets it off, and it goes off by itself.
  - It is paid for on your own turn, when you place it.
  - The opponent sees a face-down card, but not its name or its cost.
  - The opponent deals with it by baiting it with a cheap card, or with a card that removes Plots.
  - Plot is its own card type, next to Spell.
  - **The mana stays hidden too.** When you place a Plot, the opponent's view of your mana stays the
    same until your next turn, so they can't work out the cost.
  - A face-down Plot counts toward the backline limit of 10.
  - How it works in Play a Friend is for later.
- **Nothing is left to decide about the rule itself.** Before building, the owner designs the Plot
  cards, the deck and the champion's abilities (his name and look are picked).
- **Notes for when this is built:** face-down cards must stay hidden in two-player mode on one
  device and in Play a Friend (`docs/online-play.md`). The computer opponent needs to learn to
  place and play around Plots. The champion's art is the owner's (art is outside Claude's scope).

### A card creator space for players
- **The idea:** a separate area where players make their own cards, invent abilities and test the
  limits, kept apart from normal play.
- **Guidance it needs:** what stats a card should have for its cost, how fractures (worlds),
  tribes and classes work, how champions and their abilities work, and what each skill does.
- **Open questions for the owner:**
  - Can made-up cards only be played in this space (against the computer or a friend), or ever
    in other modes?
  - How free are made-up abilities: pick from the existing ability words, or write new ones
    (which need code)?
  - Should it warn or block when a card's stats are far above the usual for its cost?
  - Can players share their cards with others (a code, like the save code)?
- **Notes for when this is built:** the deck builder and the ability-word list
  (`data/README.md`) are the natural starting points. Made-up cards should never change the
  real card data, trophies or mastery unless the owner says so.

## Deck ideas: a new mechanic gets its own deck (added 21 Dec), not designed yet

The owner's rule (21 Dec): a big new mechanic is not mixed into the current decks. It gets enough
cards of its own that a player can build a whole deck around it. (Linked cards are the exception:
combos are a theme every deck can have.) The dashboard shows this list in its inspiration panel;
add each new deck idea here as a `###` heading.

### A combo fighter deck (chain counters)
- **The mechanic:** a counter that climbs (x2, x3, x4) as your cards set each other off, and pays
  you for long combos.
- **The feel, in the owner's words:** it rewards combos and is obvious about it, "to the point of
  where it almost seems too much".
- **Inspiration:** platform fighters and fighting games: Super Smash Bros, Tekken, Mortal Kombat,
  Avatar Legends: The Fighting Game. Characters must be original.

### A combining robot team deck (Fuse)
- **The mechanic:** characters combine into one bigger character.
- **Inspiration:** Power Rangers, where the team joins up to form the giant robot. The team and the
  robot must be original.

### A Charge deck
- **The mechanic:** cards with a visible counter that fills as you do something, go off when full,
  then start again.
- **Theme:** the owner will think of one.

### A mystery deck (Plot)
- **The mechanic:** face-down cards that go off when their condition comes true.
- **The champion:** **Inspector Tock** (owner, 28 Dec 2026), a masked gunslinger-detective with a glowing
  keyhole for a face.
- **Inspiration:** Sherlock Holmes. The details and open questions are under "New ideas from the
  owner" above.

### Case Files (for the mystery deck)
- **The mechanic:** a story in three cards, such as The Clue, The Suspect and The Reveal. A deck
  holds one Case. Its first card starts near the top of the deck, and playing one puts the next in
  the top three cards.
- **Inspiration:** the Class cards in Magic Spellslingers. The owner likes it (22 Dec); no cards or
  deck yet. Build Plot first.

### A poison deck (counters on the enemy's deck)
- **The mechanic:** poison counters land on random cards in the **top 5** of the enemy's deck (the
  owner's pick, 22 Dec). When they draw that card, they lose that much health.
- **Inspiration:** Teemo (League of Legends) and Ashiok (Magic Spellslingers).
- **What tests showed:** in the top 5, 62% to 69% of counters went off; spread over the whole deck,
  only 18%. Suggested: both players see how many counters there are but not where, and only a normal
  draw sets them off. The world isn't chosen yet. More in idea 3 of the Spellslingers study.

### A borrowed shards deck (cards from other worlds)
- **The mechanic:** cards that bring in a card from another world (always a choice of 1 of 3), and
  cards that reward you for playing cards that didn't start in your deck. It may be Unbound.
- **Sample cards the owner likes (22 Dec):** Shard Trader (2 mana, 1/2, Signal: pick 1 of 3 random
  cards from a world that isn't in your deck), Sticky Fingers (3-mana spell: look at the top 3 cards
  of the enemy's deck and copy one), Lost and Found (3-mana area: cards that didn't start in your
  deck cost 1 less).
- **Inspiration:** Ashiok (Magic Spellslingers).

### A fire deck (burning your own cards)
- **The mechanic:** a burned card costs more to play, or burns up and leaves the game.
- **Flinder's ability, the owner's first thoughts (28 Dec 2026, not fully worked out):** he burns his own cards, so
  they cost more but are more powerful. He burns the enemy's cards to do the same thing, but their cost goes up
  a lot more.
- **The rules (owner, 28 Dec 2026):**
  - A card can only be burned once; burned again, it turns to ash and goes to the graveyard.
  - Passive: every 3rd card Flinder's player draws is burned. The opening hand doesn't count, and the enemy's
    draws never set it off: their cards burn only through cards in the deck.
  - Your burned character or equipment costs +1 mana and gets +2 Attack and +2 Health. A burned enemy one costs
    +2 mana and gets the same +2/+2, and stays at +2/+2 after the upgrade.
  - Burned spells and areas only cost more, on purpose: a deck with too many of them should be hard to use.
  - After 10 burned cards the passive upgrades to +4/+4, and your cards that are already burned go up too.
    Burned enemy cards count toward the 10. It is a starting point, to adjust once the deck is built: many of
    its cards will burn cards themselves.
  - The counter is a deck that draws a lot of cards.
- **Measured (480 computer matches, today's six decks):** a player draws about 13 cards a match, 6 or 7 of them
  after the opening hand, so the passive alone burns about 2. The deck's cards need to burn the other 8.
- **His world (owner, 28 Dec 2026):** a new one named **Tetravane** (TET-ruh-vane; tetra, four, and a weather
  vane), where the elements are everything, in the spirit of the movie Elemental or Avatar: The Last Airbender
  (not a copy of either). Tetravane is the whole world; the crowded city where element folk barely get along is
  one place in it.
- **The two sides (owner, 28 Dec 2026):** **the Prime** are the four main elements. **The Quintari**
  (kwin-TAR-ee, from quint, five) are the uncommon ones, such as lightning and lava, who only recently started
  popping up. The Prime won't accept that they are real, so the Quintari are rising up. Both sides have heroes
  and villains. What caused them is a spoiler, in `docs/world.md`.
- **His story (owner, 28 Dec 2026):** people blame him for the trouble in Tetravane because of his villainous
  personality and look, but he isn't the reason. He burns shards for fun and plays a key part in saving the
  worlds by accident.
- **The cards:** a later project (owner, 28 Dec 2026). Claude's first ideas were set aside, not picked.
- **The champion:** named **Flinder** (owner, 27 Dec 2026). **No longer a giant** (owner, 28 Dec 2026): he
  is sly and more of a villain, a burnt matchstick gentleman with flame hair and a smoldering coat who holds
  up a burning shard like a magic trick (the owner chose a shard over a card). The owner's references are Infernus (Deadlock), Thrax (Osmosis Jones) and the
  fire girl from Elemental; not a copy of any of them. He picked look A of three sketches (`docs/look.md`).

### A new fire giant champion (later)
- **The champion:** a fire giant that feels like Surtur mixed with Way Big, not a copy of either. This was
  the first idea for Flinder; the owner made it a separate champion for later (28 Dec 2026).
- **Not decided:** its name, its deck and its abilities.

### The Scree deck (in the game since 27 Dec; what is left)
- To approve or change: the rest of Cairn's lines and campaign text (the owner approved the clues in them and in
  the Scree card stories on 28 Dec 2026); Cairn as the sixth campaign match; Out of the Walls as its signature card; the mastery titles.
- To confirm: Cairn can't eat Milktooths that the same Flame Surge is killing, and Infection and Plaguemancer
  can't be used on a Milktooth (Claude's calls, 27 Dec 2026, so the deck could go in).
- Before a second Drain card or a card that summons Milktooths another way: Drain should heal only for the damage
  really dealt in a fight, and `summon`, `take` and `rise` should put a pest on the enemy's side.
- Milktooths bit for 2 until the owner played it: way too powerful. They now bite for 1. The owner
  settled on 26 health with unlimited healing after playing it at 28; the computer wins
  56.6% of 3,000 fresh matches (1,000 at a time: 58.3%, 53.1%, 58.3%), worst for Zombie, which wins about 35%
  against it. At 24 it would be a few points lower.
- The owner expects Flame Surge to be a staple against Cairn once people build their own decks (1 damage to
  everything clears every Milktooth). Watch for it in playtests: a good answer is fine, an automatic win isn't.

## New skills to write (owner picked all eight, 11 Dec), for a later week

Project skills (`.claude/skills/`) the owner wants added, to save time on jobs that keep coming
up. Not this week (low usage left); pick up in a later week. Each one also gets a line in the
"Skills for routine jobs" list in `CLAUDE.md` when it is written.

1. **new-mechanic**: adding a brand-new kind of card or rule (Plot is the first): hidden cards
   staying secret in two-player and Play a Friend, teaching the computer to use and play around
   it, the tutorial, the guide, the word table and tests. Today's skills only cover new cards made
   from existing ability words.
2. **card-art**: the owner's Higgsfield art workflow: each deck's own art style (Digital = a mix of
   Cyberpunk 2077 and Spyro the Dragon), files named by CardID in the Art folder in Drive (one
   subfolder per fracture; a hybrid's first fracture is its main one), and each card's inspiration
   in the "Shardfall – Art log" sheet. Since 23 Dec 2026 the cards use line art Claude draws in code
   (`docs/line-art.md`), so this would now be about painted pictures as an unlockable style. Ask the
   owner whether it is still wanted.
3. **computer-opponent**: teaching the computer to play new cards, decks and mechanics well
   (`js/ai.js`, `data/ai_styles.csv`), checked with win rates. The imported `game-ai` skill is
   general enemy-AI advice that doesn't fit a card game.
4. **tutorial-update**: keeping the tutorial (`js/tutorial-steps.js`) and the guide
   (`guide.html`, its screenshots via `tools/guide-shots.js`) current when a rule or mechanic
   changes. Nothing covers them today.
5. **interaction-sweep**: the written steps for the daily improvement task: taps, clicks and flows
   only (not screen-reader or colour-blindness fixes), one small fix of about 20 minutes, merge
   only if small and low-risk, and the change-history log. So every daily run works the same way.
6. **card-budget**: plain guidance on what stats and abilities a card should get for its cost,
   from the current cards. Helps the owner design cards, and the card creator space will need the
   same guidance.
7. **save-upgrade**: changing how progress is saved without players losing theirs (`js/saves.js`,
   `tools/saves-test.js`). Needed before "save champions beaten" or new campaign stages.
8. **weekly-summary**: a fixed format for the Saturday summary (email and push), so it reads the
   same each week.

## Open points on built features

### Random events (switched off in normal play, 27 Nov)
- The owner switched them off in the campaign, Play vs Computer and Two players, and will bring
  them back later in a **"shake-up" mode** (not designed yet). When on, an event now lasts two
  rounds, one turn for each player. Building the mode means a menu choice that starts matches
  with `newGame({ events: true })`.
- The computer ignores events when it plans. It could learn to hold spells for a Spell Surge.
- Events are not in the owner's card sheet yet (no tab for them).

### The big shard fall
- The Man Ape's free 2/2 Monkey is a Chimp with +1 Attack, because no 2/2 Monkey card exists. The
  owner could design a card for it.
- The big shard could carry the hint about what caused the Shardfall (see the Protected item below).

### Data Transfer on a Black Belt Student (found in the 29 Nov review; left for later by the owner)
- A White Belt Student that reaches its last level turns into a Black Belt Student. The Black Belt
  keeps the White Belt's count of levels, but not the Attack those levels gave. Data Transfer can
  then "take back" a level from it: it drops below its printed Attack (2 to 1) and gets the Level
  Up skill. Only possible in a home-made deck with both Cyber and Mortal cards, so it is rare.
- When picked up, the owner chooses: a transformed character starts with no levels (Data Transfer
  can't touch it), or it keeps the levels' stats too. The code is `transformCharacter()` in
  `js/engine.js`; check with `tools/cards-test.js`.

## Growth review (27 Nov): what is left

The owner picked 1, 2, 5, 6 and 7 of the review (built 27 Nov: seats, kinds of match, a world's
look from its data row, one entry per champion, tokens as data, ability words described once, one
menu click handler). Not now, by the owner's choice:
- **Random events as data** ("not priority for now"): an Effect column in `data/events.csv`, ready
  for the shake-up mode. Medium.
- Smaller, for later: the balance check samples opponents once there are many worlds;
  `js/effects.js` splits when it passes about 600 lines.

Owner's decisions these touch (no answers assumed): what the shake-up mode holds and whether its
wins and Play a Friend wins count toward trophies and mastery (a `progress` switch in `MATCH_TYPES`);
where new worlds' champions go in the campaign and whether a finished campaign opens new stages;
whether tokens appear in the Almanac (today they don't); the words "Unbound" (now the
`fracture_none` row of the word table) and "Mixed"; the balance target once there are many pairings.

## Lanes: DISCONTINUED (owner, 19 Dec), kept as a reference

The owner picked lanes, saw this plan, then dropped the idea. Not to be built or offered again
unless the owner raises it.


**The rule, in one sentence:** "A character can only block attackers in its own lane." The
Frontline becomes three lanes (left, middle, right), up to 2 characters in each, facing straight
across. Blocking, Towers and everything else stay. The owner wants it easy for a brand-new player.

**Owner's decisions needed before building** (Claude's suggestion in brackets; nothing assumed):
1. What happens when a card puts a character on a full lane or a full side: Herd, Simple Farmer,
   Rise from the Dead, Reanimate, stolen characters (Orangutan, The Man Ape, Plaguemancer...)?
   (Suggest: you pick a lane with room; if all are full it fails, as it does today when full.)
2. Challenge (6 cards): pull an enemy from any lane, or only its own? (Suggest: only its own
   lane, so the one-sentence rule has no exceptions.)
3. The big shard: which lane does it land in, and who can attack it? (Suggest: the middle lane,
   attacked only by characters there. The middle becomes the lane worth fighting for.)
4. Can a character change lanes? (Suggest: not at first, so the choice matters. A later skill
   could allow it.)
5. Tower: it can block two attackers, and a lane holds only two enemies, so one Tower can lock a
   lane. Keep, or change? (Suggest: keep and watch the win rates.)
6. Is 2 a lane the right number, and is there a lanes-off option (early campaign, a setting)?
   (Suggest: 2; lanes on everywhere, with the tutorial teaching them.)

**Problems Claude can see coming:**
- **Going first gets stronger.** Empty lanes mean more unblocked hits, so games get faster; the
  first player already wins 59%. Measure win rates in every step, before switching lanes on.
- **The computer has to learn where to put things.** If it places badly, lanes feel pointless.
  This is the biggest job, and it also triples the choices the computer thinks through, which
  can slow its turns on phones (speed budget).
- **Every character play needs a lane.** One more decision on every turn: dragging can show the
  three lanes; tapping to play needs a lane pick. The phone table must fit 3 lanes of 2.
- **The block screen** (changed in Updates 69 and 70, the touchiest part on phones) must show only
  the legal blockers for each attacker, and say why the others can't block.
- **Recorded matches and bug-report replays** from before lanes won't replay; the play
  fingerprint changes; a match saved in the middle needs a safe default lane.
- **Everything that explains the rules changes:** tutorial, Rules guide, Almanac, words table,
  hints, campaign champions' lines, screen tests and picture comparison.
- **Two players on one device:** each player must see "their left" the same way when the
  device is passed. Play a Friend isn't built yet, so it can be designed with lanes from the start.
- New design space later, not needed now: lane words for cards ("allies in this lane").

**Building order (Claude's plan):**
1. Rules only, behind a switch that is off: lanes, 2 a lane, blocking in lane, the decisions
   above; tests for each; play unchanged while the switch is off.
2. The computer: where to place, attack and block with lanes. Win rates and first-player rate
   with lanes on vs off.
3. The screen: desktop and phone table, playing into a lane, the block screen; screenshots.
   Look options from the look-advisor first if the owner wants a say on how lanes look.
4. Tutorial, guide, words; switch lanes on; a balance pass; the owner plays it.

## Offered, not picked yet (23 Nov)

From the "what's next" list; the owner may pick them later.
- **Watch your last match again** (a replay on the end screen, from the move list).
- **Computer difficulty: Easy / Normal / Hard.**
- From the Stormbound ideas (19 Dec), board-space versions not picked: spots instead of lanes,
  front row and back row, and lanes that pay out 1 mana (could go on top of lanes later).

## Card levels and mastery (like Team Fight Tactics)

**The idea.** In Team Fight Tactics a player's little companion (the "avatar") has several
levels, and each level looks fancier. Shardfall copies the idea, but there is no avatar here.
It applies to **cards** and to **whole decks**, to show mastery of them. The words used are
"Level" and "Mastery".

**What a higher level unlocks** (the owner's list so far; more ideas to come):
- Different card animations.
- Different card-back art.
- A golden title for the card.
- Alternate art: other art styles for the cards (owner, 23 Dec 2026). The bold line art is everyone's
  first style. A thin pen and a glowing line need no new drawings (`docs/line-art.md`). Not decided:
  what unlocks a style, and whether it covers one deck or every card.
- Other things the owner has not thought of yet.

**How a level is earned.**
- A single card: it differs by card. Not decided yet. Set aside for now.
- A whole starter deck: simplest version is that the deck is **mastered once the player has
  beaten the campaign with it**.

**Saving.** Progress does not have to be saved between visits for now.

**Notes for when this is built.**
- Levels are about looks and bragging rights, not power (nobody's cards get stronger). The
  owner has not said otherwise; confirm before adding any bonus.
- The campaign already knows when a stage is won (`js/campaign.js`). A "deck beaten the
  campaign" flag could hang off that.
- Cards are drawn in `cardHTML` (`js/cards.js`), so extra looks (gold title, animation class)
  would go there and in `css/style.css`.
- Painted art is the owner's; line-art styles and card backs drawn in code can be Claude's.
- Not paying for levels, as far as the owner has said so far. The first idea was "pay to
  upgrade" like Team Fight Tactics, but the later answers talk only about earning levels. Ask
  again before building anything that costs money.

## Champion leveling — the owner decided what it means (27 Nov)

**Decided by the owner (27 Nov).** Leveling is about the champions' **passive abilities**, the ones
active all match long (`data/champion_abilities.csv`). The ability levels up; **the champion
card itself never levels up or changes** (the Legends of Runeterra style card level-up was turned
down). A deck with **no champion gets nothing extra**; skipping the champion is the player's choice.

**Where each ability stands today (28 Nov).** All settled by the owner:
- Level up once: The Simplistic (Humble Beginnings, at 6 max mana), IP Man (The Bow, after 5
  fights won), The Man Ape (Chest Thump levels up into Troop Tribute after 4 of its Monkeys die:
  +1 Attack on both players' turns) and Soul Shepard (Keeper of the Fallen: every character that
  dies counts; after 10, each gives +1 Attack instead of +1 Health).
- Boss Level keeps Boss Phases as they are: the owner counts the phases as its level-up.
- Open: the name "Troop Tribute" was Claude's pick (the owner asked for a name other than "The
  troop remembers"); the owner can rename it.

**TBD (to be decided later).**
- **Cards that reward a no-champion deck.** The owner will design these later. They are meant
  to make "no champion" a choice with its own upside, without any built-in bonus for it.

**Notes for when more is built.** Test every change on the computer players first
(`node tools/winrates.js`). Research said to make leveling happen often and keep it something the
opponent can fight.

## More area cards — an idea the owner likes, not yet designed

- Areas that **change a rule for both players**, not only +stats (today only Whirlpool does).
- A general area that gives stats or bonuses **by tribe** played, so it works in mixed decks.
- Cards are the owner's design. Claude builds and tests them once they are written in the sheet.

## Painted art with ComfyUI, if the owner wants it later

The owner was reminded on 23 Dec 2026, and chose line art drawn in code for the cards instead. The
plan, kept in case painted art is wanted (for an unlockable style, say): ComfyUI on the owner's PC (RTX 4060,
8 GB) with an SDXL model, free per image. Steps: 1) download ComfyUI's Windows portable version from
its official GitHub releases page (github.com/comfyanonymous/ComfyUI), unzip it to a drive with about
30 GB free, run `run_nvidia_gpu.bat` (it opens at 127.0.0.1:8188); 2) download an SDXL model (SDXL 1.0
from Stability AI on Hugging Face, or an SDXL fantasy-art model whose license allows selling) into
`ComfyUI\models\checkpoints` and restart; 3) test with the default workflow (pick the model, type a
prompt, press Queue, check `ComfyUI\output`); 4) then connect Claude (Claude Code desktop app on the
PC, or Remote Control). Nothing has been
downloaded from GitHub; Claude needs the owner's go-ahead before installing any ComfyUI tool.

## Not doing for now

- **A solo run mode** (a Slay the Spire style roguelike deckbuilder). The owner is wary of
  Shardfall trying to be both a head-to-head game and a solo deckbuilder. The campaign already
  covers solo play. Revisit only if the owner raises it again.

## Turned down or on hold

A short record so the same ideas aren't offered again (see the `ideas-menu` skill). On hold
means "not now"; the owner may pick it up later.

- **Sound and music:** on hold; the owner will handle sound later.
- **Painted art:** the owner's (see "Painted art with ComfyUI" above). The cards' line art is Claude's.
- **Campaign gifts** (a reward after each campaign win): on hold in Nov 2026; picked up again 29 Dec 2026 as looks found on the trails (see "The new campaign").
- **Challenges** (special goals for a match): on hold (Nov 2026).
- **Phone-only table layout:** discontinued (Nov 2026). The bigger sideways phone table of 23 Dec 2026 (`js/layout.js`) does its job with the same drawing. Kept as a reference in `docs/phone-table/`.
- **Playing with the phone upright**, like Stormbound: turned down 28 Dec 2026. The game is played sideways and people should turn their phones, so upright-only layout problems aren't worth fixing. A mock-up worked: cards 86 pixels wide, four to a row before they overlap.
- **Card-sheet "card lab" and other early tools** (options 2 and 3 when the data moved to CSV files): on hold since the start; the My Decks builder exists now.
- **Champion cards leveling up** (a Legends of Runeterra style change of the card itself): turned down 27 Nov; the passive abilities level up instead (see "Champion leveling" above).
- **Play a Friend:** chosen (Firebase), waiting on the owner to create the Firebase project. The plan for hiding cards is `docs/online-play.md`; the owner decided (21 Nov) that the counter window always pauses briefly when the other player has spare mana.
- **Units marching on their own** (Stormbound's March skill, everyone marching, marching rows): turned down 19 Dec. The owner wants the suspense of fights, not a board that moves by itself (see "Fight suspense").
- **Automatic draw and a hand that refills each turn** (from the Stormbound ideas): on hold since 19 Dec; drawing and hand size stay as they are. The owner liked auto-draw and a refill but worried mana would get too scarce. Ideas ready for then: faster early mana, a refill to 4, shattering a card for +1 mana once a turn, saving up to 2 unspent mana, lanes that pay mana.
- **Bigger opening hands (7 going first, 8 going second) without the second player's +1 mana:** tried and turned down 25 Dec 2026;
  the owner kept 6 and 7 cards with the +1 mana. In 1,200 computer matches each, the first player won 50% as it is, 64% without the
  +1 mana, 69% with 7 and 8 cards and no +1 mana (64% with a hand limit of 10), and 52% with 7 and 8 cards, the +1 mana and a limit of 10
  (800 matches). The +1 mana is what makes going second fair; the number of cards hardly matters.
- **More modes, such as Shardstorm** (both players pick boosts during a match; from the Bazaar study): not needed now, may come later (21 Dec).
- **A chain counter and reaction limit in every deck** (from the Bazaar study): turned down 21 Dec. It may become its own deck instead (see "Deck ideas"). Until there is a limit, a new card must never be able to set itself off again: in a test copy, "when another of your characters levels up, level up your characters" plus Boss Level locked the game in an endless loop.
- **Lanes** (three lanes, block only in your own lane; from the Stormbound ideas): picked, planned, then turned down 19 Dec. The plan stays above as a reference ("Lanes: DISCONTINUED").
