// The campaign's trails (js/trails.js): every card, picture and prize they name exists, and every stop can be
// opened and walked to.   node tools/trails-test.js .
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || '.', rulesCode = require('./rules-code');
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = { documentElement: { style: { setProperty() {}, removeProperty() {} } } };
const list = JSON.parse(fs.readFileSync(path.join(dir, 'js/data.js'), 'utf8').match(/const GAME_SCRIPTS = (\[[^\]]*\])/)[1]);
const art = list.filter(f => /js\/art-/.test(f)).map(f => path.basename(f, '.js'));
eval(rulesCode(dir, ['saves', 'champions', ...art, 'trails']) + rulesCode.kit + `
for (const [champion, t] of Object.entries(TRAILS)) {
  const say = what => champion + ': ' + what, ids = t.stops.map(s => s.id), bad = (what, l) => ok(say(what), !l.length, l.join(', '));
  ok(say('its champion is in the campaign, and its land is drawn'), CAMPAIGN.some(c => c.champion === champion) && !!TRAIL_LANDS[t.land]);
  ok(say('6 stops, 1 secret, and the champion'), t.stops.filter(s => s.kind !== 'secret').length === 6 && t.stops.filter(s => s.kind === 'secret').length === 1 && t.stops.some(s => s.kind === 'champion'));
  bad('no stop is named twice', ids.filter((id, i) => ids.indexOf(id) !== i));
  bad('every fight has a real villager and deck, and no champion', t.stops.filter(s => s.fight && !(DATA.cardsById[s.fight.card] && s.fight.health > 0 && s.after && s.fight.deck.some(e => e.cardId === s.fight.card) && s.fight.deck.every(e => e.quantity > 0 && DATA.cardsById[e.cardId] && DATA.cardsById[e.cardId].rarity !== 'Unknown'))).map(s => s.id));
  bad('every picture and prize exists', [...t.stops, { id: 'end', ...t.end }].filter(s => (s.pic && !TRAIL_SCENES[s.pic]) || (s.card && !LINE_ART[s.card]) || (s.reward && !(REWARDS[s.reward] && CARD_BACKS[REWARDS[s.reward].art] && DATA.uiText[REWARDS[s.reward].name]))).map(s => s.id));
  bad('every stop but the champion has its words', t.stops.filter(s => s.kind !== 'champion' && !s.text).map(s => s.id));
  const open = new Set();   // what a player can reach, one stop at a time
  for (let n = -1; n !== open.size;) { n = open.size; for (const s of t.stops) if (!s.needs || s.needs.some(id => open.has(id))) open.add(s.id); }
  bad('every stop can be opened', ids.filter(id => !open.has(id)));
  const near = new Set(['start']);
  for (let n = -1; n !== near.size;) { n = near.size; for (const [a, b] of t.legs) if (near.has(a) || near.has(b)) { near.add(a); near.add(b); } }
  bad('the road reaches every stop', ids.filter(id => !near.has(id)));
  bad('the road goes nowhere else', [...near].filter(id => id !== 'start' && !ids.includes(id)));
}
console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
process.exit(fails ? 1 : 0);   // at once: js/data.js would go on to start the game
`);
