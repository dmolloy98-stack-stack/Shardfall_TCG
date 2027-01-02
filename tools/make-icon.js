// Turns the app's icon (APP_ICON in js/art-menu.js, a drawing in the game's own recipe language) into the
// pictures phones and browsers ask for, in assets/icons/, and draws assets/share.jpg, the picture that shows
// with the game's link in a text message or a post (1200 x 630, the size those apps ask for; the og: lines
// in index.html name it). Run it again after changing the icon or a champion's figure:
//   node tools/make-icon.js          (needs Playwright, like tools/browser-check.js)
const fs = require('fs'), path = require('path'), vm = require('vm');
const { chromium } = require('playwright');
const root = path.join(__dirname, '..'), out = path.join(root, 'assets/icons');
const code = ['art-kit', 'art-menu'].map(f => fs.readFileSync(path.join(root, `js/${f}.js`), 'utf8')).join('\n');
const svg = vm.runInNewContext(code.replace(/^const (DOOR_ART|STOP_ART|TROPHY_ART) = \{[\s\S]*?^\};/gm, 'const $1 = {};').replace(/^const artLaurel = `[\s\S]*?`;$/m, '') + ';drawArt(APP_ICON, 120, 120, { pen: 1, dusk: 0 })');
(async () => {
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'icon.svg'), svg);
  const browser = await chromium.launch(), page = await browser.newPage();
  for (const size of [180, 192, 512]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
    await page.screenshot({ path: path.join(out, `icon-${size}.png`) });
  }
  // the shared-link picture: the first six champions (owner, 2 Jan 2027) in their winning poses, in front of the game's own title
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 } });
  await require('./serve')(ctx);
  const game = await ctx.newPage();
  await game.goto('http://game.local/index.html#menu');
  await game.waitForFunction(() => typeof figureHTML === 'function' && DATA?.cardsById);
  await game.evaluate(async () => {
    const who = [['soul_shepard', 14, 272, 60], ['the_man_ape', 190, 318, 26], ['the_simplistic', 398, 350, 8], ['ip_man', 614, 308, 26], ['boss_level', 776, 300, 40], ['cairn', 944, 304, 22]];
    const sky = drawArt(`# #2b2f86\n${artBurst(600, 330, 15, '#3a3fa3', 900)}\nf #6f5bd0 o 600 330 250\nf #9a80ee o 600 330 205\nf #1b2454 M0 452Q300 400 600 436T1200 440V630H0Z\nf #141a45 M0 530Q300 490 620 520T1200 510V630H0Z`, 1200, 630);
    const line = document.querySelector('.menu-title p').textContent.trim();   // the menu's own tagline
    document.body.innerHTML = `<div class="share"><div class="sky">${sky}</div>${who.map(([id, x, w, up]) => `<div style="position:absolute;left:${x}px;bottom:${up}px;width:${w * 0.86}px;height:${w * 1.02}px">${figureHTML(id, 'win')}</div>`).join('')}<h1>Shardfall</h1><p>${line}</p></div>`;
    const css = document.createElement('style');
    css.textContent = `html, body { overflow: hidden; margin: 0; } .share { position: relative; width: 1200px; height: 630px; overflow: hidden; } .sky, .sky svg { position: absolute; inset: 0; width: 100%; height: 100%; }
      .share h1 { position: absolute; top: 18px; left: 0; right: 0; margin: 0; text-align: center; font: 400 142px/1 var(--font-display); color: #ffd45c; text-shadow: var(--ink-title); }
      .share p { position: absolute; top: 168px; left: 0; right: 0; margin: 0; text-align: center; font: 800 31px/1 var(--font-body); color: #fff; text-shadow: var(--ink-num); } .share * { animation: none !important; }`;
    document.head.append(css);
    await document.fonts.ready;
  });
  await game.waitForTimeout(400);
  await game.screenshot({ path: path.join(root, 'assets/share.jpg'), type: 'jpeg', quality: 88 });
  await browser.close();
  console.log('Wrote assets/icons: icon.svg, icon-180.png, icon-192.png, icon-512.png; and assets/share.jpg');
})();
