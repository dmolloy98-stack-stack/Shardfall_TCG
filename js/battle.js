// Shardfall battle on screen: picking attackers on your turn, and blockers when you are attacked.
// The rules are in js/rules-combat.js ("Combat: attack and block"). This file only holds the picks
// being made until they go to the rules as one move ("declare" or "block"), so the whole attack
// is one step for Undo, for recorded matches and (one day) for a friend's screen.
//   U.plan    [{ uid, at, pull }]        the attackers picked so far, in the order tapped
//   U.blocks  [[blockerUid, attackerUid]] the blocks picked so far (Challenge pulls are the rules')
//   U.selected  the character the next tap applies to: the attacker being aimed, or the blocker
//               being placed

// Is the person here being asked to block right now?
const humanBlocking = () => S && !S.over && !U.curtain && S.pending?.kind === "block" && isHere(S.players[S.pending.owner]);
// Is the person here picking attackers right now?
const humanPlanning = () => humanTurn() && S.phase === PHASE.BATTLE && !S.pending && !attackedThisRound();
const planOf = uid => U.plan.find(x => x.uid === uid);
const pulledBy = uid => (S.combat?.attackers || []).filter(x => x.pull === uid);

function resetBattlePicks() { U.plan = []; U.blocks = []; U.selected = null; }

// Called before each redraw: picks that no longer fit (the turn moved on, a character died) go.
function tidyBattlePicks() {
  if (!S) return;
  if (!humanPlanning()) U.plan = [];
  else U.plan = U.plan.filter(x => { const f = findChar(x.uid); return f && canAttack(f.c) && (x.at !== "shard" || S.shard); });
  if (!humanBlocking()) U.blocks = [];
  if (U.selected != null && !findChar(U.selected)) U.selected = null;
  if (U.selected != null && !U.armed && !humanPlanning() && !humanBlocking()) U.selected = null;
}

// ---------------------------------------------------------------------------
// Attacking
// ---------------------------------------------------------------------------
// A tap on one of your ready characters: in, then aimed (the next tap on the shard or, for a
// Challenge character, on an enemy applies to it), then out again.
function planTap(c) {
  const x = planOf(c.uid);
  if (!x) { U.plan.push({ uid: c.uid }); U.selected = c.uid; }
  else if (U.selected !== c.uid) U.selected = c.uid;
  else { U.plan = U.plan.filter(y => y !== x); U.selected = null; }
  render();
}
// The attacker being aimed, if it is in the plan.
const aimedPlan = () => (U.selected != null ? planOf(U.selected) : null);
// A tap on an enemy character while planning: a Challenge attacker pulls it in to block.
// Returns false when the tap means nothing here (it then shows the card).
function planPull(enemy) {
  const x = aimedPlan(), a = x && findChar(x.uid)?.c;
  if (!a || !skillNow(a, "Challenge") || !canBePulled(enemy)) return false;
  if (x.pull === enemy.uid) x.pull = null;
  else if (U.plan.filter(y => y.pull === enemy.uid).length >= blockLimit(enemy)) { banner(T("pull_full", { name: enemy.name })); return true; }
  else x.pull = enemy.uid;
  render();
  return true;
}
// A tap on the big shard while planning: the aimed attacker goes for the shard (tap again: the player).
function planShard() {
  const x = aimedPlan();
  if (!x || !S.shard) return false;
  x.at = x.at === "shard" ? null : "shard";
  render();
  return true;
}
// A drag from one of your ready characters, let go over the player, the shard or an enemy.
function planDrop(uid, where, enemyUid) {
  const f = findChar(uid);
  if (!f || !canAttack(f.c)) return;
  let x = planOf(uid);
  if (!x) { x = { uid }; U.plan.push(x); }
  U.selected = uid;
  if (where === "shard" && S.shard) x.at = "shard";
  else if (where === "char" && skillNow(f.c, "Challenge") && canBePulled(findChar(enemyUid).c)) x.pull = enemyUid;
  else x.at = null;
  render();
}
const cleanPlan = list => list.map(x => ({ uid: x.uid, ...(x.at === "shard" ? { at: "shard" } : {}), ...(x.pull != null ? { pull: x.pull } : {}) }));
// Send the attack: the picked attackers, or everyone ready at the player ("All attack").
function sendAttack(all) {
  const list = cleanPlan(all ? allReadyAttack() : U.plan);
  if (!list.length) return;
  resetBattlePicks();
  act(() => move("declare", list));
}

// ---------------------------------------------------------------------------
// Blocking
// ---------------------------------------------------------------------------
// Tap one of your characters, then the attacker it should block. A Tower can take two attackers.
// Tapping a placed blocker again takes it back. A Tower with one block placed and room for another
// stays picked; tapping it then just puts it down with its one block (the owner's phone playtest,
// 8 Dec 2026: tapping it to "pick it again" for the second attacker took the first block back).
function blockTap(c) {
  const me = S.pending.owner;
  if (c.owner === me) {
    if (pulledBy(c.uid).length && !(skillNow(c, "Tower") && pulledBy(c.uid).length < blockLimit(c))) { banner(T("block_pulled", { name: c.name })); return; }
    if (!canBlock(c) && !pulledBy(c.uid).length) { banner(T("block_tired", { name: c.name })); return; }
    const placed = U.blocks.filter(([b]) => b === c.uid).length;
    const room = blockLimit(c) - pulledBy(c.uid).length - placed;
    if (U.selected === c.uid && placed && room > 0) U.selected = null;
    else if (U.selected === c.uid && placed) { U.blocks = U.blocks.filter(([b]) => b !== c.uid); U.selected = null; }
    else U.selected = U.selected === c.uid ? null : c.uid;
    render();
    return;
  }
  const isAttacker = S.combat?.attackers.some(x => x.uid === c.uid);
  if (!isAttacker || U.selected == null) { showDetail(c, { field: true }); return; }
  const b = findChar(U.selected)?.c;
  if (!b) return;
  const mine = U.blocks.filter(([x]) => x === b.uid);
  if (mine.some(([, a]) => a === c.uid)) U.blocks = U.blocks.filter(([x, a]) => !(x === b.uid && a === c.uid));
  else {
    // A blocker already at its limit moves to the new attacker (a Tower drops its oldest).
    const room = blockLimit(b) - pulledBy(b.uid).length;
    if (mine.length >= room) { const drop = mine[0]; U.blocks = U.blocks.filter(p => p !== drop); }
    U.blocks.push([b.uid, c.uid]);
  }
  const left = blockLimit(b) - pulledBy(b.uid).length - U.blocks.filter(([x]) => x === b.uid).length;
  if (left <= 0) U.selected = null;
  else if (U.blocks.some(([x, a]) => x === b.uid && a === c.uid)) banner(T("block_one_more", { name: b.name }));
  render();
}
function sendBlocks() {
  if (!humanBlocking()) return;
  const pairs = U.blocks.map(p => p.slice());
  resetBattlePicks();
  act(() => move("block", pairs));
}
// Every block on the table right now: the ones picked and the Challenge pulls, or, while the
// attack is played out, the blocks that were sent.
const blocksShown = () => S.combat?.blocks ? S.combat.blocks : [...(S.combat?.attackers || []).filter(x => x.pull != null).map(x => [x.pull, x.uid]), ...U.blocks];

// ---------------------------------------------------------------------------
// Previews, played out on a copy of the game (like the fight badges in js/previews.js)
// ---------------------------------------------------------------------------
// What happens if the selected blocker also blocks attacker aUid: { aDies, tDies, dmg, ... } as
// previewBadge() reads it, seen from the blocker's side.
function blockPreview(aUid) {
  const bUid = U.selected;
  if (bUid == null) return null;
  const hpOf = uid => { const f = findChar(uid); return f ? Math.max(0, rawStats(f.c).h) : 0; };
  const h0 = hpOf(aUid), returns = reanimates(aUid);
  return previewRun(() => {
    if (!chooseBlocks([...U.blocks.filter(([b, a]) => !(b === bUid && a === aUid)), [bUid, aUid]])) return null;
    const me = S.players[1 - S.active];
    return { aDies: !findChar(bUid), tDies: !findChar(aUid), back: returns(), dmg: h0 - hpOf(aUid), first: false, theirs: false, lethal: S.over && S.winner === me.idx };
  });
}
// How much the person blocking will take with the blocks picked so far.
function incomingDamage() {
  const idx = S.pending.owner;
  return previewRun(() => { const h = S.players[idx].health; return chooseBlocks(U.blocks) ? h - S.players[idx].health : 0; }) || 0;
}
// The planned attack with nobody blocking, for the badge on the enemy's life crystal.
function planPreview() {
  const list = cleanPlan(U.plan);
  const h0 = opponent().health;
  return previewRun(() => {
    if (!declareAttack(list)) return null;
    if (S.pending?.kind === "block") chooseBlocks([]);
    return { dmg: h0 - opponent().health, aDies: false, lethal: S.over && S.winner === S.active };
  });
}
// The most the planned attack can deal to the player if nobody blocks.
const plannedFace = () => U.plan.filter(x => x.at !== "shard").reduce((n, x) => n + stats(findChar(x.uid).c).a, 0);

// ---------------------------------------------------------------------------
// What the board shows (js/board.js asks these while drawing)
// ---------------------------------------------------------------------------
// Extra classes and a small tag for a character on the table, during an attack or a block.
function battleMarks(c) {
  const cls = [];
  let tag = "";
  const name = uid => findChar(uid)?.c.name || "";
  const x = planOf(c.uid);
  if (x) {
    cls.push("attacking");
    tag = x.at === "shard" ? T("tag_to_shard") : x.pull != null ? T("tag_pulls", { name: name(x.pull) }) : T("tag_attacking");
  }
  const cx = S.combat?.attackers.find(y => y.uid === c.uid);
  if (cx) {
    cls.push("attacking");
    tag = cx.at === "shard" ? T("tag_to_shard") : T("tag_attacking");
    // An attacker that is being blocked says by whom, so both ends of a block are marked.
    const by = blocksShown().filter(([, a]) => a === c.uid).map(([b]) => name(b)).filter(Boolean);
    if (by.length) { cls.push("blocked"); tag = T("tag_blocked_by", { name: by.join(" + ") }); }
  }
  if (S.combat) {
    const mine = blocksShown().filter(([b]) => b === c.uid);
    if (mine.length) {
      cls.push("blocking");
      // With several blockers on one attacker, each shows its place in line: the attacker's blow
      // reaches them in that order (the order they were tapped; a Challenge pull is first).
      const place = ([, a]) => { const line = blocksShown().filter(([, x]) => x === a); return line.length > 1 ? line.findIndex(([b]) => b === c.uid) + 1 : 0; };
      tag = mine.map(pr => { const n = place(pr); return n ? T("tag_blocks_place", { name: name(pr[1]), place: T("place_" + Math.min(n, 5)) }) : T("tag_blocks", { name: name(pr[1]) }); }).join(" · ");
    }
    if (humanBlocking() && c.owner === S.pending.owner && !canBlock(c) && !mine.length) { cls.push("tired"); tag = T("tag_tired"); }
  } else if (c.tired && c.owner !== S.active) { cls.push("tired"); tag = T("tag_tired"); }
  if (U.plan.some(y => y.pull === c.uid)) { cls.push("pulled"); tag = T("tag_pulled"); }
  return { cls, tag };
}
// May this enemy character be tapped as the target of the current pick? (It glows red.)
function battleTargetable(c) {
  if (humanBlocking()) return U.selected != null && !!S.combat?.attackers.some(x => x.uid === c.uid);
  if (humanPlanning() && c.owner !== S.active) {
    const x = aimedPlan(), a = x && findChar(x.uid)?.c;
    return !!a && skillNow(a, "Challenge") && canBePulled(c);
  }
  return false;
}
// The badge above a glowing enemy: how the block or the pull ends.
function battleBadge(c) {
  if (humanBlocking()) return previewBadge(blockPreview(c.uid));
  const x = aimedPlan();
  return x ? previewBadge(fightPreview(x.uid, c.uid)) : "";
}
// The Battle buttons, in the bottom bar beside Pass turn (L.battleBtns): attacking, or blocking.
// Returns null when there is nothing to press; the middle band then says what is going on.
function battleBandHTML(me, them) {
  const B = L.battleBtns, at = (x, w) => `left:${x}px;top:${B.y}px;width:${w}px;height:${B.h}px`;
  if (humanBlocking()) {
    const n = incomingDamage();
    return `<button type="button" class="face-btn go block" data-act="blockdone" style="${at(B.x, B.w)}">${inkText("✓")} ${esc(T(U.blocks.length ? "block_done" : "block_none"))} · ${esc(n > 0 ? T("block_take", { n }) : T("block_safe"))}</button>`;
  }
  if (!humanPlanning()) return null;
  const readyN = me.field.chars.filter(canAttack).length;
  if (!readyN) return null;
  if (U.plan.length) {
    const n = U.plan.length, dmg = plannedFace();
    return `<button type="button" class="face-btn go" data-act="attackgo" style="${at(B.x, B.goW)}">${inkText(esc(T("attack_go", { n })))}${dmg ? ` · ${dmg}` : ""}</button>`
      + `<button type="button" class="face-btn clear" data-act="attackclear" style="${at(B.x + B.goW + 8, B.w - B.goW - 8)}">${esc(T("attack_clear"))}</button>`;
  }
  const lethal = lethalNow();
  return `<button type="button" class="face-btn all${lethal ? " lethal" : ""}" data-act="faceall" style="${at(B.x, B.w)}">${inkText(esc(T(lethal ? "attack_all_lethal" : "attack_all", { name: them.name, n: readyN })))}</button>`;
}

// ---------------------------------------------------------------------------
// Playing an attack out, one fight at a time
// ---------------------------------------------------------------------------
// Once blocks are chosen, each attacker's fight (or hit) is its own "fight" move, a beat apart, so
// each blow and its damage number can be seen before the next. Rechecked after every redraw, for
// both players and the tutorial; the computer waits (scheduleAI) until the attack is over.
const FIGHT_GAP = 950;   // ms between one fight and the next (a little more after a wind-up)
// On the pop-up table a run of attackers nobody blocks charges together, a moment apart, so a swarm
// feels like one. A champion's attack is its own moment. The fights are the same, in the same order.
const RUSH_GAP = 130;
function popRush() {
  const cb = S.combat, x = cb.attackers[cb.next], prev = cb.attackers[cb.next - 1];
  const joins = y => { const c = y && findCard(y.uid); return !!c && !isChampionCard(c) && !cb.blocks.some(([, au]) => au === y.uid); };
  return popAttacksOn() && cb.attackers.length > 2 && joins(x) && joins(prev);
}
function paceFights() {
  if (!S?.combat?.blocks || S.pending || S.over || U.fightTimer || U.screen !== "game" || U.curtain) return;   // two on one device: the fights wait until the attacker is back
  const first = S.combat.next === 0;
  const rush = !first && popRush();
  const wait = rush ? RUSH_GAP : Math.max(first ? 450 : FIGHT_GAP, (U.busyUntil || 0) - performance.now());
  const game = S;
  const ok = () => S === game && S.combat?.blocks && !S.pending && !S.over && !U.curtain;
  U.fightTimer = setTimeout(() => {
    U.fightTimer = null;
    if (!ok()) return;
    // A fight that matters gets a beat first: a standoff, or match point (js/suspense.js). A tap
    // skips it (U.beatSkip).
    const go = () => {
      clearTimeout(U.fightTimer); U.fightTimer = null; U.beatSkip = null;
      if (!ok()) return;
      if (rush) U.rushAt = performance.now();   // no wind-ups in a rush
      move("fight");
      afterAction();
    };
    const hold = fightBeat();
    if (hold > 0) { U.fightTimer = setTimeout(go, hold); U.beatSkip = go; }
    else go();
  }, wait);
}

// ---------------------------------------------------------------------------
// The Battle strip and the glowing edge
// ---------------------------------------------------------------------------
// During the Battle step the row of steps (Draw · Setup · Battle · End) turns into one strip that
// says what is happening: red while attacking, blue while you choose blockers. It sits where the
// steps were, so it never covers a card. Returns null outside Battle.
function battleStrip() {
  if (!S || S.over || U.curtain || S.phase !== PHASE.BATTLE) return null;
  const them = S.players[1 - S.active];
  let color = "red", head = T("strip_battle"), line;
  if (humanBlocking()) { color = "blue"; head = T("strip_block"); line = T("strip_choose_blockers"); }
  else if (S.combat) line = T("strip_fighting");
  else if (humanPlanning()) line = T("strip_choose_attackers");
  else if (humanTurn()) line = T("strip_attack_done");
  else line = T("strip_their_attack", { name: active().name });
  if (S.pending?.kind === "block" && !humanBlocking()) line = T("block_waiting", { name: thinkerName(them) });
  return { color, html: `<div class="battle-strip ${color}" role="status"><b>${inkText(esc(head))}</b><span>${esc(line)}</span></div>` };
}
