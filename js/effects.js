// Card effects as data.
// What a card does is written in the Effect column of data/cards.csv, using a small set of
// actions (damage, buff, levelUp, fetch, summon...). This file reads that text once when the
// game loads, checks it, and turns it into the EFFECTS and hooks the engine runs. A new card
// built from these actions needs no new code. data/README.md lists every action with examples.
//
// The Effect text is one or more clauses separated by ";". Each clause says when it happens
// and what happens, with the actions separated by ",":
//     play: target character harm, damage target 1+boost
//     endTurn: buff self 0 2
//     cost: set 1 if #allies.Monkey>=3
// Any action may end with "if <number test>", for example "if #allies.Monkey>=3".
//
// A few cards change the core rules (IP Man, The Man Ape, Soul Shepard...). That logic stays
// in the engine as a named rule, and the card's Effect switches it on: "rule: redirect".
// One-off abilities are in SCRIPTS below, and the Effect points to them: "script messenger".

// When a clause happens. Each word is described once, here: "says" starts the plain-English
// explanation (tools/explain-effect.js reads it), "desc" is the full meaning for builders.
const WHEN = {
  play: { says: "When played", desc: "When the spell is cast, the Signal character enters, the area is played, or the ability is used" },
  enter: { says: "When it enters the field", desc: "When the character enters the field" },
  endTurn: { says: "At the end of its owner's turn", desc: "At the end of its owner's turn (for equipment: of the holder's owner)" },
  attack: { says: "When it attacks", desc: "When the character attacks" },
  hurt: { says: "When it takes damage and survives", desc: "When the character takes damage and survives" },
  reanimate: { says: "When it comes back through Reanimate", desc: "When the character comes back through Reanimate" },
  unblocked: { says: "When it attacks the player and nobody blocks it", desc: "When the character's attack on the player isn't blocked, after the damage" },
  allyLevelUp: { says: "When another of its owner's characters levels up", desc: "When another of its owner's characters levels up" },
  gearEnters: { says: "When equipment enters its owner's field", desc: "When equipment enters its owner's field" },
  allyEnters: { says: "When another character enters its owner's field", desc: "When another character enters its owner's field (`that` is the character that entered)" },
  allyDies: { says: "When another of its owner's characters dies", desc: "When another of its owner's characters is sent to the graveyard (`that` is the character that died; one that comes back through Reanimate hasn't died)" },
  maxLevel: { says: "When it reaches its last level", desc: "When the character reaches its last level" },
  cost: { says: "Its cost", desc: "Changes the card's mana cost" },
  aura: { says: "While it is on the field", desc: "A lasting bonus while the character or area is on the field: stats, or a skill" },
  grants: { says: "The character holding it has", desc: "Equipment: the holder has this skill" },
  rule: { says: "Special rule", desc: "Switches on one of the engine's special rules for this card (see RULE_WORDS)" },
  counter: { says: "A counter spell: it can stop", desc: "A counter spell: the kinds of play it can stop (character, spell, spellSingle, spellMany)" },
};

// The special rules a "rule:" clause can switch on, and what must follow each name.
// The rules themselves are in js/engine.js and the js/rules-*.js files; search there for the name in quotes.
const RULE_WORDS = {
  lord: "<Fracture> <n>: while on the field, that faction's cards get +n, its spells +n, and curses can't target its cards",
  pest: "<n>: it goes on the enemy's side, isn't theirs to use, and deals n damage to them at the start of their turn (js/rules-infest.js)",
  brood: "<n>: its Infest puts n Milktooths, not 1",
  devour: "<n>: instead of dying it eats n Milktooths from the enemy's side and comes back",
  redirect: ": once per turn, the first damage to it or its player goes to an enemy of its player's choice",
  shepherd: "<Kind>: when another card of that faction dies, absorb its stats or return it to hand",
  defend: "<n>: +n to all stats while blocking",
  sacrifice: "<Kind>: after its owner's Battle phase, may sacrifice one of that faction for +1 to all stats and a full heal",
  freeEquip: ": its owner's equipment costs nothing",
  equipCostMax: "<n>: equipping this character costs at most n",
  levelGain: "<attack> <health>: what each Level Up gives it",
  levelCap: "<n or none>: how many times it can Level Up",
  survive: "<fights> <CardID>: transforms into that card after living through that many fights",
  activate: ": an area whose play effect can be used once in each of its owner's Setup phases",
  strike: ": equipment whose play effect its holder can use once per Battle phase",
  teach: "<Skill>: equipment that gives its holder the skill for good",
  grieve: "<Kind> <n>: each time a character of that fracture or tribe (Any: any character) is sent from the field to a graveyard, either side, this card gets +1 Health for the first n, then +1 Attack for each one after; counted from the start of the match wherever the card is",
};

// ---------------------------------------------------------------------------
// Reading the text
// ---------------------------------------------------------------------------
// Split on a separator, but not inside "quotes".
function splitOutside(text, sep) {
  const out = []; let cur = "", q = false;
  for (const ch of text) {
    if (ch === '"') q = !q;
    if (ch === sep && !q) { out.push(cur); cur = ""; } else cur += ch;
  }
  out.push(cur);
  return out.map(x => x.trim()).filter(Boolean);
}
const words = text => (text.match(/"[^"]*"|\S+/g) || []).map(w => w.replace(/^"|"$/g, ""));

// Who an action affects. "allies.Monkey.other" = your Monkey characters except this card.
// The card piles grave (your graveyard), graves (both), deck and hand hold cards that aren't on the
// table, for pick and take: "grave.Monkey.character" = the Monkey characters in your graveyard.
// Piles never hold tokens (cards made during play, like Master Rat's Turtles).
const PILE_BASES = ["grave", "graves", "deck", "hand"];
// Who an action can affect, each with its plain-English meaning (tools/explain-effect.js reads it).
const SELECTOR_WORDS = {
  self: "this card", target: "the picked target", that: "the character that entered or died", holder: "the character holding it", allies: "your characters",
  enemies: "the other player's characters", everyone: "every character", me: "you", foe: "the other player",
  gear: "stored equipment on both backlines", grave: "your graveyard", graves: "both graveyards", deck: "your deck", hand: "your hand",
};
const SELECTOR_BASES = Object.keys(SELECTOR_WORDS);
// Each narrowing word is worked out once, here, when the cards are read (not each time the action
// runs), and a word that is nothing known stops the game with a message naming the card.
function parseSelector(text, where) {
  const [base, ...filters] = text.split(".");
  if (!SELECTOR_BASES.includes(base)) throw new Error(`${where}: "${text}" is not someone an action can affect. Use one of: ${SELECTOR_BASES.join(", ")}.`);
  return { base, filters, fns: filters.map(f => selectorFilter(f, where)).filter(Boolean), strongest: filters.includes("strongest") };
}
const ALL_TRIBES = new Set(), ALL_CLASSES = new Set();
for (const card of DATA.cardList) { card.tribes.forEach(t => ALL_TRIBES.add(t)); card.classes.forEach(k => ALL_CLASSES.add(k)); }
for (const f of Object.keys(TRIBE_FAMILIES)) ALL_TRIBES.add(f);   // tribe families, if game_rules.csv defines any
function selectorFilter(f, where) {
  if (f === "other") return (c, ctx) => c !== ctx.card;
  if (f === "leveler") return c => hasSkill(c, "Level Up");
  if (f === "levels") return c => c.keptLevels > 0;
  if (f === "enemy") return (c, ctx) => masterOf(c) !== ctx.owner;   // a Milktooth on your side is the enemy's
  if (f === "mine") return (c, ctx) => masterOf(c) === ctx.owner;
  if (f === "strongest") return null;   // handled after filtering
  if (f === "swift") return c => isSwift(c);
  if (f === "tower") return c => skillNow(c, "Tower");
  const has = f.match(/^has:(.+)$/);                                                               // has:Reanimate: has that skill
  if (has) { if (where && !DATA.skills[has[1]]) throw new Error(`${where}: "${has[1]}" is not a skill (in "${f}").`); return c => hasSkill(c, has[1]); }
  if (["character", "spell", "equipment", "area"].includes(f)) return c => c.type.toLowerCase() === f;   // a kind of card
  const cost = f.match(/^cost(<=|>=|=)(\d+)$/);                                                     // cost<=2: by printed mana cost
  if (cost) { const n = Number(cost[2]); return { "<=": c => c.manaCost <= n, ">=": c => c.manaCost >= n, "=": c => c.manaCost === n }[cost[1]]; }
  const not = f.match(/^not:(.+)$/);                                                               // not:primate: anything but that
  if (not) { const fn = selectorFilter(not[1], where); return fn ? (c, ctx) => !fn(c, ctx) : null; }
  // Fracture, tribe or class, written plainly (allies.Undead, allies.Monkey, allies.Student) or with
  // its kind in front (allies.class:Fighter). Use the kind if a name is ever two things; the plain
  // word means the fracture first, then the tribe, then the class.
  const kind = f.match(/^(fracture|tribe|class):(.+)$/);
  if (kind) return { fracture: c => inGroup(c, kind[2]), tribe: c => hasTribe(c, kind[2]), class: c => hasClass(c, kind[2]) }[kind[1]];
  if (DATA.factions[f]) return c => inGroup(c, f);
  if (ALL_TRIBES.has(f)) return c => hasTribe(c, f);
  if (ALL_CLASSES.has(f)) return c => hasClass(c, f);
  // a CardID (or a token's id); anything else is a typing mistake, which used to match nothing
  if (where && !DATA.cardsById[f] && !TOKENS[f]) throw new Error(`${where}: "${f}" is not a fracture, tribe, class, CardID or narrowing word (data/README.md lists them).`);
  return c => c.id === f;
}
function select(sel, ctx) {
  let list;
  switch (sel.base) {
    case "self": list = ctx.card ? [ctx.card] : []; break;
    case "target": list = ctx.target ? [ctx.target] : []; break;
    case "that": list = ctx.that ? [ctx.that] : []; break;   // allyEnters and allyDies: who it was
    case "holder": list = ctx.holder ? [ctx.holder] : []; break;
    case "allies": list = crewOf(ctx.owner); break;
    case "enemies": list = [...crewOf(foeOf(ctx.owner)), ...pestsOn(ctx.owner)]; break;
    case "everyone": list = allChars(); break;
    case "me": return [ctx.owner];
    case "foe": return [foeOf(ctx.owner)];
    case "gear": return S.players.flatMap(p => p.field.equips);
    case "grave": list = ctx.owner.grave.filter(c => !c.token); break;
    case "graves": list = S.players.flatMap(p => p.grave).filter(c => !c.token); break;
    case "deck": list = ctx.owner.deck.filter(c => !c.token); break;
    case "hand": list = ctx.owner.hand.filter(c => !c.token); break;
  }
  for (const fn of sel.fns) list = list.filter(c => !c.isPlayer && fn(c, ctx));
  if (sel.strongest && list.length) list = [list.reduce((a, b) => (stats(b).a > stats(a).a ? b : a))];
  return list;
}

// Numbers: whole numbers and these words, joined with + or -:
//   #allies.Monkey      how many there are       #allies.Monkey>=3   1 if at least 3, else 0
//   nest                the Milktooths on the enemy's side; nest/2 is half of them, rounded down
//   boost               The Simplistic's +3 on Simple spells
//   ripen               1 after Ripen was cast   amount   the damage being redirected (IP Man)
//   statline            this card's Attack plus Health
//   2*#enemies          numbers can be multiplied with * (it is worked out before + and -)
function parseNumber(text, where) {
  const terms = text.replace(/-/g, "+-").split("+").filter(Boolean).map(t => {
    const neg = t.startsWith("-"); const body = neg ? t.slice(1) : t;
    if (body.includes("*")) {   // a product: each factor is a number of its own
      const fs = body.split("*").map(f => parseNumber(f, where));
      const prod = ctx => fs.reduce((n, f) => n * f(ctx), 1);
      return neg ? ctx => -prod(ctx) : prod;
    }
    let fn;
    if (/^\d+$/.test(body)) { const n = Number(body); fn = () => n; }
    else if (/^nest(\/\d+)?$/.test(body)) { const by = Number(body.split("/")[1] || 1); fn = ctx => Math.floor(pestsOn(foeOf(ctx.owner)).length / by); }
    else if (body === "boost") fn = ctx => spellBoost(ctx);
    else if (body === "ripen") fn = ctx => (ctx.owner.ripen ? 1 : 0);
    else if (body === "amount") fn = ctx => ctx.amount || 0;
    else if (body === "statline") fn = ctx => (ctx.card ? ctx.card.attack + ctx.card.health : 0);
    else if (body.startsWith("#")) {
      const m = body.slice(1).match(/^([^<>=]+?)(>=(\d+))?$/);
      if (!m) throw new Error(`${where}: "${t}" is not a number.`);
      const sel = parseSelector(m[1], where), min = m[3] != null ? Number(m[3]) : null;
      fn = ctx => { const n = select(sel, ctx).length; return min == null ? n : n >= min ? 1 : 0; };
    } else throw new Error(`${where}: "${t}" is not a number.`);
    return neg ? ctx => -fn(ctx) : fn;
  });
  if (!terms.length) throw new Error(`${where}: a number is missing.`);
  return ctx => terms.reduce((n, f) => n + f(ctx), 0);
}

// "convert": infection, the Undead world's ability (the core rules don't name a tribe).
// An infected character gains the Zombie tribe on top of the tribes it had, so cards that care
// about Zombies reach it. It keeps its own fracture (the owner's choice: it doesn't join the
// Undead world) and its class.
function makeZombie(t) {
  if (!(t.tribes || []).includes("Zombie")) t.tribes = [...(t.tribes || []), "Zombie"];
}

function convertToZombie(ctx, t, givesReanimate) {
  const foe = foeOf(ctx.owner);
  if (t.owner !== foe.idx || ctx.owner.field.chars.length >= RULES.maxChars) {
    if (givesReanimate || t.owner === ctx.owner.idx) makeZombie(t);
    return;
  }
  foe.field.chars.splice(foe.field.chars.indexOf(t), 1);
  makeZombie(t);
  t.owner = ctx.owner.idx; t.rallyBonus = 0;
  if (givesReanimate && !hasSkill(t, "Reanimate")) { t.skills.push("Reanimate"); t.reanimated = false; }
  ctx.owner.field.chars.push(t);
  updateRally(ctx.owner); updateRally(foe);
  emit("text", { uid: t.uid, say: "infected" });
  log(`${ctx.owner.name} takes control of ${t.name}.`);
}

// Each action: what it needs (s = selector, n = number, w = word, c = CardID) and what it does.
// The characters, and the players, in a list an action was given (a list can hold both).
const charsIn = list => list.filter(x => x && !x.isPlayer && !S.players.includes(x));
const playersIn = list => list.filter(x => x && (x.isPlayer || S.players.includes(x))).map(x => (x.isPlayer ? S.players[x.idx] : x));
const ACTIONS = {
  // damage and stats
  damage: ["sn", (ctx, who, n) => {
    const amt = n(ctx), list = who(ctx);
    for (const c of charsIn(list)) dealDamageToCharacter(c, amt);
    for (const p of playersIn(list)) dealDamageToPlayer(p, amt);
  }],
  damageAll: ["nw?", (ctx, n, other) => damageEverything(n(ctx), other === "other" ? ctx.card : null)],   // "other": not this card
  buff: ["snn", (ctx, who, a, h) => { for (const c of charsIn(who(ctx))) { c.attack += a(ctx); c.currentHealth += h(ctx); } }],
  shrink: ["sn", (ctx, who, n) => {   // loses attack and health
    const amt = n(ctx);
    const hit = charsIn(who(ctx));
    for (const c of hit) { trimRunt(c); c.attack -= amt; c.currentHealth -= amt; }   // all of them first, then who died
    for (const c of hit) { emit("charDamage", { uid: c.uid, amount: amt }); checkDeath(c); }
  }],
  setStats: ["snn", (ctx, who, a, h) => { for (const c of charsIn(who(ctx))) { c.attack = a(ctx); c.currentHealth = h(ctx); } }],
  loseAttack: ["sn", (ctx, who, n) => { for (const c of charsIn(who(ctx))) c.attack = Math.max(0, c.attack - n(ctx)); }],
  grow: ["sn", (ctx, who, n) => { for (const c of charsIn(who(ctx))) { c.currentHealth += n(ctx); c.baseHealth += n(ctx); } }],
  levelUp: ["sn", (ctx, who, n) => { for (const c of charsIn(who(ctx))) levelUp(c, n(ctx)); }],
  levelDown: ["s", (ctx, who) => { for (const c of charsIn(who(ctx))) levelDown(c); }],   // takes back one Level Up
  destroy: ["s", (ctx, who) => { for (const c of charsIn(who(ctx))) destroyCharacter(c); }],
  destroyArea: ["s", (ctx, who) => {
    for (const a of who(ctx)) { const f = findArea(a.uid); if (f) { f.p.field.areas.splice(f.i, 1); f.p.grave.push(a); log(`${a.name} was destroyed.`); } }
    sweepDeaths();
  }],
  mend: ["s", (ctx, who) => { for (const c of charsIn(who(ctx))) { const was = c.currentHealth; healFully(c); if (c.currentHealth > was) emit("text", { uid: c.uid, say: "mend", n: c.currentHealth - was }); } }],   // heals all damage
  // Infest (js/rules-infest.js)
  infest: ["n", (ctx, n) => infest(foeOf(ctx.owner), n(ctx))],
  bite: ["n", (ctx, n) => bite(foeOf(ctx.owner), n(ctx))],   // the first n Milktooths over there bite now
  stitch: ["sn", (ctx, who, n) => { for (const c of charsIn(who(ctx))) c.stitched = { round: S.round, extra: n(ctx) }; }],   // dying this turn, its Infest puts n more
  // skills
  grant: ["sww?", (ctx, who, skill, temp) => {
    for (const c of charsIn(who(ctx))) {
      if (hasSkill(c, skill)) continue;
      c.skills.push(skill);
      if (skill === "Reanimate") c.reanimated = false;
      if (temp === "temp") (c.tempSkills = c.tempSkills || []).push(skill);
    }
  }],
  removeSkill: ["sw", (ctx, who, skill) => { for (const c of charsIn(who(ctx))) removeSkill(c, skill); }],
  disable: ["s", (ctx, who) => {
    for (const c of charsIn(who(ctx))) { c.skills = []; c.disabled = true; c.ability = ""; updateRally(ownerOf(c)); emit("text", { uid: c.uid, say: "disabled" }); }
    sweepDeaths();
  }],
  convert: ["sw?", (ctx, who, extra) => {
    for (const c of charsIn(who(ctx))) convertToZombie(ctx, c, extra === "reanimate");
    // Changing faction or side can take away a bonus that was keeping a character alive
    // (The Simplistic's +3, an area). Without this check it stayed on the table at 0 health.
    sweepDeaths();
  }],
  transform: ["sc", (ctx, who, id) => { for (const c of charsIn(who(ctx))) transformCharacter(c, id); }],
  // players and cards
  heal: ["sn", (ctx, who, n) => { for (const p of playersIn(who(ctx))) healPlayer(p, n(ctx)); }],
  maxMana: ["sn", (ctx, who, n) => {
    for (const p of playersIn(who(ctx))) { const k = n(ctx); p.manaMax = Math.max(0, p.manaMax + k); p.mana = k > 0 ? p.mana + k : Math.min(p.mana, p.manaMax); }
  }],
  draw: ["snn?", (ctx, who, n, most) => { for (const p of playersIn(who(ctx))) for (let k = Math.min(n(ctx), most ? most(ctx) : Infinity); k > 0; k--) drawCard(p); }],   // an extra number is the most it draws
  discardHand: ["s", (ctx, who) => { for (const p of playersIn(who(ctx))) while (p.hand.length) p.grave.push(p.hand.pop()); }],
  fetch: ["c", (ctx, id) => { const c = takeFromDeck(ctx.owner, x => x.id === id); if (c) addToHand(ctx.owner, c); }],
  shuffle: ["", ctx => shuffle(ctx.owner.deck)],
  summon: ["cn", (ctx, id, n) => {   // a card from cards.csv, or a token from tokens.csv
    for (let k = n(ctx); k > 0; k--) { const c = newCard(DATA.cardsById[id] || TOKENS[id]); if (!putOnField(c, ctx.owner)) break; }
  }],
  summonFromDeck: ["c", (ctx, id) => {
    if (ctx.owner.field.chars.length >= RULES.maxChars) return;
    const c = takeFromDeck(ctx.owner, x => x.id === id);
    if (c) { putOnField(c, ctx.owner); log(`${c.name} comes to the field from ${ctx.owner.name}'s deck.`); }
  }],
  drainLife: ["s", (ctx, who) => { for (const c of charsIn(who(ctx))) { const st = stats(c); healPlayer(ctx.owner, st.a + st.h); } }],
  // cards from piles: pick (the player chooses) and take (from the top of the deck, no choice)
  pick: ["snww?", (ctx, pile, n, to, prompt) => {
    const cards = pile(ctx), p = ctx.owner, k = n(ctx);
    if (!cards.length || (to === "field" && p.field.chars.length >= RULES.maxChars)) return;
    const where = to === "field" ? "bring back to the field" : "return to your hand";
    ask({
      kind: "choose", source: ctx.card, owner: p.idx, title: ctx.card.name, cards, pick: k,
      prompt: prompt || `Pick ${k === 1 ? "a card" : `up to ${k} cards`} to ${where}.`,
      ...(to === "field" ? { options: [{ id: "field", label: "Bring it back to the field" }], resolve: "rise" } : { resolve: "toHand" }),
    });
  }, ([pile, , to], where) => {
    if (!PILE_BASES.includes(pile.split(".")[0]) || !["hand", "field"].includes(to)) throw new Error(`${where}: write pick as "pick <grave|graves|deck|hand>.<narrowing> <how many> hand|field", optionally followed by "the question in quotes".`);
  }],
  take: ["snw", (ctx, pile, n, to) => {
    const p = ctx.owner;
    for (const c of pile(ctx).slice(-n(ctx))) {   // the deck's top is its end
      if (to === "field" && p.field.chars.length >= RULES.maxChars) break;
      p.deck.splice(p.deck.indexOf(c), 1);
      if (to === "field") putOnField(c, p); else addToHand(p, c);
    }
  }, ([pile, , to], where) => {
    if (pile.split(".")[0] !== "deck" || !["hand", "field"].includes(to)) throw new Error(`${where}: write take as "take deck.<narrowing> <how many> hand|field".`);
  }],
  discardDraw: ["w?", (ctx, prompt) => {
    if (ctx.owner.hand.length) ask({ kind: "choose", source: ctx.card, owner: ctx.owner.idx, title: ctx.card.name, prompt: prompt || "Pick a card from your hand to discard. Then you draw a card.", cards: ctx.owner.hand.slice(), pick: 1, required: true, resolve: "discardDraw" });
  }],
  flag: ["w", (ctx, name) => { ctx.owner[name] = true; }],
  say: ["sww?", (ctx, who, text, color) => { for (const c of charsIn(who(ctx))) emit("text", { uid: c.uid, text, color: color || "#ffffff" }); }],
  script: ["w", (ctx, name) => SCRIPTS[name](ctx)],
  // cost clauses only
  reduce: ["n", null], set: ["n", null],
};
const TARGET_KINDS = { character: "char", characterOrPlayer: "charOrPlayer", area: "area" };

function parseAction(text, where) {
  let [body, cond] = text.split(/\s+if\s+/);
  const [name, ...args] = words(body);
  const def = ACTIONS[name];
  if (!def) throw new Error(`${where}: "${name}" is not an action. Known actions: ${Object.keys(ACTIONS).join(", ")}.`);
  const sig = [...def[0].matchAll(/(\w)(\?)?/g)].map(m => ({ k: m[1], optional: !!m[2] }));
  const needed = sig.filter(x => !x.optional).length;
  if (args.length < needed || args.length > sig.length) throw new Error(`${where}: "${body.trim()}" has the wrong number of parts.`);
  const parsed = args.map((a, i) => {
    const k = sig[i].k;
    if (k === "s") { const sel = parseSelector(a, where); return ctx => select(sel, ctx); }
    if (k === "n") return parseNumber(a, where);
    if (k === "c") { if (!DATA.cardsById[a] && !TOKENS[a]) throw new Error(`${where}: "${a}" is not a CardID.`); return a; }
    if (name === "script" && !SCRIPTS[a]) throw new Error(`${where}: there is no script called "${a}".`);
    return a;
  });
  def[2]?.(args, where);   // an action's own check of how it is written
  const test = cond ? parseNumber(cond, where) : null;
  return { name, args: parsed, kinds: sig.map(x => x.k), test, run: ctx => { if (!test || test(ctx) > 0) def[1](ctx, ...parsed); } };
}

// Turn a card's Effect text into { play, enter, endTurn, ..., cost, aura, grants }.
function compileEffect(text, where) {
  const out = {};
  for (const clause of splitOutside(text, ";")) {
    const m = clause.match(/^(\w+)\s*:\s*(.*)$/);
    if (!m || !WHEN[m[1]]) throw new Error(`${where}: "${clause}" must start with one of: ${Object.keys(WHEN).join(", ")}, then a colon.`);
    const [, when, rest] = m;
    const parts = splitOutside(rest, ",");
    if (when === "grants") { out.grants = parts; continue; }
    if (when === "counter") {
      const kinds = words(rest);
      for (const k of kinds) if (!COUNTER_KINDS[k]) throw new Error(`${where}: "${k}" is not something a counter can stop. Use: ${Object.keys(COUNTER_KINDS).join(", ")}.`);
      if (!kinds.length) throw new Error(`${where}: say what the counter stops, for example "counter: spell".`);
      out.counter = kinds;
      continue;
    }
    if (when === "rule") {
      out.rule = out.rule || {};
      for (const part of parts) {
        const [name, ...args] = words(part);
        if (!RULE_WORDS[name]) throw new Error(`${where}: "${name}" is not a rule. Known rules: ${Object.keys(RULE_WORDS).join(", ")}.`);
        const needs = RULE_WORDS[name].split(":")[0].split(">").length - 1;
        if (args.length !== needs) throw new Error(`${where}: write this rule as "${name} ${RULE_WORDS[name].split(":")[0]}".`);
        out.rule[name] = args;
      }
      continue;
    }
    const block = out[when] || (out[when] = { steps: [] });
    for (const part of parts) {
      const w = words(part);
      if (w[0] === "target") {
        if (when !== "play") throw new Error(`${where}: only a play clause can pick a target.`);
        const [kind, ...filters] = (w[1] || "").split(".");
        if (!TARGET_KINDS[kind] || !["harm", "help", "steal"].includes(w[2])) throw new Error(`${where}: write a target as "target character|characterOrPlayer|area harm|help|steal".`);
        block.target = TARGET_KINDS[kind]; block.intent = w[2];
        const fs = filters.map(f => selectorFilter(f, where)).filter(Boolean);
        if (fs.length) block.filter = (c, ctx) => fs.every(f => f(c, ctx));
        if (filters.includes("enemy")) block.players = (idx, ctx) => idx !== ctx.owner.idx;
      } else if (when === "aura") {
        if (w[0] === "buff" && w.length === 4) block.steps.push({ sel: parseSelector(w[1], where), a: parseNumber(w[2], where), h: parseNumber(w[3], where) });
        else if (w[0] === "grant" && w.length === 3) (block.grants = block.grants || []).push({ sel: parseSelector(w[1], where), skill: w[2] });
        else throw new Error(`${where}: an aura is written "aura: buff <who> <attack> <health>" or "aura: grant <who> <Skill>".`);
      } else {
        block.steps.push(parseAction(part, where));
      }
    }
  }
  return out;
}

// One-off abilities that don't fit the actions above.
const SCRIPTS = {
  messenger(ctx) {
    const foe = foeOf(ctx.owner);
    const top = foe.deck[foe.deck.length - 1];
    if (!top) return;
    ask({
      kind: "choose", source: ctx.card, owner: ctx.owner.idx, title: `Top of ${foe.name}'s deck`,
      prompt: "Put this card on top of your deck, or discard it.",
      cards: [top], options: [{ id: "take", label: "Put on my deck" }, { id: "discard", label: "Discard it" }],
      resolve: "messenger", required: true,   // one of the two, as the card says: no Skip (a Skip used to discard it too)
    });
  },
  digitalDrainage(ctx) {
    const levelers = ctx.owner.field.chars.filter(c => hasSkill(c, "Level Up"));
    for (const c of levelers) levelUp(c, 3);
    const alive = levelers.filter(c => ctx.owner.field.chars.includes(c));
    if (!alive.length) return;
    const top = alive.reduce((a, b) => (stats(b).a > stats(a).a ? b : a));
    const drain = top.levelUpCount || 0;
    for (const c of foeOf(ctx.owner).field.chars) { c.attack -= drain; emit("text", { uid: c.uid, say: "drain", n: drain }); }
  },
};

// Tokens (cards made during play, like Master Rat's Turtles) are data/tokens.csv: DATA.tokensById.
// "summon <id> <n>" makes them; pick and take skip them.
const TOKENS = DATA.tokensById;

// ---------------------------------------------------------------------------
// Building the game's tables
// ---------------------------------------------------------------------------
const CARD_FX = {};   // CardID -> compiled effect
for (const card of DATA.cardList) if (card.effect) CARD_FX[card.id] = compileEffect(card.effect, `data/cards.csv, ${card.id}, Effect`);
for (const t of DATA.tokenList) if (t.effect) CARD_FX[t.id] = compileEffect(t.effect, `data/tokens.csv, ${t.id}, Effect`);

const runSteps = (steps, ctx) => { for (const s of steps) s.run(ctx); };

// EFFECTS[CardID]: the play clause in the shape the engine and the computer player use:
// { target, intent, filter, players, apply(ctx, target), now(ctx) }.
const EFFECTS = {};
for (const card of DATA.cardList) {
  const play = CARD_FX[card.id]?.play;
  if (!play) continue;
  EFFECTS[card.id] = play.target
    ? { target: play.target, intent: play.intent, filter: play.filter, players: play.players, apply: (ctx, t) => runSteps(play.steps, { ...ctx, target: t }) }
    : { now: ctx => runSteps(play.steps, ctx) };
}

// Run one card's clause for an event. ctx needs owner; card defaults to c.
function runHook(c, when, ctx) {
  if (!c || c.disabled) return;
  const block = CARD_FX[c.id]?.[when];
  if (block?.steps) runSteps(block.steps, { card: c, ...ctx });
}

// The number an action in a card's play clause uses right now, for words on the screen, so they
// follow the card table: playAmount(blade, "damage") is 3 for Kenshi's Blade. Null when the play
// clause has no such action.
function playAmount(c, action) {
  const step = CARD_FX[c.id]?.play?.steps.find(s => s.name === action);
  const k = step ? step.kinds.indexOf("n") : -1;
  if (k < 0) return null;
  return step.args[k]({ card: c, owner: S.players[c.owner ?? S.active] });
}

// A card's special rule from its Effect ("rule: defend 10" gives ["10"]), or undefined when it
// doesn't have that rule. A disabled card has none.
const cardRule = (c, name) => (c && !c.disabled ? CARD_FX[c.id]?.rule?.[name] : undefined);

// What a counter spell can stop (["character", "spell"]), or undefined for any other card.
const counterKinds = c => CARD_FX[c.id]?.counter;

// Mana cost after "cost:" clauses ("reduce N", "set N if ...").
function costFromEffect(c, p) {
  const block = CARD_FX[c.id]?.cost;
  let cost = c.manaCost;
  if (block) {
    const ctx = { card: c, owner: p };
    for (const s of block.steps) {
      if (s.test && !(s.test(ctx) > 0)) continue;
      if (s.name === "reduce") cost = Math.max(0, cost - s.args[0](ctx));
      else if (s.name === "set") cost = s.args[0](ctx);
    }
  }
  if (c.type === "Spell" && eventNow("spell_surge")) cost = Math.max(0, cost - 1);   // the Spell Surge event
  return cost;
}

// Cards on a player's side that can have an aura: their characters and their areas.
const auraSources = p => [...p.field.chars, ...p.field.areas].filter(src => !src.disabled && CARD_FX[src.id]?.aura);

// Stat bonuses a character gets from aura clauses on its own side (itself included).
function auraBonus(c, p) {
  let a = 0, h = 0;
  for (const src of auraSources(p)) {
    const ctx = { card: src, owner: p };
    const k = src.type === "Area" && eventNow("amplified_areas") ? 2 : 1;   // the Amplified Areas event doubles area bonuses
    for (const st of CARD_FX[src.id].aura.steps) if (select(st.sel, ctx).includes(c)) { a += st.a(ctx) * k; h += st.h(ctx) * k; }
  }
  return { a, h };
}

// The skills some card in the game can give (grants: or aura: grant). skillNow() only looks for a
// given skill when it is one of these, which keeps the common checks (Tower, Challenge) fast.
const GRANTABLE = new Set(Object.values(CARD_FX).flatMap(fx => [...(fx.grants || []), ...(fx.aura?.grants || []).map(g => g.skill)]));

// A skill a character has without it being printed on the card: from equipment it holds
// ("grants: Swift") or from an aura on its side ("aura: grant allies.Fighter Parry", Fighter being a class).
// The rules ask through skillNow() in js/engine.js.
function grantsSkill(c, skill) {
  if ((c.equipped || []).some(e => !e.disabled && CARD_FX[e.id]?.grants?.includes(skill))) return true;
  const p = ownerOf(c);
  return auraSources(p).some(src => (CARD_FX[src.id].aura.grants || []).some(g => g.skill === skill && select(g.sel, { card: src, owner: p }).includes(c)));
}
