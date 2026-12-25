// Shardfall table layouts: where every piece of the table sits, and how the table fits the screen.
// Split out of js/ui.js and js/board.js (Dec 2026); loaded before both (GAME_SCRIPTS in js/data.js).
//
// There is one table, drawn by one render() (js/board.js), with three layouts:
//   DESK    the full 1440x1000 table, for a computer or a tablet
//   SMALL   the same table with a bigger hand, for a small screen that isn't a phone held sideways
//   phone   a phone held sideways: only the two front rows, the middle band and the hand, so the cards
//           are about twice as big. Health, mana, deck and graveyard are in panels at the left
//           (renderSideInfo, js/help.js) and the buttons in a column at the right (renderControls).
//           Built for the exact screen by phoneLayout().
// L is the layout in use. Code that needs a position asks L (or the helpers below), never a number,
// so a flight, a crack or an arrow lands in the right place on every screen.

// A card in the hand is CARD_W x CARD_H. Characters on the table are drawn bigger (FIELD_W x
// FIELD_H) and the back row (areas, equipment, deck and graveyard) smaller (BACK_W x BACK_H), so
// the fighters are what the eye goes to.
const CARD_W = 95, CARD_H = 135, FIELD_W = 114, FIELD_H = 162, BACK_W = 72, BACK_H = 102;

const DESK = {
  w: 1440, h: 1000,                            // the size of the table (the LÖVE virtual size)
  top:    { chars: 186, backline: 74 },
  bottom: { chars: 452, backline: 624 },
  backX: 214, deckX: 30, graveX: 112, slot: 80, charStep: 126, frontW: 1140,
  midX: 720,                                   // the middle of the table, left to right
  // Fixed pieces drawn by render() (js/board.js): where each sits, and its size
  menuBtn:  { x: 16, y: 11, w: 110, h: 44 },   // ☰ Menu
  phaseBtn: { x: 1220, y: 372, w: 200, h: 56 },  // Draw card / To battle → / …
  passBtn:  { x: 1240, y: 942, w: 180, h: 48 },  // Pass turn
  payDraw:  { x: 28, y: 558, w: 114, h: 54 },    // Extra card, 3 mana: on top of your deck
  oppHand:  { x: 960, y: 7 },                    // the other player's cards, face down
  turnInfoY: 372,                                // "Round n · whose turn"
  // The Battle buttons (All attack / Attack + Clear / Done blocking) sit in the bottom bar, just
  // left of Pass turn, outside the table (the owner's playtest, 2 Dec 2026: in the middle they were
  // too small). Attack and Clear share the space: Attack is goW wide, Clear takes the rest.
  battleBtns: { x: 860, y: 942, w: 370, h: 48, goW: 250 },
  // The hand: a card's size, its top, the room between cards, how much the fan bends, and the line
  // a dragged card must cross to be played.
  hand: { w: CARD_W, y: 770, gap: 105, room: 800, bend: 0.05, turn: 0.0007, line: 740 },
  shard: { x: 365, y: 398 },                   // the big shard (js/board-marks.js)
  mid: { x: 720, y: 430 },                     // where a card is shown big, and shockwaves start
  plate: { top: { x: 570, y: 40 }, bottom: { x: 570, y: 960 } },   // each player's name plate...
  life:  { top: { x: 554, y: 33 }, bottom: { x: 554, y: 967 } },   // ...and the health shard on it
  mana:  { top: { x: 1203, y: 250 }, bottom: { x: 223, y: 470 } },   // "+1 MANA"
  say: { x: 185, y: 40 },                      // a champion's speech bubble, from the plate
  spell: { left: 24, top: 70, width: 1392, height: 650 },          // where a spell can be let go of
};
const SMALL = { ...DESK, hand: { w: 124, y: 722, gap: 150, room: 1280, bend: 0.03, turn: 0.0007, line: 740 } };
let L = DESK;

// A phone held sideways, w x h screen pixels; left and right are the pixels the panels and buttons
// take, low the pixels to keep clear at the bottom (an iPhone's home bar).
const PHONE_ROWS = 548;   // table units from the top row to the bottom of the hand, packed tight
function phoneLayout(w, h, left, right, low) {
  // As big as the height allows, but always wide enough for four characters side by side.
  const scale = Math.min(1, (h - low) / PHONE_ROWS, (w - left - right) / 520);
  const W = w / scale, H = h / scale, spare = (h - low) / scale - PHONE_ROWS;   // a taller screen spreads the rows out
  const x0 = left / scale, x1 = W - right / scale, mid = (x0 + x1) / 2;
  const top = 6 + spare * 0.15, band = top + FIELD_H + spare * 0.2, bottom = band + 54 + spare * 0.2, hand = bottom + FIELD_H + 6 + spare * 0.3;
  const lift = (FIELD_H - BACK_H) / 2, panelX = Math.max(40, x0 - 60);
  return { ...DESK, phone: true, scale, w: W, h: H, x0, x1, midX: mid, bandY: band,
    top: { chars: top, backline: top + lift }, bottom: { chars: bottom, backline: bottom + lift },
    frontW: x1 - x0, oppHand: { x: panelX, y: 20 },
    hand: { w: 112, y: hand, gap: 122, room: x1 - x0 - 10, bend: 0.012, turn: 0.0004, line: hand + 24 },
    shard: { x: x1 - 44, y: band + 26 }, mid: { x: mid, y: band + 60 },
    plate: { top: { x: x0 + 20, y: top + 60 }, bottom: { x: x0 + 20, y: H - 90 } }, life: { top: { x: x0 + 20, y: top + 60 }, bottom: { x: x0 + 20, y: H - 90 } },
    mana: { top: { x: x0 + 30, y: top + 90 }, bottom: { x: x0 + 30, y: H - 120 } },
    pile: { top: { x: panelX, y: top + 90 }, bottom: { x: panelX, y: H - 60 } },
    say: { x: 0, y: 0 }, spell: { left: x0, top: 4, width: x1 - x0, height: hand - 10 } };
}

// ---------------------------------------------------------------------------
// Where cards sit
// ---------------------------------------------------------------------------
const rowOwner = side => S.players[side === "bottom" ? viewIdx() : 1 - viewIdx()];
// The back row (areas and equipment). On a phone it has no row of its own: the cards sit at the left
// end of the front row, overlapping when there are several, and the characters start after them.
const PHONE_BACK_W = 134;   // most room the phone's back row takes beyond its first card
const backStep = n => (L.phone ? Math.min(50, PHONE_BACK_W / Math.max(1, n - 1)) : L.slot);
const backX = (i, n) => (L.phone ? L.x0 : L.backX) + i * backStep(n);
// The room the characters of one side have.
function frontRow(side) {
  if (!L.phone) return { left: L.midX - L.frontW / 2, right: L.midX + L.frontW / 2 };
  const n = backlineCount(rowOwner(side));
  return { left: L.x0 + (n ? BACK_W + (n - 1) * backStep(n) + 10 : 0), right: L.x1 - (S.shard ? 86 : 0) };
}
// Characters are spaced out evenly around the middle and squeeze together when there are many (there
// is no limit). Where character i of n starts, left to right.
function charX(i, n, side) {
  const { left, right } = frontRow(side);
  const step = Math.min(L.charStep, (right - left - FIELD_W) / Math.max(1, n - 1)), w = (n - 1) * step + FIELD_W;
  return Math.max(left, Math.min(right - w, L.midX - w / 2)) + i * step;
}
// Where character i of a side's row sits: its box (x, y), and how big its card is drawn (k). One row,
// unless the pop-up table is crowded: then two (js/popup.js).
function charSpot(i, chars, side) {
  const n = chars.length;
  return popTwoRows(n, side) ? popSpot(i, chars, side) : { x: charX(i, n, side), y: L[side].chars, k: 1 };
}
function handPos(i, n) {
  const { w, y, gap, room, bend, turn } = L.hand;
  const step = Math.min(gap, room / Math.max(1, n)), d = (i - (n - 1) / 2) * step;   // from the middle of the hand
  return { x: (L.phone ? L.midX : L.w / 2) - w / 2 + d, y: y + Math.abs(d) * bend, rot: d * turn };
}
// Center of a character on the stage, for floating numbers.
function charCenter(uid) {
  for (const p of S.players) {
    const i = p.field.chars.findIndex(c => c.uid === uid), side = sideOf(p.idx);
    if (i >= 0) { const at = charSpot(i, p.field.chars, side); return { x: at.x + FIELD_W / 2, y: at.y + FIELD_H / 2 }; }
  }
  const el = document.querySelector(`.field-card[data-uid="${uid}"]`);
  if (el) return { x: el.offsetLeft + FIELD_W / 2, y: el.offsetTop + FIELD_H / 2 };
  return { x: L.w / 2, y: L.h / 2 };
}
// Where effects aimed at a player land. On a phone the health is in the panel beside the table, so
// they land at the table's left edge, next to it.
const plateCenter = idx => ({ ...L.plate[sideOf(idx)] });
const lifeCenter = idx => ({ ...L.life[sideOf(idx)] });
// Where a player's deck and graveyard piles sit (centres).
const pileAt = (idx, which) => (L.phone ? { ...L.pile[sideOf(idx)], w: 30 }
  : { x: (which === "grave" ? L.graveX : L.deckX) + BACK_W / 2, y: L[sideOf(idx)].backline + BACK_H / 2, w: BACK_W });
// The place in your back row a dragged equipment card can be let go in.
function inBackRow(pt) {
  const y = L.bottom.backline;
  if (pt.y < y - 10 || pt.y > y + BACK_H + 10) return false;
  if (!L.phone) return pt.x >= L.backX - 10 && pt.x <= L.backX + RULES.maxBackline * L.slot;
  const n = backlineCount(rowOwner("bottom")) + 1;
  return pt.x <= backX(n - 1, n) + BACK_W + 10;
}

// ---------------------------------------------------------------------------
// Fitting the table to the screen
// ---------------------------------------------------------------------------
// The table covers the part of the page actually on screen (the visual viewport). Phone
// browsers can show less than the whole page: when it was zoomed in on the menu, or for a
// moment after rotating. Sizing to the whole page then pushed half the board off screen.
function fitGameToScreen() {
  const vv = window.visualViewport;
  if (!vv) return;
  Object.assign($("#game").style, {
    top: vv.offsetTop + "px", left: vv.offsetLeft + "px", right: "auto", bottom: "auto",
    width: vv.width + "px", height: vv.height + "px", minHeight: "0",
  });
}
// The notch and the home bar, in screen pixels (--sai-* in css/style.css).
function safeInsets() {
  const cs = getComputedStyle($("#safe-probe"));
  return { left: parseFloat(cs.paddingLeft) || 0, right: parseFloat(cs.paddingRight) || 0, bottom: parseFloat(cs.paddingBottom) || 0 };
}
// Sets L, U.small, U.phone, U.dock, U.pane (a phone's side columns, in screen pixels) and U.scale for
// the screen as it is now, and places the stage.
// Returns true when the table must be drawn again (another layout, or another phone size).
function fitStage() {
  fitGameToScreen();
  const wrap = $("#stage-wrap"), stage = $("#stage"), game = $("#game");
  const was = L, gw = game.clientWidth, gh = game.clientHeight;
  U.small = Math.min(gw / DESK.w, gh / DESK.h) < 0.62;
  U.phone = U.small && gw > gh * 1.2;
  U.dock = null;
  wrap.classList.toggle("phone", U.phone);   // a phone's table runs under the notch: only the panels keep clear of it
  stage.classList.toggle("small", U.small);
  stage.classList.toggle("phone", U.phone);
  const w = wrap.clientWidth, h = wrap.clientHeight;
  let x = 0, y = 0;
  if (U.phone) {
    const inset = safeInsets(), side = Math.round(Math.max(92, Math.min(118, w * 0.135)));
    U.pane = { low: inset.bottom * 0.6, left: { x: inset.left + 4, w: side }, right: { x: w - inset.right - 4 - side, w: side } };
    let right = inset.right + side + 10;
    if (U.tutorial) {   // the tutorial's coach takes the place of the buttons
      const pw = Math.round(Math.max(230, Math.min(320, w * 0.3)));
      U.dock = { x: w - inset.right - pw, y: 0, w: pw, h };
      right = inset.right + pw + 6;
    }
    L = phoneLayout(w, h, inset.left + side + 10, right, U.pane.low);
    U.scale = L.scale;
    for (const [k, v] of Object.entries({ "--x0": L.x0, "--x1": L.x1, "--row": L.x1 - L.x0, "--band": L.bandY, "--mid": L.midX, "--my-row": L.bottom.chars })) stage.style.setProperty(k, v.toFixed(1) + "px");
  } else {
    L = U.small ? SMALL : DESK;
    let bw = w, bh = h;
    // Held upright, the tutorial's coach gets its own panel under the table.
    if (U.tutorial && U.small) {
      const ph = Math.round(Math.max(h * 0.45, h - (w * L.h) / L.w));
      U.dock = { x: 0, y: h - ph, w, h: ph };
      bh = h - ph;
    }
    U.scale = Math.min(bw / L.w, bh / L.h);
    x = (bw - L.w * U.scale) / 2; y = (bh - L.h * U.scale) / 2;
  }
  stage.style.width = L.w + "px"; stage.style.height = L.h + "px";
  // How big 44 screen pixels (a comfortable thumb) is in the table's own units. The board is
  // shrunk to fit a phone, so its little buttons borrow this for an invisible bigger tap area.
  document.documentElement.style.setProperty("--tap", (44 / U.scale).toFixed(1) + "px");
  stage.style.transform = `translate(${x}px, ${y}px) scale(${U.scale})`;
  aimEl.setAttribute("viewBox", `0 0 ${L.w} ${L.h}`);
  const moved = was !== L && !(was.phone && L.phone && Math.abs(was.w - L.w) < 1 && Math.abs(was.h - L.h) < 1);
  if (moved) { U.scar = null; MOTION.game = null; }   // the cracks start at the shard's new place, and cards don't fly to theirs
  return moved;
}
// Phones resize the page when the browser bars slide in and out, and on rotation.
function onResize() {
  if (U.screen !== "game") return;
  if (fitStage() && S) render();
  else renderOverlays();
}
window.addEventListener("resize", onResize);
window.visualViewport?.addEventListener("resize", onResize);
window.visualViewport?.addEventListener("scroll", onResize);
// Some phones report the new size a moment after they finish rotating.
window.addEventListener("orientationchange", () => { onResize(); setTimeout(onResize, 300); setTimeout(onResize, 800); });
