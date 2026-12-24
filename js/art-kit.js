// Line art: the pictures on the cards, drawn in code. Each card has a short recipe (js/art-*.js)
// that this file turns into an SVG picture the first time the card is shown. The look is thick ink
// over a few flat colours (the owner's pick, "Bold", 23 Dec 2026).
//
// A picture is still until something happens: css/style.css ("card pictures") moves its parts when the card enters,
// attacks, is hit or levels up, using the classes the table already puts on a card. Nothing here
// runs in a loop, so a full table costs a phone nothing extra.
//
// The idea of limbs as tubes, and the spring that settles a movement, come from
// github.com/JDhruv14/line-art-animation (MIT License, Copyright (c) 2026 JDhruv14; the full
// notice is in docs/line-art.md).
//
// The recipe language, one step per line (docs/line-art.md explains it with examples):
//   # sky                  background colour
//   f gn M0 0L..Z          a flat shape          s gn ...   the same with an ink outline
//   l M0 0L10 10           an ink line           i gn ...   a line in a colour
//   t7 gn M0 0L10 10       a tube 7 wide with an outline (arms, legs, ropes); T7 leaves its ends open
//   a number after f/s/l/i makes the pen thinner or thicker: l.6, s1.3
//   { @60,90 sw4 st-6,2,15 ... }  a group that moves: turning point, then its movements
//   // figure             not drawn: from here on is the character, which can stand up on the pop-up table
// Shapes can be a path (M...), o x y rx ry turn (oval) or b x y w h r (box). The box is 120 x 101;
// champions fill the whole card and draw in 120 x 170.

const ART_PEN = 2.7;
// The house colours. A future art style can swap this table and redraw every card.
const ART_COLORS = {
  k: "#17142b", w: "#fbf7ea", cr: "#f3e4c3",
  g1: "#a5d98a", g2: "#5fae5a", g3: "#37784a", g4: "#1f4d3c",
  y1: "#ffe88a", y2: "#f7c84c", y3: "#d9962b", o1: "#ffb35c", o2: "#f0853a",
  r1: "#f39a80", r2: "#e0523f", r3: "#a5303a", r4: "#6b2036", p1: "#ffa8c8", p2: "#f0588f",
  v1: "#c0a8ea", v2: "#7d5bb5", v3: "#493371", v4: "#2b2150",
  b1: "#bfe6ea", b2: "#6fb7e8", b3: "#3f74b5", b4: "#243a78", b5: "#161f4a",
  t1: "#9df2f6", t2: "#35c9e0", t3: "#1b7fa0",
  d1: "#dba468", d2: "#a5602f", d3: "#6b3d28", d4: "#40251f",
  s1: "#e3e9f2", s2: "#a9b6cc", s3: "#6d7896", s4: "#444c6b",
  h1: "#f6cfa6", h2: "#dc9d70", h3: "#9a5f3f",
  z1: "#bfe39c", z2: "#8bc47a", z3: "#578a5c",
};
const LINE_ART = {};             // ArtKey -> recipe, filled by js/art-*.js
const LINE_ART_FULL = new Set(); // ArtKeys whose picture fills the whole card (the champions)
const lineArtMade = new Map();

const artNum = v => +v.toFixed(2);
function artShape(d) {
  if (d[0] === "M") return d;
  const n = d.slice(1).trim().split(/[\s,]+/).map(Number);
  if (d[0] === "o") {
    const [x, y, rx, ry = rx, turn = 0] = n, a = turn * Math.PI / 180, dx = artNum(rx * Math.cos(a)), dy = artNum(rx * Math.sin(a));
    return `M${artNum(x - dx)} ${artNum(y - dy)}A${rx} ${ry} ${turn} 1 1 ${artNum(x + dx)} ${artNum(y + dy)}A${rx} ${ry} ${turn} 1 1 ${artNum(x - dx)} ${artNum(y - dy)}Z`;
  }
  const [x, y, w, h, r = 0] = n;
  if (!r) return `M${x} ${y}h${w}v${h}h${-w}Z`;
  return `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${2 * r - w}q${-r} 0 ${-r} ${-r}v${2 * r - h}q0 ${-r} ${r} ${-r}Z`;
}
const artColor = c => {
  if (c[0] === "#") return c;
  if (!ART_COLORS[c]) throw new Error(`Line art: no colour "${c}"`);
  return ART_COLORS[c];
};
// The movements a group can have, and the numbers each one takes (css/style.css plays them).
const ART_MOVES = { sw: ["--sw"], bo: ["--bo"], st: ["--sx", "--sy", "--sr"], fl: [], gl: ["--gx"], dr: ["--dx", "--dy"], bl: [], sp: ["--sp"], on: [], pu: ["--pu"] };
function artGroup(args, i, still) {
  let origin = "", css = "", cls = "", place = "";
  for (const a of args.split(/\s+/).filter(Boolean)) {
    if (a[0] === "@") { const [x, y] = a.slice(1).split(","); origin = `transform-origin:${x}px ${y}px;`; continue; }
    if (a[0] === "~") { const [x, y, r = 0, s = 1, sy = s] = a.slice(1).split(",").map(Number); place = `translate(${x} ${y})${r ? ` rotate(${r})` : ""}${s !== 1 || sy !== 1 ? ` scale(${s} ${sy})` : ""}`; continue; }
    const kind = a.slice(0, 2), vars = ART_MOVES[kind];
    if (!vars) throw new Error(`Line art: no movement "${a}"`);
    const n = a.slice(2).split(",");
    cls += kind === "sp" && +n[0] % 360 ? " m-tu" : ` m-${kind}`;   // a full circle spins on; anything less turns and comes back
    vars.forEach((v, k) => { if (n[k]) css += `${v}:${n[k]}${/sw|sr|sp/.test(v) ? "deg" : v === "--pu" ? "" : "px"};`; });
  }
  const open = !still && (cls || origin) ? `<g class="m${cls}" style="${origin}${css}--i:${i}">` : "";
  return { open: (place ? `<g transform="${place}">` : "") + open, close: (open ? "</g>" : "") + (place ? "</g>" : "") };
}
// A picture that never moves, for scenery (js/art-boards.js), passes scenery: { pen, dusk }. Its lines
// are pen times as thick, its colours fade toward the night by dusk (0 to 1), and it can be used as a
// CSS background.
const ART_NIGHT = [10, 14, 42];
const artDusk = (hex, k) => "#" + [1, 3, 5].map((i, j) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + ART_NIGHT[j] * k).toString(16).padStart(2, "0")).join("");
function drawArt(recipe, w, h, scenery) {
  const open = [];
  let out = "", n = 0, groups = 0, bg = "";
  const paint = c => (scenery ? artDusk(artColor(c), scenery.dusk) : artColor(c)), ink = paint("k");
  const path = (d, look, line) => { out += scenery ? `<path d="${d}" ${look}/>` : `<path ${line ? `class="n" pathLength="1" ` : ""}style="--d:${Math.min(n++ * 14, 480)}ms" d="${d}" ${look}/>`; };
  const pen = k => `stroke-width="${artNum(ART_PEN * k * (scenery ? scenery.pen : 1))}"`;
  for (const raw of recipe.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("//")) continue;
    if (line === "}") { out += open.pop(); continue; }
    if (line[0] === "{") { const g = artGroup(line.slice(1), groups++, scenery); out += g.open; open.push(g.close); continue; }
    if (line[0] === "#") { bg = paint(line.slice(1).trim()); continue; }
    const [, op, k, rest] = line.match(/^([a-zA-Z])([\d.]*)\s+(.*)$/) || [];
    const width = k ? +k : 1;
    if (op === "l") { path(artShape(rest), `fill="none" stroke="${ink}" ${pen(width)}`, true); continue; }
    const cut = rest?.indexOf(" "), color = paint(rest.slice(0, cut)), d = artShape(rest.slice(cut + 1).trim());
    if (op === "f") path(d, `fill="${color}"`);
    else if (op === "s") path(d, `fill="${color}" stroke="${ink}" ${pen(width)}`, true);
    else if (op === "i") path(d, `fill="none" stroke="${color}" ${pen(width)}`, true);
    else if (op === "t" || op === "T") {
      path(d, `fill="none" stroke="${ink}" stroke-width="${artNum(width + ART_PEN * 2 * (scenery ? scenery.pen : 1))}"${op === "T" ? ` stroke-linecap="butt"` : ""}`);
      path(d, `fill="none" stroke="${color}" stroke-width="${width}"`);
    } else throw new Error(`Line art: no step "${line}"`);
  }
  if (open.length) throw new Error("Line art: a { was never closed");
  if (scenery) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" stroke-linecap="round" stroke-linejoin="round">${bg ? `<path d="M0 0H${w}V${h}H0Z" fill="${bg}"/>` : ""}${out}</svg>`;
  return `<svg class="la" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="background:${bg}">${out}</svg>`;
}
// The pop-up table (js/popup.js) takes a character's picture apart. A key with a part on the end asks for one:
//   smart_monkey__land   what is behind the character (the lines above "// figure")
//   smart_monkey__fig    the character cut out; a champion is its standing figure (js/art-figures.js)
//   the_man_ape__win     a champion's figure in another mood (win, lose)
const FIGURE_MARK = "// figure\n", PAPER = "#fff8e6", SHADE = "#05060f";
const isMood = part => part === "win" || part === "lose";
function artPart(key, part) {
  const recipe = LINE_ART[key], full = LINE_ART_FULL.has(key), at = recipe ? `\n${recipe}`.indexOf(`\n${FIGURE_MARK}`) : -1;
  if (part === "land") return at < 0 ? null : drawArt(recipe.slice(0, at), 120, full ? 170 : 101);
  if (full) return FIGURES[key] ? figureHTML(key, isMood(part) ? part : "idle").replace("la figure", "la") : null;
  return at < 0 ? null : drawArt(recipe.slice(at), 120, 101);
}
// The same drawing in one colour, its lines fatter: a paper edge under the character, or its shadow.
function artFlat(svg, color, grow) {
  return svg.replace(/^<svg[^>]*>|<\/svg>$/g, "").replace(/<path ([^>]*)\/>/g, (m, a) => {
    const w = +(a.match(/stroke-width="([\d.]+)"/) || [0, 0])[1], d = a.match(/ d="[^"]*"/)[0];
    return `<path${d} fill="${/fill="none"/.test(a) ? "none" : color}" stroke="${color}" stroke-width="${artNum(w + grow)}"/>`;
  });
}
// A figure's paper edge ("paper"), its shadow ("shade"), or edge and picture together ("whole"), as a
// CSS image: one ready picture instead of sixty shapes, which a phone moves far more easily. It
// reaches past the drawing's box by ART_BLEED, so the edge is never cut off.
const ART_BLEED = { side: 12, top: 14 };
const figureImages = new Map();
function figureImage(key, look) {
  const name = `${look}-${key}`;
  if (figureImages.has(name)) return figureImages.get(name);
  const svg = key.includes("__") ? lineArt(key) : lineArt(key + "__fig"), h = LINE_ART_FULL.has(key.split("__")[0]) ? 142 : 101, { side, top } = ART_BLEED;
  const flat = artFlat(svg, look === "shade" ? SHADE : PAPER, look === "shade" ? 2 : 7), inner = svg.replace(/^<svg[^>]*>|<\/svg>$/g, "");
  const css = `path{stroke-linecap:round;stroke-linejoin:round}path[stroke-linecap=butt]{stroke-linecap:butt}.m-on{opacity:0}`;
  const pic = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-side} ${-top} ${120 + side * 2} ${h + top}"><style>${css}</style>${flat}${look === "whole" ? inner : ""}</svg>`;
  figureImages.set(name, `url("data:image/svg+xml,${encodeURIComponent(pic)}")`);
  return figureImages.get(name);
}
// The same image for the board's HTML, which must stay short (it is written again on every redraw): kept
// in a CSS variable, whose name goes in the HTML. Setting one restyles the whole page, so a figure that
// is on its way somewhere is given its image directly instead (js/popup-attacks.js).
const figureVars = new Set();
function figureVar(key, look) {
  const name = `--${look}-${key}`;
  if (!figureVars.has(name)) { figureVars.add(name); document.documentElement.style.setProperty(name, figureImage(key, look)); }
  return `var(${name})`;
}
// The picture for an ArtKey (or a part of one), or null when it has no recipe.
function lineArt(key) {
  if (key.includes("__")) {
    if (!lineArtMade.has(key)) lineArtMade.set(key, artPart(...key.split("__")));
    return lineArtMade.get(key);
  }
  if (!LINE_ART[key]) return null;
  if (!lineArtMade.has(key)) lineArtMade.set(key, LINE_ART_FULL.has(key) ? drawArt(LINE_ART[key], 120, 170) : drawArt(LINE_ART[key], 120, 101));
  return lineArtMade.get(key);
}

// The card's HTML holds only <card-art art="key">: the board describes every card again after each
// move, and a full picture in there made redraws half as slow again. The element copies its picture
// in from memory when it reaches the screen.
const lineArtNodes = new Map();
const artTag = key => `<card-art art="${key}"></card-art>`;
// A piece's HTML without the pictures copied into it, for comparing with fresh HTML (js/ui.js).
const withoutArt = html => html.replace(/(<card-art art="\w+">)[\s\S]*?<\/card-art>/g, "$1</card-art>");
if (typeof customElements !== "undefined" && !customElements.get("card-art")) {
  customElements.define("card-art", class extends HTMLElement {
    connectedCallback() {
      if (this.firstChild) return;   // a copy of a card already on screen brings its picture along
      const key = this.getAttribute("art");
      if (!lineArtNodes.has(key)) {
        const tpl = document.createElement("template");
        tpl.innerHTML = lineArt(key) || "";
        lineArtNodes.set(key, document.importNode(tpl.content, true));
      }
      this.append(lineArtNodes.get(key).cloneNode(true));
    }
  });
}

// ---------------------------------------------------------------------------
// Parts many cards share, so a family looks like a family. Each returns recipe lines.
// ---------------------------------------------------------------------------
// Two dot eyes and a small smile: every villager wears exactly the same face.
const artFace = (x, y, gap = 5, mouth = "smile") => {
  const m = { smile: `l.7 M${x - 3.5} ${y + 7}q3.5 3 7 0`, flat: `l.7 M${x - 3} ${y + 7.5}h6`, frown: `l.7 M${x - 3.5} ${y + 9}q3.5 -3 7 0`, open: `s.6 r3 o ${x} ${y + 8.5} 3 3.2`, none: "" }[mouth];
  return `{ @${x},${y} bl
f k o ${x - gap} ${y} 1.7 2.3
f k o ${x + gap} ${y} 1.7 2.3
}
${m}`;
};
// Head and shoulders of a person facing us, the head centred on (x, y).
const artBust = (x, y, shirt, skin) => `s ${shirt} M${x - 28} 106Q${x - 26} ${y + 29} ${x - 11} ${y + 23}L${x + 11} ${y + 23}Q${x + 26} ${y + 29} ${x + 28} 106Z
s ${skin} M${x - 5} ${y + 12}v9q5 5 10 0v-9Z
s ${skin} o ${x} ${y} 13 15`;
// A whole figure from its joints, for action poses. Each limb is [from, joint, end]; `hit` names the
// limb that strikes (la, ra, ll, rl) and `st` how far it goes.
function artFigure(o) {
  const c = { top: "w", leg: o.top || "w", skin: "h1", foot: o.skin || "h1", ...o }, w = o.w || 1, P = p => p.map(artNum).join(" ");
  const wrap = (n, s) => (o.hit === n ? `{ @${o[n][0].join(",")} st${o.st || "4,0,0"}\n${s}\n}` : s);
  const arm = n => o[n] && wrap(n, `${o.bare ? `t${5.5 * w} ${c.skin}` : `t${6.5 * w} ${c.top}`} M${o[n].map(P).join("L")}\ns ${o.glove || c.skin} o ${P(o[n][2])} ${4.3 * w}`);
  const leg = n => o[n] && wrap(n, `s ${c.foot} o ${P([o[n][2][0] + (o.toe ?? 1) * 2.5, o[n][2][1] + 1])} ${5.5 * w} ${3.4 * w} ${o[n][3] || 0}\nt${8 * w} ${c.leg} M${o[n].slice(0, 3).map(P).join("L")}`);
  const [nx, ny] = o.neck, [hx, hy] = o.hip, a = Math.atan2(hy - ny, hx - nx), sx = -Math.sin(a), sy = Math.cos(a), S = 10.5 * w, H = 6.8 * w;
  const torso = `s ${c.top} M${P([nx + sx * S, ny + sy * S])}L${P([hx + sx * H, hy + sy * H])}L${P([hx - sx * H, hy - sy * H])}L${P([nx - sx * S, ny - sy * S])}Q${P([nx - Math.cos(a) * 4, ny - Math.sin(a) * 4])} ${P([nx + sx * S, ny + sy * S])}Z`;
  const belt = o.belt ? `t${3 * w} ${o.belt} M${P([hx + sx * H, hy + sy * H])}L${P([hx - sx * H, hy - sy * H])}\n{ @${artNum(hx)},${artNum(hy)} sw9\nt${2.4 * w} ${o.belt} M${P([hx, hy])}l${-5 * w} ${9 * w}M${P([hx, hy])}l${3 * w} ${10 * w}\n}` : "";
  const lapel = o.lapel ? `l.6 M${P([nx - 4 * w, ny - 1])}L${P([nx + Math.cos(a) * 13 * w, ny + Math.sin(a) * 13 * w])}L${P([nx + 5 * w, ny - 1])}` : "";
  const [x, y] = o.head, r = (o.r || 10) * w;
  const head = `T${5 * w} ${c.skin} M${P([nx, ny])}L${P([x, y])}\ns ${c.skin} o ${P([x, y])} ${artNum(r)} ${artNum(r * 1.080)}`;
  return [arm("ba"), leg("ll"), leg("rl"), torso, lapel, belt, arm("la"), head, o.face || "", arm("ra")].filter(Boolean).join("\n");
}
