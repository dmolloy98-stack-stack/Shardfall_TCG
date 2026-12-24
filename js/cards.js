// Drawing cards: fracture medallions, optional painted art, rarity frames, the card markup
// (cardHTML), tribe and class badges, and fitting long names on one line.
// Split out of js/ui.js; loaded just before it (GAME_SCRIPTS in js/data.js).

// ---------------------------------------------------------------------------
// Faction medallions (port of drawFactionMedallion) and card art
// ---------------------------------------------------------------------------
// A world's emblem on a medallion of its colour (the drawings: js/art-badges.js). A new world picks one of
// those emblems in data/factions.csv, or gets a new one there.
const emblemOf = group => badgeArt(EMBLEM_ART, DATA.factions[group]?.symbol) || badgeArt(EMBLEM_ART, "none");
function medal(group, cls = "medal") {
  return `<svg class="${cls} inked" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.8" fill="${DATA.factions[group]?.color || "#6c6255"}" stroke="#17142b" stroke-width="2.2"/>${emblemOf(group)}</svg>`;
}
function glyph(group) {
  return `<svg class="inked" viewBox="0 0 24 24" aria-hidden="true">${emblemOf(group)}</svg>`;
}

// Optional painted art: assets/cards/<ArtKey>.png. Each key is probed once.
const ART = {};
function artFor(key) {
  if (!key) return null;
  if (!(key in ART)) {
    ART[key] = null;
    const img = new Image();
    img.onload = () => { ART[key] = img.src; if (U.screen === "game") render(); };
    img.src = `assets/cards/${key}.png`;
  }
  return ART[key];
}

// ---------------------------------------------------------------------------
// Rarity frames: the rarer the card, the more of a whole shard it is. Each rarity's
// Frame (rarities.csv) picks a shape: chip, cut, faceted, crystal or shard. The paper is
// clipped to the outline and an SVG layer draws the edge, with crystals that reach past
// the card for crystal and shard. Card units: the card is 95 x 135, 10 units to 1em.
// ---------------------------------------------------------------------------
const FW = 95, FH = 135, FRAME_TIER = { chip: 1, cut: 2, faceted: 3, crystal: 4, shard: 5 };
const FRAMES = {};
function frameOutline(kind) {
  if (kind === "cut") { const c = 7; return [[c,0],[FW-c,0],[FW,c],[FW,FH-c],[FW-c,FH],[c,FH],[0,FH-c],[0,c]]; }
  if (kind === "faceted") return [[10,0],[FW-5,0],[FW,5],[FW,84],[FW-3.5,88],[FW,92],[FW,FH-10],[FW-10,FH],[5,FH],[0,FH-5],[0,64],[3.5,60],[0,56],[0,10]];
  if (kind === "crystal") { const c = 9; return [[c,0],[FW-c,0],[FW,c],[FW,FH-c],[FW-c,FH],[c,FH],[0,FH-c],[0,c]]; }
  if (kind === "shard") {
    let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647; // same edge every time
    const pts = [];
    const side = (x0, y0, x1, y1, nx, ny) => {
      const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 7);
      for (let i = 0; i < n; i++) { const t = i / n, d = (i % 2 ? 2.6 : 0.3) * (0.5 + rand()); pts.push([x0 + (x1 - x0) * t + nx * d, y0 + (y1 - y0) * t + ny * d]); }
    };
    side(4, 0, FW - 3, 0, 0, 1); side(FW, 2, FW, FH - 5, -1, 0); side(FW - 3, FH, 6, FH, 0, -1); side(0, FH - 4, 0, 4, 1, 0);
    return pts;
  }
  return null; // chip: a plain rounded card
}
const fPts = pts => pts.map(p => p.map(v => v.toFixed(2)).join(",")).join(" ");
function fInset(pts, d) {
  const kx = (FW / 2 - d) / (FW / 2), ky = (FH / 2 - d) / (FH / 2);
  return pts.map(([x, y]) => [FW / 2 + (x - FW / 2) * kx, FH / 2 + (y - FH / 2) * ky]);
}
function fShade(rgb, t) { // t > 0 lightens, t < 0 darkens
  const c = rgb.match(/\d+/g).map(Number);
  return `rgb(${c.map(v => Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t))).join(",")})`;
}
// A cut-gem edge: one strip per side, lit from the top left.
function fBevel(pts, d, edge) {
  const inn = fInset(pts, d);
  let s = "";
  pts.forEach((p, i) => {
    const j = (i + 1) % pts.length, nx = pts[j][1] - p[1], ny = p[0] - pts[j][0], L = Math.hypot(nx, ny) || 1;
    s += `<polygon points="${fPts([p, pts[j], inn[j], inn[i]])}" fill="${fShade(edge, (-(nx / L) * 0.6 - (ny / L) * 0.8) * 0.55)}"/>`;
  });
  return s + `<polygon points="${fPts(pts)}" fill="none" stroke="${fShade(edge, -0.55)}" stroke-width=".7" stroke-linejoin="round"/>`
    + `<polygon points="${fPts(inn)}" fill="none" stroke="${fShade(edge, 0.6)}" stroke-width=".35" opacity=".8"/>`;
}
// One crystal: base at (x, y), pointing at angle deg, length l, half-width w.
function fSpike(x, y, deg, l, w, edge) {
  const a = deg * Math.PI / 180, cx = Math.cos(a), sy = Math.sin(a);
  const T = [x + cx * l, y + sy * l], Lp = [x - sy * w, y + cx * w], R = [x + sy * w, y - cx * w], B = [x - cx * w * 1.4, y - sy * w * 1.4];
  return `<polygon points="${fPts([B, Lp, T])}" fill="${fShade(edge, 0.45)}"/><polygon points="${fPts([B, R, T])}" fill="${fShade(edge, -0.3)}"/>`
    + `<polygon points="${fPts([Lp, T, R])}" fill="none" stroke="${fShade(edge, -0.6)}" stroke-width=".5" stroke-linejoin="round"/>`;
}
function fSpikes(kind, edge) {
  let s = "";
  if (kind === "crystal") {
    [[4.5, 4.5, 225], [FW - 4.5, 4.5, 315], [FW - 4.5, FH - 4.5, 45], [4.5, FH - 4.5, 135]].forEach(([x, y, d]) => {
      s += fSpike(x, y, d - 24, 8.5, 2, edge) + fSpike(x, y, d + 24, 8.5, 2, edge) + fSpike(x, y, d, 13.5, 2.8, edge);
    });
    s += fSpike(FW / 2, 1, -90, 8.5, 3, edge) + fSpike(FW / 2, FH - 1, 90, 8.5, 3, edge);
  }
  if (kind === "shard") {
    [[14,0,-100,7],[30,0,-80,4],[52,0,-95,9.5],[78,0,-70,5.5],[FW,10,-35,8.5],[FW,40,5,5],[FW,70,-10,9],[FW,108,20,5.5],
     [FW-4,FH,60,9],[60,FH,95,5],[34,FH,85,8.5],[3,FH-2,140,9.5],[0,96,175,5.5],[0,62,190,9],[0,28,170,4.5],[2,3,225,8]]
      .forEach(([x, y, d, l]) => { s += fSpike(x, y, d, l, 1.5 + l * 0.13, edge); });
  }
  return s;
}
// The small gem between the stats: one facet line per tier, so rarity reads without color.
function fGem(tier, edge) {
  let s = `<svg class="rarity-gem" viewBox="0 0 20 20" aria-hidden="true"><polygon points="2,7 6,2 14,2 18,7 10,18" fill="${edge}"/><polygon points="2,7 6,2 10,7 10,18" fill="#fff" opacity=".45"/>`;
  for (let i = 1; i < tier; i++) { const x = 2 + 16 * i / tier; s += `<line x1="${x.toFixed(1)}" y1="${x < 6 || x > 14 ? 7 : 2}" x2="10" y2="18" stroke="#17142b" stroke-width=".9"/>`; }
  return s + `<path d="M2 7H18M2 7L6 2H14L18 7L10 18Z" fill="none" stroke="#17142b" stroke-width="1.7" stroke-linejoin="round"/></svg>`;
}
function cardFrame(rarity) {
  if (FRAMES[rarity]) return FRAMES[rarity];
  const r = DATA.rarities[rarity], edge = r?.color || "rgb(143,151,163)";
  const kind = FRAME_TIER[r?.frame] ? r.frame : "chip", pts = frameOutline(kind);
  let svg = `<svg class="frame" viewBox="-10 -10 115 155" aria-hidden="true">`;
  if (kind === "chip") svg += `<rect x=".9" y=".9" width="${FW - 1.8}" height="${FH - 1.8}" rx="7.2" fill="none" stroke="${edge}" stroke-width="1.8"/>`;
  else if (kind === "cut") svg += `<polygon points="${fPts(fInset(pts, 1))}" fill="none" stroke="${edge}" stroke-width="2"/><polygon points="${fPts(fInset(pts, 3.6))}" fill="none" stroke="${fShade(edge, 0.35)}" stroke-width=".6"/>`;
  else svg += fSpikes(kind, edge) + fBevel(pts, kind === "faceted" ? 3.2 : 4.2, edge);
  svg += `</svg>`;
  const extra = kind !== "shard" ? "" : `<svg class="cracks" viewBox="0 0 95 135" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="${edge}" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round" opacity=".9"><path d="M0 50 L12 47 L20 55 L31 52 L38 60"/><path d="M20 55 L23 66"/><path d="M95 72 L82 76 L74 70 L63 79 L57 76"/><path d="M74 70 L71 60"/></g></svg><div class="glint"></div>`;
  return (FRAMES[rarity] = {
    kind,
    clip: pts ? `clip-path:polygon(${pts.map(([x, y]) => `${(x / FW * 100).toFixed(2)}% ${(y / FH * 100).toFixed(2)}%`).join(",")})` : "",
    svg, gem: fGem(FRAME_TIER[kind], edge), extra,
  });
}

// ---------------------------------------------------------------------------
// Card markup
// ---------------------------------------------------------------------------
// A world's name as players read it (the Name column of data/factions.csv). Cards from no fracture
// are stored as "N/A" and shown with the fracture_none words ("Unbound").
const groupLabel = group => (group === "N/A" ? T("fracture_none") : DATA.factions[group]?.name || group);
const fractureLabel = c => groupsOf(c).map(groupLabel).join(" + ");

// Tribes (what a character is) sit in round badges and classes (what it does) in square ones, each with
// its picture from js/art-badges.js. A name with no picture shows its first letter.
function tagBadge(kind, name) {
  const g = badgeArt(TAG_ART, name) || `<text x="12" y="16.5" text-anchor="middle" font-size="12" font-weight="800" fill="#17142b">${esc(name[0] || "?")}</text>`;
  return `<svg class="tag ${kind} inked" viewBox="0 0 24 24" role="img" aria-label="${kind}: ${esc(name)}"><title>${esc(name)}</title>${g}</svg>`;
}
const tagsHTML = c => (c.type === "Character" && (c.tribes?.length || c.classes?.length))
  ? `<div class="tags"><span>${(c.tribes || []).map(t => tagBadge("tribe", t)).join("")}</span><span>${(c.classes || []).map(k => tagBadge("class", k)).join("")}</span></div>` : "";

// One line for every name. The name's width (in ems of the name's own font) goes on the card as
// --nw, and the style sheet shrinks a name wider than its box (never below half size); the box
// differs between the normal card and the phone table, so the sum is done there (.card .name span).
// Widths are measured once per name, and again if the card font arrives after the first cards.
// The one exception to one line: names listed here may run to two lines (the owner's choice).
const TWO_LINE_NAMES = new Set(["Shadow-Stitched Soldier"]);
let nameCtx = null;
const nameWidths = new Map();
document.fonts?.ready.then(() => nameWidths.clear());
document.fonts?.addEventListener?.("loadingdone", () => nameWidths.clear());
const nameFit = n => {
  let w = nameWidths.get(n);
  if (w == null) {
    nameCtx = nameCtx || document.createElement("canvas").getContext("2d");
    nameCtx.font = `800 100px ${getComputedStyle(document.body).fontFamily}`;
    // A two-line name only has to fit its widest word.
    const parts = TWO_LINE_NAMES.has(n) ? n.split(" ") : [n];
    w = Math.max(...parts.map(t => nameCtx.measureText(t).width)) / 100;
    nameWidths.set(n, w);
  }
  return `;--nw:${w.toFixed(3)}`;
};

// Level Up progress on the table: stars for the levels gained. Null for a card that doesn't level.
function levelPips(c) {
  const lv = c.levelUpCount || 0;
  if (c.type !== "Character" || !(lv > 0 || hasSkill(c, "Level Up"))) return null;
  const cap = levelCap(c);
  return cap === Infinity ? { title: `Level ${lv}`, stars: `Lv ${lv}` }
    : { title: `Level ${lv} of ${cap}`, stars: `${"★".repeat(Math.min(lv, cap))}${"☆".repeat(Math.max(0, cap - lv))}` };
}

// opts: field (a character on the table: its stats now), costOverride, and pop on the pop-up table
// ("flat": lying on the tilted table, "up": the same, its character standing on it, js/popup.js).
function cardHTML(c, opts = {}) {
  const edge = DATA.rarities[c.rarity]?.color || "#8f97a3";
  const fc = DATA.factions[c.group]?.color || "#7a6d5c";
  const drawn = LINE_ART[c.artKey] ? artTag(opts.pop === "up" ? c.artKey + "__land" : c.artKey) : "";   // drawn in code (js/art-kit.js)
  const art = drawn ? null : artFor(c.artKey);   // no drawing yet: a painted picture, or the fracture's symbol
  const skills = (c.skills || []).map(s => `<span>${skillIconHTML(DATA.skills[s])}${esc(s)}</span>`).join("");
  const skillLen = (c.skills || []).reduce((n, s) => n + s.length + 2, 0);   // letters: a long list takes two smaller lines on the phone
  let statsHTML = "";
  if (c.type === "Character" || c.type === "Equipment") {
    if (opts.field) {
      const st = stats(c), raw = rawStats(c);
      const hpLow = c.currentHealth < (c.baseHealth ?? c.health);
      statsHTML = `<div class="stats"><span class="a${st.a > c.attack ? " up" : ""}">${st.a}</span><span class="h${hpLow ? " low" : ""}${st.h > c.currentHealth ? " up" : ""}">${Math.max(0, raw.h) + drainHold(c.uid)}</span></div>`;   // drainHold: a blow not landed yet (js/suspense.js)
    } else {
      const g = grieveBonus(c);   // Soul Shepard grows even in the hand
      statsHTML = `<div class="stats"><span class="a${g.a ? " up" : ""}">${c.attack + g.a}</span><span class="h${g.h ? " up" : ""}">${c.health + g.h}</span></div>`;
    }
  }
  const cost = opts.costOverride ?? c.manaCost;
  // Level Up progress on the table: stars for levels gained, and a glow that grows with them.
  const lv = opts.field && c.type === "Character" ? c.levelUpCount || 0 : 0;
  const levels = opts.field ? levelPips(c) : null;
  const pips = levels ? `<div class="level-pips" title="${levels.title}">${levels.stars}</div>` : "";
  const fr = cardFrame(c.rarity);
  return `<div class="card framed f-${fr.kind}${lv ? " lv" + Math.min(lv, 3) : ""}${LINE_ART_FULL.has(c.artKey) ? " full-art" : ""}${opts.pop ? ` pop${opts.pop === "up" ? " up" : ""}` : ""}" style="--edge:${edge};--fc:${fc}${nameFit(c.name)}"><div class="shape"><div class="face" style="${fr.clip}">
    ${medal(c.group)}${groupsOf(c).length > 1 ? medal(groupsOf(c)[1], "medal second") : ""}
    ${opts.field ? "" : `<div class="cost">${cost}</div>`}
    <div class="name${TWO_LINE_NAMES.has(c.name) ? " two" : ""}"><span>${esc(c.name)}</span></div>
    <div class="art${drawn ? " drawn" : ""}">${drawn || (art ? `<img src="${esc(art)}" alt="">` : glyph(c.group))}</div>
    ${tagsHTML(c)}
    <div class="skills${skillLen > 14 ? " many" : ""}${(c.skills || []).length > 2 ? " three" : ""}">${skills}</div>
    ${opts.field && c.equipped?.length ? `<div class="equip-count" title="Equipped">●${c.equipped.length}</div>` : ""}
    ${pips}
    ${statsHTML}
    ${fr.gem}${fr.extra}
  </div>${fr.svg}</div></div>`;
}
