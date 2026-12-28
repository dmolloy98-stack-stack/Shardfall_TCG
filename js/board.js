// Shardfall board: everything drawn on the table, from the layout helpers to the hand.
// Split out of js/ui.js; loaded just after it (GAME_SCRIPTS in js/data.js). render() is here; the
// machinery that keeps redraws fast (renderRegions, patchChildren) and the state U are in js/ui.js.

// ---------------------------------------------------------------------------
// Layout helpers
// ---------------------------------------------------------------------------
const sideOf = idx => (idx === viewIdx() ? "bottom" : "top");
// The person here may act now: it is their turn (seats: js/ui.js).
const humanTurn = () => S && !S.over && isHere(active()) && !U.curtain;
// A target choice the person here has to make, which can come up on the other player's turn (IP Man).
const humanTarget = () => S && !S.over && !U.curtain && S.pending?.kind === "target" && isHere(S.players[S.pending.owner]);
// Where cards and players sit (charX, handPos, plateCenter, ...): js/layout.js.

// Each player has a color; the turn crystal glows in the color of whoever's turn it is.
const PLAYER_COLORS = ["#4cc9f0", "#ff5d8f"];

// ---------------------------------------------------------------------------
// Board rendering
// ---------------------------------------------------------------------------
// Health is a life crystal: green from 75% up, orange down to 35%, then red and cracked.
const LIFE_TIERS = [{ min: 0.75, cls: "healthy" }, { min: 0.35, cls: "hurt" }, { min: 0, cls: "low" }];
// A player's health as a share of their maximum (0 to 1), and which of the tiers above it is in.
function lifeTier(p) {
  const ratio = Math.max(0, Math.min(1, p.health / p.maxHealth));
  return { ratio, cls: LIFE_TIERS.find(t => ratio >= t.min).cls };
}
// A champion's ability (data/champion_abilities.csv, js/rules-champions.js): its name,
// level and progress toward leveling up, shown under the player's name. Tap it for the details.
function champInfo(p) {
  const ch = p.champ;
  if (!ch) return null;
  const info = DATA.championAbilities[ch.id];
  const grows = !info.goal;   // no levels: Boss Phases (see champStatus in js/rules-champions.js)
  const st = champStatus(p);
  if (grows) return { info, ch, grows, progress: st.text, lit: st.lit, label: info.name };
  const n = champCount(p);
  // an ability with levels can also say what it is doing right now (Chest Thump: "4 vs 3 characters")
  const progress = (ch.level >= 2 ? "Leveled up" : `${Math.min(n, info.goal)}/${info.goal} ${info.counts.toLowerCase()}`) + (st.text ? ` · ${st.text}` : "");
  return { info, ch, n, grows, progress, lit: ch.level >= 2 || st.lit, label: `${info.name} · Lv ${ch.level}` };
}
function champLine(p) {
  const c = champInfo(p);
  return c ? `<button type="button" class="champ-line${c.lit ? " lv2" : ""}" data-act="champ" data-player="${p.idx}" title="${esc(c.info.now)}">${inkText("★")} ${esc(c.label)} · ${esc(c.progress)}</button>` : "";
}
function showChampion(p) {
  const c = champInfo(p);
  if (!c) return;
  const card = DATA.cardsById[c.ch.id];
  // the champion at home; once its ability has leveled up, it celebrates
  openModal(picWindow(stopArt(p.faction, c.ch.id, c.ch.level >= 2 ? "proud" : "next"), `<h2 id="modal-title">${esc(c.info.name)}</h2>
    <p class="sub">${esc(p.name)}'s champion ability · ${esc(card.name)}${c.grows ? "" : ` · Level ${c.ch.level} of 2`}</p>
    <p><b>Now:</b> ${esc(c.info.now)}</p>
    ${c.grows ? "" : `<p><b>Levels up when:</b> ${esc(c.info.when)}</p><p><b>Then:</b> ${esc(c.info.then)}</p>
    <p><b>Progress:</b> ${c.ch.level >= 2 ? "Leveled up" : esc(c.progress)}</p>`}
    ${c.grows ? `<p><b>Right now:</b> ${esc(c.progress)}</p>` : ""}
    <p class="sub">It works from turn one, even before ${esc(card.name)} is drawn.</p>
    <div class="detail-actions" style="margin-top:16px"><button type="button" class="btn btn-small" data-close>Close</button></div>`));
}

// Protected: shown on the player's plate while they take half damage.
function protLine(p) {
  if (!isProtected(p)) return "";
  const why = RULES.protectAt > 0 && p.field.chars.length >= RULES.protectAt ? `${RULES.protectAt} or more characters` : "a Protected character";
  return `<span class="prot-line" title="${esc(p.name)} has ${why}: damage to them is halved, rounded up. Pierce ignores it.">${skillIconHTML(DATA.skills.Protected)} Protected · half damage</span>`;
}

// The health bar beside a player's name. js/motion.js shows the part just lost as a white
// chunk that drains away a moment later.
function hpBarHTML(p) {
  const { ratio, cls } = lifeTier(p);
  return `<span class="hpbar ${cls}" data-player="${p.idx}" style="--hp:${ratio.toFixed(3)};--chunk:${ratio.toFixed(3)}" aria-hidden="true"><i class="chunk"></i><i class="fill"></i></span>`;
}
// A big hit (BIG_HIT damage or more at once) to the player at the bottom: the screen's edges
// flash red and their life crystal cracks a little more for a moment.
const BIG_HIT = 5;
const crackFlash = idx => performance.now() - (U.crackAt[idx] || 0) < 900;
function bigHit(idx) {
  U.crackAt[idx] = performance.now();
  const el = document.createElement("div");
  el.className = "edge-flash";
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 750);
  if (U.screen === "game") render();
  later(950, () => { if (U.screen === "game") render(); });
}
function plateHTML(p, side) {
  const { ratio, cls: tier } = lifeTier(p);
  const cracks = Math.min(4, (tier !== "low" ? 0 : ratio >= 0.15 ? 2 : 4) + (crackFlash(p.idx) ? 2 : 0));
  const pd = S.pending;
  const targetable = humanTarget() && pd.targetType === "charOrPlayer" && isValidTarget({ isPlayer: true, idx: p.idx });
  const attackable = side === "top" && humanPlanning() && U.plan.some(x => x.at !== "shard");
  const y = side === "top" ? 3 : 937;
  const thinking = !isHere(p) && S.active === p.idx && !S.over && !U.ended;   // the computer (or a friend far away) is taking its turn
  return `<div class="plate${crackFlash(p.idx) ? " crack-flash" : ""}${thinking ? " thinking" : ""}${targetable ? " targetable" : ""}${attackable ? " attackable" : ""}${tier === "low" ? " danger" : ""}${tier === "low" && ratio < 0.15 ? " critical" : ""}" data-act="plate" data-player="${p.idx}" style="left:530px;top:${y}px;width:380px;--pc:${PLAYER_COLORS[p.idx]}" aria-label="${esc(p.name)}: ${p.health} of ${p.maxHealth} health">
    <div class="life">${crystalSVG("life-crystal " + tier, cracks)}${wardHTML(p)}<b>${Math.max(0, p.health)}</b></div>
    <div class="who"><span class="name">${esc(p.name)}${hpBarHTML(p)}${thinking ? `<i class="thinking-dots" role="img" aria-label="thinking"><b></b><b></b><b></b></i>` : ""}</span><em>${esc(p.deckLabel ?? p.faction + " deck")} · ${Math.max(0, p.health)} / ${p.maxHealth} health</em>${champLine(p)}${protLine(p)}</div>
    ${attackable ? previewBadge(planPreview(), true) : targetable ? targetBadge(targetPreview({ isPlayer: true, idx: p.idx })) : ""}
  </div>`;
}

function fieldHTML(p, side) {
  const y = L[side];
  const n = p.field.chars.length;
  const pd = S.pending;
  const human = humanTurn();
  const humanPending = humanTarget();
  let h = "";

  // deck and graveyard
  const fc = DATA.factions[p.faction]?.color || "#888";
  h += `<div class="pile deck" data-act="deck" data-player="${p.idx}" style="left:${L.deckX}px;top:${y.backline}px;--fc:${fc}"><span>DECK<b>${p.deck.length}</b></span></div>`;
  h += `<div class="pile grave" data-act="grave" data-player="${p.idx}" style="left:${L.graveX}px;top:${y.backline}px"><span>GRAVE<b>${Math.max(0, p.grave.length - (MOTION.flying[p.idx] || 0))}</b></span></div>`;

  // support row: areas and stored equipment together, in the order they were placed
  const support = [...p.field.areas, ...p.field.equips].sort((a, b) => (a.placed ?? 0) - (b.placed ?? 0));
  const slots = L.phone ? Math.min(support.length + 1, RULES.maxBackline) : RULES.maxBackline;   // a phone shows only the next free place, and only while you drag a card there
  for (let i = 0; i < slots; i++) {
    const c = support[i];
    const x = backX(i, c ? support.length : support.length + 1);
    if (!c) { h += `<div class="slot" data-side="${side}" style="left:${x}px;top:${y.backline}px"></div>`; continue; }
    if (c.type === "Area") {
      const tgt = humanPending && pd.kind === "target" && pd.targetType === "area";
      const usable = human && p === active() && canActivateArea(c, p);
      h += `<div class="small-card${tgt ? " targetable" : ""}${usable ? " activatable" : ""}" data-act="area" data-uid="${c.uid}" style="left:${x}px;top:${y.backline}px">${cardHTML(c)}${eotBadge(c, p.idx)}</div>`;
    } else {
      const armed = U.armed?.uid === c.uid;
      h += `<div class="small-card${armed ? " armed" : ""}" data-act="equip" data-uid="${c.uid}" data-player="${p.idx}" style="left:${x}px;top:${y.backline}px">${cardHTML(c)}${side === "bottom" ? `<div class="attach-cost">${L.phone ? "" : "Attach: "}${equipCost(c, p, null, true)} mana</div>` : ""}</div>`;
    }
  }
  h += `<div class="zone-label back-label" style="left:${L.backX - 22}px;top:${y.backline}px;height:${BACK_H}px" title="Areas and equipment">${esc(BACKLINE())}</div>`;
  h += `<div class="zone-label front-label" style="left:${L.deckX}px;top:${y.chars + FIELD_H / 2 - 8}px">${esc(DATA.text("zone_frontline", "Frontline"))} ›</div>`;

  // characters
  const blocking = humanBlocking();
  p.field.chars.forEach((c, i) => {
    const cls = ["field-card"];
    if (side === "bottom" && human && canAttack(c)) cls.push("ready");
    if (side === "bottom" && blocking && canBlock(c) && c.owner === pd.owner) cls.push("ready");
    const marks = battleMarks(c);
    cls.push(...marks.cls);
    // Dimmed once its attack is over. Not while the attack is being blocked: the defender taps these
    // cards, and the dim, with the red pulse on top, flashed the whole row dark and bright on every
    // tap (the owner's phone playtest, 8 Dec 2026).
    if (c.hasAttacked && c.owner === S.active && S.phase === PHASE.BATTLE && !S.combat?.attackers.some(x => x.uid === c.uid)) cls.push("spent");
    if (isPest(c)) cls.push("pest");   // a Milktooth stands here, but it is the other player's
    if (U.selected === c.uid) cls.push("selected");
    if (U.finalHero === c.uid) cls.push("final-hero");
    if (humanPending && pd.kind === "target" && pd.targetType !== "area" && isValidTarget({ uid: c.uid })) cls.push("targetable");
    if (U.armed && side === "bottom" && human && !isPest(c)) cls.push("targetable");
    const attackable = side === "top" && battleTargetable(c);
    if (attackable) cls.push("attackable");
    if (recent(U.hits, c.uid, 450)) cls.push("hit");
    const brink = brinkOf(c);   // one blow from dying (js/suspense.js)
    if (brink) cls.push("brink");
    let vars = `--d:${((c.uid * 0.37) % 3).toFixed(2)}s`;
    const spot = charSpot(i, p.field.chars, side), pop = popLook(c, n, spot);   // pop: null on the flat table
    if (pop) { cls.push(...pop.cls); vars += popVars(spot); }
    const lv = U.lungeVec.get(c.uid);
    if (recent(U.lunges, c.uid, 450 + (lv?.wind || 0))) {
      const v = lv || { dx: 0, dy: side === "bottom" ? -34 : 34 };
      const e = performance.now() - U.lunges.get(c.uid);   // a redraw mid-swoop carries on where it was
      cls.push("lunge");
      if (v.wind) cls.push("winding");
      vars += `;--dx:${v.dx.toFixed(0)}px;--dy:${v.dy.toFixed(0)}px;--wind:${v.wind || 0}ms;--e:${(-e).toFixed(0)}ms;--e2:${((v.wind || 0) - e).toFixed(0)}ms`;
    }
    const sp = U.spawn.get(c.uid);
    const age = sp ? performance.now() - sp.t : -1;   // a card still flying in lands first (js/motion.js)
    if (sp && age >= 0 && age < 1000) cls.push(spawnClass(sp));
    if ((U.arriving.get(c.uid) ?? 0) > performance.now()) cls.push("arriving");
    const tgt = humanPending && pd.kind === "target" && pd.targetType !== "area" && isValidTarget({ uid: c.uid });
    const preview = attackable ? battleBadge(c) : tgt ? targetBadge(targetPreview({ uid: c.uid })) : "";
    const tag = marks.tag && !preview ? `<div class="battle-tag">${esc(marks.tag)}</div>` : "";
    // Screen readers: the state the table shows by glow and dimming, said in words (hidden on screen).
    const said = c.tired ? "sr_tired" : cls.includes("ready") ? (blocking ? "sr_can_block" : "sr_ready") : "";
    const state = said ? `<span class="sr-only">${esc(T(said))}</span>` : "";
    const blade = side === "bottom" && human && canUseBlade(c) ? bladeButton(c) : side === "bottom" && human && canSquash(c) ? squashButton(c) : "";
    h += `<div class="${cls.join(" ")}" data-act="char" data-uid="${c.uid}" data-side="${side}" style="left:${spot.x}px;top:${spot.y}px;${vars}">${cardHTML(c, { field: true, pop: pop?.card })}${pop?.html ?? ""}${state}${hasSkill(c, "Protected") ? runeRingHTML(recent(U.hits, c.uid, 450)) : ""}${brink ? BRINK_CRACKS : ""}${eotBadge(c, p.idx)}${preview}${tag}${blade}</div>`;
  });
  return h;
}

// Mana is a row of 10 crystals for both players: lit ones can be spent this turn, dark ones
// are spent, and faint outlines are crystals not earned yet. Past 10 the numbers carry on.
const MANA_SHOWN = 10;
function manaHTML(p, side) {
  const top = side === "bottom" ? 945 : 13;
  const earned = Math.min(MANA_SHOWN, Math.max(p.manaMax, p.mana));
  const lit = Math.min(earned, p.mana);
  // crystals just spent flare and go dark, so you see what a play cost
  const prev = U.manaSeen[p.idx];
  if (prev && p.mana < prev.mana && prev.round === S.round) U.manaSpent[p.idx] = { from: Math.min(MANA_SHOWN, prev.mana), to: lit, at: performance.now() };
  U.manaSeen[p.idx] = { mana: p.mana, round: S.round };
  const spent = U.manaSpent[p.idx] && performance.now() - U.manaSpent[p.idx].at < 500 ? U.manaSpent[p.idx] : null;
  const crystals = Array.from({ length: MANA_SHOWN }, (_, i) => crystalSVG(i < lit ? "mana-crystal lit" : i < earned ? "mana-crystal" + (spent && i >= spent.to && i < spent.from ? " spend" : "") : "mana-crystal locked")).join("");
  let token = "";
  if (p.manaToken) {
    const usable = humanTurn() && p === active() && !S.pending;
    token = `<button type="button" class="mana-token" data-act="token" ${usable ? "" : "disabled"} title="One-time bonus for going second: tap to gain +1 mana this turn" aria-label="Use bonus mana token, plus 1 mana this turn">+1</button>`;
  }
  // a home shard that isn't the default is named by the mana, so both players know what to expect
  const shard = homeShardOf(p), special = shard.id !== DATA.homeShardOrder[0];
  return `<div class="mana" data-player="${p.idx}" style="left:140px;top:${top}px" aria-label="${p.mana} of ${p.manaMax} mana${special ? `, ${esc(shard.name)}` : ""}"${special ? ` title="${esc(shard.name)}: ${esc(shard.desc)}"` : ""}><div class="mana-row">${crystals}</div><div class="mana-num"><span><b>${p.mana}</b> / ${p.manaMax}</span><small>${special ? esc(shard.name) : "MANA"}</small></div>${token}</div>`;
}

// Board skins change only how the table looks, never the layout or the rules.
// Two Worlds is the main board; the others can be picked in Settings.
const SKINS = [
  { id: "worlds", name: "Two Worlds", desc: "Each half is that champion's home, with light coming through the crack between them" },
  { id: "crystal", name: "Shattered Crystal", desc: "Slabs of night crystal, light leaking up through the cracks" },
  { id: "glass", name: "Stained Glass", desc: "A broken window of jewel glass, put back together with lead" },
  { id: "altar", name: "Crystal Altar", desc: "A stone floor with a ring of light, candles and a shard on its stand" },
  { id: "battlefield", name: "Shattered Battlefield", desc: "Two floating islands, each the land of its deck's world" },
  { id: "warmap", name: "War Map", desc: "Ink on old paper: hills, woods, a river and the road to the enemy" },
];
function setSkin(id) {
  if (!SKINS.some(k => k.id === id)) return;
  U.skin = id;
  PREFS.set("board", id);
  PREFS.set("looks", 4);   // see startSkin() in js/ui.js
}
// The picture behind each half: on Two Worlds the home of its champion (js/art-boards.js), on the other
// boards that board's own (js/art-skins.js). It is set on the stage, not in the board's HTML, and only
// when it changes, so redraws never repaint it.
// Once the big shard is broken, its breaker's world has both halves (js/rules-shard.js).
const landOf = p => (U.worldHold ? null : tableOwner()) || p;
function setLands(them, me) {
  them = landOf(them); me = landOf(me);
  const st = $("#stage"), home = (p, near) => (U.skin === "worlds" ? boardLand(p.champ?.id || p.champion, p.faction, near) : skinLand(U.skin, p.faction, near));
  const now = { "--land-top": home(them, false), "--land-bottom": home(me, true), "--fc-top": DATA.factions[them.faction]?.color || "#9cc2ff", "--fc-bottom": DATA.factions[me.faction]?.color || "#9cc2ff" };
  if (performance.now() - U.worldAt < 60 && st.__lands) st.__was = st.__lands;   // the shard was just broken: the worlds that are leaving
  for (const [k, v] of Object.entries(now)) if (st.__lands?.[k] !== v) st.style.setProperty(k, v);
  st.__lands = now;
}
// The two halves. While a world takes over (worldTakesOver, js/board-marks.js) the old ones lie underneath.
function sidesHTML(them, me) {
  const one = (p, side, more = "") => `<div class="side ${side}" data-faction="${esc(p.faction)}" style="${esc(sideStyle(p) + more)}"></div>`;
  const now = one(landOf(them), "top") + one(landOf(me), "bottom"), age = performance.now() - U.worldAt, was = $("#stage").__was;
  if (!was || age > WORLD_SWEEP || REDUCED_MOTION) return now;
  return one(them, "top", `;--land-top:${was["--land-top"]}`) + one(me, "bottom", `;--land-bottom:${was["--land-bottom"]}`)
    + `<div class="world-sweep" style="--sx:${L.shard.x}px;--sy:${L.shard.y}px;--age:-${age.toFixed(0)}ms">${now}</div>`;
}
function skinButtons(attr) {
  return SKINS.map(k => `<button type="button" class="skin-tile" ${attr}="${k.id}" aria-pressed="${k.id === U.skin}"><span class="skin-preview" style="background-image:${esc(k.id === "worlds" ? boardLand("the_simplistic", "Simple", true) : skinLand(k.id, "Undead", true))}"></span><strong>${esc(k.name)}</strong><span>${esc(k.desc)}</span></button>`).join("");
}

// ---------------------------------------------------------------------------
// Two players on one device (matchRule "curtain"): the device is passed whenever the player who must
// act now (the one answering a question, such as choosing blockers, else the one whose turn it is)
// isn't the one holding it (U.seat). The pass-the-device screen hides both hands until they tap
// (the owner's choice, 29 Nov 2026: before and after blocking, as well as between turns).
// ---------------------------------------------------------------------------
function checkHandOver() {
  if (!S || !matchRule("curtain")) return;
  if (S.over) U.curtain = false;   // the end screen shows instead
  else if (decider() !== U.seat) U.curtain = true;
}
// Why the device is being passed: "block" (you are attacked), "question" (a choice to make on the
// other player's turn), "back" (back to your own turn) or "turn" (your turn starts).
function curtainKind() {
  if (S.pending?.kind === "block") return "block";
  if (decider() !== S.active) return "question";
  return U.turnTaken === S.round ? "back" : "turn";
}
// The person tapped "ready" on the pass-the-device screen: they hold the device now.
function takeDevice() {
  const kind = curtainKind();
  U.curtain = false;
  U.seat = decider();
  if (U.seat === S.active) U.turnTaken = S.round;
  if (kind === "turn") yourTurnMoment();
  return kind;
}
function curtainHTML() {
  const who = S.players[decider()], kind = curtainKind();
  const line = kind === "block" ? T("curtain_block", { name: active().name })
    : kind === "question" ? T("curtain_question", { name: active().name })
    : kind === "back" ? T("curtain_back")
    : T("curtain_round", { deck: who.deckLabel ?? who.faction + " deck", round: S.round });
  const ev = kind === "turn" ? eventLine() : null;
  const go = kind === "block" ? T("curtain_block_go") : kind === "question" ? T("curtain_question_go") : kind === "back" ? T("curtain_back_go") : T("curtain_start");
  return `<div class="curtain"><div class="curtain-pic" aria-hidden="true">${figureHTML(leaderOf(who))}</div><p>${esc(T("curtain_pass"))}</p><h2>${esc(who.name)}</h2><p>${esc(line)}</p>${ev ? `<p>${esc(ev.when)}: ${esc(ev.name)}. ${esc(ev.desc)}</p>` : ""}<button type="button" class="btn btn-primary" data-act="curtain">${esc(go)}</button></div>`;
}

function render() {
  if (!S) return;
  checkHandOver();
  tidyBattlePicks();   // js/battle.js
  for (const k of SKINS) $("#stage").classList.toggle("skin-" + k.id, k.id === U.skin);
  $("#stage").classList.toggle("tense", isTense());
  $("#stage").classList.toggle("popup", U.popup);   // the pop-up table (js/popup.js)
  const me = S.players[viewIdx()], them = S.players[1 - viewIdx()];
  const human = humanTurn();
  setLands(them, me);
  // The scenery behind the table; each board skin styles these pieces its own way.
  let h = `<div class="scene"><i></i><i></i><i></i><i></i><i></i><i></i></div>
    ${sidesHTML(them, me)}
    <div class="rift"></div>${scarHTML()}${shardGroundHTML()}`;
  for (const side of ["top", "bottom"]) {
    h += `<div class="lane back" data-side="${side}" style="left:${L.backX - 26}px;top:${L[side].backline - 6}px;width:${RULES.maxBackline * L.slot + 26}px;height:${BACK_H + 12}px"></div>`;
    h += `<div class="lane front" data-side="${side}" style="left:${L.midX - L.frontW / 2 - 12}px;top:${L[side].chars - 8}px;width:${L.frontW + 24}px;height:${FIELD_H + 16}px"></div>`;
  }
  h += popSceneryHTML(them, "top") + popSceneryHTML(me, "bottom");   // the pop-up table's standing scenery
  h += `<div class="bar top"></div><div class="bar bottom"></div>`;
  h += `<button type="button" class="btn stage-btn" data-act="menu" style="${boxStyle(L.menuBtn)}" aria-label="Game menu">☰ Menu</button>`;
  h += RG("players") + plateHTML(them, "top") + plateHTML(me, "bottom");

  // opponent hand, face down
  const oh = them.hand.map(() => `<div class="card back"></div>`).join("");
  h += `<div class="opp-hand" style="${boxStyle(L.oppHand)}" title="${them.hand.length} cards in hand">${oh}</div>`;
  h += RG("top") + fieldHTML(them, "top") + RG("bottom") + fieldHTML(me, "bottom");
  h += RG("mana") + manaHTML(them, "top") + manaHTML(me, "bottom");
  h += RG("middle");

  // middle band
  const turnColor = PLAYER_COLORS[U.turnColor ?? S.active];
  h += `<div class="turn-crystal${performance.now() - U.turnLandedAt < 700 ? " landed" : ""}" style="--pc:${turnColor}" title="Glows in the color of the player whose turn it is">${crystalSVG("big-crystal")}</div>`;
  h += `<div class="turn-info" style="top:${L.turnInfoY}px"><b>Round ${S.round}</b><span style="color:${turnColor}">${esc(active().name)}'s turn</span></div>`;
  // In Battle the row of steps becomes a strip that says what to do, and the table's edge glows:
  // red for attacking, blue while you choose blockers (the owner's pick, Dec 2026; js/battle.js).
  const strip = battleStrip();
  h += strip ? strip.html : `<div class="phases">${DATA.phases.map((ph, i) => `<div class="phase-step${i === S.phase ? " on" : ""}">${esc(ph.name)}</div>`).join("")}</div>`;
  if (strip) h += `<div class="battle-edge ${strip.color}" aria-hidden="true"></div>`;
  h += eventPill();
  h += shardHTML();
  // Battle: the attack buttons, or what the blockers will let through (js/battle.js).
  const band = !S.over ? battleBandHTML(me, them) : null;
  if (band != null) h += band;
  else if (!S.over) {
    const instr = S.pending?.kind === "block" ? T("block_waiting", { name: thinkerName(S.players[S.pending.owner]) })
      : !isHere(active()) ? `${thinkerName(active())} is taking its turn…`
      : human && S.phase === PHASE.BATTLE && attackedThisRound() ? T("attack_done")
      : DATA.phases[S.phase]?.instruction || "";
    h += `<div class="instruction">${esc(instr)}</div>`;
  }

  h += RG("buttons");
  const label = ["Draw card", "To battle →", "To end →", "Pass turn →"][S.phase];
  const canPhase = human && !S.pending && !U.armed;
  h += `<button type="button" class="btn stage-btn${canPhase && S.phase === PHASE.DRAW ? " glow" : ""}" data-act="phase" title="Keyboard: Space" style="${boxStyle(L.phaseBtn)}" ${canPhase ? "" : "disabled"}>${label}</button>`;
  h += `<button type="button" class="btn stage-btn" data-act="pass" title="Keyboard: E" style="${boxStyle(L.passBtn)}" ${canPhase ? "" : "disabled"}>Pass turn</button>`;
  h += payDrawHTML(human);
  h += RG("log");
  if (U.showLog) h += logPanelHTML();
  h += RG("over");

  if (U.curtain) {
    h += curtainHTML();
  } else if (U.ended && !matchRule("coached")) {
    h += endScreenHTML();   // js/end-screen.js
  }
  renderRegions($("#board"), h);
  renderHand(me);
  renderPrompt();
  renderOverlays();
  drawAim();
  motionAfterRender();   // cards glide to their new places (js/motion.js)
  popAfterRender();   // js/popup.js
  autoFlow();
  paceFights();   // js/battle.js
}

// The Extra card button (payDraw, js/rules-turns.js), all through your Setup step once your mana could
// ever pay for it, so the phone's buttons don't move under a thumb. It is dimmed while it can't be used,
// and glows when it is the only thing left to spend mana on.
function payDrawHTML(human) {
  const p = active(), n = RULES.payDrawCost;
  if (!human || !n || S.phase !== PHASE.SETUP || p.manaMax < n || matchRule("coached")) return "";
  const can = canPayDraw(p) && !U.armed;
  const why = p.paidDraw === S.round ? "paydraw_used" : !p.deck.length ? "paydraw_empty" : p.hand.length >= RULES.maxHand ? "paydraw_full" : p.mana < n ? "paydraw_mana" : "paydraw_label";
  return `<button type="button" class="btn stage-btn pay-draw${can && !p.hand.some(c => canPlay(c, p)) ? " glow" : ""}" data-act="paydraw" title="${esc(T(why, { n }))}" aria-label="${esc(T("paydraw_label", { n }))}" style="${boxStyle(L.payDraw)}" ${can ? "" : "disabled"}><span>${esc(T("paydraw_name"))}</span><small>${crystalSVG("mana-crystal lit")}${esc(T("paydraw_cost", { n }))}</small></button>`;
}

// Turn history: every card played and every attack becomes a small icon in a row along the top
// of the battle log panel (newest on the right), so it takes no extra room on the table. Tap
// one to see the card and what happened. The log lines written with a move are kept with it.
const HIST_SHOWN = 9;
const HIST_KIND = { play: { glyph: "✦" }, cast: { glyph: "✧" }, attack: { glyph: "⚔" }, shard: { glyph: "◆" } };
// "Computer played Chimp", "Player 1's Gorilla attacked"
function histTitle(e, c) {
  const who = S.players[e.player]?.name || "";
  return e.kind === "play" ? `${who} played ${c.name}` : e.kind === "cast" ? `${who} cast ${c.name}`
    : e.kind === "attack" ? `${who}'s ${c.name} attacked` : `${who}'s ${c.name} hit the big shard`;
}
function histAdd(e, now) {
  if (!S) return;
  e.t = now;
  e.lines = U.recentLog.filter(l => now - l.t < 40).map(l => l.msg);   // written just before, in the same move
  U.hist.push(e);
  if (U.hist.length > 60) U.hist.shift();
}
function histLog(msg, now) {
  U.recentLog.push({ msg, t: now });
  if (U.recentLog.length > 6) U.recentLog.shift();
  const last = U.hist[U.hist.length - 1];
  if (last && now - last.t < 450 && !last.lines.includes(msg)) last.lines.push(msg);   // written by the same move
}
function histHTML() {
  const start = Math.max(0, U.hist.length - HIST_SHOWN);
  const now = performance.now();
  return U.hist.slice(start).map((e, k) => {
    const c = DATA.cardsById[e.id];
    if (!c) return "";
    const i = start + k;
    const fresh = now - e.t < 700 ? " fresh" : "";
    return `<span class="hist-i ${sideOf(e.player)}${fresh}" data-act="hist" data-i="${i}" title="${esc(histTitle(e, c))}" style="--pc:${PLAYER_COLORS[e.player]}">${medal(c.group, "hist-medal")}<i>${inkText(HIST_KIND[e.kind].glyph)}</i></span>`;
  }).join("");
}
function showHist(i) {
  const e = U.hist[i];
  const c = e && DATA.cardsById[e.id];
  if (!c) return;
  openModal(`<h2 id="modal-title">${esc(histTitle(e, c))}</h2>
    <div class="hist-detail"><div class="hist-card">${cardHTML(c)}</div>
      <div class="hist-lines">${(e.lines.length ? e.lines : ["Nothing else happened."]).map(l => `<p>${esc(l)}</p>`).join("")}</div></div>
    <div class="detail-actions"><button type="button" class="btn btn-primary" data-close>Back to the game</button></div>`);
}

// The battle log: the last few things that happened, in a panel at the bottom right of the
// table. New lines light up for a moment. Tapping it opens the whole match's log.
function logPanelHTML() {
  const now = performance.now();
  const lines = S.log.slice(U.hist.length ? -4 : -6).map(m => {   // fewer lines once the history row is showing
    const age = now - (U.logAt.get(m) ?? -1e9);
    return `<div${age < 1600 ? ` class="fresh" style="animation-delay:${-age.toFixed(0)}ms"` : ""}>${esc(m)}</div>`;
  }).join("");
  const hist = histHTML();
  return `<div class="log" data-act="log" role="button" tabindex="0" aria-label="${esc(T("log_panel_label"))}">${hist ? `<span class="hist">${hist}</span>` : `<span class="log-title">${esc(T("log_title"))}</span>`}<span class="log-lines">${lines}</span></div>`;
}
function showLog() {
  openModal(`<h2 id="modal-title">${esc(T("log_title"))}</h2>
    <div class="full-log" tabindex="0" aria-label="${esc(T("log_title"))}">${S.log.map((m, i) => `<p${i === S.log.length - 1 ? ' class="last"' : ""}>${esc(m)}</p>`).join("") || `<p>${esc(T("log_empty"))}</p>`}</div>
    <div class="detail-actions"><button type="button" class="btn btn-primary" data-close>${esc(T("log_back"))}</button></div>`);
  const box = document.querySelector("#modal .full-log");
  if (box) box.scrollTop = box.scrollHeight;
}

// Tutorial coach and beginner hints sit above the board in screen space, so their
// text stays readable however small the board is scaled.
function renderOverlays() {
  tutUpdate();
  renderCoach();
  renderSideInfo();   // before the hint, which sits between its panels on a phone
  renderHint();
  renderControls();
  renderRotate();
}

// What a hand card says when you hold the pointer over it: its ability, then what its skills do.
function handTip(c) {
  const parts = [];
  const ab = c.ability;
  if (ab) parts.push(esc(ab));
  for (const k of c.skills || []) { const d = DATA.skills[k]?.desc; if (d) parts.push(`<b>${esc(k)}</b>: ${esc(d)}`); }
  return parts.length ? `<div class="hand-tip">${parts.join("<br>")}</div>` : "";
}

function renderHand(p) {
  const layer = $("#hand-layer");
  const human = humanTurn() && p === active();
  const n = p.hand.length;
  patchChildren(layer, U.curtain ? "" : p.hand.map((c, i) => {
    const pos = handPos(i, n);
    const cls = ["hand-card"];
    if (human && canPlay(c, p)) cls.push("playable");
    if (recent(U.drawn, c.uid, 600)) cls.push("drawn");
    const wave = performance.now() - U.myTurnAt - 250 - i * 70;   // the hand's wave at the start of your turn
    const waveStyle = wave < 600 && !REDUCED_MOTION ? `;--wave:${(-wave).toFixed(0)}ms` : "";
    if (waveStyle) cls.push("wave");
    if (S.pending?.cast && S.pending.source === c) cls.push("casting");   // a spell waiting for its target
    const costShown = playCost(c, p);
    return `<div class="${cls.join(" ")}" data-uid="${c.uid}" style="left:${pos.x}px;top:${pos.y}px;transform:rotate(${pos.rot}rad);z-index:${i + 1}${waveStyle}">${cardHTML(c, { costOverride: costShown })}${handTip(c)}</div>`;
  }).join(""));
}

function renderPrompt() {
  const el = $("#prompt");
  const pd = S.pending;
  let msg = null, cancel = true;
  if (U.curtain || U.ended) msg = null;
  else if (pd?.kind === "target" && isHere(S.players[pd.owner])) {
    // Wording for one card (a "target_<CardID>" row in data/ui_text.csv), then the special rules, then
    // the general cases. {damage} and {heal} are the numbers in the card's play clause.
    const redirect = pd.amount != null;
    const nums = { damage: playAmount(pd.source, "damage"), heal: playAmount(pd.source, "heal"), amount: pd.amount };
    const own = DATA.uiText["target_" + pd.source.id];
    const what = own != null ? own.replace(/\{(\w+)\}/g, (m, k) => nums[k] ?? m)
      : redirect ? T("target_redirect", nums)
      : cardRule(pd.source, "strike") ? T("target_strike", nums)
      : pd.targetType === "area" ? "an area" : pd.targetType === "charOrPlayer" ? "a character or player" : "a character";
    msg = `${pd.source.name}${redirect ? ` (${S.players[pd.owner].name})` : ""}: choose ${what}`;
    cancel = !pd.required;
  } else if (U.armed) {
    const c = findCard(U.armed.uid);
    msg = `Choose one of your characters to equip ${c ? c.name : "it"}`;
  }
  el.hidden = !msg;
  if (msg) el.innerHTML = `<span>${esc(msg)}</span>${cancel ? `<button type="button" class="btn" data-act="cancel">Cancel</button>` : ""}`;

  if (pd?.kind === "choose" && isHere(S.players[pd.owner]) && !U.curtain && !matchHolds() && !openModal.choose) showChoose();
}

// The Strike button on a character holding equipment with "rule: strike" (Kenshi's Blade). Its words
// come from data/ui_text.csv and its number from the equipment's play clause.
function bladeButton(c) {
  const blade = bladeOf(c), vars = { card: blade.name, damage: playAmount(blade, "damage") ?? "" };
  return `<button type="button" class="blade-btn" data-act="blade" data-uid="${c.uid}" title="${esc(T("blade_tip", vars))}">${inkText(esc(T("blade_button", vars)))}</button>`;
}

// The Squash button on a Milktooth on your side (js/rules-infest.js).
function squashButton(c) {
  const n = squashCost(active());
  return `<button type="button" class="blade-btn squash-btn" data-act="squash" data-uid="${c.uid}" title="${esc(T("squash_tip", { name: c.name, n }))}">${esc(T("squash_button", { n }))}</button>`;
}

// The LETHAL button's question, asked once per game position rather than on every redraw.
let lethalSeen = { s: null, key: "", wins: false };
function lethalNow() {
  const key = `${S.moves.length}|${S.round}|${S.phase}|${S.active}`;
  if (lethalSeen.s !== S || lethalSeen.key !== key) lethalSeen = { s: S, key, wins: allAttackWins() };
  return lethalSeen.wins;
}

