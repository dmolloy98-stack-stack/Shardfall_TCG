---
name: new-mechanic
description: >
  Adding a brand-new kind of card, skill or rule to Shardfall (Plot and Flinder's burning are the first
  in line), or judging how big a job one would be: what the words can already do, every part of the game
  it touches, hidden cards, teaching the computer, the tutorial, the guide and tests. Use before building
  a new mechanic, and for the "how much new code" answer on the champion intake form.
---

# A new mechanic

**The owner's rule (21 Dec 2026): a big new mechanic gets its own deck**, with enough cards to build a whole deck
around it. It isn't mixed into today's decks. (Cards that set each other off are the exception.) The mechanic, its
name and its cards are the owner's; offer options and wait.

## 1. Can today's words already say it?

Most ideas need less than they seem to. Check in this order, and stop at the first yes:
1. **The ability words** (`data/README.md`, "Writing effects"): no code. Draft the Effect and run
   `node tools/explain-effect.js "<the effect>"`.
2. **A champion hook** (`champHook()` and the list at the top of `js/rules-champions.js`): a little code.
3. **One new word or skill:** `ability-words` skill.
4. **A new rule:** the rest of this page.

## 2. How big is it?

| Size | What it means | Examples |
|---|---|---|
| **Small** | Today's words and hooks, or one new word | Cairn's "eats 2 Milktooths instead of dying" |
| **Medium** | One new rule that everyone can see, in one rules file, that the computer needs to learn | Infest and Drain (`js/rules-infest.js`) |
| **Large** | A new kind of card, hidden information, something saved on a card for the whole match, or a new step in a turn | Plot; Flinder's burned cards, which keep a mark in the deck and the hand |

One thing from this list moves it up a size: it is hidden from a player; it changes cards that aren't on the table; it
needs a new screen or window; it can happen on the other player's turn.

## 3. Settle the rule before any code

Write it as the owner would say it at a table, then get his answer on each of these:
- When does it happen, and who chooses? What if there is no target?
- What happens twice: on the same card, by two cards at once, or at the same moment as a death?
- What does the other player see, and how do they fight back? Every mechanic needs a counter.
- Does it work on champions, tokens, equipment, and cards taken from the other side?
- Is there a limit? (Nothing may set itself off forever.)

## 4. Every part it touches

| Part | Where |
|---|---|
| The rule, in its own file if it is more than a few functions | `js/rules-….js`; `js/rules-infest.js` is a good example. Add it to `GAME_SCRIPTS` in `js/data.js` |
| Anything a player does is a move | `MOVES` in `js/engine.js`, sent with `move()`, so replays and bug reports work |
| The state must copy cleanly | no functions or page parts in `S` (`add-feature` skill) |
| Numbers the owner may tune | `data/game_rules.csv` |
| A new skill, or words for cards | `data/skills.csv`; `js/effects.js`; `tools/explain-effect.js`; the sheet's Skills and Effects guide tabs |
| **The computer:** using it, and playing around it | `evaluate()` and `AI_CHOICES` in `js/ai.js`, `data/ai_styles.csv`. If `evaluate()` doesn't count it, the computer ignores it, and win rates mean nothing |
| What it looks like, and what it would do before you commit | `js/board.js`, `js/previews.js`; look options from `look-advisor` |
| Words on the screen | `data/ui_text.csv` |
| Teaching it | `guide.html`; hints in `js/help.js`; the tutorial only if every player meets it |
| Words for newcomers | the glossary in `docs/start-here.md` |

**Hidden things** (such as Plot) must stay hidden in three places: the pass-the-device screen and both players' views in Two Players;
the battle log and turn history; and later Play a Friend (`docs/online-play.md`). The computer must not peek either:
it may use only what a person in its seat could see.

## 5. Build it in this order

1. The rule with its own `tools/<name>-test.js`, which `tools/test-all.js` picks up by itself. Nothing in today's decks uses it, so the
   play fingerprints must not move.
2. The computer. Play it against today's decks (`balance` skill).
3. The screen, at desktop and phone size (`browser-check` skill).
4. Words, guide and hints.
5. The deck goes in last (`worlds-and-tribes` for a new champion or world, `sheet-sync` for the cards), then the owner plays it.

Each step can be its own pull request. Before the first, run `architect-review`.

## For the intake form

Answer in three lines: the size and the one reason for it; which of today's words and hooks it can use; the biggest risk.
