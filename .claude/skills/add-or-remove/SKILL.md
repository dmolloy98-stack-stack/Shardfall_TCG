---
name: add-or-remove
description: >
  Making sure something is added, renamed or removed everywhere in Shardfall, not just where it was noticed:
  a label on the cards, a skill, a rule, a word players read, a screen or a card. Covers the files, every
  screen, the pictures, the tutorial and guide, the card sheet and the claude.ai pages. Use before saying
  "it's gone" or "it's in", and when the owner asks "is it completely gone?" or "did we miss anywhere?".
---

# Is it everywhere, or gone everywhere?

Why this exists: when Class was removed (Update 137), every word was gone, but five of the six pictures in How to play still showed
the class badges. Words are easy to search for. Pictures, and places outside GitHub, have to be looked at.

## 1. List the names first

Write down every form it takes before changing anything: the word, its plural, the names inside it (Class was also Warrior, Mage,
Student…), the code name if it differs (a fracture is `group` in code), and its picture or badge.

## 2. Find it

```bash
node tools/find-everywhere.js Class Classes
```

It searches the files, then opens every screen and card window at desktop and phone size and reads what a player would. Run it before
the change (your list of places to fix) and after (it should be empty, or complete). Words two things share need a person: "Student" is
still part of White Belt Student's name. `--quick` skips the screens.

**Adding or renaming something?** Search for the thing most like it. Every place that lists its neighbour needs it too.

## 3. Every place to check

| Place | How |
|---|---|
| Card texts, effects, skills, decks, rules, screen words | `data/*.csv`; the tool lists them |
| Cards, detail window, Almanac and its filters, deck builder and its filters | the tool, then look at screenshots (`browser-check`) |
| Badges and drawings | `js/art-*.js`; `node tools/art-test.js .` |
| Tutorial: the steps, and the labelled card | `js/tutorial-steps.js`, `anatomyHTML()` in `js/tutorial.js`. The tool opens only the first step, but reads the words of all of them |
| How to play | `guide.html` |
| **Pictures: all six in `guide/`, and `assets/share.jpg`** | The tool can't read them. **Open every one.** If how a card or the table looks has changed, retake them all with `node tools/guide-shots.js` (its first lines say how to get the right lettering), not just the one you noticed. `assets/share.jpg` comes from `tools/make-icon.js` |
| The computer player | `js/ai.js`, `data/ai_styles.csv` |
| Tests and tools | add one that fails if the thing comes back, or goes missing |
| Documents and skills | the tool lists them; `node tools/docs-check.js`; the glossary in `docs/start-here.md` |
| Card sheet: Cards, Tokens, Lists, Effects guide, Start here | `sheet-sync` skill. Never delete a column: rename it "OLD – …" and hide it |
| Champion intake form, if champions have it | `worlds-and-tribes` skill |
| Playable claude.ai copy and the dashboard | rebuilt by the `backup` skill after the merge |

## 4. What stays, on purpose

- **What's new** keeps its old updates as they were written. It is history.
- **Removed things are kept as a reference** (owner's rule): an entry in `docs/dropped-ideas.md` with what it was, what used it, and the
  last commit that had it.
- A saved deck or setting that used it must still load (`SAVE_UPGRADES` in `js/saves.js`).

## 5. Related recipes

A world, tribe or champion: `worlds-and-tribes`. A card or a number: `card-change`. A brand-new rule: `new-mechanic`. Code: `add-feature`.
This one is the last check for all of them.

## Before telling the owner

The tool ends `PLAYERS DON'T SEE IT ANYWHERE` (or finds it in every place you meant), every picture was opened, and the sheet was
checked. Say what was left on purpose and where.
