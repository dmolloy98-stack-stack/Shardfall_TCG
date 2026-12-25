// The pop-up table (Settings, off to start with; the owner's idea, 24 Dec 2026): the table tilts
// back, each card lies on it, and its character stands up off the card like a page of a pop-up book.
// Looks only: no rule, and no position on the table, changes.
//
// How it works. Nothing is really in 3D. A character keeps the box it has on the flat table (FIELD_W
// x FIELD_H, js/layout.js): the card is drawn lying back at the foot of the box (css/style.css, "the
// pop-up table"), and its picture's character, cut out (artPart in js/art-kit.js), stands in the
// rest. So arrows, flights, damage numbers and the phone's layout need nothing new. Taps do in a crowd:
// there the boxes overlap, so only the card itself takes them ("A crowd" in css/style.css).
//
// How attacks look here is js/popup-attacks.js.

// Up to this many characters a side, everyone stands. Past it, the ones waiting lie down on their
// cards, so the table stays readable: only champions, whoever is in the attack and the one picked or
// pointed at stand up. There is no limit on how many characters there can be (the owner's rule).
// In two rows (popSpot below) those that stand are small, so nobody in front hides the numbers behind;
// they are full size again when they charge. Champions keep a column to themselves and stay big. (The
// owner's pick of three after his first match on it, 24 Dec 2026.)
const POP_ROOM = 5;

// A character can stand when its drawing says where the character starts ("// figure"); a champion has
// a standing figure of its own.
const isChampionCard = c => LINE_ART_FULL.has(c.artKey);
const canStandUp = c => (isChampionCard(c) ? !!FIGURES[c.artKey] : !!LINE_ART[c.artKey]?.includes(FIGURE_MARK));
const stillOn = (map, uid) => (map.get(uid) ?? 0) > performance.now();
function popStands(c, n) {
  if (!canStandUp(c)) return false;
  return n <= POP_ROOM || isChampionCard(c) || U.selected === c.uid || U.popPeek === c.uid || stillOn(U.popHold, c.uid)
    || !!planOf(c.uid) || !!S.combat?.attackers.some(x => x.uid === c.uid) || !!S.combat && blocksShown().some(([b]) => b === c.uid);
}
// What fieldHTML (js/board.js) needs for a character: extra classes, how its card is drawn, and the figure.
function popLook(c, n, spot) {
  if (!U.popup) return null;
  const up = popStands(c, n), crowd = spot.k < 1, cls = [];
  if (!up) U.popLate.delete(c.uid);
  if (crowd) cls.push("crowd");
  if (up) cls.push("stands");
  if (up && isChampionCard(c)) cls.push("big");
  if (stillOn(U.popAway, c.uid)) cls.push("away");
  return { cls, card: up ? "up" : "flat", html: up ? popFigure(c, crowd && !isChampionCard(c)) : "" };
}
// A figure's shadow, and the figure itself: its paper edge is an image, its picture is drawn, so its parts can move.
const popDelay = late => (late ? `;--pd:${late}ms` : "");
const popShadeHTML = (key, late) => `<div class="pop-shade" aria-hidden="true" style="--pp:${figureVar(key, "shade")}${popDelay(late)}"></div>`;
const popFigHTML = (key, late) => `<div class="pop-fig" aria-hidden="true" style="--pp:${figureVar(key, "paper")}${popDelay(late)}">${artTag(key + "__fig")}</div>`;
// small: in a crowd, where its skills, levels and equipment stay on the card.
function popFigure(c, small) {
  const levels = levelPips(c), gear = c.equipped?.length;
  const chip = levels || gear ? `<div class="pop-chip">${levels ? `<span title="${levels.title}">${levels.stars}</span>` : ""}${gear ? `<i title="Equipped">●${gear}</i>` : ""}</div>` : "";
  const skills = c.skills?.length ? `<div class="pop-skills" aria-hidden="true">${c.skills.map(k => skillIconHTML(DATA.skills[k])).join("")}</div>` : "";
  const late = U.popLate.get(c.uid);   // a card just played lands first, then its character pops up
  if (small) return popShadeHTML(c.artKey, late) + popFigHTML(c.artKey, late);
  return `${popShadeHTML(c.artKey, late)}${popFigHTML(c.artKey, late)}${skills}${chip}`;
}
onGameEvent((type, d) => {
  if (type !== "enter" || !U.popup) return;
  const c = findChar(d.uid)?.c;
  if (c) U.popLate.set(d.uid, c.manaCost >= SHOWCASE_COST ? 1150 : MOVE_MS);
});
// After a redraw: a character that stood and now waits lying down folds back onto its card.
function popAfterRender() {
  const now = new Set(U.popup ? [...document.querySelectorAll("#board .field-card.stands")].map(el => +el.dataset.uid) : []);
  if (U.popup && !REDUCED_MOTION) {
    const down = [...U.popUp].filter(uid => !now.has(uid) && !POP_ACTORS.has(uid)).map(uid => document.querySelector(`#board .field-card[data-uid="${uid}"]`)).filter(Boolean);
    for (const el of down.slice(0, 8)) {
      const c = findChar(+el.dataset.uid)?.c;
      if (c) fxDiv(`pop-folding${el.classList.contains("crowd") ? " crowd" : ""}${isChampionCard(c) ? " big" : ""}`, `left:${el.offsetLeft}px;top:${el.offsetTop}px;${popVarsOf(el)}`, 260).innerHTML = popFigHTML(c.artKey);
    }
  }
  U.popUp = now;
}
// The card's size, and how far its sides lean toward the middle of the table, as things lying flat do.
const POP_DEPTH = 1300;
const popVars = spot => `;--k:${spot.k.toFixed(3)};--sk:${(Math.atan((spot.x + FIELD_W / 2 - L.midX) / POP_DEPTH) * 180 / Math.PI).toFixed(1)}deg`;

// The same settings read back from a card on the table, for a copy of it (js/table-effects.js).
const popVarsOf = el => (U.popup ? ["--k", "--sk"].map(v => `${v}:${el.style.getPropertyValue(v)}`).join(";") : "");

// ---------------------------------------------------------------------------
// A crowd: two rows of smaller cards
// ---------------------------------------------------------------------------
// Once one row of cards would overlap, the ones waiting sit two deep, in pairs. A champion keeps a
// column to itself, so a figure that always stands never hides a card.
function popTwoRows(n, side) {
  if (!U.popup || n <= POP_ROOM) return false;
  const { left, right } = frontRow(side);
  return (right - left - FIELD_W) / (n - 1) < FIELD_W + 2;
}
const POP_ROW_GAP = 82;   // from the back row's cards to the front row's
function popSpot(i, chars, side) {
  const cols = [];
  let half = null;   // a column with one place left
  chars.forEach((c, j) => {
    if (isChampionCard(c)) cols.push([j]);
    else if (half) { half.push(j); half = null; }
    else cols.push(half = [j]);
  });
  const { left, right } = frontRow(side), m = cols.length, col = cols.findIndex(x => x.includes(i));
  const k = Math.max(0.56, Math.min(0.8, (right - left) / (m * FIELD_W * 1.04)));
  const step = Math.min(FIELD_W * k * 1.12, (right - left - FIELD_W * k) / Math.max(1, m - 1)), w = (m - 1) * step + FIELD_W * k;
  const x0 = Math.max(left, Math.min(right - w, L.midX - w / 2)) - FIELD_W * (1 - k) / 2;   // the box is wider than its card
  const back = cols[col].length > 1 && cols[col][0] === i, alone = isChampionCard(chars[i]);
  return { x: x0 + col * step, y: L[side].chars + (alone ? 0 : back ? 8 - POP_ROW_GAP * Math.max(0.8, k / 0.8) : 8), k: alone ? Math.max(k, 0.8) : k };
}

// ---------------------------------------------------------------------------
// Scenery
// ---------------------------------------------------------------------------
// On the Two Worlds board each world's own things stand at the ends of its row (POP_SCENERY in
// js/art-popup.js). One folds away when the row, the big shard or the phone's back row needs its place.
const PROP_W = 96, PROP_H = 104;
function popSceneryHTML(p, side) {
  const world = landOf(p).faction;   // the big shard's breaker has both halves (js/board.js)
  if (!U.popup || U.skin !== "worlds" || !POP_SCENERY[world]) return "";
  const st = $("#stage"), chars = p.field.chars, xs = chars.map((c, i) => charSpot(i, chars, side).x);
  const from = Math.min(...xs, Infinity), to = Math.max(...xs, -Infinity) + FIELD_W;
  const left = L.midX - L.frontW / 2, right = L.midX + L.frontW / 2;
  return (L.phone ? [0, 1] : [0, 1, 2, 3]).map(i => {
    const front = L.phone || i > 1, x = i % 2 ? right - PROP_W - (front ? 4 : 30) : left + (front ? 4 : 30), y = L[side].chars + (front ? 156 : 84) - PROP_H;
    const folded = i % 2 ? to > x - 12 || L.phone && !!S.shard : from < x + PROP_W + 12 || L.phone && frontRow(side).left > left;
    const name = `--pop-${world}-${i}`;
    if (!st.style.getPropertyValue(name)) st.style.setProperty(name, popProp(world, i));
    return `<i class="pop-prop${folded ? " folded" : ""}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;background-image:var(${name})"></i>`;
  }).join("");
}

// On a crowded side, pointing at a card with a mouse stands its character up for a look.
$("#board").addEventListener("pointerover", e => {
  if (!U.popup || e.pointerType !== "mouse" || !S) return;
  const el = e.target.closest?.(".field-card"), uid = el ? Number(el.dataset.uid) : null;
  if (uid === U.popPeek) return;
  const before = U.popPeek;
  U.popPeek = uid;
  const crowded = x => x != null && (findChar(x)?.p.field.chars.length ?? 0) > POP_ROOM;
  if ((crowded(uid) || crowded(before)) && !drag) render();
});
