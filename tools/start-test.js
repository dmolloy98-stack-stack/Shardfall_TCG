const fs = require('fs');
// Checks how a match starts and how mana grows: the opening hands, each champion's starting health,
// the home shards (data/home_shards.csv), and paying mana for an extra card: node tools/start-test.js .
const dir = process.argv[2] || '.';
const rulesCode = require(require('path').join(__dirname, 'rules-code'));
eval(rulesCode(dir, ['champions', 'ai']) + rulesCode.kit + `
const game = opts => { newGame({ deckId: 'simple_starter', opponentDeckId: 'zombie_starter', mode: 'hotseat', seed: 21, sift: false, ...opts }); return S.players; };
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
  for (let s = 0; s < 400; s++) { newGame({ deckId: 'simple_starter', opponentDeckId: 'zombie_starter', mode: 'hotseat', seed: 5000 + s * 9973, homeShards: ['restless', 'steady'], sift: false }); const p = S.players[0], r = DATA.homeShards.restless;
    p.turnsPlayed = r.from - 1; p.hand.length = 0; for (let k = 0; k < 5; k++) { const m = p.manaMax; p.hand.length = 0; startTurn(p); turns++; if (p.manaMax === m) hits++; } }
  const share = Math.round(100 * hits / turns);
  ok('Restless Shard: it happens about ' + DATA.homeShards.restless.chance + '% of the time', Math.abs(share - DATA.homeShards.restless.chance) <= 4, share + '%');
}
{ // an extra card: pay_draw_cost mana, once in each of your Setup steps
  const n = RULES.payDrawCost, [p, q] = game({ shard: false });
  ok('an extra card costs 3 mana', n === 3, n);
  ok('it waits until you have the mana', p.mana < n && !canPayDraw(p) && move('payDraw') === false);
  p.mana = 5; p.hand.length = 2; const deck = p.deck.length, notes = S.moves.length;
  ok('it takes the mana and gives a card', move('payDraw') === true && p.mana === 5 - n && p.hand.length === 3 && p.deck.length === deck - 1, [p.mana, p.hand.length].join(' '));
  ok('it is written down as a move', S.moves.length === notes + 1 && S.moves.at(-1)[1] === 'payDraw');
  p.mana = 9; ok('only once a turn', !canPayDraw(p) && move('payDraw') === false && p.mana === 9 && p.hand.length === 3);
  endTurn(); ok('not on the turn of the other player, nor in the Draw step', !canPayDraw(p) && !canPayDraw(q) && move('payDraw') === false);
  move('draw'); endTurn(); p.mana = 9; move('draw'); ok('again on your next turn', canPayDraw(p));
  move('next'); ok('only in Setup', S.phase === PHASE.BATTLE && !canPayDraw(p) && move('payDraw') === false); S.phase = PHASE.SETUP;
  const hand = p.hand; p.hand = Array.from({ length: RULES.maxHand }, () => newCard(DATA.cardsById.sword)); ok('never into a full hand, so no card is lost', !canPayDraw(p)); p.hand = hand;
  const rest = p.deck; p.deck = []; ok('never from an empty deck, so it can not lose the match', !canPayDraw(p) && move('payDraw') === false && !S.over); p.deck = rest;
  RULES.payDrawCost = 0; ok('0 in game_rules.csv turns it off', !canPayDraw(p)); RULES.payDrawCost = n;
  // the computer: only with mana it has no other use for
  p.isAI = true; p.mana = p.manaMax = 6; p.hand = [];
  aiStep(); ok('the computer pays when it has nothing to play', p.hand.length === 1 && p.mana === 6 - n, [p.hand.length, p.mana].join(' '));
  const counter = Object.values(DATA.cardsById).find(c => counterKinds(c));
  if (counter) { p.paidDraw = 0; p.hand = [newCard(counter)]; p.mana = playCost(p.hand[0], p); ok('the computer keeps the mana for a counter spell', canPayDraw(p) && !aiPaysToDraw(), counter.name); }
  p.paidDraw = 0; p.mana = 9; p.hand = Array.from({ length: RULES.maxHand - 1 }, () => newCard(DATA.cardsById.sword)); ok('the computer leaves room for its next draw', canPayDraw(p) && !aiPaysToDraw());
}
{ // Shard Sift: at the start of your first turn, send up to sift_max opening cards to the bottom and draw that many
  const n = RULES.siftMax;
  ok('Shard Sift: up to 2 cards', n === 2, n);
  let [p, q] = game({ sift: true });
  ok('Shard Sift: the first player is asked before anything else', S.pending?.resolve === 'sift' && S.pending.owner === 0 && S.pending.pick === n && S.pending.cards.length === p.hand.length);
  ok('Shard Sift: it names the opponent and their deck', S.pending.prompt.includes(q.name) && S.pending.prompt.includes(q.deckLabel));
  ok('Shard Sift: nothing else can happen until it is answered', move('end') === false && move('payDraw') === false && cancelPending() === false);
  const out = p.hand.slice(0, 3).map(c => c.uid), size = p.hand.length, deck = p.deck.length, top = p.deck.slice(-2).map(c => c.uid);
  ok('Shard Sift: it is a move', move('choose', out, 'sift') === true && S.moves.at(-1)[1] === 'choose');
  ok('Shard Sift: only 2 go back, even if 3 are picked', p.hand.length === size && p.deck.length === deck && !out.slice(0, 2).some(u => p.hand.some(c => c.uid === u)) && p.hand.some(c => c.uid === out[2]));
  ok('Shard Sift: you draw from the top first', top.every(u => p.hand.some(c => c.uid === u)));
  ok('Shard Sift: the sent cards are at the bottom, so they cannot come straight back', out.slice(0, 2).every(u => p.deck.slice(0, 2).some(c => c.uid === u)));
  ok('Shard Sift: the second player is not asked yet', !S.pending);
  endTurn();
  ok('Shard Sift: the second player is asked at the start of their first turn, before their draw', S.active === 1 && S.pending?.resolve === 'sift' && S.pending.owner === 1 && S.pending.cards.length === q.hand.length && !q.hasDrawn);
  const qh = q.hand.map(c => c.uid).join();
  ok('Shard Sift: picking none keeps the hand', move('choose', [], 'sift') === true && q.hand.map(c => c.uid).join() === qh && !S.pending);
  ok('Shard Sift: then the turn goes on as usual', move('draw') === true && q.hand.length === RULES.startingHand + RULES.secondExtraCards + 1);
  endTurn(); move('draw'); endTurn();
  ok('Shard Sift: only on your first turn', !S.pending && S.players[1].turnsPlayed === 2);
  game({ sift: false }); ok('Shard Sift: off for the tutorial', !S.pending);
  RULES.siftMax = 0; game({ sift: true }); ok('Shard Sift: 0 in game_rules.csv turns it off', !S.pending); RULES.siftMax = n;
  // the computer: sends back expensive cards (never its champion) when it has fewer than 2 cheap ones
  const mk = ids => ids.map(id => newCard(DATA.cardsById[id]));
  const pd = { cards: mk(['simple_farmer', 'simpler_farmer', 'simplicity', 'the_simplistic', 'sabre', 'herd']), pick: 2 };
  const [picks] = AI_CHOICES.sift(pd, 0), names = picks.map(u => pd.cards.find(c => c.uid === u).id);
  ok('the computer sifts its 2 most expensive cards, but keeps its champion', names.length === 2 && names.includes('simplicity') && !names.includes('the_simplistic'), names.join(' '));
  const good = { cards: mk(['simple_farmer', 'sword', 'simplicity', 'the_simplistic']), pick: 2 };
  ok('the computer keeps a hand with 2 cheap cards', AI_CHOICES.sift(good, 0)[0].length === 0);
  // a whole match with the sift replays exactly; one recorded before the sift replays without it
  newGame({ deckId: 'monkey_starter', opponentDeckId: 'digital_starter', mode: 'ai', seed: 4242 }); S.players[0].isAI = true;
  for (let k = 0; !S.over && k < 6000; k++) aiStep();
  const end = JSON.stringify([S.round, S.winner, S.rng]), rec = matchRecord();
  ok('Shard Sift: the computer answers both sifts and the match finishes', S.over && rec.moves.filter(m => m[1] === 'choose').length >= 2);
  replayMatch(JSON.parse(JSON.stringify(rec)));
  ok('Shard Sift: the match replays exactly from its moves', end === JSON.stringify([S.round, S.winner, S.rng]));
  const old = JSON.parse(JSON.stringify(rec.setup)); delete old.sift;
  newGame(replaySetup(old)); ok('Shard Sift: a match recorded before it came in replays without it', !S.pending && S.setup.sift === false);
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
{ // a small fight on a campaign trail: a villager with its own health and deck, no champion, and it replays
  newGame({ deckId: 'monkey_starter', opponentDeckId: 'simple_starter', mode: 'ai', seed: 77, villager: { card: 'simple_defender', health: 15, deck: [{ cardId: 'simple_defender', quantity: 2 }, { cardId: 'simple_farmer', quantity: 20 }] } }); S.players[0].isAI = true;
  const f = S.players[1], [me] = S.players;
  ok('a small fight: the villager has its own name, health and deck, holds its own card, and no champion ability', f.name === 'Simple Defender' && f.health === 15 && f.maxHealth === 15 && f.hand.length + f.deck.length === 22 && f.hand.some(c => c.id === 'simple_defender') && !f.champ && !f.champion);
  ok('a small fight: the side of the player is as in any match', me.champ?.id === 'the_man_ape' && me.health === startingHealthOf('the_man_ape'));
  for (let k = 0; !S.over && k < 6000; k++) aiStep();
  const end = JSON.stringify([S.round, S.winner, S.rng, S.players.map(p => p.health)]), rec = JSON.parse(JSON.stringify(matchRecord()));
  replayMatch(rec);
  ok('a small fight finishes, and replays exactly from its record', S.over && end === JSON.stringify([S.round, S.winner, S.rng, S.players.map(p => p.health)]));
}
console.log(fails ? fails + " FAILED" : "ALL PASSED");
`);
