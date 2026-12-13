const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');
const money = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const hms = (s) => { s = Math.floor(s); return Math.floor(s / 3600) + ':' + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60); };
let cfg, cal, poopStart = null;

function render() {
  const now = new Date();
  const phase = Calc.dayPhase(cfg, cal, now);
  const r = cfg.salary > 0 ? Calc.ratePerSecond(cfg, cal, now) : 0;
  $('earned').textContent = money(r * Calc.workedSeconds(cfg, cal, now));
  $('label').textContent = phase === 'off' ? '今天放假' : '今天已經賺了';
  $('rate').textContent = cfg.salary ? '每秒 NT$ ' + r.toFixed(4) : '先到設定填月薪';
  $('off').textContent = phase === 'off' ? '--' : phase === 'after' ? '下班了' : hms(Calc.secondsUntilOff(cfg, now));
  $('poop-start').hidden = poopStart != null;
  $('poop').hidden = poopStart == null;
  if (poopStart != null) {
    const s = Math.max(0, (now - poopStart) / 1000);
    $('poop-time').textContent = pad(Math.floor(s / 60)) + ':' + pad(Math.floor(s % 60));
    $('poop-earned').textContent = 'NT$ ' + money(r * s);
  }
}

$('poop-start').onclick = () => chrome.storage.local.set({ poopStart: Date.now() });
$('poop-stop').onclick = () => chrome.storage.local.remove('poopStart');
$('open-tab').onclick = (e) => { e.preventDefault(); chrome.tabs.create({ url: chrome.runtime.getURL('newtab.html') }); };
$('open-settings').onclick = (e) => { e.preventDefault(); chrome.tabs.create({ url: chrome.runtime.getURL('newtab.html#settings') }); };
chrome.storage.onChanged.addListener((ch) => {
  if (ch.cfg) cfg = { ...cfg, ...ch.cfg.newValue };
  if (ch.poopStart) poopStart = ch.poopStart.newValue ?? null;
  render();
});

(async () => {
  [cfg, cal] = await Promise.all([loadCfg(), loadCal()]);
  ({ poopStart = null } = await chrome.storage.local.get('poopStart'));
  const lw = Calc.nextLongWeekend(cal, new Date());
  $('lw').textContent = lw ? lw.days : '--';
  render();
  setInterval(render, 1000);
})();
