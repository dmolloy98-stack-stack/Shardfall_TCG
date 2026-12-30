// The pictures of a trail inside a world (js/trail-map.js), in the game's line art: the land the path runs
// through, the signs on its stops, the windows that open there, and the prizes found there. The words, the
// stops and where they stand are js/trails.js. The recipe language is in js/art-kit.js.

// The land is drawn wider and taller than the 1280 x 720 the stops stand on, so any screen shape is filled.
const TRAIL_LAND = { w: 2080, h: 1120, x: 400, y: 200 };
const artTrailRoad = (d, w = 20) => `t${w} #f0d49a ${d}`;
// The cellar in the hill. Shut, it is only two mossy boards in the grass; light shows between them once it can be opened.
const artCellar = (x, y, how) => artAt(x, y, 1, how === "open"
  ? `s d3 M-58 26V-6Q-56 -52 0 -52Q56 -52 58 -6V26Z
f k M-46 26V-4Q-44 -41 0 -41Q44 -41 46 -4V26Z
f #5a3d14 M-46 26L-20 -8H20L46 26Z
f #a5702a M-30 26L-10 -2H10L30 26Z`
  : `s g4 M-50 22Q-46 -20 0 -20Q46 -20 50 22Z
${how === "lit" ? "f y1 M-32 20L-24 -10H26L34 20Z" : ""}
s ${how === "lit" ? "d2" : "g3"} M-32 20L-24 -10H${how === "lit" ? -5 : 0}V20Z
s ${how === "lit" ? "d2" : "g3"} M34 20L26 -10H${how === "lit" ? 7 : 0}V20Z
l.7 M-22 -4L-27 14M16 -4L20 14`);
const artGate = (x, y, s, open) => artAt(x, y, s, `s d2 b -34 -50 8 52
s d2 b 26 -50 8 52
s d3 M-40 -50L-30 -60L-20 -50ZM20 -50L30 -60L40 -50Z
${open ? `s d1 M-26 -42L-44 -34V6L-26 -2Z\nl.6 M-32 -38V0M-38 -36V3` : `s d1 b -26 -42 52 40\nl.6 M-13 -42V-2M0 -42V-2M13 -42V-2M-26 -30H26M-26 -14H26`}`);
const TRAIL_LANDS = {
  // Farms and hills. "gone": the Wanderer has left, the gate is open, and the Farmer has left a gap in the row.
  Simple: ({ cellar, gone }) => `f b1 M-400 -200H1680V930H-400Z
${artSun(1010, 110, 52)}
f w M90 120q20 -36 60 -22q34 -34 70 0q44 -6 46 30H84ZM560 86q16 -28 48 -18q28 -26 56 0q36 -4 38 24H556ZM-250 60q20 -36 60 -22q34 -34 70 0q44 -6 46 30H-256ZM1420 150q16 -28 48 -18q28 -26 56 0q36 -4 38 24H1416Z
f #cfe9b4 M-410 300Q-200 220 0 330Q200 230 430 300Q700 210 940 290Q1130 230 1280 280Q1480 220 1690 310V930H-410Z
f g1 M-410 350Q-200 420 0 400Q180 300 400 372Q640 290 860 372Q1080 290 1280 350Q1480 290 1690 380V930H-410Z
${artTree(-300, 380, 1.1)}
${artTree(-120, 396, 1)}
${artTree(70, 372, 1)}
${artTree(520, 350, 1.1)}
${artTree(1240, 350, 1)}
${artTree(1500, 344, 1.1)}
${artHouse(-210, 392, 1)}
${artHouse(730, 346, 1.1)}
${artHouse(300, 356, 0.9)}
${artHouse(1390, 350, 1)}
s g2 M-410 470Q-200 560 -10 520Q140 420 330 490Q470 540 600 470Q760 380 930 460Q1080 520 1290 430Q1480 380 1690 440V930H-410Z
${artTrailRoad("M-410 560Q-200 640 -10 560Q110 470 250 492Q380 520 470 530Q560 520 640 474Q760 412 880 452Q980 500 1050 492L1130 470")}
${artTrailRoad("M250 492Q300 400 420 402Q560 400 640 474", 15)}
${gone ? artTrailRoad("M940 472Q1000 420 1010 368Q1014 330 1050 300", 7) : ""}
${artGate(938, 470, 1.15, gone)}
${artFence(980, 478, 4, 1)}
${artFence(222, 456, 4, 1)}
f g3 M-410 600Q-200 700 -10 640Q200 560 420 620Q640 680 860 600Q1080 540 1290 610Q1480 660 1690 600V930H-410Z
${artCellar(760, 648, cellar)}
${[...Array(22).keys()].filter(i => !(gone && i === 14)).map(i => artTurnip(-392 + i * 48, 704, 0.9)).join("\n")}
${[...Array(17).keys()].map(i => artWheat(884 + i * 48, 716, 62 + (i % 3) * 8, 0)).join("\n")}
f g4 M-410 712H1690V930H-410Z
${artHouse(1150, 430, 1.9)}
${artChampion(1140, 494, 1.05, "the_simplistic", gone ? "lose" : "idle")}`,
};
const trailLand = (world, look) => drawArt(artAt(TRAIL_LAND.x, TRAIL_LAND.y, 1, TRAIL_LANDS[world](look)), TRAIL_LAND.w, TRAIL_LAND.h, { pen: 1, dusk: 0 });

// The signs on the stops, 40 x 40.
const TRAIL_SIGNS = {
  fight: ["r2", `t2.2 d2 M-4.5 4.5L-8.5 8.5M4.5 4.5L8.5 8.5
s.7 s2 M9.5 -9.5L8.5 -4.5L-2.5 5.5L-5.5 2.5L4.5 -8.5Z
s.7 w M-9.5 -9.5L-4.5 -8.5L5.5 2.5L2.5 5.5L-8.5 -4.5Z`],
  story: ["b2", `s.7 w M0 -5Q-5 -8 -11 -6V7Q-5 5 0 8Q5 5 11 7V-6Q5 -8 0 -5Z
l.7 M0 -5V8M-8 -2.5q3 -.7 5 .4M-8 1.5q3 -.7 5 .4M8 -2.5q-3 -.7 -5 .4M8 1.5q-3 -.7 -5 .4`],
  reward: ["p1", `s.7 v1 M-4 10L-8 -3L-1 -11L7 -5L5 9Z
f #6c9cff M7 -5L0 -2L5 9Z
l.5 M-8 -3L0 -2L7 -5M0 -2L-1 -11`],
  secret: ["y2", `i1.8 k M-5 -5Q-5 -10 0 -10Q6 -9.5 5.5 -4.5Q5 -1 0 1V4M0 9.5V10`],
  champion: ["v3", `s.7 y2 M-10 8L-12 -6L-5 0L0 -10L5 0L12 -6L10 8Z
l.6 M-10 5H10`],
  done: ["g3", `i2 w M-7 0L-2 6L8 -6`],
};
const trailSign = kind => sceneHTML(`trail sign ${kind}`, () => artAt(20, 20, 1, `s ${TRAIL_SIGNS[kind][0]} o 0 0 17 17\n${artAt(0, 0, 1.1, TRAIL_SIGNS[kind][1])}`), 40, 40);

// Card backs that can be won (95 x 135, like PIECES.back in js/art-pieces.js), by reward id.
const CARD_BACKS = {
  turnips: `# g3
s.8 g2 b 7 7 81 121 9
${[0, 1, 2, 3].flatMap(r => [0, 1, 2].map(c => artTurnip(23 + c * 24.5, 32 + r * 29, 0.5))).join("\n")}
i1.2 y2 M16 9.5H79Q85.5 9.5 85.5 16V119Q85.5 125.5 79 125.5H16Q9.5 125.5 9.5 119V16Q9.5 9.5 16 9.5Z`,
};
const cardBackArt = id => drawArt(CARD_BACKS[id] || PIECES.back[3], 95, 135, { pen: 1.25 / 2, dusk: 0 });

// The windows that open at stops with no card of their own, 160 x 150.
const artWanderer = (x, y, s) => artAt(x - 60 * s, y - 95 * s, s, LINE_ART.simple_wanderer.split(FIGURE_MARK)[1]);
const TRAIL_SCENES = {
  scarecrow: () => `# b1
${artSun(130, 28, 14)}
f #cfe9b4 M0 82Q50 62 100 76Q134 66 160 78V150H0Z
f g2 M0 106Q70 92 160 108V150H0Z
t5 d2 M72 138V40M30 62H116
s cr M46 54H100L104 104Q74 112 42 104Z
l.7 M56 104L58 92M88 104L86 92
s r2 M46 54H100L101 66H45Z
s cr o 73 38 15 16
f k o 67 38 2 2.4
f k o 79 38 2 2.4
l.7 M66 46h14M69 44v4M73 44v4M77 44v4
${artAt(73, 26, 0.8, artStrawHat(0, 0))}
i1.1 y2 M30 62l-7 -4M30 62l-8 2M30 62l-5 7M116 62l7 -4M116 62l8 2
${artAt(74, 94, 0.52, `s v1 M-9 0L-13 -24L-3 -44L10 -30L9 0Z\nf #6c9cff M10 -30L-1 -20L9 0Z\nl.8 M-13 -24L-1 -20L10 -30M-1 -20L-3 -44`)}
l.8 M62 82L86 78M62 88L86 86
l M114 64V80
s d1 M102 82Q114 74 126 82L129 106Q114 114 99 106Z
s y2 M100 82Q114 74 128 82Q114 88 100 82Z
i1.6 g2 M112 78Q108 66 114 58M114 72Q122 66 122 58
f g1 o 113 57 4 2.6 -30
f g1 o 123 57 4 2.6 30
${artTurnip(20, 138, 0.62)}
${artTurnip(140, 138, 0.62)}`,
  cellar: () => `# #2a1a12
f #3a2417 M0 0H160V96H0Z
f #1c110c M0 96H160V150H0Z
${artBurst(80, 66, 10, "#4a2f1c", 90)}
f #7a4a22 o 80 66 44 40
f #c98a3c o 80 66 31 29
s d2 b 12 92 136 9 2
t4 d3 M28 101L20 116M132 101L140 116
${artTurnip(80, 72, 1.15)}
l.8 M88 84Q100 86 106 96
s cr M98 96L116 93L119 111L101 114Z
i1.6 k M106 99.500L109.500 97.500L111.500 109
f #1c110c M0 0H160V14Q80 26 0 14Z`,
  gate: () => `# #ffd9a0
${artBurst(104, 52, 11, "#ffe6bd", 160)}
f y1 o 104 52 17
f #cfe9b4 M0 74Q60 40 112 58Q140 60 160 72V150H0Z
f g2 M0 104Q70 84 160 106V150H0Z
${artTrailRoad("M70 156Q74 122 92 100Q104 84 106 60", 7)}
${artWanderer(106, 62, 0.24)}
${artGate(80, 140, 1.25, true)}
${artFence(-22, 142, 4, 1.1)}
${artFence(126, 142, 4, 1.1)}`,
};
const trailScene = name => sceneHTML(`trail ${name}`, TRAIL_SCENES[name], 160, 150);
