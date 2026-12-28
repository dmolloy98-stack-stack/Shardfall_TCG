// How characters attack on the pop-up table (js/popup.js). Each world has one move, and each champion
// its own (the owner's idea, 24 Dec 2026). Looks only: the rules have already played the fight out.
//
// The figure that moves is a copy (an "actor") in the effects layer, so the board can be redrawn under
// it at any time; the real one is hidden until the copy is home (U.popAway). Everything a blow sets off
// (the number, the burst, the cards falling) waits for it as it does on the flat table: popAttack sets
// U.lungeWind so that js/table-effects.js lands the blow at the moment the move does.
//
// A move is WORLD_MOVES[world] or CHAMPION_MOVES[CardID]: { hit, go(A, T), back(A, T) }.
//   hit   ms from its start to the blow, back in how it goes home; both are plain scheduled animations
//   A     the actor: el (moves over the table), lift (moves up off it), fig (the figure itself)
//   T     the target, seen from the attacker's feet: x, y (its feet), gx, gy (where to stand to strike it),
//         up (-1 when it is up the table, 1 when it is down)
// A champion also has quick: { hit, go }, for every attack that isn't its first of the match and
// doesn't finish anyone off.

// Runs an animation on el, starting at ms `at` from now and lasting `ms`.
const popPlay = (el, at, ms, frames, easing = "ease-out", fill = "forwards") => el.animate(frames, { delay: at, duration: ms, easing, fill });
const popTo = (x, y) => ({ translate: `${x.toFixed(1)}px ${y.toFixed(1)}px` });
const popSpring = () => getComputedStyle(document.documentElement).getPropertyValue("--la-spring") || "ease-out";
// Little hops along the way from p to q.
function popHops(A, at, ms, p, q, n, high) {
  popPlay(A.el, at, ms, [popTo(...p), popTo(...q)], "linear");
  popPlay(A.lift, at, ms, Array.from({ length: n * 2 + 1 }, (_, i) => ({ ...popTo(0, i % 2 ? -high : 0), easing: i % 2 ? "ease-in" : "ease-out" })), "linear");
}
// The parts of the picture that strike do (the sword swings, the paw swipes), timed so they land at `hit`.
const popStrike = (A, hit) => later(Math.max(0, hit - 190), () => { A.el.classList.remove("strike"); void A.el.offsetWidth; A.el.classList.add("strike"); });
const popMood = (A, mood) => { const key = `${A.c.artKey}__${mood}`; A.fig.innerHTML = artTag(key); A.fig.style.setProperty("--pp", figureImage(key, "paper")); };
// A paper thing beside the actor (feet at 0, 0), for ms.
function popThing(A, html, w, h, ms, css = "") {
  const e = document.createElement("div");
  e.className = "pop-thing"; e.innerHTML = html;
  e.style.cssText = `left:${A.x - w / 2}px;top:${A.y - h}px;width:${w}px;height:${h}px;${css}`;
  fxLayer().appendChild(e);
  setTimeout(() => e.remove(), ms);
  return e;
}
const popRing = (A, x, y, color, size, at) => later(at, () => fxDiv("pop-ring", `left:${A.x + x}px;top:${A.y + y}px;--c:${color};--size:${size}px`, 520));

const WORLD_MOVES = {
  // Simple: marches over in hops and bonks.
  Simple: { hit: 520,
    go(A, T) {
      popPlay(A.fig, 0, 400, [-6, 6, -6, 6, 0].map(r => ({ rotate: `${r}deg` })), "linear");
      popHops(A, 0, 400, [0, 0], [T.gx, T.gy], 3, 20);
      popPlay(A.fig, 400, 130, [{ rotate: "0deg" }, { rotate: `${T.side * 14}deg` }, { rotate: `${T.side * -20}deg` }], "ease-in");
      popPlay(A.fig, 540, 200, [{ rotate: `${T.side * -20}deg` }, { rotate: "0deg" }]);
    },
    back(A, T) { popHops(A, 0, 340, [T.gx, T.gy], [0, 0], 3, 16); return 340; } },
  // Wild: a flip through the air, down on the target with a stomp.
  Wild: { hit: 560,
    go(A, T) {
      popPlay(A.fig, 0, 120, [{ scale: "1 1" }, { scale: "1.18 .74" }]);
      popPlay(A.fig, 120, 440, [{ scale: "1 1", rotate: "0deg" }, { scale: "1 1", rotate: `${T.side * -360}deg` }], "ease-in-out");
      popPlay(A.el, 120, 440, [popTo(0, 0), popTo(T.gx, T.gy)], "linear");
      popPlay(A.lift, 120, 440, [popTo(0, 0), { ...popTo(0, -190), easing: "cubic-bezier(.6,0,1,.7)" }, popTo(0, 0)], "ease-out");
      popPlay(A.fig, 560, 280, [{ scale: "1.32 .62" }, { scale: ".92 1.1" }, { scale: "1 1" }]);
      popRing(A, T.gx, T.gy, "#f7c84c", 170, 550);
    },
    back(A, T) { popHops(A, 0, 400, [T.gx, T.gy], [0, 0], 2, 70); return 400; } },
  // Undead: sinks into the ground, and claws up beside the target.
  Undead: { hit: 620,
    go(A, T) {
      A.lift.classList.add("dig");
      popPlay(A.fig, 0, 330, [{ translate: "0 0" }, { translate: "-3px 4%" }, { translate: "3px 10%" }, { translate: "-3px 20%" }, { translate: "0 112%" }], "ease-in");
      later(60, () => worldBits(A.x, A.y, "Undead", 4, 0.6));
      popPlay(A.el, 400, 1, [popTo(0, 0), popTo(T.gx, T.gy)]);
      popPlay(A.fig, 440, 180, [{ translate: "0 112%" }, { translate: "0 -12%", offset: 0.75 }, { translate: "0 0" }], "cubic-bezier(.2,.8,.3,1)");
      later(440, () => worldBits(A.x + T.gx, A.y + T.gy, "Undead", 6, 0.8));
    },
    back(A, T) {
      popPlay(A.fig, 0, 220, [{ translate: "0 0" }, { translate: "0 112%" }], "ease-in");
      popPlay(A.el, 225, 1, [popTo(T.gx, T.gy), popTo(0, 0)]);
      popPlay(A.fig, 240, 260, [{ translate: "0 112%" }, { translate: "0 0" }]);
      return 500;
    } },
  // Mortal: goes still, then one strike too quick to follow.
  Mortal: { hit: 420,
    go(A, T) {
      popPlay(A.fig, 0, 170, [{ scale: "1 1" }, { scale: "1.08 .88" }]);
      popPlay(A.fig, 330, 90, [{ scale: "1.08 .88" }, { scale: "1 1" }]);
      popPlay(A.el, 330, 90, [popTo(0, 0), popTo(T.gx, T.gy)], "cubic-bezier(.7,0,1,1)");
      later(410, () => fxDiv("pop-slash", `left:${A.x + T.x}px;top:${A.y + T.y - 52}px`, 380));
    },
    back(A, T) { popPlay(A.el, 60, 320, [popTo(T.gx, T.gy), popTo(0, 0)], "ease-in-out"); return 380; } },
  // Cyber: glitches out, and is somewhere else.
  Cyber: { hit: 480,
    go(A, T) {
      popGlitch(A, 0, true);
      later(120, () => worldBits(A.x, A.y - 50, "Cyber", 5, 0.8));
      popPlay(A.el, 210, 1, [popTo(0, 0), popTo(T.gx, T.gy)]);
      popGlitch(A, 215, false);
    },
    back(A, T) {
      popGlitch(A, 0, true);
      popPlay(A.el, 210, 1, [popTo(T.gx, T.gy), popTo(0, 0)]);
      popGlitch(A, 215, false);
      return 410;
    } },
};
function popGlitch(A, at, out) {
  const f = [[-14, 1], [18, 0.7], [-24, 1], [28, 0.4], [0, 0]].map(([x, o]) => ({ translate: `${x}px 0`, opacity: o, easing: "steps(1)" }));
  popPlay(A.fig, at, 200, out ? f : [...f.reverse().slice(0, -1), { translate: "0 0", opacity: 1 }], "linear");
}

const popStay = () => 0;   // it struck from where it stands
// The turnip: grows a shadow over the target, then drops on it.
function popTurnip(A, T, hit, size) {
  const drop = 200, at = hit - drop;
  const shade = popThing(A, "", 120 * size, 34 * size, hit + 500, "background:#05060f;border-radius:50%");
  popPlay(shade, 0, at, [{ ...popTo(T.x, T.y + 16), scale: 0.1, opacity: 0 }, { ...popTo(T.x, T.y + 16), scale: 1, opacity: 0.5 }], "ease-in");
  const e = popThing(A, POP_THINGS.turnip(), 118 * size, 170 * size, hit + 640);
  e.style.opacity = 0;
  popPlay(e, at, drop, [{ ...popTo(T.x, T.y - 700), opacity: 1 }, { ...popTo(T.x, T.y + 12), opacity: 1 }], "ease-in");
  popPlay(e, hit, 320, [{ scale: "1.25 .7" }, { scale: ".94 1.08" }, { scale: "1 1" }]);
  popPlay(e, hit + 400, 220, [{ scale: "1 1", opacity: 1 }, { scale: "1.1 .1", opacity: 0 }], "ease-in");
  later(hit, () => { worldBits(A.x + T.x, A.y + T.y - 30, "Simple", 8, 1.2); addTrauma(0.4); });
  popRing(A, T.x, T.y, "#a5d98a", 250 * size, hit);
}
function popSlam(A, T, at, high) {
  popPlay(A.fig, at, 90, [{ scale: "1 1" }, { scale: "1.15 .8" }]);
  popPlay(A.el, at + 90, 440, [popTo(0, 0), popTo(T.gx, T.gy)], "linear");
  popPlay(A.lift, at + 90, 440, [popTo(0, 0), { ...popTo(0, -high), easing: "cubic-bezier(.7,0,1,.8)", offset: 0.6 }, popTo(0, 0)], "ease-out");
  popPlay(A.fig, at + 90, 60, [{ scale: "1.15 .8" }, { scale: "1 1" }]);
  popPlay(A.fig, at + 530, 320, [{ scale: "1.38 .6" }, { scale: ".92 1.1" }, { scale: "1 1" }]);
  popRing(A, T.gx, T.gy, "#f7c84c", 230, at + 525); popRing(A, T.gx, T.gy, "#f0853a", 340, at + 570);
  later(at + 530, () => { worldBits(A.x + T.gx, A.y + T.gy - 20, "Wild", 9, 1.4); addTrauma(0.5); });
}
function popBow(A, at) { popPlay(A.fig, at, 460, [{ scale: "1 1" }, { scale: "1.02 .8", offset: 0.35 }, { scale: "1.02 .8", offset: 0.7 }, { scale: "1 1" }], "ease-in-out", "none"); }
function popFists(A, T, at, n) {
  popPlay(A.el, at, 120, [popTo(0, 0), popTo(T.gx, T.gy)], "cubic-bezier(.6,0,1,1)");
  for (let i = 0; i < n; i++) {
    const t = at + 130 + i * 72;
    popPlay(A.fig, t, 70, [{ translate: "0 0" }, { translate: `${T.side * -13}px 0` }, { translate: "0 0" }], "linear", "none");
    later(t + 20, () => fxDiv("bang", `left:${A.x + T.x + (i % 3 - 1) * 26}px;top:${A.y + T.y - 34 - i % 4 * 20}px;--s:.45;--r:${i * 40}deg;background-image:var(--art-bang-Mortal)`, 260));
    if (T.uid != null && i % 2 === 0) later(t + 20, () => flashCard(T.uid, "flinch"));
  }
  popPlay(A.fig, at + 130 + n * 72, 110, [{ rotate: "0deg" }, { rotate: `${T.side * -12}deg` }, { rotate: "0deg" }], "ease-in", "none");
}
function popSouls(A, T, n, hit, swirl) {
  for (let i = 0; i < n; i++) {
    const t = i * 2.1, r = p => popTo(Math.cos(t + p) * 92, -96 + Math.sin(t + p) * 34), fly = 260, at = hit - fly + (i - (n - 1) / 2) * 90;
    const e = popThing(A, POP_THINGS.soul(i), 62, 70, hit + 1300);
    e.style.opacity = 0;
    popPlay(e, 0, at, [{ ...popTo(-40, -40), scale: 0.2, opacity: 0 }, ...(swirl ? [{ ...r(0), scale: 1, opacity: 1 }, { ...r(2), scale: 1, opacity: 1 }] : []), { ...r(swirl ? 4 : 0), scale: 1, opacity: 1 }], "ease-in-out");
    popPlay(e, at, fly, [{ ...r(swirl ? 4 : 0), scale: 1 }, { ...popTo(T.x, T.y - 24), scale: 0.85 }], "ease-in");
    popPlay(e, at + fly, 230, [{ ...popTo(T.x, T.y - 24), scale: 0.85 }, { ...popTo(T.x + (i - 1) * 80, T.y - 120), scale: 1 }]);
    popPlay(e, at + fly + 380, 560, [{ ...popTo(T.x + (i - 1) * 80, T.y - 120), scale: 1, opacity: 1 }, { ...popTo(-40, -40), scale: 0.2, opacity: 0 }], "ease-in-out");
    if (T.uid != null) later(at + fly, () => flashCard(T.uid, "flinch"));
  }
}
function popBeam(A, T, hit) {
  for (let i = 0; i < 9; i++) {   // pixels gather in its chest
    const a = i * 0.7, e = popThing(A, "", 15, 15, hit + 60, `background:${["#9df2f6", "#f0588f", "#f7c84c"][i % 3]};border:2.5px solid var(--line)`);
    e.style.opacity = 0;
    popPlay(e, i * hit * 0.045, hit * 0.55, [{ ...popTo(Math.cos(a) * 130, -72 + Math.sin(a) * 96), opacity: 0 }, { ...popTo(0, -64), opacity: 1 }], "ease-in");
  }
  popPlay(A.fig, 0, hit - 40, Array.from({ length: 17 }, (_, i) => ({ translate: `${i % 2 ? 3 : -3}px 0`, easing: "steps(1)" })), "linear", "none");
  const x = T.x, y = T.y - 50 + 64, e = document.createElement("div");
  e.className = "pop-beam"; e.innerHTML = "<i></i>";
  e.style.cssText = `left:${A.x}px;top:${A.y - 64}px;width:${Math.hypot(x, y)}px;rotate:${Math.atan2(y, x)}rad`;
  fxLayer().appendChild(e);
  setTimeout(() => e.remove(), hit + 520);
  popPlay(e, hit - 90, 90, [{ scale: "0 1", opacity: 1 }, { scale: "1 1", opacity: 1 }], "linear");
  popPlay(e, hit, 440, [1, 0.55, 1, 0.6, 1, 0].map(v => ({ scale: `1 ${v}`, opacity: v ? 1 : 0, easing: "steps(1)" })), "linear");
  later(hit, () => { worldBits(A.x + T.x, A.y + T.y - 40, "Cyber", 9, 1.4); addTrauma(0.35); });
}
// Cairn's long tentacle (the owner's idea, 28 Dec 2026). It is one curve, base - two bends - tip, drawn again
// every frame: poses says where the bends and the tip are at each moment, and grow how much of it is out.
//   poses  [{ at, grow, p: [[x, y], [x, y], [x, y]], wave }], ms from now, seen from Cairn's feet
const POP_ARM = { steps: 30, base: 46, tip: 13, start: [0, -30] };
function popTentacle(A, poses) {
  const e = document.createElementNS("http://www.w3.org/2000/svg", "svg"), begin = performance.now(), last = poses[poses.length - 1].at;
  e.setAttribute("class", "pop-arm"); e.style.cssText = `left:${A.x}px;top:${A.y}px`;
  e.innerHTML = `<path fill="${SCREE.mid}" stroke="var(--line)" stroke-width="5" stroke-linejoin="round"/><path fill="${SCREE.dark}"/><path fill="${SCREE.rawLight}" stroke="var(--line)" stroke-width="2"/>`;
  fxLayer().appendChild(e);
  const [skin, shade, suckers] = e.children, mix = (a, b, k) => a + (b - a) * k;
  const draw = () => {
    const now = performance.now() - begin;
    if (now >= last || !e.isConnected) { e.remove(); return; }
    let i = poses.findIndex(q => q.at > now); if (i < 1) i = 1;
    const from = poses[i - 1], to = poses[i], raw = Math.max(0, (now - from.at) / (to.at - from.at));
    const k = to.snap ? raw ** 3 : raw * raw * (3 - 2 * raw);   // a blow speeds up all the way; the rest eases
    const P = [POP_ARM.start, ...from.p.map((q, j) => [mix(q[0], to.p[j][0], k), mix(q[1], to.p[j][1], k)])];
    const grow = mix(from.grow, to.grow, k), wave = mix(from.wave || 0, to.wave || 0, k), N = POP_ARM.steps, c = [];
    for (let n = 0; n <= N; n++) {
      const t = grow * n / N, u = 1 - t, f = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      const sway = Math.sin(t * 11 - now / 75) * wave * Math.sin(Math.PI * Math.min(1, t * 1.1));
      c.push([P.reduce((s, q, j) => s + q[0] * f[j], 0) + sway, P.reduce((s, q, j) => s + q[1] * f[j], 0) + sway * 0.5]);
    }
    const edge = (n, w) => { const a = c[Math.max(0, n - 1)], b = c[Math.min(N, n + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, half = mix(POP_ARM.base, POP_ARM.tip, n / N) / 2 * w;
      return [c[n][0] - (b[1] - a[1]) / l * half, c[n][1] + (b[0] - a[0]) / l * half]; };
    const line = w => c.map((_, n) => edge(n, w).map(v => v.toFixed(1)).join(" "));
    const left = line(1), right = line(-1).reverse(), inner = line(-0.25).reverse(), tip = POP_ARM.tip / 2;
    skin.setAttribute("d", `M${left.join("L")}A${tip} ${tip} 0 0 0 ${right.join("L")}Z`);
    shade.setAttribute("d", `M${line(-0.95).join("L")}L${inner.join("L")}Z`);
    suckers.setAttribute("d", c.map((_, n) => { if (n < 3 || n % 3 || n > N - 2) return ""; const [x, y] = edge(n, 0.4), r = mix(7.5, 2.6, n / N); return `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`; }).join(""));
    requestAnimationFrame(draw);
  };
  draw();
}
// It creeps over the table, rears up over them, and comes down. quick: only the lash.
function popReach(A, T, hit, quick) {
  const { x, y, side } = T, end = [x, y - 34], away = T.up < 0;
  // striking up the table it rears high (but stays on the screen); striking down it swings out to the side
  const over = away ? [x + side * 80, Math.max(y - 250, 40 - A.y)] : [x + side * 210, y - 120];
  const low = [[x * 0.3 - side * 60, y * 0.3 + 6], [x * 0.7 + side * 60, y * 0.7 + 6], [x + side * 50, y + 8]];
  const reared = away ? [[x * 0.4 - side * 40, y * 0.4 + 20], [x + side * 170, y - 40], over] : [[x * 0.3 + side * 40, y * 0.6], [x + side * 90, y + 40], over];
  const down = [[x * 0.35 - side * 20, y * 0.35 - 90], [x + side * 60, away ? Math.max(y - 230, 20 - A.y) : y - 150], end];
  popTentacle(A, quick
    ? [{ at: 0, grow: 0, p: reared }, { at: hit - 120, grow: 1, p: reared }, { at: hit, grow: 1, p: down, snap: true }, { at: hit + 130, grow: 1, p: down }, { at: hit + 410, grow: 0, p: down }]
    : [{ at: 0, grow: 0, p: low, wave: 26 }, { at: hit * 0.52, grow: 1, p: low, wave: 26 }, { at: hit * 0.78, grow: 1, p: reared, wave: 10 }, { at: hit - 130, grow: 1, p: [reared[0], reared[1], [over[0] + side * 20, over[1] - 26]], wave: 6 },
       { at: hit, grow: 1, p: down, snap: true }, { at: hit + 170, grow: 1, p: down }, { at: hit + 430, grow: 0, p: low, wave: 12 }]);
  popRing(A, x, y, SCREE.glow, quick ? 170 : 260, hit);
  later(hit, () => addTrauma(quick ? 0.2 : 0.45));
}
const popHome = high => (A, T) => { popHops(A, 0, 460, [T.gx, T.gy], [0, 0], 1, high); return 460; };

const CHAMPION_MOVES = {
  // Everything is fine: a cheerful thumbs up while a giant turnip falls.
  the_simplistic: { stays: true, hit: 820, go(A, T) { popMood(A, "win"); popTurnip(A, T, 820, 1.15); }, back: popStay,
    quick: { hit: 460, go(A, T) { popTurnip(A, T, 460, 0.8); } } },
  // Thumps his chest three times, then comes down on them with everything.
  the_man_ape: { hit: 1070, go(A, T) {
      popMood(A, "win");
      for (let i = 0; i < 3; i++) { popPlay(A.fig, i * 180, 170, [{ scale: "1 1" }, { scale: "1.12 .95" }, { scale: "1 1" }]); popRing(A, 0, 0, "#f7c84c", 190, i * 180); later(i * 180, () => addTrauma(0.15)); }
      popSlam(A, T, 540, 300);
    }, back: popHome(130),
    quick: { hit: 530, go(A, T) { popSlam(A, T, 0, 200); } } },
  // The lost souls rise from the lantern, strike one after another, and drift home.
  soul_shepard: { stays: true, hit: 1120, go(A, T) { popPlay(A.fig, 0, 900, [{ rotate: "0deg" }, { rotate: "-4deg" }, { rotate: "0deg" }], "ease-in-out"); popSouls(A, T, 3, 1120, true); }, back: popStay,
    quick: { hit: 560, go(A, T) { popSouls(A, T, 1, 560, false); } } },
  // Bows, a flurry of fists, and bows again.
  ip_man: { hit: 1200, go(A, T) { popBow(A, 0); popFists(A, T, 480, 7); },
    back(A, T) { popPlay(A.el, 0, 340, [popTo(T.gx, T.gy), popTo(0, 0)], "ease-in-out"); if (!T.quick) popBow(A, 340); return T.quick ? 340 : 800; },
    quick: { hit: 430, go(A, T) { popFists(A, T, 0, 3); } } },
  // Charges up and fires.
  boss_level: { stays: true, hit: 840, go(A, T) { later(700, () => popMood(A, "win")); popBeam(A, T, 840); }, back: popStay,
    quick: { hit: 400, go(A, T) { popBeam(A, T, 400); } } },
  // Never moves a step: one long tentacle creeps across the table, rears up and comes down.
  cairn: { stays: true, hit: 1180, go(A, T) { popPlay(A.fig, 0, 1180, [{ rotate: "0deg" }, { rotate: `${T.side * 3}deg`, offset: 0.7 }, { rotate: `${T.side * -5}deg` }], "ease-in-out", "none"); popReach(A, T, 1180); }, back: popStay,
    quick: { hit: 430, go(A, T) { popReach(A, T, 430, true); } } },
};
// ---------------------------------------------------------------------------
// Playing an attack
// ---------------------------------------------------------------------------
const POP_TOUCH = 35;   // ms the figure stands at its target before the blow lands, so it is never seen to land first
const popAttacksOn = () => U.popup && !REDUCED_MOTION;
const POP_ACTORS = new Map();   // uid -> the actor out attacking now
// Where a blow to this character lands on screen while its figure is away from its card, or null.
function popHitSpot(uid) {
  const A = POP_ACTORS.get(uid);
  return A ? { x: A.x + A.T.gx, y: A.y + A.T.gy - 50 } : null;
}
// The feet of a character on the table.
function popFeet(uid) {
  for (const p of S.players) {
    const i = p.field.chars.findIndex(c => c.uid === uid);
    if (i < 0) continue;
    const at = charSpot(i, p.field.chars, sideOf(p.idx));
    return { x: at.x + FIELD_W / 2, y: at.y + FIELD_H - 52 * at.k, k: at.k };
  }
  return null;
}
// The attacker of a "lunge" event strikes. wind: ms it winds up first. Returns ms from now to the blow,
// or 0 when its picture can't stand up (the card then swoops as on the flat table).
function popAttack(d, wind) {
  const c = findChar(d.uid)?.c, from = popFeet(d.uid);
  if (!c || !from || !canStandUp(c)) return 0;
  const up = sideOf(c.owner) === "bottom" ? -1 : 1, foe = typeof d.target === "number" ? popFeet(d.target) : null;
  const plate = plateCenter(d.player);
  const at = foe || (d.target === "shard" ? { x: L.shard.x, y: L.shard.y + 46 } : { x: plate.x, y: plate.y + (up < 0 ? 92 : 4) });
  const own = isChampionCard(c) && CHAMPION_MOVES[c.artKey], move = own || WORLD_MOVES[c.group] || WORLD_MOVES.Simple;
  // the whole show for a champion's first attack of the match, and whenever it finishes someone off
  const quick = !!own && U.popShown.has(c.uid) && !(U.nextFight?.uid === c.uid && U.nextFight.kills);
  if (own && !quick) { U.popShown.add(c.uid); later(wind, () => floatText(from.x, from.y - 190, T("attack_" + c.artKey), DATA.factions[c.group]?.color ? "#ffe7a8" : "#fff", true)); }
  const side = at.x - from.x > 4 ? -1 : at.x - from.x < -4 ? 1 : d.uid % 2 ? 1 : -1;   // which side of the target it stands on
  const goer = quick ? own.quick : move, stays = !!own?.stays;
  const T0 = { x: at.x - from.x, y: at.y - from.y, side, up, quick, uid: foe ? d.target : null };
  T0.gx = stays ? 0 : T0.x + side * (foe ? 62 : 30); T0.gy = stays ? 0 : T0.y + (foe ? 6 : 0);
  const A = { c, x: from.x, y: from.y, T: T0, dies: false };
  const el = A.el = document.createElement("div");
  el.className = `actor${isChampionCard(c) ? " big" : ""}`; el.dataset.uid = c.uid;
  el.style.cssText = `left:${from.x}px;top:${from.y}px;--k:${from.k}`;
  // in a rush each figure is one ready picture: many moving drawings at once are too much for a phone
  const rush = performance.now() - U.rushAt < 50;
  el.innerHTML = `${popShadeHTML(c.artKey)}<div class="lift">${rush ? `<div class="pop-fig"></div>` : popFigHTML(c.artKey)}</div>`;
  A.lift = el.querySelector(".lift"); A.fig = el.querySelector(".pop-fig");
  if (rush) A.fig.style.setProperty("--pp", figureImage(c.artKey, "whole"));
  const hit = wind + goer.hit + POP_TOUCH, stay = hit + (own ? 420 : 170), end = stay + 900;
  POP_ACTORS.set(c.uid, A);
  U.popAway.set(c.uid, performance.now() + end);
  for (const uid of [c.uid, ...(d.blockers || [])]) U.popHold.set(uid, performance.now() + end);
  document.querySelector(`.field-card[data-uid="${c.uid}"]`)?.classList.add("away");
  fxLayer().appendChild(el);
  // in a crowd its figure is small (js/popup.js): it grows as it sets off, and shrinks as it gets home
  const small = from.k < 1 && !isChampionCard(c);
  if (small) popPlay(el, 0, 170, [{ scale: "0.5" }, { scale: "1" }]);
  if (wind) popPlay(A.fig, 0, wind, [{ rotate: "0deg" }, { rotate: `${side * 9}deg`, scale: "1.06 .95" }, { rotate: `${side * 7}deg`, scale: "1.08 .94" }]);
  const start = () => { goer.go(A, T0); popStrike(A, goer.hit); };
  if (wind) later(wind, start); else start();
  // Then home again, or it falls where it struck. The board shows its own figure once it is back.
  let done = false;
  const finish = () => { if (done) return; done = true; el.remove(); if (POP_ACTORS.get(c.uid) === A) { POP_ACTORS.delete(c.uid); U.popAway.delete(c.uid); } for (const uid of [c.uid, ...(d.blockers || [])]) U.popHold.delete(uid);
    // its own figure shows again at once; the table is redrawn when the last one out is home
    document.querySelector(`.field-card[data-uid="${c.uid}"]`)?.classList.remove("away");
    if (!POP_ACTORS.size && U.screen === "game" && S) render(); };
  later(stay, () => {
    if (A.dies) { popPlay(A.fig, 0, 420, [{ rotate: "0deg", opacity: 1 }, { rotate: `${side * 84}deg`, opacity: 1, offset: 0.75 }, { rotate: `${side * 84}deg`, opacity: 0 }], "ease-in"); later(420, finish); return; }
    const home = move.back(A, T0);
    if (small) popPlay(el, home - 150, 150, [{ scale: "1" }, { scale: "0.5" }], "ease-in");
    later(home + 20, finish);
  });
  setTimeout(finish, end + 200);   // a safety net, in case a new match starts in the middle
  fxBusy(stay + (own ? 500 : 380));
  return hit;
}
// The character fell in the fight being played: its actor falls where it is instead of going home.
onGameEvent((type, d) => {
  if (type === "death") { const A = POP_ACTORS.get(d.uid); if (A) A.dies = true; }
  else if (type === "newGame") { POP_ACTORS.clear(); U.popShown.clear(); U.nextFight = null; }
});

// How a character leaves the pop-up table: one copy of its card and figure (js/table-effects.js makes
// many pieces of a flat card; with a standing figure in each that is too much for a phone).
const POP_FALLS = { sink: "fall-sink", pixel: "fall-pixel", tumble: "fall-tumble" };
function popDeath(src, group) {
  const cls = src.cls ?? [...src.classList].filter(k => k === "big" || k === "away" || k === "crowd").join(" ");
  const p = fxDiv(`death-fall ${cls} ${POP_FALLS[DATA.factions[group]?.death] || "fall-over"}`, `left:${src.offsetLeft}px;top:${src.offsetTop}px;${src.vars ?? popVarsOf(src)}`, 900);
  p.innerHTML = src.innerHTML;
}
