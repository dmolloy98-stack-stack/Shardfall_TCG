// Shardfall board marks: the special pieces drawn on top of the table, split out of js/board.js
// so that file stays about one job (laying out the table). Loaded just after it (GAME_SCRIPTS in
// js/data.js); render() in js/board.js calls these.
//   - the big shard and the cracks it leaves in the table
//   - the Protected shell around a player's health gem
//   - the rune ring around a card with the Protected skill

// The big shard (js/rules-shard.js): a tall crystal in the middle band, left of
// the phases, glowing purple, blue and green. It cracks more as it loses health. When it lands, the
// table cracks open from that spot (L.shard, js/layout.js) and stays cracked, glowing, for the rest of the match.
function shardHTML(human) {
  const sh = S.shard;
  if (!sh) return "";
  const now = performance.now(), cracks = Math.round((1 - sh.health / sh.max) * SHARD_CRACKS.length);
  const landing = now - (U.shardFellAt || 0) < 1300, hit = now - (U.shardHitAt || 0) < 400;
  const attackable = humanPlanning() && !!aimedPlan() && !!S.shard;   // js/battle.js, as planShard() reads it
  return `<button type="button" class="shard-rock${attackable ? " attackable" : ""}${landing ? " landing" : ""}${hit ? " hit" : ""}" data-act="shard"
    style="left:${L.shard.x - 40}px;top:${L.shard.y - 66}px;--age:-${landing ? (now - U.shardFellAt).toFixed(0) : 0}ms" aria-label="The big shard: ${sh.health} of ${sh.max} health. Break it to claim it.">
    ${bigShardSVG(cracks)}
    <b class="sr-hp">${sh.health}</b></button>${shardCta()}`;
}
// While you pick attackers, a label over the shard says how to send one there (js/battle.js).
function shardCta() {
  if (!humanPlanning() || !active().field.chars.some(canAttack)) return "";
  const x = aimedPlan(), a = x && findChar(x.uid)?.c;
  const text = !a ? T("shard_cta_pick") : x.at === "shard" ? T("shard_cta_undo", { name: a.name }) : T("shard_cta_send", { name: a.name });
  return `<div class="shard-cta${a ? " on" : ""}" style="left:${L.shard.x - (L.phone ? 48 : 110)}px;${L.phone ? `bottom:${L.h - L.shard.y + 68}px` : `top:${L.shard.y - 104}px`}" aria-hidden="true">${esc(text)}</div>`;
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
  const age = performance.now() - (U.shardFellAt || 0), d = scarPaths().join(""), { x, y } = L.shard, r = CARD_H * 4.6;
  return `<svg class="shard-scar${age < 2200 ? " forming" : ""}" viewBox="0 0 ${L.w} ${L.h}" style="--age:-${Math.min(age, 2200).toFixed(0)}ms;transform-origin:${x}px ${y}px" aria-hidden="true">
    <defs><radialGradient id="scar-grad" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${r.toFixed(0)}"><stop offset="0" stop-color="#e2b8ff"/><stop offset="0.35" stop-color="#b07bff"/><stop offset="0.65" stop-color="#5cb8ff"/><stop offset="1" stop-color="#5ff0b4"/></radialGradient></defs>
    <path class="scar-ink" d="${d}"/><path class="scar-line" d="${d}"/></svg>`;
}
function showShard() {
  const sh = S.shard;
  if (!sh) return;
  openModal(picWindow(windowArt("shard"), `<h2 id="modal-title">The big shard</h2>
    <p class="sub">${sh.health} of ${sh.max} health</p>
    <p>It fell into the middle of the table in round ${RULES.shardRound}. When you pick attackers, tap the shard to send one there instead of at the other player. The other player can block it, like any attack. The shard never hits back. Spells can't touch it.</p>
    <p>Its health is shared. <b>Whoever deals the blow that breaks it claims it</b>: you draw ${RULES.shardDraw === 1 ? "a card" : RULES.shardDraw + " cards"} and get your champion's shard bonus. A deck with no champion draws ${RULES.shardDrawNoChamp} cards instead.</p>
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
