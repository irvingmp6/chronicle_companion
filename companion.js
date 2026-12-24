/* Independent companion rules. No connection to desktop accounts or saves. */
'use strict';

function randomTicket(size) {
  const value = new Uint32Array(1);
  const limit = Math.floor(4294967296 / size) * size;
  do { crypto.getRandomValues(value); } while (value[0] >= limit);
  return value[0] % size;
}

function drawDeedReward(ticket = randomTicket(100)) {
  for (const outcome of SKILLCRAFT_REFERENCE.rewards) {
    if (ticket < outcome.weight) return outcome.gp;
    ticket -= outcome.weight;
  }
  throw new Error('Invalid reward distribution');
}

function adjustStock(itemId, delta) {
  const item = state.catalog.find(item => item.id === itemId);
  if (!item || !Number.isSafeInteger(delta) || !Number.isSafeInteger(item.quantity + delta) || item.quantity + delta < 0) throw new Error('Choose a valid inventory quantity.');
  if (!delta) return;
  const before = structuredClone(state);
  item.quantity += delta;
  state.journal.unshift({ id: crypto.randomUUID(), type: 'transfer', itemName: item.name,
    message: `${delta > 0 ? 'Remove' : 'Restore'} ${Math.abs(delta)} ${item.name} ${delta > 0 ? 'from' : 'to'} your desktop inventory. Companion stock ${delta > 0 ? 'increased' : 'decreased'} by ${Math.abs(delta)}.`,
    timestamp: new Date().toISOString(), status: 'open' });
  try { saveState(); } catch (error) { state = before; throw error; }
}

function matchesSearch(item, id) {
  const query = document.getElementById(id)?.value.trim().toLowerCase() || '';
  return `${item.name} ${item.category || ''}`.toLowerCase().includes(query);
}

function leisureRemaining(now = Date.now()) {
  const timer = state.leisure;
  if (!timer || !['running', 'paused'].includes(timer.status)) return 0;
  return timer.status === 'running' ? Math.max(0, timer.endAt - now) : timer.remainingMs;
}

function renderLeisure() {
  const timer = state.leisure;
  const remaining = leisureRemaining();
  if (timer?.status === 'running' && remaining === 0) {
    timer.status = 'complete'; timer.remainingMs = 0; timer.endAt = null;
    state.journal.unshift({id: crypto.randomUUID(), type: 'leisure_complete', itemName: 'Leisure complete',
      message: 'Your earned leisure time has finished.', timestamp: new Date().toISOString(), status: 'processed', companionOnly: true});
    saveState();
    feedbackTone('Turn');
  }
  const seconds = Math.ceil(remaining / 1000);
  document.getElementById('leisure-clock').textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  document.getElementById('leisure-status').textContent = {
    running: 'Enjoy your earned time.', paused: 'Leisure paused.', complete: 'Your leisure time is complete.', ended: 'Session ended.',
  }[timer?.status] || 'Turn an Hourglass for ten minutes.';
  const pause = document.getElementById('leisure-pause');
  pause.textContent = timer?.status === 'paused' ? 'Resume' : 'Pause';
  pause.disabled = !['running', 'paused'].includes(timer?.status);
  document.getElementById('leisure-end').disabled = pause.disabled;
}

function changeLeisure(operation) {
  const before = structuredClone(state);
  const timer = state.leisure;
  if (!timer || !['running', 'paused'].includes(timer.status)) return;
  const remaining = leisureRemaining();
  if (!remaining) { renderLeisure(); return; }
  if (operation === 'end') {
    timer.status = 'ended'; timer.remainingMs = 0; timer.endAt = null;
  } else if (timer.status === 'running') {
    timer.remainingMs = remaining; timer.endAt = null; timer.status = 'paused';
  } else {
    timer.endAt = Date.now() + remaining; timer.status = 'running';
  }
  try { saveState(); } catch (error) { state = before; throw error; }
  renderLeisure();
}

function recordDeed({ actionIndex, completedDate, notes = '', confirmed, decline = false }, submissionId) {
  const fingerprint = JSON.stringify([actionIndex, completedDate, notes.trim(), Boolean(confirmed), Boolean(decline)]);
  const existing = state.journal.find(entry => entry.id === submissionId);
  if (existing) {
    if (existing.fingerprint !== fingerprint) throw new Error('This submission was already used for different details.');
    return existing;
  }
  const actions = SKILLCRAFT_REFERENCE.deeds.flatMap(category => category.actions.map(label => ({...category, label})));
  const action = actions[actionIndex];
  if (!action || !confirmed || !/^\d{4}-\d{2}-\d{2}$/.test(completedDate) || completedDate > localDateString()
      || (Number.isNaN(new Date(`${completedDate}T12:00:00`).getTime()) || localDateString(new Date(`${completedDate}T12:00:00`)) !== completedDate)) throw new Error('Choose a completed action and date, and confirm it has not already been rewarded.');
  const award = decline ? 0 : drawDeedReward();
  const entry = { id: submissionId, fingerprint, type: action.section, itemName: action.label, category: action.name,
    completedDate, notes: notes.trim().slice(0, 2000), rewardGp: award, rewardAccepted: !decline, gpChange: award, companionOnly: true,
    message: `${action.name} · ${completedDate}\n${decline ? 'Recorded without gold.' : `+${award} GP · ${goldBalance() + award} GP available`}${notes.trim() ? `\n${notes.trim().slice(0, 2000)}` : ''}`,
    timestamp: new Date().toISOString(), status: 'processed' };
  const before = structuredClone(state);
  state.journal.unshift(entry);
  try { saveState(); } catch (error) { state = before; throw error; }
  return entry;
}

let toneContext;
function feedbackTone(verb) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    toneContext ||= new AudioContext();
    toneContext.resume().catch(() => {});
    const oscillator = toneContext.createOscillator();
    const gain = toneContext.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = { Drink: 440, Eat: 330, Rub: 660, Turn: 520 }[verb] || 392;
    gain.gain.setValueAtTime(0.08, toneContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, toneContext.currentTime + 0.3);
    oscillator.connect(gain); gain.connect(toneContext.destination);
    oscillator.start(); oscillator.stop(toneContext.currentTime + 0.3);
  } catch { /* Visual feedback remains available when audio is blocked. */ }
}

function showUseFeedback(result) {
  const wrap = document.getElementById('result-modal-icon-wrap');
  wrap.replaceChildren();
  wrap.className = `result-icon-wrap feedback-${result.animation || 'none'}`;
  if (result.icon.startsWith('assets/')) wrap.appendChild(makeIcon(result.icon, '✨', 'feedback-item'));
  else wrap.textContent = result.icon;
  if (result.success && navigator.vibrate) navigator.vibrate(35);
}

function initCompanion() {
  const select = document.getElementById('deed-action');
  let index = 0;
  const placeholder = document.createElement('option');
  placeholder.value = ''; placeholder.textContent = 'Choose a deed or chore'; select.appendChild(placeholder);
  for (const category of SKILLCRAFT_REFERENCE.deeds) {
    const group = document.createElement('optgroup');
    group.label = `${category.section === 'chore' ? 'Chores' : 'Deeds'} · ${category.name}`;
    for (const label of category.actions) {
      const option = document.createElement('option'); option.value = index++; option.textContent = label; group.appendChild(option);
    }
    select.appendChild(group);
  }
  const date = document.getElementById('deed-date'); date.value = localDateString(); date.max = date.value;
  let submissionId = crypto.randomUUID();
  document.getElementById('deed-form').addEventListener('submit', event => {
    event.preventDefault();
    try {
      const entry = recordDeed({ actionIndex: select.value === '' ? -1 : Number(select.value), completedDate: date.value,
        notes: document.getElementById('deed-notes').value, confirmed: document.getElementById('deed-unique').checked,
        decline: document.getElementById('deed-decline').checked }, submissionId);
      submissionId = crypto.randomUUID();
      document.getElementById('deed-unique').checked = false;
      document.getElementById('deed-notes').value = '';
      openResultModal('📖', `${entry.itemName}\n${entry.message}`);
      renderWallet(); renderBoard(); renderJournal();
    } catch (error) { alert(error.message); }
  });
  document.getElementById('inventory-search').addEventListener('input', renderBackpack);
  document.getElementById('catalog-search').addEventListener('input', renderCatalog);
  document.getElementById('leisure-pause').addEventListener('click', () => changeLeisure('toggle'));
  document.getElementById('leisure-end').addEventListener('click', () => {
    if (confirm('End this session and discard unused leisure time?')) changeLeisure('end');
  });
  window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY) { state = loadState(); renderLeisure(); showScreen(document.querySelector('.nav-btn.active').dataset.screen); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) renderLeisure(); });
  window.addEventListener('error', event => {
    if (event.error?.name === 'QuotaExceededError' || event.error?.name === 'SecurityError') {
      alert('Changes could not be saved on this device. Free storage or enable site storage, then retry. Export a backup before closing.');
    }
  });
  renderLeisure(); setInterval(renderLeisure, 1000);
  showScreen('backpack');
}
initCompanion();
