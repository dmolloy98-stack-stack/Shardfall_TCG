// The opening story's five pictures (js/intro.js), in the same line art as the cards. 320 x 200; the
// recipe language is in js/art-kit.js. Parts from the worlds' own files are used wherever they fit, so
// a villager's house here is the house on the cards.

const artSpace = `# #0b112c
f #0f1838 M0 46Q90 20 180 44Q260 64 320 38V200H0Z
f #142045 M0 104Q100 78 200 106Q270 122 320 98V200H0Z
f #1a2952 M0 164Q90 144 190 166Q270 180 320 160V200H0Z
${[[16, 18], [48, 34], [140, 14], [196, 26], [300, 20], [14, 88], [128, 104], [212, 112], [310, 78], [110, 176], [214, 184], [20, 188]].map(([x, y]) => `f #c9d6f5 o ${x} ${y} 1.1`).join("\n")}
${[[78, 14, 4], [262, 12, 5], [306, 178, 4], [8, 52, 3.5]].map(([x, y, r]) => `f w M${x} ${y - r}l${r * 0.25} ${r * 0.75}l${r * 0.75} ${r * 0.25}l${-r * 0.75} ${r * 0.25}l${-r * 0.25} ${r * 0.75}l${-r * 0.25} ${-r * 0.75}l${-r * 0.75} ${-r * 0.25}l${r * 0.75} ${-r * 0.25}Z`).join("\n")}`;
// A small round world, with what lives there standing on top. `on` is drawn over its ground.
const artWorld = (x, y, r, turn, [c, lit, dim], top, on = "", move = "bo-3") => `{ ~${x},${y},${turn} ${move}
{ ~0,${-r + 2}
${top}
}
s ${c} o 0 0 ${r}
f ${lit} M${-r * 0.86} ${-r * 0.2}Q${-r * 0.7} ${-r * 0.78} ${-r * 0.1} ${-r * 0.88}Q${-r * 0.56} ${-r * 0.5} ${-r * 0.62} ${r * 0.16}Q${-r * 0.8} ${r * 0.1} ${-r * 0.86} ${-r * 0.2}Z
f ${dim} M${r * 0.88} ${-r * 0.1}Q${r * 0.86} ${r * 0.8} 0 ${r * 0.9}Q${-r * 0.4} ${r * 0.86} ${-r * 0.62} ${r * 0.64}Q${r * 0.5} ${r * 0.62} ${r * 0.88} ${-r * 0.1}Z
${on}
}`;
// A shard, pointing up, with its trail behind it when it has one.
const artPiece = (x, y, s, turn, [c, lit, dim], trail = 0, rim = "") => `{ ~${x},${y},${turn},${s} bo-3
${rim ? `i2.4 ${rim} M0 -20L9 -7L7 11L0 19L-8 10L-9 -8Z` : ""}
${trail ? `f ${dim} M-6 4L0 ${trail}L6 4Z` : ""}
s ${c} M0 -20L9 -7L7 11L0 19L-8 10L-9 -8Z
f ${lit} M0 -18L-7.5 -7.5L0.5 -3Z
f ${dim} M7.5 -6.5L5.8 10L0 17L0.5 -3Z
l.5 M-9 -8L0.5 -3L9 -7M0.5 -3L0 19
}`;
const SHARD_BLUE = ["b2", "b1", "b3"], SHARD_VIOLET = ["v1", "#e6dbff", "v2"], SHARD_PINK = ["p1", "#ffdbe8", "p2"], SHARD_GOLD = ["y2", "y1", "y3"], SHARD_TEAL = ["t2", "t1", "t3"], SHARD_GREEN = ["g2", "g1", "g3"], SHARD_RED = ["r2", "r1", "r3"];

// A hand reaching up from (0, 90) to (0, 0), and the same hand pointing. Everyone's is the same shape in
// their own colours; Boss Level's people have square fingers.
const artArm = (sleeve, trim, fur) => `s ${sleeve} M-13 120L-12 36H12L13 120Z
${fur ? `s ${sleeve} M-14 46L-16 34L-10 37L-8 28L-3 34L1 26L4 34L9 28L10 37L16 34L14 46Z
f ${sleeve} M-11 40H11V60H-11Z
l.6 M-6 56L-3 62L0 56M2 72L5 78L8 72` : `s ${trim} M-15 30H15V41H-15Z`}`;
const artReach = (x, y, turn, s, [skin, dim, sleeve, trim], o = {}) => `{ ~${x},${y},${turn},${s} st0,-9,0 bo-5
${o.fur ? "" : artArm(sleeve, trim)}
${o.square ? `s ${skin} M-11 32V6H-20V-6H-13V0H-11V-18H-5V0H-3V-23H3V0H5V-20H11V32Z
f ${dim} M5 32V2H11V32Z` : `t6 ${skin} M-10 12L-20 1
t5.4 ${skin} M-8 2L-11 -15
t5.4 ${skin} M-2.7 0L-3.4 -21
t5.4 ${skin} M2.9 0L4 -20
t5.4 ${skin} M8.3 2L11.5 -14
s ${skin} M-9 32V22Q-13 14 -11.5 3Q0 -3 11.5 3Q13 14 9 22V32Z
f ${skin} M-10 8Q-9 -1 -6 -3H6Q9 -1 10 8Z
f ${dim} M4 32Q8 20 7 4L10.5 4Q12 14 8 22V32Z`}
${o.fur ? artArm(sleeve, trim, true) : ""}
${o.on || ""}
}`;
const artPoint = (x, y, turn, s, [skin, dim, sleeve, trim], o = {}) => `{ ~${x},${y},${turn},${s} st0,-8,0 bo-3
${o.fur ? "" : artArm(sleeve, trim)}
${o.square ? `s ${skin} M-11 32V6H-5V-22H2V6H11V32Z
f ${dim} M4 32V9H11V32Z
l.6 M-11 14H-2M-11 21H-2` : `t5.8 ${skin} M-4.5 6L-5 -20
s ${skin} M-9 32V24Q-13 14 -10 5Q0 0 10 5Q13 14 9 24V32Z
f ${skin} M-7 9V2H-1.5V9Z
f ${dim} M4 32Q8 20 7 6L10 7Q12 14 8 23V32Z
l.6 M1.5 5.5V13M6 6.5V13M-9 17Q-2 20 1 14`}
${o.fur ? artArm(sleeve, trim, true) : ""}
${o.on || ""}
}`;
const VILLAGER = ["h1", "h2", "w", "d1"], MONKEY = ["cr", "#d8c092", "d2", "d3"], ZOMBIE = ["z2", "z3", "v2", "v3"], FIGHTER = ["h2", "h3", "w", "k"], PROGRAM = ["t1", "t2", "s3", "s4"];

// A Shardkeeper facing right: a hooded coat, a hand of cards, one arm raised to call the shards.
const artKeeper = (x, y, flip, coat, dark, trim) => `{ ~${x},${y},0,${flip},1 @0,60 sw1
s ${coat} M-44 96Q-46 30 -18 12Q12 2 20 24Q34 40 38 96Z
f ${dark} M-44 96Q-46 34 -22 16Q-34 48 -26 96Z
{ @8,42 st0,-6,-6 bo-3
t11 ${coat} M4 46L30 34L44 8
s ${trim} M36 14L50 18L48 8L40 5Z
t4 h1 M45 6L41 -6
t4 h1 M46 5L47 -8
t4 h1 M47 6L53 -5
s h1 o 46.5 5 5 5
f ${coat} o 3 47 5.4
}
s ${coat} M-20 18Q-26 -22 6 -28Q26 -24 25 0Q24 14 12 20Q-6 26 -20 18Z
s k M4 14Q-6 -14 13 -20Q24 -14 21 1Q17 14 4 14Z
s.8 h1 M8 12Q0 -10 14 -14Q21 -9 19 2Q16 12 8 12Z
f k o 12.5 -2 1.6 2.3
f k o 17.5 -2 1.3 2.1
l.7 M10.5 5Q14 8.5 17 5
s ${trim} M-14 22Q2 30 16 21L18 27Q2 37 -14 29Z
{ @-4,66 sw2
t10 ${coat} M-14 50L-4 70L12 66
f ${coat} o -15 48 5.4
{ ~18,58,-16
s w b -8 -14 16 23 2
}
{ ~24,59,4
s w b -8 -14 16 23 2
}
{ ~30,62,24
s v2 b -8 -14 16 23 2
s.7 y2 M0 -9L5 -3L0 4L-5 -3Z
}
s h1 o 17 67 5.5 5
}
}`;

const INTRO_ART = {
  // One of these worlds is cracked already: a clue for the patient (docs/world.md, clue log).
  worlds: `${artSpace}
${[[22, 36, 6, "#3f6aa8", "#5d8bd0"], [148, 40, 5, "#7a5aa8", "#9d80cf"], [186, 178, 6, "#3f8f94", "#62b6b6"], [298, 52, 5, "#a86a86", "#cf90a8"], [108, 128, 4, "#8c7a4a", "#b8a468"], [226, 154, 4, "#5a7ab0", "#86a4d6"]].map(([x, y, r, c, l]) => `f ${c} o ${x} ${y} ${r}\nf ${l} o ${x - r * 0.3} ${y - r * 0.3} ${r * 0.45}`).join("\n")}
${artWorld(54, 142, 31, -10, ["g2", "g1", "g3"], `${artHouse(-2, 1, 0.52)}
${artTree(17, 4, 0.34)}
${artTurnip(-20, 5, 0.42)}`, `f y2 M-13 -4L6 -9L9 -1L-10 5Z\nl.45 M-8 -5.5L-5 3.5M-2 -7L1 2M4 -8.5L6 0\nf g3 M-2 14L15 9L17 16L2 22Z`)}
${artWorld(102, 66, 25, -6, ["g3", "g2", "g4"], `${artPalm(-6, 3, 30, 0.6)}
${artPalm(9, 4, 20, 0.45)}
${artBanana(17, 3, -10, 0.34)}`, `f b2 M-3 -23Q3 -10 -4 0Q-10 10 -2 23H4Q-4 10 2 1Q9 -10 3 -23Z\nf g2 o 12 -4 4 3\nf g2 o -13 6 3.5 2.5`, "bo3")}
${artWorld(166, 132, 34, 0, ["o1", "#ffd3a0", "o2"], `s d3 M-13 2V-14H-9V2ZM9 2V-14H13V2Z
s w M-10 2V-12H10V2Z
s d4 M-3.5 2V-7H3.5V2Z
s r2 M-22 -11Q-14 -14 -10 -20H10Q14 -14 22 -11L20 -8H-20Z
s w M-6 -20V-26H6V-20Z
s r2 M-13 -25Q-7 -27 -4 -33H4Q7 -27 13 -25L11 -23H-11Z
s.8 y2 M-1.5 -33L0 -38L1.5 -33Z
${artTree(-25, 6, 0.3).replace(/ g2 /g, " p1 ").replace(/ g1 /g, " #ffdbe8 ")}`, `l.6 M-20 6H-6M2 2H22M-14 16H4M8 20H18`, "bo-2")}
${artWorld(230, 66, 25, 7, ["z3", "z2", "#3f6646"], `${artDeadTree(-10, 5, 0.42)}
${artGrave(6, 3, 0.4, 4)}
${artGrave(16, 6, 0.32, 12)}`, `f z2 o 6 -6 5 3\nf z2 o -6 8 4 2.5\nl.55 M14 20L9 12L12 6L6 1L8 -4`, "bo3")}
${artWorld(272, 140, 30, 10, ["b3", "b2", "b4"], `s s4 M-19 5V-14H-9V2ZM-8 2V-26H4V2ZM5 2V-18H15V5Z
f t2 M-16.5 -11H-11.5V-9H-16.5ZM-16.5 -6H-11.5V-4H-16.5ZM-5.5 -22H1.5V-20H-5.5ZM-5.5 -16H1.5V-14H-5.5ZM-5.5 -10H1.5V-8H-5.5ZM8 -14H12.5V-12H8ZM8 -8H12.5V-6H8Z
l.8 M-2 -26V-34
s.8 p2 o -2 -35 2.2`, `i.7 t1 M-22 -2H-12V8H-4M22 4H10V-8H2M-2 24V16H8`, "bo-3")}`,

  shatter: `# v4
${Array.from({ length: 14 }, (_, i) => { const a = i * Math.PI / 7 + 0.1, b = a + 0.24, P = (t, r) => `${artNum(160 + Math.cos(t) * r)} ${artNum(92 + Math.sin(t) * r)}`; return `f ${i % 2 ? "v3" : "#5a3f8c"} M160 92L${P(a, 240)}L${P(b, 240)}Z`; }).join("\n")}
{ ~66,92,-8 st12,0,0 bo-2
s b3 M6 -58Q-54 -56 -58 0Q-56 54 2 58L10 42L-2 30L14 14L4 0L16 -14L2 -28L14 -44Z
f b2 M-2 -52Q-46 -46 -50 0Q-50 18 -42 30Q-44 -26 -2 -52Z
f b4 M2 52Q-26 50 -40 36Q-10 40 0 32L8 42Z
i t1 M-44 -6H-28V8H-14M-34 -28H-18V-14
l.8 M-14 4L-26 -10L-20 -22M-12 26L-30 22
}
{ ~254,92,8 st-12,0,0 bo2
s g2 M-6 -58Q54 -56 58 0Q56 54 -2 58L-12 44L2 30L-12 16L-2 2L-16 -12L-4 -26L-14 -42Z
f g1 M4 -50Q38 -44 46 -8Q30 -34 -2 -40Z
f g3 M4 53Q46 44 52 4Q36 34 4 32L-8 44Z
l.8 M14 0L28 -10L24 -22M12 26L30 24
${artTree(34, -42, 0.36)}
}
{ @160,92 pu1.08
f y1 M160 20L170 66L206 40L188 78L236 84L192 100L218 140L174 116L164 170L152 118L106 146L132 102L82 92L130 80L108 40L148 66Z
s w M160 44L168 76L192 62L178 86L206 92L178 100L194 126L168 110L160 142L152 110L128 128L142 100L112 92L142 84L128 60L152 76Z
}
${artPiece(130, 34, 0.9, -28, SHARD_VIOLET)}
${artPiece(196, 26, 1.1, 24, SHARD_PINK)}
${artPiece(160, 14, 0.7, 4, SHARD_BLUE)}
${artPiece(100, 152, 0.9, 196, SHARD_GOLD, 46)}
${artPiece(140, 172, 1.2, 188, SHARD_TEAL, 52)}
${artPiece(186, 164, 0.8, 176, SHARD_VIOLET, 44)}
${artPiece(222, 176, 1, 168, SHARD_RED, 48)}
${artPiece(40, 176, 0.8, 200, SHARD_PINK, 40)}
${artPiece(282, 170, 0.7, 160, SHARD_BLUE, 40)}
${artPiece(20, 28, 0.6, -50, SHARD_GREEN)}
${artPiece(238, 18, 0.6, 40, SHARD_GOLD)}`,

  hands: `# b4
f b5 M0 0H320V34Q160 64 0 34Z
f #2f4a94 o 160 96 84
f b3 o 160 96 58
{ @160,96 pu1.06
i1.4 b1 M160 22V10M205 42L213 33M115 42L107 33M228 84L240 81M92 84L80 81
s #a78bfa M160 40L186 70L180 122L160 148L138 120L134 68Z
f #e6dbff M160 44L138 70L161 82Z
f #c9b6ff M162 44L183 71L161 82Z
f #7d5bb5 M182 73L177 120L160 143L161 82Z
l.7 M134 68L161 82L186 70M161 82L160 148M138 120L161 82L180 122
i1.2 w M143 78L146 104
l1.1 M160 40L186 70L180 122L160 148L138 120L134 68Z
}
${artReach(82, 150, 52, 1, VILLAGER, { on: "l.6 M-6 52L0 58M0 52L-6 58M4 66L10 72" })}
${artReach(74, 62, 108, 1, MONKEY, { fur: true })}
${artReach(246, 60, -106, 1, ZOMBIE, { on: "l.6 M-7 14L-1 18M-6 18L-2 13\nl.7 M-13 60L-5 66L-13 72" })}
${artReach(240, 152, -50, 1, FIGHTER, { on: "s.7 w M-11 24L10 20L11 26L-10 30Z\ns.7 w M-12 15L11 11L12 17L-11 21Z" })}
${artReach(162, 176, 0, 0.85, PROGRAM, { square: true, on: "f y1 M-6 52H6V56H-6ZM-6 62H2V66H-6Z" })}`,

  blame: `# v4
f v3 M0 0H320V70Q160 104 0 70Z
f #5a3f8c o 160 84 72
f y1 o 160 84 52
f #fff6cf o 154 78 40
f v3 M0 134Q80 112 160 130Q240 112 320 134V200H0Z
${artDeadTree(66, 138, 0.9)}
${artDeadTree(262, 138, 0.8)}
${artGrave(108, 142, 0.8, -6)}
${artGrave(214, 142, 0.8, 7)}
f v2 M0 158Q160 132 320 158V200H0Z
{ @160,40 bo-3
s v4 M160 8L178 28L173 52L160 64L145 51L141 27Z
f #3b2c68 M160 11L144 28L161 34Z
f #1c143a M176 30L171 51L160 61L161 34Z
i.7 v2 M141 27L161 34L178 28M161 34L160 64
i1.2 #7dff8a M158 14L163 25L156 35L163 45L159 56
}
{ @160,168 sw1.5
t8 z2 M144 160L128 178L112 164
t8 z2 M176 160L192 178L208 164
t3.4 z2 M112 164L102 160
t3.4 z2 M111 162L104 152
t3.4 z2 M112 160L111 149
t3.4 z2 M208 164L218 160
t3.4 z2 M209 162L216 152
t3.4 z2 M208 160L209 149
s z2 o 112 163 5.5 5.5
s z2 o 208 163 5.5 5.5
s t3 M134 210Q134 146 152 142H168Q186 146 186 210Z
f #14607a M168 144Q183 150 184 210H172Q176 166 168 144Z
l.8 M150 143Q160 152 170 143
l.7 M140 172L148 176L141 181M166 184L174 188
${artZombie(160, 118, 1.05, { mood: "none", on: "l.9 M-6 12Q0 7 6 12\nl.9 M-13 -12L-4 -15M13 -12L4 -15" })}
}
${artPoint(46, 170, 70, 0.95, VILLAGER, { on: "l.6 M-6 52L0 58M0 52L-6 58" })}
${artPoint(58, 104, 92, 0.95, MONKEY, { fur: true })}
${artPoint(262, 104, -92, 0.95, FIGHTER, { on: "s.7 w M-11 24L10 20L11 27L-10 31Z" })}
${artPoint(274, 170, -70, 0.95, PROGRAM, { square: true, on: "f y1 M-6 52H6V56H-6ZM-6 62H2V66H-6Z" })}`,

  keepers: `${artSpace}
f #243a78 o 160 84 78
f #35539c o 160 84 54
{ @160,78 pu1.06
i1.4 y1 M160 8V0M160 150V158M208 34L217 26M112 34L103 26M226 78H238M94 78H82M206 124L214 132M114 124L106 132
f g2 M160 24L190 58L161 72Z
f y2 M160 24L128 56L161 72Z
f z2 M128 56L161 72L134 116Z
f r2 M190 58L161 72L184 118Z
f t2 M134 116L161 72L160 146Z
f v1 M184 118L161 72L160 146Z
f #ffffff66 M160 27L131 56L161 68Z
l.8 M128 56L161 72L190 58M161 72L160 146M134 116L161 72L184 118
i1.2 w M136 68L139 96
l1.2 M160 24L190 58L184 118L160 146L134 116L128 56Z
}
${artKeeper(66, 92, 1, "b3", "b4", "y2")}
${artKeeper(254, 92, -1, "p2", "#a8335f", "y2")}
s d3 M-6 176H326V210H-6Z
f d2 M0 178H320V184H0Z
i1.2 y1 M150 178L162 184L154 190L166 200
{ ~118,186,0,1.1,0.7
s v2 b -11 -10 22 20 2
s.7 v1 M0 -7L6 0L0 7L-6 0Z
}
{ ~204,186,0,1.1,0.7
s v2 b -11 -10 22 20 2
s.7 v1 M0 -7L6 0L0 7L-6 0Z
}`,

  title: `${artPiece(60, 62, 1.1, -26, SHARD_GREEN, 0, "#cfe0ff")}
${artPiece(108, 44, 1.4, -12, SHARD_GOLD, 0, "#cfe0ff")}
${artPiece(160, 47, 1.8, 0, SHARD_VIOLET, 0, "#cfe0ff")}
${artPiece(212, 44, 1.4, 12, SHARD_RED, 0, "#cfe0ff")}
${artPiece(260, 62, 1.1, 26, SHARD_TEAL, 0, "#cfe0ff")}`,
};
