// Help for new players: beginner hints during a game, the first-visit welcome,
// and the illustrated How to play guide (guide.html) shown inside the game.

// Saved preferences (PREFS) live in js/saves.js.

// ---------------------------------------------------------------------------
// Beginner hints: one short tip for what you can do right now.
// ---------------------------------------------------------------------------
function hintText() {
  if (!S || S.over || U.curtain || matchRule("coached")) return null;
  const p = active();
  const pd = S.pending;
  if (humanBlocking()) return U.selected != null
    ? T("hint_block_pick")
    : T("hint_block_choose");
  if (!isHere(p)) return T("hint_wait", { name: thinkerName(p) });
  if (pd?.kind === "choose") return null;
  if (pd?.kind === "target") {
    const where = T(pd.targetType === "charOrPlayer" ? "hint_target_card_or_crystal" : pd.targetType === "area" ? "hint_target_area" : "hint_target_card");
    return T("hint_target", { source: pd.source.name, where, cancel: pd.required ? "" : " " + T("hint_target_cancel") });
  }
  if (U.armed) return T("hint_equip");
  if (U.plan.length && humanPlanning()) {
    const a = aimedPlan() && findChar(aimedPlan().uid)?.c;
    if (a && skillNow(a, "Challenge")) return T("hint_challenge", { name: a.name });
    return T("hint_plan", { shard: S.shard ? " " + T("hint_plan_shard") : "" });
  }
  if (S.phase === PHASE.DRAW) return T("hint_draw");
  if (S.phase === PHASE.SETUP) {
    if (p.hand.some(c => canPlay(c, p))) return T("hint_setup_play", { mana: p.mana });
    if (p.manaToken && p.hand.some(c => playCost(c, p) === p.mana + 1 && !counterKinds(c))) return T("hint_setup_bonus");
    if (p.field.equips.some(e => canAttachFromField(e, p))) return T("hint_setup_attach", { backline: BACKLINE() });
    return T("hint_setup_none");
  }
  if (S.phase === PHASE.BATTLE) {
    if (attackedThisRound()) return T("hint_battle_done");
    if (p.field.chars.some(c => canAttack(c))) return T("hint_battle_attack");
    if (p.field.chars.length) return T("hint_battle_cannot");
    return T("hint_battle_empty");
  }
  return T("hint_end");
}

function setHints(on) {
  U.hints = on;
  U.hintOpen = true;
  PREFS.set("hints", on);
  if (!on) U.hintNoteUntil = performance.now() + 4000;
  if (U.screen === "game") renderHint();
  if (!on) setTimeout(() => { if (U.screen === "game") renderHint(); }, 4100);
}

function renderHint() {
  const box = document.getElementById("hint");
  const note = !U.hints && performance.now() < U.hintNoteUntil;
  const text = U.hints && U.screen === "game" ? hintText() : null;
  if (!text && !note) { box.hidden = true; return; }
  box.hidden = false;
  if (note) box.innerHTML = `<p>${esc(T("hint_off_note"))}</p>`;
  else if (!U.hintOpen) box.innerHTML = `<button type="button" class="hint-chip" data-hint="show" aria-label="${esc(T("hint_show_label"))}">${esc(T("hint_title"))}</button>`;
  else box.innerHTML = `<div class="hint-head"><b>${esc(T("hint_title"))}</b><button type="button" class="hint-x" data-hint="hide" aria-label="${esc(T("hint_hide_label"))}">✕</button></div>
    <p>${esc(text)}</p><button type="button" class="hint-off" data-hint="off">${esc(T("hint_turn_off"))}</button>`;
  box.classList.toggle("collapsed", !note && !U.hintOpen);

  // Beside the board when there is room, otherwise over its bottom-left corner.
  // The wrap is the screen minus any notch, so nothing lands under it.
  const sr = document.getElementById("stage").getBoundingClientRect();
  const wr = document.getElementById("stage-wrap").getBoundingClientRect();
  const gutter = sr.left - wr.left;
  box.classList.toggle("narrow", gutter >= 120 && gutter < 200);
  box.style.maxHeight = wr.height - 16 + "px";
  if (U.phone) {
    // between the two players' health panels at the left
    const opp = document.querySelector("#sideinfo .si-player.opp"), me = document.querySelector("#sideinfo .si-player.me");
    const w = Math.min(gutter - 12, 220);
    const top = opp ? opp.getBoundingClientRect().bottom + 8 : wr.top + 8;
    const bottom = me ? me.getBoundingClientRect().top - 8 : wr.bottom - 8;
    box.classList.add("narrow");
    Object.assign(box.style, { left: wr.left + (gutter - w) / 2 + "px", width: w + "px", top: top + "px", bottom: "", maxHeight: Math.max(40, bottom - top) + "px" });
  } else if (gutter >= 120) {
    const w = Math.min(gutter - 12, U.small ? 220 : 300);
    Object.assign(box.style, { left: wr.left + (gutter - w) / 2 + "px", width: w + "px", top: "", bottom: "" });
    box.style.top = Math.max(wr.top + 8, sr.top + sr.height * 0.5 - box.offsetHeight / 2) + "px";
  } else {
    const w = Math.max(180, Math.min(320, 500 * U.scale));
    Object.assign(box.style, { left: sr.left + 10 + "px", width: w + "px", top: "", bottom: innerHeight - sr.bottom + 72 * U.scale + "px" });
  }
}

// ---------------------------------------------------------------------------
// Phone controls: on a small screen the board's buttons are only a few pixels
// tall, so the main ones are repeated at full size in the space beside the board.
// Each one presses the matching board button, so the rules stay in one place.
// ---------------------------------------------------------------------------
function renderControls() {
  const bar = document.getElementById("controls");
  // measure the screen only when the side buttons might show (measuring forces a full layout)
  const can = U.screen === "game" && S && U.small && !U.tutorial;
  const sr = can ? document.getElementById("stage").getBoundingClientRect() : null;
  const wr = can ? document.getElementById("stage-wrap").getBoundingClientRect() : null;
  const gutter = can ? wr.right - sr.right : 0;
  if (!can || gutter < 88) { bar.hidden = true; document.getElementById("stage").classList.remove("side-controls"); return; }
  const board = document.getElementById("board");
  const btn = (act, cls = "") => {
    const b = board.querySelector(`[data-act="${act}"]`);
    if (!b) return "";
    return `<button type="button" class="btn ${cls}" data-press="${act}" ${b.disabled ? "disabled" : ""}>${esc(b.textContent.trim())}</button>`;
  };
  let h = btn("menu", "btn-small");
  // Full screen hides the browser's bars, which gives the board noticeably more room.
  // Phones that can't do it (iPhone browsers) don't get the button.
  if (document.fullscreenEnabled && !document.fullscreenElement) h += `<button type="button" class="btn btn-small" data-press="fullscreen">⛶ Full screen</button>`;
  if (U.curtain) h += btn("curtain", "btn-primary");
  else if (U.ended) h += btn("camp-next", "btn-primary") + btn("again", U.campaign ? "" : "btn-primary") + btn("camp-map") + btn("tomenu");
  else {
    // the Battle buttons, beside the step buttons (the table's own copies are hidden)
    h += btn("faceall", "danger") + btn("attackgo", "danger") + btn("attackclear") + btn("blockdone", "btn-primary");
    if (U.armed || U.selected || (S.pending?.kind === "target" && !S.pending.required && isHere(S.players[S.pending.owner]))) h += `<button type="button" class="btn" data-press="cancel">Cancel</button>`;
    h += btn("phase", S.phase === PHASE.DRAW ? "btn-primary" : "");
    if (S.phase !== PHASE.END) h += btn("pass");
  }
  bar.hidden = false;
  bar.innerHTML = h;
  document.getElementById("stage").classList.add("side-controls");   // the table's own copies are hidden
  // A slim column against the screen edge, so the buttons stay out of the board's way.
  const w = Math.max(80, Math.min(gutter - 12, 118));
  Object.assign(bar.style, { left: wr.right - w - Math.min(8, (gutter - w) / 2) + "px", width: w + "px", top: wr.top + 6 + "px", height: wr.height - 12 + "px" });
}
document.getElementById("controls").addEventListener("click", e => {
  const b = e.target.closest("[data-press]");
  if (!b) return;
  if (b.dataset.press === "cancel") cancelSomething();
  else if (b.dataset.press === "fullscreen") goFullscreen();
  else document.querySelector(`#board [data-act="${b.dataset.press}"]`)?.click();
});

function goFullscreen() {
  document.documentElement.requestFullscreen?.({ navigationUI: "hide" })
    .then(() => screen.orientation?.lock?.("landscape").catch(() => {}))   // Android keeps it sideways
    .catch(() => {})
    .finally(() => setTimeout(onResize, 200));
}
document.addEventListener("fullscreenchange", () => setTimeout(onResize, 100));

// On a phone held sideways the table's top and bottom strips are cut off (fitStage), so
// each player's health, mana and hand size are shown at the left of the table instead.
// Tapping a player's panel taps their health crystal on the table (to target them).
function renderSideInfo() {
  const box = document.getElementById("sideinfo");
  if (U.screen !== "game" || !S || !U.phone) { box.hidden = true; return; }
  const sr = document.getElementById("stage").getBoundingClientRect();
  const wr = document.getElementById("stage-wrap").getBoundingClientRect();
  const gutter = sr.left - wr.left;
  const board = document.getElementById("board");
  const panel = (p, cls) => {
    const plate = board.querySelector(`.plate[data-player="${p.idx}"]`);
    const state = ["targetable", "attackable", "danger", "critical"].filter(k => plate?.classList.contains(k)).join(" ");
    const tier = lifeTier(p).cls;
    const token = cls === "me" ? board.querySelector('[data-act="token"]') : null;
    const tokenBtn = token ? `<button type="button" class="mana-token si-token" data-si="token" ${token.disabled ? "disabled" : ""} title="${esc(token.title)}">+1</button>` : "";
    return `<div class="si-player ${cls} ${state}" data-player="${p.idx}" style="--pc:${PLAYER_COLORS[p.idx]}" role="button" tabindex="0" aria-label="${esc(p.name)}: ${p.health} health, ${p.mana} of ${p.manaMax} mana, ${p.hand.length} cards in hand">
      <div class="si-life${crackFlash(p.idx) ? " crack-flash" : ""}">${crystalSVG("life-crystal " + tier, Math.min(4, (tier === "low" ? 2 : 0) + (crackFlash(p.idx) ? 2 : 0)))}<b>${Math.max(0, p.health)}</b></div>
      <div class="si-text"><span class="si-name">${esc(p.name)}</span>${hpBarHTML(p)}
        <span class="si-mana">${crystalSVG("mana-crystal lit")}<b>${p.mana}</b>/${p.manaMax}${tokenBtn}</span>
        <span class="si-hand">Hand ${p.hand.length} · Deck ${p.deck.length}</span>${champSide(p)}</div>
    </div>`;
  };
  box.innerHTML = panel(S.players[1 - viewIdx()], "opp") + panel(S.players[viewIdx()], "me");
  box.hidden = false;
  const w = Math.max(96, Math.min(gutter - 10, 200));
  Object.assign(box.style, { left: wr.left + Math.max(4, (gutter - w) / 2) + "px", width: w + "px", top: wr.top + 6 + "px", height: wr.height - 12 + "px" });
}
// A champion's ability on the phone's side panel: a short line; tap it for the details.
function champSide(p) {
  const c = champInfo(p);
  return c ? `<button type="button" class="si-champ${c.lit ? " lv2" : ""}" data-si="champ" data-player="${p.idx}">★ ${c.grows ? "" : "Lv " + c.ch.level + " · "}${esc(c.progress)}</button>` : "";
}
document.getElementById("sideinfo").addEventListener("click", e => {
  const cb = e.target.closest('[data-si="champ"]');
  if (cb) { e.stopPropagation(); showChampion(S.players[Number(cb.dataset.player)]); return; }
  if (e.target.closest('[data-si="token"]')) { document.querySelector('#board [data-act="token"]')?.click(); return; }
  const p = e.target.closest(".si-player");
  if (p) document.querySelector(`#board .plate[data-player="${p.dataset.player}"]`)?.click();
});

// Held upright, a phone shows the board very small. Suggest turning it sideways,
// but let people carry on if their screen won't rotate.
let portraitOk = false;
function renderRotate() {
  const el = document.getElementById("rotate");
  const upright = innerWidth < innerHeight && innerWidth < 700;
  el.hidden = U.screen !== "game" || !upright || portraitOk;
}
document.getElementById("rotate").addEventListener("click", e => {
  if (!e.target.closest("[data-upright]")) return;
  portraitOk = true;
  renderRotate();
});

document.getElementById("hint").addEventListener("click", e => {
  const b = e.target.closest("[data-hint]");
  if (!b) return;
  if (b.dataset.hint === "hide") U.hintOpen = false;
  else if (b.dataset.hint === "show") U.hintOpen = true;
  else if (b.dataset.hint === "off") { setHints(false); return; }
  renderHint();
});

// ---------------------------------------------------------------------------
// First visit
// ---------------------------------------------------------------------------
function showWelcome() {
  PREFS.set("welcomed", true);
  openModal(`<div class="welcome"><h2 id="modal-title">Welcome to Shardfall</h2>
    <p class="sub">New to card games? Start here.</p>
    <p>The tutorial teaches you by playing a short game, one step at a time. It takes about five minutes.</p>
    <div class="detail-actions">
      <button type="button" class="btn btn-primary" data-w="tutorial">Start the tutorial</button>
      <button type="button" class="btn" data-w="guide">Read How to play</button>
    </div>
    <button type="button" class="link-btn" data-close>Skip, I know how to play</button></div>`);
}
// Its buttons (data-w) are answered by the one #modal click handler in js/panels.js.

// ---------------------------------------------------------------------------
// How to play: guide.html is the one copy of the guide. It opens as its own page
// for sharing, and inside the game its main section is shown on the guide screen.
// ---------------------------------------------------------------------------
function showGuide() {
  if (U.screen === "game") { U.guideReturn = "game"; clearTimeout(U.aiTimer); }
  else U.guideReturn = "menu";
  showScreen("guide");
}

let guideLoaded = false;
async function loadGuide() {
  const box = document.getElementById("guide-content");
  if (guideLoaded) { box.scrollTop = 0; return; }
  try {
    const res = await fetch("guide.html", { cache: "no-cache" });
    if (!res.ok) throw new Error(res.status);
    const doc = new DOMParser().parseFromString(await res.text(), "text/html");
    box.innerHTML = doc.getElementById("guide-main").innerHTML;
    // The guide's own "start the tutorial" links start it in place here.
    box.querySelectorAll('a[href$="#tutorial"]').forEach(a => a.addEventListener("click", ev => { ev.preventDefault(); startTutorial(); }));
    fillGuide(box, DATA);
    guideLoaded = true;
  } catch {
    box.innerHTML = `<p>The guide could not be loaded. You can read it at <a href="guide.html">guide.html</a>.</p>`;
  }
}
