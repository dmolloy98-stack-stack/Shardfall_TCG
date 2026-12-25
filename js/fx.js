// Game feel: the aiming line, heavier impacts, big entrances for expensive cards, skill
// spotlights, a board that reacts to the game, wind-ups, the computer aiming, and the final blow.
// Everything here is for looks; the rules live in js/engine.js and js/rules-*.js. The previews on
// targets are js/previews.js, the end screen's numbers js/progress.js, and drag-to-attack js/input.js.

// While a showcase or the finale plays, the computer waits before its next move.
function fxBusy(ms) { U.busyUntil = Math.max(U.busyUntil || 0, performance.now() + ms); }
const fxLayer = () => document.getElementById("fx-layer");
// Adds a short-lived effect element to the effects layer and removes it after ms.
// Every passing effect (sparks, damage numbers, rings, shards) is made here.
function fxDiv(cls, css, ms) {
  const el = document.createElement("div");
  el.className = cls;
  if (css) el.style.cssText = css;
  fxLayer().appendChild(el);
  setTimeout(() => el.remove(), ms);
  return el;
}
// Runs fn after ms, unless a new game has started in the meantime.
function later(ms, fn) { const game = S; setTimeout(() => { if (S === game) fn(); }, ms); }

// ---------------------------------------------------------------------------
// Aiming line: from the chosen attacker (or the hand, for a spell's target) to the
// pointer, snapping to whatever can be hit under it.
// ---------------------------------------------------------------------------
const AIM = { on: false, x: 0, y: 0 };
const aimEl = document.createElementNS("http://www.w3.org/2000/svg", "svg");
aimEl.id = "aim";
aimEl.setAttribute("viewBox", "0 0 1440 1000");
aimEl.innerHTML = `<path class="aim-glow"/><path class="aim-line"/><g class="aim-reticle"><circle r="22"/><circle r="6"/><path d="M-34 0h10M24 0h10M0 -34v10M0 24v10"/></g>`;
document.getElementById("stage").insertBefore(aimEl, document.getElementById("fx-layer"));
const AIM_TARGETS = ".field-card.attackable, .field-card.targetable, .plate.attackable, .plate.targetable, .si-player.attackable, .si-player.targetable, .small-card.targetable, .face-btn, .shard-rock.attackable";

function aimSource() {
  if (!S || U.screen !== "game" || !humanTurn()) return null;
  if (U.selected && findChar(U.selected)) return charCenter(U.selected);
  const pd = S.pending;
  if (pd?.kind === "target" && isHere(S.players[pd.owner])) return { x: L.midX, y: L.hand.y - 10 };
  return null;
}
function centerOf(el) {
  if (el.matches(".plate, .si-player")) return plateCenter(Number(el.dataset.player));
  return { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2 };
}
function drawAim() {
  const from = aimSource();
  if (!from || !AIM.on) { aimEl.classList.remove("on"); return; }
  let to = { x: AIM.x, y: AIM.y }, ok = false;
  if (AIM.over?.isConnected) { to = centerOf(AIM.over); ok = true; }
  const dist = Math.hypot(to.x - from.x, to.y - from.y);
  if (dist < 30) { aimEl.classList.remove("on"); return; }
  // a gentle arc, bowed upward like a thrown shard
  const cx = (from.x + to.x) / 2, cy = (from.y + to.y) / 2 - Math.min(140, dist * 0.25);
  const d = `M${from.x} ${from.y} Q${cx} ${cy} ${to.x} ${to.y}`;
  aimEl.querySelector(".aim-line").setAttribute("d", d);
  aimEl.querySelector(".aim-glow").setAttribute("d", d);
  aimEl.querySelector(".aim-reticle").setAttribute("transform", `translate(${to.x} ${to.y})`);
  aimEl.classList.add("on");
  aimEl.classList.toggle("ok", ok);
}
function trackAim(e) {
  if (!aimSource()) { if (AIM.on) { AIM.on = false; drawAim(); } return; }
  const pt = stagePoint(e);
  AIM.on = true; AIM.x = pt.x; AIM.y = pt.y;
  AIM.over = document.elementFromPoint(e.clientX, e.clientY)?.closest(AIM_TARGETS) || null;
  drawAim();
}
document.getElementById("stage").addEventListener("pointermove", trackAim);
document.getElementById("stage").addEventListener("pointerleave", () => { AIM.on = false; drawAim(); });

// ---------------------------------------------------------------------------
// Impacts
// ---------------------------------------------------------------------------
// How strongly each kind of moment is felt. Every hit picks a tier, so the whole game
// stays in proportion: a scratch barely moves the table, a huge blow stops it for a moment.
//   trauma: screen shake added (0 to 1)    stop: hit-stop in ms    ring: impact ring size
const FEEL = {
  small:  { trauma: 0.18, stop: 35,  ring: 0.8 },
  medium: { trauma: 0.42, stop: 70,  ring: 1.1 },
  large:  { trauma: 0.75, stop: 120, ring: 1.6, callout: "Massive hit!" },
};
const feelTier = amount => (amount >= 8 ? FEEL.large : amount >= 4 ? FEEL.medium : FEEL.small);

// Screen shake from "trauma": hits add to it, it fades on its own, and the shake is
// trauma squared, so small knocks barely move the table and big ones punch. Two hits close
// together add up instead of the second cutting the first short.
const SHAKE = { trauma: 0, t: 0, last: 0, raf: 0, max: 18, decay: 1.7 };
function addTrauma(amount) {
  if (REDUCED_MOTION || amount <= 0) return;
  SHAKE.trauma = Math.min(1, SHAKE.trauma + amount);
  if (!SHAKE.raf) { SHAKE.last = performance.now(); SHAKE.raf = requestAnimationFrame(shakeFrame); }
}
function shakeFrame(now) {
  const st = document.getElementById("stage");
  const dt = Math.min(0.05, (now - SHAKE.last) / 1000);
  SHAKE.last = now;
  SHAKE.trauma = Math.max(0, SHAKE.trauma - SHAKE.decay * dt);
  if (SHAKE.trauma <= 0) { st.style.translate = ""; SHAKE.raf = 0; return; }
  SHAKE.t += dt * 32;
  const k = SHAKE.trauma * SHAKE.trauma, t = SHAKE.t;
  // smooth wobble from a few sine waves, not random jumps, so it shakes instead of buzzing
  const x = SHAKE.max * k * (0.6 * Math.sin(t * 1.7) + 0.4 * Math.sin(t * 3.9 + 1));
  const y = SHAKE.max * 0.6 * k * (0.6 * Math.sin(t * 2.3 + 2) + 0.4 * Math.sin(t * 4.7));
  st.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`;
  SHAKE.raf = requestAnimationFrame(shakeFrame);
}
// Older callers give a size in pixels; 18px is a full shake.
const shakeBy = px => addTrauma(Math.sqrt(Math.max(0, px) / SHAKE.max));

// Hit-stop: the cards in a clash freeze for a moment when the blow lands, which sells the
// impact. Only those cards stop (their CSS animations pause), never the game or the input.
const HITSTOP = new Map();   // card uid -> id of the freeze that will release it
let hitStopId = 0;
function hitStop(uids, ms) {
  if (REDUCED_MOTION || !ms) return;
  const id = ++hitStopId;
  for (const uid of uids) {
    if (uid == null) continue;
    const els = [...document.querySelectorAll(`.field-card[data-uid="${uid}"], .actor[data-uid="${uid}"]`)];   // .actor: js/popup-attacks.js
    if (!els.length) continue;
    const anims = els.flatMap(el => (el.getAnimations ? el.getAnimations({ subtree: true }) : []));
    anims.forEach(a => a.pause());
    HITSTOP.set(uid, id);
    // only the newest freeze on a card lets it go, so two quick hits don't cut each other short
    setTimeout(() => { if (HITSTOP.get(uid) === id) { HITSTOP.delete(uid); anims.forEach(a => { if (a.playState === "paused") a.play(); }); } }, ms);
  }
}
// A damage number that pops and wobbles; bigger hits are bigger and golden.
function damageNumber(x, y, amount, overkill) {
  const el = fxDiv("dmg" + (amount >= 5 ? " heavy" : ""), `left:${x}px;top:${y}px;--size:${Math.min(76, 30 + amount * 5)}px`, 1300);
  el.textContent = `-${amount}`;
  if (overkill > 0) el.innerHTML += `<small>OVERKILL</small>`;
}
// What flies off when each world's cards strike, fall or arrive (the pictures: PIECES in js/art-pieces.js).
// A world with no entry here gets the last one, and the plain burst.
const WORLD_BITS = { Simple: ["bit-leaf", "bit-turnip"], Wild: ["bit-banana", "bit-leaf"], Undead: ["bit-bone", "bit-goo"], Mortal: ["bit-petal", "bit-slash"], Cyber: ["bit-cube", "bit-byte"], none: ["bit-flame", "chip-violet"] };
function worldBits(x, y, world, n, reach = 1) {
  if (REDUCED_MOTION) return;
  const kinds = WORLD_BITS[world] || WORLD_BITS.none;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + Math.random() * 0.6, r = (46 + Math.random() * 48) * reach;
    fxDiv("bit", `left:${x}px;top:${y}px;--dx:${(Math.cos(a) * r).toFixed(0)}px;--dy:${(Math.sin(a) * r - 18).toFixed(0)}px;--r:${((Math.random() - 0.5) * 540).toFixed(0)}deg;--s:${(0.7 + Math.random() * 0.5).toFixed(2)};background-image:var(--art-${kinds[k % kinds.length]})`, 950);
  }
}
// The world of the card that just struck uid (null: a player): the other fighter, or the card just played.
function strikerWorld(uid) {
  const now = performance.now(), clash = U.clash && now - U.clash.at < 60 ? U.clash.uids.find(u => u !== uid) : null;
  const by = clash ?? (now - U.lungeAt < 80 ? U.lastAttacker : null);
  return (by != null ? findCard(by) : now - U.castAt < 1200 ? U.castCard : null)?.group;
}
// A burst where a blow lands, and bits of the striker's world flying off it.
function impactAt(x, y, amount, world) {
  if (REDUCED_MOTION) return;
  fxDiv("bang", `left:${x}px;top:${y}px;--s:${feelTier(amount).ring};--r:${(Math.random() * 60 - 30).toFixed(0)}deg;background-image:var(--art-bang-${WORLD_BITS[world] ? world : "none"})`, 450);
  worldBits(x, y, world, 4 + Math.min(6, amount), feelTier(amount).ring);
}
// Bits of the life crystal fly off when a player is hit.
const TIER_CHIP = { healthy: "chip-green", hurt: "chip-gold", low: "chip-red" };
function crystalChips(idx, n, spread = 1) {
  if (REDUCED_MOTION) return;
  const chip = TIER_CHIP[lifeTier(S.players[idx]).cls];
  const at = lifeCenter(idx), up = sideOf(idx) === "top" ? 1 : -1;
  for (let k = 0; k < n; k++) {
    const a = (Math.random() - 0.5) * Math.PI * spread, r = 60 + Math.random() * 90 * spread;
    fxDiv("life-chip", `left:${at.x}px;top:${at.y}px;--dx:${Math.sin(a) * r}px;--dy:${up * Math.cos(a) * r}px;--r:${(Math.random() - 0.5) * 540}deg;--s:${0.6 + Math.random() * 0.8};background-image:var(--art-${chip})`, 900);
  }
  for (const plate of document.querySelectorAll(`.plate[data-player="${idx}"], .si-player[data-player="${idx}"]`)) {
    plate.classList.remove("struck"); void plate.offsetWidth; plate.classList.add("struck");
  }
}
// You tried to play a card you can't afford: the mana row shakes and flashes red.
function nudgeMana(idx) {
  for (const el of document.querySelectorAll(`.mana[data-player="${idx}"], .si-player[data-player="${idx}"] .si-mana`)) {
    el.classList.remove("broke"); void el.offsetWidth; el.classList.add("broke");
  }
}
// Restart a CSS animation class on a card that is on the board right now.
function flashCard(uid, cls) {
  const el = document.querySelector(`.field-card[data-uid="${uid}"]`);
  if (!el) return;
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
}
// A short callout in the middle of the table, for big moments.
function callout(text, sub) {
  fxDiv("callout", "", 1600).innerHTML = `<b>${esc(text)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}`;
}

// ---------------------------------------------------------------------------
// Big entrances: a card costing 6 or more is shown large in the middle of the table,
// then flies to its place (or bursts, for a spell) with a shockwave.
// ---------------------------------------------------------------------------
const SHOWCASE_COST = 6;
function showcase(card, player) {
  const isChar = card.type === "Character";
  if (isChar) U.arriving.set(card.uid, performance.now() + 1300);
  fxBusy(1400);
  const box = document.createElement("div");
  box.className = "showcase";
  box.innerHTML = `${cardHTML(card)}<p>${esc(S.players[player].name)} plays</p>`;
  fxLayer().appendChild(box);
  const dim = document.createElement("div");
  dim.className = "showcase-dim";
  fxLayer().appendChild(dim);
  later(820, () => {
    dim.remove();
    const field = isChar && document.querySelector(`.field-card[data-uid="${card.uid}"]`);
    if (field) {
      const tx = field.offsetLeft + FIELD_W / 2 - L.mid.x, ty = field.offsetTop + FIELD_H / 2 - L.mid.y;
      box.animate([{ transform: "translate(-50%, -50%) scale(1)" }, { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0.545)` }], { duration: 260, easing: "cubic-bezier(.6,0,.9,.5)", fill: "forwards" });
      later(260, () => {
        box.remove();
        U.arriving.delete(card.uid);
        U.spawn.set(card.uid, { t: performance.now(), big: true });
        render();
        const c = { x: field.offsetLeft + FIELD_W / 2, y: field.offsetTop + FIELD_H / 2 };
        shockwave(c.x, c.y);
        shakeBy(10);
        sparkle(c.x, c.y, 18);
      });
    } else {
      box.classList.add("burst");
      shockwave(L.mid.x, L.mid.y);
      shakeBy(card.type === "Spell" ? 8 : 5);
      sparkle(L.mid.x, L.mid.y, 26);
      later(350, () => box.remove());
      if (isChar) { U.arriving.delete(card.uid); render(); }
    }
  });
  // a safety net, in case the board changed under the animation
  setTimeout(() => { box.remove(); dim.remove(); }, 2000);
}
function shockwave(x, y) {
  if (REDUCED_MOTION) return;
  fxDiv("shockwave", `left:${x}px;top:${y}px`, 700);
}

// Skill spotlight: the skill's icon pops above the card when it takes effect.
// A skill named for a moment over the character using it (which floating words bring one: FLOATS in js/table-effects.js).
function skillSpotlight(uid, skill) {
  if (!skill || REDUCED_MOTION) return;
  const p = charCenter(uid);
  fxDiv("skill-pop", `left:${p.x}px;top:${p.y - 30}px`, 1400).innerHTML = `<span>${skillIconHTML(DATA.skills[skill])}</span><b>${esc(skill)}</b>`;
  setTimeout(() => flashCard(uid, "skill-glow"), 0);
}

// Each world's cards enter the table their own way (cheaper cards; big ones get a showcase). The
// Entrance column of data/factions.csv names it; the animation is ".enter-<name>" in css/style.css.
function spawnClass(sp) {
  if (sp.big) return "spawn-7";
  const e = DATA.factions[sp.faction]?.entrance;
  return e ? "enter-" + e : "enter-assemble";
}

// ---------------------------------------------------------------------------
// The final blow (the end screen's numbers are in js/progress.js).
// ---------------------------------------------------------------------------
function finale(winner) {
  const game = S;
  U.endBadges = endBadges(winner);   // js/progress.js

  if (REDUCED_MOTION || matchRule("coached")) { U.ended = true; return; }
  fxBusy(2400);
  // the killing blow: the table drains to black and white, all but the attacker that struck it
  const hero = U.lastAttacker && performance.now() - U.lungeAt < 1500 ? U.lastAttacker : null;
  const st0 = document.getElementById("stage");
  later(U.lungeWind || 0, () => {
    st0.classList.add("final-blow");
    U.finalHero = hero;
    document.querySelector(`.field-card[data-uid="${hero}"]`)?.classList.add("final-hero");
    setTimeout(() => { st0.classList.remove("final-blow"); U.finalHero = null; }, 1600);
  });
  // slow motion on the winning blow, then the loser's life crystal shatters
  const anims = (document.getAnimations?.() || []).filter(a => !a.effect?.target?.closest?.(".actor, .pop-thing, .pop-beam"));   // the pop-up table's attack keeps its time
  anims.forEach(a => { a.playbackRate = 0.3; });
  setTimeout(() => anims.forEach(a => { a.playbackRate = 1; }), 700);
  const losers = winner == null ? [0, 1] : [1 - winner];
  later(450 + (U.lungeWind || 0), () => {
    for (const i of losers) { crystalChips(i, 28, 2); const at = lifeCenter(i); shockwave(at.x, at.y); }
    fxDiv("final-flash", "", 900);
    shakeBy(16);
  });
  setTimeout(() => { if (S === game) { U.ended = true; render(); } }, 1900 + (U.lungeWind || 0));
}

// ---------------------------------------------------------------------------
// A board that reacts: each side glows with its faction color, brighter as mana grows,
// and the table grows tense when someone is close to losing.
// ---------------------------------------------------------------------------
function sideStyle(p) {
  return `--fc:${DATA.factions[p.faction]?.color || "#8a6cf0"};--mana:${Math.min(1, p.manaMax / 10).toFixed(2)}`;
}
function isTense() {
  return !S.over && S.players.some(p => p.health / p.maxHealth < 0.35);
}

// ---------------------------------------------------------------------------
// Weight: a strong or boosted attacker winds up before it strikes. Its bonuses fly in and add
// up first (+1 Rally, +2 The Bow...), so you see why the blow is big; a heavy hitter (5 Attack
// or more) pulls back further and the table dims for a beat. Returns the wind-up in ms, which
// the blow's damage, freeze and shake wait for (see "lunge" in js/ui.js).
// ---------------------------------------------------------------------------
const HEAVY = 5, BONUS_STEP = 150;
function attackParts(c) {
  const parts = [];
  const add = (n, label) => { if (n) parts.push({ n, label }); };
  const printed = DATA.cardsById[c.id]?.attack ?? c.attack;
  const ch = ownerOf(c).champ;
  const LABELS = { equipment: "Equipment", lord: "Lord", rally: "Rally", aura: "Aura", champion: ch ? DATA.championAbilities[ch.id]?.name || "Champion" : "Champion", world: "Your world" };
  for (const s of statSources(c)) {   // the same parts the rules add up (js/engine.js)
    if (s.kind === "card") add(s.a - printed, c.levelUpCount ? "Levels" : "Grown");
    else add(s.a, LABELS[s.kind] || "Other");
  }
  const total = stats(c).a;
  add(total - printed - parts.reduce((n, p) => n + p.n, 0), "Other");   // anything not named above
  return { printed, parts, total };
}
function windUp(uid) {
  const c = findChar(uid)?.c;
  if (!c || REDUCED_MOTION) return 0;
  const { printed, parts, total } = attackParts(c);
  const heavy = total >= HEAVY;
  if (!heavy && !parts.length) return 0;
  const steps = parts.length ? parts.length + 1 : 0;
  const wind = Math.min(900, steps * BONUS_STEP + (heavy ? (total >= 8 ? 380 : 240) : 120));
  const at = charCenter(uid);
  const up = sideOf(c.owner) === "bottom" ? -1 : 1;   // the tally rises away from the table's edge
  if (parts.length) {
    const lines = [`⚔ ${printed}`, ...parts.map(p => `${p.n > 0 ? "+" : "−"}${Math.abs(p.n)} ${p.label}`)];
    lines.forEach((text, i) => later(i * BONUS_STEP, () => {
      fxDiv("bonus-pop", `left:${at.x + 70}px;top:${at.y + up * (10 + i * 22) - 10}px`, 1300).innerHTML = inkText(esc(text));
    }));
    later(lines.length * BONUS_STEP, () => { fxDiv("bonus-pop total", `left:${at.x + 70}px;top:${at.y + up * (10 + lines.length * 22) - 10}px`, 1300).innerHTML = inkText(`= ⚔ ${total}`); });
  }
  if (heavy) fxDiv("heavy-focus", `--x:${at.x}px;--y:${at.y}px;animation-duration:${wind + 350}ms`, wind + 400);
  fxBusy(wind + 700);
  return wind;
}

// ---------------------------------------------------------------------------
// The computer aims before it acts: the card it acts with lifts, and a red arrow points at its
// target for a moment, the way a person across the table reaches for a card. Returns how long
// to wait before the move happens (0 when there is nothing to show).
// ---------------------------------------------------------------------------
const AIM_MS = 520;
function aimSpot(ref) {
  if (ref == null) return null;
  if (ref === "shard") return { ...L.shard };
  if (typeof ref === "object" && ref.isPlayer) return plateCenter(ref.idx);
  const el = document.querySelector(`#board .field-card[data-uid="${ref}"], #board .small-card[data-uid="${ref}"]`);
  if (el) return { x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2, el };
  return null;
}
function aiAim(aim) {
  if (REDUCED_MOTION || U.screen !== "game") return 0;
  let from = aimSpot(aim.from), to = aimSpot(aim.to);
  if (!to) return 0;
  if (!from) {   // a spell from its hidden hand: the arrow starts from the hand at the top
    const box = document.querySelector("#board .opp-hand");
    from = box ? { x: box.offsetLeft + box.offsetWidth / 2, y: box.offsetTop + 40 } : { x: L.midX, y: 60 };
  }
  from.el?.classList.add("ai-aiming");
  (to.el || document.querySelector(`#board .plate[data-player="${aim.to?.idx}"]`))?.classList.add("ai-aimed");
  // an inked arrow: it bows a little, and its head turns the way it lands
  const cx = (from.x + to.x) / 2 + (to.y - from.y) * 0.12, cy = (from.y + to.y) / 2 - 40, turn = Math.atan2(to.y - cy, to.x - cx) * 180 / Math.PI;
  const d = `M${from.x} ${from.y} Q${cx} ${cy} ${to.x} ${to.y}`;
  const svg = `<svg width="${L.w}" height="${L.h}" viewBox="0 0 ${L.w} ${L.h}"><path class="a-ink" d="${d}"/><path class="a-line" d="${d}"/><circle cx="${from.x}" cy="${from.y}" r="11"/>
    <path class="a-head" d="M14 0L-22 -21L-14 0L-22 21Z" transform="translate(${to.x} ${to.y}) rotate(${turn.toFixed(1)})"/></svg>`;
  const ms = Math.round(AIM_MS * AI_SPEEDS[U.aiSpeed].k);
  fxDiv(aim.ability ? "ai-aim ability" : "ai-aim", "", ms + 60).innerHTML = svg;   // an ability aims in gold, an attack in red
  return ms;
}
function clearAiAim() {
  document.querySelectorAll(".ai-aiming, .ai-aimed").forEach(el => el.classList.remove("ai-aiming", "ai-aimed"));
  document.querySelectorAll(".ai-aim").forEach(el => el.remove());
}

// Cards on the table react: allies flinch when one of theirs falls, and a Zombie leans
// toward an enemy that dies.
function reactToDeath(uid, delay) {
  const c = findCard(uid);
  if (!c || REDUCED_MOTION) return;
  later(delay + 120, () => {
    for (const ally of S.players[c.owner]?.field.chars || []) flashCard(ally.uid, "flinch");
    for (const foe of S.players[1 - c.owner]?.field.chars || []) if (hasTribe(foe, "Zombie")) flashCard(foe.uid, sideOf(foe.owner) === "top" ? "hunger-down" : "hunger-up");
  });
}
