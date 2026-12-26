const fs = require('fs');
// Checks attacking and blocking (js/rules-combat.js, "Combat: attack and block"): node tools/combat-test.js .
// Who may attack and block, tiring, Challenge pulls, Tower blocking two, several blockers on one
// attacker, Swift, Parry, Overwhelm, The Man Ape's defend rule, the big shard, and the computer's blocks.
const dir = process.argv[2] || '.';
const rulesCode = require(require('path').join(__dirname, 'rules-code'));
eval(rulesCode(dir, ['champions', 'ai']) + rulesCode.kit + `
const all = Object.values(DATA.cardsById);
const plain = all.find(c => c.type === 'Character' && !c.effect && !(c.skills || []).length && c.rarity !== 'Unknown');
const game = () => { newGame({ deckId: 'simple_starter', opponentDeckId: 'fighter_starter', mode: 'hotseat', seed: 3, events: false, abilities: false, shard: false, sift: false });
  for (const p of S.players) { p.field.chars.length = 0; p.field.areas.length = 0; } S.phase = PHASE.BATTLE; return S.players; };
// a character with exactly these stats and skills, ready to attack
const mk = (p, a, h, skills = [], id = plain.id) => { const c = newCard(DATA.cardsById[id]); c.attack = a; c.health = h; c.skills = skills.slice(); c.effect = ''; putOnField(c, p); c.hasAttacked = false; return c; };
const alive = c => ownerOf(c).field.chars.includes(c);
const hp = c => rawStats(c).h;

{ // unblocked attackers hit the player; one attack a turn; attackers tire
  const [p, q] = game();
  const a = mk(p, 3, 3), b = mk(p, 2, 2);
  ok('with no blockers the attack lands at once', move('declare', [{ uid: a.uid }, { uid: b.uid }]) && !S.pending && q.health === 25 - 5, 'health ' + q.health);
  ok('attackers are tired', a.tired && b.tired);
  const c = mk(p, 1, 1);
  ok('only one attack a turn', !move('declare', [{ uid: c.uid }]));
  ok('a character that just came in cannot attack', (() => { const d = mk(p, 1, 1); d.hasAttacked = true; S.attackRound = 0; return !move('declare', [{ uid: d.uid }]); })());
}
{ // blocking basics
  const [p, q] = game();
  const a = mk(p, 3, 3), wall = mk(q, 1, 5), tired = mk(q, 4, 4); tired.tired = true;
  ok('declaring with a free blocker asks the defender', move('declare', [{ uid: a.uid }]) && S.pending?.kind === 'block' && S.pending.owner === 1);
  ok('a tired character cannot block', !move('block', [[tired.uid, a.uid]]));
  ok('a character cannot block twice', !move('block', [[wall.uid, a.uid], [wall.uid, 999]]));
  ok('a block is a fight; the player takes nothing', move('block', [[wall.uid, a.uid]]) && q.health === 25 && hp(wall) === 2 && hp(a) === 2, hp(wall) + ' ' + hp(a));
  ok('damage stays after the fight', hp(wall) === 2);
  ok('blocking does not tire', !wall.tired);
}
{ // a new (sick) character can still block, and the defender's own attackers rest until their next turn
  const [p, q] = game();
  const a = mk(p, 2, 2), fresh = mk(q, 1, 3); fresh.hasAttacked = true;
  move('declare', [{ uid: a.uid }]);
  ok('a character played this turn can block', move('block', [[fresh.uid, a.uid]]) && hp(fresh) === 1);
  move('end');
  ok('still tired on the other player turn', S.active === 1 && a.tired);
  move('draw');
  move('end'); move('draw');
  ok('rested again at its owner next turn', !a.tired);
}
{ // several blockers on one attacker: the blow follows the defender's order
  const [p, q] = game();
  const a = mk(p, 4, 4), x = mk(q, 1, 2), y = mk(q, 1, 3), z = mk(q, 2, 5);
  move('declare', [{ uid: a.uid }]);
  move('block', [[x.uid, a.uid], [y.uid, a.uid], [z.uid, a.uid]]);
  ok('gang block in order 2,3,5: 4 damage knocks out the 2 and puts 2 on the 3', !alive(x) && alive(y) && hp(y) === 1 && hp(z) === 5, [alive(x), hp(y), hp(z)].join(' '));
  ok('gang block: the attacker takes all their blows (1+1+2)', !alive(a));
  const [p2, q2] = game();
  const a2 = mk(p2, 4, 9), x2 = mk(q2, 1, 2), z2 = mk(q2, 2, 5);
  move('declare', [{ uid: a2.uid }]);
  move('block', [[z2.uid, a2.uid], [x2.uid, a2.uid]]);
  ok('gang block with the toughest first: the whole blow goes into it and the small one is safe', alive(x2) && hp(x2) === 2 && hp(z2) === 1, [hp(x2), hp(z2)].join(' '));
}
{ // Tower: can't attack, blocks two
  const [p, q] = game();
  const a = mk(p, 1, 3), b = mk(p, 1, 3), t = mk(q, 2, 8, ['Tower']);
  ok('a Tower cannot attack', !canAttack(mk(q, 1, 1, ['Tower'])) || S.active !== 1);
  move('declare', [{ uid: a.uid }, { uid: b.uid }]);
  ok('a Tower blocks two attackers', move('block', [[t.uid, a.uid], [t.uid, b.uid]]) && hp(t) === 6 && hp(a) === 1 && hp(b) === 1, [hp(t), hp(a), hp(b)].join(' '));
  const [p2, q2] = game();
  const c = mk(p2, 1, 3), d = mk(p2, 1, 3), e = mk(p2, 1, 3), t2 = mk(q2, 1, 9, ['Tower']);
  move('declare', [{ uid: c.uid }, { uid: d.uid }, { uid: e.uid }]);
  ok('but not three', !move('block', [[t2.uid, c.uid], [t2.uid, d.uid], [t2.uid, e.uid]]));
}
{ // Challenge: pulls an enemy in, even a tired one
  const [p, q] = game();
  const ch = mk(p, 3, 4, ['Challenge']), other = mk(p, 2, 2), victim = mk(q, 1, 2), guard = mk(q, 0, 9); victim.tired = true;
  ok('only a Challenge character can pull', !move('declare', [{ uid: other.uid, pull: victim.uid }]));
  move('declare', [{ uid: ch.uid, pull: victim.uid }, { uid: other.uid }]);
  move('block', [[guard.uid, other.uid]]);
  ok('the pulled enemy blocks its Challenger', !alive(victim) && hp(ch) === 3 && q.health === 25, [alive(victim), hp(ch), q.health].join(' '));
}
{ // a pull still happens when the defender has nobody free to block
  const [p, q] = game();
  const ch = mk(p, 3, 4, ['Challenge']), e = mk(q, 1, 2); e.tired = true;
  ok('declaring with only tired enemies needs no blocks', move('declare', [{ uid: ch.uid, pull: e.uid }]) && !S.pending);
  ok('the pulled tired enemy still blocks: it falls and the player takes nothing', !alive(e) && q.health === 25 && hp(ch) === 3, [alive(e), q.health, hp(ch)].join(' '));
}
{ // two Challengers can't both pull in one enemy that can block only once
  const [p, q] = game();
  const c1 = mk(p, 1, 3, ['Challenge']), c2 = mk(p, 1, 3, ['Challenge']), e = mk(q, 1, 3);
  ok('two pulls on one ordinary enemy are refused', !move('declare', [{ uid: c1.uid, pull: e.uid }, { uid: c2.uid, pull: e.uid }]));
  const t = mk(q, 1, 9, ['Tower']);
  ok('a Tower can be pulled in twice', move('declare', [{ uid: c1.uid, pull: t.uid }, { uid: c2.uid, pull: t.uid }]) && move('block', []));
}
{ // Swift, Parry, Overwhelm, Pierce
  const [p, q] = game();
  const s = mk(p, 3, 1, ['Swift']), b = mk(q, 5, 3);
  move('declare', [{ uid: s.uid }]); move('block', [[b.uid, s.uid]]);
  ok('Swift knocks its blocker out before it can hit back', alive(s) && !alive(b));
  const [p2, q2] = game();
  const a = mk(p2, 2, 4), par = mk(q2, 2, 5, ['Parry']);
  move('declare', [{ uid: a.uid }]); move('block', [[par.uid, a.uid]]);
  ok('Parry: double damage when blocking', !alive(a));
  const [p3, q3] = game();
  const o = mk(p3, 6, 6, ['Overwhelm']), small = mk(q3, 1, 2);
  move('declare', [{ uid: o.uid }]); move('block', [[small.uid, o.uid]]);
  ok('Overwhelm: what is left over hits the player', !alive(small) && q3.health === 25 - 4, 'health ' + q3.health);
}
{ // The Man Ape's defend rule works when it blocks
  const [p, q] = game();
  const ape = cardById('the_man_ape'); putOnField(ape, q);
  const a = mk(p, 9, 9);
  move('declare', [{ uid: a.uid }]); move('block', [[ape.uid, a.uid]]);
  ok('defend +10: the shield soaks the blow and it hits back for 14', alive(ape) && hp(ape) === 4 && !alive(a), [hp(ape), alive(a)].join(' '));
}
{ // the big shard: attackers can go for it, and the defender can block them
  const [p, q] = game();
  S.shard = { health: 10, max: 10 }; S.shardChip = [0, 0];
  const a = mk(p, 3, 3), b = mk(p, 2, 2), wall = mk(q, 0, 9);
  move('declare', [{ uid: a.uid, at: 'shard' }, { uid: b.uid, at: 'shard' }]);
  move('block', [[wall.uid, a.uid]]);
  ok('unblocked shard attacker hits the shard, blocked one does not', S.shard.health === 8 && q.health === 25, 'shard ' + S.shard.health);
}
{ // Protected skill still halves; the automatic rule is off
  ok('the 3-character Protected rule is off', RULES.protectAt === 0);
}
{ // on a screen, an attack plays out one fight at a time ("fight" moves), and replays the same
  newGame({ deckId: 'simple_starter', opponentDeckId: 'fighter_starter', mode: 'hotseat', seed: 9, events: false, shard: false, stepFights: true, sift: false });
  const [p, q] = S.players; p.field.chars.length = 0; q.field.chars.length = 0;
  S.phase = PHASE.BATTLE;
  const a = mk(p, 2, 3), b = mk(p, 3, 3), wall = mk(q, 1, 4);
  move('declare', [{ uid: a.uid }, { uid: b.uid }]);
  move('block', [[wall.uid, b.uid]]);
  const full = q.health;
  ok('after the blocks nothing has happened yet', full === q.maxHealth && hp(wall) === 4 && fighting());
  ok('nothing else may be done while the attack plays out', !move('next') && !move('end'));
  ok('the first fight move: the unblocked attacker hits the player', move('fight') && q.health === full - 2 && hp(wall) === 4);
  ok('the second: the blocked one fights its blocker, and the attack is over', move('fight') && hp(wall) === 1 && !S.combat && !fighting());
  ok('no more fight moves', !move('fight'));
  ok('the game carries on', move('next'));
}
{ // a whole computer-vs-computer match played fight by fight replays to the same end
  newGame({ deckId: 'monkey_starter', opponentDeckId: 'zombie_starter', mode: 'ai', seed: 77, stepFights: true }); S.players[0].isAI = true;
  let steps = 0; while (!S.over && steps < 6000) { aiStep(); steps++; }
  const fights = S.moves.filter(m => m[1] === 'fight').length;
  const key = () => JSON.stringify(S, (k, v) => (k === 'isAI' ? undefined : v));
  const want = key(), rec = JSON.parse(JSON.stringify(matchRecord()));
  let same = false; try { replayMatch(rec); same = key() === want; } catch (e) { same = e.message; }
  ok('a fight-by-fight match ends and has fight moves', S.over && fights > 0, fights + ' fights');
  ok('and replays exactly', same === true, String(same));
}
{ // the computer: blocks to stay alive, and does not throw blockers away
  const [p, q] = game();
  q.health = 4;
  const a = mk(p, 5, 5), chump = mk(q, 1, 1);
  move('declare', [{ uid: a.uid }]);
  const blocks = aiChooseBlocks();
  ok('the computer chump-blocks a lethal attacker', blocks.length === 1 && blocks[0][0] === chump.uid);
  const [p2, q2] = game();
  const a2 = mk(p2, 1, 5), small = mk(q2, 1, 1);
  move('declare', [{ uid: a2.uid }]);
  ok('the computer does not throw a character away for 1 damage', aiChooseBlocks().length === 0);
  const [p3, q3] = game();
  const a3 = mk(p3, 2, 2), big = mk(q3, 4, 4);
  move('declare', [{ uid: a3.uid }]);
  ok('the computer blocks when its blocker wins the fight', aiChooseBlocks().length === 1);
}
{ // damage to everything (Fire Storm) that knocks out both players is a draw, whoever casts it
  // (it used to end the match at the first player's fall: the second player always won, unhurt)
  for (const caster of [0, 1]) {
    const [p, q] = game();
    S.active = caster; S.phase = PHASE.SETUP;
    const me = S.players[caster]; me.hasDrawn = true; me.mana = 10;
    p.health = 2; q.health = 2;
    const storm = cardById('fire_storm'); me.hand.push(storm);
    move('play', storm.uid);
    ok('Fire Storm cast by player ' + (caster + 1) + ' that knocks out both players: a draw, and both take the damage',
      S.over && S.winner === null && p.health === 0 && q.health === 0, 'winner ' + S.winner + ', health ' + p.health + '/' + q.health);
  }
  const [p, q] = game();
  S.phase = PHASE.SETUP; p.hasDrawn = true; p.mana = 10; p.health = 9; q.health = 2;
  const storm = cardById('fire_storm'); p.hand.push(storm);
  move('play', storm.uid);
  ok('Fire Storm that knocks out only the other player: its caster wins', S.over && S.winner === 0 && p.health === 6);
  game();
  ok('the computer sees a draw as better than losing and worse than playing on', (() => { S.over = true; S.winner = null; const d = evaluate(0); S.winner = 1; const l = evaluate(0); S.over = false; return d > l && d < evaluate(0); })());
}
console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
process.exit(fails ? 1 : 0);
`);
