# Start here

For anyone joining Shardfall. Find your job in the first table, read two pages, and make a small first change. Everything
else on this page is for looking things up.

**First, whatever your job:** play one match (the link is in the [README](../README.md)), then skim the [glossary](#glossary).

**Spoilers:** [`docs/world.md`](world.md) tells the hidden story. Play the campaign first if you want to find it yourself.

## Your path

| Job | Read first | Where the work lives | A good first change | What needs the owner's OK |
|---|---|---|---|---|
| **Coding** | [code-map.md](code-map.md), then [how-it-was-built.md](how-it-was-built.md) | `js/`, `css/`, `tools/` | Fix one small bug and add a test for it | Anything that changes the rules, saved progress or how a card plays |
| **Card design** | [decks.md](decks.md), then the "Start here" tab of the card and deck builder sheet | The card and deck builder sheet | Add one card to the Cards tab with the Status "Draft" | Every card, deck and number |
| **Art** | [look.md](look.md), then [line-art.md](line-art.md) | Line art: `js/art-….js`. Painted art: the Art folder in Drive, tracked in the Art log | Sketch one card two ways | Every look |
| **Story** | [world.md](world.md) | `docs/world.md`. Card stories are the "Flavor text" column in the sheet | Draft a story for one card | Every word players see, and every clue |
| **Sound** | [look.md](look.md), "The feel" | No home yet. Sound is on hold, and the owner is handling it | List five moments in a match that need a sound | Everything, before you start |
| **Testing** | [`guide.html`](../guide.html), then [playtests.md](playtests.md) | `docs/playtests.md` | Play one match and write it up with the form at the top of that page | Nothing. Write down whatever you see |

**How a change gets in.** Make it on a branch, run `node tools/test-all.js`, and open a pull request. GitHub runs the tests, and it
is merged only when they pass. If you don't use GitHub, tell the owner what you want changed and Claude makes the change.

**Who decides.** The owner, Daniel, decides the story, characters, cards, look and feel. Offer two or three options and say
which you'd pick.

## Where is it?

Each kind of information has one home. If two places disagree, the home is right.

| Looking for… | Its home |
|---|---|
| The rules, for players | [`guide.html`](../guide.html) |
| Cards, decks, champion abilities and rule numbers | The tables in [`data/`](../data/README.md). The card and deck builder sheet is where new ones are designed, and it is kept matching |
| How each deck plays | [decks.md](decks.md) |
| What stats a card should get for its cost | Run `node tools/card-budget.js`, or ask Claude. How to read it: the `card-budget` skill |
| Each world's colour and symbol | `data/factions.csv`. The colours drawings use are `ART_COLORS`, explained in [line-art.md](line-art.md) |
| Win rates | [status.md](status.md), "Balance" |
| The story, champions' personalities and clues | [world.md](world.md). New secrets are in a private Google Doc, "Shardfall – story secrets"; ask the owner |
| How the game looks, and why | [look.md](look.md) |
| How card pictures are drawn | [line-art.md](line-art.md) |
| Which file does what | [code-map.md](code-map.md) |
| Why the code is built this way | [how-it-was-built.md](how-it-was-built.md) |
| What's left to do, and deck ideas | [todo.md](todo.md) |
| What's finished, and the decisions behind it | [done.md](done.md) |
| Ideas turned down | The end of [todo.md](todo.md). Full plans are in [dropped-ideas.md](dropped-ideas.md) |
| New ideas, and the owner's Yes, No or Later | The Inspiration log (Google Sheet) |
| What happened when people played | [playtests.md](playtests.md) |
| The current version, and what waits on the owner | [status.md](status.md), or the owner's dashboard |
| What changed for players | `data/whats_new.csv`, or "What's new" in the game |
| Every change ever made | The change history (Google Doc), or GitHub's pull requests |
| Plans waiting on the owner | [online-play.md](online-play.md) (Play a Friend), [play-numbers.md](play-numbers.md) (anonymous numbers), [real-phones.md](real-phones.md) (real phones) |
| How Claude works on the project | [`CLAUDE.md`](../CLAUDE.md), the recipes in `.claude/skills/`, and [lesson-cards.md](lesson-cards.md) |

### In Google Drive

The folder is "Shardfall _ CardGame". It is private, so ask the owner to share what you need.

| What | For |
|---|---|
| Shardfall – card and deck builder | Designing cards and decks |
| Shardfall – Champion intake form | New champion ideas, from a first thought to Daniel's Approved, Later or No |
| Shardfall – Inspiration log | The idea inbox. A built idea gets a note, and its real version is then in the game files |
| Art, with the Art log | Painted art, one folder for each world |
| Research | Studies of other card games |
| Shardfall – story secrets (PRIVATE) | New story secrets. For story writers only |
| GitHub mirror | Backups and the change history |
| Archive – old Lua version (Aug 2026) | The home for files from the first version: `data`, `Decks_Cards`, `.devin`, `backups` and the loose July and August files. Until they are moved in, they sit beside it. **Not used by today's game** |

### Pages on claude.ai

These are private to the owner.

| State | Pages |
|---|---|
| **Live**, updated with every change | Shardfall (a playable copy); Shardfall Dashboard |
| **Useful reference** | Shardfall story outline (an easy read; `docs/world.md` is the master); Shardfall Turn Flow; Shardfall campaign map sketches; Flinder and detective sketches; Scree look sketches; Shardfall intro options; What is Shardfall missing?; Stormbound Lessons for Shardfall |
| **Old**, decided or replaced | Shardfall File Map (use [code-map.md](code-map.md)); Shardfall Scree preview; Shardfall pop-up table; Shardfall card preview; Shardfall board looks; Shardfall line art; Shardfall Protected Looks |

## Glossary

| Word | What it means |
|---|---|
| **Shard** | A piece of a shattered world. In the story every card is a shard |
| **Shardfall** | The disaster that broke the worlds, and the game's name |
| **Shardkeeper** | Someone who can command shards: the player and the champions |
| **Fracture** | The world a card comes from: Simple, Wild, Undead, Mortal or Cyber. Some cards come from two |
| **Unbound** | A card from no fracture. It is written `N/A` in the tables |
| **Tribe** | What a character is, such as Monkey, Zombie or Scree |
| **Class** | What a character does, such as Warrior or Mage |
| **Champion** | The strongest of a tribe, and the heart of a deck. A deck holds one, and its ability works all match |
| **Level up (champion)** | When a champion's ability gets stronger during a match. The card itself doesn't change |
| **Signature card** | A card only its champion's deck can use |
| **Big shard** | The giant shard that lands in round 8. Whoever breaks it gets a bonus, and their world takes over the table |
| **Shard Sift** | Swapping up to two cards from your opening hand |
| **Home shard** | Picked with your deck; it decides how your mana grows |
| **Frontline, backline** | Characters stand in front. Areas and spare equipment sit behind |
| **Infest** | The Scree skill: when this dies, put a Milktooth on the enemy's side |
| **Milktooth** | A tiny Scree that sits on the enemy's side and bites them each turn |
| **Drain** | Damage this deals also heals its player |
| **Runt** | Can't attack, block or grow |
| **Rally** | Monkeys hit harder when three or more Rally characters are out |
| **Almanac** | The in-game book of every card |
| **Star map, trail** | The campaign's map of worlds, and the path with stops inside a world |
| **Plot** | A planned kind of face-down card for the mystery deck. Not in the game yet |
| **Line art** | The bold ink style of every card picture, drawn in code |
| **Effect** | The line in a card's row that tells the game what the card does. Ability is the version players read |
| **Draft, Ready, In game** | A row's status in the builder sheet: still being worked on, ready to add, added |
| **Pull request** | A change waiting to be tested and merged on GitHub |

All the card skills are in the guide, and in `data/skills.csv`.

## Keeping this page true

Whoever adds, moves or retires a document updates this page in the same change. `node tools/docs-check.js` compares the documents
with the game and says what has drifted. It runs before every pull request.
