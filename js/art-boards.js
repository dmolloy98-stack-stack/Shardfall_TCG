// The Two Worlds board: each half of the table is the home of that player's champion, in the same
// line art as the cards (the owner's pick, 23 Dec 2026). A deck with no champion gets its world's
// plain land. The recipe language is in js/art-kit.js; boardLand() at the end picks the scene.
//
// Every home has two recipes:
//   near  your side, 720 x 253. Cards sit in the middle (rows at 12-90 and 98-157, the hand from
//         165 down), so keep the big things in the bottom corners: x under 190 or over 530.
//   far   the other side, 720 x 153, seen across the crack. Only the top right corner (x over 550,
//         y under 60) is always clear of cards.
// The middle stays a quiet ground. Scenery is dimmed toward the night so the cards stand out.

const artAt = (x, y, s, recipe, turn = 0) => `{ ~${x},${y},${turn},${s}\n${recipe}\n}`;
const artRow = (xs, make) => xs.map(make).join("\n");
// Soft bands of ground across the table, two colours taking turns.
const artBands = (h, y, a, b, n = 5, sag = 18) => [`f ${a} M0 ${y}H720V${h}H0Z`, ...Array.from({ length: n }, (_, i) => {
  const t = y + 14 + i * (h - y) / n, u = y + 14 + (i + 1) * (h - y) / n;
  return `f ${i % 2 ? a : b} M0 ${t}Q360 ${t - sag} 720 ${t}V${u}Q360 ${u - sag} 0 ${u}Z`;
})].join("\n");
// Boards or tiles running away from us.
const artPlanks = (h, y, a, b, n = 7, near = 40, far = -14) => Array.from({ length: n }, (_, i) => {
  const x = k => 360 + (k - n / 2) * 720 / n, l = i, r = i + 1, off = (k, m) => x(k) + (k - n / 2) * m;
  return `f ${i % 2 ? a : b} M${off(l, far)} ${y}H${off(r, far)}L${off(r, near)} ${h}H${off(l, near)}Z`;
}).join("\n");
const artTree = (x, y, s) => artAt(x, y, s, `s d2 M-5 0L-3 -34H5L7 0Z
s g2 M-26 -30Q-38 -46 -22 -56Q-18 -76 2 -74Q24 -78 28 -58Q42 -46 28 -32Q12 -22 0 -28Q-14 -20 -26 -30Z
f g1 M-20 -44Q-22 -56 -8 -62Q-2 -68 6 -68Q-6 -58 -10 -44Z`);
const artDeadTree = (x, y, s) => artAt(x, y, s, `s v3 M-7 0Q-3 -26 -7 -44L-26 -62L-22 -65L-6 -54L-8 -78L-3 -79L1 -58L18 -76L22 -73L5 -48L24 -50L25 -45L6 -36Q4 -18 9 0Z`);
const artFence = (x, y, n, s = 1) => artAt(x, y, s, `${artRow([...Array(n).keys()], i => `s.8 d1 M${i * 13} 0v-20l3.5 -4l3.5 4v20Z`)}
s.8 d1 M-3 -15h${n * 13 + 2}v4h-${n * 13 + 2}Z`);
const artRack = (x, y, s, c = "t2") => artAt(x, y, s, `s s4 b -14 -52 28 52 3
f s3 M-10 -47H10V-39H-10ZM-10 -35H10V-27H-10ZM-10 -23H10V-15H-10ZM-10 -11H10V-3H-10Z
f ${c} M4 -45H8V-41H4ZM4 -21H8V-17H4Z
f p2 M4 -33H8V-29H4ZM4 -9H8V-5H4Z`);
const artPaperLantern = (x, y, s) => artAt(x, y, s, `l M0 -22V-12
s r2 M-10 -8Q-10 -12 0 -12Q10 -12 10 -8V8Q10 12 0 12Q-10 12 -10 8Z
f y1 o 0 0 4.5 6
l.7 M-10 -5H10M-10 5H10
s y2 M-6 -14H6V-11H-6ZM-6 11H6V14H-6Z`);
const artWeapons = (x, y, s) => artAt(x, y, s, `s d3 M-30 0V-40H-25V0ZM25 0V-40H30V0ZM-32 -36H32V-31H-32ZM-32 -14H32V-9H-32Z
${artAt(-14, -4, 0.62, artBlade)}
${artAt(2, -4, 0.62, artBlade)}
t3 d1 M16 -2V-52
s s2 M16 -62L20 -54L16 -48L12 -54Z`);
// One crystal shard standing up, its foot at (0, 0).
const artShard = (x, y, s, c, c2, turn = 0) => artAt(x, y, s, `s ${c} M-9 0L-13 -24L-3 -44L10 -30L9 0Z
f ${c2} M-9 0L-13 -24L-3 -44L-1 -26L-2 0Z
l.6 M-13 -24L-1 -26L10 -30M-1 -26L-2 0`, turn);
const artBlossom = (x, y, s, c = "p1") => artAt(x, y, s, `s.7 ${c} M0 -5Q5 -7 5 -1Q8 4 2 5Q-3 8 -5 3Q-9 0 -5 -4Q-3 -8 0 -5Z
f y2 o 0 0 1.6 1.6`);
const artTorch = (x, y, s) => artAt(x, y, s, `t4 d2 M0 0V-46
s d3 M-7 -46H7L4 -36H-4Z
s o2 M-7 -48Q-12 -62 -2 -72Q0 -64 5 -68Q12 -58 7 -48Z
f y1 M-3 -49Q-5 -56 1 -62Q5 -56 3 -49Z`);

// ---------------------------------------------------------------------------
// The champions' homes
// ---------------------------------------------------------------------------
const CHAMPION_LANDS = {
  // The perfect village: both corners match exactly, and nobody mentions the patch in the field.
  the_simplistic: {
    near: `# g2
${artBands(253, -14, "g2", "g3", 6)}
${artAt(628, 52, 1, `s v2 M-34 -26L30 -32L38 22L-28 30Z
f v1 M-34 -26L-2 -29L4 26L-28 30Z
i.9 w M-38 -18l8 -1M-37 -6l8 -1M-36 6l8 -1M-34 18l8 -1M34 -24l-8 1M36 -12l-8 1M37 0l-8 1M38 12l-8 1M-22 -32l1 8M-8 -33l1 8M6 -35l1 8M20 -36l1 8M-16 33l-1 -8M-2 32l-1 -8M12 30l-1 -8M26 28l-1 -8
l.8 M-52 -14L-40 -20L-34 -12M44 -8L56 -14L66 -6M46 16L58 22`)}
${artAt(62, 212, 1.5, artHouse(0, 0))}
${artAt(658, 212, 1.5, artHouse(0, 0))}
${artFence(2, 250, 9)}
${artFence(601, 250, 9)}
${artRow([134, 160, 186, 534, 560, 586], x => artTurnip(x, 236, 0.62))}
${artRow([112, 122, 598, 608], x => artWheat(x, 214, 26))}`,
    far: `# b1
f y1 o 612 30 34 34
f y2 o 612 30 25 25
i1.2 w M572 8L562 2M556 40H566
s v4 M656 -4L666 8L654 18L672 24L676 38L692 32L700 46L712 38L726 48V-4Z
f v2 M672 -4L680 10L672 18L688 24L694 34L706 28L726 38V-4Z
s.6 p2 M702 8l4 6l-4 6l-4 -6Z
s.6 t2 M686 6l3 4l-3 4l-3 -4Z
l.6 M654 18L642 20L637 13M700 46L697 55
f g2 M0 56Q360 42 720 56V76H0Z
${artBands(153, 62, "g2", "g3", 3, 12)}
${artHouse(572, 66, 0.86)}
${artHouse(652, 66, 0.86)}
${artHouse(612, 60, 0.7)}
${artRow([594, 600, 624, 630], x => artWheat(x, 72, 14))}`,
  },
  // The boss's clearing: a throne, torches, and a hoard he counts every night.
  the_man_ape: {
    near: `# g3
${artBands(253, -14, "g3", "g4", 5, 26)}
f #3f4a34 M40 253Q170 176 360 170Q550 176 680 253Z
f #4f4a34 M150 253Q230 200 360 196Q490 200 570 253Z
${artPalm(20, 256, 112, 1.35)}
${artPalm(704, 256, 118, 1.35)}
${artShard(34, 236, 1.1, "t2", "t1", -14)}
${artShard(112, 238, 1.05, "p2", "p1", 10)}
${artShard(72, 226, 1.45, "v2", "v1")}
${artShard(148, 250, 0.8, "y2", "y1", 16)}
s y3 M-6 258Q10 222 48 224Q74 208 104 222Q150 226 176 258Z
${artBanana(38, 236, 12, 0.8)}
${artBanana(80, 230, -14, 0.8)}
${artBanana(122, 240, 20, 0.8)}
${artBanana(60, 248, 170, 0.7)}
${artAt(630, 251, 1.12, `s d3 M-30 0V-62H-20V0ZM20 0V-62H30V0Z
s d2 M-24 -4V-72Q0 -84 24 -72V-4Z
l.8 M-12 -72V-30M0 -76V-30M12 -72V-30
s d1 M-28 -30H28V-18H-28ZM-26 -18H26V0H-26Z
s r2 M-20 -36H20V-28H-20Z
s g2 M0 -74Q-26 -76 -34 -96Q-12 -98 0 -80Q12 -98 34 -96Q26 -76 0 -74Z
s.8 t2 M0 -92l7 9l-7 10l-7 -10Z`)}
${artTorch(578, 253, 1.05)}
${artTorch(682, 253, 1.05)}`,
    far: `# o2
f o1 o 632 40 74 60
f y1 o 632 40 48 44
f g4 M0 44Q120 26 260 44Q420 62 560 46L586 52H680L720 36V80H0Z
s s4 M578 80Q572 40 594 20Q610 2 634 2Q660 2 674 20Q696 42 690 80Z
f s3 M592 78Q584 40 602 24Q612 12 630 9Q612 30 612 50Q606 66 612 80Z
s d4 M606 34Q620 28 628 36Q628 46 618 46Q608 44 606 34ZM662 34Q648 28 640 36Q640 46 650 46Q660 44 662 34Z
f y1 o 618 38 3 3.5
f y1 o 650 38 3 3.5
s d4 M612 60Q634 50 656 60V80H612Z
f y2 M618 80Q634 62 650 80Z
f t2 M624 80l4 -9l5 9ZM636 80l4 -7l4 7Z
${artBands(153, 74, "g3", "g4", 3, 16)}
${artPalm(562, 82, 48, 0.8)}
${artPalm(706, 84, 52, 0.85)}`,
  },
  // The courtyard: a wooden training partner, tea for two, and a plum tree that keeps letting go.
  ip_man: {
    near: `# s3
${artPlanks(253, -2, "s3", "s4", 9, 26, -18)}
l.5 M0 30H720M0 74H720M0 136H720M0 206H720
${artAt(56, 250, 1.35, `s d3 M-22 0H22V-7H-22Z
s d1 M-10 -6V-78Q0 -84 10 -78V-6Z
f cr M-7 -8V-77Q-4 -80 -1 -80V-8Z
l.7 M-10 -66H10M-10 -20H10
t5 d2 M8 -58L34 -66
t5 d2 M8 -50L34 -44
t5 d2 M-8 -40L-30 -44
t5 d2 M6 -24L26 -18L28 -4`)}
${artAt(144, 250, 1.15, `s d3 M-32 -16H32V-9H-32ZM-26 -9H-20V0H-26ZM20 -9H26V0H20Z
s g1 M-22 -26H-8Q-8 -16 -15 -16Q-22 -16 -22 -26Z
s g1 M10 -26H24Q24 -16 17 -16Q10 -16 10 -26Z
i.8 w M-15 -30q-3 -5 0 -8q3 -4 0 -8M17 -30q-3 -5 0 -8q3 -4 0 -8`)}
{
s d3 M700 256Q690 214 664 196Q640 184 624 160L632 155Q650 176 676 184Q672 158 688 136L696 140Q684 164 692 190Q708 206 726 200V256Z
t4 d3 M630 160Q606 158 590 170
t4 d3 M688 142Q674 128 656 130
t3.5 d3 M650 180Q628 184 612 198
}
${artRow([[590, 170], [606, 158], [622, 152], [634, 164], [656, 130], [670, 126], [684, 134], [700, 142], [612, 198], [630, 188], [650, 172], [676, 170], [708, 168]], ([x, y], i) => artBlossom(x, y, 1.5, i % 3 ? "p1" : "w"))}
${artRow([[540, 236], [566, 214], [580, 246], [604, 232], [630, 244], [520, 180], [556, 196], [236, 60], [470, 44], [604, 70], [130, 74], [90, 34], [656, 36]], ([x, y]) => `s.5 p1 M${x} ${y}q5 -5 9 1q-3 5 -9 -1Z`)}`,
    far: `# b1
f y1 o 640 34 44 44
f w M0 40L60 14L96 34L150 4L214 40L280 16L340 40L410 10L470 40L540 20L600 44L650 18L720 40V80H0Z
f b2 M0 52L90 34L190 54L300 36L420 54L540 38L640 54L720 42V80H0Z
s cr M-4 46H586V78H-4ZM694 46H724V78H694Z
s r3 M-6 46Q290 36 590 46L584 38H-6ZM690 46H726V38H696Z
l.6 M20 42V46M60 41V45M100 41V45M140 41V44M180 40V44M220 40V44M260 40V44M300 40V44M340 40V44M380 40V44M420 40V44M460 41V44M500 41V45M540 41V45
i4.6 k M598 78Q584 44 604 20Q640 -8 676 20Q696 44 682 78
i2.8 cr M598 78Q584 44 604 20Q640 -8 676 20Q696 44 682 78
f s4 M0 76H720V153H0Z
${artPlanks(153, 76, "s3", "s4", 9, 10, -30)}
l.5 M0 92H720M0 118H720
${artPaperLantern(568, 26, 0.8)}
${artPaperLantern(712, 26, 0.8)}`,
  },
  // The final room: a locked gate, spikes, and a prize that is almost certainly a trap.
  boss_level: {
    near: `# b5
${artRow([0, 1, 2, 3, 4, 5], i => `i.6 v2 M0 ${10 + i * i * 9}H720`)}
${artRow([...Array(15).keys()], i => `i.6 v2 M${360 + (i - 7) * 46} -4L${360 + (i - 7) * 98} 253`)}
${artAt(646, 250, 1.3, `s v3 M-52 0V-72H-44V-80H-34V-72H-26V-80H-16V-88H16V-80H26V-72H34V-80H44V-72H52V0Z
f v2 M-48 -2V-70H-36V-2Z
s k M-26 0V-52H-20V-60H20V-52H26V0Z
i1.1 p2 M-16 0V-50M0 0V-56M16 0V-50M-26 -20H26M-26 -38H26
s y2 M-10 -38H10V-16H-10Z
f k M-3 -32H3V-26H5V-20H-5V-26H-3Z
{ @0,0
f p2 M-44 -58H-36V-50H-44ZM36 -58H44V-50H36Z
}`)}
${artAt(62, 250, 1.35, `s d2 M-32 0V-24H32V0Z
s d1 M-32 -24V-36H-26V-42H26V-36H32V-24Z
s y2 M-8 -30H8V-14H-8Z
f k M-2 -26H2V-18H-2Z
f y2 M-32 -26H-10V-22H-32ZM10 -26H32V-22H10Z
f y1 M-26 -39H-8V-36H-26Z`)}
${artAt(62, 176, 0.85, `s p2 M-6 -14H-14V-8H-20V4H-14V10H-8V16H-2V22H2V16H8V10H14V4H20V-8H14V-14H6V-8H-6Z
f p1 M-13 -7H-7V-1H-13Z`)}
${artRack(136, 252, 1.25, "p2")}
s s2 M184 256l8 -22l8 22ZM200 256l8 -22l8 22ZM504 256l8 -22l8 22ZM520 256l8 -22l8 22ZM536 256l8 -22l8 22ZM168 256l8 -22l8 22Z
s.8 t2 M120 168h11v11h-11Z
s.8 y2 M560 190h12v12h-12Z
s.8 p2 M584 164h9v9h-9Z`,
    far: `# v4
f v3 M0 0H90V16H180V0H330V22H430V8H540V0H720V60H0Z
f b5 M0 62V44H60V30H110V48H200V36H260V52H380V34H440V48H540V62Z
f b5 M0 62H720V153H0Z
${artRow([0, 1, 2, 3, 4], i => `i.6 v2 M0 ${70 + i * i * 6}H720`)}
${artRow([...Array(17).keys()], i => `i.6 v2 M${360 + (i - 8) * 46} 62L${360 + (i - 8) * 84} 153`)}
s k M566 6H712V16H566Z
f r2 M569 9H664V13H569Z
f y2 M668 9H682V13H668ZM686 9H700V13H686Z
s v2 M576 80V44H586V34H598V44H608V30H622V20H658V30H672V44H682V34H694V44H704V80Z
f v1 M580 78V48H594V78Z
s y2 M620 24V18H627V21H634V15H646V21H653V18H660V24Z
f t1 M616 42H634V48H628V52H622V48H616ZM664 42H646V48H652V52H658V48H664Z
f p2 M624 60H630V64H650V60H656V68H624Z`,
  },
  // The resting hill: stones for the fallen of every world, and a flock that will not leave its side.
  soul_shepard: {
    near: `# g4
${artBands(253, -14, "g4", "#1d4454", 5, 24)}
${artDeadTree(16, 256, 1.75)}
${artAt(82, 250, 1.3, `s s3 M-17 0V-30L0 -46L17 -30V0Z
f s2 M-13 -2V-28L-2 -39V-2Z
l.8 M-6 0V-13Q0 -18 6 -13V0M-20 -28L0 -47L20 -28`)}
${artAt(140, 252, 1.15, `s s3 M-15 0V-32Q-14 -46 0 -46Q14 -46 15 -32V0Z
f s2 M-11 -2V-31Q-10 -41 -2 -42.5V-2Z
i1 y2 M-8 -30Q-4 -16 9 -22`)}
${artAt(184, 254, 0.9, `s s3 M-14 0V-40H14V0Z
f s2 M-10 -2V-38H-2V-2Z
l.8 M-8 -32L8 -14M8 -32L-8 -14`)}
${artAt(698, 254, 1.5, `t4 d2 M0 0V-62Q0 -76 -13 -74Q-22 -70 -16 -62
l.8 M-17 -60V-52
s.8 y2 M-24 -52H-10V-48H-24Z
s t1 M-23 -48H-11L-9 -30H-25Z
f w o -17 -38 3.5 5
s.8 y2 M-26 -30H-8V-26H-26Z`)}
${artFence(556, 252, 8, 0.95)}
${artSoul(560, 212, 1, `s.8 y2 M-18 -9Q0 -16 18 -9Q0 -3 -18 -9Z
s.8 y2 M-8 -10Q-7 -19 0 -19Q7 -19 8 -10Z`)}
${artSoul(604, 196, 0.9, `s.8 t2 o -12 -6 4 4
s.8 t2 o 12 -6 4 4`)}
${artSoul(636, 222, 1, `s.8 r2 M-12 -7Q0 -12 12 -7V-11Q0 -17 -12 -11Z
s.7 r2 M12 -9L20 -13L19 -5Z`)}
${artAt(524, 226, 0.8, `s t1 M-11 -13H11V13H5V20H-2V26H-9V20H-11Z
f k M-6 -3H-2V3H-6ZM3 -3H7V3H3Z`)}`,
    far: `# b5
f b4 M0 0H720V26Q360 60 0 30Z
f y1 o 628 34 32 32
f w o 628 34 25 25
f s1 o 638 26 4.5 4.5
f s1 o 618 42 3 3
f v3 M0 58Q140 36 320 54Q500 70 620 46Q680 36 720 48V82H0Z
s v4 M664 60V32L684 12L704 32V60Z
l.9 M684 12V2M679 6H689
f y2 M680 60V48Q684 43 688 48V60Z
${artGrave(576, 66, 0.62, -5)}
${artGrave(602, 62, 0.5, 5)}
${artDeadTree(556, 72, 0.7)}
${artRow([[648, 56, 0.34], [632, 48, 0.3], [644, 38, 0.26], [636, 27, 0.22]], ([x, y, s]) => artSoul(x, y, s))}
${artBands(153, 72, "g4", "#1d4454", 3, 16)}`,
  },
};

// Cairn's home (js/art-scree.js holds its parts): the space between the worlds. Torn walls, ribs, a nest
// that drips, and somebody still scratching on the other side.
CHAMPION_LANDS.cairn = {
  near: `# #1d2d3a
${artBands(253, -14, "#1d2d3a", "#24404a", 5, 22)}
${screeWall([[0, 168, 40, 24], [0, 196, 62, 26], [0, 226, 48, 27], [52, 226, 40, 27], [636, 226, 40, 27], [680, 226, 40, 27], [664, 196, 56, 26], [688, 168, 32, 24]])}
${artAt(140, 236, 1.1, `${[-1, 1].map(q => screeParts.ten([[q * 22, 16], [q * 40, 2], [q * 42, -22], [q * 26, -44]], 8, 1.5, SCREE.boneDark)).join("\n")}
${[[-12, -4, 7], [2, -10, 8], [14, -3, 7]].map(p => screeParts.egg(...p)).join("\n")}
s ${SCREE.dark} M-34 8Q0 -4 34 8Q30 24 0 24Q-30 24 -34 8Z`)}
${artAt(584, 226, 0.62, screeParts.tooth(0, 0, 1))}
${artAt(622, 238, 0.44, screeParts.tooth(0, 0, 1))}`,
  far: `# #17232e
f #24404a M0 0H720V34Q360 66 0 38Z
${screeWall([[556, 0, 44, 18], [604, 0, 26, 18], [676, 0, 44, 18], [560, 22, 34, 18], [690, 22, 30, 18], [570, 44, 40, 18], [684, 44, 36, 18]])}
s k M632 0L624 14L634 24L618 38L630 52L622 66H678L670 50L682 36L668 24L676 10L668 0Z
f ${SCREE.glowDark} o 650 36 13 24
f ${SCREE.glow} o 650 38 6 13
${artBands(153, 66, "#1d2d3a", "#24404a", 3, 14)}`,
};

// ---------------------------------------------------------------------------
// Plain lands, by world, for a deck with no champion (or a champion with no home drawn yet)
// ---------------------------------------------------------------------------
const WORLD_LANDS = {
  Simple: {
    near: `# g2
${artBands(253, -14, "g2", "g3")}
${artAt(58, 214, 1.5, artHouse(0, 0))}
${artAt(132, 226, 1.15, artHouse(0, 0))}
${artFence(4, 250, 14)}
${artTree(676, 232, 1.05)}
${artRow([540, 570, 600, 630], x => artTurnip(x, 234, 0.62))}`,
    far: `# b2
f y1 o 610 26 26 26
f g2 M0 60Q160 34 330 52Q520 70 720 40V76H0Z
${artBands(153, 64, "g2", "g3", 3, 12)}
${artHouse(596, 64, 0.74)}
${artHouse(648, 62, 0.74)}
${artTree(700, 68, 0.62)}`,
  },
  Wild: {
    near: `# g3
${artBands(253, -14, "g3", "g4", 5, 26)}
${artPalm(36, 256, 104, 1.5)}
${artPalm(120, 262, 62, 1.1)}
${artPalm(690, 256, 110, 1.5)}
${artPalm(610, 262, 60, 1.1)}
${artRow([[4, 250, -30], [80, 256, -60], [650, 256, -130], [718, 250, -150], [566, 258, -100]], ([x, y, a]) => artLeaf(x, y, a, 1.5, "g1"))}`,
    far: `# o1
f y1 o 606 30 28 28
f g4 M0 52Q180 30 360 50Q540 66 720 36V80H0Z
f t2 M640 80Q646 56 642 40H656Q656 58 662 80Z
${artBands(153, 70, "g3", "g4", 3, 16)}
${artPalm(576, 78, 46, 0.8)}
${artPalm(694, 80, 54, 0.9)}`,
  },
  Undead: {
    near: `# v4
${artBands(253, -14, "v4", "v3", 5, 22)}
${artDeadTree(40, 256, 1.6)}
${artGrave(102, 248, 1.25, -6)}
${artGrave(150, 254, 0.95, 5)}
${artGrave(664, 250, 1.35, 6)}
${artGrave(612, 254, 1, -5)}
${artDeadTree(706, 258, 1.2)}`,
    far: `# v3
f y1 o 606 28 24 24
f v4 M0 56Q180 36 360 54Q540 68 720 42V80H0Z
s v4 M660 70V34L678 16L696 34V70Z
f y2 M673 44h10v12h-10Z
${artGrave(636, 70, 0.6, -5)}
${artDeadTree(566, 74, 0.65)}
${artBands(153, 68, "v4", "v3", 3, 16)}`,
  },
  Mortal: {
    near: `# d2
${artPlanks(253, -2, "d2", "d3")}
l.6 M0 70H720M0 160H720
${artWeapons(64, 244, 1.7)}
${artPaperLantern(140, 196, 1.3)}
${artWeapons(660, 244, 1.7)}
${artPaperLantern(584, 196, 1.3)}`,
    far: `# r2
f o1 o 640 30 30 30
f r3 M0 58Q180 40 360 54Q540 66 720 44V80H0Z
s d2 M590 72V44H690V72Z
s r3 M574 46Q598 40 606 26H674Q682 40 706 46Q640 38 574 46Z
f y1 M604 50h16v16h-16ZM660 50h16v16h-16Z
s k M632 72V50H648V72Z
f d3 M0 70H720V153H0Z
${artPlanks(153, 70, "d2", "d3", 9, 10, -30)}`,
  },
  Cyber: {
    near: `# b5
${artRow([0, 1, 2, 3, 4, 5], i => `i.6 t3 M0 ${10 + i * i * 9}H720`)}
${artRow([...Array(15).keys()], i => `i.6 t3 M${360 + (i - 7) * 46} -4L${360 + (i - 7) * 98} 253`)}
${artRack(30, 252, 1.7)}
${artRack(84, 254, 1.35, "g1")}
${artRack(130, 254, 1)}
${artRack(690, 252, 1.7)}
${artRack(636, 254, 1.35, "y2")}
s.8 t2 M560 216h14v14h-14Z
s.8 p2 M590 196h10v10h-10Z`,
    far: `# b5
f b4 M520 66V30H556V12H600V40H640V4H676V26H720V66Z
i.7 t2 M532 40h14M568 22h20M650 14h16M690 36h18
f b5 M0 62H720V153H0Z
${artRow([0, 1, 2, 3, 4], i => `i.6 t3 M0 ${70 + i * i * 6}H720`)}
${artRow([...Array(17).keys()], i => `i.6 t3 M${360 + (i - 8) * 46} 62L${360 + (i - 8) * 84} 153`)}
${artRack(600, 76, 0.72)}
${artRack(630, 76, 0.72, "g1")}
${artRack(690, 76, 0.72)}`,
  },
};

const LAND_LOOK = { pen: 0.62, dusk: 0.38 };
const landsMade = new Map();
// The land for one half of the table, as a CSS background: the champion's home, or the world's. Another
// screen can ask for it brighter or darker (look).
function boardLand(champion, world, near, look = LAND_LOOK) {
  const land = CHAMPION_LANDS[champion] || WORLD_LANDS[world] || WORLD_LANDS.Simple, side = near ? "near" : "far";
  const key = `${CHAMPION_LANDS[champion] ? champion : world} ${side} ${look.dusk}`;
  if (!landsMade.has(key)) landsMade.set(key, `url("data:image/svg+xml,${encodeURIComponent(drawArt(land[side], 720, near ? 253 : 153, look))}")`);
  return landsMade.get(key);
}
