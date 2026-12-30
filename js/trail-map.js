// The trail inside a world: a side-on map the player's champion walks, stop by stop, to the world's champion.
// What stands on it and the words are js/trails.js, the pictures js/art-trails.js. It opens from the star map
// (js/campaign.js) in the same window, and its buttons' clicks come through that window's one handler
// (js/panels.js), which calls trailClick() here.
// Saved: "trails", for each champion the stops done, the latest last (that is where the player stands), with
// "end" once its last scene was seen; and "rewards" (js/trails.js).

const trailOf = stage => TRAILS[CAMPAIGN[stage]?.champion] || null;
const trailDone = champion => { const l = PREFS.get("trails", {})?.[champion]; return Array.isArray(l) ? l : []; };
const trailMark = (champion, id) => PREFS.set("trails", { ...PREFS.get("trails", {}), [champion]: [...trailDone(champion).filter(x => x !== id), id] });
const trailStop = (stage, id) => trailOf(stage)?.stops.find(s => s.id === id);
const trailStopName = (stage, s) => (s.kind === "champion" ? champName(CAMPAIGN[stage].champion) : s.fight ? DATA.cardsById[s.fight.card].name : s.name);
// A stop is open when one of the stops before it is done. A champion beaten before the trail was there can always be met again.
function trailOpen(stage, s) {
  const champion = CAMPAIGN[stage].champion, done = trailDone(champion);
  return done.includes(s.id) || !s.needs || s.needs.some(id => done.includes(id)) || (s.kind === "champion" && campaignBeaten().includes(champion));
}
const trailHere = stage => trailDone(CAMPAIGN[stage].champion).filter(id => trailStop(stage, id)).pop() || "start";
const trailSpot = (stage, id) => trailStop(stage, id)?.at || trailOf(stage).start;

let trailWalk = null;   // the walk going on now: { finish }. One left behind (the trail was closed) must not end the next one
function showTrail(stage) {
  const trail = trailOf(stage), { champion, place } = CAMPAIGN[stage], done = trailDone(champion);
  if (!trail) { showCampaign(); return; }
  if (done.includes("champion") && !done.includes("end")) { showTrailEnd(stage); return; }
  if (U.screen !== "menu") showScreen("menu");
  trailWalk = null;
  const deck = DATA.decks[U.deckId], problem = deckProblem(U.deckId), gone = done.includes("end");
  const spot = ([x, y]) => `left:${artNum(x / 12.8)}%;top:${artNum(y / 7.2)}%`;
  const paths = trail.stops.filter(s => s.kind !== "secret"), secrets = trail.stops.filter(s => s.kind === "secret");
  const cellar = secrets.every(s => done.includes(s.id)) ? "open" : secrets.some(s => trailOpen(stage, s)) ? "lit" : "shut";
  const stop = s => {
    const isDone = done.includes(s.id), open = trailOpen(stage, s), known = isDone || (open && s.kind !== "secret");
    if (s.kind === "secret" && !open) return "";   // nothing to press, and nothing said, until it can be found
    const name = known ? trailStopName(stage, s) : T(s.kind === "secret" ? "trail_cellar" : `trail_${s.kind}`);
    return `<button type="button" class="tr-stop ${s.kind}${isDone ? " done" : open ? " open" : " locked"}${s.up ? " up" : ""}" data-trail="${s.id}" style="${spot(s.at)}" ${open ? "" : "disabled"}${known || !open ? "" : ` aria-label="${esc(name)}"`}>
      ${s.kind === "secret" && !isDone ? "" : `<span class="tr-sign" aria-hidden="true">${trailSign(isDone ? "done" : s.kind)}</span><span class="tr-plate">${esc(name)}</span>`}</button>`;
  };
  const walker = trail.walker?.at(done);
  openModal(`<div class="star-map trail-map" data-stage="${stage}" data-dismiss-to-map>
    <div class="tr-stage"><div class="tr-land" aria-hidden="true">${trailLand(trail.land, { cellar, gone })}</div>
      ${walker ? `<span class="tr-walker" aria-hidden="true" style="${spot(walker)}">${figureHTML(trail.walker.card)}</span>` : ""}
      ${trail.stops.map(stop).join("")}
      <span class="tr-hero" aria-hidden="true" style="${spot(trailSpot(stage, trailHere(stage)))}">${figureHTML(deckLeader(deck))}</span></div>
    <div class="sm-head"><h2 id="modal-title">${esc(place)}</h2><p>${esc(T("trail_count", { n: paths.filter(s => done.includes(s.id)).length, total: paths.length }))}<br>${esc(T("trail_secrets", { n: secrets.filter(s => done.includes(s.id)).length, total: secrets.length }))}</p>
      ${problem ? `<p class="deck-problem">${esc(problem)}</p>` : ""}</div>
    <div class="sm-buttons"><button type="button" class="btn btn-small" data-camp-deck>${esc(T("campaign_change_deck"))}</button><button type="button" class="btn btn-small" data-camp-back>${esc(T("campaign_to_map"))}</button></div></div>`);
  $(".tr-stop.open")?.focus({ preventScroll: true });
}

// The way along the road from one stop to another: the fewest pieces that join them, as points to walk.
function trailWay(trail, from, to) {
  const seen = { [from]: [] }, queue = [from];
  while (queue.length && !seen[to]) {
    const at = queue.shift();
    for (const [a, b, d] of trail.legs) for (const [x, y, back] of [[a, b, false], [b, a, true]]) if (x === at && !seen[y]) { seen[y] = [...seen[at], { d, back }]; queue.push(y); }
  }
  return (seen[to] || []).flatMap(({ d, back }) => {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    const len = path.getTotalLength(), n = Math.max(2, Math.round(len / 24)), pts = Array.from({ length: n + 1 }, (_, i) => { const p = path.getPointAtLength(len * i / n); return [p.x, p.y]; });
    return back ? pts.reverse() : pts;
  });
}
// The champion walks to a stop, and its window opens there. A second tap while it walks brings it there at once.
function walkTrail(stage, id) {
  if (trailWalk) { trailWalk.finish(); return; }
  const hero = $(".tr-hero"), s = trailStop(stage, id), pts = trailWay(trailOf(stage), trailHere(stage), id);
  if (!s || !trailOpen(stage, s)) return;
  const walk = trailWalk = {};
  const arrive = () => { if (trailWalk !== walk) return; trailWalk = null; if (hero.isConnected) openTrailStop(stage, id); };
  if (pts.length < 2 || REDUCED_MOTION) { arrive(); return; }
  const ms = Math.min(1500, 350 + pts.length * 26);
  hero.classList.add("walking");
  hero.classList.toggle("left", pts[pts.length - 1][0] < pts[0][0]);
  const a = hero.animate(pts.map(([x, y]) => ({ left: `${x / 12.8}%`, top: `${y / 7.2}%` })), { duration: ms, easing: "ease-in-out", fill: "forwards" });
  walk.finish = () => a.finish();
  a.onfinish = arrive;
}

// The window at a stop: its picture, its words, and what can be done there.
// Escape, or a tap outside, goes back to the trail (or, from the last scene, on to the star map).
function trailWindow(stage, { pic, step, name, text, note = "", buttons, toMap = false }) {
  openModal(`<div class="camp-intro trail-window" data-dismiss-to-map="${toMap ? "" : stage}" style="--fc:${DATA.factions[CAMPAIGN[stage].faction]?.color || "#888"}">
      <div class="stop-pic" aria-hidden="true">${pic}</div>
      <div><p class="camp-step">${esc(step)}</p><h2 id="modal-title">${esc(name)}</h2>
      <p class="camp-story">${esc(text)}</p>${note ? `<p class="camp-tag">${esc(note)}</p>` : ""}
      <div class="detail-actions">${buttons}</div></div></div>`);
}
const trailButton = (attr, words, primary) => `<button type="button" class="btn${primary ? " btn-primary" : ""}" ${attr}>${esc(T(words))}</button>`;
function openTrailStop(stage, id) {
  const s = trailStop(stage, id), champion = CAMPAIGN[stage].champion, back = trailButton(`data-camp-trail="${stage}"`, "trail_back");
  if (s.kind === "champion") { playCampaignMatch(stage); return; }
  const step = T(`trail_${s.kind}`), name = trailStopName(stage, s), text = s.text;
  const pic = s.pic ? trailScene(s.pic) : lineArt(s.card || s.fight.card);
  if (s.fight) { trailWindow(stage, { pic, step, name, text, note: T("trail_health", { n: s.fight.health }), buttons: trailButton(`data-trail-fight="${id}" data-stage="${stage}"`, "trail_begin", true) + back }); return; }
  trailMark(champion, id);   // a story or a prize is done once it is opened
  const won = s.reward && !rewardsWon().includes(s.reward);
  if (s.reward) winReward(s.reward);
  const on = trailButton(`data-camp-trail="${stage}"`, "trail_on", true);
  trailWindow(stage, { pic, step, name, text, note: s.kind === "secret" ? T("trail_secret_prize") : "", buttons: won ? trailButton(`data-trail-prize="${s.reward}" data-stage="${stage}"`, "trail_take", true) : on });
}
function showTrailPrize(stage, id) {
  trailWindow(stage, { pic: `<span class="prize-back" style="background-image:${esc(cardBackImage(id))}"></span>`, step: T("trail_prize"), name: T(REWARDS[id].name), text: T("trail_prize_back"),
    buttons: trailButton(`data-trail-use="${id}" data-stage="${stage}"`, "trail_use", true) + trailButton(`data-camp-trail="${stage}"`, "trail_keep") });
}
// After the champion falls: the trail's last scene, then the world mends on the star map.
function showTrailEnd(stage) {
  if (U.screen !== "menu") showScreen("menu");
  const { champion } = CAMPAIGN[stage], end = trailOf(stage).end, fresh = !worldsSeen().includes(champion);
  trailMark(champion, "end");
  trailWindow(stage, { pic: trailScene(end.pic), step: CAMPAIGN[stage].place, name: end.name, text: end.text, toMap: fresh,
    buttons: fresh ? trailButton("data-camp-back", "campaign_see_mend", true) : trailButton(`data-camp-trail="${stage}"`, "trail_on", true) });
}
function beginTrailFight(stage, id) {
  closeModal();
  startGame({ campaign: { stage, stop: id }, opponentDeckId: campaignDeck(CAMPAIGN[stage].faction), villager: trailStop(stage, id).fight });
}

function trailClick(b) {
  const d = b.dataset, stage = Number(d.stage ?? $(".trail-map")?.dataset.stage);
  if (d.trail != null) walkTrail(stage, d.trail);
  else if (d.trailFight != null) beginTrailFight(stage, d.trailFight);
  else if (d.trailPrize != null) showTrailPrize(stage, d.trailPrize);
  else if (d.trailUse != null) { setCardBack(d.trailUse); showTrail(stage); }
  else if (d.campTrail != null) showTrail(Number(d.campTrail));
}
