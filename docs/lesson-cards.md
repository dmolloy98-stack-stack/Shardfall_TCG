# Lesson cards

Short notes for Claude, taken from Shardfall's own history, so the same mistakes aren't made again. They are
not game cards, and players never see them. The first four are also in `CLAUDE.md` in short form.
Added 27 Dec 2026. After 10 daily runs, check whether repeat fixes went down; if not, drop the cards that didn't help.

## 1. Fix the whole family

The most repeated problem: 17 separate fixes for 4 kinds of bug.

- **Situation:** You fix a tap, Back, Escape or drag bug on one screen.
- **Action:** Try the same bug on every screen, window and button that works the same way. Fix the ones the
  same small change covers. List the rest in `docs/todo.md`.
- **Lesson:** The same bug kept turning up next door. This could have saved the most repeat work.
- **Evidence:**
  - Double taps, 4 fixes: `b31136c`, `64641b4`, `b6e4523`, `d3287f5`. The 2 Dec version was replayed, and the
    bugs fixed on 16 and 22 Dec were already there.
  - Back button, 4 fixes: `a1b4369`, `d53efba`, `873a19d`, `87ca253`.
  - Holding a card, 5 fixes: `0b1feec`, `bc93bea`, `832422e`, `38bb2d6`, `e3e3399`.
  - Small tap areas, 4 fixes: `f066b9c`, `0f00460`, `013725b`, `014939d`.
- **Trigger:** double tap, Back, Escape, drag, tap area, daily improvement
- **Do not use when:** the bug can only happen in one place, or the change is a design choice.

## 2. Fullest case, smallest phone

Four problems in four days, 23–26 Dec.

- **Situation:** You add or change anything on screen.
- **Action:** Fill the screen (full hand, crowded table, longest words) at the smallest phone size, held
  sideways (the game isn't played upright; owner, 28 Dec 2026). Tap where the player sees each thing.
- **Lesson:** Screens passed with normal content and broke when full. The owner ran into the crowded table himself.
- **Evidence:** the Fight button pushed off screen (`ee3400a`), cards that couldn't be tapped in a crowd
  (`a224e61`), "What's new" off screen (`28a5f34`), a 7th card hiding Done (`185a187`)
- **Trigger:** new window, button, layout, phone, card size
- **Do not use when:** nothing on screen changes.

## 3. Shaky test, real cause

Five fixes in December.

- **Situation:** A test fails only sometimes, or only on GitHub.
- **Action:** Find what the timing or the deal changed before touching the test. Ask whether a fast player could
  hit the same thing.
- **Lesson:** Four were test problems, but one was a real bug that ignored players' first taps.
- **Evidence:** the real bug (`87e11be`); test problems (`f157b29`, where 41 tests got stuck, `35e16ae`,
  `5d7e88b`, `d8b3710`)
  Again on 28 Dec (pull request 120): a tap lost on a trembling card, on the pop-up table.
- **Trigger:** flaky, now and then, timeout, only on GitHub
- **Do not use when:** the test fails every time.

## 4. Win numbers last

Only twice, but both times the owner was told something wrong.

- **Situation:** You're about to give the owner win rates.
- **Action:** Use matches that weren't used for tuning, at least 1,000 for each version. Give the match count and
  the lowest and highest deck.
- **Lesson:** Early numbers made the decks look more even than they were.
- **Evidence:** `docs/done.md`: 47–53% was really 46–57% (22 Dec), and 600 matches misled where 1,800 didn't
  (24 Dec)
- **Trigger:** win rate, balance, starting health, new rule
- **Do not use when:** the owner says no test games, or it's only a rough check and labeled as one.

# Not proven yet

## 5. Show it before building it

A win, but the `look-advisor` helper already does this.

- **Situation:** A new look or animation.
- **Action:** Show 2–3 versions on the real screen, then build only the one picked.
- **Lesson:** No record was found of any of these picks being undone, though they were only days old.
- **Evidence:** `docs/look.md`, 23–26 Dec: card art, board, pop-up table, crowds, match intro, Shard Sift
- **Trigger:** look, animation, style
- **Do not use when:** fixing a look that's already decided.

## 6. New match opening, check the tools

It cost real time, but all on one day.

- **Situation:** Something new happens as a match starts.
- **Action:** Run every tool that starts a match, and make each one close or skip the new step.
- **Lesson:** The tools were photographing and timing the wrong screen.
- **Evidence:** `ac881c0`, `f157b29`, `a2bb91c`
- **Trigger:** match start, intro, opening hand
- **Do not use when:** the change comes later in the match.

## 7. Measure before speeding up

A win, partly covered by the speed tools.

- **Situation:** The game runs slowly or hot on a phone.
- **Action:** Measure, switch off one effect at a time, fix the worst one, then measure again.
- **Lesson:** The drawings looked guilty, but the glow around the cards was the main cause.
- **Evidence:** `2a0a67b`, `db3ab32`, traps in `docs/how-it-was-built.md`
- **Trigger:** slow, hot, choppy
- **Do not use when:** nobody has seen a slowdown.

## 8. Prove the computer plays it

Seen clearly only once.

- **Situation:** A card does something new.
- **Action:** Count how often the computer plays it before trusting win rates.
- **Lesson:** The computer never played Early Harvest, so its win rates would have meant nothing.
- **Evidence:** the 22 Dec trap in `docs/how-it-was-built.md`
- **Trigger:** new ability, new card type
- **Do not use when:** only a cost or stat changes.
