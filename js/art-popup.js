// Pictures only the pop-up table uses (js/popup.js): the scenery that stands at the ends of each front
// row, and the things champions throw. The drawing kit is js/art-kit.js, the lands js/art-boards.js.

// Each world's scenery, drawn in a 120 x 130 box with its foot at (60, 126): one for the left end of
// the row and one for the right, then two smaller ones in front of them (a computer's table only).
const POP_SCENERY = {
  Simple: [artHouse(60, 124, 1.5), artHouse(60, 124, 1.5), artRow([30, 60, 90], x => artTurnip(x, 116, 0.95)), artRow([28, 44, 60, 76, 92], x => artWheat(x, 126, 58))],
  Wild: [artPalm(60, 124, 104, 1.15), artAt(60, 124, 1.25, `s d3 M-30 0V-62H-20V0ZM20 0V-62H30V0Z
s d2 M-24 -4V-72Q0 -84 24 -72V-4Z
l.8 M-12 -72V-30M0 -76V-30M12 -72V-30
s d1 M-28 -30H28V-18H-28ZM-26 -18H26V0H-26Z
s r2 M-20 -36H20V-28H-20Z`), artTorch(60, 126, 1.25), `${artShard(40, 124, 1.15, "t2", "t1", -14)}\n${artShard(86, 124, 1.05, "p2", "p1", 10)}\n${artShard(62, 122, 1.5, "v2", "v1")}`],
  Undead: [artDeadTree(60, 126, 1.45), artAt(56, 126, 1.5, `t4 d2 M0 0V-62Q0 -76 -13 -74Q-22 -70 -16 -62
l.8 M-17 -60V-52
s.8 y2 M-24 -52H-10V-48H-24Z
s t1 M-23 -48H-11L-9 -30H-25Z
f w o -17 -38 3.5 5
s.8 y2 M-26 -30H-8V-26H-26Z`), artAt(60, 126, 1.5, `s s3 M-15 0V-32Q-14 -46 0 -46Q14 -46 15 -32V0Z
f s2 M-11 -2V-31Q-10 -41 -2 -42.5V-2Z
i1 y2 M-8 -30Q-4 -16 9 -22`), artAt(60, 126, 1.4, `s s3 M-14 0V-40H14V0Z
f s2 M-10 -2V-38H-2V-2Z
l.8 M-8 -32L8 -14M8 -32L-8 -14`)],
  Mortal: [artAt(56, 126, 1.35, `s d3 M-22 0H22V-7H-22Z
s d1 M-10 -6V-78Q0 -84 10 -78V-6Z
f cr M-7 -8V-77Q-4 -80 -1 -80V-8Z
l.7 M-10 -66H10M-10 -20H10
t5 d2 M8 -58L34 -66
t5 d2 M8 -50L34 -44
t5 d2 M-8 -40L-30 -44
t5 d2 M6 -24L26 -18L28 -4`), `s d3 M56 126Q58 92 44 76Q30 66 18 56L25 51Q42 66 58 70Q56 50 68 34L75 37Q66 58 72 76Q84 80 96 72Q92 96 74 126Z
${artRow([[14, 52], [26, 40], [20, 62], [38, 56], [58, 34], [70, 26], [82, 32], [92, 42], [30, 74], [48, 48], [100, 66], [78, 50], [104, 80], [94, 58]], ([x, y], i) => artBlossom(x, y, 1.6, i % 3 ? "p1" : "w"))}`, artAt(60, 126, 1.5, `s d3 M-32 -16H32V-9H-32ZM-26 -9H-20V0H-26ZM20 -9H26V0H20Z
s g1 M-22 -26H-8Q-8 -16 -15 -16Q-22 -16 -22 -26Z
s g1 M10 -26H24Q24 -16 17 -16Q10 -16 10 -26Z
i.8 w M-15 -30q-3 -5 0 -8q3 -4 0 -8M17 -30q-3 -5 0 -8q3 -4 0 -8`), `t4 d3 M48 126V52H70\n${artPaperLantern(70, 84, 1.15)}`],
  Cyber: [`${artRack(36, 124, 1.45, "p2")}\n${artRack(84, 126, 1.45, "t2")}`, artAt(60, 124, 1.05, `s v3 M-52 0V-72H-44V-80H-34V-72H-26V-80H-16V-88H16V-80H26V-72H34V-80H44V-72H52V0Z
f v2 M-48 -2V-70H-36V-2Z
s k M-26 0V-52H-20V-60H20V-52H26V0Z
i1.1 p2 M-16 0V-50M0 0V-56M16 0V-50M-26 -20H26M-26 -38H26
s y2 M-10 -38H10V-16H-10Z
f k M-3 -32H3V-26H5V-20H-5V-26H-3Z`), artAt(60, 126, 1.4, `s d2 M-32 0V-24H32V0Z
s d1 M-32 -24V-36H-26V-42H26V-36H32V-24Z
s y2 M-8 -30H8V-14H-8Z
f k M-2 -26H2V-18H-2Z
f y2 M-32 -26H-10V-22H-32ZM10 -26H32V-22H10Z`), artAt(60, 126, 1.7, "s s2 M-20 0l8 -22l8 22ZM-4 0l8 -22l8 22ZM12 0l8 -22l8 22Z")],
};
const popPropsMade = new Map();
// One piece of a world's scenery as a CSS background.
function popProp(world, i) {
  const key = `${world} ${i}`;
  if (!popPropsMade.has(key)) popPropsMade.set(key, `url("data:image/svg+xml,${encodeURIComponent(drawArt(POP_SCENERY[world][i], 120, 130, { pen: 1, dusk: 0.14 }))}")`);
  return popPropsMade.get(key);
}

// The things champions throw (js/popup-attacks.js), cut out of paper like the figures.
const popThingsMade = new Map();
function popDrawn(key, recipe, box, edge) {
  if (!popThingsMade.has(key)) {
    const svg = drawArt(recipe, 100, 100).replace('viewBox="0 0 100 100"', `viewBox="${box}"`).replace(/ class="[^"]*"/g, ""), open = svg.match(/^<svg[^>]*>/)[0];
    popThingsMade.set(key, open.replace(/ style="[^"]*"/, "") + artFlat(svg, PAPER, edge, true) + svg.slice(open.length));
  }
  return popThingsMade.get(key);
}
// The souls wear something from three worlds, as they do on Soul Shepard's card (docs/world.md, clue log).
const POP_SOUL_HATS = ["s.8 y2 M-18 -9Q0 -16 18 -9Q0 -3 -18 -9Z\ns.8 y2 M-8 -10Q-7 -19 0 -19Q7 -19 8 -10Z", "s.8 t2 o -12 -6 4 4\ns.8 t2 o 12 -6 4 4", "s.8 r2 M-12 -7Q0 -12 12 -7V-11Q0 -17 -12 -11Z\ns.7 r2 M12 -9L20 -13L19 -5Z"];
const POP_THINGS = {
  turnip: () => popDrawn("turnip", artTurnip(0, 0, 1), "-11 -22 22 32", 2),
  soul: i => popDrawn("soul" + i % 3, artSoul(20, 0, 1, POP_SOUL_HATS[i % 3]), "-4 -24 48 54", 4),
};
