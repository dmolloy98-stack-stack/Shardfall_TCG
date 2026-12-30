// Shardfall rules: players, decks, starting a match, turns and phases. Split out of js/engine.js;
// loaded after it (GAME_SCRIPTS in js/data.js). newGame() and the match setup S.setup are here.

// ---------------------------------------------------------------------------
// Players, decks, turns
// ---------------------------------------------------------------------------
// The name a computer player has unless the campaign or tutorial gives it one.
const COMPUTER_NAME = "Computer";
const worldWord = f => (f === "N/A" ? DATA.text("fracture_none", "Unbound") : f);   // a deck from no world
function makePlayer(idx, deckId, isAI) {
  const def = DATA.decks[deckId] || { faction: "Mixed", custom: true, name: "Replayed deck" };   // a replayed custom deck that isn't saved here
  return {
    idx, name: isAI ? COMPUTER_NAME : `Player ${idx + 1}`, isAI: !!isAI, deckId, faction: def.faction,
    deckLabel: def.custom ? def.name : `${worldWord(def.faction)} deck`,
    mana: 0, manaMax: 0, turnsPlayed: 0, hasDrawn: false, paidDraw: 0, ripen: false,
    deck: [], hand: [], grave: [],
    health: RULES.startingHealth, maxHealth: RULES.startingHealth,
    field: { chars: [], areas: [], equips: [] },
  };
}

function buildDeck(list) {
  const d = [];
  for (const entry of list) for (let k = 0; k < entry.quantity; k++) d.push(newCard(DATA.cardsById[entry.cardId]));
  return shuffle(d);
}

function drawCard(p) {
  if (!p.deck.length) { deckOut(p); return null; }
  const c = p.deck.pop();
  if (addToHand(p, c, false)) emit("draw", { player: p.idx, uid: c.uid });
  return c;
}

// Every card that goes to a hand comes through here. A hand holds at most RULES.maxHand
// cards; one more goes to the graveyard instead (it "burns").
function addToHand(p, c, announce = true) {
  if (p.hand.length >= RULES.maxHand) {
    p.grave.push(c);
    emit("burn", { player: p.idx, card: c });
    log(`${p.name}'s hand is full, so ${c.name} goes to the graveyard.`);
    return false;
  }
  p.hand.push(c);
  if (announce) emit("handAdd", { player: p.idx });
  return true;
}

// The home shard a player brought to the match (data/home_shards.csv): how their maximum mana grows.
// A player without one, or with one this version doesn't know, has the first row's (the Steady Shard).
const homeShardOf = p => DATA.homeShards[p.homeShard] || DATA.homeShards[DATA.homeShardOrder[0]];
// A new turn's mana. The Steady Shard always grows it. A shard with a Chance sometimes gives cards
// instead, from the player's turn FromTurn on. It never does so into a full hand or from an empty deck,
// where the card would be lost or lose the match. A shard with no Chance never rolls, so its matches
// use the same random numbers as before home shards existed.
function growMana(p) {
  const h = homeShardOf(p);
  const gift = h.chance > 0 && p.turnsPlayed >= h.from && p.deck.length > 0 && p.hand.length < RULES.maxHand && rand() * 100 < h.chance;
  if (!gift) p.manaMax += RULES.manaGrowth;
  p.mana = p.manaMax;
  return gift ? h : null;
}

function startTurn(p) {
  p.turnsPlayed++;
  const gift = growMana(p);
  p.hasDrawn = false;
  champHook(p, "turnStart");   // e.g. Humble Beginnings (js/rules-champions.js)
  for (const c of p.field.chars) {
    c.hasAttacked = false;
    c.attackedThisTurn = false;
    c.tired = false;   // attackers rest until their own next turn (they can't block before then)
    for (const sk of c.tempSkills || []) removeSkill(c, sk);   // e.g. Secure the Data lasts until your next turn
    c.tempSkills = [];
  }
  bite(p);   // the Milktooths on this side
  if (S.over) return;
  if (gift) {
    log(`${p.name}'s ${gift.name} gives a card instead of more mana.`);
    emit("homeShard", { player: p.idx, id: gift.id });
    for (let k = 0; k < gift.draw && p.deck.length && p.hand.length < RULES.maxHand; k++) drawCard(p);
  }
  if (p.turnsPlayed === 1 && p.idx === 1) askSift(p);   // the first player's is asked by newGame
}

// Shard Sift (the owner's pick, 26 Dec 2026, from the weekly inspiration study): at the start of
// their first turn, before anything else, a player may send up to RULES.siftMax cards from their
// opening hand to the bottom of their deck and draw that many. They draw first and the cards go
// under the deck after, so a sifted card can't come straight back. Each player sifts at the start of
// their own turn, so on one device the other player never sees the hand. The first player sifts
// before their Setup step (they skip their first draw); the second before their first draw.
// The question names the opponent's deck and champion, so the choice can depend on the matchup.
// The answer is CHOICES.sift (js/rules-play.js), the computer's AI_CHOICES.sift (js/ai.js).
function askSift(p) {
  if (S.noSift || RULES.siftMax <= 0 || !p.hand.length || S.over) return;
  const foe = foeOf(p);
  const champ = foe.champ && DATA.cardsById[foe.champ.id];
  const facing = `You face ${foe.name} (${foe.deckLabel ?? foe.faction + " deck"}${champ ? `, led by ${champ.name}` : ""}).`;
  const n = RULES.siftMax;
  ask({
    kind: "choose", source: null, owner: p.idx, title: "Shard Sift",
    prompt: `${facing} Tap up to ${n} card${n === 1 ? "" : "s"} to send to the bottom of your deck; you draw that many. Tap none to keep your hand.`,
    cards: p.hand.slice(), pick: n, options: [{ id: "sift", label: "Done" }],
    resolve: "sift", required: true,
  });
}

// One-time bonus for the player who goes second: +RULES.manaToken mana this turn.
function useManaToken() {
  if (!allowed("useManaToken")) return false;
  const p = active();
  if (S.over || !p.manaToken || S.pending) return false;
  p.manaToken = false;
  p.mana += RULES.manaToken;
  emit("manaToken", { player: p.idx });
  log(`${p.name} uses their bonus mana token.`);
  return true;
}

// An extra card: once in each of their Setup steps a player may pay RULES.payDrawCost mana to draw a
// card, so late in a match spare mana is still worth something when the hand runs dry (the owner's pick,
// 25 Dec 2026). Never into a full hand or from an empty deck: it can't lose you a card or the match.
// p.paidDraw is the round it was last used.
function canPayDraw(p) {
  p = p || active();
  return RULES.payDrawCost > 0 && !S.over && !S.pending && p === active() && S.phase === PHASE.SETUP && p.paidDraw !== S.round
    && p.mana >= RULES.payDrawCost && p.deck.length > 0 && p.hand.length < RULES.maxHand;
}
function payDraw() {
  if (!allowed("payDraw")) return false;
  const p = active();
  if (!canPayDraw(p)) return false;
  p.paidDraw = S.round;
  p.mana -= RULES.payDrawCost;
  log(`${p.name} pays ${RULES.payDrawCost} mana to draw a card.`);
  emit("payDraw", { player: p.idx });
  drawCard(p);
  return true;
}

// "rule: activate" (Data Transfer): an area whose play effect its owner may use once in each
// of their Setup phases.
function canActivateArea(a, p) {
  p = p || active();
  if (S.over || S.pending || !p.hasDrawn || S.phase !== PHASE.SETUP || a.disabled) return false;
  if (!cardRule(a, "activate") || a.usedRound === S.round || !p.field.areas.includes(a)) return false;
  return validTargets(EFFECTS[a.id], { card: a, owner: p, spell: false }).length > 0;
}
function activateArea(uid) {
  if (!allowed("activateArea", uid)) return false;
  const p = active();
  const a = p.field.areas.find(x => x.uid === uid);
  if (!a || !canActivateArea(a, p)) return false;
  a.usedRound = S.round;
  S.pending = { kind: "target", source: a, owner: p.idx, spell: false, targetType: "char", intent: "help" };
  return true;
}

// The parts of a match's state that start empty. js/boot.js also uses this to fill in anything
// missing from a match saved by an older version of the game (the hosted page keeps a match
// going across updates), so a newer rule never meets a match that lacks its part.
const baseState = () => ({ players: [], active: 0, phase: PHASE.DRAW, round: 1, over: false, winner: null, pending: null, queue: [], nextUid: 1, log: [],
  moves: [], setup: null, event: null, upcoming: null, lastEvent: null, noEvents: true, noAbilities: false, noShard: false, shard: null, shardFell: false, shardChip: [0, 0], shardBy: null, passAfterChoice: false, died: {}, combat: null, attackRound: 0, stepFights: false });

// A recorded match's setup, ready for newGame(). Matches recorded before 27 Nov 2026 had random
// events unless the setup said events: false; newer ones always say which.
const replaySetup = setup => ({ ...setup, events: setup.events ?? true, sift: setup.sift ?? false });   // and no Shard Sift before it came in

// A new match. Everything needed to replay it is kept in S.setup: these same settings, the seed,
// and both deck lists (so a replay works even where a custom deck isn't saved).
//   foeChampion  campaign: the second player is this champion (its CardID), who starts with its card in hand
//   villager     a small fight on a campaign trail: { card, health, deck }: the second player is that card's
//                character, with that much health and that deck, and no champion (js/trails.js)
//   lists        [deck list, deck list] to use instead of the saved decks (replays)
//   randPick     a replay of a match whose opponent deck was picked at random
//   events       true turns the random events on (off unless asked: kept for a later shake-up mode)
//   homeShards   [home shard, home shard] by ShardID (data/home_shards.csv); left out: the default for both
//   stepFights   true on a screen: an attack plays out one fight at a time ("fight" moves), so each blow can be seen
//   sift         false: no Shard Sift (the tutorial; matches recorded before it came in)
function newGame({ deckId, opponentDeckId, mode, seed, events, abilities, shard, foeChampion, villager, lists, randPick, homeShards, stepFights, sift }) {
  seed = (seed ?? newSeed()) >>> 0;
  S = { ...baseState(), mode, seed, rng: seed, noEvents: events !== true, noAbilities: abilities === false, noShard: shard === false, stepFights: !!stepFights, noSift: sift === false };
  let opp = opponentDeckId;
  if (!opp || randPick) {
    randPick = true;
    const others = DATA.deckOrder.filter(id => id !== deckId);
    const pick = rand();
    if (!opp) opp = others.length ? others[Math.floor(pick * others.length)] : deckId;
  }
  lists = lists || [DATA.decks[deckId].cards, villager?.deck || DATA.decks[opp].cards].map(l => l.map(e => ({ cardId: e.cardId, quantity: e.quantity })));
  S.setup = { deckId, opponentDeckId: opp, mode, seed, events: !S.noEvents, abilities, shard, foeChampion, ...(villager && { villager: { card: villager.card, health: villager.health } }), randPick: !!randPick, lists, homeShards: [0, 1].map(i => (DATA.homeShards[homeShards?.[i]] ? homeShards[i] : DATA.homeShardOrder[0])), stepFights: !!stepFights, sift: !S.noSift };
  S.players = [makePlayer(0, deckId, false), makePlayer(1, opp, mode === "ai")];
  for (const p of S.players) {
    p.deck = buildDeck(lists[p.idx]);
    p.homeShard = S.setup.homeShards[p.idx];
    p.champ = null;   // champion ability, see "Champion abilities" below
    const champion = S.noAbilities ? null : p.deck.find(c => c.rarity === "Unknown" && DATA.championAbilities[c.id]);
    if (champion) {
      p.champ = { id: champion.id, level: 1, n: 0 };
      p.health = p.maxHealth = startingHealthOf(champion.id);
    }
    const hand = RULES.startingHand + (p.idx === 1 ? RULES.secondExtraCards : 0);
    for (let k = 0; k < hand; k++) drawCard(p);
  }
  startTurn(S.players[0]);
  // Going first is an advantage. To offset it, the first player skips their first draw, and the second
  // player starts with an extra card (above) and gets a one-time +1 mana token.
  S.players[0].hasDrawn = true;
  S.phase = PHASE.SETUP;
  S.players[1].manaToken = true;
  log(`${S.players[0].name} (${worldWord(S.players[0].faction)}) vs ${S.players[1].name} (${worldWord(S.players[1].faction)}) · match seed ${seed}`);
  if (foeChampion) campaignChampion(S.players[1], foeChampion);
  if (villager) campaignVillager(S.players[1], villager);
  askSift(S.players[0]);
  emit("newGame", {});
  return S;
}

// A campaign match: the second player is a champion, who starts with its own card in hand so it
// shows up in the match. (Its lines and how the computer plays it are in js/champions.js.)
// The champion is named by its CardID. Matches recorded before November 2026 named it by the card's
// name, so a name is still understood.
function campaignChampion(foe, champion) {
  const card = DATA.cardsById[champion] || DATA.cardsByName[champion];
  if (!card) return;
  foe.champion = card.id;
  leadWith(foe, card);
}
// A small fight on a trail: a villager with less health, who starts with its own card in hand.
function campaignVillager(foe, { card: id, health }) {
  const card = DATA.cardsById[id];
  if (!card) return;
  foe.face = id;   // whose picture stands for this player on the screen (leaderOf in js/end-screen.js)
  foe.health = foe.maxHealth = health;
  leadWith(foe, card);
}
// The computer plays as this card's character: its name, and its card in the opening hand.
function leadWith(foe, { id, name }) {
  foe.name = name;
  const k = foe.deck.findIndex(c => c.id === id);
  if (k >= 0 && !foe.hand.some(c => c.id === id)) {
    const champ = foe.deck.splice(k, 1)[0];
    foe.deck.unshift(foe.hand.pop());
    foe.hand.push(champ);
    shuffle(foe.deck);
  }
  S.log.push(`${name} challenges ${S.players[0].name}.`);
}

// ---------------------------------------------------------------------------
// Phases
// ---------------------------------------------------------------------------
function doDraw() {
  if (!allowed("doDraw")) return false;
  return drawStep();
}
function drawStep() {
  const p = active();
  if (S.phase !== PHASE.DRAW || S.over) return false;
  const c = drawCard(p);
  if (!c) return true;   // an empty deck: the draw happened, and its player lost (deckOut)
  for (let k = champHook(p, "extraDraws") || 0; k > 0 && !S.over; k--) drawCard(p);   // e.g. Boss Phases: 1 extra card
  p.hasDrawn = true;
  S.phase = PHASE.SETUP;
  emit("phase", {});
  return true;
}

function advancePhase() {
  if (!allowed("advancePhase")) return false;
  if (S.over || S.pending || S.phase === PHASE.DRAW) return false;
  const leavingBattle = S.phase === PHASE.BATTLE;
  if (S.phase < PHASE.END) S.phase++;
  emit("phase", {});
  if (S.phase === PHASE.BATTLE) champHook(active(), "battleStart");   // e.g. The Bow
  if (leavingBattle) afterBattle(active());
  return true;
}

// End-of-turn abilities: each "endTurn:" effect on this player's characters, the equipment
// they hold, and their areas.
function endPhaseEffects(p) {
  for (const c of p.field.chars.slice()) {
    runHook(c, "endTurn", { owner: p });
    for (const e of (c.equipped || []).slice()) runHook(e, "endTurn", { owner: p, holder: c });
  }
  for (const a of p.field.areas.slice()) runHook(a, "endTurn", { owner: p });
}

function endTurn() {
  if (!allowed("endTurn")) return false;
  if (S.over) return false;
  if (S.pending && S.pending.kind === "target" && !S.pending.required) S.pending = null;
  if (S.pending) return false;
  // Passing in the Draw phase still draws first, so passing can't skip a full hand's burn or
  // an empty deck's loss.
  if (S.phase === PHASE.DRAW) { drawStep(); if (S.over) return true; }
  // Passing straight from Battle still ends the Battle phase first, which can ask The Man Ape's question.
  if (S.phase === PHASE.BATTLE) {
    S.phase = PHASE.END;
    afterBattle(active());
    if (S.pending) { S.passAfterChoice = true; return true; }
  }
  finishTurn();
  return true;
}

function finishTurn() {
  endPhaseEffects(active());
  champHook(active(), "turnEnd");   // e.g. The Bow's +2 wears off
  S.active = 1 - S.active;
  S.phase = PHASE.DRAW;
  S.round++;
  startTurn(active());
  if (S.over) return;   // a Milktooth's bite can end the match
  updateEvent();
  shardFall();
  emit("turn", { player: S.active });
}
