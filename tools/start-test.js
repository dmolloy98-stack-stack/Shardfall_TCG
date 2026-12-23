const fs = require('fs');
// Checks how a match starts and how mana grows: the opening hands, each champion's starting health,
// and the home shards (data/home_shards.csv): node tools/start-test.js .
const dir = process.argv[2] || '.';
const rulesCode = require(require('path').join(__dirname, 'rules-code'));
eval(rulesCode(dir, ['champions', 'ai']) + rulesCode.kit + `
const game = opts => { newGame({ deckId: 'simple_starter', opponentDeckId: 'zombie_starter', mode: 'hotseat', seed: 21, ...opts }); return S.players; };
const deckOf = id => DATA.deckOrder.find(d => DATA.decks[d].cards.some(e => e.cardId === id));

{ // the opening hands
  const [p, q] = game();
  ok('the first player starts with the usual hand', p.hand.length === RULES.startingHand, p.hand.length);
  ok('the second player starts with 1 more card', RULES.secondExtraCards === 1 && q.hand.length === RULES.startingHand + 1, q.hand.length);
  ok('the second player can draw on their first turn without losing a card', q.hand.length < RULES.maxHand);
  ok('the first player still skips a draw, and the second still has the mana token', p.hasDrawn && q.manaToken && !p.manaToken);
}
{ // starting health by champion
  for (const id of Object.keys(DATA.championAbilities)) {
    const want = DATA.championAbilities[id].startingHealth, deck = deckOf(id);
    const [p] = game({ deckId: deck });
    ok(DATA.cardsById[id].name + ' starts with its own health (' + want + ')', want > 0 && p.health === want && p.maxHealth === want, p.health);
  }
  DATA.decks.__nochamp = { ...DATA.decks.simple_starter, cards: DATA.decks.simple_starter.cards.filter(e => DATA.cardsById[e.cardId].rarity !== 'Unknown') };
  ok('a deck with no champion starts with the usual health', game({ deckId: '__nochamp' })[0].health === RULES.startingHealth);
  ok('no champion abilities (the tutorial): the usual health', game({ abilities: false }).every(p => p.health === RULES.startingHealth));
}
// Plays turns by passing; returns this player's maximum mana, cards drawn by the shard and turns taken.
const pass = n => { for (let k = 0; k < n && !S.over; k++) { S.players[S.active].hand.length = 0; endTurn(); } };
const with100 = fn => { const r = DATA.homeShards.restless, was = r.chance; r.chance = 100; try { fn(r); } finally { r.chance = was; } };
{ // the Steady Shard, and what happens with no shard named
  const [p, q] = game();
  ok('both sides bring the Steady Shard unless told otherwise', p.homeShard === 'steady' && q.homeShard === 'steady');
  ok('a home shard this version does not know becomes the default', game({ homeShards: ['moon', 'steady'] })[0].homeShard === 'steady');
  game(); const rng = S.rng; pass(16);
  ok('Steady Shard: +1 maximum mana every turn', S.players[0].manaMax === S.players[0].turnsPlayed);
  ok('Steady Shard: never rolls, so the match keeps its luck', S.rng === rng || S.shardFell);
}
{ // the Restless Shard
  with100(r => {
    game({ homeShards: ['restless', 'steady'], shard: false }); pass((r.from - 1) * 2 - 1);
    const p = S.players[0];
    ok('Restless Shard: nothing happens before turn ' + r.from, p.turnsPlayed === r.from - 1 && p.manaMax === r.from - 1, p.turnsPlayed + ' ' + p.manaMax);
    const deck = p.deck.length; p.hand.length = 0; if (S.active === 0) endTurn();
    p.hand.length = 0; const before = p.deck.length; endTurn();
    ok('Restless Shard: then a card instead of growth, and mana still refills', p.turnsPlayed === r.from && p.manaMax === r.from - 1 && p.mana === p.manaMax && p.hand.length === 1 && p.deck.length === before - 1, [p.turnsPlayed, p.manaMax, p.mana, p.hand.length].join(' '));
    ok('Restless Shard: the card is on top of the normal draw', !p.hasDrawn && move('draw') && p.hand.length === 2);
    ok('Restless Shard: the other player is not touched', S.players[1].manaMax === S.players[1].turnsPlayed);
    p.turnsPlayed = r.from; p.manaMax = 5; p.hand = Array.from({ length: RULES.maxHand }, () => newCard(DATA.cardsById.sword)); p.grave.length = 0; startTurn(p);
    ok('Restless Shard: a full hand grows mana instead, so no card is lost', p.manaMax === 6 && p.hand.length === RULES.maxHand && !p.grave.length);
    p.hand.length = 0; p.deck.length = 0; startTurn(p);
    ok('Restless Shard: an empty deck grows mana instead, so it can not lose the match', p.manaMax === 7 && !S.over);
  });
  let hits = 0, turns = 0;
  for (let s = 0; s < 400; s++) { newGame({ deckId: 'simple_starter', opponentDeckId: 'zombie_starter', mode: 'hotseat', seed: 5000 + s * 9973, homeShards: ['restless', 'steady'] }); const p = S.players[0], r = DATA.homeShards.restless;
    p.turnsPlayed = r.from - 1; p.hand.length = 0; for (let k = 0; k < 5; k++) { const m = p.manaMax; p.hand.length = 0; startTurn(p); turns++; if (p.manaMax === m) hits++; } }
  const share = Math.round(100 * hits / turns);
  ok('Restless Shard: it happens about ' + DATA.homeShards.restless.chance + '% of the time', Math.abs(share - DATA.homeShards.restless.chance) <= 4, share + '%');
}
{ // whole matches with the Restless Shard on both sides replay exactly
  let same = true;
  for (let s = 0; s < 4; s++) {
    newGame({ deckId: DATA.deckOrder[s], opponentDeckId: DATA.deckOrder[s + 1], mode: 'ai', seed: 900 + s, homeShards: ['restless', 'restless'] }); S.players[0].isAI = true;
    for (let k = 0; !S.over && k < 6000; k++) aiStep();
    const end = JSON.stringify([S.round, S.winner, S.rng, S.players.map(p => [p.health, p.manaMax])]), { setup, moves } = S;
    newGame(replaySetup(setup)); for (const [, name, ...d] of moves) move(name, ...d);
    same = same && S.over && end === JSON.stringify([S.round, S.winner, S.rng, S.players.map(p => [p.health, p.manaMax])]);
  }
  ok('matches with the Restless Shard finish, and replay exactly from their moves', same);
}
console.log(fails ? fails + " FAILED" : "ALL PASSED");
`);
