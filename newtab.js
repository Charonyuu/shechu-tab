const $ = (id) => document.getElementById(id);
const W = ['日', '一', '二', '三', '四', '五', '六'];
const CITIES = ['臺北市', '新北市', '基隆市', '桃園市', '新竹市', '新竹縣', '苗栗縣', '臺中市', '彰化縣', '南投縣', '雲林縣', '嘉義市', '嘉義縣', '臺南市', '高雄市', '屏東縣', '宜蘭縣', '花蓮縣', '臺東縣', '澎湖縣', '金門縣', '連江縣'];
const money = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pad = (n) => String(n).padStart(2, '0');
const hms = (s) => { s = Math.floor(s); return Math.floor(s / 3600) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60); };
const md = (d) => `${d.getMonth() + 1}/${d.getDate()}`;
const mdw = (d) => `${d.getMonth() + 1} 月 ${d.getDate()} 日（${W[d.getDay()]}）`;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

let cfg, cal, poopStart = null, lunchIdx = 0, tick = 0;

function rate(now) { return cfg.salary > 0 ? Calc.ratePerSecond(cfg, cal, now) : 0; }

function renderTick() {
  const now = new Date();
  const phase = Calc.dayPhase(cfg, cal, now);
  const r = rate(now);
  const earned = r * Calc.workedSeconds(cfg, cal, now);
  $('earned').textContent = money(earned);
  $('pill').textContent = 'NT$ ' + money(earned);
  [...$('dots').children].forEach((d, i) => d.classList.toggle('on', phase === 'work' && i === tick % 12));
  tick++;

  $('label').textContent = phase === 'off' ? '今天放假，跳表休息' : phase === 'before' ? '還沒上班，今天目前賺了' : phase === 'after' ? '今天總共賺了' : '今天已經賺了';
  const stats = $('stats');
  stats.replaceChildren();
  const add = (pre, val) => { if (stats.children.length) stats.append(el('span', 'sep', '|')); const s = el('span', null, pre); if (val) s.append(el('b', null, val)); stats.append(s); };
  if (!cfg.salary) add('到右上角「設定」填月薪，就開始跳表');
  else {
    add('每秒 ', 'NT$ ' + r.toFixed(4));
    const w = Calc.workedSeconds(cfg, cal, now);
    if (phase === 'work' || phase === 'lunch') {
      add('已上班 ', `${Math.floor(w / 3600)} 小時 ${Math.floor(w % 3600 / 60)} 分`);
      if (phase === 'lunch') add('午休中，跳表暫停');
      add('距離下班 ', hms(Calc.secondsUntilOff(cfg, now)));
    } else if (phase === 'before') add(`${cfg.start} 開始跳表`);
    else if (phase === 'after') add('收工了，辛苦了');
  }

  // 帶薪上廁所：開始時間存在 storage，popup 和其他分頁共用
  $('poop-start').hidden = poopStart != null;
  $('poop').hidden = poopStart == null;
  if (poopStart != null) {
    const s = Math.max(0, (now - poopStart) / 1000);
    const pe = r * s;
    $('poop-time').textContent = pad(Math.floor(s / 60)) + ':' + pad(Math.floor(s % 60));
    $('poop-earned').textContent = 'NT$ ' + money(pe);
    $('poop-thing').textContent = pe < 30 ? '半杯紅茶' : pe < 60 ? '一杯珍奶' : pe < 100 ? '一個便當' : '一份雞排加珍奶';
  }

  // 下班倒數
  const total = (new Date(`2000-01-01T${cfg.end}`) - new Date(`2000-01-01T${cfg.start}`)) / 1000;
  const left = Calc.secondsUntilOff(cfg, now);
  $('off-k').textContent = phase === 'off' ? '今天放假' : phase === 'after' ? '已經下班' : '距離下班';
  $('off-left').textContent = phase === 'off' ? '--' : hms(phase === 'before' ? total : left);
  $('off-bar').style.width = phase === 'off' || phase === 'before' ? '0' : Math.min(100, 100 - left / total * 100) + '%';
  $('off-start').textContent = cfg.start + ' 上班';
  $('off-end').textContent = cfg.end + ' 下班';
}

function planName(names) {
  let n = names.map((x) => (['小年夜', '農曆除夕'].includes(x) ? '春節' : x.split('/')[0]));
  n = [...new Set(n)];
  if (n.includes('開國紀念日') && n.includes('行憲紀念日')) return '跨年連假';
  return n.join('・');
}

function renderDays() {
  const now = new Date();
  $('date').textContent = `${now.getMonth() + 1} 月 ${now.getDate()} 日 週${W[now.getDay()]}`;

  const pay = Calc.nextPayday(cfg.payday, cal, now);
  $('pay-days').textContent = pay ? pay.days : '--';
  $('pay-date').textContent = pay ? (pay.days === 0 ? '今天入帳' : mdw(pay.date) + '入帳') : '';
  const ticks = $('pay-ticks');
  ticks.replaceChildren(...Array.from({ length: 30 }, (_, i) => el('i', i < 30 - Math.min(30, pay ? pay.days : 30) ? 'on' : '')));

  const lw = Calc.nextLongWeekend(cal, now);
  $('lw-days').textContent = lw ? lw.days : '--';
  $('lw-name').textContent = lw ? `${planName(lw.names)}・連休 ${lw.len} 天` : '還沒有明年的行事曆';
  $('lw-range').textContent = lw ? `${mdw(lw.start)} – ${mdw(lw.end)}` : '';

  const plans = Calc.leaveSuggestions(cal, now).slice(0, 3);
  const box = $('plans');
  box.replaceChildren();
  if (!plans.length) box.append(el('div', 'empty', '接下來一年找不到划算的請假方案。'));
  for (const p of plans) {
    const row = el('div', 'plan');
    const a = el('div');
    a.append(el('div', 'pname', planName(p.names)));
    const ratio = el('div', 'ratio');
    ratio.append(el('span', null, '請'), el('b', 'mono', String(p.leave)), el('span', null, '休'), el('b', 'mono', String(p.len)), el('span', null, '天'));
    a.append(ratio);
    const b = el('div');
    const cells = el('div', 'cells');
    for (let d = new Date(p.start); d <= p.end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
      const e = cal[Calc.ymd(d)] || {};
      const c = el('div', !Calc.isOff(cal, d) ? 'L' : e.name ? 'H' : '');
      c.append(el('b', 'num', md(d)), el('span', null, W[d.getDay()]));
      cells.append(c);
    }
    const leaveText = p.leaveDays.map(md).join('、');
    b.append(cells, el('div', 'detail', `${md(p.start)}（${W[p.start.getDay()]}）– ${md(p.end)}（${W[p.end.getDay()]}）　請 ${leaveText}`));
    const btn = el('button', 'btn-line', '複製請假日期');
    btn.type = 'button';
    btn.onclick = async () => {
      await navigator.clipboard.writeText(`想請 ${p.leaveDays.map((d) => `${md(d)}（${W[d.getDay()]}）`).join('、')} 特休，共 ${p.leave} 天`);
      btn.textContent = '已複製';
      setTimeout(() => (btn.textContent = '複製請假日期'), 1500);
    };
    row.append(a, b, btn);
    box.append(row);
  }
  renderLunch();
}

function renderLunch() {
  const list = cfg.lunch.length ? cfg.lunch : ['先到設定加午餐清單'];
  lunchIdx %= list.length;
  $('lunch-pick').textContent = list[lunchIdx];
  $('chips').replaceChildren(...list.map((n, i) => el('span', i === lunchIdx ? 'on' : '', n)));
}

let wheelDeg = 0;
$('draw').onclick = () => {
  if (cfg.lunch.length > 1) {
    let n;
    do n = Math.floor(Math.random() * cfg.lunch.length); while (n === lunchIdx);
    lunchIdx = n;
  }
  wheelDeg += 720 + Math.floor(Math.random() * 360);
  $('wheel').style.transform = `rotate(${wheelDeg}deg)`;
  renderLunch();
};

async function renderTyphoon(force) {
  const t = await loadTyphoon(force);
  const hit = t.items.find((x) => x.city.includes(cfg.city) && x.info.includes('停止'));
  $('typhoon').hidden = !hit;
  if (hit) {
    $('typhoon-title').textContent = `${hit.city}　${hit.info}`;
    $('typhoon-sub').textContent = `人事行政總處 ${t.updated ? t.updated.split(' ')[1].slice(0, 5) + ' ' : ''}更新・每 10 分鐘自動檢查一次`;
  }
}

// 設定抽屜
function openSettings() {
  $('f-salary').value = cfg.salary ? cfg.salary.toLocaleString('en-US') : '';
  $('f-start').value = cfg.start; $('f-end').value = cfg.end;
  $('f-ls').value = cfg.lunchStart || ''; $('f-le').value = cfg.lunchEnd || '';
  $('f-pay').value = cfg.payday;
  $('f-city').value = cfg.city;
  $('f-lunch').value = cfg.lunch.join('\n');
  $('backdrop').hidden = $('drawer').hidden = false;
  $('f-salary').focus();
}
function closeSettings() { $('backdrop').hidden = $('drawer').hidden = true; }
$('open-settings').onclick = openSettings;
$('edit-lunch').onclick = () => { openSettings(); $('f-lunch').focus(); };
$('close-settings').onclick = closeSettings;
$('backdrop').onclick = closeSettings;
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('drawer').hidden) closeSettings(); });
$('f-city').replaceChildren(...CITIES.map((c) => { const o = el('option', null, c); o.value = c; return o; }));
$('form').onsubmit = async (e) => {
  e.preventDefault();
  const salary = Number($('f-salary').value.replace(/[^\d.]/g, '')) || 0;
  const next = {
    salary, start: $('f-start').value, end: $('f-end').value,
    lunchStart: $('f-ls').value, lunchEnd: $('f-le').value,
    payday: Math.min(31, Math.max(1, Number($('f-pay').value) || 5)),
    city: $('f-city').value,
    lunch: $('f-lunch').value.split('\n').map((s) => s.trim()).filter(Boolean)
  };
  if (next.end <= next.start) { $('f-end').setCustomValidity('下班要比上班晚'); $('f-end').reportValidity(); return; }
  $('f-end').setCustomValidity('');
  await chrome.storage.local.set({ cfg: next });
  closeSettings();
};
$('f-end').oninput = () => $('f-end').setCustomValidity('');

$('poop-start').onclick = () => chrome.storage.local.set({ poopStart: Date.now() });
$('poop-stop').onclick = () => chrome.storage.local.remove('poopStart');

const header = $('top');
addEventListener('scroll', () => header.classList.toggle('stuck', scrollY > innerHeight * 0.6), { passive: true });

chrome.storage.onChanged.addListener((ch) => {
  if (ch.cfg) { cfg = { ...cfg, ...ch.cfg.newValue }; renderDays(); renderTick(); renderTyphoon(); }
  if (ch.poopStart) { poopStart = ch.poopStart.newValue ?? null; renderTick(); }
});

(async () => {
  $('dots').replaceChildren(...Array.from({ length: 12 }, () => el('i')));
  [cfg, cal] = await Promise.all([loadCfg(), loadCal()]);
  ({ poopStart = null } = await chrome.storage.local.get('poopStart'));
  const now = new Date();
  lunchIdx = Math.floor(now / 86400000) % Math.max(1, cfg.lunch.length); // 同一天打開都是同一個，按了才換
  renderDays();
  renderTick();
  setInterval(renderTick, 1000);
  setInterval(renderDays, 60 * 1000);
  renderTyphoon();
  setInterval(renderTyphoon, 10 * 60 * 1000);
  if (location.hash === '#settings' || !cfg.salary && location.hash === '#setup') openSettings();
})();
