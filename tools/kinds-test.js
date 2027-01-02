const fs = require('fs');
// Checks the fracture and tribe rules and the cards built on them: node tools/kinds-test.js .
const dir = process.argv[2] || '.';
const rulesCode = require(require('path').join(__dirname, 'rules-code'));
eval(rulesCode(dir, ['champions', 'ai']) + rulesCode.kit + `
const fresh = () => { newGame({ deckId: 'fighter_starter', opponentDeckId: 'zombie_starter', mode: 'ai', seed: 5, sift: false }); const p = S.players[0]; p.field.chars.length = 0; S.players[1].field.chars.length = 0; p.field.areas.length = 0; return p; };
const put = (p, name) => putCard(p, name);

{ // Speedrunner: +1 attack per other Swift character
  const p = fresh(); const sr = put(p, 'Speedrunner'); const base = stats(sr).a;
  put(p, 'Simple Bowman'); put(p, 'Seasoned Monk'); put(p, 'Chimp');
  ok('Speedrunner +1 attack per other Swift', stats(sr).a === base + 2, 'base ' + base + ' now ' + stats(sr).a);
}
{ // Sensei: +1/+1 to every Martial Artist, Sensei too; not to others
  const p = fresh(); const wb = put(p, 'White Belt Student'), monk = put(p, 'Seasoned Monk'), noob = put(p, 'Noob'), baby = put(p, 'Baby Monkey');
  const b = [wb, monk, noob, baby].map(c => stats(c).a + stats(c).h);
  const se = put(p, 'Sensei'), print = DATA.cardsByName.Sensei;
  const a = [wb, monk, noob, baby].map(c => stats(c).a + stats(c).h);
  ok('Sensei +1/+1 to all Martial Artists', a[0] === b[0] + 2 && a[1] === b[1] + 2 && a[2] === b[2] && a[3] === b[3], JSON.stringify([b, a]));
  ok('Sensei is a Martial Artist too', stats(se).a === print.attack + 1 && stats(se).h === print.health + 1);
}
{ // 5th Degree Master: Parry for every Martial Artist
  const p = fresh(); const wb = put(p, 'White Belt Student'), we = put(p, 'Weapons Enthusiast'), noob = put(p, 'Noob'), baby = put(p, 'Baby Monkey');
  const before = [wb, we, noob, baby].map(c => stats(c).parry);
  put(p, '5th Degree Master');
  const after = [wb, we, noob, baby].map(c => stats(c).parry);
  ok('5th Degree Master gives Parry to Martial Artists only', !before[0] && !before[1] && after[0] && after[1] && !after[2] && !after[3], JSON.stringify([before, after]));
}
{ // Fight Choreographer and Dojo help Martial Artists; Master Rat (a Rat) is left out
  const p = fresh(); const wb = put(p, 'White Belt Student'), mr = put(p, 'Master Rat'), b = [wb, mr].map(c => stats(c).a);
  const fc = put(p, 'Fight Choreographer'), fa = stats(fc).a;
  ok('Fight Choreographer +2 to other Martial Artists only', stats(wb).a === b[0] + 2 && stats(mr).a === b[1] && fa === DATA.cardsByName['Fight Choreographer'].attack);
  const d = cardByName('Dojo'); d.owner = 0; p.field.areas.push(d);
  ok('Dojo +2 and Parry to Martial Artists, and nothing to Master Rat', stats(wb).a === b[0] + 4 && stats(wb).parry && stats(mr).a === b[1]);
}
{ // Simple Defender: +1 health to other Towers at end of turn
  const p = fresh(); const sd = put(p, 'Simple Defender'), bw = put(p, 'Breathing Wall'), ch = put(p, 'Chimp');
  const hb = [sd, bw, ch].map(c => stats(c).h);
  S.active = 0; endTurn();
  const ha = [sd, bw, ch].map(c => stats(c).h);
  ok('Simple Defender: self +2, other Tower +1, others 0', ha[0] === hb[0] + 2 && ha[1] === hb[1] + 1 && ha[2] === hb[2], JSON.stringify([hb, ha]));
}
{ // Hybrid: Master Rat is from the Mortal and Wild worlds, but a Rat, so Jungle (Monkeys only) skips it
  const p = fresh(); const mr = put(p, 'Master Rat'); const ch = put(p, 'Chimp'); const base = stats(mr).a, cbase = stats(ch).a;
  const j = cardByName('Jungle'); j.owner = 0; p.field.areas.push(j);
  ok('Jungle reaches the Monkey tribe only', stats(mr).a === base && stats(ch).a === cbase + 1, 'rat ' + base + '->' + stats(mr).a + ', chimp ' + cbase + '->' + stats(ch).a);
  ok('Master Rat is both fractures, and a Rat', inGroup(mr, 'Mortal') && inGroup(mr, 'Wild') && !inGroup(mr, 'Undead') && hasTribe(mr, 'Rat'));
}
{ // A hybrid gets a boost aimed at its second fracture: Master Rat (Mortal, Wild) and a Wild-only area.
  // No real card boosts the Wild fracture yet, so the test lends Simpledom a Wild version of its aura.
  const p = fresh(); const mr = put(p, 'Master Rat'); const base = stats(mr).a;
  const saved = CARD_FX.simpledom; CARD_FX.simpledom = compileEffect('aura: buff allies.Wild 2 2', 'kinds-test');
  const d = cardByName('Simpledom'); d.owner = 0; p.field.areas.push(d);
  ok('A hybrid gets a boost aimed at its second fracture', stats(mr).a === base + 2, 'base ' + base + ' now ' + stats(mr).a);
  CARD_FX.simpledom = saved;
}
{ // Weapons Enthusiast is Mortal only (Nov 2026), so Simpledom skips it
  const p = fresh(); const we = put(p, 'Weapons Enthusiast'); const base = stats(we).a;
  const d = cardByName('Simpledom'); d.owner = 0; p.field.areas.push(d);
  ok('Weapons Enthusiast is Mortal only and Simpledom skips it', stats(we).a === base && we.group === 'Mortal' && groupsOf(we).length === 1, 'base ' + base + ' now ' + stats(we).a);
}
{ // Infection adds the Zombie tribe and keeps the character's own fracture and tribes
  const p = fresh(); const c = put(p, 'Simple Swordsman');
  makeZombie(c);
  ok('Infection adds the Zombie tribe, keeps Villager and Simple', c.tribes.includes('Zombie') && hasTribe(c, 'Villager') && inGroup(c, 'Simple') && !inGroup(c, 'Undead'), JSON.stringify([c.tribes, c.groups]));
  const mm = cardByName('Midnight Madness'); mm.owner = 0; p.field.areas.push(mm);
  ok('Midnight Madness (the Undead world) skips an infected Villager', stats(c).a === DATA.cardsByName['Simple Swordsman'].attack);
  ok('Template cards are not changed by infection', !DATA.cardsByName['Simple Swordsman'].tribes.includes('Zombie'));
}
{ // Undead is a fracture (a world); Zombie is a tribe in it
  ok('No tribe families are in use', Object.keys(TRIBE_FAMILIES).length === 0);
  const undead = DATA.cardList.filter(c => c.type === 'Character' && c.group === 'Undead');
  ok('Every Undead character is a Zombie, none has Undead as a tribe', undead.every(c => c.tribes.includes('Zombie') && !c.tribes.includes('Undead')), undead.length + ' cards');
  ok('A Zombie is from the Undead world', inGroup(DATA.cardsByName['Hungry Corpse'], 'Undead'));
  ok('A Villager is not Undead', !inGroup(DATA.cardsByName['Simple Swordsman'], 'Undead'));
  const p = fresh(); const z = put(p, 'Hungry Corpse');
  const mm = cardByName('Midnight Madness'); mm.owner = 0; p.field.areas.push(mm);
  ok('Midnight Madness (Undead) reaches a Zombie', stats(z).a === DATA.cardsByName['Hungry Corpse'].attack + 2);
  const before = S.died.Undead || 0; destroyCharacter(z);
  ok('A Zombie dying counts as an Undead death (Soul Shepard)', (S.died.Undead || 0) === before + 1 && (S.died.Zombie || 0) >= 1);
}
{ // Turtles: Turtle-tribe characters from the Mortal world
  const p = fresh(); const mr = cardByName('Master Rat'); mr.owner = 0; putOnField(mr, p);
  const t = p.field.chars.filter(c => c.token);
  ok('Master Rat summons 4 Turtles', t.length === 4 && t.every(x => hasTribe(x, 'Turtle') && inGroup(x, 'Mortal')), t.length + ' tokens');
}
{ // Filters
  const p = fresh(); put(p, 'Seasoned Monk'); put(p, 'White Belt Student'); put(p, 'Noob');
  const sel = t => select(parseSelector(t, 'test'), { card: p.field.chars[0], owner: p }).length;
  ok('allies.Mortal (fracture)', sel('allies.Mortal') === 2, sel('allies.Mortal'));
  ok('allies.Martial Artist', sel('allies.Martial Artist') === 2, sel('allies.Martial Artist'));
  ok('allies.Martial_Artist (as an Effect writes it)', sel('allies.Martial_Artist') === 2, sel('allies.Martial_Artist'));
  ok('allies.tribe:Martial_Artist', sel('allies.tribe:Martial_Artist') === 2, sel('allies.tribe:Martial_Artist'));
  ok('allies.Human', sel('allies.Human') === 1, sel('allies.Human'));
}
{ // a misspelt word in an Effect stops the game with a message, instead of quietly matching nothing
  const stops = t => { try { compileEffect(t, 'test'); return false; } catch (e) { return /test:/.test(e.message); } };
  ok('a misspelt tribe in an Effect is caught', stops('aura: buff allies.Monky 1 0'));
  ok('a class in an Effect is caught (classes were removed, Jan 2027)', stops('aura: buff allies.class:Fighter 1 0') && stops('aura: buff allies.Student 1 0'));
  ok('a misspelt skill after has: is caught', stops('play: damage enemies.has:Swfit 1'));
  ok('a correct Effect still reads', !stops('play: damage enemies.Monkey.not:tower 1'));
}
console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
`);
