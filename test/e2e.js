// node test/e2e.js：用 Playwright 載入 unpacked 擴充，截圖到 test/shots/，promo/ 放宣傳圖。
const path = require('path');
const fs = require('fs');
const { chromium } = require(process.env.HOME + '/ig-get/node_modules/playwright-core');
const assert = require('node:assert');
const EXT = path.resolve(__dirname, '..');
// 正式版 Google Chrome 137 起不吃 --load-extension，用 Playwright 下載的 Chrome for Testing
const CFT = fs.readdirSync(process.env.HOME + '/Library/Caches/ms-playwright').filter((d) => /^chromium-\d+$/.test(d)).sort().pop();
const EXE = `${process.env.HOME}/Library/Caches/ms-playwright/${CFT}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

// 固定時間：2026/12/11（五）15:12，月薪 52000 → 應賺 52000/(22*8h) * 5.2h
const FIXED = new Date(2026, 11, 11, 15, 12, 0).getTime();
const FAKE_TYPHOON = `<table id="Table"><tbody class="Table_Body">
<tr><td headers="city_Name"><font>臺北市</font></td><td headers="StopWorkSchool_Info"><font color="#FF0000">明天停止上班、停止上課。</font></td></tr>
<tr><td headers="city_Name"><font>新北市</font></td><td headers="StopWorkSchool_Info"><font>明天照常上班、照常上課。</font></td></tr>
</tbody></table><h4>更新時間：2026/12/11 14:50:02</h4>`;

(async () => {
  const userDir = fs.mkdtempSync('/tmp/shechu-e2e-');
  const ctx = await chromium.launchPersistentContext(userDir, {
    headless: false,
    executablePath: EXE,
    ignoreDefaultArgs: ['--disable-extensions', '--disable-component-extensions-with-background-pages'],
    viewport: { width: 1440, height: 900 },
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, '--headless=new'],
  });
  const page = await ctx.newPage();
  await page.clock.install({ time: FIXED });
  let typhoonHtml = '<td headers="city_Name"><h2>無停班停課訊息。</h2></td>';
  await ctx.route('https://www.dgpa.gov.tw/**', (r) => r.fulfill({ contentType: 'text/html', body: typhoonHtml }));
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  // unpacked 擴充的 id = 資料夾絕對路徑 sha256 前 32 個 hex，0-f 換成 a-p
  const extId = [...require('crypto').createHash('sha256').update(EXT).digest('hex').slice(0, 32)].map((c) => 'abcdefghijklmnop'[parseInt(c, 16)]).join('');
  const url = (p) => `chrome-extension://${extId}/${p}`;

  // 1. 第一次打開：沒薪水
  await page.goto(url('newtab.html'));
  await page.waitForSelector('#plans .plan');
  assert.match(await page.textContent('#stats'), /設定/);

  // 2. 打開設定填月薪
  await page.click('#open-settings');
  await page.fill('#f-salary', '52,000');
  await page.screenshot({ path: path.join(SHOTS, '3-settings.png') });
  await page.click('#save');
  await page.waitForFunction(() => document.getElementById('drawer').hidden);
  await page.clock.runFor(1000);
  const expected = 52000 / (22 * 8 * 3600) * (5.2 * 3600);
  const shown = Number((await page.textContent('#earned')).replace(/,/g, ''));
  assert.ok(Math.abs(shown - expected) < 0.2, `earned ${shown} vs ${expected}`);
  const off = await page.textContent('#off-left');
  assert.match(off, /^2:4[78]:\d\d$/);
  assert.strictEqual(await page.textContent('#pay-days'), '25');
  assert.strictEqual(await page.textContent('#lw-days'), '14');
  await page.clock.runFor(5000);
  const later = Number((await page.textContent('#earned')).replace(/,/g, ''));
  assert.ok(later > shown, '每秒要往上跳');
  await page.screenshot({ path: path.join(SHOTS, '1-main.png') });

  // 3. 帶薪上廁所
  await page.click('#poop-start');
  await page.clock.runFor(192 * 1000);
  assert.match(await page.textContent('#poop-time'), /^03:1\d$/);
  await page.screenshot({ path: path.join(SHOTS, '1b-poop.png') });
  await page.click('#poop-stop');

  // 4. 往下滑
  await page.evaluate(() => scrollTo(0, innerHeight));
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOTS, '2-expanded.png'), fullPage: false });
  await page.screenshot({ path: path.join(SHOTS, '2-full.png'), fullPage: true });
  const planNames = await page.$$eval('.plan .pname', (l) => l.map((x) => x.textContent));
  assert.deepStrictEqual(planNames.slice(0, 2), ['跨年連假', '春節']);

  // 5. 颱風假公告
  typhoonHtml = FAKE_TYPHOON;
  await chrome_storage_clear_typhoon(page);
  await page.goto(url('newtab.html'));
  await page.waitForSelector('#typhoon:not([hidden])');
  assert.match(await page.textContent('#typhoon-title'), /臺北市.*停止上班/);
  await page.screenshot({ path: path.join(SHOTS, '4-typhoon.png') });
  // 換成新北市（照常上班）就不該出現
  await page.evaluate(() => chrome.storage.local.get('cfg').then(({ cfg }) => chrome.storage.local.set({ cfg: { ...cfg, city: '新北市' } })));
  await page.waitForSelector('#typhoon[hidden]', { state: 'attached' });

  // 6. popup
  const pop = await ctx.newPage();
  await pop.clock.install({ time: FIXED });
  await pop.setViewportSize({ width: 360, height: 560 });
  await pop.goto(url('popup.html'));
  await pop.waitForFunction(() => document.getElementById('rate').textContent.includes('每秒'));
  await pop.screenshot({ path: path.join(SHOTS, '5-popup.png') });

  assert.deepStrictEqual(errors, []);

  // 6. 真的連網：host 權限只有人事總處停班停課頁；TaiwanCalendar 靠 jsDelivr 的 CORS *，不需要權限
  await ctx.unroute('https://www.dgpa.gov.tw/**');
  const net = await page.evaluate(async () => {
    const ok = async (u) => { try { return (await fetch(u, { cache: 'no-store' })).ok; } catch (e) { return false; } };
    return {
      dgpa: await ok('https://www.dgpa.gov.tw/typh/daily/nds.html'),
      cal: await ok('https://cdn.jsdelivr.net/gh/ruyut/TaiwanCalendar/data/2027.json'),
      outside: await ok('https://example.com/'), // 權限外、沒 CORS：應該被擋（Chrome 的 host 權限不看路徑，所以只能測別的網域）
    };
  });
  assert.deepStrictEqual(net, { dgpa: true, cal: true, outside: false });
  console.log('e2e ok', extId);
  await ctx.close();
})().catch((e) => { console.error(e); process.exit(1); });

async function chrome_storage_clear_typhoon(page) {
  await page.evaluate(() => chrome.storage.local.remove('typhoon'));
}
