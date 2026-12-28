// Computer opponent. It plays one action per call to aiStep(), so the UI can
// pause between actions and the human can follow what happened.
// It uses simulate() to try a move on a copy of the state before committing.
//
// How it thinks:
//   - evaluate() scores a position: its characters and health against the other side's.
//   - In Setup it plans the turn: it tries its best few plays, then the best few follow-ups
//     to each, and takes the first step of the line that ends in the best position. This is
//     how it finds two cheap cards that beat one expensive one, or a buff before an attack.
//   - In Battle it picks which characters attack (all at once), trying each idea against the way
//     it would block it itself. When attacked, it picks blockers the same way (aiChooseBlocks).
//   - Each faction has a style (AI_STYLES) that changes what it values.

// How each fracture's computer player likes to play is data/ai_styles.csv (DATA.aiStyles):
//   face   how much it values hurting the enemy player      board  its own characters
//   hand   cards kept in hand                               wild   how often it takes its
//                                                                  second-best idea instead
const AI_STYLES = DATA.aiStyles;
const AI_PLAIN = DATA.aiStyles.default || { face: 1, board: 1, hand: 0.5, wild: 0 };
// A champion (campaign only, see js/champions.js) adds its own tweaks on top of its faction's
// style, and some of them change as the match goes on.
function aiStyle(idx) {
  const p = S.players[idx];
  const base = AI_STYLES[p.faction] || AI_PLAIN;
  const ch = championOf(p);
  if (!ch) return base;
  const { late, hurt, ...own } = ch.ai;
  const st = { ...base, ...own };
  if (late && S.round >= late.round) Object.assign(st, late);
  if (hurt && p.health / p.maxHealth < hurt.below) Object.assign(st, hurt);
  return st;
}
// Setup planning: how many plays ahead it looks, and how many options it follows at each step.
const PLAN_DEPTH = 2, PLAN_WIDTH = 3;
const SHARD_CHIP = 1.2;   // what a point of damage on the big shard is worth to the computer
const SHARD_CLAIM = 6;
const MANA_WORTH = 9;     // what 1 more maximum mana is worth to the computer at 0 (less the more it has, nothing at 10)
const DANGER = 0.15;      // what each point of damage the other side could push past my blockers costs (a style can set "danger")    // what claiming it is worth beyond what shows on the board (the card drawn, a phase)

// A Milktooth is worth this much to the player it belongs to, and costs the one it stands with as much.
const PEST_WORTH = 2, NEST_WORTH = 3.5, STITCH_WORTH = 0.8;
const infestsEachTurn = a => !!CARD_FX[a.id]?.endTurn?.steps.some(s => s.name === "infest");   // The Weeping Nest
function charValue(c) {
  if (!c) return 0;
  if (isPest(c)) return -PEST_WORTH;
  const st = stats(c);
  return st.a * 1.4 + st.h + (isSwift(c) ? 1.5 : 0) + (c.manaCost || 0) * 0.8 + (c.skills || []).length + (c.stitched?.round === S.round && !c.hasAttacked ? c.stitched.extra * STITCH_WORTH : 0);
}

// What a player's maximum mana is worth: the first crystals matter most, and past 10 more hardly helps.
// It grows by itself every turn, so within a turn this only changes when a card grows or steals it.
const manaValue = p => { const m = Math.min(10, p.manaMax); return MANA_WORTH * m * (1 - (m - 1) / 20); };
const fieldValue = p => p.field.chars.reduce((n, c) => n + charValue(c), 0) + p.field.areas.reduce((n, a) => n + (infestsEachTurn(a) ? NEST_WORTH : 0), 0);

// Score a position from the point of view of player index me.
const DRAW_SCORE = -1e5;   // a draw (both players fall at once): better than losing, worse than playing on
function evaluate(me) {
  if (S.over) return S.winner == null ? DRAW_SCORE : S.winner === me ? 1e6 : -1e6;
  const mine = S.players[me], theirs = S.players[1 - me];
  const st = aiStyle(me);
  let score = fieldValue(mine) * st.board + mine.health * 1.2
    - fieldValue(theirs) - theirs.health * 1.2 * st.face
    + mine.hand.length * st.hand
    + manaValue(mine) - manaValue(theirs);
  // The big shard: damage dealt to it is a small step toward claiming it (see js/rules-shard.js), and claiming it is worth SHARD_CLAIM on top of what it changes on the board.
  if (S.shardFell) score += (S.shardChip[me] - S.shardChip[1 - me]) * SHARD_CHIP;   // kept after the break, so breaking it never looks like a loss
  if (S.shardBy != null) score += S.shardBy === me ? SHARD_CLAIM : -SHARD_CLAIM;
  // Danger: what the other side could push past my blockers on their next attack. Characters
  // that attacked this turn are tired and can't block, which is why holding some back matters.
  const threat = threatAgainst(me);
  if (threat >= mine.health) score -= 25;
  else score -= threat * (st.danger ?? DANGER);
  return score;
}

// How much damage the other player's characters could deal to player me on their next attack,
// if me blocks their biggest attackers with every character free to block (a Tower blocks two).
function threatAgainst(me) {
  const mine = S.players[me], theirs = S.players[1 - me];
  const hits = theirs.field.chars.filter(c => !skillNow(c, "Tower") && !isRunt(c)).map(c => stats(c).a).sort((x, y) => y - x);
  const walls = mine.field.chars.filter(canBlock).reduce((n, c) => n + blockLimit(c), 0);
  return hits.slice(walls).reduce((n, x) => n + x, 0);
}

// A target in the form chooseTarget() takes: a player as it is, a card by its uid.
const targetRef = t => (t.isPlayer ? t : { uid: t.uid });

// Best target for the pending target choice.
function aiPickTarget() {
  const pd = S.pending;
  const me = pd.owner;
  let best = null, bestScore = -Infinity;
  for (const t of pendingTargets(pd)) {
    const score = simulate(() => { chooseTarget(targetRef(t)); return evaluate(me); });
    if (score > bestScore) { bestScore = score; best = t; }
  }
  return best;
}

// How the computer answers each kind of "choose" window (see CHOICES in js/rules-play.js).
// Each entry returns [picks, option] for move("choose"). A kind without an entry takes the most
// expensive cards it may (aiPickByCost).
const AI_CHOICES = {
  // Soul Shepard and The Man Ape: try each answer on a copy of the game and take the best.
  shepard(pd, me) {
    const score = o => simulate(() => { resolveChoice([], o); return evaluate(me); });
    return [[], score("absorb") >= score("hand") + (aiStyle(me).gather || 0) ? "absorb" : "hand"];
  },
  apeSacrifice(pd, me) {
    let best = null, bestScore = simulate(() => { resolveChoice([], null); return evaluate(me); });
    for (const c of pd.cards) {
      const sc = simulate(() => { resolveChoice([c.uid], "sacrifice"); return evaluate(me); });
      if (sc > bestScore + (aiStyle(me).sac ?? 0.5)) { bestScore = sc; best = c.uid; }
    }
    return [best ? [best] : [], best ? "sacrifice" : null];
  },
  // A counter spell: use one only when stopping the card is worth more than the counter costs,
  // so a 4-mana counter is not spent on a 1-mana character.
  counter(pd, me) {
    const letIt = simulate(() => { resolveChoice([], null); return evaluate(me); });
    let best = null, bestGain = 0;
    for (const c of pd.cards) {
      const gain = simulate(() => { resolveChoice([c.uid], "counter"); return evaluate(me); }) - letIt - playCost(c, S.players[me]) * 1.2;
      if (gain > bestGain) { bestGain = gain; best = c.uid; }
    }
    return [best ? [best] : [], best ? "counter" : null];
  },
  messenger(pd) {
    const top = pd.cards[0];
    return [[], top && top.manaCost >= 3 ? "take" : "discard"];
  },
  // Peek: keep a card it can play soon on top; send one that costs far more than its mana down.
  peek(pd, me) {
    const p = S.players[me], top = pd.cards[0];
    return [[], top && top.manaCost <= p.manaMax + 2 ? "top" : "bottom"];
  },
  discardDraw: (pd, me) => aiPickByCost(pd, me, true),   // throw away the cheapest
  // Shard Sift: with fewer than 2 cards costing 2 or less, send back the most expensive cards costing
  // 5 or more, never its champion. Otherwise keep the hand.
  sift(pd, me) {
    const cheap = pd.cards.filter(c => c.manaCost <= 2).length;
    if (cheap >= 2) return [[], "sift"];
    const out = pd.cards.filter(c => c.manaCost >= 5 && c.rarity !== "Unknown").sort((a, b) => b.manaCost - a.manaCost);
    return [out.slice(0, pd.pick || 1).map(c => c.uid), "sift"];
  },
};

// Take the most expensive cards allowed (or the cheapest), and bring a card back to the field
// rather than the hand when that is offered and there is mana to spare.
function aiPickByCost(pd, me, cheapest) {
  const sorted = pd.cards.slice().sort((a, b) => b.manaCost - a.manaCost);
  if (cheapest) sorted.reverse();
  const picks = sorted.slice(0, pd.pick || 1).map(c => c.uid);
  const option = pd.options?.some(o => o.id === "field") && S.players[me].mana >= 2 ? "field" : "hand";
  return [picks, option];
}

function aiResolveChoice() {
  const pd = S.pending;
  const me = pd.owner;
  const [picks, option] = (AI_CHOICES[pd.resolve] || aiPickByCost)(pd, me);
  move("choose", picks, option);
}

// Do one setup action and answer any choice it raises, the way the computer would.
// Returns false if the action could not be done.
function aiDo(run) {
  if (!run()) return false;
  if (S.pending?.kind === "target") { const t = aiPickTarget(); if (!t) return false; move("target", targetRef(t)); }
  if (S.pending?.kind === "choose") aiResolveChoice();
  return true;
}

// All candidate setup actions, each scored by simulating it.
function aiSetupActions() {
  const me = S.active;
  const p = active();
  const base = evaluate(me);
  const actions = [];
  const tryAction = (label, run) => {
    const score = simulate(() => (aiDo(run) ? evaluate(me) : -Infinity));
    if (score > -Infinity) actions.push({ label, run, score });
  };

  for (const c of p.hand) {
    if (!canPlay(c, p)) continue;
    if (c.type === "Equipment") {
      for (const t of crewOf(p)) tryAction(`equip ${c.name}`, () => move("play", c.uid, { target: t }));
      if (!crewOf(p).length) tryAction(`place ${c.name}`, () => move("play", c.uid, { toField: true }));
    } else {
      tryAction(`play ${c.name}`, () => move("play", c.uid));
    }
  }
  const pest = p.field.chars.find(canSquash);
  if (pest) tryAction(`squash ${pest.name}`, () => move("squash", pest.uid));
  for (const a of p.field.areas) {
    if (canActivateArea(a, p)) tryAction(`activate ${a.name}`, () => move("area", a.uid));
  }
  for (const e of p.field.equips) {
    if (!canAttachFromField(e, p)) continue;
    for (const t of crewOf(p)) tryAction(`attach ${e.name}`, () => move("attach", e.uid, t.uid));
  }
  // Developing the board is worth something even when the position score barely moves.
  for (const a of actions) a.gain = a.score - base;
  return actions.filter(a => a.gain > 0.5).sort((x, y) => y.gain - x.gain);
}

// The best position reachable from here with up to depth more setup plays.
function aiPlanScore(me, depth) {
  let best = evaluate(me);
  if (depth <= 0 || S.over || S.pending) return best;
  for (const a of aiSetupActions().slice(0, PLAN_WIDTH)) {
    const score = simulate(() => (aiDo(a.run) ? aiPlanScore(me, depth - 1) : -Infinity));
    if (score > best) best = score;
  }
  return best;
}

// The computer's own random numbers, for its occasional surprise choice. They are kept apart from
// the match's random numbers (S.rng, which shuffle decks and so on), so the computer's thinking
// never changes a match's luck, and a recorded match replays the same without the computer.
let aiSeed = null, aiRng = 0;
function aiRand() {
  if (aiSeed !== S.seed) { aiSeed = S.seed; aiRng = (S.seed ^ 0x9e3779b9) >>> 0; }
  const r = randomStep(aiRng);
  aiRng = r.state;
  return r.value;
}

// The setup play to make now: the first step of the best line of plays, or null to stop.
function aiPlanSetup() {
  const me = S.active;
  const options = aiSetupActions().slice(0, PLAN_WIDTH + 1);
  if (!options.length) return null;
  for (const a of options) a.plan = simulate(() => (aiDo(a.run) ? aiPlanScore(me, (aiStyle(me).depth ?? PLAN_DEPTH) - 1) : -Infinity));
  options.sort((x, y) => y.plan - x.plan);
  // A wild player sometimes goes with its second idea.
  const wild = aiStyle(me).wild;
  if (wild && options.length > 1 && options[1].plan > evaluate(me) && aiRand() < wild) return options[1];
  return options[0];
}

// ---------------------------------------------------------------------------
// Attacking and blocking
// ---------------------------------------------------------------------------
// Blocking: the computer goes through the attackers, biggest first, and for each tries no
// block, each single blocker it still has free, and (when one blocker alone doesn't knock the
// attacker out) a second blocker alongside it. Each idea is tried on a copy of the game with the
// blocks chosen so far, and it keeps the one that leaves it best off. Leaving attackers
// unblocked when they would finish it scores as a loss, so it chump-blocks to stay alive.
function aiChooseBlocks() {
  const me = S.pending.owner, cb = S.combat;
  if (!cb) return [];
  const mine = S.players[me];
  const used = new Map();
  for (const x of cb.attackers) if (x.pull != null) used.set(x.pull, (used.get(x.pull) || 0) + 1);
  const free = () => mine.field.chars.filter(c => canBlock(c) && (used.get(c.uid) || 0) < blockLimit(c));
  const scoreOf = pairs => simulate(() => (chooseBlocks(pairs) ? evaluate(me) : -Infinity));
  const order = cb.attackers.map(x => findChar(x.uid)?.c).filter(Boolean).sort((x, y) => stats(y).a - stats(x).a);
  let pairs = [], best = scoreOf(pairs);
  for (const a of order) {
    let pick = null;
    for (const b of free()) {
      const sc = scoreOf([...pairs, [b.uid, a.uid]]);
      if (sc > best + 0.01) { best = sc; pick = [b]; }
    }
    if (pick) {
      // A second blocker, in either order: the attacker's blow goes to the first in line first.
      const one = pick[0];
      for (const b2 of free().filter(c => c !== one)) {
        for (const two of [[one, b2], [b2, one]]) {
          const sc = scoreOf([...pairs, ...two.map(b => [b.uid, a.uid])]);
          if (sc > best + 0.5) { best = sc; pick = two; }
        }
      }
    }
    for (const b of pick || []) { pairs.push([b.uid, a.uid]); used.set(b.uid, (used.get(b.uid) || 0) + 1); }
  }
  return pairs;
}

// How good an attack is for the attacker: declared on a copy of the game, blocked the way the
// computer would block it, every fight played out.
function aiAttackScore(me, attackers) {
  return simulate(() => {
    if (!declareAttack(attackers)) return -Infinity;
    if (S.pending?.kind === "block") chooseBlocks(aiChooseBlocks());
    for (let k = 0; k < 6 && S.pending && !S.over; k++) {   // choices the fights raised (IP Man, Soul Shepard)
      if (S.pending.kind === "target") { const t = aiPickTarget(); if (t) chooseTarget(targetRef(t)); else cancelPending(); }
      else if (S.pending.kind === "choose") { const pd = S.pending; const [picks, opt] = (AI_CHOICES[pd.resolve] || aiPickByCost)(pd, pd.owner); resolveChoice(picks, opt); }
      else break;
    }
    return evaluate(me);
  });
}

// The attack to make this turn: a list for move("declare"), or null to hold everyone back.
// It starts from nobody and keeps adding the attacker (and where it goes) that helps most, and
// also tries sending everyone at once, so an all-in attack that only works together is found.
function aiPlanAttack() {
  const me = S.active;
  const st = aiStyle(me);
  const p = active(), foe = opponent();
  const ready = p.field.chars.filter(canAttack);
  if (!ready.length) return null;
  const champ = championOf(p) ? p.field.chars.find(c => c.id === p.champion) : null;
  const need = list => (champ && list.some(x => x.uid === champ.uid) ? st.champMargin || 0 : 0);
  const score = list => (list.length ? aiAttackScore(me, list) - need(list) : evaluate(me));
  const base = evaluate(me);
  const ways = c => {
    const w = [{ uid: c.uid }];
    if (S.shard) w.push({ uid: c.uid, at: "shard" });
    if (skillNow(c, "Challenge")) for (const e of foe.field.chars.filter(canBePulled)) w.push({ uid: c.uid, pull: e.uid });
    return w;
  };
  let list = [], cur = base;
  for (;;) {
    let step = null, stepScore = cur;
    for (const c of ready) {
      if (list.some(x => x.uid === c.uid)) continue;
      for (const w of ways(c)) {
        const sc = score([...list, w]);
        if (sc > stepScore + 0.01) { stepScore = sc; step = w; }
      }
    }
    if (!step) break;
    list.push(step); cur = stepScore;
  }
  const all = ready.map(c => ({ uid: c.uid }));
  const allScore = score(all);
  if (allScore > cur) { list = all; cur = allScore; }
  if (S.shard) {
    const allShard = ready.map(c => ({ uid: c.uid, at: "shard" }));
    const sc = score(allShard);
    if (sc > cur) { list = allShard; cur = sc; }
  }
  return list.length && cur > base + (st.patience || 0) ? list : null;
}

// Kenshi's Blade: a free 3 damage once per Battle Phase. The best use of it, if it helps.
function aiBladeAction() {
  const me = S.active;
  const base = evaluate(me);
  let best = null, bestGain = 0.5;
  for (const a of active().field.chars) {
    if (!canUseBlade(a)) continue;
    for (const t of validTargets(EFFECTS[bladeOf(a).id], { card: bladeOf(a), owner: active(), spell: false })) {
      const gain = simulate(() => { useBlade(a.uid); chooseTarget({ uid: t.uid }); return evaluate(me); }) - base;
      if (gain > bestGain) { bestGain = gain; best = { blade: a.uid, target: t.uid }; }
    }
  }
  return best;
}

// Perform one AI action. Returns false when the AI has nothing more to do this turn.
// A choice can belong to the player whose turn it isn't (Soul Shepard, IP Man). The
// computer answers its own choices at any time, and waits while a person answers theirs.
function aiStep() { return aiDecide().run(); }

// Pay for an extra card? Asked when nothing in hand is worth playing, so the mana would be lost. Not when
// next turn's draw wouldn't fit in the hand, when the deck is nearly gone, or when the mana left would no
// longer pay for a counter spell it holds.
function aiPaysToDraw() {
  const p = active(), left = p.mana - RULES.payDrawCost;
  return canPayDraw(p) && p.hand.length < RULES.maxHand - 1 && p.deck.length > 5
    && !p.hand.some(c => counterKinds(c) && playCost(c, p) <= p.mana && playCost(c, p) > left);
}

// What the computer will do next, without doing it yet: { run, aim }. run() makes the move
// (and returns what aiStep returns); aim is { from, to } when the move points at something
// (an attack, or a target for a spell or ability), so the screen can show it aiming first.
// from is the uid of the card acting (or null); to is a uid, "shard", or { isPlayer, idx }.
function aiDecide() {
  const done = v => ({ run: () => v, aim: null });
  if (S.over) return done(false);
  if (S.pending && !S.players[S.pending.owner].isAI) return done(active().isAI);
  if (!S.pending && !active().isAI) return done(false);
  if (S.pending?.kind === "target") {
    const t = aiPickTarget(), src = S.pending.source;
    return { aim: t ? { from: src.uid, to: t.isPlayer ? { isPlayer: true, idx: t.idx } : t.uid } : null,
      run: () => { if (t) move("target", targetRef(t)); else move("cancel"); return true; } };
  }
  if (S.pending?.kind === "choose") return { aim: null, run: () => { aiResolveChoice(); return true; } };
  if (S.pending?.kind === "block") return { aim: null, run: () => { move("block", aiChooseBlocks()); return true; } };
  if (S.combat?.blocks && !S.pending) return { aim: null, run: () => { move("fight"); return true; } };   // the next fight of an attack

  if (S.phase === PHASE.DRAW) {
    if (!active().deck.length) return { aim: null, run: () => { move("deckOut"); return false; } };
    return { aim: null, run: () => { move("draw"); return true; } };
  }
  if (S.phase === PHASE.SETUP) {
    const best = aiPlanSetup();
    if (best) return { aim: null, run: () => { best.run(); return true; } };
    // Spend the one-time mana token only when the extra mana unlocks a good play.
    if (active().manaToken && simulate(() => useManaToken() && aiSetupActions().length > 0)) return { aim: null, run: () => { move("token"); return true; } };
    if (aiPaysToDraw()) return { aim: null, run: () => { move("payDraw"); return true; } };
    return { aim: null, run: () => { move("next"); return true; } };
  }
  if (S.phase === PHASE.BATTLE) {
    const foe = { isPlayer: true, idx: 1 - S.active };
    const blade = aiBladeAction();
    if (blade) return { aim: { from: blade.blade, to: blade.target, ability: true }, run: () => { move("blade", blade.blade); move("target", { uid: blade.target }); return true; } };
    const plan = attackedThisRound() ? null : aiPlanAttack();
    if (plan) {
      const x = plan[0];
      return { aim: { from: x.uid, to: x.at === "shard" ? "shard" : foe }, run: () => { move("declare", plan); return true; } };
    }
    return { aim: null, run: () => { move("next"); return true; } };
  }
  return { aim: null, run: () => { move("end"); return false; } };
}
