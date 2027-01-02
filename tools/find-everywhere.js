// Where is this word still used? Run it when something is added, renamed or removed ("Class", a skill, a tribe),
// so no corner of the game is forgotten (the `add-or-remove` skill).
//   node tools/find-everywhere.js Class Classes           (each word is matched whole, in any case)
//   node tools/find-everywhere.js "Martial Artist"
//   add --quick to skip opening the game's screens
// It looks at the words in the files, then opens every screen, window and card in a test browser, at desktop and phone size, and
// reads what a player would: the text, the labels for screen readers and the tooltips. It can't read pictures, so it lists them.
// Ends PLAYERS DON'T SEE IT ANYWHERE, or PLAYERS SEE IT IN N PLACES.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const dir = path.join(__dirname, '..');
const quick = process.argv.includes('--quick');
const words = process.argv.slice(2).filter(a => !a.startsWith('--'));
if (!words.length) { console.log('Usage: node tools/find-everywhere.js <word> [another word] [--quick]'); process.exit(1); }
const esc = w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[ _]/g, '[ _]');
const source = `(?<![A-Za-z0-9])(?:${words.map(esc).join('|')})(?![A-Za-z0-9])`, re = new RegExp(source, 'i');
const read = f => fs.readFileSync(path.join(dir, f), 'utf8');
const ls = (d, want) => fs.readdirSync(path.join(dir, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? ls(`${d}/${e.name}`, want) : want.test(e.name) ? [`${d}/${e.name}`] : []);

// The bit of a line around the word.
const near = line => { const m = re.exec(line), a = Math.max(0, m.index - 60); return (a ? '…' : '') + line.slice(a, m.index + m[0].length + 60).trim(); };
// "class" is also a word of HTML and JavaScript, which players never see.
const markup = line => line.replace(/<[^>]*?\bclass=/g, '<').replace(/\bclass(?:Name|List)?\s*=\s*(["'`])/g, '$1').replace(/setAttribute\("class"/g, '').replace(/\bclass extends\b/g, '');

const places = { players: [], history: [], code: [], notes: [] };
const scan = (f, pick) => read(f).split('\n').forEach((line, i) => { const t = markup(line); if (re.test(t)) places[pick(line)].push(`${f}:${i + 1}  ${near(t)}`); });
const comment = line => /^\s*(\/\/|#|\*|\/\*|<!--)/.test(line) || (re.test(line) && !re.test(line.replace(/\/\/.*$|<!--.*?-->/g, '')));
for (const f of ls('data', /\.csv$/)) scan(f, line => comment(line) ? 'code' : f.endsWith('whats_new.csv') ? 'history' : 'players');
for (const f of ['index.html', 'guide.html', 'manifest.webmanifest']) if (fs.existsSync(path.join(dir, f))) scan(f, line => comment(line) ? 'code' : 'players');
for (const f of ls('js', /\.js$/)) scan(f, line => comment(line) || !/["'`]/.test(line) ? 'code' : 'players');
for (const f of [...ls('css', /\.css$/), ...ls('tools', /\.js$/)]) if (f !== 'tools/find-everywhere.js') scan(f, () => 'code');
for (const f of ['README.md', 'CLAUDE.md', 'data/README.md', ...ls('docs', /\.md$/), ...ls('.claude/agents', /\.md$/), ...ls('.claude/skills', /SKILL\.md$/)]) scan(f, () => 'notes');

// Every screen and window: a name, and what opens it. What's new is left out, because it is history.
const CARD = id => `showDetail(DATA.cardsById[${JSON.stringify(id)}] || DATA.tokensById[${JSON.stringify(id)}])`;
const MATCH = `newGame({ deckId: 'fighter_starter', opponentDeckId: 'simple_starter', mode: 'ai', seed: 7 }); U.campaign = null; U.curtain = false; U.ended = false;
  S.players[0].isAI = true; let n = 0; while (!S.over && S.round < 7 && n++ < 600) aiDecide().run(); S.players[0].isAI = false; showScreen('game'); render();`;
const SCREENS = [
  ['menu', "showScreen('menu'); showMenuHome()"], ['choosing decks', "showSetup('ai')"], ['two players', "showSetup('hotseat')"],
  ['welcome', 'showWelcome()'], ['settings', 'showSettings()'], ['save code', 'showSaveCode()'], ['trophies', 'showTrophies()'],
  ...['cards', 'skills', 'champions'].map(t => [`Almanac, ${t}`, `showScreen('almanac'); U.almanacTab = '${t}'; renderAlmanac()`]),
  ['campaign', 'showCampaign()'], ['trail', 'showTrail(0)'], ['deck builder', "openBuilder({ id: null, name: 'My deck', cards: {} })"],
  ['a match', MATCH], ['champion window', 'showChampion(S.players[0])'], ['battle log', 'showLog()'], ['game menu', 'showGameMenu()'],
  ['big shard', 'showShard()'], ['end of a match', 'S.over = true; S.winner = 0; U.ended = true; render()'],
  ['tutorial card picture', "openModal(anatomyHTML(DATA.cardsById.simple_bowman))"], ['tutorial', 'startTutorial()'],
];

async function screens() {
  const { chromium, devices } = require('playwright'), serve = require('./serve');
  const browser = await chromium.launch(), seen = new Map(), failed = [];
  for (const [size, opts] of [['desktop', { viewport: { width: 1280, height: 800 } }], ['phone', devices['iPhone 15 Pro Max landscape']]]) {
    const ctx = await browser.newContext({ ...opts, reducedMotion: 'reduce' });
    await serve(ctx);
    const pg = await ctx.newPage();
    await pg.addInitScript(() => { try { localStorage.setItem('shardfall.welcomed', 'true'); localStorage.setItem('shardfall.autoFlow', 'false'); } catch {} });
    await pg.goto('http://game.local/#menu');
    await pg.waitForSelector('#btn-campaign', { state: 'attached' });
    const cards = await pg.evaluate(() => [...DATA.cardList.map(c => c.id), ...Object.keys(DATA.tokensById)]);
    for (const [name, open] of [...SCREENS, ...cards.map(id => [`card: ${id}`, CARD(id)])]) {
      try {
        await pg.evaluate('closeModal(); ' + open);
        const found = await pg.evaluate(src => {
          const re = new RegExp(src, 'i'), out = new Set();
          const say = t => { const m = re.exec(t); if (m) out.add(t.slice(Math.max(0, m.index - 50), m.index + 60).replace(/\s+/g, ' ').trim()); };
          for (const line of document.body.innerText.split('\n')) say(line);
          for (const e of document.querySelectorAll('[title], [aria-label], [alt], [placeholder]')) for (const a of ['title', 'aria-label', 'alt', 'placeholder']) say(e.getAttribute(a) || '');
          return [...out];
        }, source);
        for (const t of found) seen.set(`${name.startsWith('card: ') ? 'card window' : name}: ${t}`, size);
      } catch (e) { failed.push(`${name} (${size}): ${e.message.split('\n')[0]}`); }
    }
    await pg.goto('http://game.local/guide.html');
    for (const t of (await pg.evaluate(() => document.body.innerText)).split('\n')) if (re.test(t)) seen.set(`How to play: ${near(t)}`, size);
    await ctx.close();
  }
  await browser.close();
  return { seen: [...seen.keys()], failed, count: SCREENS.length + 1 };
}

const show = (title, list, most = 40) => { console.log(`\n${title}: ${list.length || 'none'}`); list.slice(0, most).forEach(l => console.log('  ' + l)); if (list.length > most) console.log(`  …and ${list.length - most} more`); };
// When the pictures were last made, beside the last change to how a card or the table is drawn.
const changed = files => { try { const dirty = execFileSync('git', ['status', '--porcelain', '--', ...files], { cwd: dir }).toString().trim(); return dirty ? new Date() : new Date(execFileSync('git', ['log', '-1', '--format=%cI', '--', ...files], { cwd: dir }).toString().trim()); } catch { return null; } };
const day = d => d && !isNaN(d) ? d.toISOString().slice(0, 16).replace('T', ' ') : 'unknown';

(async () => {
  console.log(`Looking for: ${words.join(', ')}`);
  show('PLAYERS CAN READ IT, in the files', places.players);
  let onScreen = [], missed = 0;
  if (!quick) {
    const r = await screens(); onScreen = r.seen;
    show(`ON THE SCREEN (${r.count} screens and windows, every card, desktop and phone)`, r.seen);
    if (r.failed.length) show('SCREENS THAT COULD NOT BE OPENED (not checked)', r.failed);
    missed = r.failed.length;
  }
  show("HISTORY, in What's new (old updates keep their words)", places.history);
  show('CODE, tests and comments', places.code);
  show('DOCUMENTS and skills', places.notes);
  const drawn = changed(['js/cards.js', 'js/board.js', 'js/art-badges.js', 'js/tutorial.js', 'data/cards.csv', 'css/style.css']);
  console.log(`\nPICTURES: a computer can't read these. Open each one and look. Cards or the table last changed ${day(drawn)}.`);
  for (const f of [...ls('guide', /\.(png|jpe?g)$/), 'assets/share.jpg']) { const d = changed([f]); console.log(`  ${f}  made ${day(d)}${d && drawn && d < drawn ? '  OLDER than the last change' : ''}`); }
  const n = places.players.length + onScreen.length;
  if (missed) process.exitCode = 1;
  console.log(missed && !n ? `\n${missed} SCREENS WERE NOT CHECKED (listed above)` : n ? `\nPLAYERS SEE IT IN ${n} PLACE${n > 1 ? 'S' : ''}` : `\nPLAYERS DON'T SEE IT ANYWHERE${quick ? ' IN THE FILES (screens not opened)' : ''}`);
})();
