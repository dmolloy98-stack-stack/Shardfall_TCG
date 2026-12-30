// The trails inside the worlds: what stands on each, in the order it is met, and the words. A world with no
// trail here still opens its champion's story card straight from the star map. The screen is js/trail-map.js,
// the pictures js/art-trails.js, the story bible docs/world.md (the clue log there lists which lines are
// clues). The words here were approved by the owner (30 Dec 2026): don't reword them unasked.
//
// A trail, by the CardID of its world's champion:
//   land     its picture (TRAIL_LANDS)
//   start    where the player's champion comes in, on the 1280 x 720 land
//   legs     the road, in pieces: [from stop, to stop, SVG path]; the champion walks along them
//   walker   someone who is on the trail too: { card, at(done) }, at giving the spot, or null once gone
//   stops    in order, each one:
//     kind     fight, story, reward, champion or secret
//     at       where it stands; up: its name sits above the sign
//     needs    any ONE of these stops opens it (none: open from the start), so a path can split and join
//     name     what it is called; a fight is called after its card
//     text     the words shown there (a fight: before the match, and after a win)
//     fight    { card, health, deck }: a short match against that villager, with that deck and no champion
//     pic      its picture (TRAIL_SCENES); a card's own picture for a fight, or with "card"
//     reward   what is found there (REWARDS)
//   end      the scene after its champion falls: { name, pic, text }
const trailDeck = list => list.split(" ").map(e => { const [cardId, n] = e.split(":"); return { cardId, quantity: Number(n) }; });

const TRAILS = {
  the_simplistic: {
    land: "Simple",
    start: [104, 506],
    legs: [
      ["start", "farmer", "M104 506Q150 492 196 490"],
      ["farmer", "edge", "M196 490L250 492Q300 400 420 402"],
      ["farmer", "swordsman", "M196 490L250 492Q380 520 470 530"],
      ["edge", "scarecrow", "M420 402Q560 400 640 474"],
      ["swordsman", "scarecrow", "M470 530Q560 520 640 474"],
      ["scarecrow", "defender", "M640 474Q760 412 880 452"],
      ["defender", "champion", "M880 452Q980 500 1050 492"],
      ["defender", "cellar", "M880 452Q900 580 800 672"],
    ],
    // The Simple Wanderer, always a little further along than it was
    walker: { card: "simple_wanderer", at: done => (done.includes("end") ? null : done.includes("scarecrow") ? [968, 462] : done.includes("edge") || done.includes("swordsman") ? [578, 452] : done.includes("farmer") ? [358, 402] : [250, 448]) },
    stops: [
      { id: "farmer", kind: "fight", at: [196, 490],
        fight: { card: "simple_farmer", health: 10, deck: trailDeck("simple_farmer:4 simple_barkeep:3 simple_baker:3 orchard_hand:4 simpler_farmer:2 herd:2 slap:1 sword:3 helm:1 early_harvest:2 simple_wizard:2") },
        text: "The Simple Farmer has dug up a shard. It is planting it in the row with the turnips. Over the fence, the Simple Wanderer asks it something. \"What's past the hill?\" The Farmer thinks about this for so long that a turnip comes up. Then a stranger comes up the path, looking at the shard, and it picks up its hoe with some relief.",
        after: "\"Turnips,\" the Farmer says at last. \"Past the hill. Probably turnips.\" The Wanderer is already walking, one foot in each of yesterday's footprints." },
      { id: "edge", kind: "story", at: [420, 402], up: true, needs: ["farmer"], name: "The edge of the village", card: "simple_wanderer",
        text: "The Wanderer's path runs to the edge of the village and stops. It is one footprint deep, worn by the same walk every day. The Wanderer puts one foot in the long grass and waits. Nothing happens. It puts the other foot in. Then the village bell rings, and it runs home, landing in every old footprint. It misses one." },
      { id: "swordsman", kind: "fight", at: [470, 530], needs: ["farmer"],
        fight: { card: "simple_swordsman", health: 12, deck: trailDeck("simple_swordsman:4 simple_farmer:4 simple_baker:4 orchard_hand:4 simple_wizard:4 sword:2 simpler_farmer:2 herd:2 village_blacksmith:1 sabre:1") },
        text: "\"Sword up. Feet planted.\" The Simple Swordsman blocks the short way to the gate. The Wanderer walks around it. The Swordsman turns. The Wanderer tries the other side. The Swordsman turns.",
        after: "The Swordsman finds a scratch on its sword, the first one ever. It sits down to look at it. The Wanderer steps over its feet." },
      { id: "scarecrow", kind: "reward", at: [640, 474], needs: ["edge", "swordsman"], name: "The scarecrow", pic: "scarecrow", reward: "back_turnips",
        text: "A scarecrow holds its arms out toward the gate. Someone tied a shard where a heart would go, and it comes loose easily. A small bag hangs from one hand: a clean hat and a turnip for the road. It is the Wanderer's. It has been packed for so long that the turnip has sprouted." },
      { id: "defender", kind: "fight", at: [880, 452], up: true, needs: ["scarecrow"],
        fight: { card: "simple_defender", health: 15, deck: trailDeck("simple_defender:3 simple_swordsman:3 simple_baker:4 orchard_hand:4 simple_wizard:4 simpler_farmer:1 simple_farmer:3 herd:2 simpledom:2 simplicity:1 early_harvest:3") },
        text: "The gate is shut. The Simple Defender stands in front of it, facing the village. \"Nobody goes out,\" it says. \"Why?\" says the Wanderer. The Defender starts to answer. It gets as far as \"Because.\"",
        after: "The Defender moves over. The Wanderer has one hand on the gate when a voice comes across the field. \"Nice turnips. Nice day. Why fight?\" Every villager stops what it is doing. The Defender moves back. The hand comes off the gate." },
      { id: "champion", kind: "champion", at: [1050, 492], needs: ["defender"] },
      // Its prize is an art style the owner still has to choose; whoever has found the cellar gets it then.
      { id: "cellar", kind: "secret", at: [760, 672], up: true, needs: ["defender"], name: "The first turnip", pic: "cellar",
        text: "Under the hill there is a cellar, with one shelf, and on it, one turnip. It is the same as every turnip in the field, down to the bent leaf. A small label is tied to it: 1." },
    ],
    end: { name: "Past the hill", pic: "gate",
      text: "The gate is open. The Wanderer stands in it with its bag. Then it takes one step where there is no footprint, and another. In the field, the Farmer watches it go over the hill. When it bends down again, it leaves a gap in the row." },
  },
};

// What can be found on the trails, kept for good (even when the campaign is started over). Looks only, never
// power (the owner's rule, 29 Dec 2026). A card back: its picture is CARD_BACKS[art] in js/art-trails.js.
const REWARDS = {
  back_turnips: { kind: "back", art: "turnips", name: "reward_back_turnips" },
};
const rewardsWon = () => { const l = PREFS.get("rewards", []); return Array.isArray(l) ? l.filter(id => REWARDS[id]) : []; };
const winReward = id => PREFS.set("rewards", [...new Set([...rewardsWon(), id])]);
const cardBacksWon = () => rewardsWon().filter(id => REWARDS[id].kind === "back");

// The player's own card back: on their deck, on the table and beside it (css/style.css, --my-back).
const cardBack = () => { const id = PREFS.get("cardBack", null); return cardBacksWon().includes(id) ? id : null; };
const cardBackImage = id => `url("data:image/svg+xml,${encodeURIComponent(cardBackArt(REWARDS[id]?.art))}")`;
function applyCardBack() {
  const id = cardBack(), st = document.documentElement.style;
  if (id) st.setProperty("--my-back", cardBackImage(id)); else st.removeProperty("--my-back");
}
function setCardBack(id) { PREFS.set("cardBack", cardBacksWon().includes(id) ? id : null); applyCardBack(); }
applyCardBack();
// The choice in Settings, once there is one to make.
function cardBackChoice() {
  if (!cardBacksWon().length) return "";
  const tile = (id, name) => `<button type="button" class="skin-tile" data-back="${id || ""}" aria-pressed="${id === cardBack()}"><span class="skin-preview back-preview" style="background-image:${esc(cardBackImage(id))}"></span><strong>${esc(name)}</strong></button>`;
  return `<div class="menu-skins"><h3>${esc(T("settings_back"))}</h3><div class="skin-list compact">${tile(null, T("reward_back_plain"))}${cardBacksWon().map(id => tile(id, T(REWARDS[id].name))).join("")}</div></div>`;
}
