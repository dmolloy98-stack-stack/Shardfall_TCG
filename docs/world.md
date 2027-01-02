# The world of Shardfall

> **Spoilers.** This page tells the hidden story. Play the campaign first if you'd rather find it yourself.

Notes on the story, tone and characters, to keep the game consistent as it grows. **This is the master copy of the story.**
The "Shardfall story outline" page on claude.ai is an easier read of the same story; if they disagree, this page is right.
Edit this file whenever the story changes. Open questions are listed at the end.

**New secrets don't go here** (owner, 31 Dec 2026), because this page is public. The ending, hidden causes and what a new champion
hides go in the private Google Doc "Shardfall – story secrets (PRIVATE)" (steps: `story-writing` skill). Secrets already on this
page stay.

## The Shardfall

- Once there were many separate worlds, each one whole.
- The worlds collided. The universe shattered, and its pieces, the **shards**, now fall
  everywhere. That is why the factions, which come from different worlds, meet at all.
- **What caused it is a mystery.** The other champions believe Soul Shepard and the Zombies had
  something to do with it. In truth the Zombies are just another victim (see "The hidden
  story").

## Shards are cards

- Every card is a shard, and each shard holds a power of its own. Every card should
  feel meaningful.
- The more shards a faction holds, the better its chances of survival. That is what the
  factions fight over.
- In the story and flavor text, cards can be called shards. **In the rules and on
  buttons, they stay "cards"**, so new players aren't confused.

## Shardkeepers

- A **Shardkeeper** is someone who can command shards: the player, and each faction's
  champion.
- Shards fall everywhere. A battle happens when two or more Shardkeepers meet.
- Shards keep falling during a battle too: one big shard in round 8 that crashes into the middle of the table. The table cracks open
  and glows purple, blue and green, and both Shardkeepers fight to break the shard and claim it.
  The world of the one who breaks it spreads over the whole table (owner, 24 Dec 2026).
  What the big shard is, and whether it hints at what caused the Shardfall, is the owner's to
  decide (see `docs/todo.md`).
- On hold: two mini shard falls (the random events, rounds 4 and 12). The owner switched them off
  in normal play (27 Nov 2026) and will bring them back in a later "shake-up" mode.
- The player's goal: use creativity and knowledge of the shards to make the universe
  whole again, so the shards stop falling.
- The story is told from a distance (no "you" in narration), for now.

## Fractures and tribes

Every card has a fracture, and every character has a tribe too, so cards can work together in more than one way.

- **Fracture** is where a card is from: the shattered world it came out of. **A fracture is broad,
  a whole world where many tribes live**; tribes are what tell cards apart.
  Today's five are **Simple** (the quiet village world), **Wild** (beasts, and a whole world of
  jungle, desert, swamps, ocean and many other lands; owner, 28 Dec 2026), **Undead**
  (anything that should be dead but is living), **Mortal** (people who train past human limits)
  and **Cyber** (hackers, gamers and living software). Card art will be what sets Mortal apart from
  Simple. A card from none is **Unbound**. A card can be from two fractures (Master Rat is Mortal
  and Wild; ten bridge cards, one for every pair of today's worlds, joined it on 22 Dec 2026:
  Orchard Hand, Village Gravedigger, Graveyard Gibbon, Monkey Swordsmith, Cursed Katana, Backup
  Ghost, Cybernetic Trainer, Village Blacksmith, Harvest Bot and Button Masher; Weapons Enthusiast
  became Mortal only in Dec 2026): a shard where
  two worlds fused. The first fracture listed is the card's main one (its frame colour and big badge). In the data
  this column was once called Faction. (Renamed Nov 2026: Monkey became Wild, Zombie became
  Undead, Fighter became Mortal, Digital became Cyber.)
- **Tribe** is what a character is: Villager, Human, Monkey, Zombie, Martial Artist, Program,
  Rat, Plant, Goblin or Scree (Turtle for Master Rat's tokens). A character can have two (The Man Ape is
  Human and Monkey; The Simplistic is Program and Villager). Future tribes slot into a world: a
  Skeleton or Vampire tribe in Undead, a Cat or Dog tribe in Wild.
- **Infection** (Infection, Plaguemancer) adds the Zombie tribe to the tribes a character already
  has. The character keeps its own world: it becomes a Zombie, but not Undead.
- Cards that say **Undead** (Soul Shepard, Midnight Madness, Rise from the Dead) mean the Undead
  world, so a future Skeleton deck and the Zombie deck help each other. Cards that say **Zombie**
  (Sneaky Skinbag, They Just Keep Coming) mean the Zombie tribe only, and cards that say
  **Monkey** mean the Monkey tribe only.
- Cards that say **Martial Artist** (Sensei, 5th Degree Master, Fight Choreographer, Dojo) mean that tribe. Sensei and the
  5th Degree Master help all of them (owner, 2 Jan 2027).
- **There are no classes any more** (owner, 2 Jan 2027). Warrior, Mage, Student and the rest said what a character does; the list
  is in `docs/dropped-ideas.md`.
- Only characters have tribes. Spells, equipment and areas may care about them
  ("your Martial Artists", "Humans") but don't have their own.
- Big bonuses stay tied to a fracture (Jungle, Simpledom, Primeval Forest, Arboreal
  Intelligence); small ones can reach a tribe.
- The labels are in `data/cards.csv` (Tribes, Fracture) and shown on the card with
  drawn badges. The owner reviews them in the card sheet.

## The champions and their worlds

Each starter deck comes from a different world (a fracture). More worlds can join at any time,
so the story never fixes how many there are.

**A champion is the strongest of its tribe**, recognized across every fracture and throughout
the Shardfall. A tribe can have more than one champion (a second Villager champion could come
later), but **a deck holds only one champion card** (one kind, at most 2 copies).

| World (deck) | Champion (Unknown card), and the tribe it leads | Personality | How the computer plays it |
|---|---|---|---|
| Simple | The Simplistic (Villager) | A cheerful, stubborn homebody who insists everything was fine before the Shardfall. Short, calm sentences, and it repeats itself word for word | Steady: plans one play at a time and does not chase the player |
| Wild (Monkey deck) | The Man Ape (Monkey) | A loud, boasting troop boss who hoards shards like bananas. Loyal to the troop: he never sacrifices cousins for power, and his anger grows each time he sees his own kind die (owner, 28 Dec 2026) | Territorial: keeps a big board, readily lets Monkeys die protecting it, and attacks harder once below half health |
| Undead (Zombie deck) | Soul Shepard (Zombie) | A gentle, sad keeper of the fallen who never argues. Kind first, unsettling second. She is called **she** (owner, 28 Dec 2026) | Patient collector: builds a swarm, takes fallen Zombies back into hand, strikes late |
| Mortal (Fighter deck) | IP Man (Martial Artist) | A calm, polite master who bows before and after every fight. Treats a loss as a lesson. Grieving under the calm | Patient: waits for a clean exchange and keeps IP Man at home for his redirect |
| Cyber (Digital deck) | Boss Level (Program) | A smug final boss that narrates its own phases ("LEVEL UP", "CRITICAL HIT") | Confident early (grows its team), dangerous late (goes for the player from round 5) |
| Unbound (Scree deck) | Cairn (Scree) | The quiet keeper of the Scree, and the only one of them that can see or think. Short, calm sentences. More worried than cruel | Patient: happy to lose characters, as long as Milktooths pile up on your side |

### The Scree (owner, 27 Dec 2026)

- A hive from no world anyone will own up to: pale green skin, bone and too many teeth. One is weak, many are not.
- They plant their young, the **Milktooths**, on the enemy's side. **Infest** is the skill every other Scree has.
- Only Cairn looks intelligent. The rest are blind and only bite.

- The champion is the "top dog" of its tribe, a card of Unknown rarity.
- **Deck rule:** a deck holds only one kind of Unknown card (its champion), with up to
  2 copies. This is `max_unknown_kinds` and `max_unknown_copies` in
  `data/game_rules.csv`.
- Champions speak during campaign matches: a line in the match log and a speech bubble by
  their health plate, at most one every 7 seconds and 8 a match. The lines, the one-line
  tag on the story card and the computer's play style are in `js/champions.js`.
- A deck that holds a champion also gets that champion's **ability** from turn one. The owner
  decided (27 Nov 2026) that leveling is about these passive abilities, never the cards. The
  Simplistic, The Man Ape, IP Man and Soul Shepard level up once in a match; Boss Level moves
  through its phases instead.
  The words are in `data/champion_abilities.csv`. Each fits its champion: the Man Ape gets
  angrier as its own kind die (Troop Tribute: it levels up after 4 of its own Monkeys die), IP Man bows before a
  fight, Boss Level raises the level cap, Soul Shepard grows with every soul that is lost, from
  any world (after 10, her gathered souls give Attack instead of Health). The Simplistic's is Humble Beginnings, chosen by the owner; the hidden-clue phrase "Start small,
  then level up" was kept out of it.
- Their pictures are line art that fills the whole card (23 Dec 2026, `js/art-champions.js`).

## The three acts (owner, 1 Jan 2027)

| Act | Its main story focus |
|---|---|
| I | Soul Shepard. This is the story in the game today |
| II | Flinder (not in the game yet) |
| III | Not decided |

- Every champion starts in one act, and that decides who they have strong feelings about. In Act I that is Soul Shepard; in Act II
  it is Flinder.
- **A champion who starts in Act II, like Flinder, doesn't really care about Soul Shepard.** To them she is just another champion.
- The act is a question on the Champion intake form.

## Tone

- **Playful on the surface, with a deep, dark story hidden underneath.**
- Touchstone: *Adventure Time*. It's mostly playful, with dark twists for those who
  look closely.
- Darker decks, starting with Zombie, are where the dark side shows most.

## The hidden story

- Clues are scattered **everywhere, but hidden well enough that they're very hard to
  notice**, like the clues to the One Piece in *One Piece*.
- Places for clues: card descriptions (flavor text, mostly empty today), small art
  details, the intro, names, champion lines, and the order of things.
- Keep a log of every clue below, so the story stays consistent.

### The truth (spoilers, never stated outright in the game yet)

- **Boss Level** caused the Shardfall, together with other factions that are not in the game
  yet. It was trying to make its own universe "level up", but the attempt broke its universe
  and the others it touched.
- **The Simplistic**, and the Simple deck, were created by Boss Level: a deliberately small,
  simple "level one" world. That is why the Simplistic repeats itself word for word and
  says "Start small, then level up". It is a little robotic, but the player should not
  notice that early.
- **The Scree** once chewed through the walls between worlds, running from something hungry. Boss Level
  found them and farmed them for levels, over and over, until they burst through every wall at once.
  That was the break. They are victims as much as a cause.
- **What they ran from** is still out there. It is a bigger villain the owner is saving for later: keep it
  a mystery, and never name or draw it.
- The Zombies are victims, blamed because they were the first to be found among the wreckage.
- **Why everyone blames Soul Shepard** (owner, 28 Dec 2026). She saw far too many souls arriving before
  the break, so she knew something was happening, but not the whole story. At first she didn't think it
  mattered. When the numbers were really piling in, she was afraid of being blamed and kept quiet. The
  other champions think she knew more than she did and didn't share it. **Boss Level makes the most of
  this** to hide its own part. She doesn't care about the Scree.
- **IP Man comes to her defense** (owner, 28 Dec 2026). His secret reason: he hopes she can bring his wife
  back from the dead. Nobody knows that except him. He never asks, and she never learns.
- **Flinder is not the villain he looks like** (owner, 28 Dec 2026; a future champion, not in the game yet).
  He comes from **Tetravane**, a new world of elements where the peace is breaking down. People think he is
  the reason, because of his villainous personality and look. He isn't. He burns shards **for fun**, because he
  loves watching them burn, and he ends up playing a key part in saving the worlds **by accident**: he doesn't
  know he is helping.
- **The fight in Tetravane** (owner, 28 Dec 2026; not in the game yet). No element is fading. The four main
  elements, **the Prime**, refuse to accept that any others are real. The uncommon elements, **the Quintari**
  (lightning, lava and others), only recently started popping up, and they are rising up against the Prime.
  Both sides have heroes and villains.
- **The Prime's world** (owner, 29 Dec 2026). The Prime are water, earth, fire and air, and nothing else. They wear perfect masks as a
  sign of status; a Quintari's mask is broken. Clothes show who has power. Flinder is the strongest fire Prime and widely known as it,
  though there are others. Each of the other three main elements will probably get a champion and a deck of its own; they are on hold.
- **The fire giant** (owner, 31 Dec 2026; a future champion). He is a Prime, not named yet. He is jealous of Flinder's claim to be the
  strongest fire character on Tetravane, and will do anything to take his power and authority. His ability isn't decided: about
  fire, but not overlapping Flinder's.
- **What made the Quintari** (owner, 28 Dec 2026): the unknown thing eating away at the worlds. **Nobody knows
  that yet.** They are here to stay: stopping it doesn't make them go away.
- **Anlan, IP Man's wife** (owner, 28 Dec 2026). She ran a small tea house by a river: warm, quick to tease,
  impossible to rattle. He was a hot-headed young fighter who broke her best teapot in a brawl. She made him
  wash cups until it was paid for, and he kept coming back after it was. She taught him to bow before and
  after every fight ("It is hard to hate someone you have just bowed to") and closed the shop each night
  with "Again tomorrow." Years before the Shardfall the river flooded while he was away at a match. She got
  her neighbors out, then went back for one more. He won the match. An invented character: IP Man is a
  homage to the films, and Anlan is not based on anyone in them.
- **The Man Ape blames Soul Shepard because he is scared** (owner, 28 Dec 2026). Something moves near his
  hoard at night, and blaming her is easier than admitting it.
- **Where the ending is heading** (owner, 28 Dec 2026; **the ending itself is on hold**): gathering shards has
  been feeding the hungry thing and drawing it closer. Champions added later should feed into this.
- The hints for all of this are in the campaign since 28 Dec 2026 (the owner approved each one); see the clue log.
- **The smoke on the star map is the unknown thing** (owner, 29 Dec 2026). It comes out of the cracks between the worlds. Each time
  the player mends a crack, the smoke is pulled into the great shard: they think they are fixing things, and they are feeding it.
  When every world is whole the shards stop falling for a moment, then the shard bursts from the inside, every world breaks
  again, and another sky begins to crack. A second universe comes after that, one day.
- Boss Level is fight four of six, so the late clues can be bolder than the early ones. The campaign
  ends with everything breaking again, so the truth is not told yet.

### Clue log

| Where | Clue | What it hints at |
|---|---|---|
| Cards, The Simplistic's tribes | It is Program and Villager. Program is the tribe of Boss Level, Glitch, Spam Bot, Data Collector, Server Farm and Digital Girlfriend, and no other Simple card has it | Boss Level made the Simple world. Nothing in the game says so |
| Intro, first picture ("each one was whole") | One of the five worlds, the green one with the graves, is already cracked, before the worlds collide | Something was broken before the collision. Green is the Zombie color, which points suspicion their way |
| Pictures: Soul Shepard's card and its home on the board (23 Dec 2026; confirmed by the owner) | The lost souls wear something from every world: a straw hat, monkey ears, a headband, square pixels | Same clue as the campaign's: the Zombies gather everyone's fallen, and are victims too |
| Picture: Soul Shepard when she wins, levels up or claims the big shard (owner's idea, 23 Dec 2026) | A wicked grin and glowing eyes, while the souls beside her look unhappy. At every other moment she is gentle and sad | A **false trail**: it helps people blame the Undead, who are victims |
| Pictures: the Simple cards (23 Dec 2026; confirmed by the owner) | Nearly every villager has exactly the same face, The Simplistic included | Same clue as its repeated lines: made, not born |
| Pictures: The Simplistic's card and its home (23 Dec 2026; confirmed by the owner) | A hole in the sky it smiles in front of, and a tear in its field sewn up with a patch | It insists everything is fine. It looks away from the damage |
| Campaign, after beating Soul Shepard | The souls Soul Shepard gathered come from every world, not only her own, and the shards keep falling | The Zombies are victims too, and beating every champion does not end the Shardfall |
| The Simplistic, every match | It says the same lines word for word, and repeats a line twice when hurt | It is a little robotic: made, not born |
| The Simplistic, its reactions and end-screen lines (added Nov 2026) | Even its new lines for the shard, its champion falling, being near defeat and the end screen are its old lines, repeated word for word. Every other champion got new lines | Same clue: it has a fixed set of lines, like a program |
| Campaign, after beating The Simplistic | "Start small, then level up." It says it exactly as it said it before | Boss Level's word "level up", in the mouth of its creation |
| Campaign, The Man Ape's story card | The ground still hums where the jungle first appeared | The jungle landed there: it is a piece of the Wild, torn loose when the worlds collided (owner, 28 Dec 2026) |
| Campaign, IP Man's story card | He swears the sky flickered, just once, a moment before the break | The break was a glitch: it came from something like a screen |
| Campaign, Boss Level's story card | Its desktop wallpaper is a quiet turnip field | Boss Level made the Simplistic's world |
| Campaign, after beating Boss Level | Somewhere in the code, a turnip field keeps loading | The same, a little louder |
| Boss Level, when it loses | "CONTINUE? 3... 2... I only wanted to level up. All of it." | Its motive |
| Card stories (Nov 2026): Simple Farmer, Simple Barkeep, Simple Defender, Simpledom | The same row every morning and never wondering why; the same drink for everyone; guarding without being told against what; the sun rising at the same minute every day | The Simple world runs like a program: made, not grown |
| Card story: Simple Baker (22 Dec 2026) | Every loaf comes out the same, and nobody in the village has ever seen a burnt one | The Simple world runs like a program: made, not grown |
| Card story: Harvest Bot (22 Dec 2026) | "Plants the same row every morning. Knows exactly why." It answers Simple Farmer, who "has never wondered why" | Cyber is behind the Simple world: Boss Level made it |
| Card story: The Simplistic | "Everything was fine before. Everything will be fine again. Everything is fine." | It repeats itself, like the rest of its lines |
| Card stories: Jungle, Primeval Forest | The jungle "wasn't here last week"; the oldest trees in a jungle "only a week old" | The jungle landed there from the Wild a week ago (matches The Man Ape's story card) |
| Card stories: Hungry Corpse, Soul Shepard | The first thing found in the wreckage, so everyone decided it was to blame; she gathers the fallen and never asks whose fault it was | The Zombies are victims, blamed for being found first |
| Card story: Glitch | "Some say it was here before the break." | Cyber was involved before the Shardfall |
| Card story: Data Collector | Collecting since long before the worlds collided, and never says for whom | Boss Level was preparing |
| Card story: Server Farm | From above, its racks look a lot like turnip fields | Boss Level made the Simplistic's world |
| Card story: Boss Level | "Every world needs a final boss. Boss Level made sure of it." | Bolder, as befits fight four: it shaped the worlds |
| Campaign, The Simplistic's scene | The turnip rows are perfectly straight, every one exactly the same | Made, not grown |
| Campaign, IP Man's scene | One stone in the courtyard is cracked in a perfect square | A pixel: the break came from something digital |
| Campaign, Boss Level's scene | For a blink, a progress bar hangs at 99% | The "level up" it was attempting |
| The Protected look, every match (24 Nov 2026, owner's pick) | The ring of light around a Protected card fills like a progress bar and always stops at 99%; in the shell on a Protected player's health gem, one shard never lights | The same unfinished "level up": Protection itself carries Boss Level's failed attempt |
| Campaign, Soul Shepard's scene | "They say I started all this. I only tend what's left." | The Zombies are blamed, and are victims |
| Soul Shepard's ability, Keeper of the Fallen (owner's design, 27 Nov 2026) | It grows with every character that dies, from any world, not only her own Undead; after 10, the gathered souls give her Attack instead of Health | She tends the fallen of every world: the Zombies are victims like everyone else |
| Card stories of the seven Scree that aren't champions, read from the cheapest to the dearest (27 Dec 2026; approved by the owner, 28 Dec) | It / is / still / hungry. / Stop / feeding / it. | Something hungry is still out there, and the falling shards feed it |
| Campaign, after beating Cairn (27 Dec 2026; approved by the owner, 28 Dec) | "We were safe once. Then someone learned to count us." | Boss Level farmed the Scree for levels |
| Cairn's lines, when it wins the big shard and when it is low (27 Dec 2026; approved by the owner, 28 Dec) | "This was a wall once."; "Quiet. It is listening." | Shards are pieces of the walls the Scree broke; they are hiding from something |
| Campaign, The Simplistic's scene (28 Dec 2026) | Small round holes along the edge of the field, as if someone walked by with a stick | Soul Shepard's crook: she was already burying the dead |
| Campaign, The Man Ape's scene (28 Dec 2026) | "Who goes there? ...Nobody. I knew that." | The hungry thing is already near the shards, and he is scared |
| Campaign, after beating The Man Ape (28 Dec 2026) | "She was digging graves before the sky broke. BEFORE!" | A **false trail**, half true: she was keeping up with the souls, not planning for them |
| Campaign, IP Man's scene (28 Dec 2026) | Two cups of tea, and a teapot broken once and glued back together. He fills both | The second cup is for Anlan. The teapot is the one he broke when they met |
| Campaign, after beating IP Man (28 Dec 2026) | He saw Soul Shepard the night before the break: "She looked afraid. She told no one." | It sounds like guilt. She was afraid of being blamed |
| IP Man, "Again tomorrow" and his bows (in the game before Anlan was) | He says it after every fight, and bows before and after | Both came from Anlan |
| Campaign, Boss Level's scene (28 Dec 2026) | "Shards collected: 412. Shards found: 411. Searching..." | Something is eating the shards |
| Campaign, after beating Boss Level (28 Dec 2026) | "NEW QUEST: Soul Shepard. She KNEW. Reward: justice." | The culprit is pushing the blame onto her |
| Campaign, Soul Shepard's words (28 Dec 2026) | "At first it was only more souls. Then there were too many, and I was afraid. I did not know why they came." | The truth: what she knew, and why she kept quiet |
| Campaign, after beating Soul Shepard (28 Dec 2026) | IP Man defends her, starts to ask her something, then bows instead | He almost asked her to bring Anlan back |
| Campaign, Cairn's words (28 Dec 2026) | "Your shepherd has thousands of us. She calls us extra." | The extra souls were Scree, farmed by Boss Level, and she doesn't care about them |
| Campaign, the star map (29 Dec 2026; the owner agreed) | The more worlds are mended, the murkier the great shard gets inside | Gathering shards feeds the hungry thing |
| Simple's trail, the edge of the village (30 Dec 2026; the owner approved all of these) | The Wanderer walks home in every one of yesterday's footprints, and misses one | The villagers run the same day again, like a program. This one is starting to come loose |
| Simple's trail, after the Swordsman | The first scratch its sword has ever had | Nothing had ever happened here: the world is newer than it seems |
| Simple's trail, Simple Defender | It guards the gate facing the village, and can't say why | The villagers are kept in |
| Simple's trail, after the Defender | "Nice turnips. Nice day. Why fight?", and every villager stops | The Simplistic's own line, word for word, works on them like a command |
| Simple's trail, the secret cellar | One turnip on a shelf, labeled 1 | The first one, which every other was copied from |
| Simple's trail, its map once the Wanderer has left | One turnip is missing from the perfect row | The Farmer changed too: the program slipped |

## Card stories

- Every card has a short story (flavor text): the Description column of `data/cards.csv`, which
  is "Flavor text" in the card sheet. A card's story stays hidden until the player plays it once;
  the end screen lists the stories a match unlocked, and the Almanac counts them.
- Stories carry many of the hidden clues (see the clue log). Keep them short: a few words to a
  few sentences.

## The intro (cold open)

- About 20 seconds of pictures in the cards' line art with on-screen text (23 Dec 2026; stained glass
  before that), before the main
  menu, **every time the game opens**, with a Skip button. Tap to move on.
- First-time players are then offered the tutorial.
- Watch it again: Settings → Watch the intro. To open the game without it, use a link
  ending in `#menu`.
- The text lives in `js/intro.js` (`INTRO_PANELS`). It is a placeholder to be rewritten.
- The pictures (`js/art-intro.js`): five whole worlds; two of them colliding; five hands, one from each
  world, reaching for the same shard; a lone zombie with everyone pointing at it; two Shardkeepers
  calling up a crystal made whole from the five worlds' colours.

## The campaign

- One match per champion, in this order: The Simplistic, The Man Ape, IP Man, Boss Level,
  Soul Shepard, Cairn. Zombie comes last of the five worlds because the other champions blame Soul Shepard and her Zombies;
  Cairn comes after, from outside them all (27 Dec 2026).
- Each match has a short story card before it (with the champion's one-line tag, a short scene
  and the champion's words to the Shardkeeper) and a line after a win, in each champion's
  `campaign` entry in `js/champions.js`. Gifts after a win were discussed and are on hold. The champions' in-match lines and play
  styles are in `js/champions.js`. Narration stays at a distance (no "you").
- **The Simple Wanderer's story** (owner, 30 Dec 2026; Simple's part is in the game). One villager carries a story through
  the trails: it asks what is past the hill, is kept in, and at the end of Simple's trail it **gets out**. It turns up
  again in later worlds, so all six trails share one story. The secret stop on Simple's trail is **the first turnip**
  (a shelf in a cellar, one turnip, labeled *1*), and its prize is an art style, still to be chosen.
- Nothing in the code assumes five champions. To add one, add an entry to `CHAMPIONS`
  (with its campaign stage) and a starter deck for its world.

## Open questions

- Who is Act III about?
- How does the story end? On hold (owner, 28 Dec 2026). Can Soul Shepard really bring Anlan back, and what
  would it cost? Saved for the ending.
- Which other factions helped Boss Level, and what do their champions say about it?
- Do rarities mean something in the story? One idea: Unknown shards are fragments from
  the moment of the break, which would explain why there is only one per deck.
- Is there a place at the center of it all, for example the altar on the board?
