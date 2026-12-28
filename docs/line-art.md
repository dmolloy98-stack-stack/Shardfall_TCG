# The card pictures

Every card's picture is **line art drawn in code**: thick ink over a few flat colours. The owner chose
this look ("Bold", 23 Dec 2026) over a thin pen on paper and a glowing line at night, and asked for
every card, with the champions made special.

## How it works

- Each card has a short **recipe** in `js/art-<world>.js`, filed under its ArtKey. `js/art-kit.js`
  turns a recipe into an SVG picture the first time the card is shown.
- The card's HTML holds only `<card-art art="key">`. The element copies the picture in when it
  reaches the screen, so redraws stay fast.
- A picture **rests until something happens**. The movements are in `css/style.css` ("card
  pictures"): the pen draws it when the card enters, parts strike when it attacks, eyes squeeze shut
  when it is hit. Only the card in a window idles, and with Heavy effects off it rests after three
  rounds. Measured before building: a table where every picture always moved ran at 22 frames a second
  on a slowed computer; one or two at a time ran at 60.
- **Champions** (`LINE_ART_FULL`) fill the whole card, 120 x 170 instead of 120 x 101.
- A card with no recipe shows a painted picture from `assets/cards/<ArtKey>.png` if there is one, or
  its fracture's symbol. `node tools/art-test.js .` checks every recipe and lists cards still to draw.

## Rules for a new picture

- Keep the subject big, and between 22 and 98 across. The tribe and class badges cover the bottom
  corners, the Level Up stars cover the top middle (above 20), and a second fracture's emblem covers
  the top left corner.
- Look at it at phone size (about 35 pixels wide) before keeping it.
- Families look like families: use the shared parts (`artFace`, `artBust`, `artFigure` in the kit;
  `artMonkey`, `artZombie` and the rest in their world's file). Every villager wears the same face.
- Each world moves its own way: Simple sways, Wild swings and bounces, Undead claws and twitches,
  Mortal strikes, Cyber is square corners that slip out of place.
- **Original drawings only.** Master Rat, his turtles, Boss Level and The Man Ape were drawn on
  purpose not to look like famous characters. Never give a person an animal's features as a joke
  about people.

## The recipe language

One step per line; a later step is drawn on top. The box is 120 wide and 101 high.

| Step | Draws |
|---|---|
| `# b1` | the background colour |
| `f g2 M0 0L10 10Z` | a flat shape |
| `s g2 ...` | a shape with an ink outline |
| `l M0 0L10 10` | an ink line |
| `i y2 ...` | a line in a colour |
| `t7 d2 M0 0L10 10` | a tube 7 wide with an outline (arms, tails, ropes); `T7` leaves its ends open |
| `{ @60,90 sw4 st-6,2,15` … `}` | a group that moves around the point 60,90 |

A number after `f s l i` changes the pen (`l.6` thinner). Shapes are an SVG path (`M...`), `o x y rx ry
turn` (oval) or `b x y w h r` (box). `~x,y,turn,size` places a group. Colours are the names in
`ART_COLORS`.

Movements: `sw` sway, `bo` bob, `pu` swell, `fl` flicker, `gl` glitch, `dr` drift away, `bl` blink,
`sp` turn, `st` strike when attacking (across, down, turn), `on` seen only during a strike.

## Standing up on the pop-up table

On the pop-up table (Settings) a character stands up off its card. Its picture has to say where the
background ends: put the line `// figure` just above the first step that draws the character, and draw
nothing of the background after it. The line itself draws nothing. A picture cut at the waist rises out of the
card; a whole figure stands on it. Champions use their standing figure (`js/art-figures.js`) instead, but
their card's picture still needs the line, so the card can show the empty background. A card without the line
lies flat; `tools/art-test.js` lists it.

## The board: every champion's home

`js/art-boards.js` draws the Two Worlds board in the same recipe language. Each champion has two
pictures in `CHAMPION_LANDS`, keyed by its CardID:

| Champion | Its home |
|---|---|
| The Simplistic | A perfectly matched village, with a stitched patch over a tear in the field; far off, the hole in the sky |
| The Man Ape | A throne, torches and his hoard of shards and bananas; far off, a rock with his face |
| IP Man | A courtyard with a wooden training partner, tea for two and a plum tree; far off, a moon gate |
| Boss Level | A locked gate, spikes and a treasure chest; far off, a castle that smiles under its own health bar |
| Soul Shepard | Stones for the fallen, a lantern on a crook and her flock; far off, a chapel under the moon |

- `near` (720 x 253) is your side. Cards cover the middle, so the big things stand in the bottom
  corners. `far` (720 x 153) is the other side; only its top right corner is always clear.
- A deck with no champion gets its world's plain land (`WORLD_LANDS`). A new champion or world shows
  its world's land, or the village, until its own is drawn; `tools/art-test.js` lists what is missing.
- Scenery is a still picture, dimmed toward the night (`LAND_LOOK`) so the cards stand out.
- **The other boards** in Settings are in `js/art-skins.js` (`SKIN_LANDS`), with the same two pictures. They
  belong to the board, not the champion; only the Shattered Battlefield follows each deck's world. A new board
  needs its two pictures, a row in `SKINS` (`js/board.js`) and its gap colours in `css/skins.css`.

## The pieces on the table

`js/art-pieces.js` draws everything that lies on the table, so it matches the cards:

- **Every crystal** (health, mana, the turn) is one drawing, `#crystal` in `index.html`. The style sheet
  ("crystals" in `css/style.css`) gives each its colour with `--c`, so a new colour needs no new drawing.
- **The big shard** is `bigShardSVG(cracks)`.
- **Small pictures** (`PIECES`: the card back, the headstone, swords, hearts, mana gem, coin, hourglass)
  are recipes like the cards'. Each becomes a name the style sheet can use: `back` is `var(--art-back)`.
  `tools/art-test.js` checks that every name the style sheet asks for exists.
- **The skill symbols** (`SKILL_ART`, by SkillID) are recipes too, 24 x 24. `skillIconHTML(skill)` shows
  one; `skillPic("rush")` puts one inside a sentence. Keep them readable at 9 pixels. A skill with no
  drawing shows the character from its IconKey, so a new skill from the sheet always works.
- **Hits and deaths** (`bang-`, `bit-` and `spark-` in `PIECES`): a comic burst in the attacker's world's
  colour, and bits of that world flying off: leaves and turnips, bananas, bones, petals, cubes. A new world
  needs a colour in `PIECE_BANG` and its bits in `WORLD_BITS` (`js/fx.js`); until then it gets a plain burst.
- **The cracks the big shard leaves** (`scarHTML()` in `js/board-marks.js`) are inked splits that run to a point.
- **The menu's falling shards** (`js/storm.js`) are drawn on a canvas in the same style.
- Buttons, the phase bar and badges are plain style rules: an ink border (`--line`), a flat colour and a
  thin pale rim. A new kind of button only sets `--btn` and `--btn-rim`.

## The opening story

`js/art-intro.js` has one 320 x 200 scene for each line of the intro (`js/intro.js` names it with `art`)
and the shards over the title. It reuses the worlds' own parts, so a villager's house there is the house
on the cards. `artReach` and `artPoint` draw anyone's hand, open or pointing, in their own colours.

## The screens around a match

- **The champions as figures** (`js/art-figures.js`): one small standing drawing each, 120 x 142, in three
  moods: `idle`, `win` and `lose`, and `lift`, which is `win` holding a piece of the big shard. Each celebrates and loses in character: IP Man bows either way, The
  Simplistic gives a thumbs up, Soul Shepard grins wickedly (a false trail, see the clue log in
  `docs/world.md`), Boss Level shows its own empty health bar. They are used on the end screens, the
  campaign map, the menu, the deck tiles and the speech bubbles, so a new champion needs one. A deck with no
  champion is led by a hooded Shardkeeper.
- **The menu's doors, the campaign map, the trophies, the home shards and the app icon** are in
  `js/art-menu.js`.
- **Windows that explain something** (the welcome, a champion's ability, the big shard) show a picture beside
  their words: `picWindow()` with a `WINDOW_ART` scene or a campaign stop, in `js/art-menu.js`.
- **The big moments** (`js/moments.js`): the figure jumps into a band in its world's colour, with the words
  beside it.
- **The void** of Shard Sift's show (`js/sift-show.js`): four flat bands of purple with curved streaks, each turning at
  its own speed, and the big shard for each new card.
- **The match intro** (`js/match-intro.js`): both players' lands (`boardLand()`, a little brighter than on the table) and
  both champions' figures.
- **The badges** for tribes and classes and the worlds' emblems are in `js/art-badges.js`, 24 x 24. Few, big
  shapes: a badge is about 14 pixels wide on a table card.
- **Signs typed in words** (⚔ ♥ 🏆 🔒 💡 📜 ☠ 🛡 ★ ✓) are swapped for small pictures by `inkText()` in
  `js/art-pieces.js`, so no phone shows its own emoji.
- **Windows, tiles, tabs and banners** are style rules ("ink panels" in `css/style.css`): an ink line, one flat
  colour with a pale corner, a thin pale rim.

## Other art styles, as something to unlock (planned)

The owner wants other styles to be unlockable (23 Dec 2026; see "What a higher level unlocks" in
`docs/todo.md`). The thin pen and the glowing line are the same recipes with a different pen width and
`ART_COLORS`, so they need no new drawings. Painted pictures would be a third kind.

## Credit

The idea of limbs as tubes, and the spring that settles a movement (`--la-spring` in
`css/style.css`), come from https://github.com/JDhruv14/line-art-animation. Its pen was made two and a
half times thicker so it reads at card size, and its always-running motion was replaced by one-time CSS
movements. Its license:

> MIT License
> 
> Copyright (c) 2026 JDhruv14
> 
> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
> 
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
> 
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.
