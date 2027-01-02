# The six starter decks

What each deck is for, how it plays, and its key cards. For anyone designing cards, testing or balancing.
The card lists themselves are `data/decks.csv` (the master copy) and the card and deck builder sheet.
`tools/docs-check.js` checks the table below against the game.

Every starter has 35 cards and follows the deck rules: at most 4 copies of a card, and one champion (an
Unknown card) with at most 2 copies. Each also holds its champion's **signature card**, which only a deck with
that champion can use. The starters are introductions; custom decks are where the real strategy lives.

**How often each deck wins** is measured and kept in `docs/status.md` ("Balance"), so it isn't repeated here.

| Deck | World | Champion | Style | Cards costing 0–2 / 3–4 / 5+ | Characters |
|---|---|---|---|---|---|
| Simple | Simple | The Simplistic | Go wide with humble characters and basic tools | 14 / 14 / 7 | 26 |
| Monkey | Wild | The Man Ape | Synergy: Rally monkeys power each other up | 22 / 6 / 7 | 27 |
| Zombie | Undead | Soul Shepard | Big cost, high reward, slightly spell reliant | 17 / 9 / 9 | 27 |
| Fighter | Mortal | IP Man | Martial artists that grow with equipment | 20 / 9 / 6 | 20 |
| Digital | Cyber | Boss Level | Glass cannons that Level Up | 28 / 4 / 3 | 31 |
| Scree | Unbound (no world) | Cairn | A swarm that wants to die | 14 / 12 / 9 | 24 |

## Simple: a very simple way to play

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

## Monkey: reliant on synergy

**How it plays:** flood the table with cheap monkeys. Once you control three or more Rally characters of the same faction, each one gets **+1 Attack**, so the swarm hits hard. The deck has 23 Rally characters so Rally switches on in most games.

**Key cards**
- **Baby Monkey, Fat Monkey, Smart Monkey and Chimp** (3 or 4 copies each, 0–1 mana): the Rally swarm.
- **Call the Cousins** (4 copies, 4 mana), The Man Ape's signature card, adds two Baby Monkeys at once.
- **Monkey Apprentice** fetches a **Banana** (+1 health to a character), and each Banana fetches a **Peel** (1 damage, or 2 with three monkeys out). **Howler Monkey** fetches a Banana every time another Monkey arrives.
- **Primate** puts two cheap monkeys from your deck straight onto the table.
- **Graveyard Gibbon** (Rally and Reanimate) gives your other Monkeys Reanimate when it comes back from the dead.
- Finishers: **Gorilla** grows every time it survives damage, and **The Man Ape** defends with +10 to all stats and, after each of your Battle phases, can have another Monkey die protecting it to grow +1 to all stats and heal fully.

**Strengths and weaknesses:** overwhelming when the swarm lands. Most monkeys are small, though, so losing a few characters can switch Rally off for the whole team, and area damage hurts.

## Zombie: big cost, high reward, slightly spell reliant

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

## Fighter: combat and discipline

**How it plays:** cheap martial artists pick up weapons and grow stronger with every piece of equipment.

**Key cards**
- **White Belt Student** levels up each time equipment enters the field. After three level-ups it becomes a **Black Belt Student**, which becomes a **5th Degree Master** after surviving three combats.
- **Weapons Enthusiast** equips anything for 1 mana, and **Sensei** makes all your equipment free while it's on the table.
- **Bo Staff** (3 copies, 2 mana) has Flash, so you can equip it in the middle of Battle. **Cursed Katana** (4 copies, +3/+1) gives its holder Reanimate, so it comes back once after dying.
- **Armory Keeper** draws a card each time equipment enters your field.
- **Seasoned Monk** and **Black Belt Student** have **Parry** and hit back twice as hard when blocking. **Dojo** gives every Martial Artist Parry and +2 to all stats.
- **Fight Choreographer** gives every other Martial Artist +2 to all stats.
- **Come and Spar** (4 copies), IP Man's signature card, gives a character Challenge and Swift for a turn: pick a fight and strike first. It is the deck's way to remove an enemy.
- **IP Man** turns the first hit each turn (on you or on him) back onto an enemy character or player. **Kenshi's Blade** lets the character holding it strike an enemy for 3 once per Battle Phase.

**Strengths and weaknesses:** strong in fights and punishing to attack into because of Parry. Removing a well-equipped character costs it a lot of investment, though.

## Digital: glass cannons that Level Up

**How it plays:** fragile, hard-hitting characters that grow with **Level Up** (+1 to all stats, up to 3 times, and each Level Up heals the character fully). Get cheap characters out, level them quickly, and win before their low health catches up with them.

**Key cards**
- **Glitch** (Level Up, Rush and Swift) and **Speedrunner** (Rush and Swift) attack the turn they arrive and strike first.
- Level Up triggers: **Spam Bot**, **Digital Girlfriend**, **Continue?** (4 copies; Boss Level's signature card, twice for 3 of your health), **Beta Tester** (levels itself every End Phase) and **Pro Gamer** (each time it attacks).
- **Packet Sniffer** deals 1 damage to the opposing player each time another of your characters Levels Up.
- **Data Collector** gains +1 Health each time another of your characters levels up, growing into a Challenge wall.
- Finisher: **Boss Level** (5 mana, 6/4) has no limit on Level Up.

**Strengths and weaknesses:** explosive if your characters survive long enough to level, but nearly all of them have 1 health. Area damage and fast removal hit Digital hardest.

## Scree: a swarm that wants to die

**How it plays:** your own characters are meant to die. Each Scree that dies leaves a **Milktooth** on the
enemy's side (**Infest**). At the start of each of their turns every Milktooth there deals 1 damage to them and
heals you for 1 (**Drain**). They can pay 1 mana to squash one.

**Key cards**
- **Milktooth** (4 copies, 1 mana, 0/1) is played on the enemy's side. It is a **Runt**: it can't attack, block or grow.
- **Marrowling** (4 copies) leaves two Milktooths instead of one. **Rawjaw** (4 copies) pulls an enemy into a fight.
- **Skitterlimb** attacks the turn it arrives, and Infests again if nobody blocks it. **Skullbreacher** gets +1 Attack
  for every 2 Milktooths.
- **Broodspine** (1/6) leaves a Milktooth each time it survives damage.
- **Shrillthroat** makes up to 5 Milktooths deal their damage right away.
- **Out of the Walls** (3 copies), Cairn's signature card, adds 3 Milktooths at once. **The Weeping Nest** adds one every turn.
- **Picking Bones** draws cards, and **Skin Stitch** heals a Scree.
- **Cairn** (5 mana, 5/5) eats 2 Milktooths instead of dying. With Cairn as your champion, healing can take you
  above your starting health.

**Strengths and weaknesses:** it wins slowly and heals as it goes, and trading with it helps it. Damage to
everything, such as Flame Surge, clears every Milktooth at once.
