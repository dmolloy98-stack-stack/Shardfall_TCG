// What does a card usually get for its cost? Reads today's cards, so the answer never goes out of date.
//   node tools/card-budget.js                 the usual Attack + Health at each cost
//   node tools/card-budget.js character 4     every 4-mana character, to compare a new one with
// Types: character, equipment, spell, area. How to use it: the card-budget skill.
const fs = require('fs'), path = require('path');   // fs and dir are used by the rules code below
const dir = path.join(__dirname, '..');
const cards = (() => { eval(require('./rules-code')(dir) + ';globalThis.GAME = { DATA };'); return GAME.DATA.cardList; })();
const [type, cost] = process.argv.slice(2);
const total = c => c.attack + c.health;
const plain = c => !c.effect && !(c.skills || []).length;
const skillNames = c => (c.skills || []).join(', ');

if (type) {
  const want = type.toLowerCase();
  const list = cards.filter(c => c.type.toLowerCase() === want && (cost === undefined || c.manaCost === Number(cost)));
  if (!list.length) { console.log(`No ${type} cards${cost === undefined ? '' : ` that cost ${cost}`}. Types: character, equipment, spell, area.`); process.exit(1); }
  for (const c of list.sort((a, b) => a.manaCost - b.manaCost || a.name.localeCompare(b.name))) {
    const body = want === 'character' || want === 'equipment' ? ` ${c.attack}/${c.health}` : '';
    console.log(`${c.manaCost} mana  ${c.name}${body}${skillNames(c) ? `  [${skillNames(c)}]` : ''}${c.rarity === 'Unknown' ? '  (champion)' : ''}${c.ability ? `  ${c.ability}` : ''}`);
  }
} else {
  const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  for (const t of ['Character', 'Equipment']) {
    console.log(`\n${t}: Attack + Health at each cost (champions left out)`);
    console.log('cost  cards  lowest  middle  highest  with no ability or skill');
    const of = cards.filter(c => c.type === t && c.rarity !== 'Unknown');
    for (const k of [...new Set(of.map(c => c.manaCost))].sort((a, b) => a - b)) {
      const at = of.filter(c => c.manaCost === k), n = at.map(total), p = at.filter(plain);
      console.log([String(k).padEnd(6), String(n.length).padEnd(7), String(Math.min(...n)).padEnd(8), String(median(n)).padEnd(8), String(Math.max(...n)).padEnd(9), p.map(c => `${c.name} ${c.attack}/${c.health}`).join(', ') || '-'].join(''));
    }
  }
  console.log('\nChampions');
  for (const c of cards.filter(c => c.rarity === 'Unknown')) console.log(`${c.manaCost} mana  ${c.name} ${c.attack}/${c.health}`);
}
