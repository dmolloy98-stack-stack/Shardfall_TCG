const fs = require('fs');
// Checks the Protected rule and the Pierce and Protected skills ("Protected" in js/rules-combat.js): node tools/protected-test.js .
const dir = process.argv[2] || '.';
const rulesCode = require(require('path').join(__dirname, 'rules-code'));
eval(rulesCode(dir, ['champions', 'ai']) + rulesCode.kit + `
const all = Object.values(DATA.cardsById);
const game = () => { newGame({ deckId: 'simple_starter', opponentDeckId: 'fighter_starter', mode: 'hotseat', seed: 3, events: false, abilities: false }); for (const p of S.players) { p.field.chars.length = 0; p.field.areas.length = 0; } return S.players; };
const put = (p, id) => { const c = newCard(DATA.cardsById[id]); c.owner = p.idx; putOnField(c, p); c.sick = false; c.summoningSick = false; c.hasAttacked = false; return c; };
// plain characters: no guard skills, no Pierce or Overwhelm, no special rules
const plain = all.filter(c => c.type === 'Character' && !c.rules && c.rarity !== 'Unknown' && !(c.skills || []).some(s => ['Challenge', 'Tower', 'Protected', 'Pierce', 'Overwhelm', 'Parry'].includes(s)));
const filler = plain.find(c => c.group === 'Simple').id;
const hit = (p, n) => { const h = p.health; dealDamageToPlayer(p, n); return h - p.health; };

// The automatic rule is off since blocking came in (Nov 2026); its workings are still checked at 3,
// so it can be turned back on in data/game_rules.csv.
ok('the rule is off (protected_min_characters 0)', RULES.protectAt === 0, 'protectAt=' + RULES.protectAt);
{
  const [p0] = game(); put(p0, filler); put(p0, filler); put(p0, filler);
  ok('with the rule off, 3 characters are not Protected', !isProtected(p0));
  const guard0 = all.find(c => (c.skills || []).includes('Protected') && c.rarity !== 'Unknown');
  put(p0, guard0.id);
  ok('with the rule off, the Protected skill still halves damage', isProtected(p0) && hit(p0, 6) === 3, guard0.name);
}
RULES.protectAt = 3;
{
  const [p] = game();
  put(p, filler); put(p, filler);
  ok('2 characters: not Protected, full damage', !isProtected(p) && hit(p, 5) === 5);
  put(p, filler);
  ok('3 characters: Protected', isProtected(p));
  ok('Protected: 5 damage becomes 3 (half, rounded up)', hit(p, 5) === 3);
  ok('Protected: 4 damage becomes 2', hit(p, 4) === 2);
  ok('Protected: 1 damage still does 1', hit(p, 1) === 1);
}
{
  const [p] = game();
  const guard = all.find(c => (c.skills || []).includes('Protected') && c.rarity !== 'Unknown');
  put(p, guard.id);
  ok('one character with the Protected skill makes its player Protected', isProtected(p) && hit(p, 6) === 3, guard.name);
}
{ // attacks
  const [p, q] = game();
  const pierce = all.find(c => (c.skills || []).includes('Pierce') && c.type === 'Character');
  const normal = plain.find(c => c.attack >= 3) || plain[0];
  for (let k = 0; k < 3; k++) put(p, filler);
  const a = put(q, normal.id), b = put(q, pierce.id);
  S.active = 1; S.phase = PHASE.BATTLE; S.pending = null; S.queue.length = 0;
  let h = p.health; testAttack(a.uid, null);
  ok('an attack on a Protected player deals half', h - p.health === Math.ceil(stats(a).a / 2), normal.name + ' ' + stats(a).a + ' -> ' + (h - p.health));
  h = p.health; testAttack(b.uid, null);
  ok('a Pierce attack deals full damage to a Protected player', h - p.health === stats(b).a, pierce.name + ' ' + stats(b).a + ' -> ' + (h - p.health));
}
// Rawjaw (Scree) is the exception: the owner designed it with Challenge alone (27 Dec 2026).
ok('every Challenge character has the Protected skill', all.filter(c => (c.skills || []).includes('Challenge') && c.id !== 'rawjaw').every(c => c.skills.includes('Protected')));
const pierceCards = all.filter(c => (c.skills || []).includes('Pierce'));
ok('Pierce is rare: only Cyber and Mortal cards have it', pierceCards.length > 0 && pierceCards.length <= 6 && pierceCards.every(c => ['Cyber', 'Mortal'].includes(c.group)), pierceCards.map(c => c.name).join(', '));
RULES.protectAt = 0;
console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
process.exit(fails ? 1 : 0);
`);
