'use strict';

const waterHours = [8, 10, 12, 14, 16, 18, 20, 22];
const waterTime = h => (h % 12 || 12) + (h >= 12 && h < 24 ? ' PM' : ' AM');
const waterEl = id => document.getElementById('water-' + id);
const waterDate = waterEl('date');
const waterAlert = waterEl('alert');
let waterQuarter, waterDay;

// Infer expired periods even when the browser was closed. A reset excludes
// earlier periods unless the user explicitly enters an outcome for one.
function waterPeriod(log, day, hour, now) {
  const key = day + '/' + hour;
  const today = localDateString(now);
  const elapsed = day < today || (day === today && now.getHours() >= hour + 2);
  const future = day > today || (day === today && now.getHours() < hour);
  const entry = log.entries[key];
  const tracked = day > log.start || (day === log.start && hour >= log.first);
  const result = ['drank', 'missed'].includes(entry?.result) ? entry.result :
    elapsed && tracked ? 'missed' : '';
  return {key, result, processed: !!result && entry?.processed === true, future, current: !elapsed && !future};
}

function saveWater(change) {
  const previous = state.water;
  try {
    state.water = structuredClone(previous);
    change(state.water);
    saveState();
  } catch {
    state.water = previous;
    alert('Hydration could not be saved. Check browser storage and try again.');
  }
  refreshWater(true);
}

function setWater(period, result, processed = false) {
  saveWater(log => {
    log.entries[period.key] = {result, processed};
  });
}

function refreshWater(force = false) {
  const now = new Date();
  const today = localDateString(now);
  const quarter = Math.floor(now.getTime() / 900000);
  if (force !== true && waterQuarter === quarter && waterDay === today) return;
  waterQuarter = quarter;
  if (!state.water || typeof state.water.start !== 'string' ||
      !state.water.entries || typeof state.water.entries !== 'object' || Array.isArray(state.water.entries)) {
    state.water = {start: today, first: 8, entries: {}};
    try { saveState(); } catch { alert('Hydration history cannot be saved on this device.'); }
  }
  const log = state.water;
  if (!waterDate.value || waterDate.value === waterDay || waterDate.value > today || waterDate.value < log.start) {
    waterDate.value = today;
  }
  waterDay = today;
  waterDate.min = log.start;
  waterDate.max = today;
  const day = waterDate.value;
  const periods = waterHours.map(hour => waterPeriod(log, day, hour, now));
  const drank = periods.filter(p => p.result === 'drank').length;
  const missed = periods.filter(p => p.result === 'missed').length;
  const pending = periods.filter(p => p.result && !p.processed).length;
  waterEl('count').textContent = drank + ' drank · ' + missed + ' missed · ' + pending + ' to process';
  const list = waterEl('list');
  list.replaceChildren();
  periods.forEach((p, i) => {
    const hour = waterTime(waterHours[i]);
    const row = document.createElement('div');
    row.className = 'water-row' + (p.current ? ' current' : '');
    const status = p.result === 'drank' ? 'Drank' : p.result ? 'Missed' :
      p.future ? 'Upcoming' : p.current ? 'Due now' : 'Cleared';
    row.innerHTML = `<span>${hour}<small>${status}</small></span>
      <button aria-label="${hour} drank" aria-pressed="${p.result === 'drank'}">💧</button>
      <button class="missed" aria-label="${hour} missed" aria-pressed="${p.result === 'missed'}">❌</button>
      <label><input type="checkbox" aria-label="${hour} processed">Processed</label>`;
    row.querySelectorAll('button').forEach((button, index) => {
      button.disabled = p.future;
      const choice = index ? 'missed' : 'drank';
      button.onclick = () => {
        if (choice !== p.result) setWater(p, choice);
      };
    });
    const check = row.querySelector('input');
    check.checked = p.processed;
    check.disabled = !p.result || p.future;
    check.onchange = () => setWater(p, p.result, check.checked);
    list.append(row);
  });

  waterAlert.replaceChildren();
  waterAlert.hidden = true;
  const hour = now.getHours() - now.getHours() % 2;
  if (hour < 8) return;
  const active = waterPeriod(log, today, hour, now);
  const review = now.getHours() === 23 && log.review !== today;
  const due = !active.result && log.snooze !== quarter;
  if (!due && !review) return;
  waterAlert.hidden = false;
  const final = now.getHours() === hour + 1 && now.getMinutes() >= 45;
  const title = document.createElement('strong');
  title.textContent = due ? (final ? 'Final water reminder' : 'Time for water') +
    ' · ' + waterTime(hour) + ' – ' + waterTime(hour + 2) : '11 PM · Review hydration in Skillcraft';
  waterAlert.append(title);
  function action(text, handler) {
    const button = document.createElement('button');
    button.textContent = text;
    button.onclick = handler;
    waterAlert.append(button);
  }
  if (due) {
    action('💧 Drank', () => setWater(active, 'drank'));
    action('❌ Missed', () => setWater(active, 'missed'));
    if (!final) action('Snooze', () => saveWater(data => { data.snooze = quarter; }));
  }
  if (review) action('11 PM review', () => {
    waterDate.value = today;
    saveWater(data => { data.review = today; });
    showScreen('water');
    document.getElementById('screen-container').scrollTop = 0;
  });
}

waterDate.onchange = () => refreshWater(true);
waterEl('today').onclick = () => { waterDate.value = localDateString(); refreshWater(true); };
waterEl('reset').onclick = () => {
  if (!confirm('Clear all hydration dates and processed marks? This cannot be undone.')) return;
  const now = new Date();
  saveWater(() => {
    state.water = {start: localDateString(now), first: Math.max(8, now.getHours() - now.getHours() % 2), entries: {}};
  });
};

function waterCalendar(now) {
  const stamp = now.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const day = localDateString(now).replaceAll('-', '');
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Skillcraft//Field Companion//EN'];
  for (const hour of [...waterHours, 23]) {
    const name = hour === 23 ? 'Review water log in Skillcraft' : 'Drink water and open Field Companion';
    lines.push('BEGIN:VEVENT', 'UID:water-' + hour + '@field-companion.local', 'DTSTAMP:' + stamp,
      'DTSTART:' + day + 'T' + String(hour).padStart(2,'0') + '0000', 'DURATION:PT5M',
      'RRULE:FREQ=DAILY', 'TRANSP:TRANSPARENT', 'SUMMARY:' + name, 'BEGIN:VALARM',
      'TRIGGER:PT0S', 'ACTION:DISPLAY', 'DESCRIPTION:' + name, 'END:VALARM', 'END:VEVENT');
  }
  return [...lines, 'END:VCALENDAR', ''].join('\r\n');
}
waterEl('calendar').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([waterCalendar(new Date())], {type:'text/calendar'}));
  link.download = 'hydration.ics';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
};
window.addEventListener('storage', e => { if (e.key === STORAGE_KEY) refreshWater(true); });
window.addEventListener('pageshow', () => refreshWater(true));
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshWater(true); });
setInterval(refreshWater, 5000);
refreshWater(true);
