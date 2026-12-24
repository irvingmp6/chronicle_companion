'use strict';

// Only settled companion receipts affect the balance. Legacy rewardGp rolls
// remain desktop reminders and never become spendable by changing status.
function goldBalance() {
  return state.journal.reduce((sum, entry) =>
    sum + (Number.isSafeInteger(entry.gpChange) ? entry.gpChange : 0), 0);
}

const marketEl = id => document.getElementById(id);
function renderWallet() {
  marketEl('wallet').textContent = goldBalance().toLocaleString() + ' GP';
}
marketEl('wallet').onclick = () => {
  document.querySelector('[data-screen="journal"]').click();
  document.querySelector('[data-filter="gold"]').click();
};

function marketFilter(id, render) {
  const tabs = marketEl(id + '-tabs');
  tabs.onclick = event => {
    if (!event.target.matches('button')) return;
    for (const btn of tabs.children) btn.setAttribute('aria-pressed', String(btn === event.target));
    render();
  };
  marketEl(id + '-search').oninput = render;
  return () => tabs.querySelector('[aria-pressed=true]').dataset.kind;
}
const deedKind = marketFilter('quick', renderBoard);
const shopKind = marketFilter('shop', renderShop);
marketEl('affordable').onchange = renderShop;
marketEl('transfers').ontoggle = renderShop;

const quickActions = SKILLCRAFT_REFERENCE.deeds.flatMap(group =>
  group.actions.map(label => ({label, group})));
function renderBoard() {
  const board = marketEl('quick-board');
  board.replaceChildren();
  const query = marketEl('quick-search').value.trim().toLowerCase();
  const kind = deedKind();
  function groupButtons(title, actions) {
    if (!actions.length) return;
    const heading = document.createElement('h3');
    heading.textContent = title;
    const grid = document.createElement('div');
    grid.className = 'deed-tiles';
    for (const action of actions) {
      const button = document.createElement('button');
      button.textContent = action.label;
      button.onclick = () => {
        if (!button.isConnected || !resultModal.classList.contains('hidden')) return;
        try {
          const entry = recordDeed({actionIndex: quickActions.indexOf(action),
            completedDate: localDateString(), confirmed: true,
            decline: marketEl('quick-decline').checked}, crypto.randomUUID());
          openResultModal(entry.rewardGp ? '🪙' : '📖', entry.itemName + '\n' + entry.message);
          renderWallet();
          renderBoard();
        } catch (error) { alert(error.message); }
      };
      grid.append(button);
    }
    board.append(heading, grid);
  }
  const matches = quickActions.filter(a => (!kind || a.group.section === kind) &&
    (a.label + ' ' + a.group.name).toLowerCase().includes(query));
  if (!query) {
    const recent = new Set();
    for (const entry of state.journal) {
      const action = matches.find(a => a.label === entry.itemName && a.group.section === entry.type);
      if (action) recent.add(action);
      if (recent.size === 4) break;
    }
    groupButtons('Recently recorded', [...recent]);
  }
  for (const group of SKILLCRAFT_REFERENCE.deeds) {
    groupButtons(group.name, matches.filter(a => a.group === group));
  }
  if (!matches.length) board.textContent = 'No matches. Try another search or choose All.';
}

function buyConsumable(id) {
  const price = SKILLCRAFT_REFERENCE.shopPrices[id];
  const item = state.catalog.find(i => i.id === id);
  const balance = goldBalance();
  if (!item || !isCompanionItem(item) || !Number.isSafeInteger(price) || price <= 0 ||
      !Number.isSafeInteger(item.quantity + 1)) throw new Error('Item unavailable.');
  if (price > balance) throw new Error('Not enough gold.');
  const receipt = {id: crypto.randomUUID(), type: 'purchase', itemName: item.name,
    gpChange: -price, status: 'processed', companionOnly: true, timestamp: new Date().toISOString(),
    message: `−${price} GP at Pipwick’s Pack · ${balance - price} GP left\n1 ${item.name} added to Backpack.`};
  item.quantity++;
  state.journal.unshift(receipt);
  try { saveState(); }
  catch (error) {
    state.journal.shift();
    item.quantity--;
    throw error;
  }
  return receipt;
}

function renderShop() {
  const grid = marketEl('shop-grid');
  grid.replaceChildren();
  if (marketEl('transfers').open) return;
  const kind = shopKind();
  const balance = goldBalance();
  const query = marketEl('shop-search').value.toLowerCase().trim().replace(/hourglasses/g, 'hourglass').replace(/lamps/g, 'lamp').replace(/snacks/g, 'snack');
  const featured = ['hourglass', 'cracked-genie-lamp', 'gum', 'chips'];
  const rank = id => featured.includes(id) ? featured.indexOf(id) : featured.length;
  const stock = Object.entries(SKILLCRAFT_REFERENCE.shopPrices).sort(([a],[b]) => rank(a) - rank(b));
  for (const [id,price] of stock) {
    const item = state.catalog.find(i => i.id === id);
    if (!item || !isCompanionItem(item)) continue;
    const category = ['Rub','Turn'].includes(item.useVerb) || item.name.includes('Potion') ? 'magic' : item.useVerb;
    if (kind && kind !== category) continue;
    if (marketEl('affordable').checked && price > balance) continue;
    const terms = item.name + (category === 'Eat' ? ' snack food' : '');
    if (!terms.toLowerCase().includes(query)) continue;
    const card = document.createElement('article');
    const name = document.createElement('strong');
    name.textContent = item.name;
    const count = document.createElement('small');
    count.textContent = 'Carried × ' + item.quantity;
    const buy = document.createElement('button');
    buy.textContent = 'Buy · ' + price + ' GP';
    buy.setAttribute('aria-label', 'Buy ' + item.name + ' for ' + price + ' GP');
    buy.disabled = price > balance;
    buy.onclick = () => {
      if (!buy.isConnected || !resultModal.classList.contains('hidden')) return;
      try {
        const receipt = buyConsumable(id);
        renderWallet();
        renderShop();
        renderCatalog();
        openResultModal('🎒', receipt.message);
        marketEl('result-modal-icon-wrap').replaceChildren(makeIcon(item.icon, '🎒', 'receipt-icon'));
      } catch (error) { alert(error.message); }
    };
    card.append(makeIcon(item.icon, '🎒', 'stock-icon'), name, count, buy);
    grid.append(card);
  }
  if (!grid.children.length) grid.textContent = 'No matches. Try clearing filters or earning more GP in Deeds.';
}
