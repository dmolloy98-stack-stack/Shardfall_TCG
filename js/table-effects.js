// Effects on the table that the board itself draws: random event cards, deaths (each world
// dies its own way), hits, swift strikes and the other reactions to game events.
// Split out of js/ui.js; loaded just after it (GAME_SCRIPTS in js/data.js).

// ---------------------------------------------------------------------------
// Effects
// ---------------------------------------------------------------------------
function floatText(x, y, text, color, small) {
  fxDiv("float" + (small ? " small" : ""), `left:${x}px;top:${y}px;color:${color}`, 1250).innerHTML = inkText(esc(text));
}
// Random events (see js/rules-events.js): a small card in the middle of the table
// that says what is coming, how soon, and what it does. While it lasts (two rounds, one turn each)
// it says "This round and next", then "Last round". Off in normal play (js/rules-events.js).
// The random events are the small shard falls; the big one in round 8 shows here too when it is close.
function eventLine() {
  const e = S.event || S.upcoming;
  const bigIn = RULES.shardRound && !S.noShard && !S.shardFell ? RULES.shardRound - S.round : Infinity;
  if (bigIn <= RULES.eventWarn && (!e || e.round > RULES.shardRound)) {
    return { when: `${bigIn <= 1 ? "Next round" : `In ${bigIn} rounds`} · big shard fall`, name: "The big shard", desc: `${RULES.shardHealth} health. Break it to claim it`, now: false, big: true };
  }
  if (!e) {   // the big shard is broken: whose table it is now
    const p = !U.worldHold && tableOwner();
    return p ? { when: T("table_owner"), name: T("table_owner_name", { world: groupLabel(p.faction) }), desc: T("table_owner_desc", { name: p.name, n: RULES.shardWorldAttack }), table: DATA.factions[p.faction]?.color } : null;
  }
  const info = DATA.events[e.id];
  const left = S.event ? 0 : e.round - S.round;
  const rest = S.event ? S.event.round + RULES.eventLength - S.round : 0;   // rounds it still lasts, this one included
  const now = rest <= 1 ? "Last round" : rest === 2 ? "This round and next" : `${rest} more rounds`;
  const when = (S.event ? now : left <= 1 ? "Next round" : `In ${left} rounds`) + " · mini shard fall";
  return { when, name: info.name, desc: info.desc, now: !!S.event };
}
function eventPill() {
  const e = eventLine();
  if (!e) return "";
  return `<div class="event-pill${e.now ? " now" : ""}${e.big ? " big" : ""}${e.table ? " table" : ""}"${e.table ? ` style="--tc:${e.table}"` : ""} ${L.phone ? `role="button" tabindex="0" data-act="event"` : `role="status"`}><span class="event-when">${esc(e.when)}</span><b>${esc(e.name)}</b><span class="event-desc">${esc(e.desc)}</span></div>`;
}

// A phone's small card has no room for what the event does: tap it to read that.
function showEvent() {
  const e = eventLine();
  if (e) openModal(`<h2 id="modal-title">${esc(e.name)}</h2><p class="sub">${esc(e.when)}</p><p>${esc(e.desc)}.</p><div class="detail-actions" style="margin-top:16px"><button type="button" class="btn btn-small" data-close>Close</button></div>`);
}

function banner(text) {
  const b = $("#banner");
  b.hidden = false; b.textContent = text;
  // Long words shrink to stay on one line inside the box (it holds about 26 letters at full size).
  b.style.fontSize = text.length > 26 ? `${Math.max(22, Math.floor(40 * 26 / text.length))}px` : "";
  // The banner flashes and hides, which a screen reader can miss, so say it in a hidden live region too.
  const live = $("#sr-live"); if (live) live.textContent = text;
  b.style.animation = "none"; void b.offsetWidth; b.style.animation = "";
  clearTimeout(banner.t);
  banner.t = setTimeout(() => { b.hidden = true; }, 1500);
}

// A burst of little star sparkles at a point on the board.
function sparkle(x, y, n = 14) {
  if (REDUCED_MOTION) return;
  const kinds = ["white", "violet", "gold"];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + Math.random() * 0.5, r = 50 + Math.random() * 60;
    fxDiv("spark", `left:${x}px;top:${y}px;--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r}px;--s:${0.6 + Math.random() * 0.9};background-image:var(--art-spark-${kinds[k % 3]})`, 900);
  }
}

// A defeated character breaks into shards: copies of the card, each clipped to one
// wedge, fly apart and fade. Runs before the board redraws, while the card is still there.
function shatter(uid, delay = 0, group = null) {
  const src = document.querySelector(`.field-card[data-uid="${uid}"]`);
  if (!src || REDUCED_MOTION) return;
  if (delay) {
    // the board redraws without the card straight away; hold a copy until the blow lands
    const hold = document.createElement("div");
    hold.className = "shard-hold";
    hold.innerHTML = src.innerHTML;
    const vars = popVarsOf(src);
    hold.style.cssText = `left:${src.offsetLeft}px;top:${src.offsetTop}px;${vars}`;
    for (const k of ["big", "away", "crowd"]) if (src.classList.contains(k)) hold.classList.add(k);
    $("#fx-layer").appendChild(hold);
    const card = { offsetLeft: src.offsetLeft, offsetTop: src.offsetTop, innerHTML: src.innerHTML, vars, cls: hold.className.replace("shard-hold", "") };
    setTimeout(() => { hold.remove(); shatterFrom(card, group); }, delay);
    return;
  }
  shatterFrom(src, group);
}
// Each faction leaves the table its own way. Other cards shatter like crystal.
// How each world's characters leave the table: the Death column of data/factions.csv names one of
// these ("shatter", the default, breaks into crystal shards).
const DEATHS = { sink: sinkAway, pixel: pixelAway, tumble: tumbleAway, slash: slashAway };
function deathPiece(src, cls, style = "", ms = 1000) {
  const piece = fxDiv(cls, `left:${src.offsetLeft}px;top:${src.offsetTop}px;${style}`, ms);
  piece.innerHTML = src.innerHTML;
  return piece;
}
function sinkAway(src) {   // Undead: sinks back into the ground
  deathPiece(src, "death-sink", "", 1100);
}
function pixelAway(src) {  // Cyber: breaks up into pixels and glitches out
  const cols = 5, rows = 7, w = FIELD_W / cols, h = FIELD_H / rows;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const l = k * w, t = r * h;
    deathPiece(src, "death-pixel", `clip-path:inset(${t}px ${FIELD_W - l - w}px ${FIELD_H - t - h}px ${l}px);--dx:${(Math.random() - 0.5) * 70}px;--dy:${(Math.random() - 0.3) * 60}px;animation-delay:${(Math.random() * 0.35).toFixed(2)}s`, 1200);
  }
}
function tumbleAway(src) { // Wild: knocked off the table, tumbling
  const dir = Math.random() < 0.5 ? -1 : 1;
  deathPiece(src, "death-tumble", `--dx:${dir * 140}px;--r:${dir * 540}deg`, 1000);
}
function slashAway(src) {  // Mortal: cut in two by a clean strike
  deathPiece(src, "death-slash", `clip-path:polygon(0 0, 100% 0, 100% 35%, 0 70%);--dx:-18px;--dy:-26px;--r:-8deg`, 1000);
  deathPiece(src, "death-slash", `clip-path:polygon(0 70%, 100% 35%, 100% 100%, 0 100%);--dx:18px;--dy:34px;--r:8deg`, 1000);
  fxDiv("death-slash-line", `left:${src.offsetLeft - 10}px;top:${src.offsetTop + FIELD_H * 0.525}px`, 500);
}
function shatterFrom(src, group) {
  const death = DEATHS[DATA.factions[group]?.death];
  worldBits(src.offsetLeft + FIELD_W / 2, src.offsetTop + FIELD_H / 2, group, 7, 1.2);
  if (U.popup) { popDeath(src, group); return; }
  if (death) { death(src); return; }
  const x = src.offsetLeft, y = src.offsetTop, cx = FIELD_W / 2, cy = FIELD_H / 2;
  const ring = [[0, 0], [45, 0], [95, 0], [95, 50], [95, 95], [95, 135], [50, 135], [0, 135], [0, 85], [0, 40]].map(([x, y]) => [x * FIELD_W / 95, y * FIELD_H / 135]);
  ring.forEach((p, k) => {
    const q = ring[(k + 1) % ring.length];
    const mx = (p[0] + q[0]) / 2 - cx, my = (p[1] + q[1]) / 2 - cy;
    // one wedge of the card, from its center out to this stretch of the edge
    deathPiece(src, "shard-piece", `clip-path:polygon(${cx}px ${cy}px, ${p[0]}px ${p[1]}px, ${q[0]}px ${q[1]}px);--dx:${mx * 1.6 + (Math.random() - 0.5) * 30}px;--dy:${my * 1.4 + 30 + Math.random() * 40}px;--r:${(Math.random() - 0.5) * 120}deg`, 950);
  });
  sparkle(x + cx, y + cy, 10);
}

// The turn handover: a shard falls into the turn crystal, which then takes on the
// color of the player whose turn it is now.
// Your turn begins: your side of the table lights up and your hand gives a little wave.
function yourTurnMoment() {
  U.myTurnAt = performance.now();
  if (REDUCED_MOTION) return;
  fxDiv("my-turn-glow", "", 1500);
}
function turnHandover(player) {
  U.turnColor = 1 - player;
  const land = () => { U.turnColor = null; U.turnLandedAt = performance.now(); if (U.screen === "game") render(); };
  if (REDUCED_MOTION) { land(); return; }
  const el = document.createElement("div");
  el.className = "falling-shard";
  el.style.setProperty("--pc", PLAYER_COLORS[player]);
  el.innerHTML = crystalSVG("fall-crystal");
  $("#fx-layer").appendChild(el);
  const at = { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight };
  setTimeout(() => { el.remove(); land(); sparkle(at.x, at.y, 12); }, 650);
}
// The words that float up from a character. The rules send which one ({ uid, say: "evolve" }, with
// numbers like n when it has them); the words are "float_<say>" rows in data/ui_text.csv, and the
// colour, and the skill spotlighted with it, are here. A card's own "say" action sends its words
// and colour itself ({ uid, text, color }).
const FLOATS = {
  disabled: { color: "#c9c9c9" },
  drain: { color: "#ff8a6b" },
  evolve: { color: "#b98cff", skill: "Evolve" },
  transform: { color: "#6fe3ff", skill: "Transform" },
  levelUp: { color: "#ffd25e", skill: "Level Up" },
  levelDown: { color: "#c9c9c9" },
  infected: { color: "#8dff8d" },
  chestThump: { color: "#ffd27a" },
  plusAttack: { color: "#ffd27a" },
  bow: { color: "#ffd27a" },
  gainSwift: { color: "#9fe7ff" },
  pierce: { color: "#ff9a6b" },
  reanimate: { color: "#8dff8d", skill: "Reanimate" },
  redirect: { color: "#ffd27a" },
  bite: { color: "#ff7d8c", skill: "Drain" },
  squash: { color: "#9df2c6" },
  devour: { color: "#9df2c6" },
  mend: { color: "#8dff8d" },
  noReply: { color: "#9fe7ff", skill: "Swift", afterBlow: true },
  equip: { color: "#7fd6ff" },
  absorb: { color: "#8dff8d" },
  plusAll: { color: "#ffd25e" },
};
const REDUCED_MOTION = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SWIFT_GAP = 230;   // ms between a Swift blow and the reply

onGameEvent((type, d) => {
  const now = performance.now();
  // A blow lands when the attacker reaches its target, a moment after the lunge starts.
  const delay = now - U.lungeAt < 80 && !REDUCED_MOTION ? 190 + (U.lungeWind || 0) : 0;   // after the swoop (and any wind-up, js/fx.js)
  const word = popAttacksOn() ? delay : 0;   // a figure takes longer to arrive, so on the pop-up table the words wait for the blow too
  if (type === "log") {
    U.logAt.set(d.msg, now);
    if (U.logAt.size > 200) U.logAt.delete(U.logAt.keys().next().value);
    histLog(d.msg, now);
  } else if (type === "newGame") {
    resetMatchStats();
    U.hist = []; U.recentLog = [];
  } else if (type === "clash") {
    // A fight is about to resolve. With Swift, the first blow lands, then the reply a beat later.
    U.clash = { at: now, swift: d.swift, n: 0, uids: [d.attacker, d.target] };
  } else if (type === "charDamage") {
    const p = popHitSpot(d.uid) ?? charCenter(d.uid);   // an attacker out on the pop-up table is hit where it stands
    const f = findChar(d.uid);
    const overkill = f ? -rawStats(f.c).h : 0;
    if (f) countDamage(f.p.idx, d.amount);
    creditFight(d.uid, d.amount);
    const clash = U.clash && now - U.clash.at < 30 ? U.clash : null;
    const wait = delay + (clash?.swift != null && !REDUCED_MOTION ? clash.n++ * SWIFT_GAP : 0);
    U.blowWait = { uid: d.uid, wait };   // when this blow lands, for the health count-down (js/suspense.js)
    const tier = feelTier(d.amount), world = strikerWorld(d.uid);
    later(wait, () => {
      damageNumber(p.x + (Math.random() - 0.5) * 30, p.y, d.amount, overkill);
      impactAt(p.x, p.y, d.amount, world);
      U.hits.set(d.uid, performance.now());
      flashCard(d.uid, "hit");
      hitStop(clash ? clash.uids : [d.uid], tier.stop);
      addTrauma(tier.trauma);
      if (tier.callout) callout(tier.callout);
    });
  } else if (type === "protected") {
    const p = plateCenter(d.player);
    later(delay, () => { wardHit(d.player); floatText(p.x, p.y - 46, `PROTECTED ${d.from} → ${d.to}`, "#9fe7ff"); });
  } else if (type === "playerDamage") {
    const p = plateCenter(d.player);
    countDamage(d.player, d.amount);
    creditFight(null, d.amount);
    if (U.stats) U.stats.low[d.player] = Math.min(U.stats.low[d.player], S.players[d.player].health / S.players[d.player].maxHealth);
    const tier = feelTier(d.amount), world = strikerWorld(null);
    later(delay, () => {
      const at = lifeCenter(d.player);
      impactAt(at.x, at.y, d.amount, world);
      damageNumber(p.x + (Math.random() - 0.5) * 120, p.y - 10, d.amount, 0);
      crystalChips(d.player, 6 + Math.min(10, d.amount * 2));
      addTrauma(tier.trauma + 0.12);   // a hit to a player is felt a little more than one to a card
      if (d.amount >= BIG_HIT && sideOf(d.player) === "bottom") bigHit(d.player);
      if (tier.callout) callout(tier.callout);
    });
  } else if (type === "burn") {
    // a full hand: the card goes to the graveyard instead
    const p = plateCenter(d.player);
    floatText(p.x, p.y + (sideOf(d.player) === "top" ? 70 : -70), `Hand full: ${d.card.name} burns`, "#ff9a6b", true);
  } else if (type === "playerHeal") {
    const p = plateCenter(d.player);
    later(word, () => floatText(p.x, p.y - 10, `♥ +${d.amount}`, "#9df2a8"));
  } else if (type === "text") {
    const p = charCenter(d.uid);
    const f = d.say ? FLOATS[d.say] || {} : {};
    const text = d.say ? T("float_" + d.say, d) : d.text, color = d.say ? f.color : d.color;
    const wait = f.afterBlow ? delay + SWIFT_GAP : word;   // "» NO REPLY" (Swift won the fight untouched) shows once the blow has landed
    later(wait, () => { floatText(p.x, p.y - 40, text, color, true); if (f.skill) skillSpotlight(d.uid, f.skill); });
  } else if (type === "enter") {
    U.spawn.set(d.uid, { cost: Math.min(7, Math.max(1, d.cost)), t: now, faction: findChar(d.uid)?.c.group });
  } else if (type === "lunge") {
    const hf = findChar(d.uid);   // the turn history (histAdd)
    if (hf) histAdd({ kind: d.target === "shard" ? "shard" : "attack", id: hf.c.id, player: hf.p.idx }, now);
    // the attacker swoops most of the way to its target and springs back
    const from = charCenter(d.uid);
    const to = d.target === "shard" ? L.shard : d.target != null ? charCenter(d.target) : plateCenter(d.player);
    let wind = now - U.rushAt < 50 ? 0 : windUp(d.uid);   // a lone strong or boosted attacker winds up first
    const pop = popAttacksOn() ? popAttack(d, wind) : 0;   // on the pop-up table the figure goes, not the card
    if (pop) wind = pop - 190;   // everything the blow sets off waits 190 ms more than the wind-up (delay, above)
    else {
      U.lunges.set(d.uid, now);
      U.lungeVec.set(d.uid, { dx: (to.x - from.x) * 0.72, dy: (to.y - from.y) * 0.72, wind });
    }
    U.lungeAt = now; U.lungeWind = wind; U.lastAttacker = d.uid; U.lastTarget = typeof d.target === "number" ? d.target : null;
  } else if (type === "ability") {
    // an ability aimed at a card says so: a gold label on its target, and a banner when it hurts an
    // enemy character (Kenshi's Blade), so it never looks like an attack
    if (d.target != null) { const p = charCenter(d.target); later(word, () => floatText(p.x, p.y - 70, T("ability_label", { name: d.name }), "#ffd27a", true)); }
    if (d.harm) later(word, () => banner(T("ability_banner", { name: d.name })));
  } else if (type === "blocksChosen") {
    // several attackers swoop in one rush, without wind-ups
    if (d.attackers > 1) U.rushAt = now;
  } else if (type === "attackDeclared") {
    if (isHere(S.players[1 - d.player]) && !isHere(S.players[d.player]) && S.players[1 - d.player].field.chars.some(canBlock)) banner(T("banner_attacked", { name: S.players[d.player].name }));
  } else if (type === "draw") {
    U.drawn.set(d.uid, now);
  } else if (type === "champLevel") {
    levelUpMoment(d.player, d.id);   // the champion jumps in (js/moments.js)
  } else if (type === "shardFall") {
    U.shardFellAt = now;
    fxBusy(SHARD_DROP + 400);
    later(REDUCED_MOTION ? 0 : SHARD_DROP, shardLands);   // js/board-marks.js
  } else if (type === "shardHit") {
    const tier = feelTier(d.amount), world = strikerWorld(null);
    later(delay, () => {
      U.shardHitAt = performance.now();
      damageNumber(L.shard.x + (Math.random() - 0.5) * 30, L.shard.y - 20, d.amount, 0);
      impactAt(L.shard.x, L.shard.y, d.amount, world);
      addTrauma(tier.trauma);
      const el = document.querySelector(".shard-rock");
      if (el) { el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit"); }
    });
  } else if (type === "shardClaim") {
    U.worldHold = true;   // the table keeps its two worlds until the blow lands
    later(delay + 120, () => {
      addTrauma(0.95);
      for (let k = 0; k < 3; k++) sparkle(L.shard.x + (k - 1) * 30, L.shard.y + (k - 1) * 20, 22);
      impactAt(L.shard.x, L.shard.y, 14);
      worldTakesOver();   // js/board-marks.js
      later(REDUCED_MOTION ? 0 : 450, () => shardMoment(d));
    });
  } else if (type === "champPhase") {
    phaseMoment(d.player, d.phase);
  } else if (type === "manaToken") {
    floatText(L.mana[sideOf(d.player)].x, L.mana[sideOf(d.player)].y, "+1 MANA", "#ffd27a", true);
  } else if (type === "payDraw") {
    const at = L.phone ? L.mana[sideOf(d.player)] : pileAt(d.player, "deck");   // off the deck; on a phone, clear of the side panel
    floatText(at.x + 40, at.y, T("float_extra_card"), "#ffd27a", true);
  } else if (type === "homeShard") {
    U.homeShardGift = { player: d.player, name: DATA.homeShards[d.id].name, at: now };   // the turn banner says it, below
  } else if (type === "turn") {
    U.selected = null; U.armed = null;
    turnHandover(d.player);
    if (matchRule("curtain")) checkHandOver();   // the pass-the-device screen (js/board.js)
    else if (S.shard && now - (U.shardFellAt || 0) < 100) { /* the big shard falls: its landing says so */ }
    else if (S.event && S.event.round === S.round) banner(`Mini shard fall: ${DATA.events[S.event.id].name}`);
    else {
      const gift = U.homeShardGift, gave = gift && gift.player === d.player && now - gift.at < 100;
      const turn = isHere(active()) ? "Your turn" : `${active().name}'s turn`;
      banner(gave ? T("banner_home_shard", { turn, shard: gift.name }) : turn);
    }
    if (isHere(active()) && !matchRule("curtain")) yourTurnMoment();
  } else if (type === "play") {
    U.castCard = d.card; U.castAt = now;   // whose colours a blow it deals has (strikerWorld, js/fx.js)
    histAdd({ kind: d.card.type === "Spell" ? "cast" : "play", id: d.card.id, player: d.player }, now);   // the turn history
    if (U.stats) U.stats.played[d.player]++;
    if (d.card.manaCost >= SHOWCASE_COST && !REDUCED_MOTION) { setTimeout(() => showcase(d.card, d.player), 0); return; }
    // after the board redraws, sparkle where the card landed
    setTimeout(() => {
      const el = document.querySelector(`#board [data-uid="${d.card.uid}"]`);
      const side = sideOf(d.player);
      const at = el ? { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2 } : { x: L.midX, y: L[side].chars + FIELD_H / 2 };
      sparkle(at.x, at.y, d.card.type === "Spell" ? 22 : 14);
    }, 0);
  } else if (type === "countered") {
    banner(`${d.by.name}: ${d.card.name} is countered`);
    sparkle(L.mid.x, L.mid.y, 22);
  } else if (type === "death") {
    shatter(d.uid, delay, d.group);
    reactToDeath(d.uid, delay);
  } else if (type === "gameOver") {
    finale(d.winner);
  }
});
const recent = (map, uid, ms) => map.has(uid) && performance.now() - map.get(uid) < ms;
