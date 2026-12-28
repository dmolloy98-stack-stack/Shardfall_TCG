// Pictures for the screens around a match, in the same line art: the three doors of the menu, the
// stops on the campaign map, the trophies and the app's icon. The champions in them are the little
// figures of js/art-figures.js. The recipe language is in js/art-kit.js.

// Flat rays from one point, for a sky with something going on in it.
const artBurst = (x, y, n, a, r = 420) => Array.from({ length: n }, (_, i) => {
  const t = i * 2 * Math.PI / n + 0.12, u = t + Math.PI / n, P = k => `${artNum(x + Math.cos(k) * r)} ${artNum(y + Math.sin(k) * r)}`;
  return `f ${a} M${x} ${y}L${P(t)}L${P(u)}Z`;
}).join("\n");
// A champion standing in a scene with its feet at (x, y).
const artChampion = (x, y, s, id, mood = "idle") => `{ ~${artNum(x - 60 * s)},${artNum(y - 124 * s)},0,${s}\n${figureRecipe(id, mood)}\n}`;

// ---------------------------------------------------------------------------
// The doors, 320 x 150
// ---------------------------------------------------------------------------
const DOOR_ART = {
  // everyone still to beat waits on the hill, the next one in front; once all are beaten they cheer you
  campaign: (all, next) => {
    const rest = all.filter(id => id !== next), done = !next;
    const spots = done ? [[34, 118], [108, 122], [164, 120], [218, 122], [276, 118], [248, 134]] : [[34, 112], [82, 118], [130, 116], [292, 112], [256, 120]];
    return `# o1
${artBurst(200, 62, 13, "#ffc77a")}
f y1 o 200 62 40
f #e98a4a M0 92Q80 70 160 86Q240 66 320 88V150H0Z
f #c9683c M0 108Q90 92 180 104Q260 92 320 108V150H0Z
${(done ? all : rest).map((id, i) => artChampion(...spots[i], done ? 0.62 : 0.5, id, done ? "win" : "idle")).join("\n")}
f #7c3a2a M0 124Q90 108 190 122Q270 112 320 124V150H0Z
${done ? "" : artChampion(204, 144, 0.98, next)}`;
  },
  // your deck's champion against one you can't see yet
  quick: (mine, theirs) => `# v2
${artBurst(160, 74, 14, "#8f6cc9")}
f v3 M0 118Q80 104 160 116Q240 104 320 118V150H0Z
${artChampion(78, 142, 0.94, mine)}
${theirs ? artChampion(242, 142, 0.94, theirs) : `f v4 M206 142Q204 104 218 92Q212 48 242 46Q272 48 266 92Q280 104 278 142Z
l M206 142Q204 104 218 92Q212 48 242 46Q272 48 266 92Q280 104 278 142
i2.6 y2 M232 70Q232 60 243 60Q254 61 253 71Q252 78 243 82V90M243 100V100.5`}
{ @160,74 pu1.06
s y2 M160 30L169 56L192 42L182 66L206 74L182 82L192 106L169 92L160 118L151 92L128 106L138 82L114 74L138 66L128 42L151 56Z
f w M160 48L166 64L180 58L173 70L188 74L173 78L180 90L166 84L160 100L154 84L140 90L147 78L132 74L147 70L140 58L154 64Z
}
{ ~136,50,0,2
t2.2 d2 M7.5 16.5L3.5 20.5M16.5 16.5L20.5 20.5
s s2 M21.5 2.5L20.5 7.5L9.5 17.5L6.5 14.5L16.5 3.5Z
s w M2.5 2.5L7.5 3.5L17.5 14.5L14.5 17.5L3.5 7.5Z
l1.5 M4.2 14.8L9.2 19.8M19.8 14.8L14.8 19.8
}`,
  // two people at one table
  two: () => `# b3
${artBurst(160, 64, 14, "#4d86c8")}
f b2 o 160 64 44
${artKeeper(74, 56, 1, "g3", "g4", "y2")}
${artKeeper(246, 56, -1, "p2", "#a8335f", "y2")}
s d3 M-6 128H326V160H-6Z
f d2 M0 130H320V137H0Z
${artPiece(160, 68, 1.5, 0, SHARD_VIOLET)}`,
};
const scenesMade = new Map();
function sceneHTML(key, recipe, w, h) {
  if (!scenesMade.has(key)) scenesMade.set(key, drawArt(recipe(), w, h));
  return scenesMade.get(key);
}
const doorArt = (kind, ...who) => sceneHTML(`door ${kind} ${who.flat().join(" ")}`, () => DOOR_ART[kind](...who), 320, 150);

// ---------------------------------------------------------------------------
// The campaign map: one stop for each champion, 160 x 150, in its own world
// ---------------------------------------------------------------------------
const STOP_ART = {
  Simple: `# b1
${artSun(132, 26, 13)}
f g1 M0 84Q50 66 100 80Q130 74 160 82V150H0Z
${artHouse(24, 88, 0.62)}
${artHouse(134, 90, 0.62)}
f g2 M0 106Q80 92 160 106V150H0Z
${artWheat(14, 128, 24)}
${artWheat(146, 128, 24)}`,
  Wild: `# t2
f t1 o 80 60 50
f g4 M0 40Q30 60 26 0H0ZM160 40Q130 60 134 0H160Z
f g3 M0 92Q80 74 160 92V150H0Z
${artPalm(18, 116, 66, 1)}
${artPalm(144, 118, 58, 0.9)}
f g2 M0 112Q80 98 160 112V150H0Z
${artBanana(30, 128, -14, 0.5)}
${artBanana(132, 130, 20, 0.5)}`,
  Mortal: `# #ffc9a0
f r1 o 80 56 40
f w M0 74L24 52L40 66L58 46V150H0ZM160 70L134 48L118 64L104 50V150H160Z
f #d9865e M0 100H160V150H0Z
l.7 M0 100H160M34 100L16 150M80 100V150M126 100L144 150
${artPaperLantern(22, 40, 0.9)}
${artPaperLantern(138, 40, 0.9)}
${artBlossom(40, 124, 0.7)}
${artBlossom(124, 134, 0.7)}`,
  Cyber: `# v4
f b4 M0 66V38H18V20H44V44H62V10H96V40H112V26H142V48H160V66Z
i.7 t2 M22 30h14M70 22h16M118 36h14
f v3 M0 66H160V150H0Z
i.7 p2 M0 78H160M0 96H160M0 122H160M80 66V150M46 66L18 150M114 66L142 150M16 66L-40 150M144 66L200 150
s.7 y2 b 12 104 14 14
s.7 y2 b 134 104 14 14
f k M17 108h4v3h-4ZM139 108h4v3h-4Z`,
  Undead: `# b5
f b4 M0 0H160V44Q80 70 0 44Z
${artMoon(124, 30, 17)}
f v3 M0 94Q80 76 160 94V150H0Z
${artDeadTree(24, 104, 0.78)}
${artGrave(140, 110, 0.72, 6)}
f v4 M0 114Q80 100 160 114V150H0Z
${artGrave(28, 132, 0.6, -8)}`,
  // no world: the space between them, seen through a torn wall
  "N/A": `# #17232e
f #2c4a50 o 80 62 62 52
f #3f6f6a o 80 62 40 36
${screeWall([[0, 0, 26, 20], [0, 24, 14, 20], [0, 48, 24, 20], [0, 72, 12, 20], [134, 0, 26, 20], [146, 24, 14, 20], [136, 48, 24, 20], [148, 72, 12, 20]])}
f #1d2d3a M0 100Q80 84 160 100V150H0Z
${[[20, 112, 6], [34, 118, 7], [140, 114, 7]].map(p => screeParts.egg(...p)).join("\n")}
f #17232e M0 126Q80 114 160 126V150H0Z`,
};
// A stop: the champion at home. Beaten, it takes the loss in its own way; not reached yet, it is a dark shape.
const stopArt = (world, champion, state) => sceneHTML(`stop ${champion} ${state}`, () => `${STOP_ART[world] || STOP_ART.Simple}
${artChampion(80, 142, 0.98, champion, { cleared: "lose", proud: "win" }[state] || "idle")}`, 160, 150);

// ---------------------------------------------------------------------------
// The trophies, filed under a TrophyID (data/trophies.csv), 64 x 64. The mastery trophies are each
// starter deck's champion in gold leaves; a trophy with no picture of its own shows the plain cup.
// ---------------------------------------------------------------------------
const artLaurel = `t1.6 g3 M22 58Q4 48 6 24M42 58Q60 48 58 24
${[[8, 22, -10], [5, 32, -30], [8, 42, -50], [14, 51, -70]].map(([x, y, r]) => `{ ~${x},${y},${r}\ns.75 g2 M0 0Q-7 -4 -6 -12Q2 -9 0 0Z\n}\n{ ~${64 - x},${y},${-r}\ns.75 g2 M0 0Q7 -4 6 -12Q-2 -9 0 0Z\n}`).join("\n")}`;
const TROPHY_ART = {
  troop_night: `# b5
f b4 o 32 34 26
${artMoon(50, 14, 8)}
${artMonkey(16, 40, 0.42)}
${artMonkey(48, 40, 0.42)}
${artMonkey(32, 48, 0.62)}`,
  shardbreaker: `# v4
${artBurst(32, 32, 10, "v3", 60)}
{ ~32,33,0,1.25
s v1 M-2 -20L-10 -8L-8 11L-1 18L-4 6L1 -2L-4 -10Z
s p1 M4 -20L11 -7L9 11L3 19L1 8L6 0L1 -9Z
f w M-3 -17L-8 -7L-5 -4Z
}
{ ~48,48,-45
t4 d1 M0 -4V18
s s2 b -9 -13 18 10 2
}`,
  untouchable: `# b3
f b2 o 32 32 26
s b1 M32 6L54 14V32Q53 50 32 59Q11 50 10 32V14Z
f w M32 10L14 17V32H32Z
f b2 M32 32H50Q49 47 32 55Z
s y2 M32 20L35.5 28L44 28.700L37.5 34.300L39.5 43L32 38.200L24.5 43L26.5 34.300L20 28.700L28.5 28Z`,
  brink: `# #3a1430
f r4 o 32 32 27
s r2 M32 54C14 42 8 34 9 24C10 14 24 10 32 21C40 10 54 14 55 24C56 34 50 42 32 54Z
f r1 M15 27Q14 19 21 17Q18 22 19 29Z
l1.2 M34 21L28 31L36 37L30 47
{ ~47,16,12
s w b -6 -3.5 12 7 2
l.5 M-2 -3.500V3.500M2 -3.500V3.5
}`,
  overkill: `# o2
${artBurst(32, 32, 11, "y2", 60)}
s r2 M32 4L38 18L52 9L47 24L62 28L49 36L58 50L42 46L38 61L30 48L16 58L18 43L3 41L15 31L6 17L22 20Z
s y2 M32 16L36 25L45 21L42 30L50 34L41 38L44 47L35 43L31 51L27 42L18 46L21 37L13 32L23 29L21 20L29 25Z
f w o 31.5 33.5 6`,
  spell_slinger: `# v3
f v2 o 32 34 25
{ ~32,40
s b2 b -13 -20 26 34 3
s.8 b1 b -9 -16 18 26 2
s y2 M0 -13L2.5 -5.500L10 -3L2.5 -0.500L0 7L-2.5 -0.500L-10 -3L-2.5 -5.500Z
}
s.8 t1 M12 12l2 5l5 2l-5 2l-2 5l-2 -5l-5 -2l5 -2Z
s.8 p1 M50 8l2 5l5 2l-5 2l-2 5l-2 -5l-5 -2l5 -2Z
s.8 y1 M54 40l1.5 4l4 1.500l-4 1.500l-1.5 4l-1.5 -4l-4 -1.500l4 -1.500Z`,
  full_house: `# g3
f g2 o 32 36 27
${[[-24, 14], [-12, 22], [0, 32], [12, 42], [24, 50]].map(([r, x], i) => `{ ~${x},${40 + Math.abs(i - 2) * 2.5},${r}\ns cr b -9 -20 18 28 2.5\ns.7 ${["r1", "y2", "b2", "p1", "v1"][i]} b -6 -17 12 14 1\nl.7 M-5 1H5M-5 4.500H2\n}`).join("\n")}`,
  maxed_out: `# b5
f #22306e M0 44H20V34H40V24H64V64H0Z
s g2 M32 6L50 25H41V50H23V25H14Z
f g1 M32 11L22 22H28V46H26V28H20Z
s.8 y2 M12 44l2 4.500l5 .5l-3.7 3.300l1.2 5l-4.5 -2.700l-4.5 2.700l1.2 -5l-3.7 -3.300l5 -.5Z
s.8 y2 M52 44l2 4.500l5 .5l-3.7 3.300l1.2 5l-4.5 -2.700l-4.5 2.700l1.2 -5l-3.7 -3.300l5 -.5Z`,
  grave_robber: `# v4
${artMoon(48, 15, 9)}
f v3 M0 44Q32 34 64 44V64H0Z
${artGrave(22, 48, 0.66, -4)}
{ ~46,60
t5 z2 M0 6V-14
t2.4 z2 M-5 -12L-7 -20
t2.4 z2 M-1.5 -14L-2 -24
t2.4 z2 M2.5 -14L4 -23
t2.4 z2 M5.5 -10L10 -16
s z2 o 0.5 -11.5 6 5.5
}
f v2 M0 54Q32 46 64 54V64H0Z`,
  five_worlds: `# b4
f b5 o 32 32 28
${[["g2", "g1", 32, 14], ["o2", "o1", 49, 26], ["r2", "r1", 43, 46], ["t2", "t1", 21, 46], ["v2", "v1", 15, 26]].map(([c, l, x, y]) => `s ${c} o ${x} ${y} 9\nf ${l} o ${x - 2.5} ${y - 2.8} 3.6`).join("\n")}
s.9 y2 M32 23L35 30L42 32L35 34L32 41L29 34L22 32L29 30Z`,
  shardkeeper: `# v3
${artBurst(32, 34, 12, "v2", 60)}
s y2 M10 48L7 20L20 31L32 11L44 31L57 20L54 48Z
f y1 M13 44L11 27L20 35Z
s y3 M10 46H54V54H10Z
s t2 M32 24l6 8l-6 9l-6 -9Z
f w M32 27l-4 5.500h4Z
s.8 p2 o 18 50 2.6
s.8 g2 o 46 50 2.6`,
};
// Pictures for windows that explain something, 160 x 150 like the campaign's stops.
const WINDOW_ART = {
  // a Shardkeeper greets a new player under the falling shards
  welcome: () => `# #28307a
${artBurst(80, 70, 12, "#343d92", 200)}
f #6f5bd0 o 80 66 46
f #9a80ee o 80 66 36
${artShard(22, 48, 0.5, "t2", "t1", 24)}
${artShard(140, 40, 0.55, "p1", "#ffdbe8", 22)}
${artShard(128, 92, 0.34, "b2", "b1", 26)}
i1 #b9c9ff M36 22L44 6M151 14L156 2M136 66L142 54
f #1c2556 M0 118Q80 100 160 118V150H0Z
${artChampion(78, 145, 0.96, "shardkeeper", "lift")}`,
  // the big shard where it landed, with the table split open around it
  shard: () => `# v4
${artBurst(80, 78, 12, "#3a2c6e", 200)}
f v3 M0 104Q80 88 160 104V150H0Z
l5.5 M80 122L52 116L34 128L4 122M80 122L110 114L128 126L158 118M80 124L64 138L70 150M84 124L104 138L98 150
i2.6 #c79bff M80 122L52 116L34 128L4 122M80 122L110 114L128 126L158 118M80 124L64 138L70 150M84 124L104 138L98 150
${artShard(48, 128, 0.62, "v1", "#e6dbff", -22)}
${artShard(113, 128, 0.62, "g1", "#d9f7c8", 22)}
${figPrize(80, 118, 2.05)}`,
};
const windowArt = name => sceneHTML(`window ${name}`, WINDOW_ART[name], 160, 150);
// A window with a picture: the picture on the left (on top, on a phone held upright), the words beside it.
const picWindow = (pic, words, cls = "") => `<div class="pic-window ${cls}"><div class="stop-pic" aria-hidden="true">${pic}</div><div>${words}</div></div>`;

// The home shards, 64 x 64, by ShardID (data/home_shards.csv). One without a picture shows a lone crystal.
const HOME_ART = {
  // your mana grows by one, turn after turn
  steady: () => `# b5
f b4 M0 47Q32 38 64 46V64H0Z
${artShard(13, 57, 0.42, "t2", "t1", 0)}
${artShard(30, 57, 0.68, "b2", "b1", 0)}
${artShard(50, 57, 1, "v1", "#e6dbff", 0)}
i1.1 y2 M7 31L25 17L39 9M31 8.500L39.500 8.500L37 16`,
  // now and then it throws you a card instead
  restless: () => `# v3
${artBurst(24, 40, 9, "#5b3f8c", 90)}
f v4 M0 50Q32 42 64 50V64H0Z
${artShard(22, 58, 0.96, "p1", "#ffdbe8", -12)}
i1 y1 M33 17L37 24L33 26L38 33M6 22L9 28L5 31
{ ~47,24,16 st4,-6,8
s w b -10 -13 20 26 3
s.8 v2 b -6.500 -9.500 13 19 1.5
s.6 y2 M0 -6L4 0L0 6L-4 0Z
}
i.8 w M34 41L39 37M39 47L45 42`,
};
const homeShardArt = id => sceneHTML(`home ${id}`, () => HOME_ART[id]?.() || `# b5\n${artShard(32, 58, 1.1, "t2", "t1", 0)}`, 64, 64);

const trophyArt = t => sceneHTML(`trophy ${t.id}`, () => {
  if (TROPHY_ART[t.id]) return TROPHY_ART[t.id];
  const deck = t.deck && DATA.decks[t.deck], lead = deck && Object.keys(FIGURES).find(id => DATA.cardsById[id]?.group === deck.faction);
  return lead ? `# ${artColor("y1")}\nf #ffd866 o 32 32 25\n${artLaurel}\n${artChampion(32, 55, 0.38, lead, "win")}` : `# b4\n{ ~5,5,0,2.25\n${PIECES.trophy[3]}\n}`;
}, 64, 64);

// ---------------------------------------------------------------------------
// The app's icon, 120 x 120: a shard breaking the night in two. tools/make-icon.js turns it into the
// pictures in assets/icons/. Its important part stays inside the middle 80, so any mask fits.
// ---------------------------------------------------------------------------
const APP_ICON = `# #1c2660
f #2c3b8c M0 0H120V26L0 96Z
f #ffcf5c M120 0V44L66 60ZM0 120V84L54 62ZM120 120H92L62 64ZM0 0H30L58 58Z
f #f5a83c M120 44V74L66 60ZM0 84V54L54 62Z
{ ~60,60,8,1.12
i3 w M0 -40L20 -15L16 25L0 42L-16 25L-20 -15Z
f #e0c4ff M0 -40L-20 -15L0 -5Z
f #b48cff M0 -40L20 -15L0 -5Z
f #8f7bf2 M-20 -15L0 -5L-16 25Z
f #5cc4e8 M20 -15L0 -5L16 25Z
f #5a9cf0 M-16 25L0 -5V42Z
f #4fdcae M16 25L0 -5V42Z
l.8 M-20 -15L0 -5L20 -15M0 -5V42M-16 25L0 -5L16 25
i1.4 w M-14 -10L-12 8
l1.7 M0 -40L20 -15L16 25L0 42L-16 25L-20 -15Z
}`;
