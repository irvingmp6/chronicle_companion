/* ═══════════════════════════════════════════════════════════════
   Field Companion – app.js
   Plain vanilla JS, no build tools, no dependencies.
   All state lives in localStorage under the key "fc_state".
═══════════════════════════════════════════════════════════════ */

'use strict';

// ── Storage key ──────────────────────────────────────────────────
const STORAGE_KEY = 'fc_state';

// ── Violation sound path (shared across all items) ───────────────
const VIOLATION_SOUND = '';

// ── Creature encounter definitions (mirrored from skillcraft) ────────
const CREATURE_ENCOUNTERS = [
  {
    key: 'easy',
    name: 'Common Goblin',
    difficulty: 'Easy',
    emoji: '👺',
    victoryMessage: 'You faced the Common Goblin and held your ground. The habit was resisted.',
    defeatMessage: 'The Common Goblin bested you this time. The habit prevailed — but the battle is recorded.',
  },
  {
    key: 'medium',
    name: 'Common Troll',
    difficulty: 'Medium',
    emoji: '👹',
    victoryMessage: 'You stood firm against the Common Troll. The bad habit was defeated.',
    defeatMessage: 'The Common Troll overwhelmed your resolve. The habit won this round — record it and fight on.',
  },
  {
    key: 'hard',
    name: 'Common Dragon',
    difficulty: 'Hard',
    emoji: '🐉',
    victoryMessage: 'Against all odds you slew the Common Dragon. A tremendous act of will.',
    defeatMessage: 'The Common Dragon proved too fierce. The bad habit struck hard — acknowledged and recorded.',
  },
];

const GOLD_COINS_ID = 'gold-coins';

// Names and units match Skillcraft's default Log Activities sections. Book titles
// and any custom activity can also be entered directly.
const FIELD_ACTIVITIES = {
  Workouts: ['Pushups', 'DB Press', 'Bench Press', 'Cable Flys', 'DB Flys', 'DB Curls', 'BB Curls', 'Hammer Curls', 'Standing BB Row', 'Cable Row', 'Reverse Cable Flys', 'Reverse DB Flys', 'Lat Pull Downs', 'Assisted Pull Ups', 'Cable Lateral Raises', 'BB Squat', 'Hip Thrusts', 'Leg Curls', "Farmer's Walks", 'Dead Hangs', 'BB Wrist Curls', 'Reverse BB Wrist Curls', 'Arm Wrestling Curls'],
  Fighting: ['Boxing Heavy Bag', 'Muay Thai Heavy Bag', 'TKD Heavy Bag'],
  Cardio: ['Treadmill Jog'],
  Yoga: ['Yoga'],
  Reading: [],
  Alchemy: ['Protein Shake', 'Creatine Drink', 'Green Tea', 'Black Tea', 'Oolong Tea'],
  Other: [],
};
const FIELD_UNITS = { Workouts: 'sets', Fighting: 'rounds', Cardio: 'miles', Yoga: 'sessions', Reading: 'pages', Alchemy: 'drinks', Other: 'times' };

// ── Default catalog ──────────────────────────────────────────────
// These items are written to localStorage on first launch.
// Item definitions and local art mirror the bundled Skillcraft reference snapshot.
const DEFAULT_CATALOG = SKILLCRAFT_REFERENCE.items.filter(item => item.category === 'consumable');

// Keep old backup inventories from reintroducing equipment or documents.
const EXCLUDED_ITEM_IDS = new Set(SKILLCRAFT_REFERENCE.excludedItems.map(item => item.id));
const EXCLUDED_ITEM_NAMES = new Set(SKILLCRAFT_REFERENCE.excludedItems.map(item => item.name.toLowerCase()));
function isCompanionItem(item) {
  if (!item || typeof item.id !== 'string') return false;
  if (item.id === GOLD_COINS_ID || item.id === 'diamond') return false;
  return !EXCLUDED_ITEM_IDS.has(item.id) && !EXCLUDED_ITEM_NAMES.has((item.name || '').toLowerCase())
    && !item.slot && !['wear', 'equip'].includes((item.useVerb || '').trim().toLowerCase())
    && (!item.category || item.category === 'consumable');
}

// ═══════════════════════════════════════════════════════════════
//  STATE MANAGEMENT
// ═══════════════════════════════════════════════════════════════

function mergeCatalogDefaults(loadedState) {
  const normalized = loadedState && typeof loadedState === 'object' ? loadedState : {};
  const defaults = new Map(DEFAULT_CATALOG.map(item => [item.id, item]));
  const seen = new Set();
  const catalog = Array.isArray(normalized.catalog) ? normalized.catalog : [];
  // Preserve excluded quantities in exports, outside the active inventory.
  const excluded = new Map((Array.isArray(normalized.excludedInventory) ? normalized.excludedInventory : [])
    .filter(item => item && typeof item.id === 'string').map(item => [item.id, item]));
  for (const item of catalog) {
    if (item && typeof item.id === 'string' && !isCompanionItem({ ...item, ...(defaults.get(item.id) || {}) })) excluded.set(item.id, item);
  }
  normalized.excludedInventory = [...excluded.values()];
  normalized.catalog = catalog.filter(item => item && typeof item.id === 'string'
      && isCompanionItem({ ...item, ...(defaults.get(item.id) || {}) }) && !seen.has(item.id) && seen.add(item.id))
    .map(item => ({ ...item, ...(defaults.get(item.id) || {}),
      quantity: Number.isSafeInteger(Number(item.quantity)) && Number(item.quantity) >= 0 ? Number(item.quantity) : 0,
      legacy: !defaults.has(item.id) }));
  for (const item of DEFAULT_CATALOG) {
    if (!seen.has(item.id)) normalized.catalog.push(structuredClone(item));
  }
  normalized.journal = Array.isArray(normalized.journal)
    ? normalized.journal.filter(entry => entry && typeof entry.id === 'string') : [];
  const timer = normalized.leisure;
  normalized.leisure = timer && ['running', 'paused', 'complete', 'ended'].includes(timer.status)
    && Number.isFinite(timer.remainingMs) && timer.remainingMs >= 0
    && (timer.status !== 'running' || Number.isFinite(timer.endAt)) ? timer : null;
  normalized.lastWishAt = Number.isFinite(normalized.lastWishAt) ? normalized.lastWishAt : 0;
  normalized.schemaVersion = 5;
  return normalized;
}

/** Load state from localStorage, or seed with defaults. */
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return mergeCatalogDefaults(JSON.parse(raw));
  } catch {
    // corrupt storage — start fresh
  }
  return mergeCatalogDefaults({});
}

/** Persist state to localStorage. */
function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// Global state object — mutate then call saveState().
let state = loadState();

// ═══════════════════════════════════════════════════════════════
//  AUDIO
// ═══════════════════════════════════════════════════════════════

/** Play a sound file. Silently ignores missing files. */
function playSound(path) {
  if (!path) return;
  try {
    const audio = new Audio(path);
    audio.volume = 0.7;
    audio.play().catch(() => { /* file missing or blocked — ignore */ });
  } catch {
    // Audio not supported — ignore
  }
}

// ═══════════════════════════════════════════════════════════════
//  JOURNAL HELPERS
// ═══════════════════════════════════════════════════════════════

/** Create a new journal entry and prepend to journal array. */
function addJournalEntry(type, itemName, message) {
  const entry = {
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    type,          // item, fight, reward, or activity event
    itemName,
    message,
    status: 'open',  // 'open' | 'processed'
    timestamp: new Date().toISOString(),
  };
  state.journal.unshift(entry);
  saveState();
  return entry;
}

/** Mark a journal entry as processed. */
function processJournalEntry(id) {
  const entry = state.journal.find(e => e.id === id);
  if (entry) { entry.status = 'processed'; saveState(); }
}

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatFieldDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return value || '';
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

// ═══════════════════════════════════════════════════════════════
//  ITEM USE LOGIC
// ═══════════════════════════════════════════════════════════════

/**
 * Core use-item logic.
 * Returns { success: bool, message: string } so the caller can show UI.
 */
function useItem(itemId) {
  const item = state.catalog.find(i => i.id === itemId);
  if (!item) return { success: false, message: 'Item unavailable.', icon: '⚠️' };
  if (!isCompanionItem(item)) {
    return { success: false, message: 'Only consumables are available in this companion.', icon: '🎒' };
  }
  if (item.quantity < 1) {
    return { success: false, message: item.violationMessage, icon: '⚠️' };
  }
  if (item.brew && !confirm('Confirm you consumed this preparation in real life.')) {
    return { success: false, message: 'Preparation kept in inventory.', icon: '🎒' };
  }
  const lamp = ['genie-lamp', 'cracked-genie-lamp'].includes(item.id);
  if (lamp && Date.now() < state.lastWishAt + 7200000) {
    return { success: false, message: 'Your next wish is available two hours after your last wish.', icon: '🪔' };
  }
  const before = structuredClone(state);
  item.quantity -= 1;
  let message = item.successMessage || `${item.useVerb}: ${item.name}.`;
  if (item.id === 'hourglass') {
    const remaining = leisureRemaining();
    const paused = state.leisure?.status === 'paused';
    state.leisure = { status: paused ? 'paused' : 'running', remainingMs: remaining + 600000,
      endAt: paused ? null : Date.now() + remaining + 600000 };
    message = 'Hourglass turned. Ten minutes added to your leisure time.';
  }
  if (lamp) {
    state.lastWishAt = Date.now();
    const heartLost = item.id === 'cracked-genie-lamp' && randomTicket(4) === 0;
    item.feedbackArt = `assets/skillcraft/art/genie/${heartLost ? 'heart-loss-v1' : 'wish-granted-v1'}.png`;
    message = heartLost ? 'The cracked lamp takes one heart. Note this outcome for your desktop record.'
      : 'Smoke rises. Your symbolic wish is granted.';
  }
  const effects = item.effects || {};
  if (effects.health_to_max) message += ' Restores full health.';
  else if (effects.health_restore) message += ` Restores ${effects.health_restore} heart(s).`;
  if (effects.hydration_to_max) message += ' Restores full hydration.';
  else if (effects.hydration_restore) message += ` Restores ${effects.hydration_restore} drop(s).`;
  if (effects.alcoholic) message += ' Skillcraft removes one hydration drop when Survival Mode is active.';
  if (item.brew && item.blessing && item.blessing !== 'No blessings') message += ` Blessing: ${item.blessing}.`;
  state.journal.unshift({ id: crypto.randomUUID(), type: 'item_used', itemName: item.name,
    message, status: 'processed', timestamp: new Date().toISOString(), companionOnly: true });
  try { saveState(); } catch (error) { state = before; throw error; }
  feedbackTone(item.useVerb);
  renderLeisure();
  return { success: true, message, icon: (lamp ? item.feedbackArt : item.icon) || '✨', animation: item.animation || (lamp ? 'rubbing' : 'eating') };
}

// ═══════════════════════════════════════════════════════════════
//  DOM HELPERS
// ═══════════════════════════════════════════════════════════════

/** Safely query a single element — throws a useful error if missing. */
function $(selector) {
  const el = document.querySelector(selector);
  if (!el) throw new Error(`Missing element: ${selector}`);
  return el;
}

/** Show an img if the path loads, otherwise show a fallback emoji. */
function makeIcon(src, fallbackEmoji, cssClass) {
  const img = document.createElement('img');
  img.src = src || '';
  img.alt = '';
  img.className = cssClass;
  img.onerror = () => {
    const span = document.createElement('span');
    span.className = cssClass.replace('icon', 'icon-fallback');
    span.textContent = fallbackEmoji;
    img.replaceWith(span);
  };
  return img;
}

/** Format an ISO timestamp to a readable local string. */
function formatTimestamp(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

// ═══════════════════════════════════════════════════════════════
//  SCREEN NAVIGATION
// ═══════════════════════════════════════════════════════════════

const SCREENS = ['backpack', 'deeds', 'journal', 'water', 'catalog'];

function showScreen(name) {
  SCREENS.forEach(s => {
    document.getElementById(`screen-${s}`).classList.toggle('active', s === name);
  });
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.screen === name);
  });

  renderWallet();
  if (name === 'deeds') renderBoard();
  if (name === 'catalog') renderShop();
  // Re-render the active screen
  if (name === 'backpack') renderBackpack();
  if (name === 'journal')  renderJournal();
  if (name === 'catalog')  renderCatalog();
}

// ═══════════════════════════════════════════════════════════════
//  MODALS
// ═══════════════════════════════════════════════════════════════

// ── Item use modal ───────────────────────────────────────────────
const itemModal    = document.getElementById('item-modal');
const itemModalClose = document.getElementById('item-modal-close');

function openItemModal(item) {
  // Populate icon
  const wrap = itemModal.querySelector('.modal-icon-wrap');
  wrap.innerHTML = '';
  const img = makeIcon(item.icon, '🎒', 'modal-icon');
  wrap.appendChild(img);

  document.getElementById('item-modal-name').textContent = item.name;
  document.getElementById('item-modal-desc').textContent = item.description;
  document.getElementById('item-modal-qty').textContent  = item.quantity;
  document.getElementById('item-modal-use-btn').textContent = item.useVerb || 'Use';
  document.getElementById('item-modal-use-btn').dataset.id = item.id;
  document.getElementById('item-modal-use-btn').disabled = item.quantity < 1 ||
    (item.source === 'skillcraft' && item.category !== 'consumable');

  itemModal.classList.remove('hidden');
}

function closeItemModal() {
  itemModal.classList.add('hidden');
}

itemModalClose.addEventListener('click', closeItemModal);
itemModal.addEventListener('click', e => { if (e.target === itemModal) closeItemModal(); });

document.getElementById('item-modal-use-btn').addEventListener('click', e => {
  const id = e.currentTarget.dataset.id;
  const result = useItem(id);
  closeItemModal();
  openResultModal(result.icon, result.message);
  showUseFeedback(result);
  renderBackpack();  // refresh quantity badges
});

// ── Result modal ─────────────────────────────────────────────────
const resultModal = document.getElementById('result-modal');

function openResultModal(icon, message) {
  document.getElementById('result-modal-icon-wrap').className = 'result-icon-wrap';
  document.getElementById('result-modal-icon-wrap').textContent = icon;
  document.getElementById('result-modal-message').textContent   = message;
  resultModal.classList.remove('hidden');
}

function closeResultModal() {
  resultModal.classList.add('hidden');
}

document.getElementById('result-modal-ok').addEventListener('click', closeResultModal);
resultModal.addEventListener('click', e => { if (e.target === resultModal) closeResultModal(); });

// ── Editor modal ─────────────────────────────────────────────────
const editorModal    = document.getElementById('editor-modal');
const editorForm     = document.getElementById('editor-form');
const editorDeleteBtn = document.getElementById('editor-delete-btn');

let _editingItemId = null;  // null = new item

function openEditorModal(item) {
  _editingItemId = item ? item.id : null;
  document.getElementById('editor-modal-title').textContent = item ? 'Edit Item' : 'New Item';

  document.getElementById('ef-name').value    = item ? item.name          : '';
  document.getElementById('ef-desc').value    = item ? item.description   : '';
  document.getElementById('ef-icon').value    = item ? item.icon          : '';
  document.getElementById('ef-sound').value   = item ? item.sound         : '';
  document.getElementById('ef-verb').value    = item ? item.useVerb       : 'Use';
  document.getElementById('ef-success').value = item ? item.successMessage  : '';
  document.getElementById('ef-violation').value = item ? item.violationMessage : '';
  document.getElementById('ef-qty').value     = item ? item.quantity      : 0;

  const referenceItem = item && (item.source === 'skillcraft' || item.id === GOLD_COINS_ID);
  for (const id of ['ef-name', 'ef-desc', 'ef-icon', 'ef-sound', 'ef-verb', 'ef-success', 'ef-violation']) {
    document.getElementById(id).readOnly = Boolean(referenceItem);
  }
  document.getElementById('editor-modal-title').textContent = referenceItem ? 'Transfer quantity' : (item ? 'Edit Item' : 'New Item');
  editorDeleteBtn.style.display = item && !referenceItem ? 'block' : 'none';

  editorModal.classList.remove('hidden');
}

function closeEditorModal() {
  editorModal.classList.add('hidden');
  _editingItemId = null;
}

document.getElementById('editor-modal-close').addEventListener('click', closeEditorModal);
editorModal.addEventListener('click', e => { if (e.target === editorModal) closeEditorModal(); });

editorForm.addEventListener('submit', e => {
  e.preventDefault();
  const name = document.getElementById('ef-name').value.trim();
  if (!name) return;
  const proposal = { id: _editingItemId || 'custom', name, useVerb: document.getElementById('ef-verb').value };
  if (!isCompanionItem(proposal)) { alert('This companion only carries consumables.'); return; }

  if (_editingItemId) {
    // Update existing
    const item = state.catalog.find(i => i.id === _editingItemId);
    if (item) {
      item.name             = name;
      item.description      = document.getElementById('ef-desc').value.trim();
      item.icon             = document.getElementById('ef-icon').value.trim();
      item.sound            = document.getElementById('ef-sound').value.trim();
      item.useVerb          = document.getElementById('ef-verb').value.trim() || 'Use';
      item.successMessage   = document.getElementById('ef-success').value.trim();
      item.violationMessage = document.getElementById('ef-violation').value.trim();
      adjustStock(item.id, Math.max(0, parseInt(document.getElementById('ef-qty').value, 10) || 0) - item.quantity);
    }
  } else {
    // Create new
    const newItem = {
      id: 'item-' + crypto.randomUUID(),
      name, category: 'consumable',
      description:      document.getElementById('ef-desc').value.trim(),
      icon:             document.getElementById('ef-icon').value.trim(),
      sound:            document.getElementById('ef-sound').value.trim(),
      useVerb:          document.getElementById('ef-verb').value.trim() || 'Use',
      successMessage:   document.getElementById('ef-success').value.trim(),
      violationMessage: document.getElementById('ef-violation').value.trim(),
      quantity: Math.max(0, parseInt(document.getElementById('ef-qty').value, 10) || 0),
    };
    const quantity = newItem.quantity;
    newItem.quantity = 0;
    state.catalog.push(newItem);
    adjustStock(newItem.id, quantity);
  }

  saveState();
  closeEditorModal();
  renderCatalog();
});

editorDeleteBtn.addEventListener('click', () => {
  if (!_editingItemId) return;
  if (state.catalog.find(i => i.id === _editingItemId)?.quantity > 0) { alert('Return or use the remaining stock before deleting this catalog entry.'); return; }
  if (!confirm('Delete this item from the catalog? This cannot be undone.')) return;
  state.catalog = state.catalog.filter(i => i.id !== _editingItemId);
  saveState();
  closeEditorModal();
  renderCatalog();
});

// ═══════════════════════════════════════════════════════════════
//  RENDER: BACKPACK
// ═══════════════════════════════════════════════════════════════

function renderBackpack() {
  const grid = document.getElementById('backpack-grid');
  grid.innerHTML = '';

  const backpackItems = state.catalog.filter(item =>
    isCompanionItem(item) && item.quantity > 0 && matchesSearch(item, 'inventory-search')
  );

  if (!backpackItems.length) grid.textContent = 'Your backpack is empty or no items match. Visit Pipwick’s Pack in Shop.';
  backpackItems.forEach(item => {
    const slot = document.createElement('div');
    slot.className = 'item-slot' + (item.quantity === 0 ? ' depleted' : '');
    slot.setAttribute('role', 'button');
    slot.setAttribute('tabindex', '0');
    slot.setAttribute('aria-label', `${item.name}, quantity ${item.quantity}`);
    slot.dataset.id = item.id;

    // Icon
    const icon = makeIcon(item.icon, '🎒', 'slot-icon');
    slot.appendChild(icon);

    // Quantity badge
    const badge = document.createElement('span');
    badge.className = 'slot-qty' + (item.quantity === 0 ? ' qty-zero' : '');
    badge.textContent = item.quantity;
    slot.appendChild(badge);

    // Click / keyboard → open use modal
    const handleActivate = () => openItemModal(item);
    slot.addEventListener('click', handleActivate);
    slot.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleActivate(); }
    });

    const label = document.createElement('span');
    label.className = 'slot-name'; label.textContent = item.name;
    slot.appendChild(label);
    grid.appendChild(slot);
  });
}

// ═══════════════════════════════════════════════════════════════
//  RENDER: JOURNAL
// ═══════════════════════════════════════════════════════════════

let _journalFilter = 'open';  // 'open' | 'all'

const activityModal = document.getElementById('activity-modal');
const activityForm = document.getElementById('activity-form');
const activitySection = document.getElementById('activity-section');
const activityName = document.getElementById('activity-name');
const activityUnit = document.getElementById('activity-unit');
let editingActivityId = null;

function updateActivitySuggestions() {
  const suggestions = document.getElementById('activity-suggestions');
  suggestions.replaceChildren();
  const names = new Set(FIELD_ACTIVITIES[activitySection.value] || []);
  state.journal.filter(e => e.type === 'activity' && e.section === activitySection.value)
    .forEach(e => names.add(e.itemName));
  names.forEach(name => {
    const option = document.createElement('option');
    option.value = name;
    suggestions.appendChild(option);
  });
}

function openActivityModal(entry = null) {
  editingActivityId = entry?.id || null;
  activityForm.reset();
  activitySection.value = entry?.section || 'Workouts';
  updateActivitySuggestions();
  activityName.value = entry?.itemName || '';
  document.getElementById('activity-amount').value = entry?.amount ?? 1;
  activityUnit.value = entry?.unit || FIELD_UNITS[activitySection.value];
  document.getElementById('activity-date').value = entry?.completedDate || localDateString();
  document.getElementById('activity-notes').value = entry?.notes || '';
  document.getElementById('activity-modal-title').textContent = entry ? 'Edit Activity' : 'Log Activity';
  activityModal.classList.remove('hidden');
  activityName.focus();
}

function closeActivityModal() {
  activityModal.classList.add('hidden');
  editingActivityId = null;
}

document.getElementById('btn-log-activity').addEventListener('click', () => openActivityModal());
document.getElementById('activity-modal-close').addEventListener('click', closeActivityModal);
activityModal.addEventListener('click', e => { if (e.target === activityModal) closeActivityModal(); });
activitySection.addEventListener('change', () => {
  activityUnit.value = FIELD_UNITS[activitySection.value];
  updateActivitySuggestions();
});
activityForm.addEventListener('submit', e => {
  e.preventDefault();
  const name = activityName.value.trim();
  const amount = Number(document.getElementById('activity-amount').value);
  const unit = activityUnit.value.trim();
  const completedDate = document.getElementById('activity-date').value;
  if (!name || !unit || !Number.isFinite(amount) || amount <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(completedDate)) return;

  const entry = editingActivityId && state.journal.find(item => item.id === editingActivityId);
  const values = { type: 'activity', itemName: name, section: activitySection.value,
    amount, unit, completedDate, notes: document.getElementById('activity-notes').value.trim() };
  if (entry) {
    Object.assign(entry, values);
  } else {
    state.journal.unshift({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      ...values, status: 'open', timestamp: new Date().toISOString() });
  }
  saveState();
  closeActivityModal();
  renderJournal();
});

function renderJournal() {
  const list = document.getElementById('journal-list');
  list.innerHTML = '';

  const pending = state.journal.filter(e => e.status === 'open');
  const today = localDateString();
  const todayCount = state.journal.filter(e => e.type === 'activity' && e.completedDate === today).length;
  document.getElementById('field-summary').textContent =
    `${pending.length} to reconcile · ${pending.filter(e => ['deed', 'chore'].includes(e.type)).length} deeds/chores · ${pending.filter(e => ['deed', 'chore'].includes(e.type)).reduce((total, e) => total + (e.rewardGp || 0), 0)} GP in field rolls · ${todayCount} activities today`;

  let entries = state.journal;
  if (_journalFilter === 'gold') {
    entries = entries.filter(e => Number.isSafeInteger(e.gpChange) && e.gpChange !== 0);
    const earned = entries.reduce((sum,e) => sum + Math.max(0,e.gpChange), 0);
    document.getElementById('field-summary').textContent =
      earned + ' GP earned · ' + (earned - goldBalance()) + ' GP spent · ' + goldBalance() + ' GP left';
  }
  if (_journalFilter === 'open') {
    entries = entries.filter(e => e.status === 'open');
  }

  if (entries.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'journal-empty';
    empty.textContent = _journalFilter === 'open'
      ? 'Everything is checked off. Purchases and new deeds need no transfer.'
      : 'No entries yet. Log your first activity.';
    list.appendChild(empty);
    return;
  }

  entries.forEach(entry => {
    const li = document.createElement('li');
    li.className = 'journal-entry' + (entry.status === 'processed' ? ' processed' : '');

    const header = document.createElement('div');
    header.className = 'journal-entry-header';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'journal-entry-item';
    nameSpan.textContent = entry.itemName;

    const badge = document.createElement('span');
    badge.className = `journal-type-badge badge-${entry.type === 'activity' ? 'activity' : entry.type}`;
    const TYPE_LABELS = {
      item_used:     'Used',
      violation:     'Violation',
      fight_victory: '⚔ Victory',
      fight_defeat:  '⚔ Defeat',
      reward_claimed: '🎁 Reward',
      transfer: 'Manual transfer', leisure_complete: 'Leisure',
      activity: entry.section || 'Activity',
      purchase: 'Purchase', deed: 'Good deed', chore: 'Chore',
    };
    badge.textContent = TYPE_LABELS[entry.type] || entry.type;

    const timeSpan = document.createElement('span');
    timeSpan.className = 'journal-entry-time';
    timeSpan.textContent = entry.type === 'activity'
      ? formatFieldDate(entry.completedDate) : formatTimestamp(entry.timestamp);

    header.appendChild(nameSpan);
    header.appendChild(badge);
    header.appendChild(timeSpan);

    const msg = document.createElement('p');
    msg.className = 'journal-entry-msg';
    msg.style.whiteSpace = 'pre-line';
    msg.textContent = entry.type === 'activity'
      ? `${entry.amount} ${entry.unit}${entry.notes ? ` · ${entry.notes}` : ''}`
      : entry.message;

    li.appendChild(header);
    li.appendChild(msg);

    if (entry.status === 'processed') {
      const transferred = document.createElement('span');
      transferred.className = 'journal-transferred';
      transferred.textContent = entry.companionOnly ? 'Companion only · No transfer needed' : 'Recorded on Skillcraft';
      li.appendChild(transferred);
    }

    if (entry.type === 'activity') {
      const actions = document.createElement('div');
      actions.className = 'journal-entry-actions';
      const edit = document.createElement('button');
      edit.className = 'journal-process-btn';
      edit.textContent = 'Edit';
      edit.addEventListener('click', () => openActivityModal(entry));
      const repeat = document.createElement('button');
      repeat.className = 'journal-process-btn';
      repeat.textContent = 'Log again';
      repeat.addEventListener('click', () => openActivityModal({
        ...entry, id: null, completedDate: localDateString(), notes: '',
      }));
      const remove = document.createElement('button');
      remove.className = 'journal-process-btn';
      remove.textContent = 'Delete';
      remove.addEventListener('click', () => {
        if (!confirm(`Delete ${entry.itemName} from the field log?`)) return;
        state.journal = state.journal.filter(item => item.id !== entry.id);
        saveState();
        renderJournal();
      });
      actions.append(repeat, edit, remove);
      li.appendChild(actions);
    }

    // Check off an entry only after recording it in the desktop game.
    if (entry.status === 'open') {
      const btn = document.createElement('button');
      btn.className = 'journal-process-btn';
      btn.textContent = ['deed', 'chore'].includes(entry.type) ? (entry.rewardAccepted ? 'Reward recorded on desktop' : 'Recorded on desktop') : 'Mark transferred';
      btn.addEventListener('click', () => {
        processJournalEntry(entry.id);
        renderJournal();
      });
      li.appendChild(btn);
    } else if (!entry.companionOnly) {
      const reopen = document.createElement('button');
      reopen.className = 'journal-process-btn';
      reopen.textContent = 'Move back to transfer';
      reopen.addEventListener('click', () => {
        entry.status = 'open';
        saveState();
        renderJournal();
      });
      li.appendChild(reopen);
    }

    list.appendChild(li);
  });
}

// ── Journal filter buttons ────────────────────────────────────────
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    _journalFilter = btn.dataset.filter;
    document.querySelectorAll('.filter-btn').forEach(b => {
      b.classList.toggle('active', b === btn);
    });
    renderJournal();
  });
});

// ═══════════════════════════════════════════════════════════════
//  RENDER: CATALOG
// ═══════════════════════════════════════════════════════════════

function renderCatalog() {
  const list = document.getElementById('catalog-list');
  list.innerHTML = '';

  const sortedCatalog = state.catalog.filter(item => isCompanionItem(item) && matchesSearch(item, 'catalog-search')).sort((a, b) =>
    (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' })
  );

  sortedCatalog.forEach(item => {
    const li = document.createElement('li');
    li.className = 'catalog-row';

    // Icon
    const icon = makeIcon(item.icon, '🎒', 'catalog-row-icon');
    li.appendChild(icon);

    // Info
    const info = document.createElement('div');
    info.className = 'catalog-row-info';

    const nameEl = document.createElement('div');
    nameEl.className = 'catalog-row-name';
    nameEl.textContent = item.name + (item.legacy ? ' · Legacy/custom' : '');

    const qtyEl = document.createElement('div');
    qtyEl.className = 'catalog-row-qty';
    qtyEl.textContent = `Qty: ${item.quantity}`;
    qtyEl.dataset.id = item.id;

    info.appendChild(nameEl);
    info.appendChild(qtyEl);
    li.appendChild(info);

    // +/− controls and quantity display
    const controls = document.createElement('div');
    controls.className = 'catalog-row-controls';

    const minusBtn = document.createElement('button');
    minusBtn.className = 'qty-btn';
    minusBtn.textContent = '−';
    minusBtn.setAttribute('aria-label', `Decrease ${item.name} quantity`);
    minusBtn.addEventListener('click', () => {
      const target = state.catalog.find(i => i.id === item.id);
      if (target && target.quantity > 0) {
        adjustStock(target.id, -1);
        qtyEl.textContent = `Qty: ${target.quantity}`;
        qtyDisplay.textContent = target.quantity;
      }
    });

    const qtyDisplay = document.createElement('span');
    qtyDisplay.className = 'catalog-qty-display';
    qtyDisplay.textContent = item.quantity;

    const plusBtn = document.createElement('button');
    plusBtn.className = 'qty-btn';
    plusBtn.textContent = '+';
    plusBtn.setAttribute('aria-label', `Increase ${item.name} quantity`);
    plusBtn.addEventListener('click', () => {
      const target = state.catalog.find(i => i.id === item.id);
      if (target) {
        adjustStock(target.id, 1);
        qtyEl.textContent = `Qty: ${target.quantity}`;
        qtyDisplay.textContent = target.quantity;
      }
    });

    const editBtn = document.createElement('button');
    editBtn.className = 'catalog-edit-btn';
    editBtn.textContent = '✏';
    editBtn.setAttribute('aria-label', `Edit ${item.name}`);
    editBtn.addEventListener('click', () => openEditorModal(item));

    controls.appendChild(minusBtn);
    controls.appendChild(qtyDisplay);
    controls.appendChild(plusBtn);
    controls.appendChild(editBtn);
    li.appendChild(controls);

    list.appendChild(li);
  });
}

// ── New item button ───────────────────────────────────────────────
document.getElementById('btn-new-item').addEventListener('click', () => {
  openEditorModal(null);
});

// ═══════════════════════════════════════════════════════════════
//  FIGHT LOG MODAL
// ═══════════════════════════════════════════════════════════════

const fightModal = document.getElementById('fight-modal');
const fightStepCreature = document.getElementById('fight-step-creature');
const fightStepOutcome  = document.getElementById('fight-step-outcome');
const fightSubmitBtn    = document.getElementById('fight-submit-btn');
const fightChosenName   = document.getElementById('fight-chosen-name');

let _fightCreatureKey = null;  // selected creature key
let _fightOutcome     = null;  // 'victory' | 'defeat'

function openFightModal() {
  // Reset state
  _fightCreatureKey = null;
  _fightOutcome     = null;
  document.getElementById('fight-notes').value = '';
  fightSubmitBtn.disabled = true;

  // Reset visual selections
  document.querySelectorAll('.creature-card').forEach(c => c.classList.remove('selected'));
  document.querySelectorAll('.outcome-btn').forEach(b => b.classList.remove('selected'));

  // Show step 1 only
  fightStepCreature.classList.remove('hidden');
  fightStepOutcome.classList.add('hidden');

  fightModal.classList.remove('hidden');
}

function closeFightModal() {
  fightModal.classList.add('hidden');
}

function updateFightSubmitState() {
  fightSubmitBtn.disabled = !(_fightCreatureKey && _fightOutcome);
}

// Open / close
document.getElementById('btn-log-fight').addEventListener('click', openFightModal);
document.getElementById('fight-modal-close').addEventListener('click', closeFightModal);
fightModal.addEventListener('click', e => { if (e.target === fightModal) closeFightModal(); });

// Step 1: creature selection
document.querySelectorAll('.creature-card').forEach(card => {
  card.addEventListener('click', () => {
    _fightCreatureKey = card.dataset.key;

    // Highlight selection
    document.querySelectorAll('.creature-card').forEach(c => c.classList.remove('selected'));
    card.classList.add('selected');

    // Populate step 2 label and reveal it
    const creature = CREATURE_ENCOUNTERS.find(c => c.key === _fightCreatureKey);
    fightChosenName.textContent = creature ? creature.name : '';
    fightStepOutcome.classList.remove('hidden');

    updateFightSubmitState();
  });
});

// Step 2: outcome selection
document.querySelectorAll('.outcome-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    _fightOutcome = btn.dataset.outcome;
    document.querySelectorAll('.outcome-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    updateFightSubmitState();
  });
});

// Submit
fightSubmitBtn.addEventListener('click', () => {
  if (!_fightCreatureKey || !_fightOutcome) return;

  const creature = CREATURE_ENCOUNTERS.find(c => c.key === _fightCreatureKey);
  const notes    = document.getElementById('fight-notes').value.trim();
  const won      = _fightOutcome === 'victory';

  const baseMessage = won ? creature.victoryMessage : creature.defeatMessage;
  const fullMessage = notes ? `${baseMessage}\n\n"${notes}"` : baseMessage;

  const type = won ? 'fight_victory' : 'fight_defeat';
  const label = `${creature.emoji} ${creature.name} (${creature.difficulty})`;

  addJournalEntry(type, label, fullMessage);

  closeFightModal();
  renderJournal();
});

// ═══════════════════════════════════════════════════════════════
//  DEEDS SHORTCUT
// ═══════════════════════════════════════════════════════════════

document.getElementById('btn-reward-myself').addEventListener('click', () => showScreen('deeds'));

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => { showScreen(btn.dataset.screen); document.getElementById('screen-container').scrollTop = 0; });
});

// ═══════════════════════════════════════════════════════════════
//  EXPORT / IMPORT
// ═══════════════════════════════════════════════════════════════

document.getElementById('btn-export').addEventListener('click', () => {
  const json = JSON.stringify(state, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  const date = new Date().toISOString().slice(0, 10);
  a.href     = url;
  a.download = `field-companion-backup-${date}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById('btn-import-trigger').addEventListener('click', () => {
  document.getElementById('import-file-input').click();
});

document.getElementById('import-file-input').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = evt => {
    try {
      const imported = JSON.parse(evt.target.result);

      // Basic validation — must have catalog array
      if (!Array.isArray(imported.catalog)) {
        alert('Invalid backup file: missing catalog.');
        return;
      }

      if (!confirm('Import this backup? Your current data will be replaced.')) return;

      const replacement = mergeCatalogDefaults(imported);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(replacement));
      state = replacement;
      refreshWater(true);
      renderLeisure();
      showScreen('backpack');
      alert('Backup imported successfully.');
    } catch {
      alert('Backup could not be imported. Check that it is valid JSON and that device storage is available.');
    }
  };

  reader.readAsText(file);
  // Reset so the same file can be re-imported if needed
  e.target.value = '';
});

// ═══════════════════════════════════════════════════════════════
//  SERVICE WORKER REGISTRATION
// ═══════════════════════════════════════════════════════════════

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(err => {
      console.warn('Service worker registration failed:', err);
    });
  });
}

// ═══════════════════════════════════════════════════════════════
//  BOOT
// ═══════════════════════════════════════════════════════════════

// Render the default screen
// Booted by companion.js after shared rules are loaded.
