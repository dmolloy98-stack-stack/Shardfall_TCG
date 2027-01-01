---
name: story-writing
description: >
  Writing Shardfall's story text: champion lines and reactions, campaign scenes, card stories
  (flavor text), the intro, and hidden clues about the Shardfall, with a critique and a first-time
  reader's check of each draft. Use whenever new words for
  players are needed that carry personality or story, or when a clue is added or changed.
---

# Writing Shardfall's story text

**Story is the owner's.** Claude drafts; the owner approves. Never change a champion's
personality, a card's story or the hidden story unasked. For new lines, show drafts (2–3
options where there's a real choice, with a recommendation) and wait. Only put approved words
in the game.

## Read first

`docs/world.md` is the story bible: the setting, each fracture, the tone, **the hidden truth
(spoilers)** and the **clue log**. Read the parts that matter before drafting.

Tone: playful on the surface, with a dark story underneath (touchstone: *Adventure Time*).
Darker decks (the Undead world first) show more of the dark side. Clues are **very hard to notice**
(like One Piece). Early campaign fights get subtler clues than late ones.

## Secrets stay off GitHub (owner, 31 Dec 2026)

The repo is public. New secrets (the ending, hidden causes, what a new champion hides) go in the private Google Doc
"Shardfall – story secrets (PRIVATE)", id `1pHiztOZKXBrqyPGEsW9rD4u9p9VD-gOWa8v0kCSSFXs`. Older ones are still in `docs/world.md`.
- **Read it** (`mcp__Google_Drive__read_file_content`) before writing any story, along with `docs/world.md`.
- **A new secret:** add it there, with the date and that the owner decided it.
- **A clue that goes in the game:** log it in `docs/world.md` in words that don't give the secret away ("meaning
  in the private doc" is enough), and write what it means in the private doc.
- **Never** put a secret in code comments, test names, commit messages, pull requests or the change history.
- **No access to the doc?** Say so, and don't guess at what it says.

The "Shardfall story outline" page on claude.ai is an easy read of `docs/world.md`. When the story changes, update both, or say the
outline is behind.

## The champions' voices

A champion is the strongest of its tribe, known across every world. A tribe may have more than
one champion; a deck holds only one. Worlds (fractures) are broad; tribes and classes tell cards
apart (see "Fractures, tribes and classes" in `docs/world.md`).

The full personalities are in `js/champions.js` (`CHAMPIONS`, with the line keys explained at the
top) and `docs/world.md`. Short version:
- **The Simplistic** (Simple world; leads the Villagers): calm, plain, "why fight?". **Repeats its lines word for word, and
  every new line must reuse an old one exactly.** That's a clue that it's robotic (made by Boss
  Level). Never give it a fresh line.
- **The Man Ape** (Wild world; leads the Monkeys): loud, possessive, bananas and shards ("My jungle. My shards.").
- **IP Man** (Mortal world; leads the Martial Artists): polite and calm, a teacher; bows (`*bows*`); every fight is a lesson.
- **Boss Level** (Cyber world; leads the Programs): video-game talk (levels, continues, final boss); its motive is
  "level up". Being fight four, it can carry bolder clues.
- **Cairn** (no world; leads the Scree): quiet, short, calm sentences; more worried than cruel; the only Scree that can see or think.
- **Soul Shepard** (Undead world; leads the Zombies): gentle and sad; called **she** (owner, 28 Dec 2026); tends the fallen; blamed for the Shardfall but a
  victim.

## Where words live

| What | File |
|---|---|
| Champion in-match lines, tag, AI style | `js/champions.js` (`CHAMPIONS[...].lines`, keys: start, champion, hurt, low, hit, win, lose, shardLost, shardWon, fell, brink, outnumber, recallWin, recallLose) |
| Campaign story card (intro, scene, says) and the line after a win | `js/champions.js` (each champion's `campaign` entry; `stage` is its place in the order) |
| Card stories (flavor text) | `data/cards.csv` Description column **and** the card sheet's column O "Flavor text" (row = cards.csv line number); keep both the same |
| Intro panels | `js/intro.js` (`INTRO_PANELS`) |

Rules for card stories: a few words up to a few sentences; no rules text; plain English.
Champions speak in the campaign and in normal matches against the computer. They stay quiet
on the killing blow when the line would sound odd (see the `foe.health > 0` guard in
`js/campaign.js`).

## Check a draft before the owner sees it

For anything longer than a line or two (a scene, a trail, a champion's set of lines):

1. **Critique it** with `critique.md`: does someone want something, does something change, and do the
   words get in the way? Fix what is Claude's to fix.
2. **Give it to a first-time reader** with `first-reader.md`: a fresh agent that sees only the player's words.
3. Fix what they agree on, then show the owner the draft, with one or two lines on what the reader stumbled
   over and what changed. Say plainly if a check was skipped or wasn't blind.

These checks never approve anything. The owner does.

## Every new clue

1. Draft it with the plain meaning *and* the hidden meaning, so the owner can judge both.
2. Once approved and in the game, add a row to the **clue log** in `docs/world.md`:
   where | the clue | what it hints at.
3. Never state the truth outright. Check the "truth" section before writing anything about
   Boss Level, the Simplistic or the Zombies.

## Checking

`node tools/champions-test.js .` after changing `js/champions.js`; `node tools/test-all.js`
always. Look at long lines in the browser at phone size (`browser-check`) so speech bubbles
and story cards don't overflow.
