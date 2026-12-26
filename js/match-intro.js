// The match intro, "Worlds collide" (the owner's pick from three, 26 Dec 2026): the other side's world and
// yours fall together and crash, both champions land on them, then the picture gives way to the table and
// each champion shrinks into its own corner. startGame() (js/ui.js) plays it before every match, in the
// campaign too; the tutorial has its own start. A tap or a key skips it.
// While it is on, U.intro is set and the match holds: no "Your turn", no Shard Sift window, no computer.
//   playMatchIntro()   plays it over the table; U.intro.then runs when it is over
//   endMatchIntro()    it is over, or was skipped: the match begins
//   dropMatchIntro()   takes it away without starting anything (another match is starting)
// The falls and landings are style rules ("the match intro" in css/style.css); the words are the
// match_intro_ rows of data/ui_text.csv.
const MATCH_INTRO_HOLD = 2150, MATCH_INTRO_LEAVE = 570;   // ms from the crash until it leaves, and the leaving itself
const MATCH_INTRO_LOOK = { pen: 0.62, dusk: 0.22 };       // the two lands, a little brighter than on the table
const LOOSE_SHARDS = [["#8a5cf0", "#d9c2ff", "#5a35b0"], ["#5cc4e8", "#c8f3ff", "#2f7fb0"], ["#b48cff", "#f0e4ff", "#7d5bb5"], ["#4fdcae", "#c9ffe9", "#2a9a76"]];
const looseShard = k => { const [c, lit, dim] = LOOSE_SHARDS[k % LOOSE_SHARDS.length]; return `<svg viewBox="0 0 20 42"><path d="M10 2L18 15L16 32L10 40L4 32L2 15Z" fill="${c}" stroke="#17142b" stroke-width="2.4" stroke-linejoin="round"/><path d="M10 5L4.5 15L10.5 19Z" fill="${lit}"/><path d="M15.5 15.5L14 31L10 37L10.5 19Z" fill="${dim}"/><path d="M2 15L10.5 19L18 15M10.5 19L10 40" fill="none" stroke="#17142b" stroke-width="1.2"/></svg>`; };
const between = (a, b) => a + Math.random() * (b - a);

// What one side's ribbon says: who plays it, its champion (a deck without one: a Shardkeeper), deck and health.
function matchIntroSide(p) {
  const id = leaderOf(p), name = DATA.cardsById[id]?.name || T("match_intro_keeper");
  const tag = isHere(p) && S.mode === "ai" ? T("match_intro_you") : U.campaign ? T("match_intro_campaign", { n: U.campaign.stage + 1, all: CAMPAIGN.length }) : p.name;
  return { p, id, name, tag, color: DATA.factions[p.faction]?.color || "#8a6cf0" };
}
// Where a side's name and health sit on the table: its champion shrinks into it.
function matchIntroCorner(p) {
  for (const e of document.querySelectorAll(`.si-player[data-player="${p.idx}"], .plate[data-player="${p.idx}"]`)) { const r = e.getBoundingClientRect(); if (r.width) return r; }
  return null;
}

function playMatchIntro() {
  const near = matchIntroSide(S.players[viewIdx()]), far = matchIntroSide(S.players[1 - viewIdx()]);
  const rift = $("#stage .rift")?.getBoundingClientRect(), seam = rift?.height ? Math.min(60, Math.max(35, (rift.top + rift.height / 2) / innerHeight * 100)) : 46;   // the worlds meet where the table's halves meet
  const crack = "M" + Array.from({ length: 13 }, (_, i) => `${(i / 12 * 100).toFixed(1)} ${(seam + (i % 2 ? 1.6 : -1.6)).toFixed(1)}`).join("L");
  const land = (side, s) => `<div class="mi-land ${side}" style="background-image:${boardLand(s.id, s.p.faction, side === "near", MATCH_INTRO_LOOK).replace(/"/g, "'")}"></div>`;
  const fig = (side, s) => `<div class="mi-fig ${side}">${figureHTML(s.id, "idle")}</div>`;
  const ribbon = (side, s) => `<div class="mi-name ${side}" style="--wc:${s.color}"><small>${esc(s.tag)}</small><b>${esc(s.name)}</b><small><span>${esc(s.p.deckLabel)}</span><br>${inkText(esc(T("match_intro_health", { n: s.p.health })))}</small></div>`;
  const el = document.createElement("div");
  el.id = "match-intro";
  el.style.setProperty("--seam", seam.toFixed(1) + "%");
  el.innerHTML = `<div class="mi-table" aria-hidden="true"><div class="mi-shards">${Array.from({ length: 16 }, (_, k) => `<i style="left:${between(0, 100).toFixed(0)}%;top:${between(0, 100).toFixed(0)}%;width:${between(7, 17).toFixed(0)}px;--turn:${between(-90, 90).toFixed(0)}deg">${looseShard(k)}</i>`).join("")}</div>
    ${land("far", far)}${land("near", near)}
    <svg class="mi-crack" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${crack}"/><path d="${crack}"/><path d="${crack}"/></svg>
    <div class="mi-burst"></div>${fig("far", far)}${fig("near", near)}${ribbon("far", far)}${ribbon("near", near)}
    <b class="mi-vs">${esc(T("match_intro_vs"))}</b><span class="mi-skip">${esc(T("match_intro_skip"))}</span></div>`;
  document.body.appendChild(el);
  Object.assign(U.intro, { el, near, far });
  const live = $("#sr-live"); if (live) live.textContent = T("match_intro_says", { mine: near.name, theirs: far.name, foe: far.tag });
  el.addEventListener("click", () => { if (performance.now() - U.matchAt > 350) endMatchIntro(); });   // not the second tap of a double tap on Start
  addEventListener("keydown", matchIntroKey, true);
  // The crash is timed by the fall itself, so a slow phone that starts late still crashes on the beat.
  if (REDUCED_MOTION) U.intro.timer = setTimeout(endMatchIntro, MATCH_INTRO_HOLD);
  else el.querySelector(".mi-land.far").addEventListener("animationend", matchIntroCrash, { once: true });
}
function matchIntroKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (!e.repeat) endMatchIntro();
}
// The worlds hit: the picture jolts and shards fly out along the seam.
function matchIntroCrash() {
  const it = U.intro;
  if (!it) return;
  it.el.classList.add("crashed");
  const box = it.el.querySelector(".mi-burst"), W = innerWidth, H = innerHeight, y = parseFloat(it.el.style.getPropertyValue("--seam")) / 100 * H;
  for (const x of [0.12, 0.32, 0.5, 0.7, 0.9]) for (let k = 0; k < 6; k++) {
    const a = k / 6 * 6.283 + between(0, 0.5), reach = H * 0.24 * between(0.5, 1.1), size = H * 0.07 * between(0.5, 1.1), turn = between(-300, 300), i = document.createElement("i");
    i.style.cssText = `left:${x * W - size / 4}px;top:${y - size / 2}px;width:${size / 2}px`;
    i.innerHTML = looseShard(k);
    box.appendChild(i);
    const dx = Math.cos(a) * reach, dy = Math.sin(a) * reach;
    i.animate([{ transform: "none" }, { transform: `translate(${dx}px,${dy - H * 0.06}px) rotate(${turn * 0.6}deg)`, offset: 0.55 }, { transform: `translate(${dx * 1.25}px,${dy + H * 0.084}px) rotate(${turn}deg) scale(0)` }], { duration: between(560, 820), fill: "forwards" });
  }
  it.timer = setTimeout(matchIntroLeaves, MATCH_INTRO_HOLD);
}
// Time is up: the ribbons fly off, each champion shrinks into its corner, and the table shows.
function matchIntroLeaves() {
  const it = U.intro;
  if (!it) return;
  for (const side of ["far", "near"]) {
    const e = it.el.querySelector(".mi-fig." + side), r = e.getBoundingClientRect(), to = matchIntroCorner(it[side].p);
    if (to) e.animate([{ transform: "none" }, { transform: `translate(${to.left + to.width / 2 - r.left - r.width / 2}px,${to.top + to.height / 2 - r.top - r.height / 2}px) scale(0.12)` }], { duration: 460, easing: "cubic-bezier(.5,0,.7,.6)", fill: "forwards" });
  }
  it.el.classList.add("leaving");
  it.timer = setTimeout(endMatchIntro, MATCH_INTRO_LEAVE);
}
function dropMatchIntro() {
  const it = U.intro;
  if (!it) return;
  U.intro = null;
  clearTimeout(it.timer);
  it.el?.remove();
  removeEventListener("keydown", matchIntroKey, true);
}
function endMatchIntro() {
  if (!U.intro) return;
  const begin = U.intro.then;
  dropMatchIntro();
  U.matchAt = performance.now();   // the tap that skipped it, or a second one, can't also pick a card
  begin();
  afterAction();
}
