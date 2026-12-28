// Fight suspense (the owner's picks, 19 Dec 2026): the moments between choosing an attack and
// seeing what it did. Fights have no luck, so the suspense comes from the other player's choices
// and from how the blows land. All of it is looks and pacing; no rule changes here.
//   1. Block reveal: once blocks are chosen, the blockers step in one at a time; an attacker
//      nobody blocks says so.
//   2. Standoff: before a fight where a card dies, or the attack's biggest fight, the two sides pull
//      apart and hold a beat. When the blow lands, health counts down instead of jumping, and a
//      character left on 1 health teeters.
//   3. On the brink: in the Battle step, characters one blow from dying tremble and show cracks
//      (brinkOf, used by js/board.js); a player facing a big attack braces.
//   4. Match point: before the blow that wins the match, the table dims, the loser's health beats
//      like a heart and the pause is longest.
// The pauses are held by fightBeat(), which js/battle.js (paceFights) asks before each fight. A tap
// anywhere skips the pause. Heavy effects off shortens the pauses; reduced motion keeps them short
// and still.

const SUSPENSE = {
  revealStep: 260,   // ms between one blocker stepping in and the next
  standoff: 700,     // ms the two sides hold before a fight that matters
  matchPoint: 1400,  // ms before the blow that wins the match
  drainStep: 70,     // ms per point as health counts down
};
// How much of each pause to keep: shorter with Heavy effects off or reduced motion.
function beatScale() {
  if (REDUCED_MOTION) return 0.4;
  return document.documentElement.classList.contains("light-fx") ? 0.6 : 1;
}

// ---------------------------------------------------------------------------
// 1. Block reveal
// ---------------------------------------------------------------------------
function revealBlocks(d) {
  if (!S.stepFights || !S.combat?.attackers) return;
  const defender = S.players[d.player];
  if (!defender.field.chars.some(canBlock)) return;   // nobody could have blocked: nothing to reveal
  const step = Math.round(SUSPENSE.revealStep * beatScale());
  let i = 0;
  for (const x of S.combat.attackers) {
    const blockers = d.blocks.filter(([, au]) => au === x.uid).map(([bu]) => bu);
    const at = 200 + i++ * step;
    later(at, () => {
      if (blockers.length) {
        for (const bu of blockers) {
          flashCard(bu, "step-in");
          const p = charCenter(bu);
          floatText(p.x, p.y + 6, T("suspense_blocks"), "#8fd3ff", true);
        }
      } else {
        const p = charCenter(x.uid);
        floatText(p.x, p.y + 6, T("suspense_no_block"), "#ff9a6b", true);
      }
    });
  }
  fxBusy(200 + i * step + 250);   // the first fight waits for the reveal (paceFights)
}

// ---------------------------------------------------------------------------
// 2 and 4. The beat before a fight: standoff or match point
// ---------------------------------------------------------------------------
// What the next fight will do, worked out on a copy of the game (like the fight previews).
function nextFightOutcome() {
  const cb = S.combat, x = cb?.attackers[cb.next];
  if (!x || !findChar(x.uid)) return null;
  const blockers = cb.blocks.filter(([, au]) => au === x.uid).map(([bu]) => bu).filter(bu => findChar(bu));
  const uids = [x.uid, ...blockers];
  return previewRun(() => {
    fightStep();
    return { x, blockers, someoneDies: uids.some(u => !findChar(u)), kills: blockers.some(u => !findChar(u)), wins: S.over && S.winner === S.active };
  });
}
// The attacker with the most Attack, when several attack: its fight gets a standoff too.
function isBiggestFight(x) {
  const list = S.combat.attackers.map(y => findChar(y.uid)?.c).filter(Boolean);
  if (list.length < 2) return false;
  const top = Math.max(...list.map(c => stats(c).a));
  const biggest = list.filter(c => stats(c).a === top).pop();   // a tie: the later one
  return biggest.uid === x.uid;
}
// Called by paceFights (js/battle.js) just before a fight. Starts the beat's look and returns how
// long to hold before the fight (0: go straight on).
function fightBeat() {
  if (U.screen !== "game" || !S.combat?.blocks) return 0;
  const o = nextFightOutcome();
  U.nextFight = o && { uid: o.x.uid, kills: o.kills || o.wins };   // a champion's finishing blow gets its whole show (js/popup-attacks.js)
  if (!o) return 0;
  const k = beatScale();
  if (o.wins) { matchPoint(o, k); return Math.round(SUSPENSE.matchPoint * k); }
  if (o.blockers.length && (o.someoneDies || isBiggestFight(o.x))) { standoff(o, k); return Math.round(SUSPENSE.standoff * k); }
  return 0;
}
function standoff(o, k) {
  const a = charCenter(o.x.uid), b = charCenter(o.blockers[0]);
  for (const uid of [o.x.uid, ...o.blockers]) flashCard(uid, "standoff");
  if (!REDUCED_MOTION) {
    const ms = Math.round(SUSPENSE.standoff * k) + 300;
    fxDiv("heavy-focus standoff-focus", `--x:${(a.x + b.x) / 2}px;--y:${(a.y + b.y) / 2}px;animation-duration:${ms}ms`, ms);
  }
}
function matchPoint(o, k) {
  const loser = 1 - S.active;
  const ms = Math.round(SUSPENSE.matchPoint * k);
  callout(T("suspense_match_point"));
  if (!REDUCED_MOTION) fxDiv("match-point-dim", `animation-duration:${ms + 300}ms`, ms + 300);
  flashPlate(loser, "match-beat");
  if (o.blockers.length) for (const uid of [o.x.uid, ...o.blockers]) flashCard(uid, "standoff");
  else flashCard(o.x.uid, "standoff");
}
// Restart a CSS animation class on a player's health (the plate, or the phone's side panel).
function flashPlate(idx, cls) {
  for (const el of document.querySelectorAll(`.plate[data-player="${idx}"], .si-player[data-player="${idx}"]`)) {
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  }
}
// A tap skips the pause before a fight (paceFights sets U.beatSkip while one is held).
document.getElementById("stage").addEventListener("pointerdown", () => { if (U.beatSkip) U.beatSkip(); }, true);

// ---------------------------------------------------------------------------
// 2. Health that counts down, and the character that barely survives
// ---------------------------------------------------------------------------
// The damage a character has taken that hasn't landed on screen yet: until the blow lands, its
// card keeps showing the health it had (cardHTML in js/cards.js adds this back).
const DRAIN = new Map();   // uid -> [{ at, amount }]
function drainHold(uid) {
  const list = DRAIN.get(uid);
  if (!list) return 0;
  const now = performance.now();
  return list.reduce((n, x) => n + (x.at > now ? x.amount : 0), 0);
}
function drainBlow(uid, amount, wait) {
  const at = performance.now() + wait;
  if (!DRAIN.has(uid)) DRAIN.set(uid, []);
  DRAIN.get(uid).push({ at, amount });
  later(wait + 1, () => {
    const list = DRAIN.get(uid);
    if (list) { const left = list.filter(x => x.at > performance.now()); if (left.length) DRAIN.set(uid, left); else DRAIN.delete(uid); }
    if (U.screen !== "game") return;
    render();
    const f = findChar(uid);
    if (!f) return;   // it died: the card shatters (js/table-effects.js)
    const el = document.querySelector(`.field-card[data-uid="${uid}"] .stats .h`);
    const to = Math.max(0, rawStats(f.c).h) + drainHold(uid);
    if (el && amount > 1 && !REDUCED_MOTION) {
      const from = to + amount;
      for (let n = 1; n <= amount; n++) setTimeout(() => { if (el.isConnected) el.textContent = from - n; }, (n - 1) * SUSPENSE.drainStep);
      el.textContent = from;
    }
    if (el) { el.classList.remove("draining"); void el.offsetWidth; el.classList.add("draining"); }
    if (to === 1) {   // survived with one health left
      flashCard(uid, "teeter");
      const p = charCenter(uid);
      floatText(p.x, p.y - 64, T("suspense_barely"), "#ffd27a", true);
    }
  });
}

// ---------------------------------------------------------------------------
// 3. On the brink
// ---------------------------------------------------------------------------
// Is this character one blow from dying? Only in the Battle step: a character on the defending side
// that an attacker could kill, and, once blocks are chosen, anyone in a fight that could kill it.
// A hint, not a promise: it compares the blows with Health, ignoring Swift and the order of blows.
function brinkOf(c) {
  if (!S || S.over || S.phase !== PHASE.BATTLE) return false;
  const h = rawStats(c).h;
  if (h <= 0) return false;
  const hit = e => (e.owner === S.active ? stats(e).a : blowOf(e));   // a blocker hits back with blowOf (js/rules-combat.js)
  const cb = S.combat;
  if (cb?.blocks) {
    const mine = cb.attackers.some(x => x.uid === c.uid)
      ? cb.blocks.filter(([, au]) => au === c.uid).map(([bu]) => findChar(bu)?.c)
      : cb.blocks.filter(([bu]) => bu === c.uid).map(([, au]) => findChar(au)?.c);
    const foes = mine.filter(Boolean);
    return foes.length > 0 && foes.reduce((n, e) => n + hit(e), 0) >= h;
  }
  if (c.owner === S.active) return false;
  const attackers = cb ? cb.attackers.map(x => findChar(x.uid)?.c).filter(Boolean) : S.players[S.active].field.chars.filter(canAttack);
  return attackers.some(e => hit(e) >= h);
}
// Static cracks over a card on the brink (the tremble is CSS: .field-card.brink).
const BRINK_CRACKS = `<svg class="brink-cracks" viewBox="0 0 100 140" aria-hidden="true"><path d="M18 0 L30 22 L22 38 L36 58 M30 22 L46 28 M82 140 L70 112 L78 96 L62 80 M70 112 L54 118 M100 54 L84 62 L88 74"/></svg>`;

// ---------------------------------------------------------------------------
// The events these react to
// ---------------------------------------------------------------------------
onGameEvent((type, d) => {
  if (U.screen !== "game") return;
  if (type === "blocksChosen") revealBlocks(d);
  else if (type === "attackDeclared") {
    // A player facing a big attack braces: the attack could take a fifth of their health, or is a
    // big hit (5 or more) all together.
    const them = S.players[1 - d.player];
    const total = d.attackers.reduce((n, x) => n + (findChar(x.uid) ? stats(findChar(x.uid).c).a : 0), 0);
    if (total >= BIG_HIT || total >= them.health / 5) flashPlate(them.idx, "brace");
  } else if (type === "charDamage") {
    // When the blow lands: worked out once by js/table-effects.js (its listener runs first, as it
    // loads first), the same wait its damage number uses.
    const wait = U.blowWait?.uid === d.uid ? U.blowWait.wait : 0;
    if (findChar(d.uid) && d.amount > 0) drainBlow(d.uid, d.amount, wait);
  } else if (type === "newGame") DRAIN.clear();
});
