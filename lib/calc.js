// 社畜新分頁的計算：薪水跳表、倒數、請假 CP 值。純函式，瀏覽器和 node 測試共用。
// cal = { 'YYYYMMDD': { off: bool, name: string } }，來源 TaiwanCalendar（人事總處辦公日曆表）。

const DAY = 86400000;

function ymd(d) {
  return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
}

function atTime(d, hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0, 0);
}

// 日曆沒資料（例如明年還沒公告）就當週末放假、平日上班。
function isOff(cal, d) {
  const e = cal[ymd(d)];
  if (e) return e.off;
  const w = d.getDay();
  return w === 0 || w === 6;
}

function workSecondsPerDay(cfg) {
  const s = (atTime(new Date(2000, 0, 1), cfg.end) - atTime(new Date(2000, 0, 1), cfg.start)) / 1000;
  const lunch = cfg.lunchStart && cfg.lunchEnd
    ? (atTime(new Date(2000, 0, 1), cfg.lunchEnd) - atTime(new Date(2000, 0, 1), cfg.lunchStart)) / 1000 : 0;
  return Math.max(0, s - lunch);
}

function workdaysInMonth(cal, d) {
  let n = 0;
  for (let x = new Date(d.getFullYear(), d.getMonth(), 1); x.getMonth() === d.getMonth(); x = new Date(x.getFullYear(), x.getMonth(), x.getDate() + 1)) {
    if (!isOff(cal, x)) n++;
  }
  return n;
}

// 每秒賺多少：月薪 ÷（本月工作天 × 每天實際工時秒數，午休不算）
function ratePerSecond(cfg, cal, now) {
  const secs = workSecondsPerDay(cfg) * workdaysInMonth(cal, now);
  return secs > 0 ? cfg.salary / secs : 0;
}

// 今天已上班秒數（扣午休、只算上下班之間；放假日為 0）
function workedSeconds(cfg, cal, now) {
  if (isOff(cal, now)) return 0;
  const clamp = (a, b) => Math.max(0, Math.min(now, b) - a) / 1000;
  const s = atTime(now, cfg.start), e = atTime(now, cfg.end);
  let w = clamp(s, e);
  if (cfg.lunchStart && cfg.lunchEnd) {
    const ls = Math.max(atTime(now, cfg.lunchStart), s), le = Math.min(atTime(now, cfg.lunchEnd), e);
    if (le > ls) w -= clamp(ls, le);
  }
  return w;
}

function earnedToday(cfg, cal, now) {
  return ratePerSecond(cfg, cal, now) * workedSeconds(cfg, cal, now);
}

// 'before' 還沒上班、'work' 上班中、'lunch' 午休、'after' 下班了、'off' 放假
function dayPhase(cfg, cal, now) {
  if (isOff(cal, now)) return 'off';
  if (now < atTime(now, cfg.start)) return 'before';
  if (now >= atTime(now, cfg.end)) return 'after';
  if (cfg.lunchStart && cfg.lunchEnd && now >= atTime(now, cfg.lunchStart) && now < atTime(now, cfg.lunchEnd)) return 'lunch';
  return 'work';
}

function secondsUntilOff(cfg, now) {
  return Math.max(0, (atTime(now, cfg.end) - now) / 1000);
}

// 發薪日：每月 payday 號，遇到放假提前到前一個工作日（多數公司做法）
function nextPayday(payday, cal, now) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let m = 0; m < 3; m++) {
    const last = new Date(today.getFullYear(), today.getMonth() + m + 1, 0).getDate();
    let d = new Date(today.getFullYear(), today.getMonth() + m, Math.min(payday, last));
    while (isOff(cal, d)) d = new Date(d - DAY);
    if (d >= today) return { date: d, days: Math.round((d - today) / DAY) };
  }
  return null;
}

// 未來 horizon 天的連續放假區段 [{start,end,len,names}]
function offBlocks(cal, now, horizon) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = [];
  for (let i = 0; i < horizon; i++) days.push(new Date(today.getFullYear(), today.getMonth(), today.getDate() + i));
  const blocks = [];
  let cur = null;
  for (const d of days) {
    if (isOff(cal, d)) {
      const name = (cal[ymd(d)] || {}).name || '';
      if (!cur) cur = { start: d, end: d, len: 0, names: [] };
      cur.end = d; cur.len++;
      if (name && name !== '補假' && !cur.names.includes(name)) cur.names.push(name);
    } else if (cur) { blocks.push(cur); cur = null; }
  }
  if (cur) blocks.push(cur);
  return { days, blocks };
}

// 下一個連假：含國定假日、連放 3 天以上
function nextLongWeekend(cal, now) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const b = offBlocks(cal, now, 400).blocks.find((x) => x.len >= 3 && x.names.length);
  return b ? { ...b, days: Math.round((b.start - today) / DAY) } : null;
}

// 請假 CP 值：每個國定假日附近，請 1~maxLeave 天最多能連休幾天
function leaveSuggestions(cal, now, maxLeave = 4, horizon = 365) {
  const { days } = offBlocks(cal, now, horizon);
  const off = days.map((d) => isOff(cal, d));
  const named = days.map((d) => { const e = cal[ymd(d)]; return e && e.off && e.name && e.name !== '補假' ? e.name : ''; });
  const best = new Map(); // 假日名稱 → 最佳方案
  for (let s = 0; s < days.length; s++) {
    if (!off[s] || (s > 0 && off[s - 1])) continue; // 從一段假期的第一天開始
    let leave = 0;
    for (let e = s; e < days.length; e++) {
      if (!off[e]) { leave++; if (leave > maxLeave) break; continue; }
      if (leave === 0 || (e + 1 < days.length && off[e + 1])) continue; // 只看請了假、且結束在假期最後一天的窗
      const len = e - s + 1;
      const names = [...new Set(named.slice(s, e + 1).filter(Boolean))];
      if (!names.length || len < leave + 4) continue;
      const leaveDays = days.slice(s, e + 1).filter((_, i) => !off[s + i]);
      const plan = { start: days[s], end: days[e], len, leave, ratio: len / leave, names, leaveDays };
      const key = names[0];
      const prev = best.get(key);
      if (!prev || plan.ratio > prev.ratio || (plan.ratio === prev.ratio && plan.len > prev.len)) best.set(key, plan);
    }
  }
  return [...best.values()].sort((a, b) => a.start - b.start);
}

// 人事總處停班停課頁：回傳 [{city, info}]，無公告回傳 []。doc 是 DOMParser 解析後的 document。
function parseTyphoon(doc) {
  const out = [];
  for (const td of doc.querySelectorAll('td[headers="city_Name"]')) {
    const text = td.textContent.trim();
    if (text.includes('無停班停課訊息')) return [];
    const info = td.nextElementSibling ? td.nextElementSibling.textContent.trim() : '';
    if (text && info) out.push({ city: text, info });
  }
  return out;
}

const Calc = { ymd, isOff, ratePerSecond, workedSeconds, earnedToday, dayPhase, secondsUntilOff, nextPayday, nextLongWeekend, leaveSuggestions, parseTyphoon, workdaysInMonth };
if (typeof module !== 'undefined') module.exports = Calc;
else globalThis.Calc = Calc;
