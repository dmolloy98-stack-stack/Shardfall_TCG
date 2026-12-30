// The main menu (deck choice, game mode) and the Almanac. Loaded after js/ui.js, which
// shows these screens (showScreen) and shares its names (U, $, esc, medal, cardHTML).

// The start menu has two views (U.menuView):
//   home   three big doors (Campaign, Quick Match, Two Players) and smaller buttons below
//   setup  choosing decks: for a Quick Match (U.setupMode "ai"), Two Players ("hotseat"),
//          the Campaign's deck ("campaign"), or just looking after your decks ("decks")
// The deck choice lists the starter decks, then decks the player built (js/decks.js), then
// a tile to build a new one.
const SETUP_MODES = {
  ai: { title: "door_quick", deck: "setup_ai_deck", opp: "setup_ai_opp", start: "menu_start_match" },
  hotseat: { title: "door_two", deck: "setup_hotseat_deck", opp: "setup_hotseat_opp", shard: "setup_hotseat_shard", start: "menu_start_match" },
  campaign: { title: "setup_campaign_title", deck: "setup_ai_deck", opp: null, start: "setup_campaign_start" },
  decks: { title: "menu_my_decks", deck: "setup_decks_deck", opp: null, start: null },   // TextIDs in data/ui_text.csv
};
function renderMenu() {
  if (!DATA.decks[U.deckId]) U.deckId = DATA.deckOrder[0];
  $("#menu-home").hidden = U.menuView !== "home";
  $("#menu-setup").hidden = U.menuView !== "setup";
  if (U.menuView === "home") renderDoors(); else renderSetup();
}

// The champion that leads a deck: the champion card in it, or null (the pictures then show a Shardkeeper).
const deckLeader = d => d?.cards.find(c => CHAMPIONS[c.cardId])?.cardId || null;
// A champion's face in a round frame of its world's colour.
const leaderFace = (id, color) => `<span class="face-pic" style="--fc:${color}" aria-hidden="true">${figureHTML(id)}</span>`;
// The three doors (pictures: js/art-menu.js). The Campaign shows who is next; Quick Match shows your
// deck, its title and the deck you last picked for the computer.
function renderDoors() {
  const cleared = campaignCleared(), total = CAMPAIGN.length;
  const next = CAMPAIGN[campaignNextUp()] || CAMPAIGN[total - 1];
  const campChip = cleared >= total ? T("door_campaign_done") : T("door_campaign_next", { champion: champName(next.champion), cleared, total });
  const deck = DATA.decks[U.deckId], m = masteryOf(U.deckId);
  const door = (art, chip, title, text, go) => `<span class="door-art" aria-hidden="true">${art}</span>${chip ? `<span class="door-chip">${chip}</span>` : ""}<span class="door-title">${esc(T(title))}</span><span class="door-text">${esc(T(text))}</span><span class="btn door-go">${esc(T(go))}</span>`;
  const rival = DATA.decks[U.oppDeckId];
  $("#btn-campaign").innerHTML = door(doorArt("campaign", CAMPAIGN.map(c => c.champion), cleared >= total ? null : next.champion), esc(campChip), "door_campaign", "door_campaign_text", cleared ? "door_continue" : "door_begin");
  $("#door-quick").innerHTML = door(doorArt("quick", deckLeader(deck), rival ? deckLeader(rival) : null), `${esc(deck?.name || "")}${m.title ? ` · ${inkText("★")} ${esc(m.title)}` : ""}`, "door_quick", "door_quick_text", "door_play");
  $("#btn-version").textContent = DATA.version ? T("menu_version", { version: DATA.version }) : T("menu_whats_new");
  $("#door-two").innerHTML = door(doorArt("two"), "", "door_two", "door_two_text", "door_play");
}

function renderSetup() {
  const mode = SETUP_MODES[U.setupMode] || SETUP_MODES.ai;
  $("#setup-title").textContent = T(mode.title);
  $("#deck-label").textContent = T(mode.deck);
  const tile = id => {
    const d = DATA.decks[id];
    const edit = d.custom ? `<button type="button" class="deck-edit btn btn-small" data-edit="${id}" aria-label="Edit ${esc(d.name)}">Edit</button>` : "";
    return `<div class="deck-slot"><button type="button" class="deck-tile${d.custom ? " custom" : ""}" data-deck="${id}" aria-pressed="${id === U.deckId}" style="--fc:${DATA.factions[d.faction]?.color || "#888"}"><span class="deck-pic" aria-hidden="true">${figureHTML(deckLeader(d))}</span><strong>${esc(d.name)}</strong><span>${esc(d.description)}</span>${masteryLine(id)}</button>${edit}</div>`;
  };
  const starters = DATA.deckOrder.filter(id => DATA.decks[id].isPlayable);
  const mine = Object.keys(DATA.decks).filter(id => DATA.decks[id].custom);
  $("#deck-list").innerHTML = [...starters, ...mine].map(tile).join("")
    + `<div class="deck-slot"><button type="button" class="deck-tile create" data-create><span class="plus" aria-hidden="true">+</span><strong>Create your own</strong><span>Build a deck from any cards in the game</span></button></div>`;
  // The other side's deck: random, a starter deck, or (two players) one of your own.
  $("#opp-block").hidden = !mode.opp;
  if (mode.opp) {
    $("#opp-label").textContent = T(mode.opp);
    const choices = [...starters, ...(U.setupMode === "hotseat" ? mine.filter(id => !deckProblem(id)) : [])];
    if (U.oppDeckId !== "random" && !choices.includes(U.oppDeckId)) U.oppDeckId = "random";
    const opp = (id, name, icon, fc) => `<button type="button" class="opp-tile" data-opp="${id}" aria-pressed="${U.oppDeckId === id}" style="--fc:${fc}">${icon}<span>${esc(name)}</span></button>`;
    $("#opp-list").innerHTML = opp("random", "Random", `<span class="opp-random" aria-hidden="true">?</span>`, "#d9a64c")
      + choices.map(id => opp(id, DATA.decks[id].name, leaderFace(deckLeader(DATA.decks[id]), DATA.factions[DATA.decks[id].faction]?.color || "#888"), DATA.factions[DATA.decks[id].faction]?.color || "#888")).join("");
  }
  // The home shard for your deck, and (two players, once player 2 has picked a deck) for theirs. The
  // computer always brings the default one.
  const shards = (deckId, player2) => DATA.homeShardOrder.map(id => {
    const h = DATA.homeShards[id];
    return `<button type="button" class="shard-tile" data-homeshard="${id}" data-for="${esc(deckId)}"${player2 ? " data-player2" : ""} aria-pressed="${id === homeShardFor(deckId, player2)}"><span class="shard-pic" aria-hidden="true">${homeShardArt(id)}</span><strong>${esc(h.name)}</strong><span>${esc(h.desc)}</span></button>`;
  }).join("");
  $("#shard-label").textContent = T(mode.shard || "setup_shard", { deck: DATA.decks[U.deckId].name });
  $("#shard-list").innerHTML = shards(U.deckId, false);
  const theirs = U.setupMode === "hotseat" && U.oppDeckId !== "random" ? U.oppDeckId : null;
  $("#opp-shard-block").hidden = !theirs;
  $("#opp-shard-label").textContent = theirs ? T("setup_hotseat_opp_shard", { deck: DATA.decks[theirs].name }) : "";
  $("#opp-shard-list").innerHTML = theirs ? shards(theirs, true) : "";
  const problem = mode.start && U.setupMode !== "decks" ? deckProblem(U.deckId) : null;
  $("#deck-problem").hidden = !problem;
  $("#deck-problem").textContent = problem || "";
  $("#btn-start").hidden = !mode.start;
  $("#btn-start").textContent = mode.start ? T(mode.start) : "";
  $("#btn-start").disabled = !!problem && U.setupMode !== "campaign";
}
function showMenuHome() { U.menuView = "home"; trackBackButton("menu"); renderMenu(); }
function showSetup(mode) { U.setupMode = mode; U.menuView = "setup"; trackBackButton("menu"); renderMenu(); window.scrollTo?.(0, 0); }

// The start menu's buttons, by their id in index.html, and what each one does. The menu has one
// click handler (below): a new menu button is one line here, never a handler of its own.
const MENU_BUTTONS = {
  "btn-campaign": () => showCampaign(),
  "btn-back": () => (U.setupMode === "campaign" ? (showMenuHome(), showCampaign()) : showMenuHome()),
  "btn-start": () => {
    if (U.setupMode === "campaign") { showMenuHome(); showCampaign(); return; }
    U.mode = U.setupMode === "hotseat" ? "hotseat" : "ai";
    U.lastOpp = U.oppDeckId === "random" ? undefined : U.oppDeckId;
    startGame({ opponentDeckId: U.lastOpp });
  },
  "btn-almanac": () => { U.almanacReturn = "menu"; showScreen("almanac"); },
  "btn-rules": () => showGuide(),
  "btn-settings": () => showSettings(),
  "btn-trophies": () => showTrophies(),
  "btn-version": () => showWhatsNew(),
  "btn-tutorial": () => startTutorial(),
};
$("#menu").addEventListener("click", e => {
  const t = e.target;
  const s = t.closest("[data-setup]");                 // the doors and My Decks: choose decks for that kind of match
  if (s) { showSetup(s.dataset.setup); return; }
  const edit = t.closest("[data-edit]");              // the deck list: edit, create, or pick a deck
  if (edit) { editDeck(edit.dataset.edit); return; }
  if (t.closest("[data-create]")) { createDeck(); return; }
  const deck = t.closest("[data-deck]");
  if (deck) { U.deckId = deck.dataset.deck; PREFS.set("deck", U.deckId); renderMenu(); return; }
  const opp = t.closest("[data-opp]");                // the other side's deck
  if (opp) { U.oppDeckId = opp.dataset.opp; PREFS.set("opp", U.oppDeckId); renderMenu(); return; }
  const shard = t.closest("[data-homeshard]");         // the home shard for a deck
  if (shard) { setHomeShard(shard.dataset.for, shard.dataset.homeshard, "player2" in shard.dataset); renderMenu(); return; }
  const btn = t.closest("button[id]");
  if (btn && MENU_BUTTONS[btn.id]) MENU_BUTTONS[btn.id]();
});

// What's new (data/whats_new.csv): every update, newest first.
function showWhatsNew() {
  const date = d => { const t = new Date(d + "T12:00:00"); return isNaN(t) ? d : t.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }); };
  openModal(`<h2 id="modal-title">${esc(T("whatsnew_title"))}</h2>
    <p class="sub">${esc(T("whatsnew_you_have", { version: DATA.version || "" }))}</p>
    <div class="whats-new" tabindex="0" aria-label="Updates, newest first">${DATA.whatsNew.map((u, i) => `<section class="${i ? "" : "latest"}"><h3>${esc(T("whatsnew_update", { n: u.update }))} <small>${esc(date(u.date))}</small></h3><ul>${u.changes.map(c => `<li>${esc(c)}</li>`).join("")}</ul></section>`).join("")}</div>
    <div class="detail-actions"><button type="button" class="btn btn-primary" data-close>${esc(T("close"))}</button></div>`);
}
$("#guide-back").addEventListener("click", () => showScreen(U.guideReturn === "game" && S ? "game" : "menu"));
$("#guide-tutorial").addEventListener("click", startTutorial);
$("#alm-back").addEventListener("click", () => showScreen(U.almanacReturn === "game" && S ? "game" : "menu"));

// The Almanac's Champions tab: every champion's ability explained in full, with pictures drawn by
// the game itself (real cards and the real status line), so they always match the current look.
// The words come from data/champion_abilities.csv; the notes and before-and-after examples are each
// champion's "guide" entry in js/champions.js.
// Fills {goal}, {health}, {phase2} and {final} in a champion's Almanac notes.
function champGuideText(id, text) {
  const h = startingHealthOf(id);
  const vars = { goal: DATA.championAbilities[id]?.goal, health: h, phase2: Math.floor(h * 2 / 3), final: Math.floor(h / 3) };
  return text.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);
}
function championsHTML() {
  let fill = t => t;
  const pairHTML = pr => {
    let a, b, chg = "";
    if (pr.pick) {
      chg = Object.keys(pr.change).map(k => " chg-" + k).join("");
      const card = DATA.cardList.find(pr.pick);
      if (!card) return "";
      const after = { ...card, attack: card.attack + (pr.change.attack || 0), health: card.health + (pr.change.health || 0) };
      a = cardHTML(card);
      b = cardHTML(after, pr.change.cost ? { costOverride: card.manaCost + pr.change.cost } : {});
    } else { a = `<span class="champ-big">${esc(pr.from)}</span>`; b = `<span class="champ-big">${esc(pr.to)}</span>`; }
    return `<figure class="champ-pair"><div class="champ-pics"><div><small>Before</small>${a}</div><span class="champ-arrow" aria-hidden="true">→</span><div class="${chg.trim()}"><small>After</small>${b}</div></div><figcaption>${esc(fill(pr.caption))}</figcaption></figure>`;
  };
  const one = id => {
    const info = DATA.championAbilities[id], card = DATA.cardsById[id], g = CHAMPIONS[id]?.guide || { notes: [], status: [], pairs: [] };
    fill = t => champGuideText(id, t);
    if (!card) return "";
    const grows = !info.goal, sig = DATA.cardsById[info.signature];
    return `<article class="champ-entry" style="--fc:${DATA.factions[card.group]?.color || "#c9b48d"}">
      <div class="champ-card">${cardHTML(card)}${sig ? `<div class="champ-sig"><small>${esc(T("champ_signature"))}</small><button type="button" class="chip-card" data-card="${sig.id}">${cardHTML(sig)}</button></div>` : ""}</div>
      <div class="champ-text">
        <h2>${esc(info.name)}</h2>
        <p class="sub">${esc(card.name)} · ${esc(groupLabel(card.group))} deck</p>
        <dl class="champ-facts">
          <dt>${esc(T("champ_starting_health"))}</dt><dd>${startingHealthOf(id)}</dd>
          <dt>${grows ? "What it does" : "At the start"}</dt><dd>${esc(info.now)}</dd>
          ${grows ? "" : `<dt>Levels up when</dt><dd>${esc(info.when)}</dd><dt>After leveling up</dt><dd>${esc(info.then)}</dd>`}
          ${sig ? `<dt>${esc(T("champ_signature"))}</dt><dd>${esc(T("champ_signature_text", { card: sig.name, cost: sig.manaCost, ability: sig.ability }))}</dd>` : ""}
        </dl>
        <h3>Good to know</h3>
        <ul>${g.notes.map(n => `<li>${esc(fill(n))}</li>`).join("")}</ul>
        <h3>What you see in a match</h3>
        <p class="sub">Under your name, a line shows the ability${grows ? "" : ", its level"} and its progress. Tap it to read the ability.</p>
        <div class="champ-status">${g.status.map((s, i) => `<span class="champ-line${i > 0 ? " lv2" : ""}">${inkText("★")} ${esc(info.name)} · ${esc(fill(s))}</span>`).join("")}</div>
        <div class="champ-pairs">${g.pairs.map(pairHTML).join("")}</div>
      </div>
    </article>`;
  };
  return `<div class="champ-intro"><p>Each deck can hold one <b>champion</b>, its Unknown card. A deck with its champion gets the champion's <b>ability</b> from the first turn, even before the champion card is drawn. A deck with no champion gets no ability. Progress starts again every match.</p></div>
    ${Object.keys(DATA.championAbilities).map(one).join("")}`;
}

// The Protected rule ("Protected" in js/engine.js), explained at the top of the Skills tab.
function protectedRuleHTML() {
  const icon = k => skillIconHTML(DATA.skills[k]);
  const names = k => DATA.cardList.filter(c => c.skills.includes(k)).map(c => esc(c.name)).join(", ");
  const byCount = RULES.protectAt > 0;   // the old "enough characters" rule, off since blocking came in
  return `<section class="rule-box">
    <h2>${icon("Protected")} Rule: Protected</h2>
    <p>${byCount ? `A player with <b>${RULES.protectAt} or more characters</b> on their side of the table, or with a character that has the <b>${icon("Protected")} Protected</b> skill, is <b>Protected</b>.` : `A player with a character that has the <b>${icon("Protected")} Protected</b> skill on their side is <b>Protected</b>.`} A Protected player takes <b>half</b> of any damage, rounded up.</p>
    <table class="rule-table"><tr><th>Damage</th><td>1</td><td>2</td><td>3</td><td>4</td><td>5</td><td>6</td><td>7</td></tr>
      <tr><th>Protected takes</th><td>1</td><td>1</td><td>2</td><td>2</td><td>3</td><td>3</td><td>4</td></tr></table>
    <ul>
      ${byCount ? `<li>It counts every character on that side, Towers included. Drop below ${RULES.protectAt} and the protection is gone at once.</li>` : ""}
      <li>These cards have the Protected skill: ${names("Protected")}. The protection goes as soon as the last of them leaves the table.</li>
      <li>It halves all damage to the player: unblocked attackers, Overwhelm and spells.</li>
      <li>A character with <b>${icon("Pierce")} Pierce</b> ignores it: its attacks hit the player for full damage. These cards have it: ${names("Pierce")}.</li>
      <li>The player's name plate shows <b>${icon("Protected")} Protected · half damage</b> while it is on.</li>
    </ul>
  </section>`;
}

function renderAlmanac() {
  document.querySelectorAll(".tab").forEach(t => { const on = t.dataset.tab === U.almanacTab; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });   // only the chosen tab is a Tab stop; arrow keys move between them
  const filters = ["All", ...Object.keys(DATA.factions), "N/A"];   // a world's id; the chip shows its name (groupLabel)
  $("#alm-filters").hidden = U.almanacTab !== "cards";
  // Three rows of filters: Fracture (where a card is from), Tribe (species) and Class (job).
  const tribes = ["All", ...new Set(DATA.cardList.flatMap(c => c.tribes))].sort((x, y) => (x === "All" ? -1 : y === "All" ? 1 : x.localeCompare(y)));
  const classes = ["All", ...new Set(DATA.cardList.flatMap(c => c.classes))].sort((x, y) => (x === "All" ? -1 : y === "All" ? 1 : x.localeCompare(y)));
  const row = (label, attr, list, cur, name = f => f) => `<div class="chip-line"><span class="chip-label">${label}</span>${list.map(f => `<button type="button" class="chip" data-${attr}="${esc(f)}" aria-pressed="${f === cur}">${esc(name(f))}</button>`).join("")}</div>`;
  $("#alm-filters").innerHTML = row("Fracture", "filter", filters, U.almanacFilter, f => (f === "All" ? f : groupLabel(f))) + row("Tribe", "tribe", tribes, U.almanacTribe || "All") + row("Class", "class", classes, U.almanacClass || "All");
  if (U.almanacTab === "skills") {
    $("#alm-content").innerHTML = protectedRuleHTML() + `<div class="skill-list">${DATA.skillOrder.map(name => {
      const sk = DATA.skills[name];
      const users = DATA.cardList.filter(c => c.skills.includes(name)).length;
      return `<div class="skill-item"><span class="icon">${skillIconHTML(sk)}</span><strong>${esc(name)}</strong><p>${esc(sk.desc)}</p><small>${users} card${users === 1 ? "" : "s"}</small></div>`;
    }).join("")}</div>`;
    return;
  }
  if (U.almanacTab === "champions") { $("#alm-content").innerHTML = championsHTML(); return; }
  const fitsKinds = c => (!U.almanacTribe || U.almanacTribe === "All" || hasTribe(c, U.almanacTribe)) && (!U.almanacClass || U.almanacClass === "All" || hasClass(c, U.almanacClass));
  const groups = [...Object.keys(DATA.factions), "N/A"];
  const want = U.almanacFilter;
  let h = `<p class="lore-count">${inkText("📜")} Card stories found: <b>${loreCount()}</b> of ${DATA.cardList.filter(c => c.description).length}. Play a card to unlock its story; tap any card to read it.</p><div class="card-grid">`;
  for (const g of groups) {
    if (want !== "All" && want !== g) continue;
    const cards = DATA.cardList.filter(c => (want === "All" ? c.group === g : inGroup(c, g)) && fitsKinds(c)).sort((a, b) => (DATA.rarities[a.rarity]?.order - DATA.rarities[b.rarity]?.order) || a.manaCost - b.manaCost);
    h += `<h2 class="faction-head" style="--fc:${DATA.factions[g]?.color || "#c9b48d"}">${esc(groupLabel(g))} <small style="font-size:.6em;color:var(--muted)">${cards.length} cards</small></h2>`;
    h += cards.map(c => `<button type="button" class="chip-card" data-card="${c.id}" style="appearance:none;border:0;background:none;padding:0">${cardHTML(c)}</button>`).join("");
  }
  $("#alm-content").innerHTML = h + `</div>`;
}
document.querySelector(".tabs").addEventListener("click", e => { const t = e.target.closest("[data-tab]"); if (t) { U.almanacTab = t.dataset.tab; renderAlmanac(); } });
// Left/Right (and Home/End) move between the Almanac tabs, as a tab bar normally does.
document.querySelector(".tabs").addEventListener("keydown", e => {
  const tabs = [...document.querySelectorAll(".tabs .tab")], at = tabs.indexOf(e.target.closest(".tab"));
  const to = { ArrowRight: (at + 1) % tabs.length, ArrowLeft: (at + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key];
  if (at < 0 || to === undefined) return;
  e.preventDefault(); U.almanacTab = tabs[to].dataset.tab; renderAlmanac(); tabs[to].focus();
});
// One handler for the three filter rows (Fracture, Tribe, Class); each button carries one of the markers.
$("#alm-filters").addEventListener("click", e => {
  const t = e.target.closest("[data-filter],[data-tribe],[data-class]");
  if (!t) return;
  if (t.dataset.filter) U.almanacFilter = t.dataset.filter;
  else if (t.dataset.tribe) U.almanacTribe = t.dataset.tribe;
  else U.almanacClass = t.dataset.class;
  renderAlmanac();
});
$("#alm-content").addEventListener("click", e => { const t = e.target.closest("[data-card]"); if (t) showDetail(DATA.cardsById[t.dataset.card]); });
