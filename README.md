# Shardfall

A two-player fantasy card game that runs in the browser. Worlds have collided and shattered into shards, and every
card is a shard. Pick one of six starter decks, each from its own corner of the broken worlds, or build your own, then play
the computer or a friend on the same device.

**New to the project?** Read **[docs/start-here.md](docs/start-here.md)**. It has a short path for each job (coding, card
design, art, story, sound, testing), a "where is it?" list and a glossary.

## Play it

- **Online:** https://dmolloy98-stack-stack.github.io/Shardfall_TCG/ (every change merged into `main` goes live there by itself,
  including edits to the card tables)
- **On your own computer:** open a terminal in this folder, run `python3 -m http.server`, then visit http://localhost:8000.
  (Double-clicking `index.html` doesn't work: the game loads its cards from the `data/` folder.)

On a phone, hold it sideways.

## What's in the game

- **Six starter decks and six champions:** The Simplistic, The Man Ape, Soul Shepard, IP Man, Boss Level and Cairn. How each deck
  plays: [docs/decks.md](docs/decks.md).
- **Tutorial:** a five-minute first game with a coach. **How to play guide:** [`guide.html`](guide.html), with pictures, skills and
  beginner words.
- **Campaign:** a star map of six broken worlds under a cracked sky. Beat a world's champion and it mends; worlds open in steps, so you
  choose which to fight next. The Simple world also has a trail to walk, with small fights and a secret; more trails are coming.
- **Two players** on one device, **your own decks** in the deck builder, and the **Almanac**, which shows every card.

## Change something

| To change… | Go to |
|---|---|
| A card, deck or number | The tables in [`data/`](data/); [`data/README.md`](data/README.md) explains every column |
| The code | [docs/code-map.md](docs/code-map.md): how the files fit together, where to change things, and what every file does |
| Anything else | [docs/start-here.md](docs/start-here.md) |

Design, story, card and look decisions are the owner's. Before a change is merged, `node tools/test-all.js` must end with
`EVERYTHING PASSED`.

## Where things stand

[docs/status.md](docs/status.md) has the current version, win rates and what is waiting. [docs/todo.md](docs/todo.md) is what's
left to do, and [docs/done.md](docs/done.md) is the history.

Shardfall began as a LÖVE2D / Lua game. The original is kept for reference in `original-lua/main.lua`.
