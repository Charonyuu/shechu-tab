// 設定、行事曆、颱風假資料的讀取。全部只存在 chrome.storage.local。
const DEFAULT_CFG = {
  salary: 0, start: '09:00', end: '18:00', lunchStart: '12:00', lunchEnd: '13:00',
  payday: 5, city: '臺北市', lunch: ['滷肉飯', '牛肉麵', '自助餐', '水餃', '便利商店', '咖哩飯', '越南河粉', '健康餐盒']
};
const BUNDLED_YEARS = [2026, 2027];
const TYPHOON_URL = 'https://www.dgpa.gov.tw/typh/daily/nds.html';
const TYPHOON_TTL = 10 * 60 * 1000; // 10 分鐘內不重抓，不要每開一個分頁就打一次人事總處

const get = (keys) => chrome.storage.local.get(keys);
const set = (obj) => chrome.storage.local.set(obj);

async function loadCfg() {
  const { cfg } = await get('cfg');
  return { ...DEFAULT_CFG, ...(cfg || {}) };
}

function toMap(list, cal) {
  for (const x of list) cal[x.date] = { off: x.isHoliday, name: x.description };
  return cal;
}

// 內建 2026、2027；之後的年份從 TaiwanCalendar（jsDelivr）抓，抓到就存起來。
async function loadCal() {
  const cal = {};
  for (const y of BUNDLED_YEARS) toMap(await (await fetch(chrome.runtime.getURL(`data/${y}.json`))).json(), cal);
  const { calExtra = {} } = await get('calExtra');
  for (const list of Object.values(calExtra)) toMap(list, cal);
  const y = new Date().getFullYear();
  for (const need of [y, y + 1]) {
    if (BUNDLED_YEARS.includes(need) || calExtra[need]) continue;
    try {
      const r = await fetch(`https://cdn.jsdelivr.net/gh/ruyut/TaiwanCalendar/data/${need}.json`);
      if (!r.ok) continue; // 明年的還沒公告：Calc.isOff 會退回只看週末
      calExtra[need] = await r.json();
      toMap(calExtra[need], cal);
      await set({ calExtra });
    } catch (e) { /* 離線就用現有的 */ }
  }
  return cal;
}

// 回傳 { at, items:[{city,info}] }；抓不到時回傳上次的結果並標 error。
async function loadTyphoon(force) {
  const { typhoon } = await get('typhoon');
  if (!force && typhoon && Date.now() - typhoon.at < TYPHOON_TTL) return typhoon;
  try {
    const html = await (await fetch(TYPHOON_URL, { cache: 'no-store' })).text();
    const items = Calc.parseTyphoon(new DOMParser().parseFromString(html, 'text/html'));
    const m = html.match(/更新時間：\s*([\d/]+\s+[\d:]+)/);
    const fresh = { at: Date.now(), updated: m ? m[1] : '', items };
    await set({ typhoon: fresh });
    return fresh;
  } catch (e) {
    return { ...(typhoon || { at: 0, items: [] }), error: true };
  }
}
