---
name: balance
description: >
  Measuring how fair Shardfall is: deck win rates, first-player advantage and game length from
  many computer-vs-computer games, before and after a rule, card or deck change. Use when a
  change could affect who wins, when the owner asks for win rates or simulations, or when tuning
  or optimizing decks.
---

# Balance testing

## The tool

```bash
node tools/winrates.js 10            # quick read (under a minute: the decks play side by side)
node tools/winrates.js 50            # solid read (about 4 minutes; run in the background)
node tools/winrates.js 20 --check    # what GitHub runs on every pull request: warns outside 40-60%
node tools/winrates.js 50 --pairs    # also every pairing
node tools/winrates.js 50 --skill    # also a careful computer against a careless one (twice as long)
```

It plays every starter deck against every other with the computer on both sides
(`tools/selftest.js`, the same well-spread seeds every time) and prints each deck's win rate, the first player's
win rate and the average game length. Each game per pairing adds about 13 seconds, so 50 per
pairing (~1,250 games) takes about 11 minutes: start it with `run_in_background` and keep working.

The same games also answer three more questions, printed under the win rates:
- **Comebacks:** how many winners were once 8 or more health behind, and how often the player ahead on
  health halfway through wins. Near 50% means the match is still open at half time; well above it means
  whoever gets ahead stays ahead.
- **Champions:** in how many matches each champion's card is played, against the owner's goal.
- **Mostly left in the hand:** cards that were drawn but not played in half or more of those matches. Either
  they cost too much for a match of this length, or the computer doesn't see what they are worth
  (check that first: "The computer ignores what `evaluate()` doesn't count" in `docs/how-it-was-built.md`).

`--skill` plays the games again with one careless side (it makes a random choice 4 times in 10). If the
careful side wins only a little over half, luck decides too much. The figure is only good for comparing one
version of the game with another, because how careless the careless side is was Claude's choice.

These are computer players. What a person sees and feels goes in the playtest log (`playtest-log` skill).

## Trying changes: the balance lab

`tools/winrates.js` always plays the same matches. They look more even than fresh ones do (26 Dec 2026: 46–54% there,
39–61% on fresh ones), so never choose or judge a change by them. Use the lab:

```bash
node tools/balance-lab.js versions.json                          # today and each version, 1,000 fresh matches each
node tools/balance-lab.js versions.json --matches 3000 --cards   # the finalists, and what each card is worth to its deck
```

`versions.json` names each version and its changes (the form is at the top of the tool); keep it in the scratchpad.
Nothing in the game changes. 1,000 matches take about 5 minutes on two processors and are good to about 5 points
either way for each deck; 3,000 to about 3. Run it in the background, and don't switch branches while it runs.

How to use it (the plan the owner approved, 27 Dec 2026; the ideas come from the game-balance-audit skill, which
isn't installed):
1. **Find the cause first**, with `--cards` and `tools/winrates.js --pairs`. A weak deck often has one or two bad
   matchups, not a weak champion.
2. **Try about 8 versions**, each with as few changes as possible, 1,000 matches each.
3. **Play the best two and today's version 3,000 times each**, on new matches.
4. **The owner picks.** Give him the choice in cards and health, with the lowest and highest deck.

The owner's limits: champions' starting health shouldn't differ much, because players read more health as a better
champion; Soul Shepard stays at 28, and 20 is the lowest. He is happy with small changes to any card.

A card's "points of win rate when drawn" is a hint, not proof: it also depends on how well the computer plays the card.

## Before and after at the same time

To compare the old rules with your uncommitted change, run the old version from a side copy:

```bash
SP=<scratchpad>; git worktree add -q $SP/before HEAD && cp tools/winrates.js tools/selftest.js $SP/before/tools/
(cd $SP/before && node tools/winrates.js 20 > $SP/wr_before.txt 2>&1 &)
(node tools/winrates.js 20 > $SP/wr_after.txt 2>&1 &)
```

Both finish in about 5 minutes for 20 per pairing. Wait with a background `until` loop (never a
foreground `sleep`), then `git worktree remove --force $SP/before`. Use the same game count for
both, and report them side by side.

## Targets (accepted by the owner so far)

- Every starter deck about 45–58%. The owner is **fine with some starters being stronger**:
  they are a baseline, and custom decks are the real test. Don't over-tune.
- First player wins about 52% (since 22 Dec 2026 the second player starts with an extra card, on top of
  the one-time +1 mana token). The owner is fine with the second player being slightly ahead.
- To even out starter decks, look for one cheap card to change by 1, and use the champions' starting health
  (StartingHealth in `data/champion_abilities.csv`) for small steps: one health is worth about 2 points of win rate.
- **A champion's card is played in 20% to 60% of its deck's matches, depending on the deck** (the owner's goal,
  26 Dec 2026; `CHAMPION_GOAL` in `tools/winrates.js`). The tool says which are outside it. It isn't a
  warning on pull requests.
- A match lasts about 14–15 turns (both players' turns counted). The owner wanted matches
  "longer, but not dragging"; health is 25 without a champion.

## How to run a balance change

1. **Measure before** with the same game count you'll use after.
2. Make the change.
3. **Measure after**, on matches that weren't used to pick the numbers (the balance lab plays new ones every run). Numbers tuned and tested on the same matches look better than they are. Report both in a small table in plain words ("Monkey went from 41% to
   47%"). Mention the game count, since small runs swing by ±5%.
4. Only the owner decides card and rule changes. When results suggest a fix, offer 2–3
   options with numbers, recommend one, wait.
5. A change meant to alter play changes the fingerprints. Run `node tools/test-all.js`, put the
   new numbers in `EXPECTED` at the top of `tools/test-all.js` **and** the `ai 2` number in
   CLAUDE.md, and say so in the commit and to the owner.
6. Update the win rates in `docs/status.md` (`node tools/make-status.js --winrates`). They live only there. If a deck list
   changed, update its row in `docs/decks.md`.

## Deck optimizing

When asked to tune a starter deck: keep it 35 cards and within the deck rules (max 4 copies, one
champion kind with max 2 copies; `data/game_rules.csv`); keep the deck's play style from
`docs/decks.md`; change a few cards at a time and re-measure. Owner history:
decks should have plenty of 0–2 cost cards; Monkey needs enough Rally characters.

## Odd states

`node tools/selftest.js . rand 1000` plays random legal moves to find crashes and stuck games
that the computer never reaches. Run it after any rules change.
