// Win rates: plays every starter deck against every other (the computer on both sides) and
// prints each deck's win rate, the first player's win rate, the average game length, how often the
// player who was behind came back, how often each champion's card gets played, and the cards that are
// mostly left in the hand.
//   node tools/winrates.js [games per pairing]      (default 10; 50 gives a solid read)
// Add --skill to play as many games again with one careless side, which shows how much playing well
// matters (it takes about as long again).
// Uses tools/selftest.js, so the games are the same ones every time for the same rules. Every game has
// its own seed (SELFTEST_SPREAD): with seeds that repeated between pairings, 400 games once said the
// first player won 59% when 2,000 fresh ones said 52%.
// Targets the owner has accepted so far: every starter between about 45% and 58%, the first
// player around 50%, and a match of about 14 turns (both players' turns counted).
// Add --check to warn when a starter deck's win rate leaves CHECK_RANGE (GitHub runs this on every
// pull request and shows the warning on it; the warning never blocks a merge).
const { execFile } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const root = path.join(__dirname, '..');
const n = process.argv.slice(2).find(a => /^\d+$/.test(a)) || '10';
const CHECK_RANGE = [40, 60];
// The owner's goal (26 Dec 2026): a champion's card is played in 20% to 60% of its deck's matches,
// depending on the deck.
const CHAMPION_GOAL = [20, 60];
const COMEBACK = 8;          // a comeback: the winner was once this much health or more behind
const LEFT_IN_HAND = 50;     // a card is listed when, of the matches where it was drawn, this % ended with it unplayed
const SEEN_ENOUGH = 20;      // and it was drawn in at least this many matches

// The game's data, read the way the game reads it.
function loadData() {
  const dir = root;
  eval(require('./rules-code')(dir) + ';globalThis.WINRATE_DATA = DATA;');
  return globalThis.WINRATE_DATA;
}

// One selftest per deck going first, run side by side (the games are the same as one big run).
const csv = fs.readFileSync(path.join(root, 'data/decks.csv'), 'utf8').split(/\r?\n/).filter(l => l.trim() && !l.startsWith('#')).slice(1);
const decks = csv.map(l => l.split(',')[0]);
const runOne = (deck, careless) => new Promise((resolve, reject) => {
  const file = path.join(os.tmpdir(), `winrates-${process.pid}-${deck}${careless ? '-careless' : ''}.txt`), factFile = file + '.facts';
  execFile(process.execPath, ['tools/selftest.js', '.', 'ai', n, file], { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20, env: { ...process.env, SELFTEST_DECK: deck, SELFTEST_SPREAD: '1', SELFTEST_FACTS: factFile, ...(careless && { SELFTEST_CARELESS: '1' }) } }, (err, out) => {
    if (err) return reject(err);
    const res = JSON.parse(out.slice(out.indexOf('{')));
    const take = f => { if (!fs.existsSync(f)) return []; const l = fs.readFileSync(f, 'utf8').split('\n').filter(Boolean); fs.unlinkSync(f); return l; };
    resolve({ res, lines: take(file), facts: take(factFile).map(l => JSON.parse(l)) });
  });
});
(async () => {
// An older copy of the game (a before-and-after check) has a selftest that can't do one deck at a
// time: then it is one run of everything.
const sideBySide = fs.readFileSync(path.join(root, 'tools/selftest.js'), 'utf8').includes('SELFTEST_DECK');
const parts = sideBySide ? await Promise.all(decks.map(d => runOne(d))) : [await runOne('')];
const res = { problems: Object.assign({}, ...parts.map(p => p.res.problems)) };
const rows = parts.flatMap(p => p.lines).map(l => l.split(','));
const won = {}, played = {}, pair = {};
let firstWins = 0, games = 0, rounds = 0;
for (const [a, b, , winner, round] of rows) {
  if (a === b) continue;   // mirror matches say nothing about a deck's strength
  games++; rounds += +round;
  for (const d of [a, b]) played[d] = (played[d] || 0) + 1;
  const w = winner === '0' ? a : winner === '1' ? b : null;
  if (w) won[w] = (won[w] || 0) + 1;
  if (winner === '0') firstWins++;
  const k = a + ' vs ' + b; pair[k] = pair[k] || [0, 0]; pair[k][1]++; if (winner === '0') pair[k][0]++;
}
const pct = (x, y) => (100 * x / y).toFixed(1) + '%';
console.log(`${games} games (${n} per pairing, mirror matches left out)${Object.keys(res.problems).length ? '  PROBLEMS: ' + JSON.stringify(res.problems) : ''}\n`);
console.log('Deck win rates:');
for (const d of Object.keys(played).sort((x, y) => (won[y] || 0) / played[y] - (won[x] || 0) / played[x]))
  console.log('  ' + d.padEnd(20) + pct(won[d] || 0, played[d]).padStart(7) + `  (${won[d] || 0}/${played[d]})`);
console.log(`\nFirst player wins: ${pct(firstWins, games)}`);
console.log(`Average game: ${(rounds / games).toFixed(1)} turns (both players' turns counted)`);
// The facts of the same games (an older copy of the game may not write them).
const facts = parts.flatMap(p => p.facts).filter(f => f.a !== f.b && f.winner != null);
if (facts.length) {
  const behind = f => Math.max(...f.healths.map(h => h[1 - f.winner] - h[f.winner]));
  const half = facts.map(f => { const h = f.healths[Math.floor(f.healths.length / 2)]; return h[0] === h[1] ? null : (h[0] > h[1] ? 0 : 1) === f.winner; }).filter(x => x != null);
  console.log(`\nComebacks: ${pct(facts.filter(f => behind(f) >= COMEBACK).length, facts.length)} of winners were once ${COMEBACK} or more health behind`);
  console.log(`Ahead on health halfway through: wins ${pct(half.filter(Boolean).length, half.length)}`);
  // One entry per deck: its matches, and for each of its cards how many matches played it or ended with it still in hand.
  const DATA = loadData(), use = {};
  for (const f of facts) [f.a, f.b].forEach((d, i) => {
    const u = use[d] ??= { n: 0, played: {}, left: {} };
    u.n++;
    for (const id of f.played[i]) u.played[id] = (u.played[id] || 0) + 1;
    for (const id of new Set(f.left[i])) if (!f.played[i].includes(id)) u.left[id] = (u.left[id] || 0) + 1;
  });
  console.log(`\nMatches where the champion's card is played (goal ${CHAMPION_GOAL.join('-')}%):`);
  const stuck = [];
  for (const d of decks.filter(d => use[d])) {
    const u = use[d];
    for (const { cardId: id } of DATA.decks[d].cards) {
      const card = DATA.cardsById[id], p = u.played[id] || 0, l = u.left[id] || 0;
      if (card.rarity === 'Unknown') {
        const rate = 100 * p / u.n;
        console.log('  ' + card.name.padEnd(20) + pct(p, u.n).padStart(7) + (rate < CHAMPION_GOAL[0] ? '  below the goal' : rate > CHAMPION_GOAL[1] ? '  above the goal' : ''));
      } else if (p + l >= SEEN_ENOUGH && 100 * l / (p + l) >= LEFT_IN_HAND) stuck.push(`${card.name} (${DATA.decks[d].name}, ${l} of ${p + l})`);
    }
  }
  console.log(`\nMostly left in the hand (drawn, but never played that match): ${stuck.join(', ') || 'no card'}`);
}
if (process.argv.includes('--skill')) {
  const games = (await Promise.all(decks.map(d => runOne(d, true)))).flatMap(p => p.facts).filter(f => f.winner != null);
  const won = games.filter(f => f.winner !== f.careless).length;
  console.log(`\nPlaying well: a careful computer beats a careless one in ${pct(won, games.length)} of ${games.length} games (50% would mean it doesn't matter)`);
}
if (process.argv.includes('--pairs')) {
  console.log('\nEach pairing (first deck went first; its win rate):');
  for (const [k, [w, t]] of Object.entries(pair)) console.log('  ' + k.padEnd(40) + pct(w, t));
}
if (process.argv.includes('--check')) {
  const off = Object.keys(played).filter(d => { const r = 100 * (won[d] || 0) / played[d]; return r < CHECK_RANGE[0] || r > CHECK_RANGE[1]; });
  for (const d of off) console.log(`::warning title=Balance::${d} wins ${pct(won[d] || 0, played[d])} of its games, outside ${CHECK_RANGE[0]}-${CHECK_RANGE[1]}%.`);
  if (Object.keys(res.problems).length) console.log(`::warning title=Balance::the balance games found problems: ${JSON.stringify(res.problems)}`);
  console.log(off.length ? `\n${off.length} deck(s) outside ${CHECK_RANGE[0]}-${CHECK_RANGE[1]}%` : `\nEvery starter deck is within ${CHECK_RANGE[0]}-${CHECK_RANGE[1]}%`);
}
})().catch(e => { console.error(e.message); process.exit(1); });
