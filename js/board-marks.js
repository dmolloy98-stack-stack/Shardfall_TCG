// Shardfall board marks: the special pieces drawn on top of the table, split out of js/board.js
// so that file stays about one job (laying out the table). Loaded just after it (GAME_SCRIPTS in
// js/data.js); render() in js/board.js calls these.
//   - the big shard and the cracks it leaves in the table
//   - the Protected shell around a player's health gem
//   - the rune ring around a card with the Protected skill

// The big shard (js/rules-shard.js): a tall crystal in the middle band, left of the phases, glowing
// purple, blue and green. The owner wanted a big deal made of it (24 Dec 2026):
//   before    its shadow grows on the table where it will land (shardGroundHTML)
//   landing   it drops for SHARD_DROP ms, then the whole table jumps, the cracks run out, and a big moment
//             says what breaking it is worth (shardLands, js/moments.js)
//   standing  it is as big as the rows leave room for, with turning rays, loose shards around it, its light
//             over the table, a health bar, and a label that says why to break it
//   broken    the breaker's world runs out over both halves from where it stood (worldTakesOver)
// It cracks more as it loses health. The table cracks open from that spot (L.shard, js/layout.js) and stays
// cracked, glowing, for the rest of the match.
const SHARD_DROP = 720;   // as long as the fall in "shard-land" (css/style.css)
const SHARD_BIG = 1.55, SHARD_BIG_PHONE = 1.25, WORLD_SWEEP = 1300;
function shardScale() {
  const big = L.phone ? SHARD_BIG_PHONE : SHARD_BIG, half = 40 * big + 14;
  for (const side of ["top", "bottom"]) {
    const chars = rowOwner(side).field.chars, xs = chars.map((c, i) => charSpot(i, chars, side).x);
    if (xs.length && Math.min(...xs) < L.shard.x + half && Math.max(...xs) + FIELD_W > L.shard.x - half) return 1;   // a long row needs the room
  }
  return big;
}
function shardHTML() {
  const sh = S.shard;
  if (!sh) return "";
  const now = performance.now(), cracks = Math.round((1 - sh.health / sh.max) * SHARD_CRACKS.length), k = shardScale();
  const age = now - (U.shardFellAt || -1e5), landing = age < SHARD_DROP + 600, hit = now - (U.shardHitAt || 0) < 400;
  const attackable = humanPlanning() && !!aimedPlan() && !!S.shard;   // js/battle.js, as planShard() reads it
  const place = `--sx:${L.shard.x}px;--sy:${L.shard.y}px;--ss:${k};--age:-${landing ? age.toFixed(0) : 0}ms`;
  return `<button type="button" class="shard-rock${attackable ? " attackable" : ""}${landing ? " landing" : ""}${hit ? " hit" : ""}" data-act="shard" style="${place}" aria-label="The big shard: ${sh.health} of ${sh.max} health. Break it to claim it.">
    <span class="sr-loose" aria-hidden="true"><i></i><i></i><i></i><i></i></span>${bigShardSVG(cracks)}
    <b class="sr-hp" style="--p:${(sh.health / sh.max * 100).toFixed(0)}%"><span>${sh.health}<small> / ${sh.max}</small></span></b></button>${landing ? "" : shardCta(k)}`;
}
// On the table under the cards: its light and turning rays while it stands and, for the two rounds before it
// falls, its shadow (bigger and darker the round before).
function shardGroundHTML() {
  const at = `--sx:${L.shard.x}px;--sy:${L.shard.y}px`;
  if (S.shard) return `<div class="shard-light" style="${at};--ss:${shardScale()};--age:${(Math.max(0, SHARD_DROP - (performance.now() - (U.shardFellAt || -1e5)))).toFixed(0)}ms" aria-hidden="true"><i></i></div>`;
  const left = eventLine()?.big ? RULES.shardRound - S.round : 0;
  return left > 0 ? `<div class="shard-shadow${left === 1 ? " near" : ""}" style="${at}" aria-hidden="true"></div>` : "";
}
// The label over the shard: why to break it or, while you pick attackers, how to send one there (js/battle.js).
function shardCta(k) {
  const planning = humanPlanning() && active().field.chars.some(canAttack), x = planning ? aimedPlan() : null, a = x && findChar(x.uid)?.c;
  const text = !planning ? (tablePrize() ? T("shard_tag") : "") : !a ? T("shard_cta_pick") : x.at === "shard" ? T("shard_cta_undo", { name: a.name }) : T("shard_cta_send", { name: a.name });
  if (!text) return "";
  return `<div class="shard-cta${a ? " on" : ""}" style="left:${L.shard.x - (L.phone ? 48 : 110)}px;bottom:${(L.h - L.shard.y + 66 * k + 4).toFixed(0)}px" aria-hidden="true">${esc(text)}</div>`;
}
// It hits the table: everything on it jumps, the nearest first.
function shardLands() {
  const { x, y } = L.shard;
  addTrauma(1); impactAt(x, y, 14); sparkle(x, y, 30); shockwave(x, y);
  if (!REDUCED_MOTION) for (const el of document.querySelectorAll("#board :is(.field-card, .small-card, .pile, .pop-prop, .plate)")) {
    const b = el.getBoundingClientRect(), s = $("#stage").getBoundingClientRect(), far = Math.hypot((b.left + b.width / 2 - s.left) / U.scale - x, (b.top + b.height / 2 - s.top) / U.scale - y);
    el.animate([{ translate: "0 0" }, { translate: `0 -${Math.max(8, 30 - far / 40).toFixed(0)}px`, easing: "ease-in" }, { translate: "0 0" }, { translate: "0 -5px" }, { translate: "0 0" }], { duration: 520, delay: far * 0.32, easing: "ease-out" });
  }
  later(REDUCED_MOTION ? 0 : 380, shardFallMoment);
  later(650, render);   // it has landed: its label shows
}
// The shard is broken: its breaker's world spreads from there over the whole table. For WORLD_SWEEP ms the
// board draws the new lands over the old ones, in a circle that grows (sidesHTML, js/board.js).
function worldTakesOver() {
  U.worldHold = false;
  if (!tableOwner()) return;
  U.worldAt = performance.now();
  shockwave(L.shard.x, L.shard.y);
  render();
  later(WORLD_SWEEP + 50, render);
}
// The cracks in the table: long splits that run to a point, inked like everything else on the table, with
// light inside. Drawn once per match from the match seed, so they don't jump around.
function scarPaths() {
  if (U.scar?.game === S) return U.scar.paths;
  let seed = (S.seed % 2147483646) + 1;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, paths = [];
  // walks away from x,y in short straight steps, then comes back down the other side: a thin blade
  const crack = (x, y, ang, steps, wide, fork) => {
    const left = [], right = [];
    for (let i = 0; i <= steps; i++) {
      const w = wide * (1 - i / steps), nx = -Math.sin(ang) * w, ny = Math.cos(ang) * w;
      left.push(`${(x + nx).toFixed(0)} ${(y + ny).toFixed(0)}`); right.unshift(`${(x - nx).toFixed(0)} ${(y - ny).toFixed(0)}`);
      if (fork && i > 1 && i < steps - 1 && rnd() < 0.4) crack(x, y, ang + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.5), 3, w * 0.8, false);
      ang += (rnd() - 0.5) * 1.1;
      const step = CARD_H * (0.28 + rnd() * 0.3);
      x += Math.cos(ang) * step; y += Math.sin(ang) * step * 0.85;
    }
    paths.push(`M${left.join("L")}L${right.join("L")}Z`);
  };
  for (let i = 0; i < 9; i++) crack(L.shard.x, L.shard.y, (i / 9) * Math.PI * 2 + rnd() * 0.4, 7 + Math.floor(rnd() * 4), 5.5, true);
  U.scar = { game: S, paths };
  return paths;
}
function scarHTML() {
  if (!S.shardFell) return "";
  const age = performance.now() - (U.shardFellAt || 0) - SHARD_DROP, d = scarPaths().join(""), { x, y } = L.shard, r = CARD_H * 4.6;
  return `<svg class="shard-scar${age < 2200 ? " forming" : ""}" viewBox="0 0 ${L.w} ${L.h}" style="--age:${(-Math.min(age, 2200)).toFixed(0)}ms;transform-origin:${x}px ${y}px" aria-hidden="true">
    <defs><radialGradient id="scar-grad" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r.toFixed(0)}"><stop offset="0" stop-color="#e2b8ff"/><stop offset="0.35" stop-color="#b07bff"/><stop offset="0.65" stop-color="#5cb8ff"/><stop offset="1" stop-color="#5ff0b4"/></radialGradient></defs>
    <path class="scar-ink" d="${d}"/><path class="scar-line" d="${d}"/></svg>`;
}
function showShard() {
  const sh = S.shard;
  if (!sh) return;
  openModal(picWindow(windowArt("shard"), `<h2 id="modal-title">The big shard</h2>
    <p class="sub">${sh.health} of ${sh.max} health</p>
    <p>It fell into the middle of the table in round ${RULES.shardRound}. When you pick attackers, tap the shard to send one there instead of at the other player. The other player can block it, like any attack. The shard never hits back. Spells can't touch it.</p>
    <p>Its health is shared, and whoever deals the blow that breaks it claims it.${tablePrize() ? ` <b>Their world takes over the whole table</b>, and all their characters have +${RULES.shardWorldAttack} Attack for the rest of the match.` : ""}</p>
    <p>They also draw ${RULES.shardDraw === 1 ? "a card" : RULES.shardDraw + " cards"} and get their champion's shard bonus. A deck with no champion draws ${RULES.shardDrawNoChamp} cards instead.</p>
    <ul>${Object.keys(CHAMPION_RULES).filter(id => DATA.cardsById[id] && CHAMPION_RULES[id].shardText).map(id => `<li>${leaderFace(id, DATA.factions[DATA.cardsById[id].group]?.color || "#888")}<span><b>${esc(DATA.cardsById[id].name)}</b>: ${esc(CHAMPION_RULES[id].shardText)}</span></li>`).join("")}</ul>
    <div class="detail-actions" style="margin-top:16px"><button type="button" class="btn btn-small" data-close>Close</button></div>`, "shard-info"));
}

// Protected, seen as a shell of light-blue shards around the health gem: the shards you hold
// guard you. The shell is 24 shards in three rings (a geode, not a tech bubble). It snaps
// together when you become Protected, a shard chips off and grows back when a hit is halved,
// and the shell breaks apart when you lose it.
const WARD = (() => {
  const J = [0.06, -0.08, 0.05, -0.04, 0.09, -0.06];   // fixed wobble so the facets look hand-cut
  const pt = (k, r) => { const a = (-90 + 60 * k) * Math.PI / 180; return [Math.cos(a) * 34 * r, Math.sin(a) * 40 * r]; };
  const mid = (k, r) => { const a = (-60 + 60 * k) * Math.PI / 180; return [Math.cos(a) * 34 * r, Math.sin(a) * 40 * r]; };
  const V = k => pt(k % 6, 1), M = k => mid(k % 6, 0.93 + J[k % 6] * 0.5), I = k => pt(k % 6, 0.5 + J[(k + 2) % 6]), C = [1.5, -2];
  const tris = [];
  for (let k = 0; k < 6; k++) tris.push([V(k), M(k), I(k)], [M(k), V(k + 1), I(k + 1)], [M(k), I(k + 1), I(k)], [C, I(k), I(k + 1)]);
  return tris.map(t => {
    const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3, l = Math.hypot(cx, cy) || 1;
    return { d: "M" + t.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L") + "Z", fx: (cx / l * 34).toFixed(0), fy: (cy / l * 34).toFixed(0) };
  });
})();
const wardState = { on: [], at: [], hitAt: [], hits: [] };
function wardHTML(p) {
  if (wardState.game !== S) Object.assign(wardState, { game: S, on: [], at: [], hitAt: [], hits: [] });   // a new match starts clean
  const i = p.idx, on = isProtected(p), now = performance.now();
  if (on && !wardState.on[i]) wardState.at[i] = now;
  else if (!on && wardState.on[i]) wardBreak(i);
  wardState.on[i] = on;
  if (!on) return "";
  const forming = now - (wardState.at[i] || 0) < 1100, hit = now - (wardState.hitAt[i] || 0) < 1100;
  const age = forming ? now - wardState.at[i] : hit ? now - wardState.hitAt[i] : 0;
  const chip = (wardState.hits[i] || 0) * 7 % WARD.length;
  return `<svg class="ward${forming ? " forming" : ""}${hit ? " hit" : ""}" viewBox="-40 -46 80 92" style="--age:-${age.toFixed(0)}ms" aria-hidden="true">${WARD.map((s, k) =>
    `<path class="s${hit && k === chip ? " chip" : ""}" d="${s.d}" style="--i:${k};--fx:${s.fx}px;--fy:${s.fy}px"/>`).join("")}</svg>`;
}
// A halved hit: the shell flashes and one shard chips off, then grows back.
function wardHit(i) {
  wardState.hitAt[i] = performance.now();
  wardState.hits[i] = (wardState.hits[i] || 0) + 1;
  for (const old of document.querySelectorAll(`.plate[data-player="${i}"] .ward, .si-player[data-player="${i}"] .ward`)) old.outerHTML = wardHTML(S.players[i]);
}
// The shell breaks: its shards fall away from the gem.
function wardBreak(i) {
  if (REDUCED_MOTION || !S) return;
  const at = lifeCenter(i);
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2, r = 40 + Math.random() * 50;
    fxDiv("life-chip", `left:${at.x + Math.cos(a) * 26}px;top:${at.y + Math.sin(a) * 30}px;--dx:${Math.cos(a) * r}px;--dy:${Math.sin(a) * r + 40}px;--r:${(Math.random() - 0.5) * 540}deg;background-image:var(--art-chip-blue);--s:${0.5 + Math.random() * 0.6}`, 900);
  }
}

// A card with the Protected skill: the "loading ring" (owner's pick, 24 Nov 2026). A band of light
// fills the ring like a progress bar, always stops at 99%, and starts again; small tick marks
// travel around it. The shell on a Protected player's health gem matches (see .ward in
// css/style.css): its shards light one after another and one never does. The hint is Boss Level's
// failed "level up" (docs/world.md, clue log). The ring is 9px outside the card (95 x 135); its
// timing comes from the clock, so redrawing the table doesn't restart it.
const RUNES = ["M5 2v6", "M4 2v6M6 2v6", "M5 2v6", "M5 3v4"];   // the tick marks
const RING_PATH = "M15 3H98A12 12 0 0 1 110 15V138A12 12 0 0 1 98 150H15A12 12 0 0 1 3 138V15A12 12 0 0 1 15 3Z";
const RING_N = 18, RING_S = 18;   // ticks on the ring, seconds per lap (a multiple of the 6 s fill)
function runeRingHTML(flash) {
  const ph = -(performance.now() % (RING_S * 1000)) / 1000;
  const runes = Array.from({ length: RING_N }, (_, k) =>
    `<i style="animation-delay:${(ph - k * RING_S / RING_N).toFixed(2)}s"><svg viewBox="0 0 10 10"><path d="${RUNES[k % RUNES.length]}"/></svg></i>`).join("");
  return `<div class="rune-ring${flash ? " flash" : ""}" style="--ph:${ph.toFixed(2)}s" aria-hidden="true">
    <svg class="track" viewBox="0 0 113 153"><path class="t" d="${RING_PATH}"/><path class="load" pathLength="100" d="${RING_PATH}"/></svg>${runes}</div>`;
}
