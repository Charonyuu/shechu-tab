// node test/store-shots.js [輸出資料夾]：商店截圖 1280x800 五張 + 小型宣傳圖 440x280，用真的擴充畫面。
const path = require('path');
const fs = require('fs');
const { chromium } = require(process.env.HOME + '/ig-get/node_modules/playwright-core');
const EXT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, 'shots', 'store'));
const CFT = fs.readdirSync(process.env.HOME + '/Library/Caches/ms-playwright').filter((d) => /^chromium-\d+$/.test(d)).sort().pop();
const EXE = `${process.env.HOME}/Library/Caches/ms-playwright/${CFT}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const FIXED = new Date(2026, 11, 11, 15, 12, 0).getTime();
const TYPHOON = `<table><tbody>
<tr><td headers="city_Name"><font>臺北市</font></td><td headers="StopWorkSchool_Info"><font>明天停止上班、停止上課。</font></td></tr>
</tbody></table><h4>更新時間：2026/12/11 14:50:02</h4>`;
const NONE = '<td headers="city_Name"><h2>無停班停課訊息。</h2></td>';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const ctx = await chromium.launchPersistentContext(fs.mkdtempSync('/tmp/shechu-shots-'), {
    headless: false, executablePath: EXE,
    ignoreDefaultArgs: ['--disable-extensions', '--disable-component-extensions-with-background-pages'],
    viewport: { width: 1280, height: 800 },
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, '--headless=new'],
  });
  let typhoon = NONE;
  await ctx.route('https://www.dgpa.gov.tw/**', (r) => r.fulfill({ contentType: 'text/html', body: typhoon }));
  const extId = [...require('crypto').createHash('sha256').update(EXT).digest('hex').slice(0, 32)].map((c) => 'abcdefghijklmnop'[parseInt(c, 16)]).join('');
  const url = (p) => `chrome-extension://${extId}/${p}`;
  const shot = (page, name) => page.screenshot({ path: path.join(OUT, name) });

  const page = await ctx.newPage();
  await page.clock.install({ time: FIXED });
  await page.goto(url('newtab.html'));
  await page.evaluate(() => chrome.storage.local.set({ cfg: { salary: 52000 } }));
  await page.reload();
  await page.waitForSelector('#plans .plan');
  await page.clock.runFor(1000);
  await shot(page, '1-薪水跳表.png');

  await page.click('#poop-start');
  await page.clock.runFor(192 * 1000);
  await shot(page, '2-帶薪上廁所.png');
  await page.click('#poop-stop');

  await page.evaluate(() => { scrollTo({ top: document.querySelector('section.sec').getBoundingClientRect().top + scrollY - 72, behavior: 'instant' }); });
  await page.waitForTimeout(400);
  await shot(page, '3-倒數與請假CP值.png');

  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.click('#open-settings');
  await page.waitForTimeout(400);
  await shot(page, '4-設定只存在本機.png');
  await page.keyboard.press('Escape');

  typhoon = TYPHOON;
  await page.evaluate(() => chrome.storage.local.remove('typhoon'));
  await page.reload();
  await page.waitForSelector('#typhoon:not([hidden])');
  await page.clock.runFor(1000);
  await shot(page, '5-颱風假公告.png');

  // 小型宣傳圖：圖示 + 名稱 + 跳表數字，字越少越好
  const font = 'file://' + path.join(EXT, 'fonts/JetBrainsMono-latin.woff2');
  const icon = fs.readFileSync(path.join(__dirname, 'icon.svg'), 'utf8').replace(/width="128" height="128"/, 'width="84" height="84"');
  const tile = await ctx.newPage();
  await tile.setViewportSize({ width: 440, height: 280 });
  const html = path.join(fs.mkdtempSync('/tmp/shechu-tile-'), 'tile.html');
  fs.writeFileSync(html, `<meta charset="utf-8"><style>@font-face{font-family:M;src:url(${font})}
    body{margin:0;width:440px;height:280px;background:#F3F4F1;font-family:'Noto Sans TC','PingFang TC',sans-serif;color:#121212;
    display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;
    background-image:linear-gradient(#e6e7e3 1px,transparent 1px),linear-gradient(90deg,#e6e7e3 1px,transparent 1px);background-size:22px 22px}
    .n{font-size:30px;font-weight:700;line-height:1;letter-spacing:2px}
    .m{font:700 34px/1 M,monospace;background:#121212;color:#FFC93C;padding:10px 18px;border-radius:10px}
    .m small{font-size:18px;margin-right:6px}</style>
    ${icon}<div class="n">社畜新分頁</div><div class="m"><small>NT$</small>1,536.36</div>`);
  await tile.goto('file://' + html);
  await tile.evaluate(() => document.fonts.ready);
  await tile.screenshot({ path: path.join(OUT, 'promo-440x280.png') });

  await ctx.close();
  console.log('shots ->', OUT);
})();
