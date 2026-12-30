// Shardfall interface core: the screen state U, fast redraws, actions, screens and phone layout.
// The table's drawing is js/board.js, input js/input.js (menu: js/menu.js, storm.js).
// How the table fits the screen, and its phone layout, are in js/layout.js.
//
// Short names used in the interface code (js/engine.js lists the rules ones: S, p, c, pd, fx):
//   U    what the screen is showing: current screen, selected attacker, timers, settings
//   L    where things sit on the table, in table units (js/layout.js)
//   $    finds one element on the page, like $("#board")
//   act  runs a player's move through the rules, saves an undo step, redraws the board

// ---------------------------------------------------------------------------
// Seats: who controls each player. Ask these, never "is it not the computer?": in Play a Friend
// the other player is a person, but not at this screen.
// ---------------------------------------------------------------------------
//   "here"      a person at this screen        "computer"  js/ai.js plays it
//   "away"      a friend playing from another browser (Play a Friend, later: a player with away set)
const seatControl = p => (p.isAI ? "computer" : p.away ? "away" : "here");
const isHere = p => !!p && seatControl(p) === "here";
// The seat drawn at the bottom of the table: the one person here, or (two players on one device)
// whoever is holding the device (U.seat; the pass-the-device screen hands it over, checkHandOver in
// js/board.js).
function viewIdx() {   // asked for every card on every redraw, so it builds no lists
  const [a, b] = S.players, ha = isHere(a), hb = isHere(b);
  if (ha && hb) return U.seat ?? S.active;
  return ha && !hb ? 0 : hb && !ha ? 1 : S.active;
}

// ---------------------------------------------------------------------------
// Kinds of match, in one place. matchType() names the match being played; its row says how the
// screen treats it. A new kind of match (a shake-up mode, Play a Friend) is one new row here.
//   curtain    the "pass the device" screen between turns (two players on one device)
//   progress   counts toward mastery and first-win badges
//   trophies   can win trophies, and counts in each deck's record (the small fights on a trail are too easy for them)
//   speech     the computer's champion speaks during the match
//   coached    the tutorial runs the match: no hints, no drawing by itself, no "pass early?"
//              question, no end screen or final-blow effect, and the Trainer's moves are scripted
// ---------------------------------------------------------------------------
const MATCH_TYPES = {
  ai:       { curtain: false, progress: true,  trophies: true,  speech: true,  coached: false },   // Quick Match
  campaign: { curtain: false, progress: true,  trophies: true,  speech: true,  coached: false },
  trail:    { curtain: false, progress: true,  trophies: false, speech: true,  coached: false },   // a small fight on the way to a champion
  hotseat:  { curtain: true,  progress: false, trophies: false, speech: false, coached: false },   // Two Players
  tutorial: { curtain: false, progress: false, trophies: false, speech: false, coached: true },
};
// (The tutorial's own layout, its coach panel and its game menu, still ask U.tutorial directly:
// those are about the tutorial's screen, not about how a kind of match behaves.)
const matchType = () => (U.tutorial ? "tutorial" : U.campaign ? (U.campaign.stop ? "trail" : "campaign") : S?.mode || "ai");
const matchRule = key => !!MATCH_TYPES[matchType()]?.[key];

// A piece's place (and size, when it has one) from L, as a style.
const boxStyle = b => `left:${b.x}px;top:${b.y}px` + (b.w ? `;width:${b.w}px;height:${b.h}px` : "");

// Heavy effects off (Settings): the html element gets "light-fx", and css/style.css stops the
// looping background effects. js/storm.js holds the menu's falling shards still too.
const applyHeavyFx = () => document.documentElement.classList.toggle("light-fx", !U.heavyFx);

// Dozing: after DOZE_MS with no input and nothing happening, every looping effect pauses
// (html.doze in css/style.css; js/storm.js stops the menu's falling shards), so a device can
// rest while the player thinks. Any input, or any game event (the computer's moves), wakes it.
const DOZE_MS = 20000;
let dozeTimer = 0;
function wake() {
  if (document.documentElement.classList.contains("doze")) {
    document.documentElement.classList.remove("doze");
    if (U.screen === "menu") { storm.start(); starMap?.go(); }
  }
  clearTimeout(dozeTimer);
  dozeTimer = setTimeout(() => {
    document.documentElement.classList.add("doze");
    storm.stop();
  }, DOZE_MS);
}
for (const ev of ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"]) addEventListener(ev, wake, { passive: true });
onGameEvent(() => wake());
setTimeout(wake, 0);   // start counting once every script has loaded

// The board is drawn in regions (the scenery, each player's plate, each side of the table, the
// middle band, the buttons, the log, the end screen). render() marks where each region starts
// with RG(name); a region whose HTML is the same as last time is not touched at all. Each region
// is a wrapper that takes no space of its own (display: contents), so the pieces inside are laid
// out on the board exactly as before.
const RG = name => `\u0000${name}\u0000`;
function renderRegions(board, h) {
  const parts = h.split("\u0000");   // [scenery, name, html, name, html, ...]
  const regions = [["scenery", parts[0]]];
  for (let i = 1; i < parts.length; i += 2) regions.push([parts[i], parts[i + 1] || ""]);
  if (board.dataset.regions !== regions.map(r => r[0]).join(",")) {
    board.innerHTML = regions.map(([name]) => `<div class="rg" data-rg="${name}"></div>`).join("");
    board.dataset.regions = regions.map(r => r[0]).join(",");
  }
  for (const [name, html] of regions) {
    const box = board.querySelector(`:scope > [data-rg="${name}"]`);
    if (box.__src === html) continue;
    box.__src = html;
    patchChildren(box, html);
  }
}

// Redraws a container from new HTML, but keeps every piece that hasn't changed. The board is
// described from scratch after every move; rebuilding all of it made the browser restyle and
// lay out every card each time, which was slow on phones. Each top-level piece is matched by
// its card (data-uid) or its kind and order, and is only replaced when its HTML differs.
// A kept piece also keeps any animation it is in the middle of.
function patchChildren(box, html) {
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  const keyOf = (el, seen) => {
    const base = (el.className && typeof el.className === "string" ? el.className.split(" ")[0] : el.tagName) + (el.dataset?.uid ? ":" + el.dataset.uid : el.dataset?.player ? ":p" + el.dataset.player : "");
    const n = seen.get(base) || 0;
    seen.set(base, n + 1);
    return base + "#" + n;
  };
  const old = new Map();
  { const seen = new Map(); for (const el of box.children) old.set(keyOf(el, seen), el); }
  const seen = new Map(), keep = new Set();
  const want = [...tpl.content.children].map(el => {
    const html = el.outerHTML, o = old.get(keyOf(el, seen));
    if (o && o.__html === html && !keep.has(o)) { keep.add(o); return o; }
    // A character on the table whose look changed is updated in place, not rebuilt: a rebuilt card
    // flickered (attackers seemed to vanish and come back while blocking), and a tap that landed
    // while its card was being rebuilt was lost (the owner's playtest, 2 Dec 2026).
    if (o && !keep.has(o) && o.tagName === el.tagName && el.classList.contains("field-card") && o.classList.contains("field-card")) {
      morphInto(o, el);
      o.__html = html;
      keep.add(o);
      return o;
    }
    el.__html = html;
    return el;
  });
  for (const el of [...box.children]) if (!keep.has(el)) el.remove();
  want.forEach((el, i) => { if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null); });
}

// Makes element o look like el, keeping o itself: its attributes are copied over and its
// children are patched the same way (unchanged pieces kept). Used for table characters.
function morphInto(o, el) {
  for (const a of [...o.attributes]) if (!el.hasAttribute(a.name)) o.removeAttribute(a.name);
  for (const a of [...el.attributes]) if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value);
  for (const c of o.children) if (c.__html == null) c.__html = withoutArt(c.outerHTML);   // so an unchanged card face is kept
  const onlyElements = [...el.childNodes].every(n => n.nodeType === 1);
  if (onlyElements) patchChildren(o, el.innerHTML);
  else if (withoutArt(o.innerHTML) !== el.innerHTML) o.innerHTML = el.innerHTML;
}

// The screen state: everything the screen remembers that isn't the game itself (that is S). EVERY
// field is listed here with its starting value, even ones only one file uses, so this is the one
// place to see what U holds. Add a new field here, not with a first "U.x = ..." in another file.
// The board look to start with. "looks" is the board update a saved choice was made in: 4 is Two Worlds
// (23 Dec 2026), the main board since. Someone who had picked another board before that keeps it, but
// the old main board (crystal) moves on to the new one.
function startSkin() {
  const looks = PREFS.get("looks"), board = PREFS.get("board");
  return (looks === 4 && board) || (looks === 3 && board && board !== "crystal" ? board : "worlds");
}
const U = {
  screen: "menu",
  deckId: DATA.decks[PREFS.get("deck")] ? PREFS.get("deck") : DATA.deckOrder[0],   // a starter or a saved custom deck
  mode: "ai",
  selected: null,        // uid of the attacker being aimed, or the blocker being placed (js/battle.js)
  plan: [],              // the attackers picked this Battle, not sent yet (js/battle.js)
  blocks: [],            // the blocks picked, not sent yet (js/battle.js)
  armed: null,           // { uid, from: "hand" | "field" } equipment waiting for a character
  curtain: false,        // the pass-the-device screen is up (two players on one device)
  seat: null,            // two players on one device: the player holding it now (null before the first hand-over)
  turnTaken: 0,          // the round in which the player whose turn it is last took the device ("back to your turn")
  ended: false,
  aiTimer: null,
  undo: [],
  spawn: new Map(), hits: new Map(), lunges: new Map(), drawn: new Map(),
  almanacTab: "cards", almanacFilter: "All", almanacReturn: "menu", guideReturn: "menu",
  scale: 1,
  tutorial: null,        // the running tutorial (js/tutorial.js), if any
  skin: startSkin(),     // board look (SKINS in js/board.js), chosen in Settings
  turnColor: null,       // player whose color the turn crystal shows (it changes when the falling shard lands)
  manaSeen: [], manaSpent: [],   // last mana shown per player, and crystals just spent
  lungeVec: new Map(),   // uid -> how far an attacker swoops toward its target
  arriving: new Map(),   // uid -> until when a showcased card is still on its way to the table
  beatSkip: null,       // skips the pause before a fight (js/suspense.js, js/battle.js)
  blowWait: null,       // when the latest blow lands on screen (js/table-effects.js)
  busyUntil: 0,          // the computer waits for big animations to finish (js/fx.js)
  stats: null, endBadges: [], dragAttackAt: -1e9, matchAt: -1e9, castCard: null, castAt: -1e9,   // the card just played, and when
  lungeAt: 0,
  turnLandedAt: 0,
  hints: PREFS.get("hints", true),
  showLog: PREFS.get("showLog", true),     // the battle log panel on the table (Settings)
  autoFlow: PREFS.get("autoFlow", true),   // draw automatically, skip a Battle with nothing to do (Settings)
  passCheck: PREFS.get("passCheck", true), // ask before passing with moves left (Settings)
  // the always-on looping effects (Settings). Phones and tablets start with them off: they make
  // a phone redraw the screen all the time, which warms it up. A player's own choice is kept.
  heavyFx: PREFS.get("heavyFx", !matchMedia("(pointer: coarse)").matches),
  popup: PREFS.get("popup", false),        // the pop-up table (Settings; js/popup.js)
  popHold: new Map(),    // pop-up table: uid -> until when a character stays standing (it is in a fight)
  popAway: new Map(),    // pop-up table: uid -> until when its figure is off attacking (js/popup-attacks.js)
  popShown: new Set(),   // pop-up table: champions whose whole attack was already shown this match
  nextFight: null,       // the fight about to be played: { uid, kills } (js/suspense.js)
  popLate: new Map(),    // pop-up table: uid -> ms a card just played waits before its character pops up
  popPeek: null,         // pop-up table: the uid the pointer is over, on a crowded side
  popUp: new Set(),      // pop-up table: who stood at the last redraw
  aiSpeed: PREFS.get("aiSpeed", "normal"), // how fast the computer plays: slow, normal or fast (Settings)
  logAt: new Map(),      // log line -> when it was written, so new lines light up
  intro: null,           // the match intro while it is on (js/match-intro.js); the match holds until it ends
  sift: null,            // the same for Shard Sift's show (js/sift-show.js)
  myTurnAt: 0,           // when your turn began, for the "your turn" moment
  hintOpen: true,
  hintNoteUntil: 0,
  // The menus (js/menu.js, js/campaign.js)
  menuView: "home",      // the start menu's view: "home" (the three doors) or "setup" (choosing decks)
  setupMode: "ai",       // what the deck choice is for: "ai", "hotseat", "campaign" or "decks"
  oppDeckId: PREFS.get("opp", "random"),   // the other side's deck: "random" or a deck id
  lastOpp: undefined,    // the opponent of the last Quick Match, for "Play again" (undefined: random)
  campaign: null,        // the campaign match being played, { stage, stop } (stop: a small fight on a trail), or null
  almanacTribe: undefined, almanacClass: undefined,   // the Almanac's Tribe and Class filters (undefined: All)
  // The screen's size (fitStage in this file)
  small: false,          // a small screen: the hand is drawn bigger
  phone: false,          // a phone held sideways: the table is cropped to fit
  dock: null,            // where the tutorial's coach box sits beside the table, or null
  // The table's moments, for effects (js/board.js, js/board-marks.js, js/fx.js, js/table-effects.js)
  crackAt: [-1e9, -1e9],       // per player: when a big hit last cracked their life crystal
  hist: [], recentLog: [],   // the turn history, and log lines just written (for it)
  clash: null,           // the fight going on now: { at, swift, n, uids }
  lastAttacker: null, lastTarget: null, lungeWind: 0,   // the last attack: who, at whom, its wind-up
  rushAt: -1e9,          // when several attackers last swooped in one rush (no wind-ups)
  finalHero: null,       // uid of the character that dealt the winning blow
  shardFellAt: 0, shardHitAt: 0,   // when the big shard landed, and was last hit
  worldHold: false, worldAt: -1e5,   // it is broken: the table waits for the blow, and when the breaker's world took over
  scar: null,            // the cracked table under the big shard, drawn once a match: { game, paths }
  flowTimer: 0,          // the automatic draw or skip waiting to happen (Settings: auto flow)
  // The end of a match (js/progress.js)
  masteryGain: null,     // mastery the deck earned this match
  newLore: [], newTrophies: [],   // card stories and trophies unlocked this match
};
applyHeavyFx();

// ---------------------------------------------------------------------------
// Actions (every human action goes through act() so it can be undone)
// ---------------------------------------------------------------------------
function act(fn) {
  const snap = structuredClone(S);
  snap.histLen = U.hist.length;   // an undo also takes back the turn history after this point
  const ok = fn();
  if (ok !== false) { U.undo.push(snap); if (U.undo.length > 25) U.undo.shift(); }
  afterAction();
  return ok;
}
function afterAction() {
  render();
  scheduleAI();
}
// How fast the computer plays (Settings). Each of its moves waits this many times the base pause.
const AI_SPEEDS = { slow: { name: "Slow", k: 2 }, normal: { name: "Normal", k: 1.4 }, fast: { name: "Fast", k: 0.7 } };
if (!AI_SPEEDS[U.aiSpeed]) U.aiSpeed = "normal";
// While a show lies over the table (js/shows.js), nothing starts by itself: no computer, no automatic draw, no choice window.
const matchHolds = () => !!(U.intro || U.sift);
function scheduleAI() {
  clearTimeout(U.aiTimer);
  const aiChoice = S?.pending && S.players[S.pending.owner].isAI;
  if (!S || S.over || matchHolds() || !(active().isAI || aiChoice) || U.screen !== "game" || matchRule("coached")) return;
  if (S.combat?.blocks && !S.pending) return;   // an attack is being played out: paceFights() (js/battle.js) drives it
  const wait = Math.max(0, U.busyUntil - performance.now());
  U.aiTimer = setTimeout(() => {
    if (U.busyUntil > performance.now()) { scheduleAI(); return; }
    const d = aiDecide();   // js/ai.js: what it will do, not done yet
    const go = () => { const more = d.run(); render(); if (more || active().isAI) scheduleAI(); };
    const ms = d.aim ? aiAim(d.aim) : 0;   // it points at its target first (js/fx.js)
    if (!ms) { go(); return; }
    const game = S;
    U.aiTimer = setTimeout(() => { clearAiAim(); if (S === game && U.screen === "game") go(); }, ms);
  }, (S.phase === PHASE.DRAW ? 900 : 750) * AI_SPEEDS[U.aiSpeed].k + wait);
}

// The screen's state for one match, cleared before a new one (a match, the campaign or the tutorial).
// A new per-match field in U is reset here.
function resetMatchScreen() {
  dropMatchIntro(); dropSiftShow();
  clearTimeout(U.aiTimer); clearTimeout(U.fightTimer);
  Object.assign(U, { fightTimer: null, beatSkip: null, selected: null, plan: [], blocks: [], armed: null, curtain: false, seat: null, turnTaken: 0, ended: false, undo: [], turnColor: null, worldHold: false, worldAt: -1e5, shardFellAt: 0 });
  U.spawn.clear(); U.hits.clear(); U.lunges.clear(); U.drawn.clear();
  U.popHold.clear(); U.popAway.clear(); U.popUp.clear(); U.popLate.clear(); U.popPeek = null;
}

// Who is taking its turn, as a sentence starts: "The computer", or a champion's or the Trainer's name.
const thinkerName = p => (p.name === COMPUTER_NAME ? "The computer" : p.name);

// opts.opponentDeckId and opts.foeChampion are used by the campaign (js/campaign.js), opts.villager by its trails (js/trail-map.js).
// Each side's home shard for a new match: the ones picked with the decks. The computer, and a deck
// picked at random, bring the default.
function matchHomeShards(opts) {
  const two = (U.campaign == null) && U.mode === "hotseat";
  return [homeShardFor(U.deckId), two && opts.opponentDeckId ? homeShardFor(opts.opponentDeckId, true) : DATA.homeShardOrder[0]];
}
function startGame(opts = {}) {
  if (deckProblem(U.deckId)) { showScreen("menu"); return; }
  endTutorial();
  resetMatchScreen();
  U.matchAt = performance.now();   // taps on the table in the first moment are ignored (a double tap on Begin / Start / Play again, js/input.js)
  U.campaign = opts.campaign ?? null;
  newGame({ deckId: U.deckId, opponentDeckId: opts.opponentDeckId, mode: U.campaign ? "ai" : U.mode, foeChampion: opts.foeChampion, villager: opts.villager, homeShards: matchHomeShards(opts), stepFights: true });
  if (matchRule("curtain")) U.curtain = true;
  const begin = () => {
    if (!U.curtain) banner("Your turn");
    if (matchRule("speech")) championMatchStarts();
  };
  if (opts.intro !== false) U.intro = { then: begin };   // set before the first draw, so the match holds from the start
  showScreen("game");
  if (U.intro) playMatchIntro(); else { begin(); render(); }   // the check tools (intro: false) go straight to the table
}

function onPhaseButton() {
  if (!humanTurn() || S.pending || U.armed) return;
  U.selected = null;
  if (S.phase === PHASE.DRAW) {
    if (!active().deck.length) { act(() => move("deckOut")); return; }
    act(() => move("draw"));
  } else if (S.phase === PHASE.END) passTurn();
  else act(() => move("next"));
}

// Passing early: with "Ask before passing early" on (Settings), passing while you could still
// play a card or attack asks once first.
function passTurn() {
  const p = active();
  const playable = S.phase === PHASE.SETUP ? p.hand.filter(c => canPlay(c, p)).length : 0;
  const ready = S.phase <= PHASE.BATTLE && !attackedThisRound() ? p.field.chars.filter(c => !c.hasAttacked && !isRunt(c) && !skillNow(c, "Tower")).length : 0;
  if (!U.passCheck || matchRule("coached") || (!playable && !ready)) { act(() => move("end")); return; }
  const left = [playable && `${p.mana} mana and ${playable} card${playable > 1 ? "s" : ""} you can play`, ready && `${ready} character${ready > 1 ? "s" : ""} that can still attack`].filter(Boolean).join(", and ");
  openModal(`<h2 id="modal-title">Pass your turn?</h2><p>You still have ${esc(left)}.</p>
    <div class="detail-actions"><button type="button" class="btn btn-primary" data-close>Keep playing</button><button type="button" class="btn" data-m="passok">Pass turn</button></div>
    <p class="modal-note"><button type="button" class="link-btn" data-m="passnever">Don't ask me again</button> (you can turn it back on in Settings)</p>`);
}

// Draw and skip by themselves (Settings): your card is drawn for you a moment after your turn
// begins, and a Battle where nothing can attack moves on to the End step. Rechecked after every
// redraw; any move of yours cancels the wait.
function autoFlow() {
  clearTimeout(U.flowTimer);
  if (!U.autoFlow || matchRule("coached") || matchHolds() || !S || S.over || U.ended || !humanTurn() || S.pending || U.armed || !$("#modal").hidden) return;
  const p = active();
  if (S.phase === PHASE.DRAW) U.flowTimer = setTimeout(() => { if (humanTurn() && S.phase === PHASE.DRAW && !S.pending && $("#modal").hidden) onPhaseButton(); }, 700);
  else if (S.phase === PHASE.BATTLE && !p.field.chars.some(c => canAttack(c) || canUseBlade(c)) && !p.hand.some(c => canPlay(c, p))) {
    U.flowTimer = setTimeout(() => {
      if (!humanTurn() || S.phase !== PHASE.BATTLE || S.pending) return;
      floatText(L.midX, L.mid.y - 85, "Nothing can attack: Battle skipped", "#cfd8ff", true);
      act(() => move("next"));
    }, 650);
  }
}

function clickChar(uid) {
  const human = humanTurn();
  const found = findChar(uid);
  if (!found) return;
  if (humanTarget()) {
    if (isValidTarget({ uid })) act(() => move("target", { uid }));
    return;
  }
  if (human && U.armed) {
    if (found.p === active() && !isPest(found.c)) {
      const { uid: eq, from } = U.armed;
      U.armed = null;
      act(() => from === "field" ? move("attach", eq, uid) : move("play", eq, { target: { uid } }));
    }
    return;
  }
  if (humanBlocking()) { blockTap(found.c); return; }   // js/battle.js
  if (humanPlanning()) {
    if (found.p === active() && canAttack(found.c)) { planTap(found.c); return; }
    if (found.p !== active() && planPull(found.c)) return;
  }
  showDetail(found.c, { field: true });
}

// ---------------------------------------------------------------------------
// Screens
// ---------------------------------------------------------------------------
function showScreen(name) {
  U.screen = name;
  trackBackButton(name);
  // The game screen behaves like an app: no page scrolling, bouncing or zooming.
  document.documentElement.classList.toggle("in-game", name === "game");
  for (const id of ["menu", "almanac", "guide", "builder", "game"]) $("#" + id).hidden = id !== name;
  if (name === "menu") { renderMenu(); storm.start(); } else storm.stop();
  if (name === "almanac") renderAlmanac();
  if (name === "guide") loadGuide();
  if (name === "builder") renderBuilder();
  else $("#bld-walk").hidden = true;
  if (name === "game") { fitStage(); render(); scheduleAI(); }
  window.scrollTo(0, 0);
}

// The browser's Back button (and a phone's back swipe) used to leave the whole page: a match in
// progress was lost, and the Almanac, guide and deck builder threw you out of the game. Now a screen
// other than the menu gets one history step of its own: Back in a match closes the pop-up or opens the
// game menu (so a slip can't lose the match), and Back anywhere else returns to the menu.
let backSteps = 0, ignorePop = 0;
function trackBackButton(name) {
  try {
    // The menu's deck-choosing view counts as a screen of its own: Back returns to the three doors
    if (name === "menu" && U.menuView !== "setup") { if (backSteps) { backSteps = 0; ignorePop++; history.back(); } return; }
    if (!backSteps) { backSteps = 1; history.pushState({ shardfall: 1 }, ""); }
  } catch {}
}
window.addEventListener("popstate", () => {
  if (ignorePop) { ignorePop--; return; }
  if (!backSteps) return;   // Back from the menu itself leaves the page, as it should
  if (U.screen === "game") {
    try { history.pushState({ shardfall: 1 }, ""); } catch {}   // stay in the match
    if (U.intro) { endMatchIntro(); return; }
    if (U.sift) { endSiftShow(); return; }
    if (!$("#modal").hidden) { if ($("#modal").dataset.dismissable) dismissModal(); }
    else showGameMenu();
    return;
  }
  if (S && ((U.screen === "almanac" && U.almanacReturn === "game") || (U.screen === "guide" && U.guideReturn === "game"))) {   // the Almanac or Rules opened from the game menu: Back returns to the match
    try { history.pushState({ shardfall: 1 }, ""); } catch {}
    showScreen("game");
    return;
  }
  if (U.screen === "builder") {   // Back must not throw away unsaved deck changes: ask first, as the builder's own Back does
    if (!$("#modal").hidden) { try { history.pushState({ shardfall: 1 }, ""); } catch {} if ($("#modal").dataset.dismissable) closeModal(); return; }
    if (builderDirty()) { try { history.pushState({ shardfall: 1 }, ""); } catch {} leaveBuilder(); return; }
  }
  if (U.screen === "menu") { backSteps = 0; showMenuHome(); return; }   // Back from deck choosing: to the three doors
  backSteps = 0;
  showScreen("menu");
});

// iPhone browsers allow pinch zoom even when the page asks not to; block it on the table.
document.addEventListener("gesturestart", e => { if (U.screen === "game") e.preventDefault(); });
