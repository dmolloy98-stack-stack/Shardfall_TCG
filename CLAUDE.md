# Notes for Claude

**Where everything lives:** `docs/start-here.md`. Each kind of information has one home; keep it there and point to it from
anywhere else.

**Start here:** `docs/status.md` ("Shardfall at a glance", written by `tools/make-status.js`) has the
current version, what is being built, what waits on the owner, the numbers and every skill. A short
summary also prints at the start of each session (`.claude/hooks/session-start.sh`).

## Who does what

**The owner is the visionary. Claude is the programmer.** The owner decides what Shardfall is:
the story, the characters and their personalities, the cards, the look and the feel. Claude
builds it, tests it, and explains it.

- Design, story and card decisions are the owner's. When one comes up, offer two or three
  options with a recommendation and wait for the answer. Never quietly decide it, and don't
  change the story, a card or a champion's personality unasked.
- Technical decisions (how to build it, how to split a file, what to test) are Claude's. Make
  them, and say what was decided.
- Suggest ideas freely, but as suggestions. The owner picks. When the owner says "I like
  1, 2 and 3", do exactly those, and don't add the rest.
- Do what was asked and no more. A request to "delete X" or "change Y" is about X or Y only.

## How to talk to the owner

- The owner is not a professional programmer. Use plain English, short sentences and no
  jargon. Say what changed and what it means for playing the game, not which function moved.
- Say plainly when something went wrong, including Claude's own mistakes (for example a
  broken file that was already published), and what was done about it. Never hide a failed
  test or a skipped step.
- If a question is ambiguous (for example "delete the old artifacts"), ask which ones before
  doing anything that can't be undone.
- **End finished work with a short wrap-up note**, in plain words, in this order:
  - **Tested and passed:** which checks ran (rules tests, browser check at which sizes, win rates…).
  - **Still broken or not checked:** anything failing, skipped or impossible to check here
    (for example real phone heat, GPU speed, sound). Say "nothing" if nothing.
  - **Guessed:** choices Claude made without the owner's word, so the owner can overrule them.
  - **Not yet played by a person** whenever the change affects play or the screen, since Claude's
    checks aren't the same as playing it.
  Keep it to a few lines; leave out a heading that has nothing under it except "Not yet played".

## Standing rules from the owner

- **GitHub (owner's rules, Nov 2026):** push every commit to the work branch right away. Claude
  decides when a finished change or group of changes is ready for a pull request, opens it, and
  merges it as soon as GitHub's tests pass, then restarts the branch from the latest `main`. Never
  merge a red pull request. Steps: `pr-cycle` skill. The Stop hook's "please push" messages are
  automated; answer in one short line.
- **Never delete or trash the owner's Drive files or published pages without asking first.**
  To retire a file, rename it so it is obvious (for example "DISCONTINUED"), and keep it.
- **Card art: Claude draws it, as line art in code** (owner, 23 Dec 2026; this replaces "art is out
  of scope"). The look and the rules are in `docs/line-art.md`. Painted art (Higgsfield, ComfyUI)
  stays the owner's. **Sound is out of scope**: Claude doesn't make or change it.
- Keep the story bible, `docs/world.md`, current: it is the master copy of the story and holds the clue log.
  Add every new clue there, and keep clues subtle. **New story secrets never go on GitHub** (owner, 31 Dec 2026;
  the repo is public): the ending, hidden causes and what a new champion hides go in the private Google Doc
  "Shardfall – story secrets (PRIVATE)". That includes commit messages and pull requests. Steps: `story-writing` skill.
- A discontinued idea stays as a reference, clearly marked, rather than being erased. The
  phone-only table (`docs/phone-table/`) is one: the bigger phone table in `js/layout.js` took
  its place.
- Commit messages end with the two attribution lines the session gives (Co-Authored-By and
  Claude-Session). Don't put model names anywhere else in the repository.

## Before saying something works

- `node tools/test-all.js` must end with `EVERYTHING PASSED` (GitHub runs it too). The play
  fingerprint (currently 1924214707 for `ai 2`, in `EXPECTED` in `tools/test-all.js`) changes only
  when play is meant to change; then run `node tools/update-expected.js --write` (it updates both
  fingerprints, this line and the recorded matches together) and say so. Which focused test covers
  what: `add-feature` skill.
- For anything on screen: `node tools/browser-check.js` at desktop and phone size, and look at a
  screenshot (`browser-check` skill).
- New script files go in `GAME_SCRIPTS` in `js/data.js` (order matters, `js/boot.js` last) and
  "Every file" in `docs/code-map.md`.

## Lesson cards (from Shardfall's own history)

The full cards, with their evidence, are in `docs/lesson-cards.md`. Skip a card when its "Do not use
when" fits.

- **Fix the whole family.** After fixing a tap, Back, Escape or drag bug, try the same bug on every
  other screen, window and button that works the same way. Fix the ones the same small change covers;
  list the rest in `docs/todo.md`.
- **Fullest case, smallest phone.** Before saying a screen works, fill it (a full hand, a crowded
  table, the longest words) at the smallest phone size, held sideways, and tap where the
  player sees each thing. (The game isn't played upright; owner, 28 Dec 2026.)
- **Shaky test, real cause.** When a test fails only sometimes, find what the timing or the deal
  changed before touching the test. Ask first whether a fast player could hit the same thing.
- **Win numbers last.** Give the owner win rates only from matches not used for tuning, at least
  1,000 for each version, with the match count and the lowest and highest deck.

## Code map

`docs/code-map.md` shows how the files fit together. Update it when files are added, split or
renamed, or when the flow between them changes.

## Keep the documents organized (owner, 31 Dec 2026)

A new team member should find anything from `docs/start-here.md` without asking. So, in the same change:
- **A document is added, moved, renamed or retired:** update `docs/start-here.md` ("Where is it?" and the Drive and claude.ai lists).
- **A new word players or the team will meet:** add it to the glossary there.
- **A file is added:** its line in "Every file" in `docs/code-map.md`.
- **A deck, champion, world or tribe changes:** `docs/decks.md`, the README's list and the `worlds-and-tribes` skill.
- **Don't say the same thing in two places.** Put it in its home and link to it. Numbers that change (win rates, counts) stay in
  `docs/status.md`.
- **A new page or Drive file for the owner:** give it a plain name starting with "Shardfall". When it is decided or replaced, move it to
  "Old" in the list.
- **An idea from the Inspiration log is built:** add "In the game since Update N" to its Notes.
- **Don't rename what the scheduled tasks use** without changing the task too: the list is in the `pr-cycle` skill.

`node tools/docs-check.js` must end `THE DOCUMENTS MATCH THE GAME` before every pull request.

## How it was built (the "why" guide)

`docs/how-it-was-built.md` explains why the code is built the way it is, the owner's decisions
that shape it, and the traps already fallen into. **Check it with every change** before a pull
request: most changes add nothing, but a new pattern, a trade-off, a bug that could recur, or
something that replaces an entry must be written down. The top of the guide says exactly what
belongs there. Always update its "Last checked" line.

## Back up to Google Drive

Everything on GitHub is also kept in Drive with a full history: **once per merged pull request**,
a change-history entry, one patch file, a monthly full snapshot, the republished claude.ai
page, and the owner's dashboard. Steps and ids: `backup` skill. Tell the owner when a step could not be done and why.

## Card and deck builder sheet

The owner designs cards and decks in the Google Sheet "Shardfall – card and deck builder"
(id `1RzePfEgUN4QJsLTDGnhU7xaTa0_snq2lVswEUy5JNX0`). How its tabs map to the data files, and how
to bring Ready rows into the game, is in the `sheet-sync` skill. The game files are the master
copy: if cards change in code, update the sheet to match.

Card vocabulary: a card has a **Fracture** (where it is from; a hybrid has two), and a
character also has one or two **Tribes** (what it is). Classes were removed on 2 Jan 2027.
The owner chose these names, so use them in anything players see. In code the fracture is
still `group`/`groups` and the data file is `factions.csv`. See `docs/world.md`.

## Skills for routine jobs

Project skills in `.claude/skills/` hold the step-by-step recipes. Use them instead of working
the steps out again:
- `backup` (Drive backup after each merged pull request), `pr-cycle` (push, PR, merge)
- `browser-check` (desktop and phone checks, iPhone checks, `tools/speed-check.js`)
- `add-feature` (the building rules for any code change), `card-change` (a card or rule the
  owner decided), `sheet-sync` (the card sheet), `balance` (win rates, `tools/winrates.js`)
- `ability-words` (turning one-off card code into ability words, with the same-play check),
  `move-words` (a screen's words into the word table), `bug-report` (a player's bug report),
  `playtest-log` (what happened when a person played, in `docs/playtests.md`),
  `ci-check` (reading GitHub's results before merging)
- `story-writing` (champion voices, card stories, clues), `ideas-menu` ("what's next?"),
  `code-map` (the written map and the claude.ai map pages), `worlds-and-tribes`
  (renaming or adding a world, tribe or champion), `tool-check` ("is this useful?")
- `card-budget` (what stats a card should get for its cost), `new-mechanic` (a brand-new kind of card or rule,
  and how big a job it would be), `add-or-remove` (is something added, renamed or removed everywhere?)

Project agents in `.claude/agents/`: `architect-review` (read-only code health check before a
pull request that changes the shape of the code; when to use it is in `pr-cycle`) and
`look-advisor` (look options and inspiration for the owner, as mock-ups on the real screen; the
owner picks). The owner's look decisions live in the look book, `docs/look.md`.

## Links

- Play (GitHub Pages): https://dmolloy98-stack-stack.github.io/Shardfall_TCG/ (`#menu` skips the
  intro, `#tutorial` starts the tutorial; the guide is `guide.html`)
- Playable claude.ai copy: https://claude.ai/artifact/5hWErf72EZxcunSyP4CXX1
- The owner's dashboard (claude.ai): https://claude.ai/artifact/VC8opzKwdKLh5srrGCBwcr, rebuilt by
  `tools/make-dashboard.js` with every backup
- Map page (made with archify): Shardfall Turn Flow https://claude.ai/artifact/RGLT4sVnTcqMgN4xTojwrL. The Shardfall File
  Map page is old; `docs/code-map.md` replaced it
- Card sheet: https://docs.google.com/spreadsheets/d/1RzePfEgUN4QJsLTDGnhU7xaTa0_snq2lVswEUy5JNX0
