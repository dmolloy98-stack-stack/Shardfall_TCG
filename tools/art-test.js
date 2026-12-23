// Card pictures (js/art-*.js): every recipe can be drawn, and none belongs to a card that is gone.
//   node tools/art-test.js .
// A card without a picture is only listed: it shows its fracture's symbol until one is drawn, so a
// new card from the sheet never blocks a merge.
const fs = require('fs'), path = require('path');
const dir = process.argv[2] || '.';
const files = JSON.parse(fs.readFileSync(path.join(dir, 'js/data.js'), 'utf8').match(/const GAME_SCRIPTS = (\[[^\]]*\])/)[1]).filter(f => /js\/art-/.test(f));
const { LINE_ART, LINE_ART_FULL, lineArt } = new Function(files.map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n') + '\nreturn { LINE_ART, LINE_ART_FULL, lineArt };')();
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
console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
process.exit(fails ? 1 : 0);
