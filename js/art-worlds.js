// The broken worlds of the campaign's star map (js/star-map.js), in the game's line art: a floating
// island for each fracture, torn in two. A new fracture needs a row in WORLD_COLORS and WORLD_HALVES
// (tools/art-test.js lists what is missing). The recipe language is in js/art-kit.js.

// Each world's ground, the ground's edge, its rock, and the rock's lit side.
const WORLD_COLORS = {
  Simple: ["g1", "g2", "d2", "d1"],
  Wild: ["g2", "g3", "d3", "d2"],
  Mortal: ["#e9a870", "#c97a4c", "r3", "r2"],
  Cyber: ["v3", "v4", "b4", "b3"],
  Undead: ["v2", "v3", "s4", "s3"],
  "N/A": ["#3f6f6a", "#2c4a50", "#24343f", "#3a5561"],   // the Scree's: no world of its own
};
// What stands on the left half and on the right half. The middle of the island is 0,0.
const WORLD_HALVES = {
  Simple: [`${artHouse(-70,-4,.62)}\n${artWheat(-92,8,20)}`,`${artHouse(70,-6,.5)}\n${artWheat(90,6,18)}`],
  Wild: [`${artPalm(-72,0,64,1)}\n${artBanana(-60,14,-14,.4)}`,`${artPalm(50,-2,72,1)}\n${artPalm(80,8,42,.8)}`],
  Mortal: [`s r2 M-80 4V-58H-71V4Z\ns r3 M-104 -58L-96 -74Q-50 -84 -8 -80L-14 -72L-4 -68L-12 -60Q-60 -64 -104 -58Z\ns r2 b -78 -46 60 7\n${artPaperLantern(-48,-20,.6)}\n${artBlossom(-90,10,.6)}`,`s r2 M62 4V-54H71V4Z\ns r3 M94 -52L88 -68Q50 -80 14 -78L8 -70L16 -66L10 -58Q50 -62 94 -52Z\ns r2 b 24 -44 46 7\n${artPaperLantern(42,-18,.6)}\n${artBlossom(88,8,.6)}`],
  Cyber: [`i.7 p2 M-94 4H-2M-70 14H-8\n${artRack(-72,0,.95)}\n${artRack(-94,6,.6,'y2')}`,`i.7 p2 M22 4H94M12 14H76\n${artRack(62,0,.95,'p2')}`],
  Undead: [`${artDeadTree(-72,0,.9)}\n${artGrave(-90,10,.5,-8)}`,`${artGrave(48,0,.8,8)}\n${artGrave(82,8,.55,-8)}`],
  "N/A":[`${artAt(-74,-2,.9,'s s4 b -16 -20 24 20 3\ns s4 b -8 -40 24 20 3\ns s4 b -18 -58 20 18 3')}\n${screeParts.egg(-58,12,7)}`,`${artAt(62,-2,.9,'s s4 b -8 -20 24 20 3\ns s4 b -16 -38 22 18 3')}\n${screeParts.egg(36,10,7)}\n${screeParts.egg(84,8,6)}`]
};
const worldLook = world => (WORLD_COLORS[world] && WORLD_HALVES[world] ? world : "Simple");

const worldPath = pts => pts.map((p, i) => (i ? "L" : "M") + p.map(artNum).join(" ")).join("") + "Z";
const WORLD_TOPS = [
  [[-106, 0], [-84, -15], [-34, -25], [2, -25], [-9, -11], [9, 0], [-6, 11], [2, 26], [-50, 23], [-90, 13]],
  [[14, -25], [62, -21], [98, -9], [106, 4], [82, 17], [40, 26], [14, 26], [6, 11], [21, 0], [3, -11]],
];
// The rock under a half (0 left, 1 right), and the ground on top of it.
const worldRock = (world, half) => {
  const [, , rock, lit] = WORLD_COLORS[world];
  return half
    ? `s ${rock} M14 26L18 76L34 58L46 96L62 52L78 62L92 28L106 4L82 17L40 26Z
f ${lit} M14 27L18 76L34 58L40 27Z
l.6 M62 52L58 23M78 62L80 18`
    : `s ${rock} M-106 0L-96 34L-78 28L-62 78L-44 58L-22 118L-8 70L4 78L2 26L-50 23L-90 13Z
f ${lit} M-106 2L-96 34L-78 28L-62 78L-52 25L-90 14Z
l.6 M-78 28L-70 18M-44 58L-40 26M-8 70L-10 27`;
};
const worldGround = (world, pts) => `${artAt(0, 7, 1, `s ${WORLD_COLORS[world][1]} ${worldPath(pts)}`)}
s ${WORLD_COLORS[world][0]} ${worldPath(pts)}`;
const WORLD_CRACKS = ["M-46 22L-54 8L-40 -2L-46 -14M-54 8L-72 4", "M58 22L50 6L64 -6M50 6L36 2"];
const worldHalf = (world, champion, half) => `${worldRock(world, half)}
${worldGround(world, WORLD_TOPS[half])}
l.7 ${WORLD_CRACKS[half]}
${WORLD_HALVES[world][half]}
${half ? "" : artChampion(-30, 15, 0.62, champion)}`;
const worldRubble = (world, spots) => spots.map(([x, y, r, turn]) => artAt(x, y, r / 10, `s ${WORLD_COLORS[world][2]} M-10 2L-4 -9L8 -7L11 4L1 10Z
f ${WORLD_COLORS[world][3]} M-10 2L-4 -9L0 0Z`, turn)).join("\n");
const WORLD_RUBBLE = [[-66, 102, 9, 20], [-8, 138, 8, 70], [70, 98, 10, 130], [26, 122, 6, 10], [118, 40, 8, 45], [-122, 34, 8, 100], [100, 74, 6, 20]];

// The pictures the star map moves about, each in a 300 x 340 box with the island's middle at 150,170:
//   left, right   the two halves of a world you can fight in
//   dark          the same world, not reached yet
//   whole         mended, joined with gold, its champion taking the loss
const WORLD_BOX = { w: 300, h: 340, x: 150, y: 170 };
const WORLD_PICTURES = {
  left: (w, ch) => worldHalf(w, ch, 0),
  right: (w, ch) => worldHalf(w, ch, 1),
  dark: (w, ch) => `${worldGap}
${worldRubble(w, WORLD_RUBBLE)}
${artAt(-7, -3, 1, worldHalf(w, ch, 0), -3)}
${artAt(17, 9, 1, worldHalf(w, ch, 1), 6)}`,
  whole: (w, ch) => `${worldRubble(w, WORLD_RUBBLE.slice(0, 2))}
${worldRock(w, 0)}
${worldRock(w, 1)}
${worldGround(w, WORLD_TOPS[0])}
${worldGround(w, WORLD_TOPS[1].map(([a, b]) => [a - 10, b]))}
i2.2 y2 M4 -25L-7 -11L11 0L-4 11L4 26L3 60L10 74
i.9 y1 M4 -25L-7 -11L11 0L-4 11L4 26L3 60
i1.6 y2 M-54 24L-62 6L-46 -6M58 23L66 8
${WORLD_HALVES[w].join("\n")}
${artChampion(-32, 15, 0.62, ch, "lose")}`,
};
// The light in the gap of a torn world, from the outside in.
const WORLD_GAP = [
  ["v2", [[-18, -26], [6, -62], [30, -34], [36, 30], [22, 128], [4, 84], [-12, 34]]],
  ["#6c9cff", [[-10, -22], [8, -46], [24, -26], [32, 30], [20, 104], [8, 70], [-6, 28]]],
  ["t1", [[-3, -18], [10, -32], [20, -20], [26, 26], [18, 78], [10, 54], [2, 24]]],
];
const worldGap = WORLD_GAP.map(([c, pts]) => `f ${c} ${worldPath(pts)}`).join("\n");
const worldPicture = (world, champion, which) => {
  const { w, h, x, y } = WORLD_BOX, look = worldLook(world);
  return drawArt(artAt(x, y, 1, WORLD_PICTURES[which](look, champion)), w, h, { pen: 1, dusk: which === "dark" ? 0.45 : 0 });
};

// The great shard at the middle of the map, in a 340 x 440 box with its middle at 170,220: broken in
// three (top, middle, bottom) or whole, its breaks filled with gold.
const HEART_BOX = { w: 340, h: 440, x: 170, y: 220 };
const HEART_SCALE = 3.1, HEART_TURN = 8;
const HEART_EDGE = [[-9, 40], [-17, -14], [-5, -48], [13, -30], [14, 6], [3, 44]];
const HEART_ART = artAt(HEART_BOX.x, HEART_BOX.y, HEART_SCALE, `s v1 ${worldPath(HEART_EDGE)}
f #f3c6ff M-5 -48L-17 -14L-2 -10Z
f #6c9cff M13 -30L-2 -10L3 44L14 6Z
f #4fdcae M-9 40L-14 6L-1 14L3 44Z
l.5 M-17 -14L-2 -10L13 -30M-5 -48L-2 -10L3 44
i.6 w M-12 -15L-8 -29`, HEART_TURN);
const HEART_CUTS = [[[-280, -31], [-25, -46], [6, -34], [31, -59], [280, -37]], [[-280, 59], [-19, 40], [9, 71], [37, 50], [280, 50]]];
function heartPicture(part) {   // 0 top, 1 middle, 2 bottom, "whole"
  const at = ([x, y]) => [x + HEART_BOX.x, y + HEART_BOX.y], [a, b] = HEART_CUTS.map(c => c.map(at));
  const svg = drawArt(HEART_ART, HEART_BOX.w, HEART_BOX.h, { pen: 1, dusk: 0 }), open = svg.indexOf(">") + 1;
  const wrap = (defs, body) => `${svg.slice(0, open)}<defs>${defs}</defs>${body}</svg>`, inner = svg.slice(open, -6);
  if (part !== "whole") {
    const top = [[-200, -300], [600, -300]], low = [[600, 800], [-200, 800]];
    const area = [[...top, ...a.slice().reverse()], [...a, ...b.slice().reverse()], [...b, ...low]][part];
    return wrap(`<clipPath id="c"><path d="${worldPath(area)}"/></clipPath>`, `<g clip-path="url(#c)">${inner}</g>`);
  }
  const line = pts => "M" + pts.map(p => p.map(artNum).join(" ")).join("L");
  const seams = [line(a), line(b), line([[6, -34], [16, 0], [-3, 22], [9, 71]].map(at))].join("");
  const gold = [["#17142b", 7], ["#f7c84c", 4.5], ["#ffe88a", 1.6]].map(([c, w]) => `<path d="${seams}" fill="none" stroke="${c}" stroke-width="${w}"/>`).join("");
  return wrap(`<clipPath id="c"><path transform="translate(${HEART_BOX.x} ${HEART_BOX.y}) rotate(${HEART_TURN}) scale(${HEART_SCALE})" d="${worldPath(HEART_EDGE)}"/></clipPath>`, `${inner}<g clip-path="url(#c)">${gold}</g>`);
}
// The champion of the player's deck, who walks the map: a 340 x 440 box, its feet at 170,280.
const travelerPicture = champion => drawArt(artChampion(170, 280, 1.6, champion), 340, 440, { pen: 1, dusk: 0 });
