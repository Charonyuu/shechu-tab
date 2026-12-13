// node test/calc.test.js
const assert = require('node:assert');
const C = require('../lib/calc.js');
const cal = {};
for (const y of [2026, 2027]) for (const x of require(`../data/${y}.json`)) cal[x.date] = { off: x.isHoliday, name: x.description };
const cfg = { salary: 52000, start: '09:00', end: '18:00', lunchStart: '12:00', lunchEnd: '13:00' };
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} != ${b}`);

assert.strictEqual(C.workdaysInMonth(cal, new Date(2026, 11, 1)), 22); // 12 月 23 個平日扣掉 12/25 行憲紀念日
const rate = 52000 / (22 * 8 * 3600);
close(C.ratePerSecond(cfg, cal, new Date(2026, 11, 11)), rate);
close(C.earnedToday(cfg, cal, new Date(2026, 11, 11, 13, 30)), rate * 3.5 * 3600); // 午休那一小時不算
close(C.earnedToday(cfg, cal, new Date(2026, 11, 11, 12, 30)), rate * 3 * 3600);
assert.strictEqual(C.earnedToday(cfg, cal, new Date(2026, 11, 11, 8, 0)), 0);
close(C.earnedToday(cfg, cal, new Date(2026, 11, 11, 19, 0)), 52000 / 22); // 下班後＝一整天日薪
assert.strictEqual(C.earnedToday(cfg, cal, new Date(2026, 11, 25, 15, 0)), 0); // 國定假日
assert.strictEqual(C.dayPhase(cfg, cal, new Date(2026, 11, 25, 15, 0)), 'off');
assert.strictEqual(C.dayPhase(cfg, cal, new Date(2026, 11, 11, 12, 10)), 'lunch');
assert.strictEqual(C.secondsUntilOff(cfg, new Date(2026, 11, 11, 15, 12)), 2 * 3600 + 48 * 60);

let p = C.nextPayday(5, cal, new Date(2026, 11, 11));
assert.strictEqual(C.ymd(p.date), '20270105'); assert.strictEqual(p.days, 25);
p = C.nextPayday(5, cal, new Date(2027, 5, 1)); // 2027/6/5 是週六，提前到週五
assert.strictEqual(C.ymd(p.date), '20270604');
p = C.nextPayday(31, cal, new Date(2027, 1, 1)); // 2 月沒有 31 號，用月底（2/28 週日→2/26 週五）
assert.strictEqual(C.ymd(p.date), '20270226');

const lw = C.nextLongWeekend(cal, new Date(2026, 11, 11));
assert.strictEqual(C.ymd(lw.start), '20261225'); assert.strictEqual(lw.len, 3); assert.strictEqual(lw.days, 14);

const plans = C.leaveSuggestions(cal, new Date(2026, 11, 11));
const cny = plans.find((x) => x.names.includes('春節'));
assert.strictEqual(cny.leave, 2); assert.strictEqual(cny.len, 11);
assert.deepStrictEqual(cny.leaveDays.map(C.ymd), ['20270211', '20270212']);
const xmas = plans[0];
assert.deepStrictEqual([C.ymd(xmas.start), C.ymd(xmas.end), xmas.leave, xmas.len], ['20261225', '20270103', 4, 10]);
console.log('calc ok');
