// Card pictures (js/art-*.js): every recipe can be drawn, and none belongs to a card that is gone.
//   node tools/art-test.js .
// A card without a picture is only listed: it shows its fracture's symbol until one is drawn, so a
// new card from the sheet never blocks a merge.
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || '.';
const files = JSON.parse(fs.readFileSync(path.join(dir, 'js/data.js'), 'utf8').match(/const GAME_SCRIPTS = (\[[^\]]*\])/)[1]).filter(f => /js\/art-/.test(f));
const { FIGURE_MARK, figureImage, POP_SCENERY, popProp, POP_THINGS, LINE_ART, LINE_ART_FULL, lineArt, CHAMPION_LANDS, WORLD_LANDS, boardLand, PIECES, pieceArt, SKILL_ART, skillArt, INTRO_ART, drawArt, FIGURES, figureHTML, DOOR_ART, doorArt, STOP_ART, stopArt, TROPHY_ART, APP_ICON, TAG_ART, EMBLEM_ART, badgeArt, INK_SIGNS, skinLand, HOME_ART, homeShardArt, WINDOW_ART, windowArt, WORLD_COLORS, WORLD_HALVES, WORLD_PICTURES, worldPicture, heartPicture, travelerPicture, TRAIL_LANDS, trailLand, TRAIL_SIGNS, trailSign, TRAIL_SCENES, trailScene, CARD_BACKS, cardBackArt } = new Function(files.map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n') + '\nreturn { FIGURE_MARK, figureImage, POP_SCENERY, popProp, POP_THINGS, LINE_ART, LINE_ART_FULL, lineArt, CHAMPION_LANDS, WORLD_LANDS, boardLand, PIECES, pieceArt, SKILL_ART, skillArt, INTRO_ART, drawArt, FIGURES, figureHTML, DOOR_ART, doorArt, STOP_ART, stopArt, TROPHY_ART, APP_ICON, TAG_ART, EMBLEM_ART, badgeArt, INK_SIGNS, skinLand, HOME_ART, homeShardArt, WINDOW_ART, windowArt, WORLD_COLORS, WORLD_HALVES, WORLD_PICTURES, worldPicture, heartPicture, travelerPicture, TRAIL_LANDS, trailLand, TRAIL_SIGNS, trailSign, TRAIL_SCENES, trailScene, CARD_BACKS, cardBackArt };')();
let fails = 0;
const ok = (name, cond, extra) => { console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? ' ' + extra : '')); if (!cond) fails++; };

const rows = f => fs.readFileSync(path.join(dir, 'data', f), 'utf8').split(/\r?\n/).filter(l => l && !l.startsWith('#')).map(l => l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(c => c.replace(/,$/, '')));
const keys = f => { const [head, ...rest] = rows(f), i = head.indexOf('ArtKey'); return rest.map(r => r[i]); };
const cards = new Set([...keys('cards.csv'), ...keys('tokens.csv')]);

const broken = Object.keys(LINE_ART).filter(k => { try { const s = lineArt(k); return !s.startsWith('<svg') || /NaN|undefined/.test(s); } catch (e) { console.log(`  ${k}: ${e.message}`); return true; } });
ok('every picture can be drawn', !broken.length, broken.join(', '));
const orphans = Object.keys(LINE_ART).filter(k => !cards.has(k));
ok('every picture belongs to a card', !orphans.length, orphans.join(', '));
ok('full-card pictures exist', [...LINE_ART_FULL].every(k => LINE_ART[k]));
const heavy = Object.keys(LINE_ART).filter(k => lineArt(k).length > 16000);
ok('no picture is too heavy (16 KB)', !heavy.length, heavy.join(', '));
const missing = [...cards].filter(k => !LINE_ART[k]);
console.log(`${cards.size - missing.length} of ${cards.size} cards have a picture${missing.length ? '; still to draw: ' + missing.join(', ') : ''}`);
// The pop-up table (js/popup.js): each character's picture says where the character starts ("// figure"), so
// it can stand up off its card. A new card without the line is only listed: it lies flat until it has one.
{
  const [head, ...rest] = rows('cards.csv'), chars = rest.filter(r => r[head.indexOf('Type')] === 'Character').map(r => r[head.indexOf('ArtKey')]).filter(k => LINE_ART[k]);
  const lying = chars.filter(k => (LINE_ART_FULL.has(k) ? !FIGURES[k] : !LINE_ART[k].includes(FIGURE_MARK)));
  const bad = chars.filter(k => !lying.includes(k)).filter(k => { try { return [lineArt(k + '__land'), lineArt(k + '__fig'), ...['paper', 'shade', 'whole'].map(l => decodeURIComponent(figureImage(k, l)))].some(s => !s || /NaN|undefined/.test(s)); } catch (e) { console.log(`  ${k}: ${e.message}`); return true; } });
  ok('every character that can stand up can be drawn standing', chars.length > lying.length && !bad.length, bad.join(', '));
  console.log(lying.length ? `No "// figure" line yet, so these lie flat on the pop-up table: ${lying.join(', ')}` : `All ${chars.length} characters can stand up on the pop-up table`);
  const props = Object.keys(POP_SCENERY).flatMap(w => POP_SCENERY[w].map((_, i) => [w, i]));
  ok("the pop-up table's scenery and the things champions throw can be drawn", props.every(([w, i]) => !/NaN|undefined/.test(decodeURIComponent(popProp(w, i)))) && [POP_THINGS.turnip(), ...[0, 1, 2].map(POP_THINGS.soul)].every(s => !/NaN|undefined/.test(s)));
}
// The Two Worlds board (js/art-boards.js): a home for each champion, a plain land for each world.
const col = (f, name) => { const [head, ...rest] = rows(f), i = head.indexOf(name); return rest.map(r => r[i]); };
const badLand = [...Object.keys(CHAMPION_LANDS).map(c => [c, null]), ...Object.keys(WORLD_LANDS).map(w => [null, w])]
  .filter(([c, w]) => [true, false].some(near => { try { return /NaN|undefined/.test(boardLand(c, w, near)); } catch (e) { console.log(`  ${c || w}: ${e.message}`); return true; } }));
ok('every home on the board can be drawn', !badLand.length, badLand.map(([c, w]) => c || w).join(', '));
const strays = Object.keys(CHAMPION_LANDS).filter(c => !cards.has(c));
ok('every home belongs to a champion', !strays.length, strays.join(', '));
const homeless = [...col('champion_abilities.csv', 'ChampionID').filter(c => !CHAMPION_LANDS[c]), ...col('factions.csv', 'FactionID').filter(w => !WORLD_LANDS[w])];
console.log(homeless.length ? `Still to draw for the board: ${homeless.join(', ')}` : 'Every champion and world has its land on the board');
// The other boards (js/art-skins.js): two pictures for every board in the SKINS list of js/board.js.
const boards = [...fs.readFileSync(path.join(dir, 'js/board.js'), 'utf8').match(/const SKINS = \[[\s\S]*?\];/)[0].matchAll(/id: "(\w+)"/g)].map(m => m[1]).filter(b => b !== 'worlds');
const badBoard = boards.flatMap(b => [true, false].map(n => [b, n])).filter(([b, n]) => { try { const p = skinLand(b, 'Wild', n); return !p || /NaN|undefined/.test(decodeURIComponent(p)); } catch (e) { console.log(`  ${b}: ${e.message}`); return true; } });
ok('every board in Settings can be drawn', boards.length > 0 && !badBoard.length, badBoard.join(' '));
const quiet = col('factions.csv', 'FactionID').filter(w => !PIECES['bang-' + w]);
console.log(quiet.length ? `Still to draw a burst for: ${quiet.join(', ')}` : 'Every world has its own burst when it hits');
// The pieces of the table (js/art-pieces.js), and that the style sheet only asks for ones that exist.
const badPiece = Object.keys(PIECES).filter(k => { try { return /NaN|undefined/.test(pieceArt(PIECES[k])); } catch (e) { console.log(`  ${k}: ${e.message}`); return true; } });
ok('every table piece can be drawn', !badPiece.length, badPiece.join(', '));
const css = ['style.css', 'skins.css'].map(f => fs.readFileSync(path.join(dir, 'css', f), 'utf8')).join('\n');
const noPiece = [...new Set([...css.matchAll(/var\(--art-([\w-]+)\)/g)].map(m => m[1]))].filter(k => !PIECES[k]);
ok('the style sheet only uses pieces that exist', !noPiece.length, noPiece.join(', '));
// The skill symbols (SKILL_ART in js/art-pieces.js). A skill without one shows its IconKey character.
const skillIds = col('skills.csv', 'SkillID');
const badSkill = Object.keys(SKILL_ART).filter(k => { try { return /NaN|undefined/.test(skillArt(k)); } catch (e) { console.log(`  ${k}: ${e.message}`); return true; } });
ok('every skill symbol can be drawn', !badSkill.length, badSkill.join(', '));
const strayArt = Object.keys(SKILL_ART).filter(k => !skillIds.includes(k));
ok('every skill symbol belongs to a skill', !strayArt.length, strayArt.join(', '));
const plain = skillIds.filter(k => !SKILL_ART[k]);
console.log(plain.length ? `Skills still to draw: ${plain.join(', ')}` : `All ${skillIds.length} skills have a drawn symbol`);
// The opening story (js/art-intro.js): a picture for every line in js/intro.js.
const wanted = [...fs.readFileSync(path.join(dir, 'js/intro.js'), 'utf8').matchAll(/art: "(\w+)"/g)].map(m => m[1]);
const badScene = [...wanted, 'title'].filter(k => { try { return /NaN|undefined/.test(drawArt(INTRO_ART[k], 320, 200)); } catch (e) { console.log(`  ${k}: ${e.message}`); return true; } });
ok('every picture of the opening story can be drawn', wanted.length > 0 && !badScene.length, badScene.join(', '));
// The figures, doors, campaign stops, trophies, badges and typed signs (js/art-figures.js, js/art-menu.js, js/art-badges.js).
const drawn = (name, list, make) => {
  const bad = list.filter(k => { try { const r = make(k); return !r || /NaN|undefined/.test(r); } catch (e) { console.log(`  ${k}: ${e.message}`); return true; } });
  ok(name, !bad.length, bad.join(', '));
};
const champs = col('champion_abilities.csv', 'ChampionID'), worlds = col('factions.csv', 'FactionID');
drawn('every figure can be drawn in every mood', Object.keys(FIGURES).flatMap(f => ['idle', 'win', 'lose', 'lift'].map(m => f + ' ' + m)), k => figureHTML(...k.split(' ')));
drawn('every menu door can be drawn', Object.keys(DOOR_ART), k => doorArt(k, k === 'campaign' ? champs : champs[0], k === 'campaign' ? champs[1] : null));
drawn('every stop on the campaign map can be drawn', Object.keys(STOP_ART), w => stopArt(w, champs[0], 'next'));
drawn('every world on the star map can be drawn, torn, dark and mended', worlds.concat('N/A').flatMap(w => Object.keys(WORLD_PICTURES).map(k => w + ' ' + k)), k => { const [w, part] = k.split(' '); return worldPicture(w, champs[0], part); });
drawn('the great shard can be drawn, broken and whole', [0, 1, 2, 'whole'], heartPicture);
drawn('every trail\'s land can be drawn, from the start to the end', Object.keys(TRAIL_LANDS).flatMap(w => ['shut', 'lit', 'open'].map(c => w + ' ' + c)), k => { const [w, cellar] = k.split(' '); return trailLand(w, { cellar, gone: cellar === 'open' }); });
drawn('every trail sign, scene and card back can be drawn', [...Object.keys(TRAIL_SIGNS).map(k => ['sign', k]), ...Object.keys(TRAIL_SCENES).map(k => ['scene', k]), ...Object.keys(CARD_BACKS).map(k => ['back', k])], ([kind, k]) => (kind === 'sign' ? trailSign(k) : kind === 'scene' ? trailScene(k) : cardBackArt(k)));
drawn('every champion can walk the star map', champs, travelerPicture);
drawn('every trophy, badge and emblem can be drawn', [...Object.keys(TROPHY_ART).map(k => 'trophy ' + k), ...Object.keys(TAG_ART).map(k => 'tag ' + k), ...Object.keys(EMBLEM_ART).map(k => 'emblem ' + k), 'icon'],
  k => { const [kind, ...id] = k.split(' '), n = id.join(' '); return kind === 'icon' ? drawArt(APP_ICON, 120, 120) : kind === 'trophy' ? drawArt(TROPHY_ART[n], 64, 64) : badgeArt(kind === 'tag' ? TAG_ART : EMBLEM_ART, n); });
const strayTrophies = Object.keys(TROPHY_ART).filter(k => !col('trophies.csv', 'TrophyID').includes(k));
ok('every trophy picture belongs to a trophy', !strayTrophies.length, strayTrophies.join(', '));
const noSign = Object.entries(INK_SIGNS).filter(([, v]) => !(v.startsWith('--art-') ? PIECES[v.slice(6)] : SKILL_ART[v.slice(8)])).map(([k]) => k);
ok('every typed sign has its picture', !noSign.length, noSign.join(' '));
drawn('every home shard can be drawn', Object.keys(HOME_ART), homeShardArt);
drawn('every window picture can be drawn', Object.keys(WINDOW_ART), windowArt);
const kinds = n => [...new Set(col('cards.csv', n).flatMap(v => v.split(/[;+,]/)).map(v => v.replace(/"/g, '').trim()).filter(v => v && v !== '---'))];
const todo = [...champs.filter(c => !FIGURES[c]).map(c => c + ' (figure)'), ...worlds.filter(w => !STOP_ART[w]).map(w => w + ' (campaign stop)'), ...worlds.filter(w => !WORLD_COLORS[w] || !WORLD_HALVES[w]).map(w => w + ' (star map world)'), ...col('home_shards.csv', 'ShardID').filter(h => !HOME_ART[h]).map(h => h + ' (home shard)'), ...col('trophies.csv', 'TrophyID').filter(t => !TROPHY_ART[t]).map(t => t + ' (trophy)'), ...[...kinds('Tribes'), ...kinds('Classes')].filter(t => !TAG_ART[t]).map(t => t + ' (badge)')];
console.log(todo.length ? `Still to draw: ${todo.join(', ')}` : 'Every champion, world, trophy, tribe and class has its picture');
console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
process.exit(fails ? 1 : 0);
