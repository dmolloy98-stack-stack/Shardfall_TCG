const fs = require('fs');
// Checks the cards that set each other off (allyEnters, allyDies, gearEnters, allyLevelUp) and the
// bridge cards between two worlds: node tools/linked-test.js .
const dir = process.argv[2] || '.';
const rulesCode = require(require('path').join(__dirname, 'rules-code'));
eval(rulesCode(dir, ['champions', 'ai']) + rulesCode.kit + `
const fresh = () => { newGame({ deckId: 'fighter_starter', opponentDeckId: 'zombie_starter', mode: 'ai', seed: 5, abilities: false, sift: false }); const p = S.players[0]; p.field.chars.length = 0; S.players[1].field.chars.length = 0; p.field.areas.length = 0; p.hand.length = 0; p.deck.length = 0; p.health = 15; return p; };
const put = (p, name) => putCard(p, name);
const enters = (p, name) => { const c = cardByName(name); putOnField(c, p); return c; };
const st = c => stats(c).a + '/' + stats(c).h;
const kill = c => dealDamageToCharacter(c, 99);
const names = p => p.field.chars.map(c => c.name).join(', ');

{ const p = fresh(); put(p, 'Simple Baker'); const s = enters(p, 'Simple Swordsman'), m = enters(p, 'Chimp');
  ok('Simple Baker: only another Simple character gets +1/+1', st(s) === '3/2' && st(m) === '1/2', st(s) + ' ' + st(m)); }
{ const p = fresh(); put(p, 'Howler Monkey'); p.deck.push(cardByName('Banana'), cardByName('Banana'));
  enters(p, 'Lurker'); const none = p.hand.length; for (let k = 0; k < 3; k++) enters(p, 'Baby Monkey');
  ok('Howler Monkey: a Banana for each Monkey, until the deck has none', none === 0 && p.hand.filter(c => c.id === 'banana').length === 2, p.hand.map(c => c.name).join()); }
{ const p = fresh(), foe = S.players[1]; put(p, 'Gravebell Ringer'); const h = foe.health;
  const a = put(p, 'Lurker'), r = put(p, 'Reanimated Corpse'); kill(a); kill(r);
  ok('Gravebell Ringer: 1 damage and 1 HP for a death, nothing for a Reanimate', foe.health === h - 1 && p.health === 16, foe.health + ' ' + p.health); }
{ const p = fresh(); put(p, 'Armory Keeper'); p.deck.push(cardByName('Chimp')); const s = cardByName('Sword'); p.hand.push(s); p.hasDrawn = true; p.mana = 5; S.active = 0; S.phase = PHASE.SETUP;
  move('play', s.uid, { toField: true }); ok('Armory Keeper: equipment entering draws a card', p.hand.length === 1 && p.hand[0].name === 'Chimp', p.hand.map(c => c.name).join()); }
{ const p = fresh(), foe = S.players[1]; put(p, 'Packet Sniffer'); const g = put(p, 'Glitch'); const h = foe.health; levelUp(g, 2);
  ok('Packet Sniffer: 1 damage for each Level Up', foe.health === h - 2); }
{ const p = fresh(); const o = put(p, 'Orchard Hand'); put(p, 'Simple Farmer'); put(p, 'Simple Wanderer'); put(p, 'Chimp');
  ok('Orchard Hand: Attack from Simple characters, Health from Monkeys', st(o) === '3/2', st(o)); }
{ const p = fresh(); put(p, 'Village Gravedigger'); const f = put(p, 'Simple Farmer'), l = put(p, 'Lurker'); kill(l); const n0 = p.field.chars.length; kill(f);
  ok('Village Gravedigger: a Corpse for a Simple death only', n0 === 2 && names(p) === 'Village Gravedigger, Reanimated Corpse', names(p)); }
{ const p = fresh(); const a = put(p, 'Graveyard Gibbon'), b = put(p, 'Graveyard Gibbon'), c = put(p, 'Chimp'); kill(a);
  ok('Graveyard Gibbon: coming back gives Reanimate to your living Monkeys', hasSkill(c, 'Reanimate') && !hasSkill(a, 'Reanimate'));
  for (let k = 0; k < 4; k++) for (const x of [a, b]) if (p.field.chars.includes(x)) kill(x);
  ok('Two Gibbons cannot keep each other alive', !p.field.chars.includes(a) && !p.field.chars.includes(b), names(p)); }
{ const p = fresh(); put(p, 'Monkey Swordsmith'); equipmentEntered(p); ok('Monkey Swordsmith: a Baby Monkey for equipment', names(p) === 'Monkey Swordsmith, Baby Monkey', names(p)); }
{ const p = fresh(); const m = put(p, 'Hungry Corpse'); kill(m); attach(cardByName('Cursed Katana'), m); kill(m);
  ok('Cursed Katana: Reanimate works even after its holder came back once', p.field.chars.includes(m)); kill(m); ok('... but only once', !p.field.chars.includes(m)); }
{ const p = fresh(); put(p, 'Backup Ghost'); const g = put(p, 'Glitch'), l = put(p, 'Lurker'); kill(l); ok('Backup Ghost: a death Levels Up your strongest', st(g) === '3/3', st(g)); }
{ const p = fresh(); put(p, 'Cybernetic Trainer'); const g = put(p, 'Glitch'); equipmentEntered(p); ok('Cybernetic Trainer: equipment Levels Up your strongest', st(g) === '3/3', st(g)); }
{ const p = fresh(); const b = put(p, 'Village Blacksmith'), f = put(p, 'Simple Farmer'); equipmentEntered(p); ok('Village Blacksmith: +1 Attack for your other Simple characters', st(f) === '2/1' && st(b) === '1/4', st(f) + ' ' + st(b)); }
{ const p = fresh(); put(p, 'Harvest Bot'); p.deck.push(cardByName('Simple Farmer')); const g = put(p, 'Glitch'); levelUp(g, 3);
  ok('Harvest Bot: Farmers from the deck, and none when it has none left', names(p) === 'Harvest Bot, Glitch, Simple Farmer', names(p)); }
{ const p = fresh(); const b = put(p, 'Button Masher'); enters(p, 'Lurker'); const s0 = st(b); enters(p, 'Baby Monkey'); ok('Button Masher: Levels Up for a Monkey only', s0 === '1/2' && st(b) === '2/3', s0 + ' ' + st(b)); }
{ // every reacting card at once, with Boss Level (no level cap): it must end (see "Traps" in docs/how-it-was-built.md)
  const p = fresh(); const boss = put(p, 'Boss Level');
  for (const c of DATA.cardList) if (c.type === 'Character' && ['allyEnters', 'allyDies', 'allyLevelUp', 'gearEnters', 'reanimate'].some(w => CARD_FX[c.id]?.[w])) { put(p, c.name); put(p, c.name); }
  for (let k = 0; k < 8; k++) p.deck.push(cardByName('Simple Farmer'), cardByName('Banana'), cardByName('Chimp'));
  let why = '';
  try { for (let k = 0; k < 3; k++) equipmentEntered(p); levelUp(boss, 3); enters(p, 'Baby Monkey'); for (const c of p.field.chars.slice(1, 12)) if (p.field.chars.includes(c)) kill(c); } catch (e) { why = e.message; }
  ok('No endless loop with two of every reacting card and Boss Level', !why && p.field.chars.length < 80, why || p.field.chars.length + ' characters'); }
console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
`);
