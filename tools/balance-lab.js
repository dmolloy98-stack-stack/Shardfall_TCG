// Balance lab: tries versions of the cards side by side, on fresh matches, without changing the game.
//   node tools/balance-lab.js <versions.json> [--matches 1000] [--cards] [--no-today] [--from N]
// The file names each version and what it changes (leave a part out if it doesn't change):
//   { "cheaper funeral": { "health": { "the_man_ape": 20 },
//                          "cards":  { "funeral_procession": { "cost": 2 }, "lurker": { "attack": 1, "health": 2 } },
//                          "decks":  { "zombie_starter": { "lurker": 3, "fire_storm": 2 } } } }
// "today" (nothing changed) is played too, unless you add --no-today. --cards adds what each card is worth to its deck.
//
// How it differs from tools/winrates.js, which GitHub runs:
//   - Fresh matches every run. The first line says where they started; --from replays the same ones.
//   - 7 in 10 matches use the normal computer. In the rest both sides are "sharp": it values damage to the
//     player more and guards more against the hit back, and beat the normal computer in 55% of 800 matches.
//   - A quicker copy of the game for the computer's look-ahead. Every run first checks that it plays exactly
//     like the real one, and stops if it doesn't.
const fs = require('fs'), path = require('path'), os = require('os');
const { execFile } = require('child_process');
const root = path.join(__dirname, '..');
const SHARP = { face: 2.3, danger: 0.5 }, SHARP_SHARE = 0.3;
const CHAMPION_GOAL = [20, 60];   // the owner's goal, also in tools/winrates.js

// ---- A worker: plays its share of one version's matches and prints one line of JSON per match.
const LAB = `
// Cards still in a deck are shared by the copies and copied when they leave it; everything else is copied
// at once. groups, tribes and classes are only ever replaced whole, so they are shared too.
const copied = new Map();
function copyCard(o) {
  const done = copied.get(o); if (done) return done;
  const r = { ...o };
  copied.set(o, r);
  for (const k in r) { const v = r[k]; if (typeof v === 'object' && v !== null && k !== 'groups' && k !== 'tribes' && k !== 'classes') r[k] = copyOf(v); }
  return r;
}
function copyOf(o) {
  if (typeof o !== 'object' || o === null) return o;
  if (Array.isArray(o)) return o.map(copyOf);
  if (o instanceof Map || o instanceof Set) return structuredClone(o);
  if (o.uid !== undefined && o.manaCost !== undefined) return copyCard(o);
  const r = { ...o };
  for (const k in r) { const v = r[k]; if (typeof v === 'object' && v !== null) r[k] = copyOf(v); }
  return r;
}
const leaves = c => { const r = copyCard(c); copied.clear(); return r; };
class SharedDeck extends Array {
  static get [Symbol.species]() { return Array; }
  own() { for (let i = 0; i < this.length; i++) this[i] = leaves(this[i]); Object.defineProperty(this, 'owned', { value: true }); }
  pop() { const c = super.pop(); return c && !this.owned ? leaves(c) : c; }
  splice(...a) { const out = super.splice(...a); return this.owned ? out : out.map(leaves); }
  filter(f) { if (!this.owned) this.own(); return super.filter(f); }
  find(f) { if (!this.owned) this.own(); return super.find(f); }
}
const plainSimulate = simulate;
const quickSimulate = fn => {
  const saved = S; copied.clear();
  const { log, setup, moves, players, ...rest } = saved;
  const sides = players.map(({ deck, ...p }) => { const r = copyOf(p); r.deck = new SharedDeck(deck.length); deck.forEach((c, i) => { r.deck[i] = c; }); return r; });
  S = copyOf(rest); S.players = sides; S.moves = []; S.log = log; S.setup = setup; copied.clear();
  muted++;
  try { return fn(S); } finally { muted--; S = saved; }
};
simulate = quickSimulate;

// The version under test, in memory only.
const need = (x, what) => { if (!x) throw new Error('No ' + what); return x; };
for (const [id, ch] of Object.entries(JOB.cards || {})) {
  const c = need(DATA.cardsById[id], 'card ' + id);
  if (ch.cost != null) c.manaCost = ch.cost;
  if (ch.attack != null) c.attack = ch.attack;
  if (ch.health != null) c.health = ch.health;
}
for (const [id, h] of Object.entries(JOB.health || {})) need(DATA.championAbilities[id], 'champion ' + id).startingHealth = h;
for (const [deck, ch] of Object.entries(JOB.decks || {})) for (const [id, copies] of Object.entries(ch)) {
  need(DATA.cardsById[id], 'card ' + id);
  const list = need(DATA.decks[deck], 'deck ' + deck).cards, at = list.findIndex(e => e.cardId === id);
  if (at >= 0) list.splice(at, 1);
  if (copies) list.push({ cardId: id, quantity: copies });
}

const usualStyle = aiStyle, sharpStyle = { ...AI_PLAIN, wild: 0, ...JOB.sharp };
let sharp = false;
aiStyle = idx => (sharp ? sharpStyle : usualStyle(idx));

function play(a, b, seed) {
  const played = [{}, {}], decksOf = [a, b];
  listeners = []; onGameEvent((t, d) => { if (t === 'play' && d.card) played[d.player][d.card.id] = 1; });
  aiSeed = null;   // the computer's own dice start again, so the same match can be played twice
  newGame({ deckId: a, opponentDeckId: b, mode: 'ai', seed }); S.players[0].isAI = true;
  const start = S.players.map(p => countOf([...p.deck, ...p.hand]));
  // The cards each side has drawn so far: fewer copies left in the deck than it started with.
  const drawn = () => S.players.map((p, i) => { const left = countOf(p.deck); return Object.keys(start[i]).filter(id => (left[id] || 0) < start[i][id]); });
  let early = null, steps = 0;
  while (!S.over && steps++ < 6000) { if (!early && S.round > 9) early = drawn(); aiStep(); }
  return { a, b, seed, winner: S.over ? S.winner : null, turns: S.round, health: S.players.map(p => p.health), played: played.map(Object.keys), early: early || drawn() };
}
const countOf = cards => { const n = {}; for (const c of cards) n[c.id] = (n[c.id] || 0) + 1; return n; };

const starters = DATA.deckOrder.filter(id => DATA.decks[id].isPlayable), out = [];
const seedOf = (g, a, b) => Math.imul(1 + (g * starters.length + starters.indexOf(a)) * starters.length + starters.indexOf(b), 2654435761) >>> 0;
if (JOB.check) {
  for (const a of starters) {
    const b = starters[(starters.indexOf(a) + 1) % starters.length], seed = seedOf(JOB.from, a, b);
    simulate = quickSimulate; const quick = JSON.stringify(play(a, b, seed));
    simulate = plainSimulate; if (JSON.stringify(play(a, b, seed)) !== quick) throw new Error('The quick copy played differently from the real game (' + a + ' v ' + b + '). Fix copyOf() in tools/balance-lab.js.');
  }
} else {
  let k = 0;
  for (let g = 0; g < JOB.rounds; g++) for (const a of starters) for (const b of starters) {
    if (a === b || k++ % JOB.of !== JOB.part) continue;
    sharp = g >= JOB.rounds * (1 - JOB.sharpShare);
    out.push(play(a, b, seedOf(JOB.from + g, a, b)));
  }
}
fs.writeFileSync(JOB.out, JSON.stringify({ names: Object.fromEntries(starters.map(d => [d, DATA.decks[d].name.replace(' Starter', '')])), cards: Object.fromEntries(Object.values(DATA.cardsById).map(c => [c.id, c.name])),
  champion: Object.fromEntries(starters.map(d => [d, DATA.decks[d].cards.map(e => e.cardId).find(id => DATA.cardsById[id].rarity === 'Unknown')])), games: out }));
`;

if (process.argv[2] === '--worker') {
  const dir = root;
  globalThis.JOB = JSON.parse(process.argv[3]);
  eval(require('./rules-code')(dir, ['champions', 'ai']) + LAB);
} else main().catch(e => { console.error(e.message); process.exit(1); });

// ---- The part you run: splits the matches over every processor and prints the report.
async function main() {
  const flag = name => { const i = process.argv.indexOf(name); return i < 0 ? null : process.argv[i + 1]; };
  const file = process.argv[2];
  if (!file || file.startsWith('--')) { console.log('Usage: node tools/balance-lab.js <versions.json> [--matches 1000] [--cards] [--no-today] [--from N]'); process.exit(1); }
  const versions = { ...(!process.argv.includes('--no-today') && { today: {} }), ...JSON.parse(fs.readFileSync(file, 'utf8')) };
  const rounds = Math.max(1, Math.round((Number(flag('--matches')) || 1000) / 20));   // 20 pairings, each deck going first in half
  const from = Number(flag('--from')) || Math.floor(Date.now() / 60000) % 1e7 * 10;     // new matches every minute
  const of = os.cpus().length;
  const run = job => new Promise((resolve, reject) => {
    const out = path.join(os.tmpdir(), `balance-lab-${process.pid}-${job.part ?? 'check'}.json`);
    execFile(process.execPath, [__filename, '--worker', JSON.stringify({ from, sharp: SHARP, sharpShare: SHARP_SHARE, ...job, out })], { maxBuffer: 64 << 20 }, (err, o, e) => {
      if (err) return reject(new Error((e || err.message).match(/^\w*Error: .*/m)?.[0] || err.message));
      resolve(JSON.parse(fs.readFileSync(out, 'utf8'))); fs.unlinkSync(out);
    });
  });
  console.log(`Fresh matches from ${from} (add --from ${from} to play the same ones again)`);
  await run({ check: true });
  for (const [name, version] of Object.entries(versions)) {
    const parts = await Promise.all([...Array(of).keys()].map(part => run({ ...version, rounds, of, part })));
    report(name, parts[0], parts.flatMap(p => p.games).filter(g => g.winner != null));
  }
}

function report(name, { names, cards, champion }, games) {
  const decks = Object.keys(names), pct = (k, n) => (100 * k / n).toFixed(1);
  const use = Object.fromEntries(decks.map(d => [d, { n: 0, won: 0, champion: 0, hands: [] }]));
  for (const g of games) [g.a, g.b].forEach((d, i) => {
    const u = use[d], won = g.winner === i;
    u.n++; u.won += won; u.champion += g.played[i].includes(champion[d]);
    u.hands.push([new Set(g.early[i]), won]);
  });
  const each = use[decks[0]].n, rates = decks.map(d => 100 * use[d].won / use[d].n);
  console.log(`\n${name}: ${games.length} matches, ${each} for each deck (give or take ${(98 / Math.sqrt(each)).toFixed(1)} points)`);
  console.log(`  Wins:       ${decks.map(d => `${names[d]} ${pct(use[d].won, use[d].n)}%`).join(', ')}`);
  console.log(`  Lowest to highest: ${Math.min(...rates).toFixed(1)}% to ${Math.max(...rates).toFixed(1)}%. First player ${pct(games.filter(g => g.winner === 0).length, games.length)}%, ${(games.reduce((n, g) => n + g.turns, 0) / games.length).toFixed(1)} turns`);
  console.log(`  Champion's card played: ${decks.map(d => { const r = 100 * use[d].champion / use[d].n; return `${cards[champion[d]]} ${r.toFixed(0)}%${r < CHAMPION_GOAL[0] || r > CHAMPION_GOAL[1] ? ' (outside the goal)' : ''}`; }).join(', ')}`);
  if (games.length < 1000) console.log('  Under 1,000 matches: a rough look, not a result.');
  if (!process.argv.includes('--cards')) return;
  for (const d of decks) {
    const rows = [...new Set(use[d].hands.flatMap(([h]) => [...h]))].map(id => {
      const w = [0, 0], n = [0, 0];
      for (const [h, won] of use[d].hands) { const k = h.has(id) ? 1 : 0; n[k]++; w[k] += won; }
      return n[0] && n[1] ? { id, gain: 100 * (w[1] / n[1] - w[0] / n[0]) } : null;
    }).filter(Boolean).sort((x, y) => y.gain - x.gain);
    console.log(`  ${names[d]}, points of win rate when drawn in the first 9 turns: ${rows.map(r => `${cards[r.id]} ${r.gain >= 0 ? '+' : ''}${r.gain.toFixed(0)}`).join(', ')}`);
  }
}
