// Do the documents still match the game? Compares them with the card tables and the folders, and says in
// plain words what has drifted (the README once said "five starter decks" long after the sixth was in).
//   node tools/docs-check.js
// Ends THE DOCUMENTS MATCH THE GAME, or lists each problem. Run it before every pull request (pr-cycle
// skill). GitHub runs it too, as a warning, so an edit to the card tables there is never blocked by it.
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..');
const DATA = (() => { eval(require('./rules-code')(dir) + ';globalThis.GAME = { DATA };'); return GAME.DATA; })();
const read = f => fs.readFileSync(path.join(dir, f), 'utf8');
const ls = (d, re) => fs.readdirSync(path.join(dir, d)).filter(f => re.test(f)).map(f => `${d}/${f}`);
const problems = [];
const bad = (file, what) => problems.push(`${file}: ${what}`);

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const word = n => WORDS[n] || String(n);
const starters = DATA.deckOrder.filter(id => DATA.decks[id].isPlayable);
const champions = DATA.cardList.filter(c => c.rarity === 'Unknown');
const worlds = Object.values(DATA.factions).map(f => f.name);
const tribes = [...new Set(DATA.cardList.flatMap(c => c.tribes))].filter(t => t && t !== '---');

// 1. Counts said in words: "six starter decks", "six champions".
const FRONT = ['README.md', 'docs/start-here.md', 'docs/decks.md'];
for (const f of FRONT) {
  for (const [re, n, name] of [[/\b(\w+) starter decks\b/gi, starters.length, 'starter decks'], [/\b(\w+) champions\b/gi, champions.length, 'champions']]) {
    for (const m of read(f).matchAll(re)) {
      const said = WORDS.indexOf(m[1].toLowerCase());
      if (said > 0 && said !== n) bad(f, `says "${m[0]}", but the game has ${word(n)} ${name}`);
    }
  }
}

// 2. Everyone is named where a newcomer looks.
const named = (f, names, kind) => { const t = read(f); for (const n of names) if (!t.includes(n)) bad(f, `doesn't mention the ${kind} "${n}"`); };
named('README.md', champions.map(c => c.name), 'champion');
named('docs/world.md', champions.map(c => c.name), 'champion');
named('docs/start-here.md', worlds, 'world');
named('data/README.md', tribes, 'tribe');
named('.claude/skills/worlds-and-tribes/SKILL.md', [...worlds, ...tribes, ...champions.map(c => c.name)], 'world, tribe or champion');
for (const f of fs.readdirSync(path.join(dir, 'data')).filter(f => f.endsWith('.csv') && f !== 'whats_new.csv')) if (!read('data/README.md').includes(f)) bad('data/README.md', `doesn't explain data/${f}`);

// 3. The deck table in docs/decks.md: | Simple | world | champion | style | 14 / 14 / 7 | 26 |
const deckRows = read('docs/decks.md').split('\n').filter(l => /^\|/.test(l)).map(l => l.split('|').slice(1, -1).map(s => s.trim()));
for (const id of starters) {
  const d = DATA.decks[id], name = d.name.replace(/ Starter$/, '');
  const row = deckRows.find(r => r[0] === name);
  if (!row) { bad('docs/decks.md', `has no row for the ${name} deck`); continue; }
  const list = {};
  for (const c of fs.readFileSync(path.join(dir, 'data/decks.csv'), 'utf8').split(/\r?\n/).find(l => l.startsWith(id + ',')).match(/[a-z0-9_]+:\d+/g)) { const [k, n] = c.split(':'); list[k] = Number(n); }
  const sum = ok => Object.entries(list).reduce((n, [k, v]) => n + (ok(DATA.cardsById[k]) ? v : 0), 0);
  const costs = [sum(c => c.manaCost <= 2), sum(c => c.manaCost > 2 && c.manaCost < 5), sum(c => c.manaCost >= 5)].join(' / ');
  const people = String(sum(c => c.type === 'Character'));
  const champ = champions.find(c => list[c.id]);
  if (champ && row[2] !== champ.name) bad('docs/decks.md', `${name}: the champion is ${champ.name}, not "${row[2]}"`);
  if (row[4] !== costs) bad('docs/decks.md', `${name}: cards by cost are ${costs}, not ${row[4]}`);
  if (row[5] !== people) bad('docs/decks.md', `${name}: it has ${people} characters, not ${row[5]}`);
}

// 4. Every script, tool and style sheet has its line in the code map, and every document is in Start here.
const map = read('docs/code-map.md');
for (const f of [...ls('js', /\.js$/), ...ls('css', /\.css$/), ...ls('tools', /\.(js|py)$/)]) if (!map.includes(f)) bad('docs/code-map.md', `doesn't list ${f}`);
const start = read('docs/start-here.md');
for (const f of ls('docs', /\.md$/)) if (f !== 'docs/start-here.md' && !start.includes(path.basename(f))) bad('docs/start-here.md', `doesn't list ${f}`);

// 5. Every file a document names is really there. docs/done.md and docs/dropped-ideas.md are history, so they may name old files.
const HISTORY = ['docs/done.md', 'docs/dropped-ideas.md'];
const skills = fs.readdirSync(path.join(dir, '.claude/skills')).filter(s => fs.existsSync(path.join(dir, '.claude/skills', s, 'SKILL.md')));
const docs = ['README.md', 'CLAUDE.md', 'data/README.md', ...ls('docs', /\.md$/), ...skills.map(s => `.claude/skills/${s}/SKILL.md`), ...ls('.claude/agents', /\.md$/)];
const there = f => fs.existsSync(path.join(dir, f));
for (const f of docs.filter(f => !HISTORY.includes(f))) {
  const t = read(f);
  for (const p of new Set([...t.matchAll(/`((?:js|css|docs|data|tools|assets\/icons)\/[\w.\/-]+\.\w+)`/g)].map(m => m[1]))) if (!there(p)) bad(f, `names ${p}, which isn't there`);
  for (const [, link] of t.matchAll(/\]\((?!https?:|#|mailto:)([^)#\s]+)(?:#[^)]*)?\)/g)) if (!fs.existsSync(path.join(dir, path.dirname(f), link))) bad(f, `links to ${link}, which isn't there`);
}

// 6. Every Shardfall skill is named in CLAUDE.md, or nobody thinks to use it.
const outside = new Set(Object.keys(JSON.parse(read('skills-lock.json')).skills || {}));
for (const s of skills) if (!outside.has(s) && !read('CLAUDE.md').includes('`' + s + '`')) bad('CLAUDE.md', `doesn't mention the ${s} skill`);

if (problems.length) { console.log(problems.join('\n')); console.log(`\n${problems.length} PLACE${problems.length > 1 ? 'S' : ''} WHERE THE DOCUMENTS DON'T MATCH`); process.exit(1); }
console.log('THE DOCUMENTS MATCH THE GAME');
