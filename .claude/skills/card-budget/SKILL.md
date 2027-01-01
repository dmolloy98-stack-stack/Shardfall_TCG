---
name: card-budget
description: >
  What stats and abilities a Shardfall card should get for its cost, judged from the cards already in
  the game. Use when the owner designs or prices a card, when filling in a champion's balance worries
  on the intake form, or when a card looks too strong or too weak before it is built.
---

# What a card should get for its cost

The owner decides every card. This is a yardstick for a first draft, not a rule: say where a card sits
and why, offer 2–3 versions, and wait.

## 1. Look at today's cards

```bash
node tools/card-budget.js                 # the usual Attack + Health at each cost
node tools/card-budget.js character 4     # every 4-mana character, to compare with
```

It reads the card tables each time, so don't copy its numbers into a document.

## 2. Price the new card

1. **Start from the middle number** at its cost. A card with no ability or skill should sit at or above it.
2. **Take something away for each ability or skill.** Find two or three cards at the same cost (or one
   more, one less) that do something similar, and place the new card among them. Say which ones.
3. **Cards that pay you every turn, or each time something happens, are worth far more** than they look.
   So are cards that draw, that take an enemy's character, or that hit everything.
4. **Ask what it does in its own deck.** A card that only works with its tribe can be stronger than one that
   works anywhere. Check that it can't set itself off again (an endless loop: see "A chain counter" at the end
   of `docs/todo.md`).
5. **Spells and areas have no stats.** Compare the effect with others at that cost: what does 3 mana of
   damage, healing or drawing buy today?

Today's cards aren't perfectly even, so "the same as an existing card" is a reason, not proof.

## 3. Champions

The owner's limits (Dec 2026):
- **Starting health:** 20 is the lowest. Keep it close to the others, because players read more health as a
  better champion. Soul Shepard stays at 28. Today's numbers are StartingHealth in `data/champion_abilities.csv`.
- **The champion's card should be played in about 20–60% of its deck's matches.** Cost is the main lever: making
  champions cheaper is how the owner got them played more. At 7 or 8 mana they mostly stayed in the hand.
- **The level-up should happen in many matches, but not all.** Estimate how often from a real number. For example,
  a player draws 6 or 7 cards after the opening hand.
- A champion's ability works all match, so price the deck with it on.

## 4. Say how sure you are

A guess from this page is a **prediction**: label it so. Once the cards exist, the `balance` skill gives the
real answer (`tools/balance-lab.js`, 1,000 fresh matches for each version), and the prediction is replaced.

## Answer format

One line on where it sits ("a little strong for 4 mana"), the two or three cards it was compared with, then the
versions: as drafted, one safer, one bolder, with a recommendation.
