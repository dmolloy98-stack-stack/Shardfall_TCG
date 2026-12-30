// The campaign's star map, drawn on a canvas: broken worlds around a shattered shard, smoke coming out
// of the cracks between them, what happens when a world is mended, and the ending. It only draws and
// moves; which worlds are beaten and open, the words and the buttons are js/campaign.js. The worlds'
// pictures are js/art-worlds.js; the shards falling behind it are the menu's (js/storm.js).
//
// The map is 1280 x 720 of its own units, scaled to fit the screen; the sky, the cracks and the smoke
// carry on past its edges. At rest it moves slowly. With Heavy effects off or reduced motion it holds
// still at rest, but a mending always plays (it happens once, and it is the player's reward): then
// reduced motion leaves out the shaking, the flash and the worlds being thrown outward.
//
//   const map = startStarMap(canvas, { stops, mended, open, leader, on });
//     stops    each world's { world, champion, map: { x, y, size, cracks: [[angle, length, width], ...] } }
//     mended   a list of true and false, one for each stop; open(mended) gives the same for "can be fought"
//     leader   the champion that walks the map (the player's deck's)
//     on       what to tell the screen: start(i), done(i), healed(), shaking(), boom(), ended(), left() (the map was closed)
//   map.mend(i)   mends one world        map.finale()   plays the ending        map.skip()   jumps to its end
const STAR_MAP = { w: 1280, h: 720, x: 640, y: 335 };        // its size, and where the shard is
const STAR_TIMES = { healed: 3.4, boom: 6.4, ended: 13.8 };  // the ending, in seconds: whole for a while, then it shakes, breaks, and goes dark

function startStarMap(cv, { stops, mended, open, leader, on = {} }) {
  const ctx = cv.getContext("2d"), TAU = Math.PI * 2, { x: CX, y: CY } = STAR_MAP, N = stops.length;
  const gentle = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = v => Math.max(0, Math.min(1, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); }, lerp = (a, b, k) => a + (b - a) * k;
  const rand = Math.random, tell = (what, ...a) => on[what]?.(...a);
  // The same "random" numbers every time, for shapes that must not change from one frame to the next.
  let seed = 1;
  const same = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---- the size of the screen
  let scale = 1, left = 0, top = 0, dpr = 1, wide = 0, high = 0;
  function fit() {
    wide = cv.clientWidth || innerWidth; high = cv.clientHeight || innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(wide * dpr); cv.height = Math.round(high * dpr);
    scale = Math.min(wide / STAR_MAP.w, high / STAR_MAP.h); left = (wide - STAR_MAP.w * scale) / 2; top = (high - STAR_MAP.h * scale) / 2;
  }
  const cover = color => { ctx.fillStyle = color; ctx.fillRect(-left / scale - 20, -top / scale - 20, wide / scale + 40, high / scale + 40); };

  // ---- pictures: each drawing is turned into one ready image, which a phone moves far more easily
  const picture = (svg, box, size) => {
    const pic = { box, img: null }, im = new Image();
    im.onload = () => {
      const k = Math.max(0.5, size * scale * dpr), c = document.createElement("canvas");
      c.width = Math.ceil(box.w * k); c.height = Math.ceil(box.h * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      pic.img = c; draw();
    };
    im.src = `data:image/svg+xml,${encodeURIComponent(svg.replace("<svg ", `<svg width="${box.w * 2}" height="${box.h * 2}" `))}`;
    return pic;
  };
  const show = (pic, x, y, s = 1, turn = 0, alpha = 1) => {
    if (!pic.img || alpha <= 0) return;
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(turn);
    ctx.drawImage(pic.img, -pic.box.x * s, -pic.box.y * s, pic.box.w * s, pic.box.h * s); ctx.restore();
  };
  fit();
  const worlds = stops.map(st => Object.fromEntries(Object.keys(WORLD_PICTURES).map(k => [k, picture(worldPicture(st.world, st.champion, k), WORLD_BOX, st.map.size)])));
  const heart = Object.fromEntries([0, 1, 2, "whole"].map(k => [k, picture(heartPicture(k), HEART_BOX, 1)]));
  const traveler = picture(travelerPicture(leader), { w: 340, h: 440, x: 170, y: 280 }, 0.5);

  // ---- the cracks: each world has its own, from the shard (0) to its tip (1), with side branches
  const crackLine = (x, y, a, len, width, s) => {
    seed = s;
    const n = Math.max(5, Math.round(len / 48)), pts = [];
    for (let i = 0, off = 0; i <= n; i++) {
      const t = i / n;
      off = i ? off * 0.35 + (same() - 0.5) * 46 : 0;
      pts.push([x + Math.cos(a) * len * t - Math.sin(a) * off, y + Math.sin(a) * len * t + Math.cos(a) * off, width * (1 - t) * (0.6 + same() * 0.8)]);
    }
    return { pts, a };
  };
  const cracks = stops.flatMap((st, own) => st.map.cracks.map(([a, len, width], k) => {
    const c = { ...crackLine(CX, CY, a, len, width, 500 + own * 97 + k * 389), own }, last = c.pts.length - 1;
    c.branches = [2, 4, 6, 9].filter(i => i < last).map((i, q) => {
      const at = i / last, side = a + (q % 2 ? -1 : 1) * (0.55 + ((own + q) % 3) * 0.18);
      return { ...crackLine(c.pts[i][0], c.pts[i][1], side, len * 0.26 * (1 - at) + 50, width * 0.42, 900 + own * 31 + q * 7 + k * 53), at };
    });
    return c;
  }));
  // The part of a crack that is still open, as far as `end`, closing to a point there.
  const openPart = (c, end) => {
    const n = c.pts.length - 1, out = [];
    if (end <= 0.01) return out;
    for (let i = 0; i <= n; i++) {
      if (i / n < end) { out.push([...c.pts[i], i / n]); continue; }
      const p = c.pts[Math.max(0, i - 1)], q = c.pts[i], k = (end - (i - 1) / n) * n;
      out.push([lerp(p[0], q[0], k), lerp(p[1], q[1], k), 0, end]); break;
    }
    return out.map(([x, y, w, t]) => [x, y, w * Math.min(1, (end - t) * 5), Math.min(1, (end - t) * 6)]);
  };
  const fillCrack = (pts, a, grow, width, color) => {
    if (pts.length < 2) return;
    const nx = -Math.sin(a), ny = Math.cos(a), side = s => ([x, y, w, g]) => ctx.lineTo(x + s * nx * (w * width + grow * g), y + s * ny * (w * width + grow * g));
    ctx.fillStyle = color; ctx.beginPath(); pts.forEach(side(1)); pts.slice().reverse().forEach(side(-1)); ctx.fill();
  };
  const pointAt = (c, t) => {
    const n = c.pts.length - 1, i = Math.min(n - 1, Math.floor(t * n)), k = t * n - i, p = c.pts[i], q = c.pts[i + 1];
    return [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
  };

  // ---- the smoke: soft puffs in gray, green and purple. It is the unknown thing (docs/world.md)
  const puff = (dark, mid, light, s) => {
    const c = document.createElement("canvas"), g = c.getContext("2d");
    c.width = c.height = 160; seed = s; same(); same();
    const blob = (x, y, r, color) => { const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, color); d.addColorStop(0.55, color); d.addColorStop(1, color.slice(0, 7) + "00"); g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 8 + same() * 36; blob(80 + Math.cos(a) * d * 1.15, 80 + Math.sin(a) * d * 0.8, 15 + same() * 17, (i % 3 ? dark : mid) + "66"); }
    for (let i = 0; i < 7; i++) { const a = same() * TAU, d = same() * 30; blob(72 + Math.cos(a) * d, 68 + Math.sin(a) * d * 0.7, 8 + same() * 11, (i % 3 ? mid : light) + "55"); }
    return c;
  };
  const PUFFS = [puff("#454b5e", "#737a90", "#a3a9b8", 11), puff("#2b5a43", "#4f955f", "#8fce8a", 23), puff("#452a70", "#7a4db0", "#b48be0", 37), puff("#343849", "#5d6478", "#8b91a4", 51)];
  let smoke = [];
  const addSmoke = (x, y, own, o = {}) => smoke.push({
    x, y, own, k: Math.floor(rand() * PUFFS.length), vx: (rand() - 0.5) * 16 + (x - CX) * 0.012, vy: -9 - rand() * 18,
    r: 22 + rand() * 20, grow: 15 + rand() * 15, life: 0, max: 3.2 + rand() * 2.6, turn: rand() * TAU, spin: (rand() - 0.5) * 0.5, sway: rand() * TAU, front: rand() < 0.3, alpha: 1, ...o });

  // ---- where everything stands. For each world: mend 0 torn to 1 whole, lit 0 dark to 1 open, seal 0 its crack open to 1 closed
  const flag = v => (v ? 1 : 0), count = () => mended.filter(Boolean).length;
  let mend, lit, seal, joined, fed, whole;   // joined: how far the shard is back together; fed: how much smoke is inside it
  const settle = () => { mend = mended.map(flag); seal = mended.map(flag); lit = open(mended).map((v, i) => flag(v || mended[i])); joined = fed = count() / N; whole = flag(count() === N); };
  const chips = Array.from({ length: 30 }, (_, i) => ({ a: i * 2.4 + 0.4, r: 115 + (i * 37) % 90, s: 0.3 + (i * 7 % 10) * 0.045, turn: i * 1.7, color: ["#c0a8ea", "#4fdcae", "#6c9cff"][i % 3], own: Math.floor(i * N / 30), in: 0 }));
  const settleChips = () => chips.forEach(c => { c.in = flag(c.own < count()); });
  settle(); settleChips();
  let hero = Math.max(0, mended.lastIndexOf(true)), heroFrom = hero, heroT = 1;
  let act = null, end = null, now = 0, last = 0, raf = 0, rings = [], sparks = [], bits = [], due = 0;
  const playing = () => !!(act || end);
  const resting = () => gentle || document.documentElement.classList.contains("light-fx") || document.documentElement.classList.contains("doze");

  // ---- one moment of time
  function step(dt) {
    now += dt; due += dt * 52;
    while (due > 1) {
      due--;
      if (end && (!end.boom || end.t > STAR_TIMES.boom + 5)) continue;
      const live = cracks.filter(c => seal[c.own] < 1), c = live[Math.floor(rand() * live.length)];
      if (!c) continue;
      const t = rand() ** 1.3 * (1 - seal[c.own]) * 0.95;
      if (t > 0.03) addSmoke(...pointAt(c, t), c.own);
    }
    for (const s of smoke) {
      s.life += dt; s.turn += s.spin * dt;
      if (s.pull) {   // dragged into the shard, circling it
        const dx = CX - s.x, dy = CY - s.y, d = Math.hypot(dx, dy) || 1;
        s.vx = lerp(s.vx, dx / d * 520 - dy / d * 160, Math.min(1, dt * 4)); s.vy = lerp(s.vy, dy / d * 520 + dx / d * 160, Math.min(1, dt * 4));
        s.r = Math.max(6, s.r - 14 * dt); if (d < 46) s.life = Infinity;
      } else { s.r += s.grow * dt; s.vx += Math.sin(now * 1.4 + s.sway) * 10 * dt; }
      if (s.burst) { s.vx *= 1 - 1.1 * dt; s.vy *= 1 - 1.1 * dt; }
      s.x += s.vx * dt; s.y += s.vy * dt;
    }
    smoke = smoke.filter(s => s.life < s.max);
    rings = rings.filter(r => (r.t += dt) < r.d);
    for (const p of sparks) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; }
    sparks = sparks.filter(p => p.t < 1);
    heroT = Math.min(1, heroT + dt / 1.1);
    if (act) stepMend(dt);
    if (end) stepEnd(dt);
  }
  function stepMend(dt) {
    const { i, from } = act, { x, y } = stops[i].map, t = act.t += dt;
    mend[i] = clamp(t / 1.2) * 0.999;                       // 1. the world slams together
    if (t > 0.66 && !act.hit) {
      act.hit = true; rings.push({ x, y, t: 0, d: 0.9, r: 190 });
      for (let k = 0; k < 34; k++) { const a = rand() * TAU, v = 80 + rand() * 220; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, t: 0 }); }
    }
    if (t > 1.3) {                                           // 2. light runs down its crack, and the smoke is dragged into the shard
      seal[i] = ease((t - 1.3) / 1.9);
      if (!act.pull) { act.pull = true; for (const s of smoke) if (s.own === i || from === N - 1) { s.pull = true; s.max = s.life + 3; } }
    }
    if (t > 3) {                                             // 3. the shard pulls itself together
      joined = fed = lerp(from / N, (from + 1) / N, ease((t - 3) / 1.1));
      for (const c of chips) if (c.own === from) c.in = clamp((t - 3) / 0.8);
      if (from === N - 1) whole = clamp((t - 3.7) / 0.4);
    }
    if (t > 3.9 && !act.ring) { act.ring = true; rings.push({ x: CX, y: CY, t: 0, d: 1.1, r: 330 }); }
    if (t > 4.4) { mend[i] = 1; const after = open(mended.map((v, k) => v || k === i)); lit = lit.map((v, k) => (after[k] ? Math.max(v, clamp((t - 4.4) / 0.6)) : v)); }   // 4. the next worlds light up
    if (t > 5) finishMend();
  }
  function finishMend() {
    const { i } = act;
    mended[i] = true; act = null; settle(); settleChips(); hero = i; heroT = 1;
    tell("done", i);
  }
  function stepEnd(dt) {
    const t = end.t += dt, once = k => !end[k] && (end[k] = true);
    if (once("told")) { tell("healed"); rings.push({ x: CX, y: CY, t: 0, d: 2, r: 760 }); for (const s of smoke) s.pull = true; }
    if (t > STAR_TIMES.healed && once("shaking")) tell("shaking");
    if (t > STAR_TIMES.boom && once("boom")) {
      tell("boom"); fed = joined = whole = 0;
      rings.push({ x: CX, y: CY, t: 0, d: 1.1, r: 900 });
      if (t > STAR_TIMES.boom + 2) return;   // skipped: straight to the dark
      bits = Array.from({ length: 46 }, (_, i) => { const a = rand() * TAU, v = 260 + rand() * 760; return { x: CX, y: CY + (rand() - 0.5) * 200, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: 0.7 + rand() * 2.2, turn: rand() * TAU, spin: (rand() - 0.5) * 12, color: ["#c0a8ea", "#f3c6ff", "#6c9cff", "#4fdcae", "#ffe88a"][i % 5] }; });
      for (let i = 0; i < 140; i++) { const a = rand() * TAU, v = 60 + rand() ** 0.7 * 640; addSmoke(CX, CY, -1, { burst: true, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, r: 30 + rand() * 50, grow: 40, max: 3.6 + rand() * 4, front: i % 4 === 0, alpha: 1.2 }); }
    }
    if (end.boom) {   // every crack tears open again, and every world splits
      const b = t - STAR_TIMES.boom;
      seal = seal.map(() => 1 - ease((b - 0.1) / 1)); mend = mend.map(() => 1 - ease((b - 0.35) / 0.5));
      for (const p of bits) { p.x += p.vx * dt; p.y += p.vy * dt; p.turn += p.spin * dt; }
    }
    if (t > STAR_TIMES.ended && once("over")) tell("ended");
  }

  // ---- drawing
  const shape = pts => { ctx.beginPath(); for (const p of pts) ctx.lineTo(...p); ctx.closePath(); };
  const splinter = (pts, x, y, turn, s, color, line) => { ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(s, s); shape(pts); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = "#17142b"; ctx.lineWidth = line; ctx.stroke(); ctx.restore(); };
  const CHIP = [[-6, 18], [-11, -8], [0, -26], [10, -8], [6, 18]], BIT = [[-9, 16], [-13, -8], [2, -26], [12, -4], [5, 18]];
  function drawCracks() {
    const width = 1 - 0.35 * count() / N, layers = [["#493371", 7], ["#7d5bb5", 4], ["#6c9cff", 2], ["#05060f", 0]];
    for (const [color, grow] of layers) for (const c of cracks) {
      const to = 1 - seal[c.own];
      fillCrack(openPart(c, to), c.a, grow, width, color);
      for (const b of c.branches) fillCrack(openPart(b, clamp((to - b.at) * 5)), b.a, grow, width, color);
    }
    for (const c of cracks) {   // the gold scar a closed crack leaves, and the light that draws it
      const from = 1 - seal[c.own];
      if (from >= 1) continue;
      const fresh = act?.i === c.own || (end && !end.boom), line = (color, w) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); };
      ctx.save(); ctx.globalAlpha = fresh ? 1 : 0.6;
      ctx.beginPath(); for (let k = 0; k <= 40; k++) ctx.lineTo(...pointAt(c, Math.min(0.999, lerp(from, 1, k / 40))));
      if (fresh) line("rgba(247, 200, 76, 0.28)", 18);
      line("#d9962b", fresh ? 6 : 3); line("#ffe88a", fresh ? 3 : 1.3);
      if (from > 0.01 && !end?.boom) { ctx.globalAlpha = 1; for (const [r, color] of [[26, "rgba(255, 232, 138, 0.35)"], [14, "#ffe88a"], [7, "#fff"]]) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(...pointAt(c, from), r, 0, TAU); ctx.fill(); } }
      ctx.restore();
    }
  }
  function drawWorld(i, still) {
    const { x, y: y0, size: s } = stops[i].map, y = y0 + (still ? 0 : Math.sin(now * 1.1 + i * 1.7) * 3), pics = worlds[i];
    if (lit[i] < 1) show(pics.dark, x, y, s);
    if (!lit[i]) return;
    const gap = 1 - ease(mend[i] / 0.55), heal = ease((mend[i] - 0.5) / 0.2);
    ctx.save(); ctx.globalAlpha *= lit[i];
    if (heal < 1) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s * (0.15 + 0.85 * gap), s);
      for (const [color, pts] of WORLD_GAP) { shape(pts); ctx.fillStyle = artColor(color); ctx.fill(); }
      ctx.restore();
      show(pics.left, x + lerp(2, -7, gap) * s, y - 3 * gap * s, s, -0.05 * gap);
      show(pics.right, x + lerp(-8, 17, gap) * s, y + 9 * gap * s, s, 0.1 * gap);
    }
    show(pics.whole, x, y, s, 0, heal);
    ctx.restore();
  }
  const heartEdge = (() => { const a = HEART_TURN * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return HEART_EDGE.map(([x, y]) => [(x * c - y * s) * HEART_SCALE, (x * s + y * c) * HEART_SCALE]); })();
  function drawHeart(shake, still) {
    const loose = 1 - joined, beat = still ? 0 : Math.sin(now * 2) * 3, sx = CX + shake * (rand() - 0.5) * 14, sy = CY + shake * (rand() - 0.5) * 14, z = 0.35 + 0.65 * loose + shake * 0.7;
    for (const [r, q, color] of [[150 + beat, 78, "#493371"], [118 + beat, 62, "#7d5bb5"], [88 + beat, 46, "#6c9cff"], [60, 32, "#9df2f6"]]) {
      shape(Array.from({ length: 22 }, (_, i) => { const a = i * Math.PI / 11 + 0.1, k = (i % 2 ? q : r * (0.8 + (i * 7 % 5) * 0.09)) * z; return [CX + Math.cos(a) * k, CY + Math.sin(a) * k * 1.15]; }));
      ctx.fillStyle = color; ctx.fill();
    }
    if (whole < 1) for (const [part, dx, dy, turn] of [[2, -20, 40, -0.17], [0, 24, -40, 0.17], [1, 0, 0, 0]]) show(heart[part], sx + dx * loose, sy + dy * loose, 1, turn * loose);
    show(heart.whole, sx, sy, 1, 0, whole);
    if (fed > 0) {   // what it has swallowed, turning inside
      ctx.save(); ctx.translate(sx, sy); shape(heartEdge); ctx.save(); ctx.clip(); ctx.globalAlpha = fed * 0.72;
      for (let i = 0; i < 14; i++) { const a = now * (0.5 + (i % 3) * 0.22) + i * 2.1, r = 34 + (i % 4) * 9; ctx.drawImage(PUFFS[i % 4], Math.cos(a) * 24 - r, Math.sin(a * 0.8 + i) * 95 - r, r * 2, r * 2); }
      ctx.restore();
      if (whole) { shape(heartEdge); ctx.strokeStyle = "#17142b"; ctx.lineWidth = 7 * whole; ctx.stroke(); }
      ctx.restore();
    }
    for (const c of chips) if (c.in < 1) {
      const a = c.a + (still ? 0 : now * 0.05), r = c.r * (1 - ease(c.in)) * (1 - 0.1 * joined);
      splinter(CHIP, CX + Math.cos(a) * r * 1.5, CY + Math.sin(a) * r, c.turn + (still ? 0 : now * 0.4), c.s, c.color, 4);
    }
  }
  function drawSmoke(front, alpha, only = () => true) {
    for (const s of smoke) {
      if ((front != null && s.front !== front) || !only(s)) continue;
      const t = s.life / s.max;
      ctx.save(); ctx.globalAlpha = clamp(Math.min(1, t * 5) * (1 - t) * alpha * s.alpha); ctx.translate(s.x, s.y); ctx.rotate(s.turn);
      ctx.drawImage(PUFFS[s.k], -s.r, -s.r, s.r * 2, s.r * 2); ctx.restore();
    }
  }
  function drawHero() {
    const spot = i => [stops[i].map.x + 42 * stops[i].map.size, stops[i].map.y + 14], a = spot(heroFrom), b = spot(hero), k = ease(heroT);
    show(traveler, lerp(a[0], b[0], k), lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * 120, 0.48);
  }
  const nextSky = crackLine(CX, 50, 1.62, 480, 20, 4242);   // the crack that opens after the ending
  nextSky.branches = [2, 4, 6, 8].map((i, q) => crackLine(nextSky.pts[i][0], nextSky.pts[i][1], 1.62 + (q % 2 ? -1 : 1) * 0.9, 190 - q * 30, 9, 4300 + q));
  function draw() {
    const still = !playing() && resting(), boom = end?.boom ? end.t - STAR_TIMES.boom : -1;
    const glow = end && boom < 0 ? Math.min(ease(end.t / 1.2), 1 - ease((end.t - STAR_TIMES.healed) / 1.6)) : 0;
    let shake = 0;
    if (!gentle) shake = end && boom < 0 ? ease((end.t - STAR_TIMES.healed) / (STAR_TIMES.boom - STAR_TIMES.healed - 0.2)) : boom > 0 ? Math.max(0, 0.9 - boom) : act && act.t > 0.62 && act.t < 0.95 ? 0.25 : 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, wide, high);
    ctx.translate(left, top); ctx.scale(scale, scale); ctx.lineJoin = ctx.lineCap = "round";
    if (shake) ctx.translate((rand() - 0.5) * 12 * shake, (rand() - 0.5) * 12 * shake);
    if (glow > 0) {
      ctx.save(); ctx.globalAlpha = glow;
      const g = ctx.createRadialGradient(CX, CY, 40, CX, CY, 760);
      g.addColorStop(0, "rgba(255, 226, 130, 0.75)"); g.addColorStop(0.35, "rgba(247, 170, 90, 0.38)"); g.addColorStop(1, "rgba(90, 120, 220, 0.22)"); cover(g);
      ctx.fillStyle = "rgba(255, 232, 138, 0.13)";
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + now * 0.06; shape([[CX, CY], [CX + Math.cos(a) * 1100, CY + Math.sin(a) * 1100], [CX + Math.cos(a + 0.2) * 1100, CY + Math.sin(a + 0.2) * 1100]]); ctx.fill(); }
      ctx.restore();
    }
    if (boom < 5) {
      drawCracks(); drawSmoke(false, 0.85);
      if (boom < 0) drawHeart(end ? shake : 0, still);
      const push = boom > 0 && !gentle ? 70 * (1 - Math.exp(-boom * 1.6)) + boom * 6 : 0;
      stops.forEach((st, i) => { const dx = st.map.x - CX, dy = st.map.y - CY, d = Math.hypot(dx, dy) || 1; ctx.save(); ctx.translate(dx / d * push, dy / d * push); drawWorld(i, still); ctx.restore(); });
      if (boom < 0) drawHero();
    }
    if (end && boom < 0 && end.t > STAR_TIMES.healed + 0.3) {   // it breaks from the inside
      const reach = 170 * clamp((end.t - STAR_TIMES.healed - 0.3) / 2.5); seed = 31;
      ctx.save(); ctx.translate(CX, CY); shape(heartEdge); ctx.clip(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2 + (end.t - STAR_TIMES.healed) * 1.3;
      for (let i = 0; i < 9; i++) { let a = same() * TAU, r = 0; ctx.beginPath(); ctx.moveTo(0, 0); while (r < reach) { r += 26; a += (same() - 0.5) * 0.9; ctx.lineTo(Math.cos(a) * r * 0.6, Math.sin(a) * r); } ctx.stroke(); }
      ctx.restore();
    }
    drawSmoke(true, 0.5);
    for (const r of rings) { const k = r.t / r.d; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = "#ffe88a"; ctx.lineWidth = 14 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * ease(k), r.r * 0.72 * ease(k), 0, 0, TAU); ctx.stroke(); ctx.restore(); }
    for (const p of sparks) { ctx.save(); ctx.globalAlpha = 1 - p.t; ctx.fillStyle = "#ffe88a"; ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, TAU); ctx.fill(); ctx.restore(); }
    if (boom < 0) return;
    if (boom > 3.6) { ctx.save(); ctx.globalAlpha = clamp((boom - 3.6) / 1.4); cover("#07060f"); ctx.restore(); drawSmoke(null, 0.55, s => s.burst); }
    for (const b of bits) splinter(BIT, b.x, b.y, b.turn, b.s, b.color, 3);
    if (boom < 1) { ctx.save(); ctx.globalAlpha = (1 - boom) ** 2 * (gentle ? 0.3 : 1); cover("#fffbe8"); ctx.restore(); }
    if (boom > 5.2) {
      const g = ease((boom - 5.2) / 1.8);
      for (const [color, grow] of [["#5a2340", 7], ["#a5303a", 4], ["#ffb35c", 2], ["#000", 0]]) { fillCrack(openPart(nextSky, g), nextSky.a, grow, 1, color); nextSky.branches.forEach((b, i) => fillCrack(openPart(b, clamp(g * 1.6 - 0.3 - i * 0.08)), b.a, grow, 1, color)); }
    }
  }

  // ---- the clock. It stops by itself when the map leaves the page, or has nothing to move
  function frame(t) {
    raf = 0;
    if (!cv.isConnected) { removeEventListener("resize", resized); tell("left"); return; }
    step(Math.min(0.05, (t - last) / 1000 || 0)); last = t; draw();
    if (end?.over ? smoke.length : playing() || !resting()) raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf && cv.isConnected) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const resized = () => { if (!cv.isConnected) removeEventListener("resize", resized); else { fit(); draw(); } };
  addEventListener("resize", resized);
  for (let i = 0; i < 80; i++) step(0.05);   // smoke already in the air
  go();
  return {
    go, playing,
    mend(i) { if (playing() || mended[i]) return; heroFrom = hero; hero = i; heroT = heroFrom === i ? 1 : 0; act = { i, from: count(), t: heroFrom === i ? -0.5 : -1.1 }; tell("start", i); go(); },
    finale() { if (!playing() && count() === N) { end = { t: 0 }; go(); } },
    skip() { if (act) finishMend(); else if (end && !end.over) { end.told = end.shaking = true; end.t = STAR_TIMES.ended; bits = []; } go(); },
  };
}
