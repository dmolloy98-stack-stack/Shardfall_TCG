// The champions as whole little figures, for every screen where they stand somewhere: the end of a
// match, the campaign map, the deck tiles and the menu. Each is drawn in a mood:
//   idle   standing ready        win   celebrating, each in its own way        lose   how it takes a loss
// 120 wide, 142 high, feet at the bottom. The recipe language is in js/art-kit.js; who each champion is
// is in docs/world.md (IP Man bows whether he wins or loses; The Simplistic says everything is fine).
//   lift   the winning face again, holding a piece of the big shard (js/moments.js)
//   figureHTML("ip_man", "win")   the picture's HTML

// Two eyes and a mouth in each mood.
const figFace = (x, y, g, m) => ({
  idle: artFace(x, y, g),
  win: `l1 M${x - g - 3} ${y + 1.5}q3 -5 6 0M${x + g - 3} ${y + 1.5}q3 -5 6 0
s.7 r3 M${x - 5.5} ${y + 5.5}Q${x} ${y + 7.5} ${x + 5.5} ${y + 5.5}Q${x + 5} ${y + 13} ${x} ${y + 13}Q${x - 5} ${y + 13} ${x - 5.5} ${y + 5.5}Z`,
  lose: `l1 M${x - g - 3} ${y - 0.5}q3 3.6 6 0M${x + g - 3} ${y - 0.5}q3 3.6 6 0
l.8 M${x - 4} ${y + 9.5}q4 -3.6 8 0`,
}[m]);
// Both arms from the shoulders: at the sides, up in the air, or hanging. `held` is drawn in the right hand.
const figArms = (m, { dx = 17, y = 70, w = 7.5, c, skin, r = 5, box, held = "" }) => {
  const [j, h] = { idle: [[-9, 13], [-6, 27]], win: [[-15, -7], [-12, -30]], lose: [[-6, 16], [-3, 33]] }[m];
  return [-1, 1].map(s => {
    const X = ([a, b]) => `${artNum(60 + s * dx - s * a)} ${y + b}`, [hx, hy] = X(h).split(" ").map(Number);
    return `{ @${60 + s * dx},${y} sw${m === "win" ? s * 9 : s * 2}
t${w} ${c} M${60 + s * dx} ${y}L${X(j)}L${X(h)}
${s > 0 && held ? `{ ~${hx},${hy}\n${held}\n}\n` : ""}${box ? `s ${skin} b ${artNum(hx - r)} ${hy - r} ${2 * r} ${2 * r} 1.5` : `s ${skin} o ${hx} ${hy} ${r} ${r}`}
}`;
  }).join("\n");
};
const figTear = (x, y) => `{ dr0,9\nf t2 M${x} ${y}q4 6 0 8q-4 -2 0 -8Z\n}`;

// The piece of the big shard a champion holds up when it claims it: its tip at the top, the hand at 0,0.
const figPrize = (x = 0, y = 0, s = 1.15) => `{ ~${x},${y},0,${s} bo-3
s v1 M-7 2L-12 -25L-3 -47L9 -33L8 2L0 8Z
f #f3c6ff M-3 -47L-12 -25L-1 -22Z
f #6c9cff M9 -33L-1 -22L0 8L8 2Z
f #4fdcae M-7 2L-9.500 -11L-0.500 -6L0 8Z
l.7 M-12 -25L-1 -22L9 -33M-3 -47L-1 -22L0 8
i.8 w M-8.500 -26L-5.500 -36
}`;
// The Simplistic's win: a turnip on one hip and a big thumbs up. Everything is fine.
const figThumbUp = `{ @43,72 sw1.5
${artTurnip(25, 86, 0.8)}
t7.5 g3 M43 70L30 82L34 97
s h1 M27 91Q27 88 31 88L36 90Q39 93 37 97Q34 101 30 99Q26 96 27 91Z
}
{ @77,72 sw6
t7.5 g3 M77 70L92 86L101 74
s cr M96 72L105 78L107.500 73L98.500 67Z
{ ~103,62,6,1.25
s h1 M-6 -3Q-6.500 -8 -4.500 -12Q-4.500 -17.500 -1 -17.500Q3 -17.500 2.500 -12L2 -5Z
s h1 M-7 -5H5Q8.500 -5 8.500 -2V4Q8.500 8 5 8H-4Q-8 8 -8 4V-3.500Q-8 -5 -7 -5Z
l.6 M1 -0.800H8M1 2.400H8M1.500 5.400H7.500
}
}`;

// Soul Shepard's win: eyes that glow and far too many teeth. A false trail on purpose (the owner, 23 Dec
// 2026): it helps people blame the Undead, who are victims (the clue log in docs/world.md).
const figWicked = `s.6 k M49.500 41.500Q55 42.500 58.300 46.500Q54.500 50 51.500 48Q49.300 46 49.500 41.500Z
s.6 k M70.500 41.500Q65 42.500 61.700 46.500Q65.500 50 68.500 48Q70.700 46 70.500 41.500Z
f t1 o 54 46.300 1.7 1.5
f t1 o 66 46.300 1.7 1.5
l1.3 M49 37.500L57.500 42M71 37.500L62.500 42
s.8 w M50.500 53Q60 58.500 69.500 53Q68 63.500 60 64Q52 63.500 50.500 53Z
l.6 M51.500 56.500L54 59.500L56 57.500L58 60.500L60 58.500L62 60.500L64 57.500L66 59.500L68.500 56.500`;

const FIGURES = {
  the_simplistic: (m, lift) => `s r2 M32 116Q24 76 46 62H74Q96 76 88 116Q60 125 32 116Z
f r3 M38 117Q32 84 46 70L50 119Z
s d3 o 49 121 8 4.5
s d3 o 71 121 8 4.5
s g2 M38 112Q38 72 52 62H68Q82 72 82 112Q60 118 38 112Z
s.8 y2 M53 88H67V101H53Z
l.6 M51 91l4 1M63 86l-1 4M67 98l3 1M57 103l1 -4
${m === "win" && !lift ? figThumbUp : figArms(m, { c: "g3", skin: "h1", held: lift ? figPrize() : "" })}
s cr M43 65Q60 76 77 65L80 74Q60 86 40 74Z
{ @60,64 sw${m === "lose" ? 3 : 1.5}
s d1 M39 42Q38 16 60 16Q82 16 81 42Q81 54 75 57H45Q39 54 39 42Z
s h1 M43 42Q43 24 60 24Q77 24 77 42Q77 60 60 62Q43 60 43 42Z
f d1 M43 38Q46 27 60 26Q74 27 77 38Q69 31 60 32Q51 31 43 38Z
${m === "lose" ? `${artFace(60, 43, 6.5, "none")}\nl.8 M54 51q3 3 6 0q3 -3 6 0\n${figTear(76, 26)}` : figFace(60, 43, 6.5, m)}
f r1 o 49.5 49 3 2
f r1 o 70.5 49 3 2
${m === "lose" ? "{ ~12,-9,16" : "{"}
s y2 M42 27L39 9L50 17L60 3L70 17L81 9L78 27Q60 19 42 27Z
f y1 M45 22L43 14L49 18Z
s.7 g1 M60 5Q51 1 52 -8Q58 -6 60 0Q62 -6 68 -8Q69 1 60 5Z
}
}`,

  the_man_ape: (m, lift) => `t13 o2 M47 102L43 115
t13 o2 M73 102L77 115
s h1 o 40 121 10 5
s h1 o 80 121 10 5
${m === "idle" ? "" : figArms(m, { dx: 27, y: 68, w: 14, c: "o2", skin: "h1", r: 9, held: lift ? figPrize(0, -4) : "" })}
s o2 M27 98Q22 62 44 54H76Q98 62 93 98Q60 118 27 98Z
s h1 M42 98Q35 68 56 65Q60 68 64 65Q85 68 78 98Q60 108 42 98Z
l.8 M60 70V98M49 84Q54 88 60 84Q66 88 71 84
s y2 M31 64L43 57L86 93L78 101Z
{ ~50,69,40,0.36
s y1 M-20 -8Q-14 8 4 8Q18 7 24 -8L20 -11Q12 -2 2 -2Q-10 -2 -15 -12Z
}
{ ~64,81,40,0.36
s y1 M-20 -8Q-14 8 4 8Q18 7 24 -8L20 -11Q12 -2 2 -2Q-10 -2 -15 -12Z
}
${m === "idle" ? `{ @32,66 st4,0,0
t14 o2 M33 68Q14 84 38 92
s h1 o 41 91 9 8.5
}
{ @88,66 st-4,0,0
t14 o2 M87 68Q106 84 82 92
s h1 o 79 91 9 8.5
}` : ""}
{ ~0,${m === "lose" ? 5 : 0} @60,58 sw${m === "win" ? 4 : 1}
s o2 o 34 38 8 9
s o2 o 86 38 8 9
f h2 o 33 38 4 5
f h2 o 87 38 4 5
s o2 M35 44Q31 18 50 14L54 7L60 12L66 6L70 12L77 9L79 16Q91 24 85 46Q84 62 60 65Q37 62 35 44Z
s h1 M60 28Q47 20 43 31Q41 39 47 44Q46 53 52 55H68Q74 53 73 44Q79 39 77 31Q73 20 60 28Z
f h2 M58 33H62L64 43Q60 46 56 43Z
i2.2 r3 ${m === "lose" ? "M46 34L55 30M74 34L65 30" : "M46 29L56 33M74 29L64 33"}
${m === "win" ? "l1 M47.5 39q3.5 -4.5 7 0M65.5 39q3.5 -4.5 7 0" : m === "lose" ? "l1 M47.5 38q3.5 3 7 0M65.5 38q3.5 3 7 0" : "{ @60,38 bl\nf k o 51 38 1.9 2.5\nf k o 69 38 1.9 2.5\n}"}
s r3 M41 46Q50 50 54 49Q60 46 66 49Q70 50 79 46Q79 60 72 68L68 63L65 73L60 67L55 73L52 63L48 68Q41 60 41 46Z
${m === "win" ? "s.8 r4 M49 52Q60 48 71 52Q70 63 60 63Q50 63 49 52Z\ns.6 w M50.5 52.500Q60 49.5 69.5 52.500L69 56Q60 53 51 56Z" : m === "lose" ? "l1 M53 58Q60 52 67 58" : "s.7 w M51 52Q60 57 69 52Q68 59.5 60 59.500Q52 59.5 51 52Z"}
s g2 M38 30Q60 16 82 30L81 22Q60 8 39 22Z
s.7 t2 M60 11l5.5 7l-5.5 7l-5.5 -7Z
${m === "lose" ? "{ ~60,8,0,0.9\ns y2 M-14 6Q-8 -8 0 -10Q8 -8 14 6L8 3L4 9L0 2L-5 9L-8 3Z\ns.7 d3 b -2 -15 4 6 1\n}" : ""}
}`,

  ip_man: (m, lift) => `s k o 49 122 9 4.5
s k o 71 122 9 4.5
{ @60,120 sw${m === "idle" || lift ? 1 : 0.6}
s b4 M33 119Q35 76 48 64H72Q85 76 87 119Q60 126 33 119Z
f b3 M39 119Q39 80 50 69L54 73Q46 92 48 122Z
l.8 M60 70V122M60 80Q68 76 74 69
s.6 y2 o 60 106 1.8 1.8
s.6 y2 o 60 115 1.8 1.8
${m === "idle" || lift ? `${lift ? figPrize(105, 46, 1) : ""}
t10 b4 M43 74Q30 90 46 98
{ @78,74 st10,-4,-8 bo-2
t10 b4 M77 74L92 84L101 72
s w M96 73L105 78L108 71L99 66Z
s h2 M100 66Q98 54 104 52Q112 54 110 66Q106 72 100 66Z
l.6 M103 60V54M107 60V55
}` : `t10 b4 M43 74Q34 94 51 94
t10 b4 M77 74Q86 94 69 94
s w M46 88L54 90L52 100L44 98ZM74 88L66 90L68 100L76 98Z
s h2 M52 90Q54 84 61 85Q68 86 67 94Q66 102 59 102Q51 101 52 90Z
s h2 M57 84Q60 80 63 83L68 95Q69 102 62 103Q58 102 58 97Z`}
{ ~0,${m === "lose" ? 9 : m === "win" ? 4 : 0} @60,62 sw1
s h2 M54 52V63Q60 68 66 63V52Z
s w M49 62L60 73L71 62L68 56L60 64L52 56Z
s h2 M45 40Q44 22 60 22Q76 22 75 40Q74 58 60 62Q46 58 45 40Z
s k M44 39Q39 16 60 14Q81 16 76 39Q74 31 70 29Q60 31 50 29Q46 31 44 39Z
s s2 M44 38Q42 31 46 27L49 32ZM76 38Q78 31 74 27L71 32Z
s k o 60 12 7 5.5
i1 r2 M54 16Q60 19 66 16
l1 M49 42q4 3.5 8 0M63 42q4 3.5 8 0
l1.1 M48 36Q53 33 57 35.500M72 36Q67 33 63 35.5
l.6 M60 43L58 48H61
l.8 ${m === "lose" ? "M56 55.500Q60 54 64 55.5" : "M55 54.500Q60 57.5 65 54.5"}
i.9 k M58 51.500Q53 51 51 58M62 51.500Q67 51 69 58
${m === "lose" ? "s.6 w M66 45L74 41L75 45L67 49Z\nl.5 M69 44l1.5 3" : ""}
}
}
${m === "win" ? `{ dr-10,20
s.6 p1 M20 40q6 -5 10 1q-3 5 -10 -1Z
s.6 w M96 30q6 -5 10 1q-3 5 -10 -1Z
s.6 p1 M100 60q6 -5 10 1q-3 5 -10 -1Z
s.6 w M12 72q6 -5 10 1q-3 5 -10 -1Z
}` : ""}`,

  boss_level: (m, lift) => `s s4 M40 102H54V118H40ZM66 102H80V118H66Z
s s3 M34 115H56V124H34ZM64 115H86V124H64Z
s r3 M27 112L30 62H90L93 112L82 105L71 112L60 105L49 112L38 105Z
s s4 M51 48H69V64H51Z
s v2 M34 60H86V74H80V96H72V106H48V96H40V74H34Z
f v1 M37 63H50V73H43V92H40.500V74H37Z
s k M48 74H72V90H66V96H54V90H48Z
${m === "lose" ? "f s4 M51 78H55V86H51ZM58 78H62V86H58ZM65 78H69V86H65Z" : "{ @60,84 pu\nf p2 M51 78H55V86H51Z\nf y2 M58 78H62V86H58Z\nf t2 M65 78H69V86H65Z\n}"}
${figArms(m, { dx: 30, y: 68, w: 10, c: "s4", skin: "s3", r: 8, box: true, held: lift ? figPrize(0, -4) : "" })}
s y2 M20 56H42V74H34V80H18V64H20Z
f y1 M23 59H33V63H21V67H23Z
s y2 M100 56H78V74H86V80H102V64H100Z
f y1 M97 59H87V63H99V67H97Z
{ ~0,${m === "lose" ? 4 : 0} @60,54 sw${m === "win" ? 3 : 1}
s s3 M37 22H43V15H77V22H83V46H77V53H43V46H37Z
f s2 M40 25H46V18H60V22H51V29H46V44H40Z
s k M43 26H77V41H71V47H49V41H43Z
${m === "win" ? "f t1 M45.5 35V32H48.500V29H54.500V32H57.500V35H54.500V32H48.500V35ZM74.5 35V32H71.500V29H65.500V32H62.500V35H65.500V32H71.500V35Z\nf p2 M51 38H69V41H66V44.500H54V41H51Z" : m === "lose" ? "f r2 M47 29H50V31.500H53V29H56V31.500H53.500V34H56V37H53V34.500H50V37H47V34H49.500V31.500H47ZM64 29H67V31.500H70V29H73V31.500H70.500V34H73V37H70V34.500H67V37H64V34H66.500V31.500H64Z\nf r2 M53 41H67V43.500H53Z" : "{ @60,32 bl\nf t1 M46 29H57V33H54V37H50V33H46ZM74 29H63V33H66V37H70V33H74Z\n}\nf p2 M52 41H55V42.500H66V41H69V38.500H72V42H69V44.500H52V42.500H50V39H52Z"}
${m === "lose" ? "{ ~14,-8,14" : "{"}
s y2 M40 17V9H45V13H50V7H55V12H57V3H63V12H65V7H70V13H75V9H80V17Z
f y1 M43 15V12H45V15ZM58.5 13V6H60.500V13Z
}
}
s k M30 -12H90V-3H30Z
${m === "win" ? "f g2 M33 -9H87V-6H33Z\nf g1 M33 -9H87V-8H33Z" : m === "lose" ? "f r2 M33 -9H37V-6H33Z" : "f r2 M33 -9H87V-6H33Z\nf r1 M33 -9H87V-8H33Z"}
${m === "win" ? "{ dr0,-14\ns.6 t2 M10 34h7v7h-7ZM104 26h7v7h-7Z\ns.6 p2 M18 12h6v6h-6ZM98 6h6v6h-6Z\n}" : m === "lose" ? "{ dr0,10\ns.6 s2 M24 90h6v6h-6ZM92 94h6v6h-6Z\n}" : ""}`,

  soul_shepard: (m, lift) => `${m === "lose" || lift ? "" : `s d2 M97 124L100 40Q100 24 90 23Q80 23 81 33Q83 39 88 37Q87 33 89 31Q94 30 94 40L91 124Z
l.6 M95 60l4 -1.500M94 74l4 -1.5`}
s v4 M30 121Q33 78 48 64H72Q87 78 90 121Q60 129 30 121Z
f v3 M36 121Q38 84 50 70Q52 96 48 124Z
l.8 M60 88Q57 106 60 124M74 92Q80 108 80 122
s s4 M39 72Q60 87 81 72L87 84Q60 101 33 84Z
${m === "lose" ? `t9 v4 M42 82Q36 98 54 102
t9 v4 M78 82Q84 98 66 102
s s1 M52 98Q60 93 68 98Q70 105 60 106Q50 105 52 98Z
l.6 M60 96V105` : `${lift ? `{ @79,80 sw3\nt9 v4 M79 80Q100 88 105 66\ns s1 o 105.500 62 6.500 6\n${figPrize(106, 57)}\n}` : "t9 v4 M79 80Q92 86 93 72\ns s1 o 94 70 6 5.5"}
{ @41,80 sw${m === "win" ? 8 : 5}
t9 v4 ${m === "win" ? "M41 80Q22 74 24 50" : "M41 80Q26 80 27 61"}
{ ~${m === "win" ? "24,44" : "27,59"}
s s1 o 0 2 6 5.5
l.8 M0 6V12
s.8 y2 M-9 12H9V17H-9Z
s t1 M-8 17H8L11 34H-11Z
f w o 0 26 4.5 6
s.8 y2 M-12 34H12V39H-12Z
}
}`}
{ ~0,${m === "lose" ? 7 : 0} @60,62 sw1
f k M46 44Q45 25 60 24Q75 25 74 44Q74 65 60 68Q46 65 46 44Z
s s1 M48.5 44Q48.5 31 60 30Q71.5 31 71.5 44Q71.5 57 66 63Q60 67 54 63Q48.5 57 48.5 44Z
f s2 M71.5 44Q71.5 57 66 63Q63 65 60 65Q67 56 65 33Q71 37 71.5 44Z
${m === "win" ? figWicked : "l1 M50.5 46q3.5 3.5 7 0M62.5 46q3.5 3.5 7 0\nl.9 M50 41L57 38.500M70 41L63 38.5\nl.8 M55.5 58.500Q60 56 64.5 58.5"}
${m === "lose" ? figTear(54, 50) : ""}
s d1 M47 36Q36 22 28 29Q20 37 26 48Q33 55 39 48Q42 42 36 40Q32 41 34 45Q28 44 30 38Q35 33 41 40Q44 43 46 48Z
s d1 M73 36Q84 22 92 29Q100 37 94 48Q87 55 81 48Q78 42 84 40Q88 41 86 45Q92 44 90 38Q85 33 79 40Q76 43 74 48Z
}
${artSoul(16, m === "win" ? 92 : 108, 0.6, `s.8 y2 M-18 -9Q0 -16 18 -9Q0 -3 -18 -9Z\ns.8 y2 M-8 -10Q-7 -19 0 -19Q7 -19 8 -10Z`, "t1", m === "win" ? "bo-9" : "bo-3")}
${artSoul(106, m === "win" ? 98 : 110, 0.56, `s.8 t2 o -12 -6 4 4\ns.8 t2 o 12 -6 4 4`, "t1", m === "win" ? "bo-11" : "bo-3")}`,

  // Cairn hardly moves: its eyes brighten when it wins and close when it loses. The same drawing as its card.
  cairn: (m, lift) => `{ ~18,0,0,0.71 @60,170 sw1\n${screeCairn(m, lift)}\n}`,

  // A deck with no champion is led by a Shardkeeper: the player.
  shardkeeper: (m, lift) => `s d4 o 49 122 9 4.5
s d4 o 71 122 9 4.5
s b3 M31 119Q33 76 47 62H73Q87 76 89 119Q60 127 31 119Z
f b4 M37 119Q38 82 50 69L52 122Z
l.8 M60 74V123
s y2 M44 66Q60 76 76 66L79 75Q60 86 41 75Z
s.8 v1 M60 74L66 81L60 90L54 81Z
${figArms(m, { c: "b3", skin: "h1", held: lift ? figPrize() : m === "win" ? "{ ~0,-15,0,0.8\ns v1 M0 -20L9 -7L7 11L0 19L-8 10L-9 -8Z\nf #e6dbff M0 -18L-7.5 -7.500L0.5 -3Z\nl.5 M-9 -8L0.5 -3L9 -7M0.5 -3L0 19\n}" : "" })}
{ ~0,${m === "lose" ? 5 : 0} @60,62 sw1.5
s b3 M37 46Q33 12 60 10Q87 12 83 46Q82 62 60 66Q38 62 37 46Z
f b4 M40 50Q36 24 52 15Q42 34 46 60Z
s k M44 44Q43 24 60 23Q77 24 76 44Q75 58 60 61Q45 58 44 44Z
s h1 M47 46Q46 30 60 29Q74 30 73 46Q72 57 60 59Q48 57 47 46Z
${figFace(60, 43, 6, m)}
}`,
};

const figuresMade = new Map();
// A character with no figure of its own (a villager on a trail) stands as it does on its card.
const cardFigure = id => (LINE_ART[id] || "").split(FIGURE_MARK)[1];
const figureId = id => (FIGURES[id] || cardFigure(id) ? id : "shardkeeper");
const figureRecipe = (id, mood) => FIGURES[id] || !cardFigure(id) ? championFigure(id, mood) : artAt(0, 25, 1, cardFigure(id));
const championFigure = (id, mood) => FIGURES[figureId(id)](mood === "lift" ? "win" : mood, mood === "lift");
function figureHTML(id, mood = "idle") {
  const key = figureId(id) + " " + mood;
  if (!figuresMade.has(key)) figuresMade.set(key, drawArt(`{ ~0,14\n${figureRecipe(id, mood)}\n}`, 120, 142).replace('class="la"', 'class="la figure"').replace("xMidYMid slice", "xMidYMax meet"));
  return figuresMade.get(key);
}
