// Automatic screen tests: opens the game in a real (headless) browser and uses it the way a player
// would, by clicking and dragging, and checks that each step does what it should.
//   node tools/screen-test.js            every test, at desktop size, then a few at phone size
//   node tools/screen-test.js menu       only the tests whose name contains "menu"
// GitHub runs it on every pull request (.github/workflows/tests.yml). It ends with
// "ALL SCREEN TESTS PASSED" or lists what failed. Missing card art (404s) is expected and ignored.
// Adding a test: add an entry to TESTS below with a plain-English name; keep each test short and
// independent (each starts from a fresh page).
const { chromium, devices } = require('playwright');
const serve = require('./serve');
const only = process.argv[2] || '';

const DESK = { viewport: { width: 1280, height: 800 } };
const PHONE = devices['iPhone 15 Pro Max landscape'];

// A fresh page on the menu, with the welcome box already seen. Returns { pg, errors }.
async function open(browser, opts = DESK, hash = '#menu') {
  const ctx = await browser.newContext(opts); await serve(ctx);
  const pg = await ctx.newPage();
  pg.setDefaultTimeout(10000);
  const errors = [];
  pg.on('pageerror', e => errors.push(e.message));
  pg.on('console', m => { if (m.type() === 'error' && !/assets\/cards|404/.test(m.text())) errors.push(m.text()); });
  await pg.addInitScript(() => { try { localStorage.setItem('shardfall.welcomed', 'true'); localStorage.setItem('shardfall.hints', 'false'); } catch {} });
  await pg.goto('http://game.local/' + hash);
  await pg.waitForSelector('#btn-campaign', { state: 'attached' });
  return { pg, errors, ctx };
}
const expect = (cond, what) => { if (!cond) throw new Error(what); };
const modalOpen = pg => pg.evaluate(() => !document.getElementById('modal').hidden);
// Starts a match against the computer from the menu, the way a player does.
async function quickMatch(pg, deck = 'simple_starter', opp = 'monkey_starter') {
  await pg.click('#door-quick');
  await pg.click(`[data-deck="${deck}"]`);
  await pg.click(`[data-opp="${opp}"]`);
  await startMatch(pg);
  await keepHand(pg);
  await pg.waitForTimeout(1600);   // the "Your turn" banner
}
// Taps in a match's first moment (0.35 s) are ignored, so a double tap on Begin can't pick a card. A test
// can be faster than that: wait it out, as a person would.
const pastFirstMoment = pg => pg.waitForFunction(() => performance.now() - U.matchAt > 400);
// The story card of the first world's champion, without walking the whole trail to it.
const firstChampion = async pg => { if (!(await pg.isVisible('.star-map'))) await pg.click('#btn-campaign'); await pg.evaluate(() => playCampaignMatch(0)); };
// Ends the match being played as a win or a loss for the player.
const endMatch = (pg, winner) => pg.evaluate(w => { closeModal(); S.pending = null; S.over = true; S.winner = w; emit('gameOver', { winner: w }); U.ended = true; render(); }, winner);
// Presses Start and taps the match intro away (it has tests of its own).
async function startMatch(pg) {
  await pg.click('#btn-start');
  await pg.waitForFunction(() => U.screen === 'game' && S && S.players.length === 2);
  await skipIntro(pg);
}
async function skipIntro(pg) {
  await pastFirstMoment(pg);
  if (await pg.evaluate(() => !!U.intro)) await pg.mouse.click(40, 40);
  await pg.waitForFunction(() => !U.intro);
}
// Shard Sift opens at the start of your first turn: keep the hand (Done with nothing picked).
async function keepHand(pg) {
  await pg.waitForSelector('#modal:not([hidden]) [data-opt="sift"]', { timeout: 5000 });
  await pastFirstMoment(pg);
  await pg.click('[data-opt="sift"]');
  await pg.waitForFunction(() => !S.pending && document.getElementById('modal').hidden);
}
// Picks the first n cards in the Shard Sift window and presses Done: the hungry sky starts (js/sift-show.js).
async function sendBack(pg, n) {
  await pg.waitForSelector('#modal:not([hidden]) [data-opt="sift"]', { timeout: 5000 });
  await pastFirstMoment(pg);
  for (let i = 0; i < n; i++) await pg.locator('#modal [data-pick]').nth(i).click();
  await pg.click('[data-opt="sift"]');
  expect(await pg.evaluate(() => !!U.sift && !!document.getElementById('sift-show')), 'Done did not start the hungry sky');
}
// Puts these characters (CardIDs) on the table, ready to attack, in your Battle step. Their abilities are left out.
async function popCrowd(pg, mine, theirs) {
  await pg.evaluate(([mine, theirs]) => {
    U.autoFlow = false; clearTimeout(U.flowTimer);
    [mine, theirs].forEach((ids, i) => {
      const p = S.players[i]; p.field.chars.length = 0;
      for (const id of ids) { const c = newCard(DATA.cardsById[id]); c.owner = i; c.effect = ''; c.currentHealth = c.health; p.field.chars.push(c); c.hasAttacked = false; }
    });
    S.phase = PHASE.BATTLE; render();
  }, [mine, theirs]);
}
// The centre of an element on screen.
async function centre(pg, selector) {
  const b = await pg.locator(selector).first().boundingBox();
  expect(b, `${selector} is not on the screen`);
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

// Does what each lesson of the tutorial asks, all the way to the end, as a player would.
async function everyLesson(pg) {
  await pg.evaluate(() => document.querySelector('#btn-tutorial').click());
  await pg.waitForFunction(() => U.tutorial && S);
  let step = -1, since = Date.now();
  for (;;) {
    const now = await pg.evaluate(() => {
      const st = tutStep(), mid = r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      const els = (st.target?.() || []).filter(e => e && e.getBoundingClientRect), first = els[0];
      const onto = els.find(e => e.classList.contains('field-card')) || document.querySelector('#board');
      return { i: TUT.i, button: !!document.querySelector('[data-coach="do"]'), final: !!st.final, next: !!st.next, modal: !document.getElementById('modal').hidden,
        at: first && mid(first.getBoundingClientRect()), hand: !!first?.classList.contains('hand-card'),
        onto: mid(onto.getBoundingClientRect()), low: document.querySelector('#board').getBoundingClientRect().height * 0.12 };
    });
    if (now.final) break;
    if (now.i !== step) { step = now.i; since = Date.now(); }
    expect(Date.now() - since < 25000, `the lesson is stuck at step ${step}`);
    if (now.modal) await pg.keyboard.press('Escape');
    else if (now.next) await pg.evaluate(() => tutNext());
    else if (now.button) await pg.click('[data-coach="do"]').catch(() => {});   // a phone: the step's button is in the coach's panel
    else if (now.hand) {
      const to = { x: now.onto.x, y: now.onto.y + (await pg.evaluate(() => tutStep().target().some(e => e?.classList?.contains('field-card'))) ? 0 : now.low) };
      await pg.mouse.move(now.at.x, now.at.y); await pg.mouse.down();
      await pg.mouse.move((now.at.x + to.x) / 2, (now.at.y + to.y) / 2, { steps: 4 }); await pg.mouse.move(to.x, to.y, { steps: 4 }); await pg.mouse.up();
    } else if (now.at) await pg.mouse.click(now.at.x, now.at.y);
    await pg.waitForTimeout(450);
  }
  expect(await pg.evaluate(() => S.over), 'the lesson ended before the match did');
}

const TESTS = [
  ['menu: opens with the three doors and the version line', async ({ pg }) => {
    for (const id of ['#btn-campaign', '#door-quick', '#door-two', '#btn-version']) expect(await pg.isVisible(id), `${id} is not shown`);
    expect(/Update \d+/.test(await pg.textContent('#btn-version')), 'the version line has no update number');
  }],
  ['menu: each deck remembers its home shard, and the match uses it', async ({ pg }) => {
    await pg.click('#door-quick');
    await pg.click('[data-deck="zombie_starter"]');
    await pg.click('#shard-list [data-homeshard="restless"]');
    expect(await pg.getAttribute('#shard-list [data-homeshard="restless"]', 'aria-pressed') === 'true', 'the Restless Shard is not shown as picked');
    await pg.click('[data-deck="simple_starter"]');
    expect(await pg.getAttribute('#shard-list [data-homeshard="steady"]', 'aria-pressed') === 'true', 'another deck did not keep the Steady Shard');
    await pg.click('[data-deck="zombie_starter"]');
    await pg.click('[data-opp="simple_starter"]');
    await pg.click('#btn-start');
    await pg.waitForFunction(() => U.screen === 'game' && S && S.players.length === 2);
    expect(await pg.evaluate(() => S.players.map(p => p.homeShard).join()) === 'restless,steady', 'the match does not use the picked home shard');
    expect(/Restless Shard/.test(await pg.textContent('.mana[data-player="0"]')), 'the shard is not named beside the mana');
  }],
  ['menu: two players each pick a home shard', async ({ pg }) => {
    await pg.click('#door-two');
    await pg.click('[data-deck="simple_starter"]');
    await pg.click('[data-opp="random"]');
    expect(!(await pg.isVisible('#opp-shard-block')), 'player 2 can pick a home shard before picking a deck');
    await pg.click('[data-opp="simple_starter"]');
    await pg.click('#opp-shard-list [data-homeshard="restless"]');
    expect(await pg.getAttribute('#shard-list [data-homeshard="steady"]', 'aria-pressed') === 'true', "player 2's pick changed player 1's");
    await pg.click('#btn-start');
    await pg.waitForFunction(() => U.screen === 'game' && S && S.mode === 'hotseat');
    expect(await pg.evaluate(() => S.players.map(p => p.homeShard).join()) === 'steady,restless', 'the match does not use both picks');
  }],
  ['menu: What\'s new opens and closes', async ({ pg }) => {
    await pg.click('#btn-version');
    await pg.waitForSelector('.whats-new li');
    await pg.click('#modal-content [data-close]');
    expect(!(await modalOpen(pg)), 'the window did not close');
    expect(await pg.evaluate(() => document.activeElement?.id) === 'btn-version', 'keyboard focus did not go back to the version button');
  }],
  ['menu: Tab stays inside an open pop-up', async ({ pg }) => {
    await pg.click('#btn-version');
    await pg.waitForSelector('.whats-new li');
    for (let i = 0; i < 25; i++) {
      await pg.keyboard.press('Tab');
      expect(await pg.evaluate(() => !!document.activeElement?.closest('#modal')), 'Tab moved keyboard focus out of the pop-up');
    }
    await pg.keyboard.press('Shift+Tab');
    expect(await pg.evaluate(() => !!document.activeElement?.closest('#modal')), 'Shift+Tab moved keyboard focus out of the pop-up');
    await pg.click('#modal-content [data-close]');
  }],
  ['match: the big shard falls, stands tall, and breaking it turns the whole table into your world', async ({ pg }) => {
    await quickMatch(pg, 'monkey_starter', 'zombie_starter');
    const lands = () => pg.evaluate(() => [...document.querySelectorAll('.side')].map(e => e.dataset.faction).join());
    await pg.evaluate(() => { S.round = 6; S.shardFell = false; S.shard = null; render(); });
    expect(await pg.isVisible('.shard-shadow'), 'no shadow two rounds ahead');
    await pg.evaluate(() => {
      for (const p of S.players) p.field.chars.length = 0;
      const c = newCard(DATA.cardsById.gorilla); putOnField(c, S.players[0]); c.hasAttacked = false; c.attack = 12;
      S.round = RULES.shardRound; act(() => shardFall());
    });
    await pg.waitForFunction(() => document.querySelector('.moment')?.textContent.includes('The big shard has fallen'), null, { timeout: 5000 });
    await pg.waitForFunction(() => !document.querySelector('.moment') && document.querySelector('.shard-cta'), null, { timeout: 6000 });
    const size = await pg.evaluate(() => document.querySelector('.shard-rock').offsetWidth);
    expect(size > 110, 'the shard is not big when there is room: ' + size);
    expect(await lands() === 'Undead,Wild', 'the table is not two worlds yet: ' + await lands());
    const before = await pg.evaluate(() => { S.phase = PHASE.BATTLE; S.attackRound = 0; render(); return stats(S.players[0].field.chars[0]).a; });
    await pg.evaluate(() => { act(() => move('declare', [{ uid: S.players[0].field.chars[0].uid, at: 'shard' }])); if (S.pending?.kind === 'block') act(() => move('block', [])); });
    await pg.waitForFunction(() => document.querySelector('.moment')?.textContent.includes('Your world takes over'), null, { timeout: 8000 });
    await pg.waitForFunction(() => !document.querySelector('.world-sweep, .moment'), null, { timeout: 8000 });
    expect(await lands() === 'Wild,Wild', 'the breaker does not have both halves: ' + await lands());
    expect(/The table is Wild/.test(await pg.textContent('.event-pill')), 'nothing says whose table it is');
    expect(await pg.evaluate(() => stats(S.players[0].field.chars[0]).a) >= before + 1, 'no +1 Attack');
    expect(await pg.evaluate(() => !document.querySelector('.shard-rock, .shard-light')), 'the shard or its light is still there');
    await pg.evaluate(() => startGame({ opponentDeckId: 'zombie_starter' }));
    expect(await lands() === 'Undead,Wild', 'the next match does not start with two worlds: ' + await lands());
  }],
  ['match: a champion levelling up and a claimed shard show the champion and every word, one after the other', async ({ pg }) => {
    await quickMatch(pg);
    await pg.waitForTimeout(1700);   // the "Your turn" banner
    await pg.evaluate(() => { emit('champLevel', { player: 0, id: 'the_simplistic' }); emit('shardClaim', { player: 0, drawn: 1, extra: 'all its characters are fully healed' }); });
    const seen = async words => {
      await pg.waitForFunction(w => document.querySelector('.moment')?.textContent.includes(w), words, { timeout: 6000 });
      await pg.waitForTimeout(900);
      return pg.evaluate(() => { const m = document.querySelector('.moment'), s = m.querySelector('.mo-strip').getBoundingClientRect();
        return { n: document.querySelectorAll('.moment').length, fig: !!m.querySelector('.mo-fig svg'), banner: !document.querySelector('#banner').hidden,
          fits: [...m.querySelectorAll('.mo-words > *')].every(e => { const r = e.getBoundingClientRect(); return r.top >= s.top && r.bottom <= s.bottom && r.right <= s.right; }) }; });
    };
    for (const words of ['Level up!', 'All your characters are fully healed']) {
      const m = await seen(words);
      expect(m.n === 1 && m.fig && !m.banner, `"${words}": the champion is missing, or something else is on top of it`);
      expect(m.fits, `"${words}": some words do not fit in the band`);
    }
  }],
  ['match: banners are also announced to screen readers', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => banner('Test announcement'));
    expect(await pg.textContent('#sr-live') === 'Test announcement', 'the banner text was not sent to the screen-reader announcer');
    expect(await pg.getAttribute('#sr-live', 'aria-live') === 'polite', 'the announcer is not a polite live region');
  }],
  ['settings: a switch changes and is remembered', async ({ pg }) => {
    await pg.click('#btn-settings');
    const btn = '[data-set="hints"]';
    const before = await pg.getAttribute(btn, 'aria-pressed');
    await pg.click(btn);
    const after = await pg.getAttribute(btn, 'aria-pressed');
    expect(before !== after, 'Beginner hints did not switch');
    expect(String(await pg.evaluate(() => PREFS.get('hints'))) === after, 'the setting was not saved');
    await pg.click('[data-set="done"]');
    expect(!(await modalOpen(pg)), 'Settings did not close');
  }],
  ['settings: the save code window shows a code and goes back', async ({ pg }) => {
    await pg.click('#btn-settings');
    await pg.click('[data-set="savecode"]');
    expect((await pg.inputValue('#save-code-out')).startsWith('SHARDFALL1:'), 'no save code shown');
    await pg.fill('#save-code-in', 'not a code');
    await pg.click('[data-set="loadcode"]');
    expect(/isn't a Shardfall save code/.test(await pg.textContent('#save-code-msg')), 'a bad code was not refused');
    await pg.click('[data-set="settings"]');
    await pg.waitForSelector('[data-set="savecode"]');
  }],
  ['almanac: tabs switch, a card opens, Back returns to the menu', async ({ pg }) => {
    await pg.click('#btn-almanac');
    await pg.waitForSelector('[data-card]');
    await pg.click('[data-tab="skills"]');
    await pg.waitForSelector('.skill-item');
    await pg.click('[data-tab="cards"]');
    await pg.keyboard.press('ArrowRight');
    expect(await pg.evaluate(() => document.activeElement?.dataset.tab) === 'skills', 'the Right arrow did not move to the Skills tab');
    await pg.waitForSelector('.skill-item');
    await pg.keyboard.press('ArrowLeft');
    expect(await pg.evaluate(() => document.activeElement?.dataset.tab) === 'cards', 'the Left arrow did not move back to the Cards tab');
    await pg.waitForSelector('[data-card]');
    await pg.click('[data-card]');
    expect(await modalOpen(pg), 'the card did not open');
    await pg.keyboard.press('Escape');
    await pg.click('#alm-back');
    await pg.waitForSelector('#btn-campaign', { state: 'visible' });
  }],
  ['match: drag a card from the hand onto the table', async ({ pg }) => {
    await quickMatch(pg);
    const uid = await pg.evaluate(() => { const p = S.players[0]; p.mana = p.manaMax = 10; render(); return p.hand.find(c => c.type === 'Character' && canPlay(c, p))?.uid; });
    expect(uid, 'no character to play');
    const from = await centre(pg, `.hand-card[data-uid="${uid}"]`);
    const to = await centre(pg, '#board');
    await pg.mouse.move(from.x, from.y); await pg.mouse.down();
    for (let k = 1; k <= 12; k++) await pg.mouse.move(from.x + (to.x - from.x) * k / 12, from.y + (to.y - from.y) * k / 12);
    await pg.mouse.up();
    await pg.waitForTimeout(600);
    expect(await pg.evaluate(u => S.players[0].field.chars.some(c => c.uid === u), uid), 'the card did not reach the table');
    expect(await pg.evaluate(() => S.moves.some(m => m[1] === 'play')), 'the move was not written down');
  }],
  ['match: Escape while dragging a card puts it back, and letting go plays nothing', async ({ pg }) => {
    await quickMatch(pg);
    const uid = await pg.evaluate(() => { const p = S.players[0]; p.mana = p.manaMax = 10; render(); return p.hand.find(c => c.type === 'Character' && canPlay(c, p))?.uid; });
    expect(uid, 'no character to play');
    const from = await centre(pg, `.hand-card[data-uid="${uid}"]`);
    const to = await centre(pg, '#board');
    await pg.mouse.move(from.x, from.y); await pg.mouse.down();
    for (let k = 1; k <= 12; k++) await pg.mouse.move(from.x + (to.x - from.x) * k / 12, from.y + (to.y - from.y) * k / 12);
    expect(await pg.evaluate(() => document.querySelectorAll('.ghost').length) === 1, 'the card was not being dragged');
    await pg.keyboard.press('Escape');
    expect(await pg.evaluate(() => document.querySelectorAll('.ghost, .dragging, .held').length) === 0, 'Escape did not put the dragged card back');
    await pg.mouse.up();
    await pg.waitForTimeout(400);
    expect(await pg.evaluate(u => S.players[0].hand.some(c => c.uid === u) && !S.moves.some(m => m[1] === 'play'), uid), 'letting go after Escape still played the card');
  }],
  ['match: a card held while the table redraws still drops cleanly, and Space waits until you let go', async ({ pg }) => {
    await quickMatch(pg);
    const uid = await pg.evaluate(() => { const p = S.players[0]; p.mana = p.manaMax = 10; render(); return p.hand.find(c => c.type === 'Character' && canPlay(c, p))?.uid; });
    expect(uid, 'no character to play');
    const from = await centre(pg, `.hand-card[data-uid="${uid}"]`);
    const to = await centre(pg, '#board');
    await pg.mouse.move(from.x, from.y); await pg.mouse.down();
    for (let k = 1; k <= 12; k++) await pg.mouse.move(from.x + (to.x - from.x) * k / 12, from.y + (to.y - from.y) * k / 12);
    const phase = await pg.evaluate(() => S.phase);
    await pg.keyboard.press(' ');
    expect(await pg.evaluate(() => S.phase) === phase, 'Space moved the step while a card was held');
    // the held card's element is replaced by a redraw
    await pg.evaluate(() => { drag.el.replaceWith(drag.el.cloneNode(true)); });
    await pg.mouse.move(to.x + 4, to.y + 4);
    await pg.mouse.up();
    await pg.waitForTimeout(400);
    expect(await pg.evaluate(() => document.querySelectorAll('.ghost, .dragging, .held').length) === 0, 'a ghost card was left on the screen');
    expect(await pg.evaluate(u => S.players[0].field.chars.some(c => c.uid === u), uid), 'letting go did not play the card');
  }],
  ['match: a second finger on another hand card while one is held leaves no stuck ghost', async ({ pg }) => {
    await quickMatch(pg);
    const uids = await pg.evaluate(() => { const p = S.players[0]; p.mana = p.manaMax = 10; render(); return p.hand.filter(c => c.type === 'Character').map(c => c.uid).slice(0, 2); });
    expect(uids.length === 2, 'need two characters in hand');
    const r = await pg.evaluate(async ([a, c]) => {
      const fire = (el, type, id, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: id, clientX: x, clientY: y, button: 0, pointerType: 'touch' }));
      const ea = document.querySelector(`.hand-card[data-uid="${a}"]`), ec = document.querySelector(`.hand-card[data-uid="${c}"]`);
      const ra = ea.getBoundingClientRect(), rc = ec.getBoundingClientRect();
      fire(ea, 'pointerdown', 1, ra.x + 20, ra.y + 20); fire(ea, 'pointermove', 1, ra.x + 20, ra.y - 150);
      fire(ec, 'pointerdown', 2, rc.x + 20, rc.y + 20); fire(ec, 'pointermove', 2, rc.x + 20, rc.y - 150);
      const ghosts = document.querySelectorAll('.ghost').length;
      fire(ec, 'pointerup', 2, rc.x + 20, rc.y - 150); fire(ea, 'pointerup', 1, ra.x + 20, ra.y - 150);
      await new Promise(res => setTimeout(res, 500));
      return { ghosts, left: document.querySelectorAll('.ghost, .dragging, .held').length, plays: S.moves.filter(m => m[1] === 'play').length };
    }, uids);
    expect(r.ghosts === 1, 'the second finger started a second drag');
    expect(r.left === 0, 'a ghost or held card was left on the screen');
    expect(r.plays === 1, 'the first card was not played exactly once');
  }],
  ['match: tapping Next step or Pass turn with a second finger does nothing while a card is held', async ({ pg }) => {
    await quickMatch(pg);
    const uid = await pg.evaluate(() => { const p = S.players[0]; p.mana = p.manaMax = 10; render(); return p.hand.find(c => c.type === 'Character')?.uid; });
    expect(uid, 'no character in hand');
    const r = await pg.evaluate(async u => {
      const fire = (el, type, id, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: id, clientX: x, clientY: y, button: 0, pointerType: 'touch' }));
      const el = document.querySelector(`.hand-card[data-uid="${u}"]`), rc = el.getBoundingClientRect();
      fire(el, 'pointerdown', 1, rc.x + 20, rc.y + 20); fire(el, 'pointermove', 1, rc.x + 20, rc.y - 150);
      const phase = S.phase, active = S.active;
      document.querySelector('#board [data-act="phase"]')?.click();   // what the phone's side button does
      document.querySelector('#board [data-act="pass"]')?.click();
      const same = S.phase === phase && S.active === active;
      fire(el, 'pointerup', 1, rc.x + 20, rc.y - 150);
      await new Promise(res => setTimeout(res, 400));
      return { same, played: S.players[0].field.chars.some(c => c.uid === u) };
    }, uid);
    expect(r.same, 'the step or the turn changed while a card was held');
    expect(r.played, 'the held card was not played when let go');
  }],
  ['match: attack the other player directly', async ({ pg }) => {
    await quickMatch(pg);
    const uid = await pg.evaluate(() => {
      const p = S.players[0], c = newCard(DATA.cardsById.simple_swordsman); c.owner = 0; putOnField(c, p); c.hasAttacked = false;   // as if it arrived last turn
      S.players[1].field.chars.length = 0; S.phase = PHASE.BATTLE; render(); return c.uid;
    });
    const before = await pg.evaluate(() => S.players[1].health);
    await pg.click(`.field-card[data-uid="${uid}"]`, { force: true });   // cards on the table gently move, as a player would click them
    await pg.click('[data-act="attackgo"]', { force: true });
    await pg.waitForTimeout(900);
    expect(await pg.evaluate(() => S.players[1].health) < before, 'the other player took no damage');
  }],
  ['pop-up table: the switch in Settings stands the characters up, and off puts the flat table back', async ({ pg }) => {
    await quickMatch(pg);
    await popCrowd(pg, ['simple_swordsman', 'chimp'], ['hungry_corpse']);
    expect(await pg.evaluate(() => !document.querySelector('.pop-fig')), 'figures stand on the flat table');
    const flip = async () => { await pg.evaluate(() => showSettings()); await pg.click('[data-set="popup"]'); await pg.evaluate(() => closeModal()); };
    await flip();
    expect(await pg.evaluate(() => PREFS.get('popup') === true && document.querySelectorAll('.field-card.stands .pop-fig card-art svg').length) === 3, 'not every character stood up');
    await flip();
    expect(await pg.evaluate(() => !document.querySelector('.pop-fig, .card.pop, .pop-prop')), 'the flat table still has figures');
  }],
  ['pop-up table: past five a side the waiting characters lie down, and one you pick stands up', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => { U.popup = true; });
    await popCrowd(pg, ['chimp', 'fat_monkey', 'the_man_ape', 'gorilla', 'baboon', 'orangutan', 'ape', 'primate', 'chimp', 'smart_monkey', 'chimp', 'baby_monkey'], ['hungry_corpse']);
    const standing = () => pg.evaluate(() => [...document.querySelectorAll('.field-card[data-side="bottom"].stands')].map(e => findChar(+e.dataset.uid).c.id));
    expect((await standing()).join() === 'the_man_ape', 'standing: ' + await standing());
    const rows = await pg.evaluate(() => new Set([...document.querySelectorAll('.field-card[data-side="bottom"]')].map(e => Math.round(e.offsetTop / 40))).size);
    expect(rows > 1, 'a crowd did not sit in two rows');
    await pg.click('.field-card[data-side="bottom"][data-uid="' + await pg.evaluate(() => S.players[0].field.chars[1].uid) + '"] .name', { force: true });
    expect((await standing()).includes('fat_monkey'), 'the picked attacker did not stand up');
  }],
  ['pop-up table: in a crowd every card takes its own taps and shows its numbers, back row included', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => { U.popup = true; });
    const mine = ['chimp', 'fat_monkey', 'gorilla', 'ape', 'the_man_ape', 'baboon', 'chimp', 'primate', 'orangutan', 'chimp', 'ape', 'gorilla'];
    await popCrowd(pg, mine, ['lurker', 'hungry_corpse', 'soul_shepard', 'patched_husk', 'lurker', 'plaguemancer', 'lurker', 'patched_husk', 'lurker', 'lurker', 'patched_husk', 'lurker']);
    await pg.evaluate(() => { S.active = 1; S.players[0].field.chars.forEach(c => { c.tired = false; }); act(() => move('declare', S.players[1].field.chars.map(c => ({ uid: c.uid })))); document.getElementById('banner').hidden = true; });
    await pg.waitForFunction(() => S.pending?.kind === 'block' && performance.now() > U.busyUntil);
    await pg.waitForTimeout(900);
    const bad = await pg.evaluate(() => {
      const box = e => e.getBoundingClientRect(), mid = e => { const r = box(e); return [r.left + r.width / 2, r.top + r.height / 2]; };
      const figures = [...document.querySelectorAll('.field-card .pop-fig svg')].map(f => [f.closest('.field-card'), box(f)]), out = [];
      for (const el of document.querySelectorAll('.field-card')) {
        const name = findChar(+el.dataset.uid).c.name;
        for (const part of ['.art', '.stats .a', '.stats .h', '.name']) if (document.elementFromPoint(...mid(el.querySelector('.card ' + part)))?.closest('.field-card') !== el) out.push(`a tap on ${name} ${part} goes elsewhere`);
        for (const n of el.querySelectorAll('.stats .a, .stats .h')) { const [x, y] = mid(n); if (figures.some(([o, f]) => o !== el && x > f.left && x < f.right && y > f.top && y < f.bottom)) out.push(`a figure hides the numbers of ${name}`); }
      }
      return out;
    });
    expect(!bad.length, bad.slice(0, 3).join('; '));
    const [b, a] = await pg.evaluate(() => [S.players[0].field.chars[0].uid, S.players[1].field.chars[0].uid]);   // both in the back row
    for (const uid of [b, a]) { const r = await pg.locator(`.field-card[data-uid="${uid}"] .card .art`).boundingBox(); await pg.mouse.click(r.x + r.width / 2, r.y + r.height / 2); await pg.waitForTimeout(150); }
    expect(await pg.evaluate(([b, a]) => U.blocks.length === 1 && U.blocks[0][0] === b && U.blocks[0][1] === a, [b, a]), 'tapping a back row blocker and attacker did not make the block');
  }],
  ['match: the preview says a Reanimate character comes back', async ({ pg }) => {
    await quickMatch(pg, 'monkey_starter', 'zombie_starter');
    const text = await pg.evaluate(() => {
      for (const p of S.players) p.field.chars.length = 0;
      const [mine, theirs] = [['gorilla', 0], ['hungry_corpse', 1]].map(([id, i]) => { const c = newCard(DATA.cardsById[id]); putOnField(c, S.players[i]); c.hasAttacked = c.tired = false; return c; });
      S.active = 1; S.phase = PHASE.BATTLE; S.pending = null; act(() => move('declare', [{ uid: theirs.uid }])); U.selected = mine.uid;
      return previewBadge(blockPreview(theirs.uid)).replace(/<[^>]+>/g, '');
    });
    expect(text === 'Comes back', 'it says ' + text);
  }],
  ['pop-up table: champions and a swarm attack, and every figure is back on its card afterwards', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => { U.popup = true; });
    await popCrowd(pg, ['the_simplistic', 'the_man_ape', 'soul_shepard', 'ip_man', 'boss_level', 'cairn', 'chimp', 'hungry_corpse', 'shaolin_warrior', 'speedrunner', 'simple_farmer'], []);
    await pg.evaluate(() => { S.players[1].health = S.players[1].maxHealth = 99; window.__out = new Set(); new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(e => e.classList?.contains('actor') && __out.add(e.dataset.uid)))).observe(document.getElementById('fx-layer'), { childList: true }); });
    await pg.click('[data-act="faceall"]', { force: true });
    await pg.waitForFunction(() => !S.combat && !POP_ACTORS.size && !U.fightTimer, null, { timeout: 40000 });
    await pg.waitForTimeout(700);
    const r = await pg.evaluate(() => ({ out: __out.size, left: document.querySelectorAll('.actor, .pop-arm, .field-card.away').length, health: S.players[1].health }));
    expect(r.out === 11, `${r.out} of 11 figures went out to attack`);
    expect(!r.left && r.health < 99, 'figures left behind, or no damage: ' + JSON.stringify(r));
  }],
  ['match: Escape while dragging an attacker cancels it, and letting go picks nothing', async ({ pg }) => {
    await quickMatch(pg);
    const uid = await pg.evaluate(() => {
      const p = S.players[0], c = newCard(DATA.cardsById.simple_swordsman); c.owner = 0; putOnField(c, p); c.hasAttacked = false;
      S.players[1].field.chars.length = 0; S.phase = PHASE.BATTLE; render(); return c.uid;
    });
    const from = await centre(pg, `.field-card[data-uid="${uid}"]`);
    const to = await centre(pg, '.plate[data-player="1"]');
    await pg.mouse.move(from.x, from.y); await pg.mouse.down();
    for (let k = 1; k <= 12; k++) await pg.mouse.move(from.x + (to.x - from.x) * k / 12, from.y + (to.y - from.y) * k / 12);
    expect(await pg.evaluate(() => U.plan.length === 1), 'the attacker was not being dragged');
    await pg.keyboard.press('Escape');
    await pg.mouse.move(to.x + 2, to.y + 2);
    await pg.mouse.up();
    await pg.waitForTimeout(300);
    expect(await pg.evaluate(() => U.plan.length === 0 && U.selected == null), 'Escape did not cancel the dragged attacker');
    expect(await pg.evaluate(() => !document.getElementById('aim').classList.contains('on')), 'the aiming line was left on the screen');
  }],
  ['match: the computer attacks and you block by tapping', async ({ pg }) => {
    await quickMatch(pg);
    const ids = await pg.evaluate(() => {
      const [me, ai] = S.players;
      me.field.chars.length = 0; ai.field.chars.length = 0;
      const put = (p, id) => { const c = newCard(DATA.cardsById[id]); c.owner = p.idx; putOnField(c, p); c.hasAttacked = false; return c; };
      const mine = put(me, 'simple_swordsman'), theirs = put(ai, 'simple_farmer');
      S.active = 1; S.phase = PHASE.BATTLE;
      move('declare', [{ uid: theirs.uid }]); render();
      return [mine.uid, theirs.uid];
    });
    expect(await pg.evaluate(() => S.pending?.kind === 'block' && S.pending.owner === 0), 'you were not asked to block');
    await pg.click(`.field-card[data-uid="${ids[0]}"]`, { force: true });
    await pg.click(`.field-card[data-uid="${ids[1]}"]`, { force: true });
    await pg.click('#board [data-act="blockdone"]', { force: true });
    await pg.waitForFunction(() => !S.combat, null, { timeout: 6000 });   // the fights play out one at a time
    expect(await pg.evaluate(u => !S.pending && S.players[0].health === S.players[0].maxHealth && !findChar(u), ids[1]), 'the block did not stop the attacker');
  }],
  ['match: a Challenge attacker cannot be aimed at a Milktooth, and the attack still goes through', async ({ pg }) => {
    await quickMatch(pg);
    const ids = await pg.evaluate(() => {
      const [me, ai] = S.players;
      me.field.chars.length = 0; ai.field.chars.length = 0;
      const r = newCard(DATA.cardsById.rawjaw); putOnField(r, me); r.hasAttacked = false;
      infest(ai, 1);
      S.pending = null; S.active = 0; S.phase = PHASE.BATTLE; render();
      return { r: r.uid, m: pestsOn(ai)[0].uid, health: ai.health };
    });
    await pg.click(`.field-card[data-uid="${ids.r}"]`, { force: true });
    expect(await pg.evaluate(u => U.plan.some(x => x.uid === u), ids.r), 'Rawjaw was not picked');
    expect(await pg.evaluate(u => !battleTargetable(findChar(u).c), ids.m), 'the Milktooth glows as a target');
    await pg.evaluate(u => planDrop(u.r, 'char', u.m), ids);
    expect(await pg.evaluate(() => U.plan.length === 1 && U.plan[0].pull == null), 'the Milktooth was aimed at');
    await pg.evaluate(() => sendAttack());
    await pg.waitForFunction(h => S.players[1].health < h || S.combat, ids.health, { timeout: 8000 });
  }],
  ['match: a Tower blocks two attackers; tapping it between them keeps its first block, and attackers are not dimmed', async ({ pg }) => {
    await quickMatch(pg);
    const ids = await pg.evaluate(() => {
      const [me, ai] = S.players;
      me.field.chars.length = 0; ai.field.chars.length = 0;
      const put = (p, id) => { const c = newCard(DATA.cardsById[id]); c.owner = p.idx; putOnField(c, p); c.hasAttacked = false; return c; };
      const tower = put(me, 'simple_defender');
      const a = put(ai, 'simple_farmer'), b = put(ai, 'simple_wanderer'), c = put(ai, 'simple_bowman');
      S.pending = null; S.active = 1; S.phase = PHASE.BATTLE;
      move('declare', [a, b, c].map(x => ({ uid: x.uid }))); render();
      return { t: tower.uid, a: a.uid, b: b.uid };
    });
    // The owner's phone playtest, 8 Dec 2026: the attackers flashed dark and bright on every tap.
    expect(await pg.evaluate(() => document.querySelectorAll('.field-card.attacking.spent').length === 0), 'attackers look spent (dimmed) while you block them');
    const tap = sel => pg.click(sel, { force: true });
    await tap(`.field-card[data-uid="${ids.t}"]`);
    await tap(`.field-card[data-uid="${ids.a}"]`);
    expect(await pg.evaluate(u => U.selected === u && !!document.querySelector(`.field-card.selected.blocking[data-uid="${u}"]`), ids.t), 'the Tower did not stay picked for its second attacker');
    expect(await pg.evaluate(() => !document.querySelector('#banner').hidden), 'no message said the Tower can block one more');
    // Tapping the Tower now puts it down; its first block stays (it used to be taken back).
    await tap(`.field-card[data-uid="${ids.t}"]`);
    expect(await pg.evaluate(([t, a]) => U.selected == null && JSON.stringify(U.blocks) === JSON.stringify([[t, a]]), [ids.t, ids.a]), 'tapping the Tower took its first block back');
    await tap(`.field-card[data-uid="${ids.t}"]`);
    await tap(`.field-card[data-uid="${ids.b}"]`);
    expect(await pg.evaluate(([t, a, b]) => JSON.stringify(U.blocks) === JSON.stringify([[t, a], [t, b]]) && U.selected == null, [ids.t, ids.a, ids.b]), 'the Tower did not end up blocking both attackers');
    // A full Tower, picked and tapped again, is taken back as before.
    await tap(`.field-card[data-uid="${ids.t}"]`);
    await tap(`.field-card[data-uid="${ids.t}"]`);
    expect(await pg.evaluate(() => U.blocks.length === 0), 'tapping a picked, full Tower twice did not take its blocks back');
  }],
  ['match: end the turn, the computer plays, and it comes back to you', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => { U.aiSpeed = 'fast'; U.passCheck = false; });
    for (let k = 0; k < 4 && await pg.evaluate(() => S.active === 0); k++) { await pg.click('[data-act="phase"]'); await pg.waitForTimeout(450); }
    await pg.waitForFunction(() => S.active === 1, null, { timeout: 5000 });
    await pg.waitForFunction(() => S.active === 0 || S.over, null, { timeout: 60000 });
    expect(await pg.evaluate(() => S.moves.some(m => m[0] === 1)), 'the computer made no moves');
  }],
  ['match: Extra card takes 3 mana and draws a card, once a turn', async ({ pg }) => {
    await quickMatch(pg);
    const button = '#board [data-act="paydraw"]';
    await pg.evaluate(() => { U.autoFlow = false; const p = S.players[0]; p.mana = p.manaMax = 2; render(); });
    expect(!(await pg.$(button)), 'the button shows before your mana could ever pay for it');
    await pg.evaluate(() => { const p = S.players[0]; p.mana = p.manaMax = 6; p.hand.length = 0; render(); });
    expect(await pg.$(button + '.glow'), 'the button does not glow when there is nothing to play');
    await pg.click(button);
    const now = await pg.evaluate(() => { const p = S.players[0]; return p.hand.length + ' ' + p.mana; });
    expect(now === '1 3', 'cards in hand and mana left should be 1 3, but are ' + now);
    expect(await pg.isDisabled(button), 'the button can be pressed twice in one turn');
    await pg.click('[data-act="phase"]');
    expect(!(await pg.$(button)), 'the button is still there in Battle');
  }],
  ['match: a quick double tap on the step button moves on one step, not two', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => { U.autoFlow = false; U.passCheck = false; if (S.phase === PHASE.DRAW) act(() => move('draw')); });
    const before = await pg.evaluate(() => S.phase);
    expect(before === 1, 'not in the Setup step to start with');
    await pg.dblclick('[data-act="phase"]');
    await pg.waitForTimeout(200);
    expect(await pg.evaluate(() => S.phase) === 2 && await pg.evaluate(() => S.active) === 0, 'the double tap skipped the Battle step');
    await pg.waitForTimeout(450);
    await pg.click('[data-act="phase"]');   // a deliberate second press still works
    expect(await pg.evaluate(() => S.phase) === 3, 'a later press did not move on');
  }],
  ['match: a quick double tap on Pass turn keeps the "Pass your turn?" window open, and a later tap on the dark edge closes it', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => { U.autoFlow = false; U.passCheck = true; if (S.phase === PHASE.DRAW) act(() => move('draw')); const p = S.players[0]; p.mana = p.manaMax = 10; render(); });   // plenty of mana, so a card can always be played and the window always asks
    await pg.dblclick('[data-act="pass"]');
    await pg.waitForTimeout(150);
    expect(await modalOpen(pg), 'the second tap of a double tap closed the Pass your turn window');
    expect(await pg.evaluate(() => S.active) === 0, 'the double tap passed the turn');
    await pg.waitForTimeout(450);
    await pg.mouse.click(5, 5);   // a deliberate tap on the dark edge still closes it
    expect(!(await modalOpen(pg)), 'a later tap on the dark edge did not close the window');
  }],
  ['match: Space on a button you tabbed to presses that button, not the next-step shortcut', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => { U.autoFlow = false; });
    const phase = await pg.evaluate(() => S.phase);
    await pg.keyboard.press('Tab');   // starts keyboard focus, so the button counts as keyboard-focused
    await pg.focus('#board [data-act="menu"]');
    await pg.keyboard.press(' ');
    await pg.waitForTimeout(300);
    expect(await modalOpen(pg), 'Space on the focused Menu button did not open the menu');
    expect(await pg.evaluate(() => S.phase) === phase, 'Space also moved the game on a step');
  }],
  ['match: the game menu opens and Undo takes a move back', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => { const p = S.players[0]; p.mana = p.manaMax = 10; act(() => move('play', p.hand.find(c => c.type === 'Character' && canPlay(c, p)).uid)); });
    const n = await pg.evaluate(() => S.players[0].field.chars.length);
    await pg.click('[data-act="menu"]');
    await pg.click('[data-m="undo"]');
    expect(await pg.evaluate(() => S.players[0].field.chars.length) === n - 1, 'Undo did not take the card back');
  }],
  ['match: Shard Sift opens before your first turn, names the opponent, takes at most 2 cards, and sends them under your deck', async ({ pg }) => {
    await pg.click('#door-quick'); await pg.click('[data-deck="simple_starter"]'); await pg.click('[data-opp="monkey_starter"]'); await startMatch(pg);
    await pg.waitForSelector('#modal:not([hidden]) [data-opt="sift"]', { timeout: 5000 });
    expect(/Shard Sift/.test(await pg.textContent('#modal-title')), 'the window is not called Shard Sift');
    expect(/Monkey|Wild/.test(await pg.textContent('#modal-content .sub')), 'the window does not name the opponent\'s deck');
    expect(!(await pg.isDisabled('[data-opt="sift"]')), 'Done can not be pressed with nothing picked (keeping the hand)');
    expect(!(await pg.isVisible('#modal [data-opt="__skip"]')), 'there is a Skip button as well as Done');
    await pastFirstMoment(pg);
    const uids = await pg.evaluate(() => S.players[0].hand.map(c => c.uid));
    for (const u of uids.slice(0, 3)) await pg.click(`#modal [data-pick="${u}"]`);
    expect(await pg.evaluate(() => document.querySelectorAll('#modal .picked').length) === 2, 'more than 2 cards can be picked');
    const before = await pg.evaluate(() => S.players[0].hand.length);
    const picked = await pg.evaluate(() => [...document.querySelectorAll('#modal .picked')].map(e => +e.dataset.pick));
    await pg.click('[data-opt="sift"]');
    await pg.waitForFunction(() => !S.pending && document.getElementById('modal').hidden);
    const after = await pg.evaluate(() => ({ n: S.players[0].hand.length, hand: S.players[0].hand.map(c => c.uid), bottom: S.players[0].deck.slice(0, 2).map(c => c.uid) }));
    expect(after.n === before, 'the hand size changed');
    expect(picked.every(u => !after.hand.includes(u) && after.bottom.includes(u)), 'the picked cards are not at the bottom of the deck');
  }],
  ['Shard Sift: the hungry sky shows it, the match waits, and the new cards appear when they land', async ({ pg }) => {
    await pg.click('#door-quick'); await pg.click('[data-deck="simple_starter"]'); await pg.click('[data-opp="monkey_starter"]'); await startMatch(pg);
    await sendBack(pg, 2);
    expect(await pg.evaluate(() => !S.pending && S.players[0].hand.length === document.querySelectorAll('#hand-layer .hand-card').length), 'the sift was not done when the show started');
    const hidden = () => pg.evaluate(() => [...document.querySelectorAll('#hand-layer .hand-card')].filter(e => getComputedStyle(e).visibility === 'hidden').length);
    expect(await hidden() === 2, 'the new cards show before they land');
    expect(await pg.evaluate(() => matchHolds()), 'the match does not wait for the show');
    await pg.waitForSelector('#sift-show .ss-void');
    await pg.waitForFunction(() => /bottom of your deck/.test(document.querySelector('#sift-show .ss-tag')?.textContent));
    await pg.waitForFunction(() => [...document.querySelectorAll('#sift-show .ss-tag')].some(e => e.textContent === '2 new cards'));
    await pg.waitForFunction(() => !U.sift && !document.getElementById('sift-show'), null, { timeout: 8000 });
    expect(await hidden() === 0, 'a new card stayed hidden');
    expect(await pg.evaluate(() => S.players[0].hand.length) === 6, 'the hand size changed');
  }],
  ['Shard Sift: a tap or a key skips the show and touches nothing; keeping your hand shows nothing', async ({ pg }) => {
    await pg.click('#door-quick'); await pg.click('[data-deck="simple_starter"]'); await pg.click('[data-opp="monkey_starter"]'); await startMatch(pg);
    await sendBack(pg, 1);
    await pastFirstMoment(pg);
    const spot = await centre(pg, '#hand-layer .hand-card');
    await pg.mouse.dblclick(spot.x, spot.y);
    const calm = () => pg.evaluate(() => !U.sift && !document.getElementById('sift-show') && document.getElementById('modal').hidden && !U.armed && S.phase === PHASE.SETUP && [...document.querySelectorAll('#hand-layer .hand-card')].every(e => getComputedStyle(e).visibility === 'visible'));
    expect(await calm(), 'a tap did not skip the show, or it also touched the table');
    await pg.evaluate(() => startGame({ opponentDeckId: 'zombie_starter', intro: false }));
    await sendBack(pg, 2);
    await pg.keyboard.press('Space');
    expect(await calm(), 'Space did not skip the show, or also pressed the step button');
    await pg.evaluate(() => startGame({ opponentDeckId: 'zombie_starter', intro: false }));
    await sendBack(pg, 1);
    await pg.evaluate(() => startGame({ opponentDeckId: 'monkey_starter', intro: false }));
    expect(await pg.evaluate(() => !U.sift && !document.getElementById('sift-show') && S.pending?.resolve === 'sift'), 'the show stayed over the next match');
    await keepHand(pg);
    expect(await pg.evaluate(() => !document.getElementById('sift-show')), 'keeping the hand played the show');
  }],
  ['match: Restart and Main menu in the game menu ask once before giving up the match', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => { window.__m = S; });
    await pg.click('[data-act="menu"]');
    await pg.click('[data-m="restart"]');
    expect(await modalOpen(pg), 'one tap on Restart closed the menu');
    expect(await pg.evaluate(() => S === window.__m), 'one tap on Restart already restarted the match');
    expect(/again/i.test(await pg.textContent('[data-m="restart"]')), 'Restart did not ask to be pressed again');
    await pg.click('[data-m="mainmenu"]');
    expect(await modalOpen(pg) && await pg.evaluate(() => U.screen) === 'game', 'one tap on Main menu left the match');
    await pg.waitForTimeout(450);
    await pg.click('[data-m="mainmenu"]');
    expect(await pg.evaluate(() => U.screen) === 'menu', 'the second tap on Main menu did not leave');
    await pg.click('#door-quick'); await pg.click('[data-deck="simple_starter"]'); await pg.click('[data-opp="monkey_starter"]'); await startMatch(pg);
    await keepHand(pg); await pg.waitForTimeout(1600);
    await pg.evaluate(() => { window.__m = S; });
    await pg.click('[data-act="menu"]'); await pg.click('[data-m="restart"]'); await pg.waitForTimeout(450); await pg.click('[data-m="restart"]');
    expect(await pg.evaluate(() => S !== window.__m), 'the second tap on Restart did not restart');
  }],
  ['match: a quick double tap on Main menu or Restart (or the campaign\'s Start over) does not confirm by accident', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => { window.__m = S; });
    await pg.click('[data-act="menu"]');
    await pg.dblclick('[data-m="mainmenu"]');
    expect(await pg.evaluate(() => U.screen) === 'game' && await modalOpen(pg), 'a quick double tap on Main menu left the match');
    await pg.dblclick('[data-m="restart"]');
    expect(await pg.evaluate(() => S === window.__m), 'a quick double tap on Restart restarted the match');
    await pg.waitForTimeout(450);
    await pg.click('[data-m="restart"]');
    expect(await pg.evaluate(() => S !== window.__m), 'a later tap on Restart did not confirm');
    await skipIntro(pg); await keepHand(pg);
    await pg.evaluate(() => { const two = CAMPAIGN.slice(0, 2).map(c => c.champion); PREFS.set('campaign', two); PREFS.set('mendedWorlds', two); showCampaign(); });
    await pg.dblclick('[data-camp-reset]');
    expect(await pg.evaluate(() => campaignCleared()) === 2, 'a quick double tap on Start over wiped the campaign progress');
    await pg.waitForTimeout(450);
    await pg.click('[data-camp-reset]');
    expect(await pg.evaluate(() => campaignCleared()) === 0, 'a later tap on Start over did not confirm');
  }],
  ['match: the browser Back button opens the game menu instead of leaving the match', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => { window.__m = S; });
    await pg.goBack().catch(() => {}); await pg.waitForTimeout(300);
    expect(await pg.evaluate(() => S === window.__m && U.screen === 'game'), 'Back left the match');
    expect(await modalOpen(pg), 'Back did not open the game menu');
    await pg.goBack().catch(() => {}); await pg.waitForTimeout(300);
    expect(!(await modalOpen(pg)) && await pg.evaluate(() => S === window.__m && U.screen === 'game'), 'a second Back did not close the menu and stay in the match');
    await pg.evaluate(() => { document.querySelector('[data-act="menu"]').click(); }); await pg.click('[data-m="almanac"]');
    await pg.goBack().catch(() => {}); await pg.waitForTimeout(300);
    expect(await pg.evaluate(() => U.screen === 'game' && S === window.__m), 'Back from the Almanac did not return to the match');
    await pg.evaluate(() => { document.querySelector('[data-act="menu"]').click(); }); await pg.click('[data-m="mainmenu"]'); await pg.waitForTimeout(450); await pg.click('[data-m="mainmenu"]');
    await pg.waitForFunction(() => U.screen === 'menu');
    await pg.click('#btn-almanac');
    await pg.goBack().catch(() => {}); await pg.waitForTimeout(300);
    expect(await pg.evaluate(() => U.screen) === 'menu', 'Back from the Almanac did not return to the menu');
    expect(await pg.evaluate(() => location.href.includes('game.local')), 'Back left the page from a screen that is not the menu');
  }],
  ['match: the browser Back button from Rules (opened in the game menu) returns to the match', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => { window.__m = S; });
    await pg.evaluate(() => { document.querySelector('[data-act="menu"]').click(); }); await pg.click('[data-m="rules"]');
    expect(await pg.evaluate(() => U.screen) === 'guide', 'Rules did not open');
    await pg.goBack().catch(() => {}); await pg.waitForTimeout(300);
    expect(await pg.evaluate(() => U.screen === 'game' && S === window.__m), 'Back from Rules dropped the player to the main menu and left the match');
    await pg.evaluate(() => { document.querySelector('[data-act="menu"]').click(); }); await pg.click('[data-m="rules"]');
    await pg.click('#guide-back');
    expect(await pg.evaluate(() => U.screen === 'game' && S === window.__m), 'the Rules Back button did not return to the match');
  }],
  ['match: winning shows the end screen', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => { S.players[1].health = 1; const p = S.players[0], c = newCard(DATA.cardsById.simple_swordsman); c.owner = 0; putOnField(c, p); c.hasAttacked = false; S.players[1].field.chars.length = 0; S.phase = PHASE.BATTLE; act(() => move('declare', [{ uid: c.uid }])); });
    await pg.waitForSelector('.endscreen', { timeout: 8000 });
    expect(await pg.isVisible('.endscreen [data-act="tomenu"], .endscreen [data-act="again"]'), 'no buttons on the end screen');
  }],
  ['match: a win against the computer counts toward the deck mastery', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => { S.players[1].health = 1; const p = S.players[0], c = newCard(DATA.cardsById.simple_swordsman); c.owner = 0; putOnField(c, p); c.hasAttacked = false; S.players[1].field.chars.length = 0; S.phase = PHASE.BATTLE; act(() => move('declare', [{ uid: c.uid }])); });
    await pg.waitForSelector('.endscreen', { timeout: 8000 });
    expect(await pg.evaluate(() => (PREFS.get('mastery', {}) || {}).simple_starter > 0), 'no mastery points were saved');
    expect(await pg.isVisible('.endscreen .mastery-end'), 'the end screen shows no mastery line');
  }],
  ['two players: the pass-the-device screen shows between turns, and no mastery is counted', async ({ pg }) => {
    await pg.click('#door-two');
    await startMatch(pg);
    expect(await pg.isVisible('.curtain'), 'no pass-the-device screen at the start');
    await pg.evaluate(() => { U.curtain = false; act(() => move('end')); });
    await pg.waitForSelector('.curtain', { timeout: 4000 });
    await pg.evaluate(() => { S.players[1].health = 0; checkHealthWin(); });
    expect(await pg.evaluate(() => !Object.keys(PREFS.get('mastery', {}) || {}).length), 'a two-player match counted toward mastery');
  }],
  ['two players: a tap in the first moment after the page opens counts', async ({ pg }) => {
    // The page's clock runs 50 times slower, so every tap comes in its first instant (a fast computer).
    await pg.addInitScript(() => { const now = performance.now.bind(performance); performance.now = () => now() / 50; });
    await pg.reload();
    await pg.waitForSelector('#btn-campaign', { state: 'attached' });
    await pg.click('#door-two');
    await pg.click('#btn-start');
    await pg.waitForFunction(() => U.screen === 'game' && S && S.mode === 'hotseat' && !U.intro);   // the match intro, played to its end
    await pg.click('#board [data-act="curtain"]');
    expect(await pg.evaluate(() => !U.curtain), 'the first tap on the pass-the-device screen was ignored');
  }],
  ['two players: blocking passes the device to the defender and back, and no hand shows meanwhile', async ({ pg }) => {
    await pg.click('#door-two');
    await startMatch(pg);
    // After a hand-over the table spins in (0.75 s). The Battle buttons sit at its edge, so a click
    // during the spin can miss them on a slow machine: wait for it to finish, as a person would.
    const settled = () => pg.waitForFunction(() => !document.getAnimations().some(a => a.animationName === 'rotate-in' && a.playState === 'running'));
    await pg.click('#board [data-act="curtain"]');
    await settled();
    await keepHand(pg);
    const ids = await pg.evaluate(() => {
      const [p1, p2] = S.players;
      const put = (p, id) => { const c = newCard(DATA.cardsById[id]); c.owner = p.idx; putOnField(c, p); c.hasAttacked = false; return c; };
      const a = put(p1, 'simple_swordsman'), b = put(p2, 'simple_farmer');
      S.phase = PHASE.BATTLE; render();
      return { a: a.uid, b: b.uid, hand1: p1.hand.map(c => c.uid).sort(), hand2: p2.hand.map(c => c.uid).sort() };
    });
    const handShown = () => pg.evaluate(() => [...document.querySelectorAll('#hand-layer .hand-card')].map(el => +el.dataset.uid).sort());
    await pg.click(`.field-card[data-uid="${ids.a}"]`, { force: true });
    await pg.click('[data-act="attackgo"]', { force: true });
    expect(await pg.isVisible('.curtain'), 'no pass-the-device screen before blocking');
    expect((await handShown()).length === 0, 'a hand shows behind the pass-the-device screen');
    expect(/Player 2/.test(await pg.textContent('.curtain')), 'the screen does not name the defender');
    await pg.click('#board [data-act="curtain"]');
    await settled();
    expect(JSON.stringify(await handShown()) === JSON.stringify(ids.hand2), 'the defender does not see their own hand');
    await pg.click(`.field-card[data-uid="${ids.b}"]`, { force: true });
    await pg.click(`.field-card[data-uid="${ids.a}"]`, { force: true });
    await pg.click('#board [data-act="blockdone"]', { force: true });
    expect(await pg.isVisible('.curtain'), 'no pass-the-device screen after blocking');
    expect((await handShown()).length === 0, 'a hand shows behind the pass-the-device screen after blocking');
    expect(/Player 1/.test(await pg.textContent('.curtain')), 'the screen does not name the attacker');
    await pg.click('#board [data-act="curtain"]');
    await settled();
    expect(JSON.stringify(await handShown()) === JSON.stringify(ids.hand1), 'the attacker does not get their own hand back');
    expect(await pg.evaluate(() => S.active === 0 && !S.pending && S.players[1].health === S.players[1].maxHealth), 'the block did not stop the attack');
  }],
  ['match intro: shows both champions, the match waits for it, and it ends by itself', async ({ pg }) => {
    await pg.click('#door-quick'); await pg.click('[data-deck="simple_starter"]'); await pg.click('[data-opp="monkey_starter"]'); await pg.click('#btn-start');
    await pg.waitForSelector('#match-intro.crashed .mi-vs', { state: 'visible' });
    await pg.waitForTimeout(1000);   // the ribbons are in
    const words = await pg.evaluate(() => ['far', 'near'].map(s => document.querySelector('.mi-name.' + s).textContent).join(' | '));
    expect(/Computer.*The Man Ape.*Wild deck.*You.*The Simplistic.*Simple deck/.test(words), 'the ribbons do not name both champions: ' + words);
    expect(await pg.evaluate(() => S.players.every(p => document.querySelector(`.mi-name.${p.idx ? 'far' : 'near'}`).textContent.includes(p.health))), 'a health is missing');
    const cut = await pg.evaluate(() => [...document.querySelectorAll('.mi-name, .mi-vs, .mi-fig, .mi-skip')].filter(e => { const r = e.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight; }).map(e => e.className));
    expect(!cut.length, 'off the screen: ' + cut.join(', '));
    expect(await pg.evaluate(() => document.getElementById('modal').hidden && document.getElementById('banner').hidden), 'Shard Sift or "Your turn" did not wait for the intro');
    await pg.waitForFunction(() => !U.intro && !document.getElementById('match-intro'), null, { timeout: 8000 });
    await pg.waitForSelector('#modal:not([hidden]) [data-opt="sift"]', { timeout: 3000 });
  }],
  ['match intro: a tap or a key skips it, in the campaign too, and the same tap touches nothing on the table', async ({ pg }) => {
    await firstChampion(pg); await pg.click('[data-camp-go="0"]');
    await pg.waitForSelector('#match-intro.crashed');
    expect(/Match 1 of/.test(await pg.textContent('.mi-name.far')), 'the campaign match is not named');
    const spot = await pg.evaluate(() => { const r = document.querySelector('.hand-card').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 3 }; });
    await pg.mouse.dblclick(spot.x, spot.y);
    expect(await pg.evaluate(() => !U.intro && !document.getElementById('match-intro')), 'a tap did not skip the intro');
    await pg.waitForSelector('#modal:not([hidden]) [data-opt="sift"]', { timeout: 3000 });
    expect(await pg.evaluate(() => S.pending?.resolve === 'sift' && openModal.choose.picked.size === 0 && !U.armed), 'the tap that skipped the intro also touched a card');
    await pg.evaluate(() => { closeModal(); U.campaign = null; startGame({ opponentDeckId: 'zombie_starter' }); });
    await pg.waitForSelector('#match-intro.crashed');
    await pg.keyboard.press('Space');
    expect(await pg.evaluate(() => !U.intro && S.phase !== PHASE.BATTLE), 'Space did not skip the intro, or also pressed the step button');
    await pg.evaluate(() => { closeModal(); startGame({ opponentDeckId: 'zombie_starter' }); showScreen('menu'); startTutorial(); });
    expect(await pg.evaluate(() => !U.intro && !document.getElementById('match-intro')), 'the intro stayed over the tutorial');
  }],
  ['campaign: the first champion\'s match starts', async ({ pg }) => {
    await firstChampion(pg);
    await pg.click('[data-camp-go="0"]');
    await pg.waitForFunction(() => U.screen === 'game' && S && S.players[1].champion);
    expect(await pg.evaluate(() => S.players[1].hand.some(c => c.id === S.players[1].champion)), 'the champion is not in its hand');
  }],
  ['campaign: Escape, a tap outside and the phone Back close the story window back to the map, like its Back button', async ({ pg }) => {
    await pg.click('#btn-campaign');
    await pg.evaluate(() => { PREFS.set('campaign', ['the_simplistic']); PREFS.set('mendedWorlds', ['the_simplistic']); showCampaign(); });
    for (const how of ['Escape', 'backdrop']) {   // a world with no trail yet
      await pg.evaluate(() => playCampaignMatch(CAMPAIGN.findIndex((c, i) => campaignOpen(i) && !trailOf(i)))); await pg.waitForSelector('.camp-intro');
      if (how === 'Escape') await pg.keyboard.press('Escape'); else { await pg.waitForTimeout(450); await pg.mouse.click(3, 3); }
      await pg.waitForSelector('.star-map', { timeout: 3000 }).catch(() => {});
      expect(await pg.evaluate(() => !!document.querySelector('.star-map') && !document.querySelector('.camp-intro')), how + ' from the story window did not go back to the star map');
    }
    await pg.evaluate(() => openTrailStop(0, 'farmer')); await pg.keyboard.press('Escape');   // a stop, then its trail, then the star map
    expect(await pg.isVisible('.trail-map'), 'Escape from a stop did not go back to its trail');
    await pg.keyboard.press('Escape');
    expect(await pg.evaluate(() => !!document.querySelector('#star-map')), 'Escape from a trail did not go back to the star map');
    await pg.click('[data-camp-close]');
    expect(await pg.evaluate(() => document.getElementById('modal').hidden), 'closing the map itself should still close it');
  }],
  ['star map: worlds open in steps, a win mends its world, and the ending plays once', async ({ pg }) => {
    const states = () => pg.evaluate(() => [...document.querySelectorAll('.sm-world')].map(b => b.className.split(' ')[1]).join());
    const beat = ids => pg.evaluate(ids => { PREFS.set('campaign', ids); showCampaign(); }, ids);
    const settled = async () => { for (let i = 0; i < 12 && await pg.evaluate(() => starMap.playing()); i++) { await pg.waitForTimeout(700); if (await pg.isVisible('.sm-end')) return; if (await pg.isVisible('.sm-skip')) await pg.click('.sm-skip'); } };
    await pg.click('#btn-campaign');
    expect(await states() === 'open,locked,locked,locked,locked,locked', 'a new player should see one open world: ' + await states());
    await firstChampion(pg); await pg.click('[data-camp-go="0"]');
    await pg.waitForFunction(() => U.screen === 'game' && S && S.players[1].champion);
    await skipIntro(pg); await keepHand(pg);
    await pg.evaluate(() => { closeModal(); S.pending = null; S.over = true; S.winner = 0; emit('gameOver', { winner: 0 }); U.ended = true; render(); });
    await pg.click('[data-act="camp-next"]');
    await pg.click('.trail-window [data-camp-back]');   // the trail's last scene, then the star map
    expect(await states() === 'mending,locked,locked,locked,locked,locked', 'the beaten world did not start mending: ' + await states());
    await pg.waitForFunction(() => !starMap.playing(), null, { timeout: 60000 });
    expect(await states() === 'mended,open,open,locked,locked,locked', 'the next two worlds did not open: ' + await states());
    await beat(['the_simplistic', 'ip_man']); await settled();
    expect(await states() === 'mended,open,mended,locked,locked,locked', 'worlds could not be beaten in either order: ' + await states());
    await beat(await pg.evaluate(() => CAMPAIGN.map(c => c.champion))); await settled();
    await pg.waitForSelector('.sm-end:not([hidden])');
    await pg.click('.sm-end button');
    expect(await states() === Array(6).fill('mended').join() && !(await pg.evaluate(() => starMap.playing())), 'the ending played twice, or the map is not whole after it');
    await pg.click('[data-camp-close]');
    expect(await pg.evaluate(() => getComputedStyle(document.querySelector('#btn-campaign')).visibility === 'visible'), 'the menu did not come back');
  }],
  ['trail: walk it from end to end, the split, the prize, the secret and the last scene', async ({ pg }) => {
    const stops = () => pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('.tr-stop')].map(b => [b.dataset.trail, b.className.split(' ')[2]])));
    const goTo = async id => { await pg.click(`[data-trail="${id}"]`); await pg.waitForSelector('.camp-intro'); };
    const fight = async (id, winner = 0) => {
      await goTo(id); await pg.click('[data-trail-fight]');
      await pg.waitForFunction(() => U.screen === 'game' && !!S.players[1].face);
      await skipIntro(pg); await keepHand(pg); await endMatch(pg, winner);
    };
    await pg.click('#btn-campaign'); await pg.click('[data-camp="0"]');
    let s = await stops();
    expect(s.farmer === 'open' && s.edge === 'locked' && s.champion === 'locked' && !s.cellar, 'a new trail should open at its first stop only, with no sign of the secret: ' + JSON.stringify(s));
    await fight('farmer', 1);
    expect(/holds on/.test(await pg.textContent('.end-panel')), 'a lost small fight has no words');
    await pg.click('.end-panel [data-act="camp-map"]');
    expect((await stops()).farmer === 'open', 'losing a fight counted as winning it');
    await fight('farmer');
    expect(await pg.evaluate(() => S.players[1].name === 'Simple Farmer' && S.players[1].maxHealth === 10 && !S.players[1].champ && !U.newTrophies.length && !campaignBeaten().length), 'the small fight has the wrong foe, a trophy, or beat the champion');
    await pg.click('.end-panel [data-act="camp-next"]');
    s = await stops();
    expect(s.farmer === 'done' && s.edge === 'open' && s.swordsman === 'open' && s.scarecrow === 'locked', 'the path did not split: ' + JSON.stringify(s));
    await goTo('edge'); await pg.click('[data-camp-trail]');
    await goTo('scarecrow'); await pg.click('[data-trail-prize]'); await pg.click('[data-trail-use]');
    expect(await pg.evaluate(() => cardBack() === 'back_turnips' && !!document.documentElement.style.getPropertyValue('--my-back')), 'the card back was not put on');
    await fight('defender'); await pg.click('.end-panel [data-act="camp-next"]');
    s = await stops();
    expect(s.cellar === 'open' && s.champion === 'open', 'the secret and the champion did not open: ' + JSON.stringify(s));
    await goTo('cellar'); await pg.click('[data-camp-trail]');
    await goTo('champion'); await pg.click('[data-camp-go]');
    await pg.waitForFunction(() => U.screen === 'game' && !!S.players[1].champion);
    await skipIntro(pg); await keepHand(pg); await endMatch(pg, 0);
    await pg.click('.end-panel [data-act="camp-next"]');
    expect(/Past the hill/.test(await pg.textContent('.trail-window')), 'the last scene did not come after the champion');
    await pg.click('.trail-window [data-camp-back]');
    expect(await pg.evaluate(() => document.querySelector('.sm-world').classList.contains('mending')), 'the world does not mend after its trail');
    await pg.evaluate(() => { PREFS.set('campaign', []); PREFS.set('trails', {}); applyCardBack(); });
    expect(await pg.evaluate(() => cardBack() === 'back_turnips'), 'starting over took the prize away');
  }],
  ['trail: a second tap while the champion walks brings it there, and a tap on a shut stop does nothing', async ({ pg }) => {
    await pg.click('#btn-campaign'); await pg.click('[data-camp="0"]');
    await pg.evaluate(() => document.querySelector('[data-trail="champion"]').click());
    expect(!(await pg.isVisible('.camp-intro')), 'a locked stop opened');
    await pg.evaluate(() => { PREFS.set('trails', { the_simplistic: ['farmer', 'edge', 'scarecrow', 'defender'] }); showTrail(0); });
    const b = await centre(pg, '[data-trail="champion"]');
    await pg.mouse.dblclick(b.x, b.y);
    await pg.waitForSelector('[data-camp-go="0"]');
    await pg.click('[data-camp-trail]');
    expect(await pg.isVisible('.trail-map'), 'Back from the champion did not return to the trail');
    await pg.evaluate(() => { walkTrail(0, 'champion'); showCampaign(); showTrail(0); walkTrail(0, 'farmer'); });   // left in the middle of a walk, and back
    await pg.waitForSelector('[data-trail-fight="farmer"]');
  }],
  ['choose window: pick a card and confirm it (one click handler for the window)', async ({ pg }) => {
    await quickMatch(pg);
    await pg.evaluate(() => {
      const me = S.players[0], c = cardById('simple_farmer');
      me.grave.push(c);
      ask({ kind: 'choose', source: c, owner: 0, title: 'Test', prompt: 'Pick it', cards: [c], pick: 1, resolve: 'toHand' });
      window.__uid = c.uid; render();
    });
    await pg.waitForSelector('#modal [data-pick]');
    await pg.click('#modal [data-pick]');
    await pg.click('#modal [data-opt="ok"]');
    expect(!(await modalOpen(pg)), 'the window stayed open');
    expect(await pg.evaluate(() => !S.pending && S.players[0].hand.some(c => c.name === 'Simple Farmer') && !S.players[0].grave.some(c => c.uid === window.__uid)), 'the card did not come back to the hand');
  }],
  ['tutorial: starts and the first lesson can be done', async ({ pg }) => {
    await pg.click('#btn-tutorial');
    await pg.waitForFunction(() => U.tutorial && S);
    expect(await pg.evaluate(() => S.setup.scripted), 'the lesson is not marked as scripted');
  }],
  ['tutorial: the Trainer waits until a fight has played out before its next move', async ({ pg }) => {
    // Moving on during a fight is refused, and then the lesson waited forever (Dec 2026).
    await pg.click('#btn-tutorial');
    await pg.waitForFunction(() => U.tutorial && S);
    await pg.evaluate(() => {
      TUT.i = TUT_STEPS.findIndex(s => s.opp);
      TUT_STEPS[TUT.i].opp = [() => { window.__moved = true; }];
      U.fightTimer = -1;   // the fight stays unfinished for as long as this test wants
      S.combat = { attackers: [], blocks: [], next: 0 };
      runTrainer(0);
    });
    await pg.waitForTimeout(2200);
    expect(await pg.evaluate(() => !window.__moved), 'the Trainer moved on while a fight was still going');
    await pg.evaluate(() => { S.combat = null; });
    await pg.waitForFunction(() => window.__moved, null, { timeout: 5000 });
  }],
  // The whole lesson, with the mouse, always doing what the coach points at.
  ['tutorial: every lesson can be done, all the way to "You won!"', async ({ pg }) => { await everyLesson(pg); }],
  ['deck builder: make a deck, add a card and save it', async ({ pg }) => {
    await pg.click('#btn-decks');
    await pg.click('[data-create]');
    await pg.click('[data-new=""]');
    await pg.waitForSelector('[data-add]');
    await pg.fill('#bld-name', 'Screen test deck');
    await pg.click('[data-add]');
    await pg.click('#bld-save');
    await pg.waitForTimeout(300);
    expect(await pg.evaluate(() => PREFS.get('decks', []).some(d => d.name === 'Screen test deck')), 'the deck was not saved');
  }],
  ['menu: the browser Back button on the deck-choosing screen goes back to the three doors', async ({ pg }) => {
    await pg.click('#door-quick');
    expect(await pg.evaluate(() => U.menuView) === 'setup', 'the deck choice did not open');
    await pg.goBack(); await pg.waitForTimeout(300);
    expect(await pg.evaluate(() => location.href.includes('game.local')), 'Back left the page from the deck choice');
    expect(await pg.evaluate(() => U.screen === 'menu' && U.menuView) === 'home', 'Back did not return to the three doors');
    await pg.click('#door-two');   // again, and the on-screen Back button must not leave a stray history step
    await pg.click('#btn-back');
    await pg.waitForTimeout(300);
    expect(await pg.evaluate(() => U.menuView) === 'home', 'the Back button did not return to the doors');
    await pg.click('#door-quick');
    await pg.click('[data-deck="simple_starter"]');
    await startMatch(pg);
    await pg.goBack(); await pg.waitForTimeout(300);
    expect(await pg.evaluate(() => U.screen === 'game' && !document.getElementById('modal').hidden), 'Back in a match did not open the game menu');
  }],
  ['deck builder: the browser Back button and Escape ask before throwing away unsaved changes', async ({ pg }) => {
    await pg.click('#btn-decks');
    await pg.click('[data-create]');
    await pg.click('[data-new=""]');
    await pg.waitForSelector('[data-add]');
    await pg.click('[data-add]');   // an unsaved change
    await pg.goBack();
    await pg.waitForTimeout(300);
    expect(await pg.evaluate(() => U.screen) === 'builder', 'Back left the deck builder with unsaved changes');
    expect(await modalOpen(pg), 'Back did not ask about saving');
    await pg.click('#modal-content [data-close]');   // Keep building
    await pg.keyboard.press('Escape');
    expect(await modalOpen(pg), 'Escape did not ask about saving');
    await pg.click('[data-bld="discard"]');
    expect(await pg.evaluate(() => U.screen) === 'menu', 'Leave without saving did not go to the menu');
  }],
  ['screens: Escape goes back from the Almanac, the guide and the deck-choosing screen', async ({ pg }) => {
    await pg.click('#btn-almanac');
    await pg.keyboard.press('Escape');
    expect(await pg.evaluate(() => U.screen) === 'menu', 'Escape did not leave the Almanac');
    await pg.click('#btn-rules');
    await pg.keyboard.press('Escape');
    expect(await pg.evaluate(() => U.screen) === 'menu', 'Escape did not leave the guide');
    await pg.click('#door-quick');
    expect(await pg.evaluate(() => U.menuView) === 'setup', 'the deck-choosing screen did not open');
    await pg.keyboard.press('Escape');
    expect(await pg.evaluate(() => U.menuView) === 'home', 'Escape did not leave the deck-choosing screen');
  }],
  ['deck builder: a signature card needs its champion in the deck', async ({ pg }) => {
    await pg.click('#btn-decks');
    await pg.click('[data-create]');
    await pg.click('[data-new="monkey_starter"]');
    await pg.waitForSelector('[data-add]');
    const n = id => pg.evaluate(i => B.cards[i] || 0, id);
    const note = () => pg.textContent('#bld-note');
    await pg.evaluate(() => { B.cards = { the_man_ape: 2, chimp: 4, ape: 29 }; renderBuilder(); });
    await pg.click('#bld-cards [data-add="early_harvest"]');
    expect(await n('early_harvest') === 0 && (await note()).includes('The Simplistic'), "another champion's signature card went in without its champion");
    await pg.click('#bld-cards [data-add="call_the_cousins"]');
    expect(await n('call_the_cousins') === 1, "the champion's own signature card did not go in");
    expect((await pg.textContent('.bld-status')).includes('Ready'), 'a deck with its champion and signature card is not ready');
    await pg.evaluate(() => { removeCard('the_man_ape'); removeCard('the_man_ape'); addCard('ape'); });
    await pg.evaluate(() => { B.cards.gorilla = 4; renderDeckPanel(); });
    expect((await pg.textContent('.bld-status')).includes('fix') && (await pg.textContent('#bld-deck')).includes('Call the Cousins only works'), 'taking the champion out gave no warning');
    await pg.click('#bld-save');
    expect(await pg.evaluate(() => /Call the Cousins/.test(deckProblem(B.id) || '')), 'a deck with a stray signature card can be played');
  }],
  ['Almanac: a champion shows its signature card, and tapping it opens the card', async ({ pg }) => {
    await pg.click('#btn-almanac');
    await pg.click('[data-tab="champions"]');
    await pg.click('.champ-sig [data-card="continue"]');
    expect((await pg.textContent('#modal')).includes('only a deck with Boss Level can use it'), 'the card does not say which deck can use it');
  }],
  ['deck codes: copy a deck as a code, then paste it back as a new deck', async ({ pg }) => {
    await pg.click('#btn-decks');
    await pg.click('[data-create]');
    await pg.click('[data-new="monkey_starter"]');
    await pg.waitForSelector('[data-add]');
    await pg.fill('#bld-name', 'Code test deck');
    const want = await pg.evaluate(() => JSON.stringify(B.cards));
    await pg.click('#bld-code');
    const code = await pg.inputValue('#deck-code-out');
    expect(code.startsWith('SFDECK1:'), 'the code does not start with SFDECK1:');
    const odd = await pg.evaluate(() => { const c = DATA.cardList[0], r = readDeckCode(DECK_CODE_PREFIX + toBase64('Odd\nno_such_card*2,' + c.id + '*9')); return r.left === 2 + 9 - copyLimit(c) && r.cards[c.id] === copyLimit(c); });
    expect(odd, 'unknown cards or extra copies were not left out');
    expect(!!(await pg.evaluate(() => readDeckCode(DECK_CODE_PREFIX + '%%%').error)), 'a damaged code gave no error');
    await pg.fill('#deck-code-in', 'not a code');
    await pg.click('[data-dc="use"]');
    expect((await pg.textContent('#deck-code-msg')).includes("isn't a Shardfall deck code"), 'a wrong code gave no message');
    await pg.fill('#deck-code-in', code);
    await pg.click('[data-dc="use"]');
    expect((await pg.textContent('#deck-code-msg')).includes("haven't saved"), 'unsaved changes were not warned about');
    await pg.waitForTimeout(450);   // a quick double tap does not count as the second press
    await pg.click('[data-dc="use"]');   // a second press opens it anyway
    await pg.waitForSelector('#modal', { state: 'hidden' });
    expect(await pg.evaluate(w => B.id === null && B.name === 'Code test deck' && JSON.stringify(B.cards) === w, want), 'the pasted deck is not the same deck');
    await pg.click('#bld-save');
    if (await pg.isVisible('#btn-decks')) await pg.click('#btn-decks');   // saving goes back to the menu's deck list
    await pg.click('[data-create]');
    await pg.click('[data-dc="paste"]');
    await pg.fill('#deck-code-in', code);
    await pg.click('[data-dc="use"]');
    await pg.waitForSelector('#modal', { state: 'hidden' });
    expect(await pg.evaluate(() => document.querySelector('#builder:not([hidden])') && B.name === 'Code test deck'), 'Use a deck code from Create your own deck did not open the builder');
  }],
  ['bug report: an error opens the window, and it closes', async ({ pg, errors }) => {
    await pg.evaluate(() => setTimeout(() => { throw new Error('screen test: pretend problem'); }));
    await pg.waitForSelector('#bug-report');
    expect((await pg.inputValue('#bug-report')).includes('"version"'), 'the report has no version');
    await pg.click('[data-bug="close"]');
    errors.length = 0;   // the pretend error is expected
  }],
];

const PHONE_TESTS = [
  ['phone: every lesson of the tutorial can be done, all the way to "You won!"', async ({ pg }) => { await everyLesson(pg); }],
  ['phone: the menu fits the screen sideways', async ({ pg }) => {
    expect(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'the menu is wider than the screen');
    // The menu can't scroll, so everything on it, down to the "What's new" line, must be on the screen (it was once pushed off the bottom, 25 Dec 2026)
    await pg.waitForTimeout(600);
    const off = await pg.evaluate(() => ['#btn-campaign', '#door-quick', '#btn-decks', '#btn-settings', '#btn-version'].filter(s => { const b = document.querySelector(s)?.getBoundingClientRect(); return !b || b.height < 1 || b.bottom > innerHeight + 0.5; }));
    expect(!off.length, 'cut off the bottom of the phone menu: ' + off.join(', '));
  }],
  ["phone: the campaign map's Fight button and the story window's Begin button show without scrolling", async ({ pg }) => {
    const shows = sel => pg.evaluate(sel => { const b = document.querySelector(sel).getBoundingClientRect(), m = document.querySelector('.modal-box').getBoundingClientRect(); return b.height > 0 && b.bottom <= m.bottom; }, sel);
    for (const [width, height] of [[844, 390], [956, 370], [667, 331]]) {
      await pg.setViewportSize({ width, height });
      await pg.evaluate(() => { const two = CAMPAIGN.slice(0, 2).map(c => c.champion); PREFS.set('campaign', two); PREFS.set('mendedWorlds', two); showCampaign(); });
      const off = await pg.evaluate(() => [...document.querySelectorAll('.sm-plate, .sm-buttons .btn:not([hidden]), .sm-head')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5); }).map(e => e.textContent.trim()));
      expect(!off.length, `off the star map at ${width} x ${height}: ` + off.join(', '));
      expect(await shows('[data-camp="2"]'), `Fight is out of sight at ${width} x ${height}`);
      await pg.evaluate(() => playCampaignMatch(2));
      expect(await shows('[data-camp-go]'), `Begin is out of sight at ${width} x ${height}`);
      await pg.evaluate(() => closeModal());
    }
  }],
  ['phone: every stop on a trail can be read and tapped, and its story windows show their buttons', async ({ pg }) => {
    for (const [width, height] of [[844, 390], [956, 370], [667, 331]]) {
      await pg.setViewportSize({ width, height });
      for (const done of [[], ['farmer', 'edge', 'swordsman', 'scarecrow', 'defender'], ['farmer', 'edge', 'swordsman', 'scarecrow', 'defender', 'cellar', 'champion', 'end']]) {
        await pg.evaluate(done => { PREFS.set('trails', { the_simplistic: done }); showTrail(0); }, done);
        const bad = await pg.evaluate(() => {
          const boxes = [...document.querySelectorAll('.tr-plate, .trail-map .sm-head, .trail-map .sm-buttons .btn')].map(e => ({ t: e.textContent.trim(), r: e.getBoundingClientRect() }));
          const out = boxes.filter(({ r }) => r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5).map(b => b.t + ' is off the screen');
          boxes.forEach((a, i) => boxes.slice(i + 1).forEach(b => { if (a.r.left < b.r.right && b.r.left < a.r.right && a.r.top < b.r.bottom && b.r.top < a.r.bottom) out.push(a.t + ' covers ' + b.t); }));
          for (const b of document.querySelectorAll('.tr-stop:not(:disabled)')) { const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (Math.min(r.width, r.height) < 44 || hit?.closest('.tr-stop') !== b) out.push(b.dataset.trail + ' is hard to tap'); }
          return out;
        });
        expect(!bad.length, `${width} x ${height}: ` + bad.join(', '));
      }
      for (const id of ['farmer', 'edge', 'swordsman', 'scarecrow', 'defender', 'cellar']) {
        await pg.evaluate(id => openTrailStop(0, id), id);
        const ok = await pg.evaluate(() => { const b = document.querySelector('.trail-window .btn').getBoundingClientRect(); return b.height > 0 && b.bottom <= innerHeight; });
        expect(ok, `the button at ${id} is out of sight at ${width} x ${height}`);
      }
    }
  }],
  ['phone: a quick double tap on Begin starts the match and the second tap opens no card window', async ({ pg }) => {
    await firstChampion(pg);
    const b = await centre(pg, '[data-camp-go="0"]');
    await pg.mouse.dblclick(b.x, b.y);
    await pg.waitForFunction(() => U.screen === 'game' && S && S.players[1].champion);
    expect(await pg.evaluate(() => !!U.intro), 'the second tap of a double tap on Begin skipped the match intro');
    await skipIntro(pg);
    await pg.waitForTimeout(600);
    // The only window is Shard Sift, which opens at the start of your first turn, with nothing picked in it.
    expect(await pg.evaluate(() => document.getElementById('modal').hidden || (S.pending?.resolve === 'sift' && openModal.choose && openModal.choose.picked.size === 0)), 'the second tap of a double tap on Begin opened a window on the table, or picked a card');
    expect(await pg.evaluate(() => !U.armed && U.selected == null), 'the second tap picked something on the table');
  }],
  ['phone: a match starts and the table fits', async ({ pg }) => {
    await quickMatch(pg);
    const b = await pg.locator('#stage').boundingBox();
    const vp = pg.viewportSize();
    expect(b && b.x >= -1 && b.y >= -1 && b.x + b.width <= vp.width + 1 && b.y + b.height <= vp.height + 1, 'the table goes off the screen');
  }],
  ['phone: Extra card is beside the table, using it moves no other button, and the +1 coin is only on its own panel', async ({ pg }) => {
    await quickMatch(pg);
    const button = '#controls [data-press="paydraw"]', next = () => pg.evaluate(() => Math.round(document.querySelector('#controls [data-press="phase"]').getBoundingClientRect().top));
    await pg.evaluate(() => { U.autoFlow = false; const p = S.players[0]; p.mana = p.manaMax = 6; p.hand.length = 1; render(); });
    const size = await pg.locator(button).boundingBox();
    expect(size && size.height >= 42 && size.x + size.width <= await pg.evaluate(() => innerWidth), 'the button is too small or off the screen');
    const before = await next();
    await pg.tap(button);
    await pg.waitForFunction(() => S.players[0].hand.length === 2 && S.players[0].mana === 3);
    expect(await next() === before, 'the step button moved when the extra card was drawn');
    expect(await pg.evaluate(() => S.players[1].manaToken && !S.players[0].manaToken && !document.querySelector('.si-token')), "the computer's +1 coin shows on your panel");
  }],
  ['phone: Almanac tabs, filter chips and Back can be hit just above and below their edge (thumb-sized area)', async ({ pg }) => {
    await pg.tap('#btn-almanac');
    await pg.waitForSelector('#alm-back', { state: 'visible' });
    // a point 5 px above / below the middle of each small control must still land on that control
    const miss = await pg.evaluate(() => {
      const bad = [];
      for (const sel of ['#alm-back', '.tab', '.chip']) {
        const el = [...document.querySelectorAll(sel)].find(e => e.offsetParent && e.getBoundingClientRect().top > 0);
        if (!el) { bad.push(sel + ' not found'); continue; }
        const r = el.getBoundingClientRect();
        const need = sel === '.chip' ? 17 : 21;   // half of 40 px (chips) or 44 px, less a small margin
        for (const dy of [-need, need]) {
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2 + dy);
          if (!hit || !el.contains(hit)) bad.push(sel + (dy < 0 ? ' above' : ' below'));
        }
      }
      return bad;
    });
    expect(!miss.length, 'a tap just outside these misses them: ' + miss.join(', '));
  }],
  ['phone: the cards are big, the whole hand is on the screen, and nothing covers the characters', async ({ pg }) => {
    await quickMatch(pg);
    const r = await pg.evaluate(async () => {
      const put = (p, id, n) => { for (let i = 0; i < n; i++) p.field.chars.push(Object.assign(cardById(id), { owner: p.idx, equipped: [] })); };
      put(S.players[0], 'gorilla', 5); put(S.players[1], 'chimp', 5); S.shardFell = true; S.shard = { health: 7, max: 10 }; render();
      await new Promise(res => setTimeout(res, 700));
      const box = q => [...document.querySelectorAll(q)].map(e => e.getBoundingClientRect());
      const cards = box('.field-card .card'), hand = box('.hand-card'), side = box('.si-player, #controls .btn');
      const hits = (a, b) => a.left < b.right - 2 && a.right > b.left + 2 && a.top < b.bottom - 2 && a.bottom > b.top + 2;
      return { w: Math.min(...cards.map(c => c.width)), hw: Math.min(...hand.map(c => c.width)), low: Math.max(...hand.map(c => c.bottom)) - innerHeight, high: Math.min(...cards.map(c => c.top)),
        covered: [...cards, ...hand].filter(c => side.some(s => hits(c, s))).length, small: side.filter(s => s.height < 34).length, wide: document.querySelector('#stage').getBoundingClientRect().width - innerWidth };
    });
    expect(r.w >= 70, `the characters are only ${r.w.toFixed(0)} px wide`);
    expect(r.hw >= 70, `the hand cards are only ${r.hw.toFixed(0)} px wide`);
    expect(r.low < 12 && r.high > -4, `cards run off the screen (hand ${r.low.toFixed(0)} px below it, table ${r.high.toFixed(0)} px from the top)`);
    expect(!r.covered, `${r.covered} cards are under the side panels or buttons`);
    expect(!r.small, 'a side button is too small for a thumb');
    expect(Math.abs(r.wide) < 2, 'the table does not fill the width of the screen');
  }],
  ["phone: the longest level-up words fit in the champion's band", async ({ pg }) => {
    await quickMatch(pg);
    await pg.waitForTimeout(1700);
    for (const id of ['the_man_ape', 'soul_shepard']) {
      await pg.evaluate(id => emit('champLevel', { player: 0, id }), id);
      await pg.waitForFunction(w => document.querySelector('.moment')?.textContent.includes(w), await pg.evaluate(id => DATA.championAbilities[id].name, id), { timeout: 6000 });
      await pg.waitForTimeout(900);
      expect(await pg.evaluate(() => { const s = document.querySelector('.mo-strip').getBoundingClientRect(); return [...document.querySelectorAll('.mo-words > *')].every(e => { const r = e.getBoundingClientRect(); return r.top >= s.top && r.bottom <= s.bottom && r.right <= s.right; }); }), `${id}: some words do not fit in the band`);
    }
  }],
  ['phone: the "What\'s new" line under the menu buttons can be hit just above and below its edge (thumb-sized area) without covering the buttons above', async ({ pg }) => {
    const res = await pg.evaluate(() => {
      const el = document.getElementById('btn-version'), r = el.getBoundingClientRect(), x = r.x + r.width / 2, at = dy => document.elementFromPoint(x, r.y + dy);
      const above = at(-14), up = at(-4), low = at(22);
      return { lowHits: !!low && el.contains(low), upHits: !!up && el.contains(up), aboveSteals: !!above && el.contains(above), h: r.height };
    });
    expect(res.lowHits && res.upHits, 'a tap just above or below the What\'s new line misses it (line is ' + Math.round(res.h) + ' px tall)');
    expect(!res.aboveSteals, 'the What\'s new line takes taps meant for the buttons just above it');
    await pg.tap('#btn-version');
    await pg.waitForSelector('.whats-new li');
  }],
  ['phone: the whole opening hand and Done fit in the Shard Sift window, sideways and upright', async ({ pg }) => {
    await pg.click('#door-quick');
    await pg.click('[data-deck="simple_starter"]');
    await pg.click('[data-opp="monkey_starter"]');
    await startMatch(pg);
    await pg.waitForSelector('#modal:not([hidden]) [data-opt="sift"]');
    await pastFirstMoment(pg);
    for (const n of [6, 7]) {   // the player who goes second has 7 cards
      await pg.evaluate(n => { const c = S.pending.cards; while (c.length < n) c.push(S.players[0].deck[c.length]); drawChoose(); }, n);
      for (const [width, height] of [[956, 372], [844, 390], [667, 331], [430, 739], [375, 548]]) {
        await pg.setViewportSize({ width, height });
        const bad = await pg.evaluate(() => {
          const box = document.querySelector('.modal-box'), m = box.getBoundingClientRect(), done = box.querySelector('[data-opt="sift"]').getBoundingClientRect();
          if (box.scrollHeight > box.clientHeight || box.scrollWidth > box.clientWidth) return 'the window has to be scrolled';
          if (done.bottom > m.bottom || done.height < 44) return 'Done is cut off or too small to tap';
          const cards = [...box.querySelectorAll('[data-pick]')].map(e => e.getBoundingClientRect());
          return cards.some(c => c.right > m.right || c.bottom > done.top) ? 'a card is cut off or under Done' : cards.some(c => c.width < 60) ? 'the cards are tiny' : '';
        });
        expect(!bad, `${n} cards at ${width} x ${height}: ${bad}`);
      }
    }
  }],
  ['phone: the windows with a picture always show their buttons', async ({ pg }) => {
    const shows = async (open, sel) => {
      await pg.evaluate(open);
      const ok = await pg.evaluate(sel => { const m = document.querySelector('.modal-box'), b = m.querySelector(sel).getBoundingClientRect(); return !!m.querySelector('.stop-pic svg') && b.height > 0 && b.bottom <= m.getBoundingClientRect().bottom; }, sel);
      await pg.evaluate(() => closeModal());
      return ok;
    };
    expect(await shows(() => showWelcome(), '[data-w="tutorial"]'), 'the welcome');
    await quickMatch(pg);
    for (const [width, height] of [[844, 390], [667, 331]]) {
      await pg.setViewportSize({ width, height });
      expect(await shows(() => showChampion(S.players[0]), '[data-close]'), `the champion's ability at ${width} x ${height}`);
      expect(await shows(() => { S.shard = { health: 7, max: 10 }; showShard(); S.shard = null; }, '[data-close]'), `the big shard at ${width} x ${height}`);
    }
  }],
  ['phone: the Welcome window keeps its buttons and "Skip" in sight on the smallest phone, sideways', async ({ pg }) => {
    await pg.setViewportSize({ width: 568, height: 320 });   // iPhone SE held sideways
    await pg.evaluate(() => showWelcome());
    const r = await pg.evaluate(() => {
      const box = document.querySelector('#modal .modal-box').getBoundingClientRect(), out = {};
      for (const [k, sel] of [['start', '[data-w="tutorial"]'], ['guide', '[data-w="guide"]'], ['skip', '.welcome .link-btn']]) {
        const b = document.querySelector(sel).getBoundingClientRect(), hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
        out[k] = b.top >= box.top && b.bottom <= box.bottom && b.bottom <= innerHeight && !!hit?.closest(sel);
      }
      return out;
    });
    expect(r.start && r.guide && r.skip, 'a Welcome button is not in sight and tappable without scrolling: ' + JSON.stringify(r));
    await pg.click('.welcome .link-btn');
    expect(!(await modalOpen(pg)), 'Skip did not close the Welcome window');
  }],
  ['phone: a character, an area and equipment can be dragged onto the table', async ({ pg }) => {
    await quickMatch(pg);
    const ids = await pg.evaluate(() => {
      const p = S.players[0]; p.mana = p.manaMax = 10; p.hand = ['simple_farmer', 'jungle', 'sword', 'bow'].map(id => Object.assign(cardById(id), { owner: 0 })); render();
      return p.hand.map(c => c.uid);
    });
    const drag = async (uid, x, y) => {
      await pg.waitForTimeout(600);
      const b = await pg.locator(`.hand-card[data-uid="${uid}"]`).boundingBox();
      await pg.mouse.move(b.x + b.width / 2, b.y + 40); await pg.mouse.down(); await pg.mouse.move(x, y, { steps: 6 }); await pg.mouse.up();
    };
    const row = await pg.evaluate(() => { const r = $('#stage').getBoundingClientRect(); return { mid: r.left + L.midX * U.scale, left: r.left + (L.x0 + 30) * U.scale, y: r.top + (L.bottom.chars + 80) * U.scale }; });
    await drag(ids[0], row.mid, row.y);
    await drag(ids[1], row.mid + 90, row.y);
    await drag(ids[2], row.left, row.y);          // the left end of your row: kept in the back row
    await pg.waitForTimeout(500);
    const f = await pg.locator('.field-card[data-side="bottom"]').first().boundingBox();
    await drag(ids[3], f.x + f.width / 2, f.y + f.height / 2);   // onto the character: attached
    const r = await pg.evaluate(() => { const f = S.players[0].field; return { chars: f.chars.map(c => c.id), areas: f.areas.map(c => c.id), equips: f.equips.map(c => c.id), on: f.chars[0]?.equipped.map(c => c.id) }; });
    expect(r.chars.includes('simple_farmer'), 'the character did not land');
    expect(r.areas.includes('jungle'), 'the area did not land');
    expect(r.equips.includes('sword'), 'equipment let go at the left end of the row was not kept in the back row');
    expect(r.on?.includes('bow'), 'equipment let go on a character was not attached');
  }],
  ["phone: damage can be aimed at the other player's panel, and the headstone opens the graveyard", async ({ pg }) => {
    await quickMatch(pg);
    // Simple Wizard: 2 damage to a player or a character
    const before = await pg.evaluate(() => {
      const p = S.players[0], c = Object.assign(cardById('simple_wizard'), { owner: 0 });
      p.mana = p.manaMax = 10; p.hand = [c]; render(); act(() => move('play', c.uid)); render();
      return S.players[1].health;
    });
    expect(await pg.evaluate(() => S.pending?.kind === 'target' && document.querySelector('.si-player.opp').classList.contains('targetable')), "the other player's panel does not glow as a target");
    await pg.tap('.si-player.opp .si-life');
    await pg.waitForTimeout(300);
    expect(await pg.evaluate(() => S.players[1].health) === before - 2, "tapping the other player's panel did not hit them");
    const g = await pg.evaluate(() => { const r = document.querySelector('.si-player.me .si-grave').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y - 6 }; });
    await pg.touchscreen.tap(g.x, g.y);   // a little above it: a thumb-sized area
    expect(await modalOpen(pg), 'tapping the headstone did not open the graveyard');
  }],
  ["phone: an attacker can be dragged onto the other player's panel", async ({ pg }) => {
    await quickMatch(pg);
    const uid = await pg.evaluate(() => {
      const c = Object.assign(cardById('simple_swordsman'), { owner: 0, equipped: [], round: 0 }); S.players[0].field.chars = [c]; S.players[1].field.chars = []; S.round = 5; S.phase = PHASE.BATTLE; render();
      return canAttack(c) ? c.uid : 0;
    });
    expect(uid, 'the test character cannot attack');
    await pg.waitForTimeout(600);
    const mid = q => pg.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, q);
    const a = await mid(`.field-card[data-uid="${uid}"]`), b = await mid('.si-player.opp .si-life');
    await pg.mouse.move(a.x, a.y); await pg.mouse.down(); await pg.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 }); await pg.mouse.move(b.x, b.y, { steps: 4 });
    expect(await pg.evaluate(() => AIM.on && !!AIM.over), 'the aiming arrow does not snap to the panel');
    await pg.mouse.up(); await pg.waitForTimeout(150);
    expect(await pg.evaluate(u => U.plan.some(x => x.uid === u && x.at !== 'shard'), uid), 'letting go on the panel did not add the attack');
  }],
  ['phone: turning the phone redraws the table for the new shape, and back', async ({ pg }) => {
    await quickMatch(pg);
    const at = () => pg.evaluate(() => ({ phone: !!L.phone, fits: $('#stage').getBoundingClientRect().right <= innerWidth + 1, x: document.querySelector('.hand-card').getBoundingClientRect().x }));
    const a = await at(), vp = pg.viewportSize();
    await pg.setViewportSize({ width: vp.height, height: vp.width }); await pg.waitForTimeout(500);
    const b = await at();
    await pg.setViewportSize(vp); await pg.waitForTimeout(900);
    const c = await at();
    expect(a.phone && !b.phone && c.phone, 'the phone table did not come and go with the turn');
    expect(a.fits && b.fits && c.fits, 'the table goes off the screen after a turn');
    expect(Math.abs(a.x - c.x) < 2, 'the hand is not back where it was');
  }],
  ['phone: the Close button in a card window can be hit just above and below its edge (thumb-sized area)', async ({ pg }) => {
    await quickMatch(pg);
    await pg.locator('.hand-card').first().tap();
    await pg.waitForSelector('#modal-content .btn-small[data-close]', { state: 'visible' });
    const miss = await pg.evaluate(() => {
      const el = document.querySelector('#modal-content .btn-small[data-close]');
      el.scrollIntoView({ block: 'center' });   // a long card's window is taller than a phone: a player scrolls down to Close
      const r = el.getBoundingClientRect(), bad = [];
      for (const dy of [-21, 21]) {
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2 + dy);
        if (!hit || !el.contains(hit)) bad.push(dy < 0 ? 'above' : 'below');
      }
      return bad;
    });
    expect(!miss.length, 'a tap just outside Close misses it: ' + miss.join(', '));
    await pg.tap('#modal-content .btn-small[data-close]');
    expect(!(await modalOpen(pg)), 'Close did not close the window');
  }],
  ['phone: Trophies, What\'s new and Settings keep Close / Done in sight on the smallest phone, sideways', async ({ pg }) => {
    await pg.setViewportSize({ width: 568, height: 320 });   // iPhone SE held sideways
    for (const [open, word] of [['#btn-trophies', 'Close'], ['#btn-version', 'Close'], ['#btn-settings', 'Done']]) {
      await pg.click(open); await pg.waitForSelector('#modal:not([hidden]) .detail-actions');
      const r = await pg.evaluate(() => {
        const b = document.querySelector('#modal-content > .detail-actions:last-child .btn').getBoundingClientRect(), box = document.querySelector('#modal .modal-box').getBoundingClientRect();
        const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
        return { top: b.top, bottom: b.bottom, boxTop: box.top, boxBottom: box.bottom, hit: !!hit?.closest('.detail-actions'), h: b.height };
      });
      expect(r.top >= r.boxTop && r.bottom <= r.boxBottom && r.hit && r.h >= 44, `${open}: ${word} is not in sight and tappable without scrolling: ` + JSON.stringify(r));
      await pg.tap('#modal-content > .detail-actions:last-child .btn');
      expect(!(await modalOpen(pg)), `${word} did not close the window opened by ${open}`);
    }
  }],
  ['phone: the save code and deck code windows keep their last button in sight on the smallest phone, sideways', async ({ pg }) => {
    await pg.setViewportSize({ width: 568, height: 320 });   // iPhone SE held sideways
    for (const [open, label] of [['showSaveCode()', 'Back to Settings'], ['showDeckCode(false)', 'Cancel']]) {
      await pg.evaluate(o => { closeModal(); (0, eval)(o); }, open);
      await pg.waitForSelector('#modal:not([hidden]) .detail-actions');
      const r = await pg.evaluate(() => {
        const b = document.querySelector('#modal-content > .detail-actions:last-child .btn:last-child').getBoundingClientRect(), box = document.querySelector('#modal .modal-box').getBoundingClientRect();
        const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
        return { top: b.top, bottom: b.bottom, boxTop: box.top, boxBottom: box.bottom, hit: !!hit?.closest('.detail-actions'), h: b.height };
      });
      expect(r.top >= r.boxTop && r.bottom <= r.boxBottom && r.hit && r.h >= 44, `${open}: ${label} is not in sight and tappable without scrolling: ` + JSON.stringify(r));
    }
  }],
];

(async () => {
  const browser = await chromium.launch();
  let failed = 0, ran = 0;
  for (const [list, opts] of [[TESTS, DESK], [PHONE_TESTS, PHONE]]) {
    for (const [name, run] of list) {
      if (only && !name.includes(only)) continue;
      ran++;
      const t = await open(browser, opts);
      try {
        await run(t);
        if (t.errors.length) throw new Error('page errors: ' + t.errors.join(' | '));
        console.log('PASS  ' + name);
      } catch (e) {
        failed++;
        console.log('FAIL  ' + name + '\n      ' + String(e.message).split('\n').slice(0, process.env.SCREEN_DEBUG ? 12 : 1).join('\n      '));
      }
      await t.ctx.close();
    }
  }
  await browser.close();
  console.log(failed ? `\n${failed} OF ${ran} SCREEN TESTS FAILED` : `\nALL SCREEN TESTS PASSED (${ran})`);
  process.exit(failed ? 1 : 0);
})();
