// The campaign: one match against the computer for each champion (the strongest of a tribe).
// Each champion plays its fracture's starter deck and starts with its champion card in hand.
// They are met on the star map, whose worlds open in steps and mend as their champions are beaten.
// Progress is saved in the browser (PREFS "campaign"). Who the champions are, what they say
// in a match and how the computer plays them is in js/champions.js; the story is docs/world.md.
// A world with a trail (js/trails.js) opens it (js/trail-map.js); the others open their champion's story card.
// Adding a champion: an entry in CHAMPIONS (js/champions.js, with its campaign stage and Almanac
// notes), and a starter deck for its fracture.

// The stages (CAMPAIGN) are built in js/champions.js from each champion's "campaign" entry.

// A champion's name as players read it: its card's name, so renaming the card renames it everywhere.
const champName = id => DATA.cardsById[id]?.name || id;
// Which champions are beaten (a list of CardIDs), and which can be fought: the ones each "needs" are beaten.
const campaignBeaten = () => { const l = PREFS.get("campaign", []); return CAMPAIGN.map(st => st.champion).filter(id => Array.isArray(l) && l.includes(id)); };
const campaignCleared = () => campaignBeaten().length;
const campaignOpen = (i, beaten = campaignBeaten()) => !!CAMPAIGN[i] && (beaten.includes(CAMPAIGN[i].champion) || CAMPAIGN[i].needs.every(id => beaten.includes(id)));
const campaignNextUp = () => { const beaten = campaignBeaten(); return CAMPAIGN.findIndex((st, i) => !beaten.includes(st.champion) && campaignOpen(i, beaten)); };
const campaignDeck = faction => DATA.deckOrder.find(id => DATA.decks[id].isPlayable && DATA.decks[id].faction === faction);

// The star map: the champions' broken worlds around a shattered shard (drawn by js/star-map.js). A world
// beaten since the map was last seen is mended in front of the player; "mendedWorlds" remembers which were.
let starMap = null;
const worldsSeen = () => { const l = PREFS.get("mendedWorlds", []); return Array.isArray(l) ? l : []; };
const worldSeen = id => PREFS.set("mendedWorlds", [...new Set([...worldsSeen(), id])]);
function showCampaign() {
  if (U.screen !== "menu") showScreen("menu");   // the menu's falling shards are its sky
  storm.speed(1);
  const deck = DATA.decks[U.deckId], problem = deckProblem(U.deckId), total = CAMPAIGN.length;
  const btn = (attr, text, cls = "") => `<button type="button" class="btn btn-small ${cls}" ${attr}>${esc(text)}</button>`;
  openModal(`<div class="star-map"><canvas id="star-map" aria-hidden="true"></canvas>
    <div class="sm-ui">
      <div class="sm-worlds">${CAMPAIGN.map((st, i) => `<button type="button" class="sm-world" data-camp="${i}" style="left:${artNum(st.map.x / STAR_MAP.w * 100)}%;top:${artNum(st.map.y / STAR_MAP.h * 100)}%"><span class="sm-plate"><b>${esc(st.place)}</b><span></span></span></button>`).join("")}</div>
      <div class="sm-head"><h2 id="modal-title">${esc(T("campaign_title"))}</h2><p class="sm-count"></p>
        <p class="camp-deck">${esc(T("campaign_deck", { deck: deck?.name || T("campaign_no_deck") }))} ${btn("data-camp-deck", T("campaign_change_deck"))}</p>
        ${problem ? `<p class="deck-problem">${esc(problem)}</p>` : ""}</div>
      <div class="sm-buttons">${btn("data-camp-ending", T("campaign_watch"), "sm-ending")}${btn("data-camp-reset", T("campaign_reset"), "camp-reset")}${btn("data-camp-close", T("campaign_close"))}</div>
    </div>
    <button type="button" class="sm-skip" data-camp-skip hidden><span>${esc(T("campaign_skip"))}</span></button>
    <p class="sm-words" role="status"></p>
    <div class="sm-end" hidden><button type="button" class="btn btn-primary" data-camp-back>${esc(T("campaign_to_map"))}</button></div></div>`);
  const root = $(".star-map"), words = root.querySelector(".sm-words"), seen = worldsSeen();
  const mended = CAMPAIGN.map(st => seen.includes(st.champion) && campaignBeaten().includes(st.champion));
  const say = (id, cls) => { words.textContent = id ? T(id) : ""; words.className = `sm-words ${cls || ""}`; };
  let shownAt = performance.now(), busy = -1;
  const paint = () => {
    const beaten = CAMPAIGN.filter((_, i) => mended[i]).map(st => st.champion), playing = starMap?.playing();
    root.querySelectorAll(".sm-world").forEach((b, i) => {
      const st = CAMPAIGN[i], state = mended[i] ? "mended" : busy === i ? "mending" : campaignOpen(i, beaten) ? "open" : "locked";
      b.className = `sm-world ${state}`;
      b.disabled = state === "locked" || state === "mending" || !!problem || !campaignDeck(st.faction);
      b.querySelector(".sm-plate > span").textContent = T(`campaign_${state}`, { champion: champName(st.champion) });
    });
    root.querySelector(".sm-count").textContent = T("campaign_count", { n: beaten.length, total });
    root.querySelector(".sm-ending").hidden = beaten.length < total;
    root.querySelector(".camp-reset").hidden = !beaten.length;
    root.querySelector(".sm-skip").hidden = !playing;
  };
  // What is still to be shown, one after another: each world beaten since last time, then the ending.
  const playNext = () => {
    if (!root.isConnected) return;
    const beaten = campaignBeaten(), i = CAMPAIGN.findIndex((st, k) => !mended[k] && beaten.includes(st.champion));
    if (i >= 0) starMap.mend(i);
    else if (mended.every(Boolean) && !worldsSeen().includes("ending")) starMap.finale();
    paint();
  };
  root.skip = () => { if (performance.now() - shownAt > 600) starMap.skip(); };   // not the second tap of a double tap
  root.ending = () => { shownAt = performance.now(); starMap.finale(); paint(); };
  starMap = startStarMap($("#star-map"), {
    stops: CAMPAIGN.map(st => ({ ...st, world: st.faction })), mended, leader: figureId(deckLeader(deck)),
    open: list => { const beaten = CAMPAIGN.filter((_, i) => list[i]).map(st => st.champion); return CAMPAIGN.map((_, i) => campaignOpen(i, beaten)); },
    on: {
      start: i => { busy = i; paint(); },
      done: i => { busy = -1; worldSeen(CAMPAIGN[i].champion); playNext(); },
      healed: () => { root.classList.add("sm-show"); say("campaign_healed", "sm-healed"); storm.speed(0); },
      shaking: () => say(""),
      boom: () => { say(""); storm.speed(1.8); },
      left: () => { if (!$(".star-map")) storm.speed(1); },   // closed during the ending: the menu's shards fall again
      ended: () => {
        worldSeen("ending"); storm.speed(1); say("campaign_next_sky", "sm-dark");
        root.querySelector(".sm-skip").hidden = true;
        const box = root.querySelector(".sm-end"); box.hidden = false; box.querySelector("button").focus({ preventScroll: true });
      },
    },
  });
  playNext();
}

// The story card shown before a match.
function playCampaignMatch(i) {
  const st = CAMPAIGN[i];
  if (!campaignOpen(i)) return;
  openModal(`<div class="camp-intro" data-dismiss-to-map="${trailOf(i) ? i : ""}" style="--fc:${DATA.factions[st.faction]?.color || "#888"}">
      <div class="stop-pic" aria-hidden="true">${stopArt(st.faction, st.champion, "next")}</div>
      <div><p class="camp-step">Match ${i + 1} of ${CAMPAIGN.length}</p>
      <h2 id="modal-title">${esc(champName(st.champion))}</h2>
      ${CHAMPIONS[st.champion] ? `<p class="camp-tag">${esc(CHAMPIONS[st.champion].tag)}</p>` : ""}
      <p class="camp-story">${esc(st.intro)}</p>
      ${st.scene ? `<p class="camp-scene">${esc(st.scene)}</p>` : ""}
      ${st.says ? `<p class="camp-says">“${esc(st.says)}”</p>` : ""}
      <div class="detail-actions"><button type="button" class="btn btn-primary" data-camp-go="${i}">Begin</button><button type="button" class="btn" ${trailOf(i) ? `data-camp-trail="${i}"` : "data-camp-back"}>Back</button></div></div>
    </div>`, { dismissable: true });
}

function beginCampaignMatch(i) {
  const st = CAMPAIGN[i];
  closeModal();
  startGame({
    campaign: { stage: i },
    opponentDeckId: campaignDeck(st.faction),
    foeChampion: st.champion,   // the champion starts with its card in hand (campaignChampion in js/engine.js)
  });
}

// After a win, or on the way back from a match: to its world's trail, or to the star map, where a world just beaten is mended.
const campaignNext = () => (trailOf(U.campaign?.stage) ? showTrail(U.campaign.stage) : showCampaign());
// The same match again, from its story card.
const campaignAgain = () => (U.campaign.stop ? (showScreen("menu"), openTrailStop(U.campaign.stage, U.campaign.stop)) : playCampaignMatch(U.campaign.stage));

// What the end screen shows after a campaign match.
function campaignEndHTML(won) {
  const st = CAMPAIGN[U.campaign.stage], trail = trailOf(U.campaign.stage), stop = U.campaign.stop && trailStop(U.campaign.stage, U.campaign.stop);
  const story = won ? `<p class="camp-story end">${esc(stop ? stop.after : st.win)}</p>` : `<p class="camp-story end">${esc(stop ? S.players[1].name : champName(st.champion))} holds on to the shard. Try again?</p>`;
  const act = (name, text, cls = "") => `<button type="button" class="btn ${cls}" data-act="${name}">${esc(text)}</button>`;
  const fresh = !worldsSeen().includes(st.champion);
  const actions = won
    ? act("camp-next", trail ? T("trail_on") : fresh ? T("campaign_see_mend") : T("campaign_to_map"), "btn-primary") + act("tomenu", T("end_menu"))
    : act("again", "Try again", "btn-primary") + act("camp-map", T(trail ? "trail_back" : "campaign_title")) + act("tomenu", T("end_menu"));
  return { story, actions };
}

// A win counts the champion as beaten, which can open the next worlds.
onGameEvent((type, d) => {
  if (type !== "gameOver" || !["campaign", "trail"].includes(matchType()) || d.winner !== 0) return;
  const beaten = campaignBeaten(), id = CAMPAIGN[U.campaign.stage].champion;
  if (trailOf(U.campaign.stage)) trailMark(id, U.campaign.stop || "champion");
  if (U.campaign.stop) return;   // a small fight on the way: its champion still stands
  if (!beaten.includes(id)) PREFS.set("campaign", [...beaten, id]);
});

// The campaign windows' buttons (their clicks come through the #modal handler in js/panels.js).
function campaignClick(b) {
  const d = b.dataset;
  if (d.camp != null) trailOf(Number(d.camp)) ? showTrail(Number(d.camp)) : playCampaignMatch(Number(d.camp));
  else if (d.campGo != null) beginCampaignMatch(Number(d.campGo));
  else if (d.campBack != null) showCampaign();
  else if (d.campClose != null) closeModal();
  else if (d.campDeck != null) { closeModal(); showScreen("menu"); showSetup("campaign"); }
  else if (d.campSkip != null) $(".star-map")?.skip();
  else if (d.campEnding != null) $(".star-map")?.ending();
  else if (d.campReset != null) {
    // Ask once more on the button itself before wiping progress.
    if (tapConfirmed(b)) { PREFS.set("campaign", []); PREFS.set("mendedWorlds", []); PREFS.set("trails", {}); showCampaign(); }   // what was won stays
    else b.textContent = T("campaign_reset_sure");
  }
}

// ---------------------------------------------------------------------------
// Speech: the champion says a line in the match log and in a bubble by its health plate.
// At most one line every 7 seconds, and 8 a match, so it stays a seasoning. It speaks in the
// campaign, and in any match against the computer as the champion of the computer's deck.
// ---------------------------------------------------------------------------
const SAY = { at: 0, n: 0, said: new Set() };
// The champion speaking for the computer (its CardID): its campaign champion, or its deck's champion card.
// (Only for speech: how the computer plays is unchanged, see championOf in js/champions.js.)
function speakerName(foe) {
  if (foe.champion && CHAMPIONS[foe.champion]) return foe.champion;
  const id = foe.champ?.id;
  return id && CHAMPIONS[id] ? id : null;
}
const speaking = () => typeof S !== "undefined" && S && matchRule("speech") && S.players[1].isAI;
function championSay(key, { force = false, once = false } = {}) {
  if (!speaking()) return;
  const foe = S.players[1];
  const who = speakerName(foe);
  const ch = who && CHAMPIONS[who];
  const lines = ch?.lines[key];
  if (!lines || !lines.length) return;
  if (once && SAY.said.has(key)) return;
  const now = performance.now();
  if (!force && (now - SAY.at < 7000 || SAY.n >= 8)) return;
  SAY.at = now; SAY.n++; SAY.said.add(key);
  const line = lines[Math.floor(Math.random() * lines.length)];
  log(`${champName(who)}: "${line}"`);
  const p = plateCenter(1);
  const el = fxDiv("champ-say", `left:${p.x + L.say.x}px;top:${p.y + L.say.y}px`, 4200);
  el.innerHTML = `${leaderFace(who, DATA.factions[S.players[1].faction]?.color || "#888")}<span>${esc(line)}</span>`;
}

// The end screen: the champion remembers the match, naming your card that dealt the most damage.
function recallHTML() {
  if (!speaking() || S.winner == null) return "";
  const who = speakerName(S.players[1]);
  const lines = who && CHAMPIONS[who].lines[S.winner === 1 ? "recallWin" : "recallLose"];
  if (!lines?.length) return "";
  const best = Object.values(U.stats?.byCard || {}).sort((a, b) => b.n - a.n)[0];
  let line = lines[0];
  if (/\{card\}|\{n\}/.test(line)) {
    if (!best) return "";
    line = line.replaceAll("{card}", best.name).replaceAll("{n}", best.n);
  }
  return `<p class="recall">"${esc(line)}" <span>${esc(champName(who))}</span></p>`;
}

function championMatchStarts() {
  SAY.at = 0; SAY.n = 0; SAY.said = new Set();
  setTimeout(() => championSay("start", { force: true }), 900);
}

onGameEvent((type, d) => {
  if (!speaking()) return;
  const foe = S.players[1];
  const who = speakerName(foe);
  if (!who) return;
  if (type === "play" && d.player === 1 && d.card.id === who) {
    championSay("champion", { force: true, once: true });
  } else if (type === "shardClaim") {
    championSay(d.player === 1 ? "shardWon" : "shardLost", { force: true, once: true });
  } else if (type === "death" && foe.grave.some(c => c.uid === d.uid && c.id === who)) {
    championSay("fell", { force: true, once: true });
  } else if (type === "turn" && d.player === 1 && crewOf(foe).length > crewOf(S.players[0]).length) {   // only champions with an "outnumber" line say it
    championSay("outnumber", { once: true });
  } else if (type === "playerDamage" && d.player === 1 && foe.health > 0) {   // the killing blow has its own moment
    if (foe.health <= 5) championSay("brink", { once: true, force: true });
    else if (foe.health / foe.maxHealth < 0.5) championSay("low", { once: true, force: true });
    else if (d.amount >= 3) championSay("hurt");
  } else if (type === "playerDamage" && d.player === 0 && d.amount >= 4) {
    championSay("hit");
  } else if (type === "gameOver") {
    if (d.winner != null) championSay(d.winner === 1 ? "win" : "lose", { force: true });   // a draw: no line written for it
  }
});
