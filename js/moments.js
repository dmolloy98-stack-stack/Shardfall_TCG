// The big moments of a match: a champion levels up, or a player claims the big shard. The champion jumps
// into a band across the middle of the table (js/art-figures.js) with what it means for the player beside
// it. They wait their turn: for a banner to finish ("Your turn"), for each other, and for the
// pass-the-device screen. The computer waits while one is on, and taps go through it. Styles: "big moments"
// in css/style.css; the words are the moment_ rows of data/ui_text.csv.
//   bigMoment({ player, mood: "win" or "lift", title, name, lines: ["+1 card", ...] })
const MOMENTS = { queue: [], game: null, until: 0 };
const MOMENT_MS = 2700;

function bigMoment(m) {
  if (MOMENTS.game !== S) Object.assign(MOMENTS, { queue: [], game: S, until: 0 });   // a new match starts clean
  fxBusy(MOMENT_MS);
  MOMENTS.queue.push(m);
  if (MOMENTS.queue.length === 1) later(30, nextMoment);   // the turn's own banner may still be about to start
}
function nextMoment() {
  const m = MOMENTS.queue[0], wait = Math.max(MOMENTS.until - performance.now(), $("#banner").hidden ? 0 : 150, U.curtain ? 300 : 0);
  if (!m || S.over || U.screen !== "game") { MOMENTS.queue = []; return; }
  fxBusy(MOMENT_MS + wait);
  if (wait > 0) { later(wait, nextMoment); return; }
  MOMENTS.until = performance.now() + MOMENT_MS;
  const p = S.players[m.player], foe = sideOf(p.idx) === "top", who = leaderOf(p);
  const wide = L.phone ? L.x1 - L.x0 : 960, high = L.phone ? 156 : 200, y = L.phone ? L.bandY + 27 : L.phaseBtn.y + 28;
  const el = document.createElement("div");
  el.className = `moment${foe ? " foe" : ""}${L.phone ? " narrow" : ""}`;
  el.style.cssText = `left:${L.midX - wide / 2}px;top:${y - high / 2}px;width:${wide}px;height:${high}px;--mc:${DATA.factions[p.faction]?.color || "#8a6cf0"};--ms:${MOMENT_MS}ms`;
  el.innerHTML = `<div class="mo-strip"></div><div class="mo-fig" aria-hidden="true">${figureHTML(who, m.mood)}</div>
    <div class="mo-words"><span class="mo-who">${esc(p.name)}${m.name ? ` · ${esc(m.name)}` : ""}</span><b>${esc(m.title)}</b>${m.lines.filter(Boolean).map(t => `<p${m.mood === "lift" ? ' class="mo-prize"' : ""}>${inkText(esc(t))}</p>`).join("")}</div>`;
  $("#stage").appendChild(el);
  setTimeout(() => el.remove(), MOMENT_MS);
  const live = $("#sr-live"); if (live) live.textContent = [p.name, m.name, m.title, ...m.lines].filter(Boolean).join(". ").replace(/[✦★] /g, "");
  later(260, () => { addTrauma(0.35); sparkle(L.midX + (foe ? 1 : -1) * (wide / 2 - high * 0.65), y - high * 0.4, 16); });
  MOMENTS.queue.shift();
  if (MOMENTS.queue.length) later(MOMENT_MS, nextMoment);
}

// "all its characters are fully healed" is about the other player; about you it says "your".
const momentWords = (text, p) => (S.players.filter(isHere).length === 1 && isHere(p) ? text.replace(/\bits\b/g, "your") : text).replace(/^./, c => c.toUpperCase());
function levelUpMoment(player, id) {
  const info = DATA.championAbilities[id];
  bigMoment({ player, mood: "win", title: T("moment_level_up"), name: info.name, lines: [info.then] });
}
function phaseMoment(player, phase) {
  bigMoment({ player, mood: "win", title: BOSS_PHASES[phase], name: DATA.cardsById.boss_level.name, lines: [T(phase >= 3 ? "moment_phase_3" : "moment_phase_2")] });
}
function shardMoment({ player, drawn, extra }) {
  bigMoment({ player, mood: "lift", title: T("moment_shard"), lines: ["✦ " + (drawn > 1 ? T("moment_cards", { n: drawn }) : drawn ? T("moment_card") : T("moment_no_card")), extra && "★ " + momentWords(extra, S.players[player])] });
}
