// Pop-up windows: the modal box, card details, the game menu, choices, the full battle log,
// and Settings. Split out of js/ui.js; loaded after it (GAME_SCRIPTS in js/data.js).

// ---------------------------------------------------------------------------
// Modals
// ---------------------------------------------------------------------------
let modalOpenedAt = -1e9;   // when the pop-up opened: the dark backdrop ignores a tap for a moment after (a double tap must not open and close it)
let modalOpener = null;   // what had keyboard focus before the pop-up opened, so closing can give it back
function openModal(html, { dismissable = true } = {}) {
  if ($("#modal").hidden) modalOpener = document.activeElement;   // a pop-up replacing a pop-up keeps the first opener
  $("#modal-content").innerHTML = html;
  $("#menu").classList.toggle("behind-map", !!$("#modal-content .star-map"));   // the star map has the menu's sky to itself
  if ($("#modal").hidden) modalOpenedAt = performance.now();
  $("#modal").hidden = false;
  $("#modal").dataset.dismissable = dismissable ? "1" : "";
  const first = $("#modal-content").querySelector("button");
  first?.focus({ preventScroll: true });
}
// Closing by Escape, a tap outside or the phone's Back: the same as the window's own Back button.
// The campaign's windows (marked data-dismiss-to-map) go back to the star map, or, with a stage's number there,
// to that world's trail, not to the menu.
function dismissModal() {
  const to = $("#modal-content").querySelector("[data-dismiss-to-map]")?.dataset.dismissToMap;
  if (to) showTrail(Number(to));
  else if (to === "") showCampaign();
  else closeModal();
}
function closeModal() {
  $("#modal").hidden = true;
  $("#modal-content").innerHTML = "";
  $("#menu").classList.remove("behind-map");
  openModal.choose = false;
  const back = modalOpener; modalOpener = null;
  if (back && back !== document.body && document.contains(back)) back.focus({ preventScroll: true });
}

function skillRows(c) {
  return (c.skills || []).map(s => {
    const sk = DATA.skills[s];
    return `<div class="detail-skill"><span class="icon">${skillIconHTML(sk)}</span><span><b>${esc(s)}</b> · ${esc(sk?.desc || "")}</span></div>`;
  }).join("");
}

// "Tribe: Human, Monkey · Class: Master": what a character is and what it does.
function kindsLine(c) {
  if (c.type !== "Character" || !(c.tribes?.length || c.classes?.length)) return "";
  const part = (label, list, kind) => list?.length ? `<span class="kinds-part"><b>${label}</b> ${list.map(n => `${tagBadge(kind, n)}${esc(n)}`).join(", ")}</span>` : "";
  return `<p class="kinds">${part(c.tribes?.length > 1 ? "Tribes" : "Tribe", c.tribes, "tribe")}${part(c.classes?.length > 1 ? "Classes" : "Class", c.classes, "class")}</p>`;
}
function showDetail(c, ctx = {}) {
  let actions = "", extra = "";
  if (ctx.field && c.owner != null && findChar(c.uid)) {
    const st = stats(c), raw = rawStats(c);
    extra += `<div class="statline"><span class="a">${st.a}</span><span class="h">${Math.max(0, raw.h)}</span></div>`;
    if (c.equipped?.length) extra += `<p><b>Equipped:</b> ${c.equipped.map(e => `${esc(e.name)} (+${e.attack}/+${e.health})`).join(", ")}</p>`;
    if (st.parry && !hasSkill(c, "Parry")) extra += `<p>Has Parry from an area.</p>`;
    if (c.disabled) extra += `<p class="reason">Disabled: this character has no abilities.</p>`;
  }
  if (ctx.hand && humanTurn() && S.players[viewIdx()] === active()) {
    const blocker = playBlocker(c);
    if (blocker) actions = `<p class="reason">${esc(blocker)}</p>`;
    else if (c.type === "Equipment") {
      const p = active();
      const btns = [];
      if (crewOf(p).length) btns.push(`<button type="button" class="btn btn-primary" data-m="arm" data-uid="${c.uid}">Equip to a character</button>`);
      if (backlineCount(p) < RULES.maxBackline && p.mana >= playCost(c, p)) btns.push(`<button type="button" class="btn" data-m="tofield" data-uid="${c.uid}">Save it on the ${esc(BACKLINE())}</button>`);
      actions = `<div class="detail-actions">${btns.join("")}</div>`;
    } else actions = `<div class="detail-actions"><button type="button" class="btn btn-primary" data-m="play" data-uid="${c.uid}">Play for ${playCost(c)} mana</button></div>`;
  }
  if (counterKinds(c)) extra += `<p class="reason">Counter spell: you can't play it on your own turn. When the other player plays a card it can stop, the game asks you. It costs mana you left unspent on your turn.</p>`;
  const ability = c.ability;
  const spellFx = c.type === "Spell" && EFFECTS[c.id]?.target ? EFFECTS[c.id] : null;
  const spellKind = spellFx ? (spellFx.intent === "help" ? " · Buff spell" : " · Curse spell") : "";
  openModal(`<div class="detail">
    ${cardHTML(c, ctx.field && findChar(c.uid) ? { field: true } : {})}
    <div class="detail-text">
      <div><h2 id="modal-title">${esc(c.name)}</h2><p class="sub">${esc(c.type)} · ${esc(c.rarity)} · ${esc(fractureLabel(c))} · ${c.manaCost} mana${spellKind}</p>${kindsLine(c)}</div>
      ${ability ? `<p class="ability">${esc(ability)}</p>` : ""}
      ${c.signatureOf ? `<p class="sub">${inkText("★")} ${esc(T("detail_signature", { champion: DATA.cardsById[c.signatureOf].name }))}</p>` : ""}
      ${loreHTML(c)}
      ${skillRows(c)}
      ${extra}
      ${actions}
      <div class="detail-actions"><button type="button" class="btn btn-small" data-close>Close</button></div>
    </div>
  </div>`);
}

function showGrave(p) {
  openModal(`<h2 id="modal-title">${esc(p.name)}'s graveyard</h2><p class="sub">${p.grave.length} card${p.grave.length === 1 ? "" : "s"}</p>
    <div class="modal-cards">${p.grave.length ? p.grave.map(c => `<button type="button" data-m="detail" data-uid="${c.uid}">${cardHTML(c)}</button>`).join("") : "<p>Nothing here yet.</p>"}</div>
    <div class="detail-actions" style="margin-top:16px"><button type="button" class="btn btn-small" data-close>Close</button></div>`);
}

// The "choose a card" window. Its clicks are handled by the one #modal handler below (data-pick,
// data-opt); what has been picked so far lives in openModal.choose while the window is open.
function showChoose() {
  openModal("", { dismissable: false });
  openModal.choose = { picked: new Set() };
  drawChoose();
}
function drawChoose() {
  const pd = S.pending, picked = openModal.choose.picked;
  const options = pd.options || [{ id: "ok", label: "Confirm" }];
  const needPick = CHOICES[pd.resolve]?.needsPick !== false;
  // Shard Sift shows a whole hand: on a phone its cards take the biggest size that fits (.sift-cards, css/style.css).
  const n = pd.cards.length;
  const row = pd.resolve === "sift" ? `<div class="modal-cards sift-cards" style="--n:${n};--n2:${Math.ceil(n / 2)};--n3:${Math.ceil(n / 3)}">` : `<div class="modal-cards">`;
  $("#modal-content").innerHTML = `<h2 id="modal-title">${esc(pd.title)}</h2><p class="sub">${esc(pd.prompt)}</p>
      ${row}${pd.cards.map(c => `<button type="button" class="${picked.has(c.uid) ? "picked" : ""}" data-pick="${c.uid}">${cardHTML(c)}</button>`).join("")}</div>
      <div class="detail-actions" style="margin-top:16px">${options.map(o => `<button type="button" class="btn${o === options[0] ? " btn-primary" : ""}" data-opt="${o.id}" ${needPick && !picked.size && pd.required ? "disabled" : ""}>${esc(o.label)}</button>`).join("")}
      ${pd.required ? "" : `<button type="button" class="btn btn-small" data-opt="__skip">Skip</button>`}</div>`;
}
function chooseClick(t) {
  const pd = S.pending, picked = openModal.choose.picked;
  // Shard Sift opens as a match starts: the second tap of a double tap on Begin, Start or Play again
  // must not pick a card or press Done (the same first moment as on the table, js/input.js).
  if (pd?.resolve === "sift" && performance.now() - U.matchAt < 350) return;
  const pick = t.closest("[data-pick]");
  if (pick) {
    const uid = Number(pick.dataset.pick);
    if (picked.has(uid)) picked.delete(uid);
    else { if (picked.size >= (pd.pick || 1)) picked.delete(picked.values().next().value); picked.add(uid); }
    drawChoose(); return;
  }
  const opt = t.closest("[data-opt]");
  if (!opt) return;
  const picks = [...picked];
  if (pd.resolve === "sift" && picks.length && !REDUCED_MOTION) { playSiftShow(picks); return; }   // js/sift-show.js: sifts them, then shows it
  closeModal();
  if (opt.dataset.opt === "__skip") act(() => move("choose", [], null));
  else act(() => move("choose", picks, opt.dataset.opt));
}

// The on/off switches in Settings, in the order they show. Each one is a U field saved under the same
// key (add the key to SAVE_KEYS in js/saves.js), its words in data/ui_text.csv ({state} is filled in),
// and anything to do once it has flipped. A new switch is one entry here.
const SWITCHES = [
  { set: "hints", key: "hints", words: "settings_hints", flip: () => setHints(!U.hints) },
  { set: "log", key: "showLog", words: "settings_log", state: on => T(on ? "shown" : "hidden"), after: () => { if (U.screen === "game") render(); } },
  { set: "popup", key: "popup", words: "settings_popup", tip: "settings_popup_tip", after: () => { if (U.screen === "game") render(); } },
  { set: "fx", key: "heavyFx", words: "settings_fx", tip: "settings_fx_tip", after: () => { applyHeavyFx(); if (U.screen === "menu") { storm.stop(); storm.start(); } } },
  { set: "flow", key: "autoFlow", words: "settings_flow", tip: "settings_flow_tip" },
  { set: "passcheck", key: "passCheck", words: "settings_passcheck", tip: "settings_passcheck_tip" },
];
function switchButton(w) {
  const on = U[w.key], state = w.state ? w.state(on) : T(on ? "on" : "off");
  return `<button type="button" class="btn" data-set="${w.set}" aria-pressed="${on}"${w.tip ? ` title="${esc(T(w.tip))}"` : ""}>${esc(T(w.words, { state }))}</button>`;
}
function flipSwitch(w) {
  if (w.flip) w.flip();
  else { U[w.key] = !U[w.key]; PREFS.set(w.key, U[w.key]); }
  w.after?.();
  showSettings();
}

// Settings: the switches, the computer's speed and the board skin. Opened from the main menu or the game menu.
function showSettings() {
  const sw = id => switchButton(SWITCHES.find(w => w.set === id));
  openModal(`<h2 id="modal-title">${esc(T("settings_title"))}</h2>
    <div class="menu-list">
      ${sw("hints")}
      ${sw("log")}
      <button type="button" class="btn" data-set="speed" title="${esc(T("settings_speed_tip"))}">${esc(T("settings_speed", { speed: AI_SPEEDS[U.aiSpeed].name }))}</button>
      ${SWITCHES.filter(w => !["hints", "log"].includes(w.set)).map(switchButton).join("\n      ")}
    ${U.screen === "game" ? `<button type="button" class="btn" data-set="readlog">${esc(T("settings_readlog"))}</button>` : ""}
      ${U.screen === "menu" ? `<button type="button" class="btn" data-set="intro">${esc(T("settings_intro"))}</button>` : ""}
      <button type="button" class="btn" data-set="savecode" title="${esc(T("settings_savecode_tip"))}">${esc(T("settings_savecode"))}</button>
    </div>
    <div class="menu-skins"><h3>${esc(T("settings_board"))}</h3><div class="skin-list compact">${skinButtons("data-skin")}</div></div>${cardBackChoice()}
    <div class="detail-actions"><button type="button" class="btn btn-primary" data-set="done">${esc(T(U.screen === "game" ? "settings_back_to_menu" : "settings_done"))}</button></div>`);
}

// Save code (js/saves.js): your progress and settings as one line of text, to carry them to
// another device or browser, or to keep a copy.
function showSaveCode() {
  openModal(`<h2 id="modal-title">${esc(T("save_title"))}</h2>
    <p>${esc(T("save_intro"))}</p>
    <textarea id="save-code-out" class="save-code" readonly rows="3" aria-label="Your save code">${esc(exportSave())}</textarea>
    <div class="detail-actions"><button type="button" class="btn" data-set="copycode">${esc(T("save_copy"))}</button></div>
    <h3>${esc(T("save_load_title"))}</h3>
    <p>${esc(T("save_load_intro"))}</p>
    <textarea id="save-code-in" class="save-code" rows="3" aria-label="Save code to load" placeholder="SHARDFALL1:…"></textarea>
    <p id="save-code-msg" class="save-code-msg" role="status"></p>
    <div class="detail-actions"><button type="button" class="btn" data-set="loadcode">${esc(T("save_load"))}</button><button type="button" class="btn btn-primary" data-set="settings">${esc(T("save_back"))}</button></div>`);
}
// Copies a text box's words. If the browser won't allow it, the text is left selected to copy by hand.
async function copyFromBox(box) {
  try { await navigator.clipboard.writeText(box.value); }
  catch { box.select(); try { document.execCommand("copy"); } catch { /* selected for copying by hand */ } }
}
function saveCodeMessage(text) { const m = byId("save-code-msg"); if (m) m.textContent = text; }
async function copySaveCode() {
  const box = byId("save-code-out");
  await copyFromBox(box);
  saveCodeMessage(T("save_copied"));
}
function loadSaveCode(btn) {
  const code = byId("save-code-in").value;
  const check = readSaveCode(code);
  if (check.error) { saveCodeMessage(check.error); return; }
  if (!tapConfirmed(btn)) {   // a second press confirms, since this replaces everything saved here
    btn.textContent = T("save_sure");
    saveCodeMessage(T("save_sure_text"));
    return;
  }
  const error = importSave(code);
  if (error) { saveCodeMessage(error); return; }
  saveCodeMessage(T("save_loaded"));
  setTimeout(() => location.reload(), 700);
}

// ---------------------------------------------------------------------------
// Bug report: if the game hits an error, offer the player a report to copy and send. It holds the
// error, which screen was open, and the match so far as its setup and move list, so the match can
// be replayed exactly (node tools/replay-report.js <file>).
// ---------------------------------------------------------------------------
let bugShown = false;
function bugReport(err) {
  const lines = String(err?.stack || "").split("\n").slice(0, 6).map(l => l.trim());
  const report = {
    kind: "shardfall-bug-report", version: DATA.version, when: new Date().toISOString(),
    error: String(err?.message || err || "unknown error"), where: lines,
    screen: U?.screen, tutorial: !!U?.tutorial, browser: navigator.userAgent,
    match: S?.setup ? matchRecord() : null,
    lastLog: (S?.log || []).slice(-25),
  };
  return JSON.stringify(report);
}
function showBugReport(err) {
  if (bugShown) return;   // one report per visit; later errors are usually the same one
  bugShown = true;
  let text;
  try { text = bugReport(err); } catch (e) { text = JSON.stringify({ kind: "shardfall-bug-report", error: String(err?.message || err), reportError: e.message }); }
  openModal(`<h2 id="modal-title">${esc(T("bug_title"))}</h2>
    <p>${esc(T("bug_text"))}</p>
    <textarea id="bug-report" class="save-code" readonly rows="4" aria-label="Bug report">${esc(text)}</textarea>
    <p id="bug-msg" class="save-code-msg" role="status"></p>
    <div class="detail-actions"><button type="button" class="btn" data-bug="copy">${esc(T("bug_copy"))}</button><button type="button" class="btn btn-primary" data-bug="close">${esc(T("bug_close"))}</button></div>`);
}
async function bugClick(b) {
  if (b.dataset.bug === "close") { closeModal(); return; }
  const box = byId("bug-report");
  await copyFromBox(box);
  byId("bug-msg").textContent = T("bug_copied");
}
window.addEventListener("error", e => { if (e.error) showBugReport(e.error); });
window.addEventListener("unhandledrejection", e => showBugReport(e.reason));

function showGameMenu() {
  const canUndo = U.undo.length && humanTurn();
  if (U.tutorial) {
    openModal(`<h2 id="modal-title">${esc(T("gamemenu_tutorial_title"))}</h2>
      <div class="menu-list">
        <button type="button" class="btn" data-m="resume">${esc(T("gamemenu_resume"))}</button>
        <button type="button" class="btn" data-m="restart">${esc(T("gamemenu_tutorial_restart"))}</button>
        <button type="button" class="btn" data-m="rules">${esc(T("gamemenu_rules"))}</button>
        <button type="button" class="btn" data-m="mainmenu">${esc(T("gamemenu_tutorial_leave"))}</button>
      </div>`);
    return;
  }
  openModal(`<h2 id="modal-title">${esc(T("gamemenu_title"))}</h2>
    <div class="menu-list">
      <button type="button" class="btn" data-m="resume">${esc(T("gamemenu_resume"))}</button>
      <button type="button" class="btn" data-m="restart">${esc(T("button_restart"))}</button>
      <button type="button" class="btn" data-m="settings">${esc(T("gamemenu_settings"))}</button>
      <button type="button" class="btn" data-m="log">${esc(T("gamemenu_log"))}</button>
      <button type="button" class="btn" data-m="almanac">${esc(T("button_almanac"))}</button>
      <button type="button" class="btn" data-m="rules">${esc(T("gamemenu_rules"))}</button>
      <button type="button" class="btn" data-m="mainmenu">${esc(T("button_main_menu"))}</button>
    </div>
    <div class="dev"><h3>${esc(T("gamemenu_testing"))}</h3><div class="row">
      <button type="button" class="btn btn-small" data-m="undo" ${canUndo ? "" : "disabled"}>${esc(T("gamemenu_undo", { n: U.undo.length }))}</button>
      <button type="button" class="btn btn-small" data-m="mana" ${humanTurn() ? "" : "disabled"}>${esc(T("gamemenu_mana"))}</button>
      <button type="button" class="btn btn-small" data-m="qadraw" ${humanTurn() ? "" : "disabled"}>${esc(T("gamemenu_draw"))}</button>
    </div></div>`);
}

// The pop-up window's one click handler: one branch per kind of button, whichever file opened the
// window. Each branch calls a function that lives with its window (the deck builder's in
// js/decks.js, the campaign's in js/campaign.js). Add a branch here for a new kind of button;
// never a second click handler on the window (a duplicate once made a click count twice).
$("#modal").addEventListener("click", e => {
  const t = e.target;
  if (t.classList.contains("modal-backdrop") && performance.now() - modalOpenedAt < 400) return;   // the second tap of a quick double tap
  if (t.closest("[data-close]") && $("#modal").dataset.dismissable) { dismissModal(); return; }
  if (openModal.choose && t.closest("[data-pick],[data-opt]")) { chooseClick(t); return; }
  const bug = t.closest("[data-bug]");
  if (bug) { bugClick(bug); return; }
  const nd = t.closest("[data-new]");   // "Create your own deck" (js/decks.js)
  if (nd) { newDeckFrom(nd.dataset.new); return; }
  const dc = t.closest("[data-dc]");   // deck codes: paste one, copy one, use one (js/decks.js)
  if (dc) { if (dc.dataset.dc === "paste") showDeckCode(false); else deckCodeClick(dc); return; }
  const bld = t.closest("[data-bld]");   // deck builder: save, discard or delete (js/decks.js)
  if (bld) { builderChoice(bld.dataset.bld); return; }
  const camp = t.closest("[data-camp],[data-camp-go],[data-camp-back],[data-camp-close],[data-camp-deck],[data-camp-reset],[data-camp-skip],[data-camp-ending]");
  if (camp) { campaignClick(camp); return; }   // the campaign windows (js/campaign.js)
  const trail = t.closest("[data-trail],[data-trail-fight],[data-trail-prize],[data-trail-use],[data-camp-trail]");
  if (trail) { trailClick(trail); return; }   // the trails (js/trail-map.js)
  const w = e.target.closest("[data-w]");   // the welcome window (showWelcome() in js/help.js)
  if (w) { closeModal(); if (w.dataset.w === "tutorial") startTutorial(); else showGuide(); return; }
  const skin = e.target.closest("[data-skin]");
  if (skin) { setSkin(skin.dataset.skin); render(); showSettings(); return; }
  const back = e.target.closest("[data-back]");
  if (back) { setCardBack(back.dataset.back); showSettings(); return; }
  const set = e.target.closest("[data-set]");
  if (set) {
    const w = SWITCHES.find(x => x.set === set.dataset.set);
    if (w) flipSwitch(w);
    else if (set.dataset.set === "speed") { const ids = Object.keys(AI_SPEEDS); U.aiSpeed = ids[(ids.indexOf(U.aiSpeed) + 1) % ids.length]; PREFS.set("aiSpeed", U.aiSpeed); showSettings(); }
    else if (set.dataset.set === "readlog") showLog();
    else if (set.dataset.set === "intro") { closeModal(); playIntro(); }
    else if (set.dataset.set === "savecode") showSaveCode();
    else if (set.dataset.set === "copycode") copySaveCode();
    else if (set.dataset.set === "loadcode") loadSaveCode(set);
    else if (set.dataset.set === "settings") showSettings();
    else if (U.screen === "game") showGameMenu();
    else closeModal();
    return;
  }
  const b = e.target.closest("[data-m]");
  if (!b) return;
  const m = b.dataset.m, uid = Number(b.dataset.uid);
  if (m === "detail") { const c = findCard(uid); if (c) showDetail(c); return; }
  // Restart and Main menu throw the match away, so the first press only asks (a second press goes ahead).
  if ((m === "restart" || m === "mainmenu") && U.screen === "game" && S && !S.over && !tapConfirmed(b)) {
    b.textContent = T(m === "restart" ? "gamemenu_restart_sure" : "gamemenu_leave_sure");
    return;
  }
  closeModal();
  if (m === "play") act(() => move("play", uid));
  else if (m === "arm") { U.armed = { uid, from: "hand" }; render(); }
  else if (m === "tofield") act(() => move("play", uid, { toField: true }));
  else if (m === "restart") U.tutorial ? startTutorial() : U.campaign ? campaignAgain() : startGame();
  else if (m === "settings") showSettings();
  else if (m === "log") showLog();
  else if (m === "passok") act(() => move("end"));
  else if (m === "passnever") { U.passCheck = false; PREFS.set("passCheck", false); act(() => move("end")); }
  else if (m === "almanac") { U.almanacReturn = "game"; clearTimeout(U.aiTimer); showScreen("almanac"); }
  else if (m === "rules") showGuide();
  else if (m === "mainmenu") { endTutorial(); clearTimeout(U.aiTimer); U.menuView = "home"; showScreen("menu"); }
  else if (m === "undo") { if (U.undo.length) { S = U.undo.pop(); if (S.histLen != null) U.hist.length = Math.min(U.hist.length, S.histLen); U.selected = null; U.armed = null; U.ended = S.over; render(); } }
  else if (m === "mana") act(() => move("testMana"));
  else if (m === "qadraw") act(() => move("testDraw"));
});
