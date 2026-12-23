// The other boards a player can pick in Settings, in the same line art as Two Worlds (js/art-boards.js),
// which explains the two pictures each board needs: near (720 x 253, your side) and far (720 x 153, the
// other side). Unlike Two Worlds these don't follow the champions. The Shattered Battlefield does follow
// each deck's world: it cuts that world's land (WORLD_LANDS) into a floating island.

// A surface broken into flat pieces: a grid pulled out of shape, each square split in two. The same seed
// gives the same pieces every time.
function artFacets(w, h, cols, rows, seed, colors, pen = 0.5) {
  let s = seed;
  const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, dx = w / cols, dy = h / rows;
  const pt = Array.from({ length: rows + 1 }, (_, r) => Array.from({ length: cols + 1 }, (_, c) => [
    artNum(c === 0 ? 0 : c === cols ? w : (c + (rnd() - 0.5) * 0.75) * dx), artNum(r === 0 ? 0 : r === rows ? h : (r + (rnd() - 0.5) * 0.75) * dy)]));
  const out = [], piece = ps => out.push(`${pen ? "s" + pen : "f"} ${colors[Math.floor(rnd() * colors.length)]} M${ps.map(p => p.join(" ")).join("L")}Z`);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const [a, b, d, e] = [pt[r][c], pt[r][c + 1], pt[r + 1][c + 1], pt[r + 1][c]];
    if (rnd() < 0.5) { piece([a, b, d]); piece([a, d, e]); } else { piece([a, b, e]); piece([b, d, e]); }
  }
  return out.join("\n");
}
// A crack with light in it.
const artLightCrack = d => `l3.4 ${d}\ni1.5 #cfeaff ${d}`;
const artCandle = (x, y, h, s = 1) => artAt(x, y, s, `s cr b -6 ${-h} 12 ${h} 2
f w M-4 ${-h + 2}V-2H-1V${-h + 2}Z
l.7 M0 ${-h}V${-h - 5}
s o1 M0 ${-h - 22}Q8 ${-h - 10} 0 ${-h - 4}Q-8 ${-h - 10} 0 ${-h - 22}Z
f y1 M0 ${-h - 15}Q4 ${-h - 9} 0 ${-h - 6}Q-4 ${-h - 9} 0 ${-h - 15}Z`);
const artPeak = (x, y, s) => artAt(x, y, s, `s #d8c08a M-34 0L-6 -44L2 -36L10 -48L38 0Z
f #f6ecd0 M-6 -44L2 -36L10 -48L16 -34L8 -28L2 -32L-6 -26L-13 -33Z
l.6 M-6 -44L-14 -20M10 -48L16 -22M2 -36L0 -22`);
const artInkTree = (x, y, s) => artAt(x, y, s, `l M0 0V-9
s #8fae6a M0 -30Q12 -22 9 -14Q6 -7 0 -8Q-6 -7 -9 -14Q-12 -22 0 -30Z
l.6 M3 -24Q6 -18 4 -13`);
const artRoad = (pts, c = "r2") => pts.map(([x, y, a]) => `{ ~${x},${y},${a}\ni1.1 ${c} M-5 0H5\n}`).join("\n");

const SKIN_LANDS = {
  // slabs of night crystal, light leaking up through the cracks, and clusters growing in the corners
  crystal: {
    look: { pen: 0.62, dusk: 0.16 },
    near: `# #1b2454
${artFacets(720, 253, 9, 4, 41, ["#1c2556", "#222d66", "#293678", "#1f2a60", "#253170"])}
${artLightCrack("M0 96L46 104L88 90L140 112L196 104")}
${artLightCrack("M720 70L668 84L640 74L592 96L540 88")}
${artLightCrack("M250 253L262 226L250 206L276 184")}
${artShard(26, 256, 1.5, "t2", "t1", -16)}
${artShard(110, 258, 1.35, "v1", "#e6dbff", 14)}
${artShard(66, 256, 2.3, "b2", "b1", -4)}
${artShard(610, 258, 1.3, "p1", "#ffdbe8", -14)}
${artShard(696, 256, 1.6, "t2", "t1", 15)}
${artShard(652, 256, 2.2, "v1", "#e6dbff", 4)}`,
    far: `# #1b2454
${artFacets(720, 153, 9, 3, 77, ["#1c2556", "#222d66", "#293678", "#1f2a60"])}
${artLightCrack("M560 0L574 26L556 48L590 66")}
${artLightCrack("M0 92L52 84L96 100L150 90")}
${artShard(616, -4, 1.1, "v1", "#e6dbff", 184)}
${artShard(690, -4, 1.2, "t2", "t1", 172)}
${artShard(652, -6, 1.6, "b2", "b1", 178)}`,
  },
  // a window of jewel glass, broken and put back together with thick lead
  glass: {
    look: { pen: 0.62, dusk: 0.5 },
    near: `# v3
${artFacets(720, 253, 11, 4, 1213, ["v2", "b3", "t3", "v3", "b4", "p2", "v2", "b3", "r3", "g3"], 1.5)}
${artAt(76, 188, 1.55, `s1 y2 o 0 0 34
s1 v1 M0 -30L12 -10L9 14L0 30L-9 14L-12 -10Z
f #e6dbff M0 -28L-10 -9L0 -4Z
l.9 M-12 -10L0 -4L12 -10M0 -4V30`)}
${artAt(644, 188, 1.55, `s1 t2 o 0 0 34
s1 p1 M0 -30L12 -10L9 14L0 30L-9 14L-12 -10Z
f #ffdbe8 M0 -28L-10 -9L0 -4Z
l.9 M-12 -10L0 -4L12 -10M0 -4V30`)}`,
    far: `# v3
${artFacets(720, 153, 11, 3, 5077, ["v2", "b3", "t3", "v3", "b4", "p2", "v2", "g3"], 1.5)}
${artAt(646, 34, 0.86, `s1.2 o1 o 0 0 34
s1.2 b2 M0 -30L12 -10L9 14L0 30L-9 14L-12 -10Z
f b1 M0 -28L-10 -9L0 -4Z
l M-12 -10L0 -4L12 -10M0 -4V30`)}`,
  },
  // a stone floor with a ring of light, candles, and a shard on its stand
  altar: {
    look: { pen: 0.62, dusk: 0.22 },
    near: `# #3a3560
${artFacets(720, 253, 10, 4, 919, ["#3a3560", "#433d6c", "#35305a", "#4a4476"], 0.7)}
i1.6 v1 o 360 104 214 86
i.9 v1 o 360 104 196 76
${artRow([...Array(16).keys()], i => { const a = i * Math.PI / 8, P = k => `${artNum(360 + Math.cos(a) * 214 * k)} ${artNum(104 + Math.sin(a) * 86 * k)}`; return `i1.2 #e6dbff M${P(0.93)}L${P(0.985)}`; })}
${artCandle(28, 250, 46)}
${artCandle(54, 252, 30)}
${artCandle(120, 252, 38)}
${artAt(88, 252, 1.1, `s s3 M-26 0L-20 -14H20L26 0Z
s s2 M-14 -14L-10 -52H10L14 -14Z
s s3 M-20 -52H20V-62H-20Z
s v1 M0 -112L13 -94L9 -70L0 -62L-9 -70L-13 -94Z
f #e6dbff M0 -110L-11 -93L0 -87Z
l.7 M-13 -94L0 -87L13 -94M0 -87V-62`)}
${artCandle(690, 250, 44)}
${artCandle(664, 252, 28)}
${artAt(622, 252, 1.15, `s s3 M-32 0L-26 -10H26L32 0Z
s s2 b -22 -44 44 34 2
s cr M-20 -44Q-10 -56 0 -48Q10 -56 20 -44V-36Q10 -46 0 -40Q-10 -46 -20 -36Z
l.7 M0 -48V-40`)}`,
    far: `# #2c2850
${artFacets(720, 153, 10, 3, 311, ["#2c2850", "#343060", "#282448"], 0.7)}
${artRow([540, 700], x => `s s4 b ${x - 9} -6 18 78 2\ns s3 b ${x - 14} 66 28 9 2`)}
s b5 M568 66V22Q568 -14 620 -14Q672 -14 672 22V66Z
f y1 o 640 22 13
f w o 592 14 1.6
f w o 604 42 1.4
l1.2 M620 -14V66M568 30H672`,
  },
  // an old map by candlelight: hills, woods, a river, and the road to the enemy
  warmap: {
    look: { pen: 0.55, dusk: 0.07 },
    near: `# #e8d7ab
f #dfca97 M0 40Q160 10 330 46T720 30V120Q560 150 380 116T0 134Z
f #d8c08a M0 190Q180 166 360 190T720 178V253H0Z
${artRoad([[176, 214, -24], [200, 203, -24], [224, 190, -30], [246, 176, -34], [268, 160, -36], [290, 144, -34], [314, 130, -28], [338, 118, -26], [362, 104, -34], [384, 86, -44], [402, 66, -52], [416, 44, -60], [426, 20, -70]])}
${artInkTree(150, 250, 1)}
${artInkTree(168, 252, 0.8)}
${artInkTree(132, 254, 0.8)}
${artAt(66, 196, 1, `s #f3e6c4 o 0 0 46
l.7 o 0 0 38
s r2 M0 -44L9 -9L0 0L-9 -9Z
s w M44 0L9 9L0 0L9 -9ZM0 44L-9 9L0 0L9 9ZM-44 0L-9 -9L0 0L-9 9Z
s y2 M26 -26L10 -4L4 -10ZM26 26L4 10L10 4ZM-26 26L-10 4L-4 10ZM-26 -26L-4 -10L-10 -4Z
s.8 k o 0 0 3.5`)}
${artAt(648, 250, 1.25, `s s2 M-40 0V-34H-34V-40H-28V-34H-22V-40H-16V-34H16V-40H22V-34H28V-40H34V-34H40V0Z
s s1 M-16 0V-54H-11V-60H-5V-54H5V-60H11V-54H16V0Z
s d3 M-7 0V-18Q0 -27 7 -18V0Z
l M0 -60V-82
s r2 M0 -82L22 -75L0 -67Z
l.6 M-34 -22H-26M24 -14H32M-12 -38H-6M6 -30H12`)}
${artPeak(560, 252, 0.8)}
${artInkTree(716, 252, 1)}`,
    far: `# #e8d7ab
f #dfca97 M0 60Q180 30 360 62T720 44V153H0Z
s #9cc7d0 M-10 118Q90 96 170 116T360 112T560 124T730 108V128Q640 142 560 142T360 130T170 134T-10 136Z
${artPeak(590, 66, 0.9)}
${artPeak(690, 64, 0.85)}
${artPeak(642, 68, 1.15)}
${artAt(556, 40, 0.55, `s r2 M-26 20L0 -22L26 20Z
s k M-7 20L0 2L7 20Z
l M0 -22V-36
s y2 M0 -36L16 -31L0 -26Z`)}
${artInkTree(36, 60, 0.9)}
${artInkTree(56, 62, 0.7)}`,
  },
};
const skinLandsMade = new Map();
// One half of the table on board skin, as a CSS background (your side is near).
function skinLand(skin, world, near) {
  if (skin === "battlefield") return boardLand(null, world, near, { pen: 0.62, dusk: 0.24 });
  const land = SKIN_LANDS[skin], key = `${skin} ${near}`;
  if (!skinLandsMade.has(key)) skinLandsMade.set(key, `url("data:image/svg+xml,${encodeURIComponent(drawArt(land[near ? "near" : "far"], 720, near ? 253 : 153, land.look))}")`);
  return skinLandsMade.get(key);
}
