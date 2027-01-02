# Playtest log

What happened when people played Shardfall, newest first. Computer matches say whether the game is fair
(`balance` skill); only people can say whether it is clear and fun. The `playtest-log` skill says how an
entry is written.

**The one rule: keep what happened apart from what people thought.** "Pressed Pass turn twice, then
looked for Undo" is what happened. "The buttons are confusing" is what they thought. Both matter, but a
fix is chosen from what happened. When a player suggests a fix, write it down as something they said, and
look for the problem behind it.

This page is public, so a tester is "a friend" or "a cousin", never a full name.

## Copy this for a new entry

```
## YYYY-MM-DD · who played · Update N · phone or computer · kind of match

**What we wanted to find out:** one question, or "nothing special, just played"

**What happened**
- only what could be seen: what they tapped, where they stopped, who won, how long it took

**What they said**
- "their own words, in quotes"

**Worst first**
1. The problem → the likely cause → the smallest thing to try

**What came of it:** the update that changed something, or "nothing yet"
```

Good questions to ask after a match: What was the best moment? What was the most annoying one? Was there a
turn when you didn't know what to do? Did you feel you could still win when you were behind? Would you play
again right now?

---

# The log

The entries up to 26 Dec 2026 were put together from notes already in the project (`docs/done.md`,
`docs/how-it-was-built.md`, `docs/look.md` and the change history). The notes didn't always say which device
or how many matches, so the entries don't either.

## 2027-01-02 · the owner · after Class was removed (Updates 137 to 139)

**What we wanted to find out:** whether Sensei, 5th Degree Master, Dojo and Fight Choreographer are too strong together now that they
help every Martial Artist, and whether the cards look right without the class badge.

**What they said**
- Getting all three out together "is supposed to be strong so I'm okay with it".
- The cards without the class badge look good.

**What came of it:** nothing to change. Don't weaken those cards for being strong together.

## 2026-12-27 · the owner · the Scree deck again, Cairn at 28 with unlimited healing (preview copy)

**What they said**
- "Does not feel impossible to play against, but definitely weak to certain spells." Expects Flame Surge to be a
  staple against Cairn once people make their own decks.

**What came of it:** Cairn starts at 26, the unlimited healing stays, and the Scree went into the game (pull
request 119).

## 2026-12-27 · the owner · the Scree deck (preview copy)

**What they said**
- "Way too powerful": put the Milktooths' Drain back to 1, and let Cairn start above 20 health.

**What came of it:** Milktooths bite for 1 instead of 2, and Cairn starts at 28 health (pull request 119).
Then the owner asked for three more: Milktooths that can never attack, block or grow (the new skill Runt),
healing above Cairn's starting health, and Shrillthroat waking up to 5 Milktooths instead of 3.

## 2026-12-26 · the owner · after a couple of games

**What they said**
- Asked for a loading screen that says you are going into a match and which champion you face.
- Asked for the whole hand and the Done button in Shard Sift to show on a phone without scrolling.

**What came of it:** Shard Sift fits a phone (Update 112), and "Worlds collide" plays before every match
(Update 113).

## 2026-12-25 · the owner · long matches

**What happened**
- He ran out of cards late in long matches.

**What they said**
- He felt he had no options.

**Worst first**
1. Empty hands late → one draw a turn while mana keeps growing (computer matches agreed: from about a
   player's 8th turn, 1 turn in 10 starts with one card or none) → a way to turn spare mana into a card.

**What came of it:** pay 3 mana to draw a card, once a turn (Update 109).

## 2026-12-24 · the owner · first match on the pop-up table

**What happened**
- With two rows of characters, taps meant for a card at the back went to the card in front. Some cards
  couldn't be tapped at all.
- Attackers standing in front hid the numbers of the cards behind them.

**Worst first**
1. Cards that can't be tapped → each card's tap area stayed full size while the card was drawn small → only
   the card you see takes the tap.
2. Hidden numbers → big figures in a crowd → small figures in a crowd (his pick of three).

**What came of it:** both fixed in Update 106.

## 2026-12-23 · the owner · a phone held sideways

**What they said**
- "the screen is still pretty small when playing"

**Worst first**
1. Small cards → a third of the screen was empty → a table laid out for the phone's own size (his pick,
   option A).

**What came of it:** cards almost twice as big on a phone (Update 97).

## 2026-12-08 · the notes don't say who · blocking on a phone

**What happened**
- On every tap while blocking, the whole enemy row flashed dark and bright, so cards seemed to vanish and
  come back.
- Tapping a picked Tower to give it a second attacker took its first block back.

**What came of it:** calmer blocking, and a Tower can take two attackers (pull request 69).

## 2026-12-02 · the owner · blocking and the Battle buttons

**What happened**
- Attackers flickered during blocking, and some taps were lost.
- The Battle buttons in the middle of the table were too small to hit.

**What came of it:** characters are updated in place, so taps aren't lost, and the buttons moved beside Pass
turn (pull request 61).

## 2026-12-01 · the owner · a big attack

**What happened**
- All the attackers swooped at once and piled up like ghost cards, so nobody could see who hit for how much.
- The blocking bar covered the cards, and the shard gave no hint of what it was for.

**What came of it:** fights play one at a time, a Done blocking button, and a label on the shard (pull
request 57).
