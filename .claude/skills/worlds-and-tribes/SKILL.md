---
name: worlds-and-tribes
description: >
  Renaming or adding a Shardfall fracture (world), tribe, class or champion: every place a name
  lives (data, rules, computer play style, card entrances and deaths, board colours, symbols,
  menus, campaign, tests, guide, docs, story bible, card sheet) and the owner's design rules for
  them. Use for "rename X to Y", a new tribe (Skeleton, Vampire, Cat, Dog), a new world, or a new
  champion.
---

# Worlds, tribes and champions

## The owner's design rules (Nov 2026)

- **A fracture is a broad world** where many tribes and classes live. Tribes and classes are what
  tell cards apart. Today: Simple, Wild, Undead, Mortal, Cyber (and Unbound = none).
- **Tribe** = what a character is (Villager, Monkey, Zombie, Martial Artist, Program, Human, Rat,
  Plant, Goblin; Turtle tokens). **Class** = what it does (Warrior, Mage, Scout, Guardian, Worker,
  Student, Master, Fighter). Scree is a tribe too: a hive from no world (Unbound).
- Card text: "Undead" means the Undead **world**; "Zombie" and "Monkey" mean those **tribes**
  only; "Fighter" means the **class**; "Simple" means the world.
- **A champion is the strongest of its tribe**, known across all worlds. A tribe may have several
  champions (a second Villager champion is planned), but **a deck holds only one champion card**
  (`max_unknown_kinds` 1, at most 2 copies). Today: The Simplistic (Villager), The Man Ape (Monkey),
  IP Man (Martial Artist), Boss Level (Program), Soul Shepard (Zombie), Cairn (Scree).
- Infection adds the Zombie tribe but keeps the character's own world.
- Names are the owner's: offer 2–3 options with a recommendation and wait (see `ideas-menu`).
- Names in the fracture, tribe and class lists must not clash (a plain word in an Effect is
  read as fracture first, then tribe, then class; `js/effects.js` `selectorFilter`).

- **A champion starts in an act**, and the act decides who they care about: Act I, Soul Shepard; Act II, Flinder; Act III isn't decided. A
  champion from a later act sees her as just another champion (`docs/world.md`, "The three acts").

## A new champion starts as a form

The Google Sheet "Shardfall – Champion intake form" (id `1G1zXKi4fOSWlS93iAlvhnEhpA5L1J7uOp21O-AZCY7s`) holds one tab for each champion idea.
The owner's answers are in column C of Parts 1 and 2. Find a question by its words in column B, not by its row number.
- **When a tab's Status is Submitted**, fill in Part 3 only, then set it to Reviewed. Never fill a blank answer in Parts 1 and 2: list it
  under "Open questions". Approved, Later and No are the owner's.
- The review uses `docs/decks.md` and the `card-budget` skill (match-ups, balance), `docs/world.md` and the private story secrets doc
  (conflicts), the Inspiration log and `docs/todo.md` (overlap), and the `new-mechanic` skill (size). Say which match-ups are
  predictions and which were measured. Sketches are line art (`docs/line-art.md`) on a claude.ai canvas.
- **When it is Approved**, Part 5 holds the row for `data/champion_abilities.csv`. Build it with the steps below, and set In game when it merges.
- The sheet can hold story secrets, so copy nothing from "What do they hide?" to GitHub.
- "All champions" finds answers by cell address. If a row is added to the form, fix its formulas.

## Every place a fracture name lives (rename all, in one change)

Find them first: `grep -rnI "\bOldName\b" --exclude-dir=.git --exclude-dir=phone-table --exclude-dir=original-lua .`
(deck names like "Monkey Starter" and card names like "Smart Monkey" are not fracture names).

| Where | What |
|---|---|
| `data/factions.csv` | FactionID, Name (what players read), colour, SymbolKey (its medallion), Description, Entrance and Death (how its cards enter and leave the table) |
| `data/cards.csv` | Fracture column (hybrids `Mortal+Wild`) |
| `data/decks.csv` | Faction column of each starter |
| `data/ai_styles.csv` | the Fracture column (how that world's deck plays) |
| `js/champions.js` | each champion's Almanac examples in its `guide` (`c.group === "…"`); a campaign stage takes its world from the champion card's Fracture |
| `js/art-boards.js` | `WORLD_LANDS`: the world's land on the boards |
| `js/art-pieces.js`, `js/fx.js` | `PIECE_BANG` and `WORLD_BITS`: its burst and what flies off when it hits |
| `js/rules-champions.js` (and any rules file) | any rule naming it (`inGroup(c, "…")`; today the one use is The Simplistic's bonus) |
| `tools/*-test.js` | tests that pick cards by `c.group` |
| `guide.html`, `README.md`, `data/README.md`, `docs/decks.md`, `docs/start-here.md` (glossary), `docs/code-map.md` | player and builder docs |
| `docs/world.md` | "Fractures, tribes and classes", the champions table, the clue log |
| Card sheet | Cards column I, Decks column D, Fractures tab, Lists tab, Start here |

## Every place a tribe name lives

`data/cards.csv` Tribes column; `TAG_ART` in `js/art-badges.js` (its badge; a missing one
shows the first letter until it is drawn); scripts using `hasTribe(c, "…")` in
`js/effects.js`, `js/engine.js`, `js/progress.js` (trophies), `js/fx.js` (card reactions); token
tribes in `data/tokens.csv` (Master Rat's turtles); `tools/kinds-test.js`; the guide's Tribe line;
`data/README.md`; `docs/world.md`; the sheet's Cards column G and Lists tab.

## Adding a new tribe to a world (e.g. Skeleton in Undead)

1. The owner designs the cards (sheet rows marked Ready → `sheet-sync`).
2. The tribe needs no code unless a card says "your Skeletons" (then `hasTribe`). Draw its
   badge in `TAG_ART` (`js/art-badges.js`); `tools/art-test.js` lists the ones still missing.
3. Cards that say Undead reach it automatically (it is in the Undead world).
4. Update the lists above (guide, data README, world.md, this skill's tribe list, Lists tab).

## Adding a new world

Needs, besides cards: a `factions.csv` row (name, colour, symbol, description, order, entrance and
death; it can reuse an existing symbol, entrance and death, so no code is needed), a
`data/ai_styles.csv` row, its land on the board, and a starter deck. Ask the owner for the name,
colour and feel; Claude proposes the animations. Only a brand-new medallion symbol (`EMBLEM_ART` in
`js/art-badges.js`, by SymbolKey), entrance (`.enter-<name>` in `css/style.css`) or death style
(`DEATHS` in `js/table-effects.js`) needs code.
On the pop-up table a new world attacks like Simple until it has its own move (`WORLD_MOVES` in
`js/popup-attacks.js`) and has no standing scenery until it is drawn (`POP_SCENERY` in `js/art-popup.js`).

## Adding a new champion

Pictures it needs (each falls back to something plain until drawn; `tools/art-test.js` lists them): its card
(`js/art-champions.js`), its home on the board (`js/art-boards.js`), its figure in three moods
(`js/art-figures.js`) and its world's campaign stop (`js/art-menu.js`).
On the pop-up table it attacks like the rest of its world until it has its own move (`CHAMPION_MOVES` in
`js/popup-attacks.js`, and its name in an `attack_<CardID>` row of `data/ui_text.csv`). Ask the owner for the idea.

Needs: the card (Unknown rarity, its tribe), an ability (`data/champion_abilities.csv` +
an entry in `CHAMPION_RULES` in `js/rules-champions.js`, which also holds its shard bonus), and one
entry in `CHAMPIONS` in `js/champions.js` holding everything else about it: voice lines, play
style, its campaign stage (if the owner wants one) and its Almanac notes (`story-writing` for the
words); and tests in `tools/champions-test.js`. Then its deck's section in `docs/decks.md`, its name in the README, and its
row in `docs/world.md`. What it secretly hides goes in the private story doc, not on GitHub (`story-writing`). Two champions of one tribe can't
share a deck (the one-champion rule already enforces it).
Everything names a champion by its card's CardID (`CHAMPIONS`, which also builds `CAMPAIGN`), so **renaming a champion is only a change to its Name in
`data/cards.csv`** (plus the story text that mentions it).

## Checking a rename or addition

1. `node tools/test-all.js`. A real play change moves the fingerprints: update `EXPECTED` and
   CLAUDE.md, and say why.
2. `balance` skill: win rates before and after.
3. `browser-check`: the Almanac's Fracture and Tribe filters, the board, deaths and entrances.
4. Search again for the old name; only deck and card names should remain.
5. Update the card sheet, check its Check columns say OK. Run `node tools/docs-check.js`: it lists every document that
   doesn't name the new world, tribe or champion yet.
6. `pr-cycle` (push, pull request, merge), then `backup`.
