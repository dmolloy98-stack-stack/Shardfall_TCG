// Shardfall rules: damage, death and combat. Split out of js/engine.js (the core: the game state S,
// the front door for moves, stats and skills). Loaded right after it (GAME_SCRIPTS in js/data.js).

// ---------------------------------------------------------------------------
// Damage and death
// ---------------------------------------------------------------------------
// Protected: a player with a character that has the Protected skill takes half damage, rounded up.
// An attacker with Pierce ignores it. (A player with RULES.protectAt or more characters used to be
// Protected too; that rule is off, 0, since blocking came in, Nov 2026.)
function isProtected(p) {
  return (RULES.protectAt > 0 && p.field.chars.length >= RULES.protectAt) || p.field.chars.some(c => skillNow(c, "Protected"));
}
// together: this hit is part of damage to both players at once (damageEverything), which checks for
// a winner itself once both have been hit, so both falling together is a draw.
function dealDamageToPlayer(p, amount, source, together = false) {
  if (amount <= 0 || S.over) return;
  const ip = p.field.chars.find(x => cardRule(x, "redirect") && x.redirectRound !== S.round);
  if (ip) { redirectDamage(ip, amount); return; }
  if (isProtected(p)) {
    if (source && skillNow(source, "Pierce")) emit("text", { uid: source.uid, say: "pierce" });
    else {
      const half = Math.ceil(amount / 2);
      log(`${p.name} is Protected and takes ${half} instead of ${amount}.`);
      emit("protected", { player: p.idx, from: amount, to: half });
      amount = half;
    }
  }
  const before = p.health;
  p.health = Math.max(0, p.health - amount);
  emit("playerDamage", { player: p.idx, amount });
  if (!together) checkHealthWin();
  drainFor(source, before - p.health);
  champHook(p, "hurt");   // e.g. Boss Phases
}

function healPlayer(p, amount) {
  if (amount <= 0) return;
  const before = p.health;
  p.health = Math.max(p.health, Math.min(champHook(p, "overheal") ? Infinity : p.maxHealth, p.health + amount));   // never above the maximum (Cairn's player has none); a heal never lowers it
  if (p.health > before) emit("playerHeal", { player: p.idx, amount: p.health - before });   // shows what was really gained
}

function sendToGraveyard(p, c) {
  // "rule: shepherd <Kind>" (Soul Shepard): asked each time another card of that kind dies
  // (a fracture, tribe or class; Soul Shepard's is the Undead fracture).
  const shepard = p.field.chars.find(x => x !== c && cardRule(x, "shepherd") && isKind(c, cardRule(x, "shepherd")[0]));
  const gain = shepard && p.field.chars.includes(c) ? statsAsRead(c) : null;
  const i = p.field.chars.indexOf(c);
  if (i >= 0) p.field.chars.splice(i, 1);
  (isPest(c) ? foeOf(p) : p).grave.push(c);
  if (i >= 0) {
    // deaths counted by fracture and by tribe, and all together as "Any" (Soul Shepard grows with each)
    for (const k of new Set([...groupsOf(c), ...tribesOf(c), "Any"])) S.died[k] = (S.died[k] || 0) + 1;
    for (const pl of S.players) champHook(pl, "died", c, p.idx);   // The Man Ape and Soul Shepard count these
  }
  updateRally(p);
  emit("death", { uid: c.uid, group: c.group });
  log(`${c.name} was destroyed.`);
  if (i >= 0 && !isPest(c)) alliesNotice(p, c, "allyDies");
  if (i >= 0) infestOnDeath(c, p);
  if (gain) {
    ask({
      kind: "choose", source: shepard, owner: p.idx, title: shepard.name,
      prompt: `${c.name} fell. Absorb its stats into ${shepard.name}, or return it to your hand?`,
      cards: [c], options: [{ id: "absorb", label: `Absorb +${gain.a} / +${gain.h}` }, { id: "hand", label: "Return it to my hand" }],
      required: true, resolve: "shepard", deadUid: c.uid, shepardUid: shepard.uid, gain,
    });
  }
  sweepDeaths();   // losing a Rally partner or a synergy source can drop others to 0 health
}

// A character dies when its effective health (including area and synergy bonuses) reaches 0.
function checkDeath(c) {
  if (rawStats(c).h > 0) return;
  const p = ownerOf(c);
  if (!p.field.chars.includes(c)) return;
  if (devour(c, p)) return;   // Cairn eats Milktooths instead of dying
  // Reanimate brings the character back with its own printed stats. Health it had from
  // equipment is not restored (the equipment stays on and still adds its attack).
  if (hasSkill(c, "Reanimate") && !c.reanimated) {
    c.reanimated = true; removeSkill(c, "Reanimate");
    c.currentHealth = c.baseHealth; c.attack = c.baseAttack;
    runHook(c, "reanimate", { owner: p });
    triggerEvolve(c); // "After returning from the Graveyard to the Field, Evolve"
    emit("reanimate", { uid: c.uid, player: p.idx });
    emit("text", { uid: c.uid, say: "reanimate" });
    log(`${c.name} reanimates.`);
    if (rawStats(c).h <= 0) sendToGraveyard(p, c);
  } else sendToGraveyard(p, c);
}

// Damage in two halves, so a hit on many can land on all of them before anyone falls (damageEverything).
// hurtCharacter returns false when the damage went somewhere else (IP Man).
function hurtCharacter(c, amount) {
  if (!c || amount <= 0) return false;
  if (cardRule(c, "redirect") && c.redirectRound !== S.round && ownerOf(c).field.chars.includes(c)) { redirectDamage(c, amount); return false; }
  trimRunt(c);
  c.currentHealth -= amount;
  emit("charDamage", { uid: c.uid, amount });
  return true;
}
function settleDamage(c) {
  if (rawStats(c).h <= 0) checkDeath(c);
  else runHook(c, "hurt", { owner: ownerOf(c) });
}
function dealDamageToCharacter(c, amount) { if (hurtCharacter(c, amount)) settleDamage(c); }

// "rule: redirect" (IP Man): once per turn, the first damage that would hit this character or
// its player goes to an enemy character or the enemy player instead. Its player picks which.
function redirectDamage(ip, amount) {
  ip.redirectRound = S.round;
  emit("text", { uid: ip.uid, say: "redirect" });
  log(`${ip.name} redirects ${amount} damage.`);
  ask({ kind: "target", source: ip, owner: ip.owner, spell: false, targetType: "charOrPlayer", intent: "harm", required: true, amount });
}

// After areas or synergy sources change, characters whose health dropped to 0 die.
function sweepDeaths() {
  for (const c of allChars().slice()) checkDeath(c);
}

// A character's stats as its card reads on the table, buffs included and damage ignored.
function statsAsRead(c) {
  const r = rawStats(c);
  return { a: Math.max(0, r.a), h: Math.max(0, r.h - c.currentHealth + (c.baseHealth ?? c.health)) };
}

function destroyCharacter(c) {   // Death's Grasp: ignores Reanimate
  const p = ownerOf(c);
  if (p.field.chars.includes(c)) sendToGraveyard(p, c);
}

// A player at 0 health loses; both at 0 together (damageEverything) is a draw: winner null.
function checkHealthWin() {
  if (S.over) return;
  const dead = S.players.filter(p => p.health <= 0);
  if (dead.length) {
    S.over = true;
    S.winner = dead.length === 2 ? null : 1 - dead[0].idx;
    emit("gameOver", { winner: S.winner });
  }
}

function deckOut(p) {
  if (S.over) return;
  S.over = true; S.winner = 1 - p.idx;
  log(`${p.name} has no cards left to draw.`);
  emit("gameOver", { winner: S.winner, reason: "deck" });
}

// ---------------------------------------------------------------------------
// Combat: attack and block (the owner's rules, Nov 2026, in the style of Magic and Runeterra)
// ---------------------------------------------------------------------------
// Once a turn, in Battle, the active player picks which ready characters attack, all at once
// (move "declare"). Every attacker goes for the opposing player, or for the big shard when it is
// on the table. Then the defending player picks blockers (move "block"): any of their characters
// that is not tired can block one attacker, a Tower can block two, and several blockers may gang
// up on one attacker. A blocked attacker fights its blockers; an attacker nobody blocks hits
// what it went for. Attacking tires a character: it can't block until its own next turn.
// Challenge: when a Challenge character attacks, its player picks an enemy character that has to
// block it. Damage on characters stays until healed, as before.
//
// While the blocks are awaited the game holds S.combat = { attackers: [{ uid, at, pull }] } and
// S.pending = { kind: "block", owner: defender }. at is "player" or "shard"; pull is the uid of the
// enemy a Challenge attacker pulled in, or null.
function canAttack(c) {
  return S.phase === PHASE.BATTLE && !S.over && !S.pending && !S.combat && c.owner === S.active && !c.hasAttacked
    && !isPest(c) && !isRunt(c) && !skillNow(c, "Tower") && S.attackRound !== S.round && active().field.chars.includes(c);
}
// Has this turn's attack already been made? (One attack a turn.)
const attackedThisRound = () => S.attackRound === S.round;
// Can this character block right now (or on the coming enemy attack)? Tired attackers can't.
// Can a Challenge attacker pull this enemy in? Not a Milktooth (it isn't theirs) or a Runt (it can't block).
const canBePulled = c => !isPest(c) && !isRunt(c);
const canBlock = c => !c.tired && !isPest(c) && !isRunt(c);
// How many attackers one blocker may block: a Tower blocks two.
const blockLimit = c => (skillNow(c, "Tower") ? 2 : 1);

// attackers: [{ uid, at: "shard" (optional), pull: uid of an enemy character (Challenge only) }]
function declareAttack(attackers) {
  if (!allowed("declare", attackers)) return false;
  if (!Array.isArray(attackers) || !attackers.length) return false;
  const p = active(), defender = opponent();
  const seen = new Set(), list = [];
  for (const x of attackers) {
    const uid = x && typeof x === "object" ? x.uid : x;
    const a = p.field.chars.find(c => c.uid === uid);
    if (!a || seen.has(uid) || !canAttack(a)) return false;
    seen.add(uid);
    const at = x.at === "shard" ? "shard" : "player";
    if (at === "shard" && !S.shard) return false;
    let pull = null;
    if (x.pull != null) {
      if (!skillNow(a, "Challenge")) return false;
      const e = defender.field.chars.find(c => c.uid === x.pull);
      // An enemy can be pulled in only as many times as it can block (a Tower: twice).
      if (!e || !canBePulled(e) || list.filter(y => y.pull === e.uid).length >= blockLimit(e)) return false;
      pull = x.pull;
    }
    list.push({ uid, at, pull });
  }
  S.attackRound = S.round;
  for (const x of list) {
    const a = p.field.chars.find(c => c.uid === x.uid);
    a.hasAttacked = true; a.attackedThisTurn = true; a.tired = true;
  }
  S.combat = { attackers: list };
  log(`${p.name} attacks with ${list.map(x => findChar(x.uid).c.name).join(", ")}.`);
  emit("attackDeclared", { player: p.idx, attackers: list.map(x => ({ ...x })) });
  // The defender is asked only when they have a choice to make.
  const free = defender.field.chars.filter(canBlock);
  if (free.length) S.pending = { kind: "block", owner: defender.idx };
  else resolveCombat(checkBlocks([]) || []);   // nobody free to block, but Challenge pulls still fight
  return true;
}

// Which pairs [blockerUid, attackerUid] are allowed, Challenge pulls included. Returns the full
// list of blocks to resolve (the pulls added), or null when the blocks break a rule.
function checkBlocks(pairs) {
  const defender = opponent(), cb = S.combat;
  if (!cb) return null;
  const out = [];
  const count = new Map();
  const add = (b, a) => {
    if (out.some(([x, y]) => x === b.uid && y === a)) return true;
    const n = (count.get(b.uid) || 0) + 1;
    if (n > blockLimit(b)) return false;
    count.set(b.uid, n);
    out.push([b.uid, a]);
    return true;
  };
  // The pulls first: a pulled character always blocks its Challenger, tired or not.
  for (const x of cb.attackers) {
    if (x.pull == null) continue;
    const b = defender.field.chars.find(c => c.uid === x.pull);
    if (b && !add(b, x.uid)) return null;
  }
  for (const pr of pairs || []) {
    if (!Array.isArray(pr)) return null;
    const [bu, au] = pr;
    const b = defender.field.chars.find(c => c.uid === bu);
    if (!b || !canBlock(b) || !cb.attackers.some(x => x.uid === au)) return null;
    if (!add(b, au)) return null;
  }
  return out;
}

// The defender's answer: pairs [[blockerUid, attackerUid], ...]; an empty list blocks nothing.
function chooseBlocks(pairs) {
  if (!allowed("block", pairs)) return false;
  if (S.over || S.pending?.kind !== "block") return false;
  const blocks = checkBlocks(pairs || []);
  if (!blocks) return false;
  S.pending = null;
  resolveCombat(blocks);
  settle();
  return true;
}

// Every fight and every unblocked hit, attacker by attacker in the order they were declared.
// On a screen (S.stepFights, set by newGame for matches people watch) they happen one at a time:
// S.combat stays with { blocks, next }, and each "fight" move plays the next attacker, so the
// screen can show each blow before the next one. Headless games and the computer's look-ahead
// (muted) play them all at once; the result is the same.
function resolveCombat(blocks) {
  const cb = S.combat;
  if (!cb) return;
  const defender = opponent();
  emit("blocksChosen", { player: defender.idx, attackers: cb.attackers.length, blocks: blocks.map(b => b.slice()) });
  if (S.stepFights && !muted) { S.combat = { attackers: cb.attackers, blocks, next: 0 }; return; }
  S.combat = null;
  for (const x of cb.attackers) { if (S.over) break; resolveAttacker(x, blocks); }
}
// Is a declared attack being played out one fight at a time? (Then only "fight", and answers to
// questions the fights raise, may be made.)
const fighting = () => !!S.combat?.blocks;
// The "fight" move: the next attacker's fight or hit. Returns false when there is none to play.
function fightStep() {
  const cb = S.combat;
  if (!cb?.blocks || S.pending || S.over) return false;
  const x = cb.attackers[cb.next++];
  if (x) resolveAttacker(x, cb.blocks);
  if (S.combat === cb && (cb.next >= cb.attackers.length || S.over)) { S.combat = null; emit("combatDone", {}); }
  settle();
  return true;
}
function resolveAttacker(x, blocks) {
  const p = active(), defender = opponent();
  const alive = c => !!c && ownerOf(c).field.chars.includes(c);
  {
    const a = p.field.chars.find(c => c.uid === x.uid);
    if (!alive(a)) return;
    const blockers = blocks.filter(([, au]) => au === x.uid).map(([bu]) => defender.field.chars.find(c => c.uid === bu)).filter(alive);
    const target = blockers.length ? blockers[0].uid : x.at === "shard" && S.shard ? "shard" : null;
    emit("lunge", { uid: a.uid, target, player: defender.idx, blockers: blockers.map(b => b.uid) });
    runHook(a, "attack", { owner: p });
    champHook(p, "attacking", a);   // e.g. Chest Thump shows its +1
    if (!alive(a)) return;
    if (!blockers.length) {
      const as = stats(a);
      if (x.at === "shard") { if (target === "shard") hitShard(a, as.a); else log(`${a.name} finds the big shard already broken.`); }
      else { log(`${a.name} hits ${defender.name} for ${as.a}.`); dealDamageToPlayer(defender, as.a, a); runHook(a, "unblocked", { owner: p }); }
      return;
    }
    fight(a, blockers, x.at === "shard" ? "shard" : "player");
  }
}

// One attacker against its blockers. Swift characters strike first; then everyone else at once.
// A character knocked out in the first strike never strikes back. The attacker's blow goes to the
// blockers in the order the defender lined them up (a Challenge pull first); Overwhelm sends what is
// left over to what it was attacking. (The owner's rule, 29 Nov 2026: the defender picks the order.)
// "rule: defend <n>" (The Man Ape): +n to all stats while blocking. The extra health is a shield
// that soaks damage first.
const shieldOf = b => { const d = cardRule(b, "defend"); return d ? Number(d[0]) : 0; };
// How hard a blocker hits back. Parry: double damage when blocking. (Also read by the "on the brink"
// cracks in js/suspense.js, so the screen never disagrees with the fight.)
const blowOf = b => { const s = stats(b); return (s.a + shieldOf(b)) * (s.parry ? 2 : 1); };
function fight(a, blockers, at) {
  const p = ownerOf(a), defender = foeOf(p);
  const alive = c => ownerOf(c).field.chars.includes(c);
  log(`${blockers.map(b => b.name).join(" and ")} block${blockers.length > 1 ? "" : "s"} ${a.name}.`);
  const swiftA = isSwift(a);
  const anySwift = swiftA || blockers.some(isSwift);
  emit("clash", { attacker: a.uid, target: blockers[0].uid, blockers: blockers.map(b => b.uid), swift: anySwift ? (swiftA ? a.uid : blockers.find(isSwift).uid) : null });
  const strike = swift => {
    const aStrikes = alive(a) && swiftA === swift;
    const hitters = blockers.filter(b => alive(b) && isSwift(b) === swift);
    const toA = hitters.reduce((n, b) => n + blowOf(b), 0);
    const shares = aStrikes ? shareBlow(a, blockers.filter(alive), shieldOf) : null;
    if (shares) {
      for (const [b, n] of shares.hits) { const dealt = Math.max(0, n - shieldOf(b)); dealDamageToCharacter(b, dealt); drainFor(a, dealt); }
      if (shares.left > 0 && skillNow(a, "Overwhelm")) {
        if (at === "shard" && S.shard) hitShard(a, shares.left);
        else dealDamageToPlayer(defender, shares.left, a);
      }
    }
    if (toA > 0 && alive(a)) { dealDamageToCharacter(a, toA); for (const b of hitters) drainFor(b, blowOf(b)); }
  };
  if (anySwift) strike(true);
  if (!S.over) strike(false);
  const first = anySwift ? (swiftA ? a : blockers.find(isSwift)) : null;
  if (first && alive(first) && (first === a ? blockers.every(b => !alive(b)) : !alive(a))) emit("text", { uid: first.uid, say: "noReply" });
  recordCombatSurvival(a);
  for (const b of blockers) recordCombatSurvival(b);
  // A fight won: its character lives and the enemy character is knocked out (IP Man counts these).
  if (alive(a) && blockers.every(b => !alive(b))) champHook(p, "fightWon");
  else if (!alive(a) && blockers.some(alive)) champHook(defender, "fightWon");
}

// How an attacker's blow is shared among its blockers: each in the defender's order gets what it
// takes to knock it out, until the blow runs out (so a blow that can't knock out the first blocker
// never reaches the second). Returns { hits: [[b, n]], left }.
function shareBlow(a, blockers, shieldOf) {
  let left = stats(a).a;
  const need = b => Math.max(0, rawStats(b).h) + shieldOf(b);
  const order = blockers;
  const hits = [];
  for (const b of order) {
    if (left <= 0) break;
    const n = Math.min(left, need(b));
    hits.push([b, n]);
    left -= n;
  }
  // Nothing knocked out and nothing left to share: the whole blow still lands on the first.
  if (!hits.length && order.length) hits.push([order[0], 0]);
  return { hits, left: Math.max(0, left) };
}

// Swift: the skill, or wearing equipment that grants it (Zippy Shoes, Bow).
const isSwift = c => skillNow(c, "Swift");

// "rule: survive <fights> <CardID>" (Black Belt Student): after living through that many
// fights, the character transforms into that card.
function recordCombatSurvival(c) {
  const sv = c && cardRule(c, "survive");
  if (sv && ownerOf(c).field.chars.includes(c)) {
    c.combatSurvived = (c.combatSurvived || 0) + 1;
    if (c.combatSurvived >= Number(sv[0])) transformCharacter(c, sv[1]);
  }
}

// "rule: strike" (Kenshi's Blade): once per Battle Phase on your turn, the character holding
// this equipment uses its play effect (3 damage to an enemy character of your choice).
const bladeOf = c => (c.equipped || []).find(e => cardRule(e, "strike") && e.bladeRound !== S.round);
function canUseBlade(c) {
  const blade = bladeOf(c);
  return !!blade && S.phase === PHASE.BATTLE && !S.over && !S.pending && c.owner === S.active
    && validTargets(EFFECTS[blade.id], { card: blade, owner: ownerOf(c), spell: false }).length > 0;
}
function useBlade(uid) {
  if (!allowed("useBlade", uid)) return false;
  const f = findChar(uid);
  if (!f || !canUseBlade(f.c)) return false;
  const blade = bladeOf(f.c);
  blade.bladeRound = S.round;
  log(`${f.c.name} strikes with ${blade.name}.`);
  S.pending = { kind: "target", source: blade, owner: f.p.idx, spell: false, targetType: "char", intent: "harm" };
  return true;
}

// "rule: sacrifice <Kind>" (The Man Ape: Monkey, a tribe): after each of your Battle phases you may
// sacrifice another character of that kind you control to give it +1 to all stats for good and heal
// it fully.
function afterBattle(p) {
  for (const ape of p.field.chars.filter(c => cardRule(c, "sacrifice") && c.apeRound !== S.round)) {
    ape.apeRound = S.round;
    const faction = cardRule(ape, "sacrifice")[0];
    const monkeys = p.field.chars.filter(c => c !== ape && isKind(c, faction));
    if (!monkeys.length) continue;
    ask({
      kind: "choose", source: ape, owner: p.idx, title: ape.name,
      prompt: `Which ${faction} dies protecting ${ape.name}? It gets +1 to all stats and heals fully.`,
      cards: monkeys, pick: 1, options: [{ id: "sacrifice", label: "Protect the boss" }], resolve: "apeSacrifice", apeUid: ape.uid,
    });
  }
}
