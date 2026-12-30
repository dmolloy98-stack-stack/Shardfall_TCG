// The end of a match: the champion of the player at this screen, large, celebrating or taking the loss
// in its own way (js/art-figures.js), at its own home (js/art-boards.js), with the other player's
// champion further back in the opposite mood. The words are in a panel beside them.
// render() (js/board.js) draws this over the table once U.ended is set.
// The lines about points, trophies, stories and numbers come from js/progress.js and js/campaign.js.

const END_LOOK = { win: { pen: 0.62, dusk: 0.05 }, lose: { pen: 0.62, dusk: 0.5 }, draw: { pen: 0.62, dusk: 0.4 } };
// The champion a player's deck is led by (its CardID), or null. On a trail's small fight, the villager (p.face).
const leaderOf = p => p.champ?.id || p.champion || p.face || null;

function endScreenHTML() {
  const alone = S.players.filter(isHere).length === 1, winner = S.winner == null ? null : S.players[S.winner];
  const mood = !winner ? "draw" : alone && !isHere(winner) ? "lose" : "win";
  const big = !winner || alone ? S.players[viewIdx()] : winner, small = S.players[1 - big.idx];
  const title = !winner ? T("end_draw") : alone ? T(mood === "win" ? "end_victory" : "end_defeat") : T("end_wins", { name: winner.name });
  const sub = !winner ? T("end_both_fell") : T("end_wins_round", { name: winner.name, round: S.round });
  const camp = U.campaign ? campaignEndHTML(S.winner === 0) : null;
  const actions = camp ? camp.actions : `<button type="button" class="btn btn-primary" data-act="again">${esc(T("end_again"))}</button><button type="button" class="btn" data-act="tomenu">${esc(T("end_menu"))}</button>`;
  return `<div class="curtain endscreen ${mood}">
    <div class="end-scene" aria-hidden="true"><div class="end-sky"></div>
      <div class="end-land" style="background-image:${esc(boardLand(leaderOf(big), big.faction, true, END_LOOK[mood]))}"></div>
      <div class="end-fig small">${figureHTML(leaderOf(small), mood === "lose" ? "win" : "lose")}</div>
      <div class="end-fig">${figureHTML(leaderOf(big), mood === "win" ? "win" : "lose")}</div>
      <div class="end-fall">${"<i></i>".repeat(18)}</div></div>
    <div class="end-panel"><h2>${esc(title)}</h2><p>${esc(sub)}</p>${camp ? camp.story : ""}${recallHTML()}${masteryHTML()}${newTrophiesHTML()}${newLoreHTML()}${endStatsHTML()}<div class="detail-actions">${actions}</div></div>
  </div>`;
}
