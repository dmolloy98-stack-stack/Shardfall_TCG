// Turns the app's icon (APP_ICON in js/art-menu.js, a drawing in the game's own recipe language) into the
// pictures phones and browsers ask for, in assets/icons/. Run it again after changing the drawing:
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
  await browser.close();
  console.log('Wrote assets/icons: icon.svg, icon-180.png, icon-192.png, icon-512.png');
})();
