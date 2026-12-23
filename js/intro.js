// The cold open: about 20 seconds of pictures telling how the Shardfall began, played before the main
// menu every time the game opens. Tap to go on, Skip to leave. The story bible is docs/world.md; edit
// the lines below to change the intro's words. The pictures are in js/art-intro.js, by the name in `art`.

const INTRO_PANELS = [
  { text: "Once, there were many worlds, and each one was whole.", art: "worlds" },
  { text: "Then the worlds collided. Everything shattered, and the pieces began to fall.", title: "The Shardfall", art: "shatter" },
  { text: "Every shard holds a power. Rival factions scramble to gather them, because more shards mean survival.", art: "hands" },
  { text: "No one knows what broke the worlds. The others blame the restless dead.", art: "blame" },
  { text: "Where Shardkeepers meet, the shards are called into battle. Master them, and the worlds may be made whole again.", art: "keepers" },
];
const INTRO_PANEL_MS = 3900, INTRO_TITLE_MS = 1900;

// ---------------------------------------------------------------------------
// Playing it
// ---------------------------------------------------------------------------
const INTRO = { i: -1, timer: 0, done: null };
const introEl = document.getElementById("intro") || buildIntroEl();

// Browsers can keep an older index.html for a while after an update, while the scripts
// load fresh. That older page has no #intro, so build it here rather than fail silently.
function buildIntroEl() {
  const el = document.createElement("div");
  el.id = "intro";
  el.className = "intro";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", "The story of the Shardfall");
  el.hidden = true;
  el.innerHTML = `<div class="intro-stage" aria-live="polite"></div>
    <button type="button" class="intro-skip btn btn-small">Skip</button>
    <div class="intro-dots" aria-hidden="true"></div>`;
  document.body.appendChild(el);
  return el;
}

function playIntro(done) {
  INTRO.done = done || null;
  INTRO.i = -1;
  introEl.hidden = false;
  document.documentElement.classList.add("intro-on");
  introEl.querySelector(".intro-dots").innerHTML = INTRO_PANELS.map(() => "<i></i>").join("");
  nextIntroPanel();
  introEl.querySelector(".intro-skip").focus({ preventScroll: true });
}

function nextIntroPanel() {
  clearTimeout(INTRO.timer);
  INTRO.i++;
  const stage = introEl.querySelector(".intro-stage");
  if (INTRO.i > INTRO_PANELS.length) { endIntro(); return; }
  if (INTRO.i === INTRO_PANELS.length) {
    stage.innerHTML = `<div class="intro-panel intro-title"><div class="intro-shards">${drawArt(INTRO_ART.title, 320, 90)}</div><h1>Shardfall</h1></div>`;
    INTRO.timer = setTimeout(nextIntroPanel, INTRO_TITLE_MS);
  } else {
    const p = INTRO_PANELS[INTRO.i];
    stage.innerHTML = `<div class="intro-panel"><div class="intro-art ${p.art}">${drawArt(INTRO_ART[p.art], 320, 200)}</div><div class="intro-words">${p.title ? `<h2>${esc(p.title)}</h2>` : ""}<p>${esc(p.text)}</p></div></div>`;
    INTRO.timer = setTimeout(nextIntroPanel, INTRO_PANEL_MS);
  }
  introEl.querySelectorAll(".intro-dots i").forEach((d, k) => d.classList.toggle("on", k <= INTRO.i));
}

function endIntro() {
  clearTimeout(INTRO.timer);
  if (introEl.hidden) return;
  introEl.classList.add("leaving");
  setTimeout(() => {
    introEl.hidden = true;
    introEl.classList.remove("leaving");
    introEl.querySelector(".intro-stage").innerHTML = "";
    document.documentElement.classList.remove("intro-on");
    const done = INTRO.done;
    INTRO.done = null;
    done?.();
  }, REDUCED_MOTION ? 0 : 450);
}

introEl.addEventListener("click", e => {
  if (e.target.closest(".intro-skip")) endIntro();
  else nextIntroPanel();
});
document.addEventListener("keydown", e => {
  if (introEl.hidden) return;
  if (e.key === "Escape") { e.preventDefault(); endIntro(); }
  else if (e.key === " " || e.key === "Enter" || e.key === "ArrowRight") { e.preventDefault(); nextIntroPanel(); }
});
