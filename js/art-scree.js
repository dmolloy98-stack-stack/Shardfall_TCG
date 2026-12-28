// Line art for the Scree (Unbound): the swarm that chewed its way between the worlds. The recipe language
// is in js/art-kit.js. The owner's look (27 Dec 2026): sickly pale green, no eyes, ring mouths and tentacles
// under cracked bone shells, a raw red spot where each one tore away. Only Cairn can see, and only Cairn
// keeps its mouth shut.

// The colours no other world has, so the Scree never quite belong.
const SCREE = { pale: "#dbe8c8", mid: "#b3cfa4", dark: "#7fa48a", deep: "#4d7268", raw: "#c4566b", rawLight: "#e78c94", bone: "#f1ecd2", boneDark: "#cfc59f", glow: "#9df2c6", glowDark: "#4fae8f" };

// The parts every Scree is made of. Each returns recipe lines.
const screeParts = (() => {
  const { pale: L, mid: M, dark: D, deep: DD, raw: RAW, rawLight: RAWL, bone: BONE, boneDark: BONED, glow: GLOW, glowDark: GLOWD } = SCREE;
  const r = n => +n.toFixed(1);
  // A smooth line through the points P, n steps between each two.
  const curve = (P, n = 5) => {
    const out = [], at = i => P[Math.max(0, Math.min(P.length - 1, i))];
    for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) {
      const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
    }
    return [...out, P[P.length - 1]];
  };
  // A tentacle along P, w0 wide at the start and w1 at the tip. o.suck / o.ring: a sucker or a crease every
  // so many steps; o.side picks the edge they are on; o.pen the outline.
  const ten = (P, w0, w1, col = M, o = {}) => {
    const c = curve(P), N = c.length - 1, side = o.side || 1, A = [], B = [];
    const normal = i => { const a = c[Math.max(0, i - 1)], b = c[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    const half = i => (w0 + (w1 - w0) * i / N) / 2;
    const off = (i, k) => { const n = normal(i), w = half(i) * k; return `${r(c[i][0] + n[0] * w)} ${r(c[i][1] + n[1] * w)}`; };
    for (let i = 0; i <= N; i++) { A.push(off(i, 1)); B.unshift(off(i, -1)); }
    let out = `s${o.pen || 0.85} ${col} M${A.join("L")}L${B.join("L")}Z`;
    for (let i = 2; o.suck && i < N * 0.85; i += Math.ceil(o.suck * 0.56)) out += `\ns.4 ${RAWL} o ${off(i, -0.35 * side)} ${r(half(i) * 0.36)}`;
    for (let i = 3; o.ring && i < N * 0.9; i += Math.ceil(o.ring * 0.56)) out += `\nl.45 M${off(i, 0.9)}L${off(i, -0.1)}`;
    return out;
  };
  // The ring mouth: raw gums, a dark hole and n teeth pointing in, len of the way to the middle.
  const ringMouth = (x, y, rx, ry, n, len = 0.55) => {
    const at = (a, k) => `${r(x + Math.cos(a) * rx * k)} ${r(y + Math.sin(a) * ry * k)}`, h = 2 * Math.PI / n * 0.4;
    const teeth = Array.from({ length: n }, (_, i) => { const a = 2 * Math.PI * i / n; return `M${at(a - h, 1.02)}L${at(a, len + (i % 2 ? 0.14 : 0))}L${at(a + h, 1.02)}Z`; });
    return `s ${RAW} o ${x} ${y} ${r(rx * 1.32)} ${r(ry * 1.3)}\nf k o ${x} ${y} ${rx} ${ry}\ns.4 ${BONE} ${teeth.join("")}`;
  };
  // The cracked bone shell, the soft body under it, and both together: a whole small Scree.
const crown=(x,y,s,t=0,o={})=>`{ ~${x},${y},${t},${s}
s1 ${BONE} M-26 5Q-32 -8 -42 -11Q-32 -17 -24 -15Q-28 -27 -36 -34Q-20 -32 -12 -22Q-11 -28 -14 -33L-8 -30L-5 -35L-1 -23Q8 -36 25 -41Q17 -30 19 -20Q28 -24 39 -23Q29 -13 27 5L22 13L18 1L12 6L7 -3L1 9L-5 -3L-11 5L-16 -1L-21 15Z
f ${BONED} M5 -29Q13 -38 25 -41Q17 -30 19 -20Q28 -24 39 -23Q29 -13 27 5L22 13L18 1L12 6L8 -2Q17 -12 5 -29Z
l.65 M-18 -14L-14 -5M2 -21L-1 -14L3 -9M14 -24L12 -12M21 -12L20 -4
s.6 ${RAW} M-14 -33L-8 -30L-5 -35L-2 -24L-8 -18L-12 -22Z
f ${RAWL} M-11 -30L-8 -28L-6 -30L-5 -24L-8 -21Z
}`;
const body=(x,y,s,t=0,o={})=>`{ ~${x},${y},${t},${s}
s ${o.c||L} M-23 -4Q-26 -16 -14 -20H14Q26 -16 23 -4Q24 16 13 22Q0 27 -13 22Q-24 16 -23 -4Z
f ${o.c2||M} M23 -4Q24 16 13 22Q0 27 -11 22Q12 18 16 -19Q26 -16 23 -4Z
${o.mouth??(ringMouth(0,8,13,9.5,13,.5)+'\nf #9df2c6 M-5 18q-1.6 6 0 9q2.4 0 2 -9Z')}
}`;
const tooth=(x,y,s,t=0,o={})=>`{ ~${x},${y},${t},${s} @0,8 sw2 st0,7,0
${body(0,8,1,0,o)}
${crown(0,-3,.92,0,o)}
}`;
const leg=(P,w=4.4)=>{const p=P.map(a=>a.join(' ')).join('L');const n=P.length-1,[a,b]=[P[n-1],P[n]];return`t${w} ${BONED} M${p}\ns.6 ${BONE} o ${P[1][0]} ${P[1][1]} ${r(w*.85)}`};
const mir=P=>P.map(([x,y])=>[120-x,y]);
const bg=(a,b,g)=>`# ${a}\nf ${b} o 60 46 52 41\nf ${g} M0 84Q30 76 62 83Q94 91 120 80V101H0Z\n// figure`;
const spike=(x,y,t,q,c=BONE)=>`{ ~${x},${y},${t},${q}\ns ${c} M-8 6Q-6 -10 1 -30Q7 -10 8 6Q0 10 -8 6Z\nf ${BONED} M1 -30Q7 -10 8 6Q5 8 2 8Q5 -8 1 -30Z\n}`;
const egg=(x,y,q)=>`s.65 #9df2c6 o ${x} ${y} ${q} ${r(q*1.12)}\nf #4fae8f o ${x} ${r(y+q*.25)} ${r(q*.5)} ${r(q*.55)}\nf #f0fff6 o ${r(x-q*.35)} ${r(y-q*.45)} ${r(q*.25)} ${r(q*.22)}`;
const finger=(P,w=3.4)=>ten(P,w,1,L,{pen:.6});
// Cairn A: tall and still, cradling a Milktooth; two calm eyes, mouth shut
const drip=(x,y,l,w=2.6)=>`s.5 #9df2c6 M${x-w/2} ${y}Q${x-w*.4} ${y+l*.6} ${x-w*.8} ${y+l*.8}Q${x} ${y+l+w} ${x+w*.8} ${y+l*.8}Q${x+w*.4} ${y+l*.6} ${x+w/2} ${y}Z`;
const bone=(x,y,t,q)=>`{ ~${x},${y},${t},${q}\ns ${BONE} M-20 -3.5Q-24 -10 -29 -6Q-32 -2 -28 0Q-32 3 -29 7Q-24 10 -20 3.5H20Q24 10 29 7Q32 3 28 0Q32 -2 29 -6Q24 -10 20 -3.5Z\nf ${BONED} M-20 3.5H20Q24 10 29 7Q31 4 28 1Q10 0 -20 1Z\n}`;
  return { r, curve, ten, ringMouth, crown, body, tooth, leg, mir, bg, spike, egg, finger, drip, bone };
})();

// Stones of a torn wall: [x, y, width, height] each.
const screeWall = list => list.map(([x, y, w, h]) => `s.8 s4 b ${x} ${y} ${w} ${h} 3`).join("\n");

let screeCairn;
{
  const { r, curve, ten, ringMouth, crown, body, tooth, leg, mir, bg, spike, egg, finger, drip, bone } = screeParts;
  const { pale: L, mid: M, dark: D, deep: DD, raw: RAW, rawLight: RAWL, bone: BONE, boneDark: BONED } = SCREE;
  // Cairn itself, for its card and its figure (js/art-figures.js): tall and still, a small one in its hands.
  // m is the mood (idle, win, lose); lift puts a piece of the big shard in its hands instead.
  screeCairn = (m, lift) => `${[[-62,50],[-40,58],[-20,63]].map(([t,l])=>[-1,1].map(q=>{const A=(t*q-90)*Math.PI/180;const X=60+Math.cos(A)*l,Y=84+Math.sin(A)*l,mx=60+Math.cos(A-.28*q)*l*.62,my=84+Math.sin(A-.28*q)*l*.62;return ten([[60+q*8,84],[mx,my],[X,Y]],8,1.5,BONED)}).join('\n')).join('\n')}
${ten([[44,96],[30,126],[20,150],[8,166]],15,4,DD,{suck:8,side:-1})}
${ten([[76,96],[90,126],[100,150],[112,166]],15,4,DD,{suck:8})}
${ten([[50,98],[40,130],[34,156],[24,174]],16,6,D,{suck:8,side:-1})}
${ten([[70,98],[80,130],[86,156],[96,174]],16,6,D,{suck:8})}
${ten([[60,100],[60,130],[58,156],[62,178]],22,9,M,{suck:8})}
s ${D} M42 84Q60 74 78 84Q84 104 74 124Q60 132 46 124Q36 104 42 84Z
f ${DD} M78 84Q84 104 74 124Q66 128 60 129Q76 106 68 80Q74 81 78 84Z
f #0c0a18 M54 96L59 92L66 95L67 104L61 110L54 106Z
i.7 ${RAW} M54 96L59 92L66 95L67 104L61 110L54 106Z
T10 ${D} M60 84V66
l.5 M55 72Q60 75 65 72M55 78Q60 81 65 78
s ${BONE} M60 86Q48 78 36 82Q24 86 22 98Q34 94 42 96Q50 90 60 92Q70 90 78 96Q86 94 98 98Q96 86 84 82Q72 78 60 86Z
f ${BONED} M60 86Q72 78 84 82Q96 86 98 98Q86 94 78 96Q70 90 60 92Z
l.6 M34 86L38 93M86 86L82 93M48 83L50 91M72 83L70 91
${ten([[29,92],[17,112],[26,132],[45,137]],8,4.5,M)}
${ten([[91,92],[103,112],[94,132],[75,137]],8,4.5,M)}
${m === "lose" ? "" : lift ? figPrize(60, 142, 1.1) : tooth(60, m === "win" ? 122 : 131, .36)}
${finger([[43,135],[50,143],[60,145]])}
${finger([[43,137],[48,147],[57,150]])}
${finger([[77,135],[70,143],[60,146]])}
${finger([[77,137],[72,147],[63,150]])}
s ${L} M44 48Q44 40 60 40Q76 40 76 48Q76 62 68 70Q60 77 52 70Q44 62 44 48Z
f ${M} M76 48Q76 62 68 70Q64 74 60 74Q72 60 70 42Q76 44 76 48Z
${m === "lose" ? "l1 M46 54Q52 59 57 57M74 54Q68 59 63 57" : `f k M46 53Q52 50 58 57Q51 60 46 53ZM74 53Q68 50 62 57Q69 60 74 53Z
f #9df2c6 M48 53.6Q52 52.4 55.6 56.4Q51 57.6 48 53.6ZM72 53.6Q68 52.4 64.4 56.4Q69 57.6 72 53.6Z${m === "win" ? "\nf #f0fff6 o 52 55 1.6 1.4\nf #f0fff6 o 68 55 1.6 1.4" : ""}`}
l.7 M55 68Q60 66.5 65 68
l.45 M57 66.6V69M60 66V68.6M63 66.6V69
s ${BONE} M42 54Q36 40 40 30Q44 34 46 30Q44 16 52 10Q54 14 57 12Q57 5 61 2Q64 6 64 12Q67 14 69 10Q77 17 75 30Q77 34 81 30Q84 41 78 54Q74 46 67 47L60 54L53 47Q46 46 42 54Z
f ${BONED} M61 2Q64 6 64 12Q67 14 69 10Q77 17 75 30Q77 34 81 30Q84 41 78 54Q74 46 67 47L62 52Q72 30 61 2Z
l.65 M48 31Q60 37 73 31M53 14Q60 18 68 14M60 20V29M60 37V45
s.55 ${RAW} M46 36L52 35L54 41L49 44L46 41Z
f ${RAWL} M48 37.5L51 37L52 40L49.5 41.6Z
{ @60,66 bo-3
f #9df2c6 o 20 40 1.8 2.4
f #9df2c6 o 101 34 1.8 2.4
f #9df2c6 o 12 66 1.4 2
f #9df2c6 o 108 62 1.4 2
}`;
  // Broodspine's backbone: where its spines stand.
  const AR=[[33,56],[42,36],[62,25],[84,30],[98,50],[97,74],[82,90],[66,92]];const arch=curve(AR,6);
  Object.assign(LINE_ART, {
milktooth: `${bg('v4','v3','#2f4a4a')}
${ten([[46,60],[28,62],[16,50],[21,36],[31,40]],9,2,D,{suck:6,side:-1})}
${ten([[74,60],[92,62],[105,50],[99,34],[89,39]],9,2,D,{suck:6})}
${ten([[50,68],[34,80],[18,82],[9,72]],10,2,M,{suck:6})}
${ten([[70,68],[86,80],[102,82],[111,72]],10,2,M,{suck:6,side:-1})}
${ten([[54,72],[46,88],[32,95],[25,88]],10,2,L,{suck:6})}
${ten([[66,72],[73,88],[87,95],[95,88]],10,2,L,{suck:6,side:-1})}
${tooth(60,50,1.08)}`,

marrowling: `${bg('#3a2036','#5a2f4c','#2b2140')}
${[[[44,66],[24,60],[16,92]],[[48,72],[34,72],[30,96]]].map(P=>leg(P)+'\n'+leg(mir(P))).join('\n')}
s ${D} M30 58Q28 34 60 32Q92 34 90 58Q90 84 60 88Q30 84 30 58Z
f k M37 58Q36 42 60 41Q84 42 83 58Q82 77 60 80Q38 77 37 58Z
s.8 ${RAW} o 60 61 15 14
f ${RAWL} o 55 56 5 4 -20
l.6 M54 66L58 69M60 48V55M66 57L69 62
${[46,56,66,75].map((y,i)=>{const w=[24,28,27,21][i];return[-1,1].map(q=>`t4.2 ${BONE} M${60+q*w} ${y-2}Q${60+q*(w-6)} ${y+6} ${60+q*13} ${y+3}`).join('\n')}).join('\n')}
${ten([[54,86],[48,94],[40,98]],6,2,L)}
${ten([[66,86],[72,94],[80,98]],6,2,L)}
${tooth(60,26,.66)}`,

rawjaw: `${bg('r4','#8a3040','#3a1c30')}
${[[[40,56],[18,42],[10,84]],[[44,66],[24,64],[24,95]]].map(P=>leg(P,5.4)+'\n'+leg(mir(P),5.4)).join('\n')}
s ${D} M30 44Q30 26 60 26Q90 26 90 44L92 64H28Z
s ${RAW} M25 50Q60 40 95 50Q98 76 78 88Q60 96 42 88Q22 76 25 50Z
f k M31 54Q60 46 89 54Q90 74 74 83Q60 89 46 83Q30 74 31 54Z
${[34,42.5,51,60,69,77.5,86].map((x,i)=>`s.55 ${BONE} M${x-4.2} ${r(50.5-3*Math.cos((x-60)/22))}L${r(60+(x-60)*.93)} ${[64,70,67,75,67,70,64][i]}L${x+4.2} ${r(50.5-3*Math.cos((x-60)/22))}Z`).join('\n')}
${[42,51,60,69,78].map((x,i)=>`s.55 ${BONE} M${x-4} ${[85,88,90,88,85][i]}L${r(60+(x-60)*.9)} ${[72,75,79,75,72][i]}L${x+4} ${[85,88,90,88,85][i]}Z`).join('\n')}
s ${BONE} M22 78Q14 62 20 46L29 50Q26 66 34 80Q46 96 60 95Q74 96 86 80Q94 66 91 50L100 46Q106 62 98 78Q84 104 60 103Q36 104 22 78Z
f ${BONED} M91 50L100 46Q106 62 98 78Q84 104 60 103Q84 96 92 74Q95 62 91 50Z
l.6 M24 62L30 60M28 78L35 74M40 92L44 86M96 62L90 60M92 78L85 74M80 92L76 86
${crown(60,46,1.2)}`,

skitterlimb: `${bg('b5','b4','#26383f')}
${[[[50,48],[30,16],[8,62]],[[50,52],[24,34],[14,92]],[[52,56],[34,48],[32,97]],[[54,60],[44,62],[50,99]]].map(P=>leg(P,3.4)+'\n'+leg(mir(P),3.4)).join('\n')}
${ten([[52,58],[46,70],[52,80],[45,86]],6,1.5,M,{suck:6})}
${ten([[68,58],[74,70],[68,80],[75,86]],6,1.5,M,{suck:6,side:-1})}
${tooth(60,46,.82)}`,

skullbreacher: `${bg('s4','#5a6386','#2b2f48')}
${[[[38,62],[16,56],[14,96]]].map(P=>leg(P,7)+'\n'+leg(mir(P),7)).join('\n')}
${ten([[48,76],[40,90],[28,96]],12,3,M,{suck:7})}
${ten([[72,76],[80,90],[92,96]],12,3,M,{suck:7,side:-1})}
${body(60,66,1.12,0,{c:D,c2:DD})}
s1.1 ${BONE} M60 3L70 20Q88 18 98 32Q104 44 96 54Q84 50 78 56Q70 50 60 58Q50 50 42 56Q36 50 24 54Q16 44 22 32Q32 18 50 20Z
f ${BONED} M60 3L70 20Q88 18 98 32Q104 44 96 54Q84 50 78 56Q74 52 70 52Q88 40 62 20Z
l.7 M60 22L56 32L62 40L58 50M38 28Q36 38 42 46M82 28Q86 38 80 46
s.7 ${RAW} M30 30L38 25L42 33L50 30L46 40L38 37L32 43Z
i.8 w M12 22L20 28M108 22L100 28M40 6L46 14M80 6L74 14`,

shrillthroat: `${bg('#243a40','#35605e','#1d2d3a')}
{ @60,30 pu
i.8 #9df2c6 M22 14Q12 30 22 46M12 8Q-2 30 12 52M98 14Q108 30 98 46M108 8Q122 30 108 52
}
${ten([[46,84],[32,86],[20,96]],10,2,M,{suck:6})}
${ten([[74,84],[88,86],[100,96]],10,2,M,{suck:6,side:-1})}
s ${D} M44 38Q50 58 42 74Q36 92 46 98H74Q84 92 78 74Q70 58 76 38Z
s.8 ${RAW} M50 56Q54 70 50 82Q60 90 70 82Q66 70 70 56Q60 62 50 56Z
l.7 M52 64Q60 69 68 64M52 72Q60 77 68 72M51 80Q60 85 69 80
${[52,64,76].map(y=>[-1,1].map(q=>`t3.4 ${BONE} M${60+q*20} ${y}Q${60+q*17} ${y+5} ${60+q*11} ${y+3}`).join('\n')).join('\n')}
${body(60,39,.95,0,{mouth:ringMouth(0,2,16,17,17,.62)})}
${crown(60,26,.68)}`,

broodspine: `${bg('#33303f','#55506a','#262235')}
${arch.filter((_,i)=>i%5==4&&i<34).map((p,i)=>{const k=arch.indexOf(p),n=arch[k+1],m=arch[k-1];const t=Math.atan2(n[1]-m[1],n[0]-m[0])*180/Math.PI;const w=(20-15*k/42)/2,u=(t-90)*Math.PI/180;return spike(r(p[0]+Math.cos(u)*w),r(p[1]+Math.sin(u)*w),r(t),r(.72-k*.009))}).join('\n')}
${ten(AR,20,2,D,{ring:6})}
${[[56,40,5.4,13],[70,38,7,20],[84,46,5.4,16]].map(([x,y,q,d])=>`l.7 M${x} ${y-3}V${y+d-q}\n${egg(x,y+d,q)}`).join('\n')}
${leg([[24,76],[10,68],[8,97]],5)}
${leg([[42,78],[56,70],[58,97]],5)}
${ten([[28,84],[22,92],[28,99]],7,2,M,{suck:6})}
${ten([[38,84],[44,92],[40,99]],7,2,M,{suck:6})}
${tooth(33,67,.82,-4)}`,

cairn: `# v4
f v3 o 60 64 56 60
f v2 o 60 52 36 40
f #243a40 M0 146Q30 138 60 144Q92 150 120 142V170H0Z
// figure
${screeCairn("idle")}`,

picking_bones: `# #3a2036
f #5a2f4c o 60 44 54 40
f #2b2140 M0 80Q30 72 62 79Q94 87 120 76V101H0Z
// figure
t6 ${BONED} M60 22V84
${[[30,24],[42,30],[54,30],[66,25]].map(([y,w])=>[-1,1].map(q=>`t5 ${BONE} M${60+q*3} ${y}Q${60+q*w} ${y-6} ${60+q*w} ${y+10}Q${60+q*(w-1)} ${y+17} ${60+q*(w-9)} ${y+18}`).join('\n')).join('\n')}
l.7 M56 36H64M56 48H64M56 60H64M56 72H64
${ten([[4,34],[22,22],[34,34],[46,30],[52,38]],9,2,M,{suck:6})}
${bone(94,24,-32,.72)}
${ten([[119,52],[108,34],[96,30],[90,20],[97,15]],9,2,D,{suck:6})}
${tooth(27,78,.66,-8)}
${bone(27,84.5,8,.62)}
${tooth(92,79,.7,8)}
${bone(60,95,3,.7)}`,

skin_stitch: `# ${DD}
f ${D} M0 0H120V40Q60 22 0 44Z
f ${M} M0 0H120V22Q60 6 0 26Z
${[[12,12,2.4],[19,17,1.6],[100,12,2.2],[108,17,1.5],[14,86,2.4],[21,91,1.6],[96,84,2.2],[104,90,2.8],[90,92,1.5]].map(([x,y,q])=>`s.4 ${D} o ${x} ${y} ${q} ${r(q*.8)}`).join('\n')}
// figure
s ${RAW} M4 62Q24 44 48 42Q72 40 92 50Q80 66 56 70Q28 74 4 62Z
f k M14 60Q30 49 50 48Q70 47 82 53Q72 62 54 65Q32 68 14 60Z
${[20,30,40,50,60,70].map((x,i)=>`s.45 ${BONE} M${x-3.6} ${[55,50.5,48.6,48,48,49.4][i]}L${x} ${[60,58,57,57,56,56][i]}L${x+3.6} ${[53,49,48,48,48.4,50.4][i]}Z\ns.45 ${BONE} M${x-1} ${[63,65.4,66,65.6,64.4,61.6][i]}L${x+3} ${[59,60,59,60,58,57][i]}L${x+6} ${[64.4,66,65.8,65,63,59.6][i]}Z`).join('\n')}
i1 ${RAWL} M92 50Q104 46 118 46
${[[88,40,92,60],[98,36,102,58],[108,34,112,56],[70,32,76,74],[52,33,50,78]].map(([a,b,c,d])=>`t2.4 #e0523f M${a} ${b}L${c} ${d}\nf k o ${a} ${b} 2 2\nf k o ${c} ${d} 2 2`).join('\n')}
t2.2 #e0523f M50 78Q40 92 30 80Q22 66 34 34
{ @34,30 st6,8,10
s ${BONE} M30 37Q36 42 40 36L64 2Q50 6 42 14Q32 26 30 37Z
f ${BONED} M40 36L64 2Q54 14 36 39Q39 39 40 36Z
s.6 k o 36 32 1.8 3.4 34
}
f #9df2c6 M58 69q-2 9 0 14q3.2 0 2.6 -14ZM26 68q-1.6 6 0 9q2.4 0 2 -9Z`,

out_of_the_walls: `# s4
f s3 M0 0H120V101H0Z
${[[0,0,28,18],[32,0,40,18],[76,0,44,18],[0,22,14,18],[96,22,24,18],[0,44,24,18],[98,44,22,18],[0,66,16,18],[104,66,16,18],[0,88,30,18],[90,88,30,18]].map(([x,y,w,h])=>`s.7 s2 b ${x} ${y} ${w} ${h} 3`).join('\n')}
s k M52 0L44 14L52 22L34 32L38 42L22 54L30 64L20 78L32 88L28 101H94L90 88L102 78L92 66L98 52L84 42L88 30L72 22L78 12L70 0Z
f v4 M56 4L52 14L58 24L42 34L46 44L32 55L38 65L30 78L40 88L38 101H84L82 88L92 78L82 66L88 53L76 43L78 32L66 24L68 10L64 2Z
f #4fae8f o 62 50 14 28
// figure
${ten([[44,46],[28,40],[20,28],[10,30]],8,2,M,{suck:6})}
${ten([[78,50],[94,46],[104,34],[114,38]],8,2,M,{suck:6,side:-1})}
${tooth(63,22,.42,6)}
${tooth(40,51,.5,-14)}
${tooth(83,48,.48,14)}
${ten([[52,86],[36,90],[22,84],[12,92]],9,2,L,{suck:6})}
${ten([[72,86],[90,92],[104,86],[114,94]],9,2,L,{suck:6,side:-1})}
${tooth(61,79,.74,0)}
s.8 s2 M8 60l9 -4l5 7l-8 6ZM104 62l8 -3l4 7l-9 3ZM30 16l7 -3l4 6l-7 4Z`,

the_weeping_nest: `# #1d2d3a
f #2c4a50 o 60 46 56 42
f #3f6f6a o 60 46 36 30
s ${DD} M0 0H120V14Q110 22 104 12Q96 26 86 12Q74 24 62 12Q48 26 38 12Q28 24 18 12Q10 22 0 16Z
${[[18,14,10],[38,14,18],[62,13,8],[86,14,20],[104,13,11]].map(p=>drip(...p)).join('\n')}
f #17232e M0 80Q30 72 60 78Q92 84 120 74V101H0Z
s #9df2c6 o 60 92 46 8
f #4fae8f o 62 93 34 4.6
// figure
${[[-1,0],[1,0]].map(([q])=>[[46,16],[38,26],[28,36]].map(([w,y])=>ten([[60+q*20,86],[60+q*w,72],[60+q*(w+2),y+22],[60+q*(w-12),y]],8,1.5,BONED)).join('\n')).join('\n')}
${[[46,48,7],[60,42,8],[74,48,7],[40,61,7.4],[54,59,8.6],[69,60,8.6],[82,62,7]].map(p=>egg(...p)).join('\n')}
s ${D} M18 72Q26 66 34 71Q44 64 54 70Q62 64 70 70Q78 64 88 71Q96 66 102 73Q102 90 84 92Q60 96 36 92Q18 90 18 72Z
f ${DD} M102 73Q102 90 84 92Q72 94 60 94Q86 86 88 71Q96 67 102 73Z
${[34,60,86].map((x,i)=>ringMouth(x,81,[6.5,9,6.5][i],[4.6,6,4.6][i],11,.5)).join('\n')}
${[[34,86,8],[56,88,9],[66,88,7],[86,86,9]].map(p=>drip(...p)).join('\n')}`,

  });
  LINE_ART_FULL.add("cairn");
}
