# The look book

How Shardfall looks and feels, so every new look fits the rest. **The owner decides the look**;
this page records those decisions and the vision behind them, in plain words. Options for a new
look must fit it (the `look-advisor` agent reads this first). If a decision here is wrong or
out of date, the owner's word wins: correct the page.

Started 24 Nov 2026 from what was already in the game and the docs. The owner hasn't reviewed it
yet, so anything not marked "owner" is Claude's reading of the game as it is.

## The feel

- **Playful on the surface, with a deep, dark story underneath** (owner). Touchstone:
  *Adventure Time*. Tone and painted glow: *Arcane* (owner pointed to both).
- **Everything is a shard.** Cards, mana, health and the turn marker are crystal shapes; the
  world shattered, and the look shows it: cracks, glass, light leaking through.
- **Ink ties it together** (23 Dec 2026). Whatever is drawn on the table wears the same dark ink line
  (`--line` `#17142b`) over a few flat colours, with one white glint. No soft blur, no smooth fades.
- **Magic, not machine,** on the surface. Hints of the hidden story (the break was digital, Boss
  Level's "level up") may hide inside the look, but only where a player who looks closely would
  find them, never where they would confuse play. See `docs/world.md` for the clue log.

## What the game looks like today

- **Night crystal.** Deep indigo night (`--table` `#070a18`), ice-blue rims and glows
  (`#9cc2ff`), warm brass gold for titles and key buttons (`#d9a64c`), parchment text
  (`#f2e7cf`). The colour theme moved from violet to ice-blue on 15 Nov 2026.
- **Type:** IM Fell English SC for titles (old, hand-cut letters), Alegreya Sans for everything
  else.
- **Cards** are frosted crystal panes tinted by their fracture, with lead lines and a fine crack,
  like stained glass, around a bold line-art picture that moves when the card acts. Rarity is a frame and a small gem.
- **Board:** Two Worlds by default: each half is the home of that player's champion, in the cards'
  line art, with light coming through the crack between them. The pieces on it (crystals, piles, card
  backs, buttons) are drawn the same way. Other boards in Settings, in the same line art: Shattered
  Crystal, Stained Glass, Crystal Altar, Shattered Battlefield, War Map.
- **Players:** blue (`#4cc9f0`) and pink (`#ff5d8f`). Health is a life crystal: green from 75%,
  orange down to 35%, then red and cracked, beating like a heart when low.
- **Protected** (half damage): a shell of 24 pale-blue shards on the health gem that light one by
  one (one never lights), and a band of light that fills the ring around a Protected card and
  stops at 99%, with small tick marks travelling round it.
- **Calm over busy:** the owner worries about visual clutter (24 Nov 2026). Claude's reading, for
  the owner to confirm: a new look should replace movement rather than add to it where it can.
- **Movement:** big moments get big motion (entrances scale with a card's cost, the big shard
  cracks the table). Looping effects rest when Heavy effects are off (phones start with them
  off) and when the game dozes; big movement respects "reduce motion".

## Rules every new look keeps

- Readable at phone size (the phone table is drawn at about 0.7, so a character is about 80 pixels wide): text, numbers
  and tap targets come first, decoration second.
- A looping effect goes on the Heavy effects list; nothing must make phones run hot.
- A clue stays subtle, and is logged in `docs/world.md` once chosen.
- Card pictures are line art drawn in code (`docs/line-art.md`). Painted art and sound are the
  owner's.

## Inspiration the owner has pointed to

Card games: Hearthstone, Magic: The Gathering Arena, Teamfight Tactics. Feel: Apex Legends (the
Kraber), Deadlock, Cyberpunk 2077, Borderlands, Overwatch (shields). Tone: *Arcane*, *Adventure
Time*. Not Legends of Runeterra or Gwent (not played). Ideas are for inspiration, never copies.

## Decisions (newest first)

- 29 Dec 2026: **How Tetravane's people look** (owner; a future world). A mix of masks and clothes: the Prime's masks are
  perfect and the Quintari's are broken, and clothes show who has power. Nobody is made purely of their element, because that leaves too
  little character. References for the two sides: the two halves of the city in *Arcane*, and the Capitol and districts in the
  Hunger Games, never copies. Rough sketches are on the "Flinder and detective sketches" canvas in Claude.
- 28 Dec 2026: **Two future champions have a look** (owner's picks, one of three sketches each; neither is in
  the game yet). **Flinder**, for the fire deck, is a burnt matchstick gentleman (since 1 Jan 2027 he also wears a mask until his player is below half health; `docs/todo.md`, "A fire deck"): flame hair, a cracked
  charcoal face, a smoldering coat, and a burning shard in his hand. He is sly and villain-like, no longer a giant; a separate fire giant
  champion comes later. **Inspector Tock**, for the mystery deck, is a gunslinger in dark blue and black whose
  blank white mask has one glowing keyhole; the only key hangs on his watch chain beside a stopped pocket
  watch (owner's pick; the others were clock marks around the keyhole, or no clock at all). His gun is
  holstered; a spell card the owner will make shows it drawn. Not picked: Flinder as living fire in an iron stove or as a giant
  of charred timber; the detective as a horned blue devil or with a clock for a face. The sketches are on the
  "Flinder and detective sketches" canvas in Claude.
- 28 Dec 2026: **Cairn attacks with one long tentacle** on the pop-up table (owner's idea). Claude drafted how: he
  stays still while it creeps out from behind him, rears up and comes down, and later attacks are only the lash. The
  name that floats up, "The Long Reach", is Claude's too.
- 26 Dec 2026: **Shard Sift plays "The hungry sky"** (1A, the owner's pick from nine moving versions). His idea: a
  swirling purple void sucks the cards away, then shards fall from the sky and crash into your hand as the new cards.
  The whole sky becomes the void, drags your cards up, swallows, and spits out a big shard for each new card. A tap
  skips it, and keeping your hand plays nothing. Not picked: the void as a small whirlpool, a pool of soup, the crack
  in the table as a mouth, goo hands from the void; and the cards shattering: into the deck and back, in a storm,
  under the big shard, or with the whole table breaking like a window.
- 26 Dec 2026: **Every match opens with "Worlds collide"** (owner's pick of three moving options; the others were
  Face-off, both champions split by a crack of light, and Out of the shard, where the enemy bursts out of a
  falling shard). The enemy's world and yours fall together and crash, both champions land, and they shrink into
  their corners. "Definitely the most Shardfall like." It plays in the campaign too, and a tap skips it. Claude's
  own choices: it also plays with two players and on every rematch, not before the tutorial; a small "Tap to
  skip"; in the campaign the enemy's ribbon says which match it is.
- 23 Dec 2026: **The champion takes part in the big moments** (owner's go-ahead from a list Claude made). It
  jumps in when it levels up, and holds up a piece of the shard when its player claims it. The computer's
  aiming arrow is inked, the home shards have pictures, and a shared link shows the first six champions (Cairn joined on 2 Jan 2027, owner). The windows
  that explain something have pictures too, and the owner's dashboard page has the game's look.
- 23 Dec 2026: **Everything gets the line-art style, to keep the game consistent** (owner). The win and lose
  screens (the champion celebrates or takes the loss at its own home), a campaign map, the menu's doors, the
  deck choice, the trophies, an app icon, the tribe badges, every window, tab and bubble, hits and
  deaths (each world throws its own things), the five older boards and the guide's pictures.
  Claude chose the pictures and the poses. The owner has seen the winning poses and likes them, with two
  changes: Soul Shepard grins as if it were evil, and The Simplistic gives a thumbs up.
- 23 Dec 2026: **A phone held sideways gets a bigger table** (owner's pick, option A). Playing upright is on
  hold.
- 23 Dec 2026: **The opening story is told in line-art pictures** (owner's request), one scene for each
  line, instead of stained-glass windows. The pen draws each one, then its parts move gently.
- 23 Dec 2026: **The health shard and the other table pieces match the cards' line art** (owner's
  request). The crystals, the big shard and the cracks it leaves, the Protected shell, card backs, the
  deck and graveyard, the +1 coin, the attack and health symbols, gems and badges, the phase bar and
  the buttons. Colours keep their meaning: health green, orange, red; players blue and pink; attack
  red. (The opening story followed the same day.)
- 23 Dec 2026: **The menu's falling shards and the skill symbols match too** (owner's request). The
  sky is flat bands of night; the shards are mostly ice blue, with some violet, teal and pink. Each
  skill has a small coloured picture. Claude chose the pictures. Most follow the old character's
  shape; Rally became a flag and Overwhelm a hammer, because a tower and crossed swords already mean
  Tower and Attack. Peek keeps the owner's half-closed eye.
- 23 Dec 2026: **The board is Two Worlds, tailored to each champion** (owner's pick of three; the
  others were calmer crystal in each deck's colour, and two floating islands). Each half of the table
  is that player's champion's home. Mentioned as possible later steps, not decided: areas that change
  the land, ground that cracks as health falls, and things in the corners to tap.
- 24 Dec 2026: **The big shard is a big deal** (owner: "make a bigger deal that the shard is there"). Claude's
  version, for the owner to overrule: a growing shadow where it will land, a fall that makes the whole table
  jump and a big moment that says what it is worth; then it stands half as big again (smaller when a long row
  needs the room), with turning rays, loose shards in the air, its light over the table, a health bar and a
  label. When it breaks, the breaker's world runs out over both halves, on every board, and a sign says whose
  table it is.
- 24 Dec 2026: **Small figures in a crowd** (owner's pick of three after his first match on the pop-up table;
  the others were everyone lying down until they fight, and the numbers held up in front of the figures). In
  two rows, whoever stands is half as big, so the attack and health of every card can be read, and grows to
  full size for its attack. The numbers are bigger there too. Champions stay big. Claude chose the label
  "Comes back" for a character Reanimate will bring back.
- 29 Dec 2026: **The campaign is a star map of broken worlds** (owner's picks). Floating worlds torn in two under a cracked
  sky, with the menu's falling shards behind and gray, green and purple smoke coming out of the cracks. Mended worlds and
  cracks are joined with gold. Turned down: a broken planet, a shattered window, a clear night sky.
- 24 Dec 2026: **A pop-up table, as a switch** (owner's idea, from the card game in *Adventure Time*; option
  1 of three: pop-up figures, 3D champions only, everything in 3D). The table tilts back and characters stand
  up off their cards like paper cut-outs. Owner's choices: characters always face the player; it starts as a
  switch, off; no limit on characters, so past five a side the waiting ones lie down; each world has its own
  attack, and each champion its own. Claude drafted the moves and their names (Everything Is Fine, Troop Slam,
  The Flock, A Hundred Fists, Critical Hit), the white paper edge and the cut-off of five, and chose when a
  champion's whole attack plays: its first of the match, and any finishing blow; otherwise a quick version.
- 23 Dec 2026: **The card pictures are bold line art** (owner's pick of three: thick ink over flat
  colour, thin pen on paper, glowing line). One style for every deck; other styles will be something
  to unlock. Champions are special: their picture fills the whole card. Inspiration: Stormbound's
  simple look, not its rules.
- **Battle step: a strip and a glowing edge** (owner, 1 Dec 2026; options B and C of three mock-ups). In Battle the row of steps becomes one strip that says what to do ("⚔ BATTLE · Choose your attackers"), and the table's edge glows: red while attacking, blue while choosing blockers ("🛡 BLOCK"). The owner's rule: the words must never cover attackers or blockers, so the strip sits where the steps were.
- 24 Nov 2026: **Protected is the "loading ring"** (owner's pick of three, option B). A band of
  light fills the ring around a Protected card and stops at 99%; tick marks replace the runes; the
  shell's shards light one by one and one never lights. Owner's reason: it cuts visual clutter.
  The hint is Boss Level's failed "level up" (clue log in `docs/world.md`).
- 24 Nov 2026: the owner asked for a look advisor that brings options and inspiration; this book
  started.
- 16 Nov 2026: Protected is a shell of shards on the health gem and a crystal rim on Protected
  cards.
- 15 Nov 2026: crystal look for cards, buttons, panels and the menu; theme from violet to
  ice-blue; Shattered Crystal becomes the main board.
- 14 Nov 2026: Stained Glass look (glass cards, cracked-window board).

## Open questions

- None right now.
