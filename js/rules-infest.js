// Shardfall rules: Infest, Milktooths and Drain (the Scree, from no world). Loaded after js/rules-shard.js
// (GAME_SCRIPTS in js/data.js).
//
// A Milktooth is a character with "rule: pest <n>". It is played, or put by Infest, on the ENEMY's side.
// It stands in that player's row (p.field.chars) but it is not theirs: they can't attack or block with it,
// equip it or count it as one of their characters. At the start of their turn it deals n damage to them.
// They can pay mana to squash it (the "squash" move). So two questions that are the same for every
// other character have different answers for a pest:
//   ownerOf(c)   whose row it stands in          masterOf(c)  whose creature it is (the other player)
//
// Infest (a skill): when the character dies, 1 Milktooth goes to the enemy's side; "rule: brood <n>"
// changes how many. "infest <n>" is the same as an action in an Effect.
// Drain (a skill): damage the character deals also heals its player for the same amount.

const pestBite = c => Number(CARD_FX[c.id]?.rule?.pest?.[0] ?? 0);   // read from the card, so a disabled one is still a pest
const isPest = c => pestBite(c) > 0;
const pestsOn = p => p.field.chars.filter(isPest);   // the Milktooths on this player's side
const crewOf = p => p.field.chars.filter(c => !isPest(c));   // this player's own characters
const masterOf = c => (isPest(c) ? foeOf(ownerOf(c)) : ownerOf(c));

// The one kind of pest there is: the first card with the rule (Milktooth).
const pestCard = () => DATA.cardList.find(isPest);

// Put n Milktooths on player p's side. They are copies made during play, so they never go to a hand or pile.
function infest(p, n) {
  let k = 0;
  for (; k < n; k++) {
    const c = newCard(pestCard());
    c.token = true;
    if (!putOnField(c, p)) break;
  }
  if (!k) return;
  log(`${k} ${pestCard().name}${k > 1 ? "s" : ""} on ${p.name}'s side.`);
}

// A character died: the Milktooths its Infest leaves, with what its champion and Skin Stitch add.
function infestOnDeath(c, p) {
  if (!hasSkill(c, "Infest")) return;
  const stitched = c.stitched?.round === S.round ? c.stitched.extra : 0;
  infest(foeOf(p), Number(cardRule(c, "brood")?.[0] ?? 1) + stitched + (champHook(p, "infestExtra") || 0));
}

// The Milktooths on p's side bite: at the start of p's turn, or right away for at most `most` of them.
function bite(p, most = Infinity) {
  for (const c of pestsOn(p).slice(0, most)) {
    if (S.over) return;
    if (c.disabled || !p.field.chars.includes(c)) continue;
    emit("text", { uid: c.uid, say: "bite" });
    dealDamageToPlayer(p, pestBite(c), c);
  }
}

// Drain: the damage a character really dealt also heals its player.
function drainFor(source, dealt) {
  if (source && dealt > 0 && !S.over && skillNow(source, "Drain")) healPlayer(masterOf(source), dealt);
}

// "rule: devour <n>" (Cairn): instead of dying it eats n Milktooths from the enemy's side and is back as
// it was printed. An eaten Milktooth hasn't died. Returns whether it could.
function devour(c, p) {
  const n = Number(cardRule(c, "devour")?.[0] ?? 0), foe = foeOf(p), food = n ? pestsOn(foe).filter(m => rawStats(m).h > 0).slice(0, n) : [];
  if (!n || food.length < n) return false;
  for (const m of food) {
    foe.field.chars.splice(foe.field.chars.indexOf(m), 1);
    p.grave.push(m);
    emit("death", { uid: m.uid, group: m.group });
  }
  c.attack = c.baseAttack; c.currentHealth = c.baseHealth;
  emit("reanimate", { uid: c.uid, player: p.idx });
  emit("text", { uid: c.uid, say: "devour" });
  log(`${c.name} eats ${n} ${food[0].name}s and comes back.`);
  return rawStats(c).h > 0;
}

// Squashing: in your Setup step, pay to destroy a Milktooth on your side. 1 mana, unless the enemy's
// champion makes it cost more (Dinner Bell).
const squashCost = p => champHook(foeOf(p), "squashCost") ?? RULES.squashCost;
function canSquash(c) {
  const p = active();
  return !S.over && !S.pending && S.phase === PHASE.SETUP && p.hasDrawn && isPest(c) && p.field.chars.includes(c) && p.mana >= squashCost(p);
}
function squash(uid) {
  if (!allowed("squash", uid)) return false;
  const c = findChar(uid)?.c, p = active();
  if (!c || !canSquash(c)) return false;
  p.mana -= squashCost(p);
  emit("text", { uid: c.uid, say: "squash" });
  log(`${p.name} squashes a ${c.name}.`);
  sendToGraveyard(p, c);
  return true;
}
