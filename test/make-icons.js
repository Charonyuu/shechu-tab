// node test/make-icons.js：把 logo SVG 輸出成 icons/*.png
const { chromium } = require(process.env.HOME + '/ig-get/node_modules/playwright-core');
const fs = require('fs');
const CFT = fs.readdirSync(process.env.HOME + '/Library/Caches/ms-playwright').filter((d) => /^chromium-\d+$/.test(d)).sort().pop();
const EXE = `${process.env.HOME}/Library/Caches/ms-playwright/${CFT}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const svg = (s) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="2 2 24 24"><rect x="3" y="8" width="22" height="14" rx="3" fill="#121212"/><rect x="9" y="4" width="10" height="5" rx="1.5" fill="#FFC93C" stroke="#121212" stroke-width="1.5"/><rect x="6" y="12" width="16" height="6" rx="1" fill="#FFC93C"/></svg>`;
(async () => {
  const b = await chromium.launch({ executablePath: EXE });
  const p = await b.newPage();
  for (const s of [16, 32, 48, 128]) {
    await p.setViewportSize({ width: s, height: s });
    await p.setContent(`<body style="margin:0;background:transparent">${svg(s)}</body>`);
    await p.screenshot({ path: `icons/${s}.png`, omitBackground: true });
  }
  await b.close();
})();
