// The pieces of the table, drawn like the cards (js/art-kit.js): the crystals for health, mana and
// the turn, the big shard, and the small pictures the style sheet lays on card backs, the piles,
// the +1 coin, the numbers on a card and the skills (the owner's pick, 23 Dec 2026).

// ---------------------------------------------------------------------------
// The crystal. One drawing (#crystal in index.html) serves every crystal; css/style.css ("crystals")
// gives each its colour with --c.
// ---------------------------------------------------------------------------
const CRYSTAL = "M20 1 L36 14 L32 38 L20 47 L8 38 L4 14 Z";
const CRACKS = ["M20 1 L16 10 L22 15 L18 21", "M36 14 L28 19 L31 26 L25 30", "M5 21 L13 26 L9 33 L16 38", "M22 30 L28 36 L22 41 L25 47"];
function crystalSVG(cls, cracks = 0) {
  if (cls.endsWith("locked")) return `<svg class="crystal ${cls}" viewBox="0 0 40 48" aria-hidden="true"><path d="${CRYSTAL}"/></svg>`;   // mana not earned yet
  return `<svg class="crystal ${cls}" viewBox="0 0 40 48" aria-hidden="true"><use href="#crystal"/>${CRACKS.slice(0, cracks).map(d => `<path class="c-crack" d="${d}"/>`).join("")}</svg>`;
}

// ---------------------------------------------------------------------------
// The big shard: flat facets from purple through blue to green, and more cracks as it is hurt.
// ---------------------------------------------------------------------------
const SHARD_BODY = "M40 2 L66 30 L60 92 L40 118 L20 92 L14 30 Z";
const SHARD_FACETS = [["#e0c4ff", "M40 2L14 30L40 44Z"], ["#b48cff", "M40 2L66 30L40 44Z"], ["#9a86f5", "M14 30L40 44L20 92Z"],
  ["#5cc4e8", "M66 30L40 44L60 92Z"], ["#5a9cf0", "M20 92L40 44V118Z"], ["#4fdcae", "M60 92L40 44V118Z"]];
const SHARD_CRACKS = ["M40 3L34 17L43 26L37 39", "M65 32L52 41L58 53L49 61", "M15 40L28 48L21 62L31 71", "M44 69L54 80L45 92L51 105", "M22 87L33 95L27 106"];
const SHARD_CHIPS = [["#7f6cf0", "#b9a8ff", "M8 116L2 100L12 88L20 104L17 118Z", "M2 100L12 104L12 88Z", "M12 104L20 104M12 104L10 117"],
  ["#36bd92", "#a5f2d3", "M62 118L60 106L69 94L78 105L74 118Z", "M60 106L69 108L69 94Z", "M69 108L78 105M69 108L70 118"]];
function bigShardSVG(cracks) {
  return `<svg viewBox="0 0 80 120" aria-hidden="true"><path class="sr-rim" d="${SHARD_BODY}${SHARD_CHIPS.map(c => c[2]).join("")}"/>
    ${SHARD_CHIPS.map(([dark, light, out, lit, lines]) => `<path fill="${dark}" d="${out}"/><path fill="${light}" d="${lit}"/><path class="sr-line" d="${lines}"/><path class="sr-ink" d="${out}"/>`).join("")}
    <g class="sr-body">${SHARD_FACETS.map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join("")}</g><path class="sr-line" d="M14 30L40 44L66 30M40 44V118M20 92L40 44L60 92"/>
    <path class="sr-glint" d="M22 35L25 62M26 70L26.5 75"/>${SHARD_CRACKS.slice(0, cracks).map(d => `<path class="sr-crack" d="${d}"/>`).join("")}<path class="sr-ink" d="${SHARD_BODY}"/></svg>`;
}

// ---------------------------------------------------------------------------
// Small pictures for the style sheet, in the recipe language of js/art-kit.js. Each becomes a
// colour-free name there: var(--art-back) and so on. [width, height, pen, recipe]
// ---------------------------------------------------------------------------
const PIECE_SHARD = (light, mid, dark, deep) => `f ${mid} M20 1L36 14L32 38L20 47L8 38L4 14Z
f ${light} M20 1L4 14L20 20Z
f ${dark} M36 14L20 20L32 38ZM8 38L20 20V47Z
f ${deep} M32 38L20 20V47Z
l.55 M4 14L20 20L36 14M20 20V47M8 38L20 20L32 38
i.7 w M9 18L10.5 27
l M20 1L36 14L32 38L20 47L8 38L4 14Z`;
// A small loose shard, for things that fall or fly.
const PIECE_CHIP = ([c, lit, dim]) => [20, 42, 1, `s ${c} M10 2L18 15L16 32L10 40L4 32L2 15Z
f ${lit} M10 5L4.5 15L10.5 19Z
f ${dim} M15.5 15.5L14 31L10 37L10.5 19Z
l.5 M2 15L10.5 19L18 15M10.5 19L10 40`];
// The burst where a blow lands, in the striking card's world's colours.
const PIECE_BANG = ([outer, inner]) => [100, 100, 1.5, `s ${outer} M50 3L58 28L78 10L74 35L98 33L78 50L97 66L73 65L78 90L58 73L50 97L41 73L21 89L27 65L3 67L22 50L2 34L27 35L21 10L42 28Z
f ${inner} M50 24L55 38L67 29L64 43L77 44L65 51L75 61L62 59L63 71L54 62L49 76L45 62L34 70L37 58L24 60L35 51L24 42L37 43L33 30L45 38Z`];
const PIECES = {
  "bang-Simple": PIECE_BANG(["g1", "y1"]), "bang-Wild": PIECE_BANG(["y2", "w"]), "bang-Undead": PIECE_BANG(["z2", "#e3ffd0"]),
  "bang-Mortal": PIECE_BANG(["r2", "y1"]), "bang-Cyber": PIECE_BANG(["t2", "w"]), "bang-none": PIECE_BANG(["o1", "w"]),
  // what flies off when a world's card strikes or falls, and the little stars of a card arriving
  "bit-leaf": [24, 24, 0.75, `s g2 M3 20Q1 6 20 3Q22 19 3 20Z
l.8 M3 20L14 9`],
  "bit-turnip": [24, 24, 0.7, `s g2 M12 8Q6 6 7 1.5Q11 2 12 7Q13 2 17 1.5Q18 6 12 8Z
s w M4 12Q5 7 12 7Q19 7 20 12Q19 17 14 19L12 23L10 19Q5 17 4 12Z
f p2 M5.5 11.5Q6.5 8.3 12 8.3Q17.5 8.3 18.5 11.5Q12 14 5.5 11.5Z`],
  "bit-banana": [24, 24, 0.75, `s y2 M3 7Q5 17 17 16Q21 15.5 22 11L20.5 9Q17 12.5 12 11.5Q7 10 6.5 5.5Z
f d3 M3 7L6.5 5.5L6 3.5L3.5 4.5Z`],
  "bit-bone": [24, 24, 0.75, `s w M7 14.5L14.5 7Q13.5 2.5 17 2.5Q19.5 2.5 19.5 4.5Q21.7 4.5 21.5 7Q21.5 10.5 17 9.5L9.5 17Q10.5 21.5 7 21.5Q4.5 21.5 4.5 19.5Q2.3 19.5 2.5 17Q2.5 13.5 7 14.5Z`],
  "bit-goo": [24, 24, 0.75, `s z2 M12 2.5Q20 3 20.5 11Q21 20 12 21.5Q4 21 3.5 12.5Q3.5 4 12 2.5Z
i.9 w M7.5 10Q8 6.5 11 6`],
  "bit-petal": [24, 24, 0.75, `s p1 M4 19Q2 7 12 4Q14 7 16 4Q23 11 17 18Q11 23 4 19Z
i.8 w M8 15Q8 10 12 8`],
  "bit-slash": [24, 24, 0.75, `s w M2 21Q8 9 22 3Q17 15 2 21Z`],
  "bit-cube": [24, 24, 0.75, `s t2 M4 4H20V20H4Z
f t1 M6 6H14V9H9V14H6Z`],
  "bit-byte": [24, 24, 0.75, `s p2 M6 6H18V18H6Z
f p1 M8 8H13V10H10V13H8Z`],
  "bit-flame": [24, 24, 0.75, `s o2 M12 1.5Q20 8 19 15Q18 22 12 22.5Q6 22 5 15.5Q4.5 11 8.5 8Q9 11 11 11Q13 7 12 1.5Z
f y1 M12 20.5Q8.5 19.5 9 16Q10 13.5 12.5 12.5Q15.5 15.5 14.5 18.5Q13.5 20.3 12 20.5Z`],
  "spark-white": [24, 24, 0.7, `s w M12 1L15 9L23 12L15 15L12 23L9 15L1 12L9 9Z`],
  "spark-violet": [24, 24, 0.7, `s v1 M12 1L15 9L23 12L15 15L12 23L9 15L1 12L9 9Z`],
  "spark-gold": [24, 24, 0.7, `s y2 M12 1L15 9L23 12L15 15L12 23L9 15L1 12L9 9Z`],
  slash: [150, 34, 1.2, `s w M2 20Q60 -6 148 8Q78 14 2 20Z`],
  "chip-blue": PIECE_CHIP(["b2", "b1", "b3"]), "chip-violet": PIECE_CHIP(["v1", "#e6dbff", "v2"]), "chip-pink": PIECE_CHIP(["p1", "#ffdbe8", "p2"]),
  "chip-gold": PIECE_CHIP(["y2", "y1", "y3"]), "chip-green": PIECE_CHIP(["g2", "g1", "g3"]), "chip-red": PIECE_CHIP(["r2", "r1", "r3"]),
  // the back of a card: a shard on violet, the same for every world
  back: [95, 135, 1.25, `# v3
f #5d4690 M0 0H58L0 82Z
f v4 M95 135H46L95 58Z
f v2 o 47.5 67.5 35 35
{ ~47.5,67.5
i1 v1 M0 -44V-52M0 44V52M-31 -31L-34 -37M31 -31L34 -37M-31 31L-34 37M31 31L34 37
}
{ ~20.5,35,0,1.35
${PIECE_SHARD("#f1e9ff", "#cbb4ff", "#a68be8", "#8769d0")}
}
i1.4 v1 b 7 7 81 121 6
s.8 y2 M13 6L19 13L13 20L7 13Z
s.8 y2 M82 6L88 13L82 20L76 13Z
s.8 y2 M13 115L19 122L13 129L7 122Z
s.8 y2 M82 115L88 122L82 129L76 122Z`],
  // the graveyard: a headstone the count is carved on
  grave: [72, 102, 0.9, `# v4
f v3 o 36 40 33 36
f #22463f M0 86Q36 76 72 86V102H0Z
s s2 M10 94V36Q10 10 36 10Q62 10 62 36V94Z
f s1 M12.5 92V36Q12.5 14 33 12.5Q19 18 19 38V92Z
f s3 M59.5 92V36Q59.5 22 50 16Q54 24 54 38V92Z
l.7 M47 11L43 20L49 25M62 70L54 74L57 81
s g3 M-2 104Q6 86 20 91Q30 84 40 92Q54 84 74 104Z
l.7 M14 92L11 84M18 91L19 83M55 92L58 85`],
  attack: [24, 24, 0.72, `t2.2 d2 M7.5 16.5L3.5 20.5M16.5 16.5L20.5 20.5
s s2 M21.5 2.5L20.5 7.5L9.5 17.5L6.5 14.5L16.5 3.5Z
s w M2.5 2.5L7.5 3.5L17.5 14.5L14.5 17.5L3.5 7.5Z
l1.5 M4.2 14.8L9.2 19.8M19.8 14.8L14.8 19.8`],
  health: [24, 24, 0.85, `s g2 M12 21.5C4 15.5 1.8 12 2.2 8C2.7 3.5 8.5 1.5 12 6.5C15.5 1.5 21.3 3.5 21.8 8C22.2 12 20 15.5 12 21.5Z
i.9 g1 M6 10.5Q5.5 7.5 8 6.5`],
  hurt: [24, 24, 0.85, `s r2 M12 21.5C4 15.5 1.8 12 2.2 8C2.7 3.5 8.5 1.5 12 6.5C15.5 1.5 21.3 3.5 21.8 8C22.2 12 20 15.5 12 21.5Z
i.9 r1 M6 10.5Q5.5 7.5 8 6.5
l.7 M12.5 7L10.5 11L14 13.5L12 18`],
  cost: [24, 24, 0.9, `s y2 M12 1.5L22.5 12L12 22.5L1.5 12Z
f y1 M12 4.5L4.5 12L12 9.5Z`],
  coin: [30, 30, 0.95, `s y2 o 15 15 13 13
i.8 y3 o 15 15 9.5 9.5
i.9 w M5.8 11.5Q8 6.5 12.5 5`],
  hourglass: [24, 24, 0.8, `f b1 M6 4H18Q18 9 13 12Q18 15 18 20H6Q6 15 11 12Q6 9 6 4Z
f y2 M8 7.5H16Q15 10 12 11.5Q9 10 8 7.5ZM7.5 20Q8 16 12 15Q16 16 16.5 20Z
l.9 M6.5 4Q6.5 9 11 12Q6.5 15 6.5 20M17.5 4Q17.5 9 13 12Q17.5 15 17.5 20
t2.2 d2 M5 3.5H19M5 20.5H19`],
  // small signs used in sentences and on buttons: inkText() below puts them where a sign is typed
  trophy: [24, 24, 0.8, `t1.8 y2 M6 5.5Q1.8 5 3 9.5Q4.5 12.5 8 12M18 5.5Q22.2 5 21 9.5Q19.5 12.5 16 12
s y2 M5.5 2.5H18.5Q18.5 14 12 16Q5.5 14 5.5 2.5Z
s y3 M10.3 15.5H13.7V19H10.3Z
s d2 M7 18.8H17V22.5H7Z
i.9 w M8.5 5Q8.5 9 10 11.5`],
  lock: [24, 24, 0.85, `t2.4 s1 M7.5 11V7Q7.5 2.8 12 2.8Q16.5 2.8 16.5 7V11
s y2 b 3.5 10.5 17 11.5 2.5
f k o 12 15.3 1.9
f k M11.1 15.5h1.8v3.6h-1.8Z`],
  bulb: [24, 24, 0.8, `s y2 M12 1.8Q20 1.8 20 9.3Q20 13.3 15.8 15.8V18H8.2V15.8Q4 13.3 4 9.3Q4 1.8 12 1.8Z
i.9 w M7.5 8.5Q7.8 5.5 11 5
s s2 b 8.2 17.5 7.6 4.8 1.5`],
  scroll: [24, 24, 0.8, `s cr M5.5 4H18.5V20H5.5Z
l.8 M8.5 9H15.5M8.5 12.2H15.5M8.5 15.4H12.5
s d1 b 2.8 1.8 18.4 4.2 2
s d1 b 2.8 18 18.4 4.2 2`],
  skull: [24, 24, 0.85, `s w M12 1.8Q21.5 1.8 21.5 10.5Q21.5 15 17.8 16.8V21.8H6.2V16.8Q2.5 15 2.5 10.5Q2.5 1.8 12 1.8Z
f k o 8.2 10.5 2.5 2.9
f k o 15.8 10.5 2.5 2.9
f k M12 13.2l1.5 2.7h-3Z
l.9 M10 18.5V21.5M14 18.5V21.5`],
  star: [24, 24, 0.8, `s y2 M12 1.8L15 8.8L22.5 9.4L16.8 14.3L18.6 21.7L12 17.7L5.4 21.7L7.2 14.3L1.5 9.4L9 8.8Z
f y1 M12 5L10 10L5 10.5L10.5 13Z`],
  check: [24, 24, 0.85, `t3.2 g1 M4 12.5L9.8 18L20 5.5`],
  card: [24, 24, 0.8, `{ ~12,12,8
s cr b -7 -9.5 14 19 2
s.8 b2 M-4.5 -6.5H4.5V1H-4.5Z
l.8 M-4 4.5H4
}`],
};

// ---------------------------------------------------------------------------
// The skill symbols, filed under a skill's SkillID (data/skills.csv), 24 x 24. A skill with no drawing
// here shows the character from its IconKey instead. Keep them readable at 9 pixels.
// ---------------------------------------------------------------------------
const SKILL_ART = {
  flash: `s y2 M12 1.5L14.8 9.2L22.5 12L14.8 14.8L12 22.5L9.2 14.8L1.5 12L9.2 9.2Z
f w M12 5.5L13.2 10.8L12 12L10.8 10.8ZM5.5 12L10.8 10.8L12 12Z`,
  cloak: `s v2 M12 1.8Q20.5 4 20.8 21.5L16.5 20L12 22L7.5 20L3.2 21.5Q3.5 4 12 1.8Z
f k M12 6.5Q17.2 8 16.8 15.5Q12 18.5 7.2 15.5Q6.8 8 12 6.5Z
f y1 o 9.7 12.3 1.3 1.5
f y1 o 14.3 12.3 1.3 1.5`,
  reanimate: `t3.6 g2 M11 5.2H12A7.4 7.4 0 1 1 4.6 13
s g2 M12 1.4V9.2L4.4 5.3Z`,
  rush: `s o2 M1.8 8.6H11.5V3L22.2 12L11.5 21V15.4H1.8Z
i.9 o1 M4 10.8H13`,
  overwhelm: `t3.2 d1 M5.8 19.6L12.6 11.4
s s2 M6.6 7L13 1.6L22 11.6L15.6 17.2Z
i.9 w M9.6 7.2L13 4.4`,
  parry: `s d2 o 12 12 10.3 10.3
i.8 d1 M5.2 10.4A7.2 7.2 0 0 1 9.4 5.4
s.85 y1 M14.6 3.6L6.6 12.8H11L9 20.4L17.4 10.8H12.8Z`,
  tower: `s s2 M4.5 22V11L3 9.5V2.5H7V5H10V2.5H14V5H17V2.5H21V9.5L19.5 11V22Z
f s1 M6 21V11.5H9V21Z
s k M9.8 22V17Q12 13.5 14.2 17V22Z`,
  challenge: `s r2 o 12 12 10.2 10.2
i2 w M12 6V12.8M12 17.4V17.5`,
  signal: `t3.2 t2 M3.9 13.2A8.6 8.6 0 0 1 20.1 13.2
s y2 o 12 17.2 4.3 4.3`,
  rally: `t2.4 d1 M5 3.4V20.6
s r2 M5.6 3.2Q10 0.9 13.6 3.6Q17.6 6.2 22.2 3.6V13.8Q17.6 16.4 13.6 13.7Q10 11.2 5.6 13.6Z
i.9 r1 M8.6 5.9Q10.6 5.2 12.4 6.3`,
  level_up: `s g2 M12 1.8L21.5 11.5H15.8V22H8.2V11.5H2.5Z
i.9 g1 M11 8.2V19`,
  evolve: `s p2 M12 12.4Q4 0.6 2 5Q0.6 12.4 8 14Q3 15.6 5 20Q8 23.6 12 16.6Q16 23.6 19 20Q21 15.6 16 14Q23.4 12.4 22 5Q20 0.6 12 12.4Z
f p1 o 5.6 7.6 1.5 2.1 -30
f p1 o 18.4 7.6 1.5 2.1 30
l1.2 M12 9.6V19.4M12 9.6L10.4 6.4M12 9.6L13.6 6.4`,
  transform: `s.9 t2 M1.6 6.2L7.8 1.4V4H21.6V8.4H7.8V11Z
s.9 o1 M22.4 17.8L16.2 13V15.6H2.4V20H16.2V22.6Z`,
  swift: `s y2 M2 3H8.5L14 12L8.5 21H2L7 12Z
s w M11 3H17L22.5 12L17 21H11L16 12Z`,
  pierce: `s b2 M9 1.6H15.2V22.4H9Z
t2.6 s1 M3.4 12H16
s r2 M14.8 6L22.6 12L14.8 18Z`,
  protected: `s b2 M12 1.8L21 5V12Q20.5 18.8 12 22.3Q3.5 18.8 3 12V5Z
f #c9ecff M12 4.2L5 6.7V12L12 12Z
f b3 M12 12H19Q18.6 17.3 12 20Z
l.7 M12 3V21M4 12H20`,
  // a ring mouth, a Milktooth's
  infest: `s z2 o 12 12 10 10
s.8 r3 o 12 12 7.4 7.4
f k o 12 12 5.6 5.6
f w M9 7.200L10.500 11L12 6.400L13.500 11L15 7.200ZM9 16.800L10.500 13.400L12 17.600L13.500 13.400L15 16.800Z`,
  // a small tooth under a lid it can't grow past
  runt: `s r2 M3 3.500H21V8H3Z
s w M7 11H17Q17.800 16 14.500 21.500L12 17.500L9.500 21.500Q6.200 16 7 11Z`,
  // a drop with a heart in it
  drain: `s r2 M12 1.500Q20 11 20 15.500Q19.500 22.500 12 22.500Q4.500 22.500 4 15.500Q4 11 12 1.500Z
f w M12 19.500L7.600 15.200Q6.800 12 9.500 11.800Q11.300 11.800 12 13.400Q12.700 11.800 14.500 11.800Q17.200 12 16.400 15.200Z`,
  // a half-closed eye: a gentle upper lid, a deep lower lid, only the bottom of the circle showing
  // (the owner's design, 2 Dec 2026)
  peek: `s w M1.6 8.6Q12 3.4 22.4 8.6Q12 26 1.6 8.6Z
s.7 b2 M7 6.8A5 5.6 0 0 0 17 6.8Q12 5.4 7 6.8Z
f k M9.8 6.4A2.2 2.9 0 0 0 14.2 6.4Z
l1.1 M1.6 8.6Q12 3.4 22.4 8.6`,
};
// A skill's symbol as HTML, for the skill's entry in DATA.skills. Every place that shows one calls this.
function skillIconHTML(sk) {
  return sk && SKILL_ART[sk.id] ? skillPic(sk.id) : `<span class="skill-char">${esc(sk && !/^svg:/.test(sk.icon) ? sk.icon : "•")}</span>`;
}

// The signs typed in the game's words (data/ui_text.csv and the code), and the picture each one shows.
const INK_SIGNS = { "⚔": "--art-attack", "♥": "--art-health", "🏆": "--art-trophy", "🔒": "--art-lock", "💡": "--art-bulb", "📜": "--art-scroll", "☠": "--art-skull", "🛡": "--skill-protected", "★": "--art-star", "✓": "--art-check", "✦": "--art-card", "✧": "--skill-flash", "◆": "--art-chip-violet" };
const inkSign = name => `<i class="ico" style="background-image:var(${name})" aria-hidden="true"></i>`;
// Words that already are safe HTML (esc), with every typed sign swapped for its picture.
const inkText = html => html.replace(/([⚔♥☠★✓✦✧◆]|🏆|🔒|💡|📜|🛡)\uFE0F?/gu, (m, k) => inkSign(INK_SIGNS[k]));

const pieceArt = ([w, h, pen, recipe]) => drawArt(recipe, w, h, { pen, dusk: 0 });
const skillArt = id => pieceArt([24, 24, 0.8, SKILL_ART[id]]);
if (typeof document !== "undefined") {
  const put = (name, svg) => document.documentElement.style.setProperty(name, `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  for (const k in PIECES) put(`--art-${k}`, pieceArt(PIECES[k]));
  for (const id in SKILL_ART) put(`--skill-${id}`, skillArt(id));
}
