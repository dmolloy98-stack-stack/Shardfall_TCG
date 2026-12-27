// What the shows over the whole screen share: the match intro (js/match-intro.js) and Shard Sift's hungry
// sky (js/sift-show.js). Each lies over the table while the match holds (matchHolds(), js/ui.js).
//   skippable(el, end)   a tap or a key ends the show; returns the function that takes it off the screen
//   looseShard(k)        a loose shard, inked and flat like the ones on the table, in one of four colours
//   shardBurst(box, …)   loose shards fly out of a point and shrink away

const between = (a, b) => a + Math.random() * (b - a);
const LOOSE_SHARDS = [["#8a5cf0", "#d9c2ff", "#5a35b0"], ["#5cc4e8", "#c8f3ff", "#2f7fb0"], ["#b48cff", "#f0e4ff", "#7d5bb5"], ["#4fdcae", "#c9ffe9", "#2a9a76"]];
const looseShard = k => { const [c, lit, dim] = LOOSE_SHARDS[k % LOOSE_SHARDS.length]; return `<svg viewBox="0 0 20 42"><path d="M10 2L18 15L16 32L10 40L4 32L2 15Z" fill="${c}" stroke="#17142b" stroke-width="2.4" stroke-linejoin="round"/><path d="M10 5L4.5 15L10.5 19Z" fill="${lit}"/><path d="M15.5 15.5L14 31L10 37L10.5 19Z" fill="${dim}"/><path d="M2 15L10.5 19L18 15M10.5 19L10 40" fill="none" stroke="#17142b" stroke-width="1.2"/></svg>`; };

// n shards fly out of (x, y) inside box, about `reach` px far; `size` is how tall they are.
function shardBurst(box, x, y, n, reach, size) {
  for (let k = 0; k < n; k++) {
    const a = k / n * 6.283 + between(0, 0.5), r = reach * between(0.5, 1.1), h = size * between(0.5, 1.1), turn = between(-300, 300), dx = Math.cos(a) * r, dy = Math.sin(a) * r, i = document.createElement("i");
    i.className = "loose-shard";
    i.style.cssText = `left:${x - h / 4}px;top:${y - h / 2}px;width:${h / 2}px`;
    i.innerHTML = looseShard(k);
    box.appendChild(i);
    i.animate([{ transform: "none" }, { transform: `translate(${dx}px,${dy - reach * 0.25}px) rotate(${turn * 0.6}deg)`, offset: 0.55 }, { transform: `translate(${dx * 1.25}px,${dy + reach * 0.35}px) rotate(${turn}deg) scale(0)` }], { duration: between(560, 820), fill: "forwards" }).onfinish = () => i.remove();
  }
}

// U.matchAt is when the show came on: the second tap of a double tap on the button before it doesn't skip it.
function skippable(el, end) {
  const key = e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) end();
  };
  el.addEventListener("click", () => { if (performance.now() - U.matchAt > 350) end(); });
  addEventListener("keydown", key, true);
  return () => { el.remove(); removeEventListener("keydown", key, true); };
}
