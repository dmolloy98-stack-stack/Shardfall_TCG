// The Scree's rules (js/rules-infest.js): Infest, Drain, Milktooths and squashing, Cairn and Dinner Bell.
//   node tools/infest-test.js .
const fs = require('fs'), dir = process.argv[2] || '.';
eval(require('./rules-code')(dir, ['champions', 'ai']) + `
let fails = 0;
const ok = (name, cond, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra != null ? ' ' + extra : '')); if (!cond) fails++; };
const start = (abilities = false, a = 'scree_starter', b = 'simple_starter') => {
  newGame({ deckId: a, opponentDeckId: b, mode: 'hotseat', seed: 5, shard: false, abilities, sift: false });
  for (const p of S.players) { p.hand.length = 0; p.mana = p.manaMax = 20; p.hasDrawn = true; p.manaToken = false; }
  S.phase = PHASE.SETUP;
  return S.players;
};
const put = (p, id) => { const c = cardById(id); putOnField(c, p); S.pending = null; return c; };
const give = (p, id) => { const c = cardById(id); p.hand.push(c); return c; };
const turnTo = i => { for (let k = 0; k < 4; k++) { if (S.active === i && S.phase === PHASE.DRAW) return; endTurn(); } };

{ const [a, b] = start(), m = give(a, 'milktooth');
  ok('a Milktooth is played onto the enemy side', move('play', m.uid) && pestsOn(b).length === 1 && !a.field.chars.length);
  const ally = put(b, 'simple_farmer');
  ok('it is not one of their characters', crewOf(b).length === 1 && !canBlock(m) && canBlock(ally));
  const h = b.health; a.health = 10; turnTo(1);
  ok('it deals 1 at the start of their turn, and Drain heals its player 1', b.health === h - 1 && a.health === 11, b.health + ' ' + a.health);
  move('draw'); S.pending = null;
  const sword = give(b, 'sword');
  ok('they cannot equip it', move('play', sword.uid, { target: { uid: m.uid } }) === false);
  const mana = b.mana;
  ok('they can squash it for 1 mana', move('squash', m.uid) && !pestsOn(b).length && b.mana === mana - 1);
  ok('it goes to the graveyard of the player who owns it', a.grave.includes(m) && !b.grave.includes(m)); }

{ const [a, b] = start(), r = put(a, 'rawjaw'), w = put(a, 'marrowling');
  destroyCharacter(r); ok('Infest 1 when a Scree dies', pestsOn(b).length === 1);
  destroyCharacter(w); ok('Marrowling: Infest 2', pestsOn(b).length === 3);
  damageEverything(1); ok('a dead Milktooth leaves nothing', !pestsOn(b).length); }

{ const [a, b] = start(), r = put(a, 'rawjaw'); disableIt(r); destroyCharacter(r);
  ok('a disabled Scree has no Infest', !pestsOn(b).length);
  infest(b, 1); const m = pestsOn(b)[0]; disableIt(m);
  ok('a disabled Milktooth still is not theirs', crewOf(b).length === 0);
  const h = b.health; bite(b); ok('and it does not bite', b.health === h); }
function disableIt(c) { c.skills = []; c.disabled = true; }

{ const [a, b] = start(), s = put(a, 'skitterlimb'); turnTo(0); S.phase = PHASE.BATTLE; S.attackRound = 0;
  s.hasAttacked = false; move('declare', [{ uid: s.uid }]);
  ok('Skitterlimb: Infest 1 when nobody blocks it', pestsOn(b).length === 1); }

{ const [a, b] = start(), k = put(a, 'skullbreacher'); infest(b, 5);
  ok('Skullbreacher: +1 Attack for every 2 Milktooths', stats(k).a === 5, stats(k).a);
  const n = a.hand.length, d = give(a, 'picking_bones'); move('play', d.uid);
  ok('Picking Bones: a card for every 2', a.hand.length === n + 2, a.hand.length);
  infest(b, 7); a.hand.length = 0; const e = give(a, 'picking_bones'); move('play', e.uid);
  ok('... and 3 at most', a.hand.length === 3, a.hand.length); }

{ const [a, b] = start(); infest(b, 7); const h = b.health, s = give(a, 'shrillthroat'); move('play', s.uid);
  ok('Shrillthroat: at most 5 Milktooths bite right away', b.health === h - 5, h - b.health); }

{ const [a, b] = start(), x = put(a, 'broodspine'); dealDamageToCharacter(x, 2);
  ok('Broodspine: Infest 1 when it survives damage', pestsOn(b).length === 1);
  const c = give(a, 'skin_stitch'); move('play', c.uid); infest(b, 1);
  const list = pendingTargets(S.pending);
  ok('Skin Stitch can pick only your Scree with Infest', list.length === 1 && list[0].uid === x.uid);
  move('target', { uid: x.uid });
  ok('Skin Stitch heals it fully', x.currentHealth === 6);
  destroyCharacter(x); ok('... and 2 extra if it dies this turn', pestsOn(b).length === 2 + 3, pestsOn(b).length);
  const y = put(a, 'rawjaw'); y.stitched = { round: S.round, extra: 2 }; S.round++; const n = pestsOn(b).length; destroyCharacter(y);
  ok('... but not on a later turn', pestsOn(b).length === n + 1); }

{ const [a, b] = start(), c = put(a, 'cairn'); infest(b, 3);
  dealDamageToCharacter(c, 9);
  ok('Cairn eats 2 Milktooths and comes back whole', a.field.chars.includes(c) && c.currentHealth === 5 && pestsOn(b).length === 1);
  dealDamageToCharacter(c, 9);
  ok('with fewer than 2 it dies, and leaves its own', !a.field.chars.includes(c) && pestsOn(b).length === 2);
  const d = put(a, 'cairn'); destroyCharacter(d);
  ok("Death's Grasp: no coming back", !a.field.chars.includes(d)); }

{ const [a, b] = start(true);
  ok('Cairn starts at 26 health', a.maxHealth === 26);
  const x = put(a, 'rawjaw'), y = put(a, 'rawjaw'); destroyCharacter(x);
  ok('Dinner Bell: the first death each turn leaves 1 extra', pestsOn(b).length === 2);
  destroyCharacter(y); ok('... only the first', pestsOn(b).length === 3 && a.champ.level === 1);
  infest(b, 2); ok('Dinner Bell levels up with 5 there at once', a.champ.level === 2);
  damageEverything(1); infest(b, 1);
  ok('... and stays leveled up: squashing costs 2', a.champ.level === 2 && squashCost(b) === 2 && squashCost(a) === 1); }

{ const [a, b] = start(), t = put(b, 'the_man_ape'); b.champ = { id: 'the_man_ape', level: 1, n: 0 }; infest(b, 3); put(a, "rawjaw");
  ok('Milktooths do not count for Chest Thump', !chestThump(b)); }

{ const [a, b] = start(); infest(b, 1); const m = pestsOn(b)[0];
  m.attack += 3; m.currentHealth += 3;
  ok('Runt: a buffed Milktooth is still 0 and 1', stats(m).a === 0 && stats(m).h === 1, JSON.stringify(stats(m)));
  dealDamageToCharacter(m, 1); ok('Runt: 1 damage still kills it', !pestsOn(b).length);
  const r = put(a, 'rawjaw'); r.skills = [...r.skills, 'Runt']; r.attack += 2;
  ok('Runt on another card: no attack, no block, no growing', !canBlock(r) && !canAttack(r) && stats(r).a === 3);
  infest(b, 1); const d = pestsOn(b)[0]; disableIt(d); d.attack = 5;
  ok('a disabled Runt still cannot grow', stats(d).a === 0); }

{ const [a, b] = start(true); healPlayer(a, 9); ok('Cairn can heal above 26', a.health === 35, a.health);
  const h = b.maxHealth; b.health = h; healPlayer(b, 5); ok('the others still stop at their maximum', b.health === h);
  infest(b, 2); turnTo(1); ok('Drain counts above 26 too', a.health === 37, a.health); }

// Flame Surge and other damage to everything: the same from either seat.
for (const seat of [0, 1]) {
  const at = seat ? 'going second' : 'going first';
  { const ps = start(), a = ps[seat], b = ps[1 - seat]; put(a, 'rawjaw'); damageEverything(1);
    ok('Flame Surge, Scree ' + at + ': the Milktooth a Rawjaw leaves is not hit', !a.field.chars.length && pestsOn(b).length === 1); }
  { const ps = start(), a = ps[seat], b = ps[1 - seat], c = put(a, 'cairn'); infest(b, 2); c.currentHealth = 1; damageEverything(1);
    ok('Flame Surge, Scree ' + at + ': Cairn cannot eat Milktooths it is killing', !a.field.chars.includes(c)); }
}

{ const [a, b] = start(), r = put(a, 'rawjaw'); infest(a, 1); infest(b, 1); const w = put(b, 'simple_swordsman');
  const t = validTargets(EFFECTS.infection, { card: give(a, 'infection'), owner: a, spell: true });
  ok('Infection cannot take a Milktooth', t.includes(w) && !t.some(isPest));
  ok('Challenge cannot pull in a Milktooth', !canBePulled(pestsOn(b)[0]) && canBePulled(w)); }

{ const [a, b] = start(); infest(b, 3); b.health = 1; turnTo(0); const seen = []; onGameEvent(t => seen.push(t));
  for (let k = 0; k < 3 && !S.over; k++) endTurn();
  ok('nothing goes on after a bite ends the match', S.over && !seen.slice(seen.indexOf('gameOver') + 1).includes('turn'), seen.slice(-3).join(' ')); }

{ const [a, b] = start(); infest(b, 20); b.health = 7; turnTo(1);
  ok('Milktooths can finish a player', S.over && S.winner === 0); }

for (const o of ['zombie_starter', 'fighter_starter']) {
  newGame({ deckId: 'scree_starter', opponentDeckId: o, mode: 'ai', seed: 11 }); S.players[0].isAI = true;
  let k = 0; while (!S.over && k++ < 6000) aiStep();
  const want = JSON.stringify([S.winner, S.round, S.players.map(p => p.health)]), rec = JSON.parse(JSON.stringify(matchRecord()));
  replayMatch(rec);
  ok('a whole match against ' + o + ' replays exactly', S.over && JSON.stringify([S.winner, S.round, S.players.map(p => p.health)]) === want);
}
console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
process.exit(fails ? 1 : 0);
`);
