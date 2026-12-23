// Small page helpers every screen file uses, loaded before all of them (GAME_SCRIPTS in js/data.js),
// so any screen file can use them, even while it loads.
//   $("#board")      the first element matching a CSS selector
//   byId("modal")    an element by its id
//   esc(text)        text made safe to put inside HTML (names, card text, anything a player typed)
//   skillPic("rush") a skill's drawn symbol by its SkillID (js/art-pieces.js), for words that name a skill
//   tapConfirmed(button)  for "press again to confirm" buttons: false on the first press (the caller then
//                    changes the button's words), true only on a later press at least 0.4 s afterwards, so a
//                    quick double tap can't confirm by accident
const $ = sel => document.querySelector(sel);
const byId = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
const skillPic = id => `<i class="skill-ico" style="background-image:var(--skill-${id})" aria-hidden="true"></i>`;
function tapConfirmed(btn) {
  const now = performance.now(), first = Number(btn.dataset.sure);
  if (!first) { btn.dataset.sure = String(now); return false; }
  return now - first >= 400;
}
