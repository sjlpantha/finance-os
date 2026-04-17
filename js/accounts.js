// accounts.js — Accounts section

function renderAccounts() {
  const el = document.getElementById('sec-accounts');

  const assets = FOS.accounts.filter(a => ['everyday','savings','offset'].includes(a.type));
  const liabilities = FOS.accounts.filter(a => ['credit','loan'].includes(a.type));
  const totalAssets = assets.reduce((s, a) => s + Number(a.balance || 0), 0);
  const totalLiab   = liabilities.reduce((s, a) => s + Math.abs(Number(a.balance || 0)), 0);
  const netWorth    = totalAssets - totalLiab;

  el.innerHTML = `
  <div class="section-header">
    <h2>Accounts</h2>
    <button class="btn btn-primary" id="btn-add-account">+ Add Account</button>
  </div>

  <div class="stats-grid" style="margin-bottom:24px">
    <div class="card stat-card">
      <div class="stat-label">Total Assets</div>
      <div class="stat-value green">${formatCurrency(totalAssets)}</div>
    </div>
    <div class="card stat-card">
      <div class="stat-label">Total Liabilities</div>
      <div class="stat-value red">${formatCurrency(totalLiab)}</div>
    </div>
    <div class="card stat-card net-worth-card">
      <div class="stat-label">Net Worth</div>
      <div class="stat-value ${netWorth >= 0 ? 'green' : 'red'}">${formatCurrency(netWorth)}</div>
    </div>
  </div>

  ${FOS.accounts.length === 0 ? `<div class="card">${emptyState('🏦', 'No accounts yet', 'Add your bank accounts, credit cards, and loans to get started.')}</div>` : ''}

  ${assets.length > 0 ? `
  <h3 style="font-size:.85rem;text-transform:uppercase;letter-spacing:.05em;color:var(--text2);margin-bottom:12px">Assets</h3>
  <div class="stats-grid" style="margin-bottom:24px" id="accounts-assets">
    ${assets.map(a => accountCard(a)).join('')}
  </div>` : ''}

  ${liabilities.length > 0 ? `
  <h3 style="font-size:.85rem;text-transform:uppercase;letter-spacing:.05em;color:var(--text2);margin-bottom:12px">Liabilities</h3>
  <div class="stats-grid" id="accounts-liab">
    ${liabilities.map(a => accountCard(a)).join('')}
  </div>` : ''}
  `;

  document.getElementById('btn-add-account').addEventListener('click', () => openAccountModal());

  el.querySelectorAll('.btn-edit-account').forEach(btn =>
    btn.addEventListener('click', () => openAccountModal(btn.dataset.id)));
  el.querySelectorAll('.btn-delete-account').forEach(btn =>
    btn.addEventListener('click', () => confirmDeleteAccount(btn.dataset.id)));
}

function accountCard(a) {
  const isLiability = ['credit','loan'].includes(a.type);
  const bal = Number(a.balance || 0);
  const typeLabels = { everyday:'Everyday', savings:'Savings', credit:'Credit Card', loan:'Loan', offset:'Offset' };
  let meta = '';
  if (a.creditLimit) meta += `Limit: ${formatCurrency(a.creditLimit)}`;
  if (a.interestRate) meta += (meta ? ' · ' : '') + `${a.interestRate}% p.a.`;
  if (a.type === 'credit' && a.creditLimit) {
    const used = Math.abs(bal);
    const limit = Number(a.creditLimit);
    const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
    meta += `<div class="progress-bar mt-2"><div class="progress-fill ${pct>80?'fill-red':pct>50?'fill-yellow':'fill-green'}" style="width:${pct}%"></div></div>`;
  }
  return `<div class="card account-card">
    <div class="account-card-header">
      <div>
        <div class="account-bank">${escHtml(a.bank)}</div>
        <div class="account-name">${escHtml(a.name)}</div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
        <span class="account-type-badge">${typeLabels[a.type] || a.type}</span>
        <div class="account-actions">
          <button class="btn btn-ghost btn-sm btn-edit-account" data-id="${a.id}">Edit</button>
          <button class="btn btn-danger btn-sm btn-delete-account" data-id="${a.id}">Delete</button>
        </div>
      </div>
    </div>
    <div class="account-balance ${isLiability && bal > 0 ? 'negative' : ''}">${formatCurrency(bal)}</div>
    ${meta ? `<div class="account-meta">${meta}</div>` : ''}
  </div>`;
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function openAccountModal(id = null) {
  const modal = document.getElementById('modal-account');
  const title = document.getElementById('modal-account-title');
  const form  = document.getElementById('form-account');
  form.reset();
  document.getElementById('credit-limit-group').classList.add('hidden');
  document.getElementById('interest-rate-group').classList.add('hidden');
  document.getElementById('bank-other-group').classList.add('hidden');

  if (id) {
    const acc = FOS.accounts.find(a => a.id === id);
    if (!acc) return;
    title.textContent = 'Edit Account';
    document.getElementById('account-id').value = id;
    const bankSel = document.getElementById('account-bank');
    const knownBanks = [...bankSel.options].map(o => o.value);
    if (knownBanks.includes(acc.bank)) {
      bankSel.value = acc.bank;
    } else {
      bankSel.value = 'Other';
      document.getElementById('account-bank-other').value = acc.bank;
      document.getElementById('bank-other-group').classList.remove('hidden');
    }
    document.getElementById('account-name').value = acc.name;
    document.getElementById('account-type').value = acc.type;
    document.getElementById('account-balance').value = acc.balance;
    if (acc.creditLimit !== undefined) {
      document.getElementById('account-credit-limit').value = acc.creditLimit;
      document.getElementById('credit-limit-group').classList.remove('hidden');
    }
    if (acc.interestRate !== undefined) {
      document.getElementById('account-interest-rate').value = acc.interestRate;
      document.getElementById('interest-rate-group').classList.remove('hidden');
    }
  } else {
    title.textContent = 'Add Account';
    document.getElementById('account-id').value = '';
  }

  showModal('modal-account');
}

document.getElementById('account-type').addEventListener('change', function() {
  const type = this.value;
  document.getElementById('credit-limit-group').classList.toggle('hidden', !['credit','loan'].includes(type));
  document.getElementById('interest-rate-group').classList.toggle('hidden', !['credit','loan','savings'].includes(type));
});

document.getElementById('account-bank').addEventListener('change', function() {
  document.getElementById('bank-other-group').classList.toggle('hidden', this.value !== 'Other');
});

document.getElementById('btn-save-account').addEventListener('click', () => {
  const id   = document.getElementById('account-id').value;
  let bank   = document.getElementById('account-bank').value;
  if (bank === 'Other') bank = document.getElementById('account-bank-other').value.trim();
  const name = document.getElementById('account-name').value.trim();
  const type = document.getElementById('account-type').value;
  const bal  = document.getElementById('account-balance').value;

  if (!bank || !name || !type || bal === '') { showToast('Please fill in all required fields.', 'error'); return; }

  const data = {
    bank, name, type,
    balance: parseFloat(bal),
    creditLimit: document.getElementById('account-credit-limit').value !== '' ? parseFloat(document.getElementById('account-credit-limit').value) : undefined,
    interestRate: document.getElementById('account-interest-rate').value !== '' ? parseFloat(document.getElementById('account-interest-rate').value) : undefined,
  };

  if (id) {
    updateAccount(id, data);
    showToast('Account updated.');
  } else {
    addAccount(data);
    showToast('Account added.');
  }

  closeModal();
  renderAccounts();
});

function confirmDeleteAccount(id) {
  const acc = FOS.accounts.find(a => a.id === id);
  if (!acc) return;
  if (!confirm(`Delete "${acc.name}"? This cannot be undone.`)) return;
  deleteAccount(id);
  showToast('Account deleted.', 'info');
  renderAccounts();
}
