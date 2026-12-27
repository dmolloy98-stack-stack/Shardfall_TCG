// Shard Sift's show, "The hungry sky" (the owner's pick from nine, 26 Dec 2026): the whole sky turns into
// the void and drags up the cards you send away, then it spits out big shards that crash into your hand
// with your new cards inside. About 3.4 seconds; a tap or a key skips it.
// The sift itself is already done when the show starts (CHOICES.sift, js/rules-play.js): this only shows
// it, over a table that holds (U.sift, matchHolds() in js/ui.js), with the new cards hidden until they
// land. So skipping is just taking the show away. Keeping your hand shows nothing; nor does reduced motion.
//   playSiftShow(picks)   called by Done in the Shard Sift window (chooseClick, js/panels.js): sifts, then shows it
//   endSiftShow()         it is over, or was skipped: the match goes on
//   dropSiftShow()        takes it away without going on (another match is starting)
// Styles: "Shard Sift's show" in css/style.css; the words are the sift_show_ rows of data/ui_text.csv.

// The void: four flat bands of purple, each turning at its own speed (seconds a turn).
const VOID_LAYERS = (() => {
  const INK = "#17142b";
  const blob = (R, amp, k, ph) => "M" + Array.from({ length: 60 }, (_, i) => { const a = i / 60 * 6.2832, r = R * (1 + amp * Math.sin(k * a + ph) + amp * 0.5 * Math.sin((k + 2) * a - ph)); return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join("L") + "Z";
  const arm = (a0, r1, r2, turn, w) => {   // one curved streak, thick in the middle
    const out = [], back = [];
    for (let i = 0; i <= 26; i++) { const t = i / 26, r = r1 + (r2 - r1) * Math.pow(t, 0.8), a = a0 + turn * t, h = w * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.04)), 0.8) * (1 - t * 0.55); out.push(`${(Math.cos(a) * (r + h)).toFixed(1)} ${(Math.sin(a) * (r + h)).toFixed(1)}`); back.unshift(`${(Math.cos(a) * (r - h)).toFixed(1)} ${(Math.sin(a) * (r - h)).toFixed(1)}`); }
    return "M" + out.concat(back).join("L") + "Z";
  };
  const arms = (n, r1, r2, turn, w, c, ph = 0) => Array.from({ length: n }, (_, i) => `<path d="${arm(ph + i / n * 6.2832, r1, r2, turn, w)}" fill="${c}" stroke="${INK}" stroke-width="1.6"/>`).join("");
  const band = (R, amp, k, ph, c, pen) => `<path d="${blob(R, amp, k, ph)}" fill="${c}" stroke="${INK}" stroke-width="${pen}"/>`;
  return [
    [1.6, band(93, 0.035, 7, 0, "#6a35b8", 5) + arms(5, 87, 34, 2.6, 8, "#a87bff")],
    [1.15, band(68, 0.045, 5, 1, "#3a1d78", 3) + arms(4, 63, 20, 2.8, 6.5, "#8a5cf0", 0.5) + arms(4, 60, 26, 2.2, 2.2, "#e6d6ff", 1.2)],
    [0.8, band(43, 0.06, 4, 2, "#1d0c45", 2.4) + arms(3, 40, 10, 3, 4.6, "#6a35b8", 0.2)],
    [0.6, band(20, 0.08, 3, 0, "#0a0420", 2)],
  ];
})();

// A card as it stands on the screen now: its picture, its middle and its size.
function siftSpot(card, box = card) {
  const r = box.getBoundingClientRect(), stage = $("#stage"), k = stage.contains(card) ? stage.getBoundingClientRect().width / stage.offsetWidth : 1;
  const lean = parseFloat((box.style.transform.match(/rotate\((-?[\d.e-]+)rad/) || [])[1]) || 0;
  return { html: card.outerHTML, x: r.left + r.width / 2, y: r.top + r.height / 2, w: card.offsetWidth * k, h: card.offsetHeight * k, font: parseFloat(getComputedStyle(card).fontSize) * k, r: lean * 57.3 };
}

function playSiftShow(picks) {
  const p = S.players[S.pending.owner], had = new Set(p.hand.map(c => c.uid));
  const out = picks.map(uid => siftSpot($(`#modal [data-pick="${uid}"] .card`)));   // where they are in the window, before it closes
  closeModal();
  const el = document.createElement("div"), it = U.sift = { el, moves: [], width: innerWidth };
  el.id = "sift-show"; el.setAttribute("aria-hidden", "true");
  MOTION.game = null;   // the cards travel in the show, not over the table (js/motion.js)
  if (act(() => move("choose", picks, "sift")) === false) { dropSiftShow(); afterAction(); return; }
  const fresh = p.hand.filter(c => !had.has(c.uid)), hidden = new Set(fresh.map(c => c.uid)), curtain = document.createElement("style");
  const hide = () => { curtain.textContent = hidden.size ? [...hidden].map(uid => `#hand-layer .hand-card[data-uid="${uid}"]`).join() + "{visibility:hidden}" : ""; };
  hide(); el.appendChild(curtain); document.body.appendChild(el);
  const into = fresh.map(c => { const box = $(`#hand-layer .hand-card[data-uid="${c.uid}"]`); return { ...siftSpot(box.querySelector(".card"), box), show() { hidden.delete(c.uid); hide(); } }; });
  U.matchAt = performance.now();
  it.off = skippable(el, endSiftShow);
  it.turned = () => { if (innerWidth !== it.width) endSiftShow(); };   // the phone was turned: every place has moved
  addEventListener("resize", it.turned);
  const live = $("#sr-live"); if (live) live.textContent = `${T("sift_show_out")}. ${siftNews(fresh.length)}: ${fresh.map(c => c.name).join(", ")}.`;
  hungrySky(it, out, into).then(() => { if (U.sift === it) endSiftShow(); });
}
const siftNews = n => (n === 1 ? T("sift_show_one") : T("sift_show_more", { n }));

async function hungrySky(it, out, into) {
  const W = innerWidth, H = innerHeight, tall = H > W, stage = $("#stage"), deck = pileAt(viewIdx(), "deck");
  const wait = ms => new Promise(r => setTimeout(() => { if (U.sift === it) r(); }, ms));   // once the show is gone, nothing more of it happens
  const add = (cls, css, html = "") => { const e = document.createElement("div"); e.className = cls; e.style.cssText = css; e.innerHTML = html; it.el.appendChild(e); return e; };
  const go = (e, frames, ms, o = {}) => e.animate(frames, { duration: ms, fill: "both", easing: "cubic-bezier(.2,.8,.25,1)", ...o });
  const gone = (e, ms = 160) => { go(e, [{ opacity: getComputedStyle(e).opacity }, { opacity: 0 }], ms, { easing: "linear" }).onfinish = () => e.remove(); };
  const mix = (a, b, z) => a + (b - a) * z;
  // A copy of a card that can fly, drawn `big` times its size so that it stays sharp when it grows.
  const flyer = (c, big, cls = "") => { const w = c.w * big, h = c.h * big, e = add("ss-card" + cls, `width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px`, c.html); e.firstElementChild.style.fontSize = c.font * big + "px"; e.big = big; return e; };
  const at = (e, x, y, k = 1, r = 0, extra = "") => ({ transform: `translate(${x}px,${y}px) rotate(${r}deg) scale(${k / (e.big || 1)}) ${extra}` });
  const tag = (x, y, words) => { const e = add("ss-tag", `left:${x}px;top:${y}px;font-size:${Math.max(15, Math.min(26, H * 0.045))}px`, esc(words)); go(e, [{ scale: "0" }, { scale: "1" }], 240, { easing: "cubic-bezier(.3,1.5,.5,1)" }); return e; };
  const jolt = (px, ms) => { it.moves.push(stage.animate([0, 1, 2, 3, 4, 5, 6].map(i => ({ translate: i === 6 ? "0 0" : `${(i % 2 ? -1 : 1) * px * (1 - i / 6)}px ${(i % 3 - 1) * px * 0.8 * (1 - i / 6)}px` })), { duration: ms })); };
  const burst = (x, y, n, reach, size) => shardBurst(it.el, x, y, n, reach, size);

  // The table dims and the cards you send away float out of the window.
  const dim = add("ss-dim", ""), x = W / 2, y = H * (tall ? 0.14 : 0.03), R = Math.min(W * 0.47, H * 0.64), k = Math.min(1.7, H * (tall ? 0.22 : 0.42) / out[0].h), floor = H * (tall ? 0.6 : 0.66);
  go(dim, [{ opacity: 0 }, { opacity: 0.5 }], 240, { easing: "linear" });
  const cards = out.map((c, i) => { const e = flyer(c, k), sx = W / 2 + (i - (out.length - 1) / 2) * c.w * k * 1.25; go(e, [at(e, c.x, c.y), at(e, sx, floor, k)], 300); return { e, x: sx }; });
  await wait(240);

  // The sky opens. Loose shards are dragged up from every side, your hand leans, and the cards fight it.
  const sky = add("ss-void", `left:${x - R}px;top:${y - R}px;width:${2 * R}px;height:${2 * R}px`, VOID_LAYERS.map(([, d]) => `<svg viewBox="-100 -100 200 200">${d}</svg>`).join(""));
  it.el.insertBefore(sky, cards[0].e);
  sky.querySelectorAll("svg").forEach((s, i) => s.animate([{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], { duration: VOID_LAYERS[i][0] * 1000, iterations: 8 }));
  go(sky, [{ transform: "scale(0) rotate(-120deg)" }, { transform: "scale(1.1) rotate(10deg)", offset: 0.75 }, { transform: "none" }], 420, { easing: "ease-out" });
  const away = tag(x, H * (tall ? 0.8 : 0.93), T("sift_show_out"));
  jolt(5, 1100);
  for (const e of document.querySelectorAll("#hand-layer .hand-card")) it.moves.push(e.animate([{ translate: "0 0" }, { translate: `0 ${-H * 0.05}px`, offset: 0.3 }, { translate: `0 ${-H * 0.04}px`, offset: 0.8 }, { translate: "0 0" }], { duration: 1300 }));
  for (let n = 0; n < 30; n++) {
    const a0 = between(0.15, 2.99), r0 = Math.hypot(W / 2, H) * between(0.7, 1.1), h = H * (n % 5 ? between(0.05, 0.1) : between(0.13, 0.2)), e = document.createElement("i");
    e.className = "loose-shard"; e.style.cssText = `left:0;top:0;width:${h / 2}px`; e.innerHTML = looseShard(n);
    it.el.insertBefore(e, cards[0].e);
    go(e, Array.from({ length: 11 }, (_, i) => { const z = i / 10, r = r0 * (1 - z), a = a0 + 2.2 * z * z; return at(e, x + Math.cos(a) * r, y + Math.sin(a) * r, 1 - 0.8 * z * z, 500 * z); }), between(500, 800), { delay: between(0, 620), easing: "ease-in" }).onfinish = () => e.remove();
  }
  cards.forEach(({ e, x: sx }, i) => go(e, [0, 1, 2, 3, 4, 5].map(n => at(e, sx + (n % 2 ? 5 : -5), floor - n * 4, k, n % 2 ? 4 : -4, `scaleY(${1 + n * 0.035})`)), 420 + i * 130, { easing: "linear" }));
  await wait(430);

  // They lose: stretched thin, they are pulled in.
  cards.forEach(({ e, x: sx }, i) => wait(i * 130).then(() => {
    const lean = Math.atan2(x - sx, floor - y) * 57.3;
    go(e, Array.from({ length: 13 }, (_, n) => { const z = n / 12, bow = Math.sin(z * Math.PI) * W * 0.09 * (i % 2 ? 1 : -1); return at(e, mix(sx, x, z) + bow, mix(floor - 20, y + R * 0.12, z), k * (1 - 0.9 * z), lean * z + 40 * z * z, `scale(${1 - 0.45 * z},${1.18 + 1.5 * Math.sin(z * 2.6)})`); }), 430, { easing: "cubic-bezier(.5,0,.9,.6)" }).onfinish = () => e.remove();
  }));
  await wait(430 + 130 * (cards.length - 1));
  gone(away); pulsePile(deck); burst(x, y + R * 0.5, 8, R * 0.5, R * 0.16);
  go(sky, [{ transform: "none" }, { transform: "scale(1.14)", offset: 0.3 }, { transform: "scale(.8)", offset: 0.75 }, { transform: "scale(.72)" }], 420);   // it swallows
  await wait(430);

  // It spits: a big shard for each new card, and the card is inside.
  gone(dim, 500);
  const land = async (c, i) => {
    await wait(60 + i * 300);
    go(sky, [{ transform: "scale(.72)" }, { transform: "scale(1.12)", offset: 0.35 }, { transform: "scale(.8)" }], 280);
    burst(x, y + R * 0.35, 5, R * 0.5, R * 0.13);
    const fy = y + R * 0.2, h = c.h * 1.45, w = h * 2 / 3, a = Math.atan2(c.y - fy, c.x - x) * 57.3 - 90;
    const rock = add("ss-rock", `left:${c.x - w / 2}px;top:${c.y - h / 2}px;width:${w}px;height:${h}px`, `<span class="ss-trail" style="height:${H * 0.55}px"></span>${bigShardSVG(0)}`);
    go(rock, [{ transform: `translate(${x - c.x}px,${fy - c.y}px) rotate(${a}deg) scale(.2)` }, { transform: `rotate(${a}deg)` }], 300, { easing: "cubic-bezier(.5,0,.95,.7)" });
    await wait(300);
    jolt(13, 300); addTrauma(0.65);
    const size = h * 0.85, ring = h * 1.1, bang = add("ss-bang", `left:${c.x - size}px;top:${c.y - size}px;width:${2 * size}px;height:${2 * size}px`), wave = add("ss-ring", `left:${c.x - ring}px;top:${c.y - ring}px;width:${2 * ring}px;height:${2 * ring}px`);
    go(bang, [{ transform: "scale(.25) rotate(-12deg)" }, { transform: "none", offset: 0.5 }, { transform: "scale(1.06)", opacity: 1, offset: 0.8 }, { transform: "scale(1.1)", opacity: 0 }], 300).onfinish = () => bang.remove();
    go(wave, [{ transform: "scale(.08)" }, { transform: "scale(.88)", opacity: 1, offset: 0.75 }, { transform: "none", opacity: 0 }], 420, { easing: "ease-out" }).onfinish = () => wave.remove();
    it.el.appendChild(rock); rock.innerHTML = bigShardSVG(4);
    burst(c.x, c.y, 10, h * 0.85, h * 0.18);
    go(rock, [{ transform: "rotate(4deg) scale(1.2,.8)" }, { transform: "rotate(4deg)" }], 180, { easing: "cubic-bezier(.3,1.5,.5,1)" });
    await wait(210);
    rock.remove(); burst(c.x, c.y, 16, h * 1.05, h * 0.24);
    const e = flyer(c, 1.32, " fresh"), up = c.y - c.h * 0.42;
    go(e, [at(e, c.x, c.y, 0.5, c.r), { ...at(e, c.x, up, 1.32), offset: 0.42 }, { ...at(e, c.x, up, 1.32), offset: 0.7 }, at(e, c.x, c.y, 1, c.r)], 680, { easing: "ease-out" });
    await wait(690);
    c.show(); e.remove();
  };
  const landed = Promise.all(into.map(land));
  wait(180 + into.length * 300).then(() => { go(sky, [{ transform: "scale(.8)" }, { transform: "scale(0) rotate(200deg)" }], 320, { easing: "ease-in" }).onfinish = () => sky.remove(); });
  await wait(620);
  const news = into.length ? tag(x, into[0].y - into[0].h * 1.15, siftNews(into.length)) : null;
  await landed;
  if (news) gone(news);
  await wait(170);
}

function dropSiftShow() {
  const it = U.sift;
  if (!it) return;
  U.sift = null;
  it.off?.();
  removeEventListener("resize", it.turned);
  for (const a of it.moves) a.cancel();   // the table and the hand stand still again
}
function endSiftShow() {
  if (!U.sift) return;
  dropSiftShow();
  U.matchAt = performance.now();   // the tap that skipped it, or a second one, can't also pick a card
  afterAction();
}
