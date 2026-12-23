// The pieces of the table, drawn like the cards (js/art-kit.js): the crystals for health, mana and
// the turn, the big shard, and the small pictures the style sheet lays on card backs, the piles,
// the +1 coin and the numbers on a card (the owner's pick, 23 Dec 2026).

// ---------------------------------------------------------------------------
// The crystal. One drawing (#crystal in index.html) serves every crystal; css/style.css ("crystals")
// gives each its colour with --c. Its outline is kept here for the opening story's windows (js/intro.js).
// ---------------------------------------------------------------------------
const CRYSTAL = "M20 1 L36 14 L32 38 L20 47 L8 38 L4 14 Z";
const CRYSTAL_FACETS = "M4 14 L20 20 L36 14 M20 20 L20 47 M8 38 L20 20 L32 38";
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
const PIECES = {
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
};
const pieceArt = ([w, h, pen, recipe]) => drawArt(recipe, w, h, { pen, dusk: 0 });
if (typeof document !== "undefined") for (const [k, v] of Object.entries(PIECES)) document.documentElement.style.setProperty(`--art-${k}`, `url("data:image/svg+xml,${encodeURIComponent(pieceArt(v))}")`);
