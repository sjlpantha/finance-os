// accounts.js — Accounts section

function renderAccounts() {
  const el = document.getElementById('sec-accounts');

  const assets      = FOS.accounts.filter(a => ['everyday','savings','offset','investment'].includes(a.type));
  const liabilities = FOS.accounts.filter(a => ['credit','loan','bnpl-account'].includes(a.type));
  const totalAssets = assets.reduce((s, a) => s + Number(a.balance || 0), 0);
  const totalLiab   = liabilities.reduce((s, a) => s + Math.abs(Number(a.balance || 0)), 0);
  const netWorth    = totalAssets - totalLiab;

  // Statement alerts for credit cards
  const alerts = creditStatementAlerts();

  el.innerHTML = `
  <div class="section-header">
    <h2>Accounts</h2>
    <button class="btn btn-primary" id="btn-add-account">+ Add Account</button>
  </div>

  ${alerts ? `<div style="margin-bottom:20px">${alerts}</div>` : ''}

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

  ${FOS.accounts.length === 0 ? `<div class="card">${emptyState('🏦', 'No accounts yet', 'Add your bank accounts, credit cards, BNPL accounts, and loans to get started.')}</div>` : ''}

  ${assets.length > 0 ? `
  <h3 style="font-size:.85rem;text-transform:uppercase;letter-spacing:.05em;color:var(--text2);margin-bottom:12px">Assets</h3>
  <div class="stats-grid" style="margin-bottom:24px">
    ${assets.map(a => accountCard(a)).join('')}
  </div>` : ''}

  ${liabilities.length > 0 ? `
  <h3 style="font-size:.85rem;text-transform:uppercase;letter-spacing:.05em;color:var(--text2);margin-bottom:12px">Liabilities</h3>
  <div class="stats-grid">
    ${liabilities.map(a => accountCard(a)).join('')}
  </div>` : ''}
  `;

  document.getElementById('btn-add-account').addEventListener('click', () => openAccountModal());
  el.querySelectorAll('.btn-edit-account').forEach(btn =>
    btn.addEventListener('click', () => openAccountModal(btn.dataset.id)));
  el.querySelectorAll('.btn-delete-account').forEach(btn =>
    btn.addEventListener('click', () => confirmDeleteAccount(btn.dataset.id)));
}

// ── Credit statement alerts banner ────────────────────────────────────────────
function creditStatementAlerts() {
  const today = new Date(); today.setHours(0,0,0,0);
  const alerts = [];

  FOS.accounts.filter(a => a.type === 'credit' && a.statementDate && a.creditLimit).forEach(a => {
    const stDay   = Number(a.statementDate);
    const limit   = Number(a.creditLimit);
    const bal     = Math.abs(Number(a.balance || 0));
    const target  = limit * ((Number(a.targetUtil) || 20) / 100);
    const toPay   = Math.max(0, bal - target);
    const daysLeft = daysUntilDayOfMonth(stDay - 1); // 1 day before statement

    if (daysLeft <= 7 && toPay > 0) {
      const urgency = daysLeft <= 2 ? 'danger' : 'warn';
      alerts.push(`<div class="suggestion-item ${urgency}">
        <div class="suggestion-icon">${daysLeft <= 2 ? '🚨' : '⚠️'}</div>
        <div class="suggestion-body">
          <div class="suggestion-title">${escHtml(a.name)} — statement in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}</div>
          <div class="suggestion-text">Pay <strong>${formatCurrency(toPay)}</strong> before the ${ordinal(stDay - 1)} to keep utilisation at or below ${a.targetUtil || 20}% for a better credit score. Current balance: ${formatCurrency(bal)} of ${formatCurrency(limit)} limit.</div>
        </div>
      </div>`);
    }
  });

  return alerts.join('');
}

// ── Account card ──────────────────────────────────────────────────────────────
function accountCard(a) {
  const isLiability = ['credit','loan','bnpl-account'].includes(a.type);
  const bal = Number(a.balance || 0);

  const typeLabels = {
    everyday: 'Everyday', savings: 'Savings', credit: 'Credit Card',
    loan: 'Loan', offset: 'Offset', investment: 'Investment / Shares',
    'bnpl-account': a.bnplProvider || 'BNPL',
  };

  const typeColors = {
    everyday: '#3b82f6', savings: '#10b981', credit: '#ef4444',
    loan: '#f97316', offset: '#8b5cf6', investment: '#06b6d4',
    'bnpl-account': '#f43f5e',
  };

  const color = typeColors[a.type] || '#64748b';
  let body = '';

  // ── Credit card body ─────────────────────────────────────────────
  if (a.type === 'credit' && a.creditLimit) {
    const limit      = Number(a.creditLimit);
    const owed       = Math.abs(bal);
    const util       = limit > 0 ? Math.min(100, (owed / limit) * 100) : 0;
    const target     = Number(a.targetUtil) || 20;
    const targetBal  = limit * (target / 100);
    const toPay      = Math.max(0, owed - targetBal);
    const available  = limit - owed;
    const barColor   = util > 50 ? 'fill-red' : util > target ? 'fill-yellow' : 'fill-green';

    let stmtBlock = '';
    if (a.statementDate) {
      const stDay    = Number(a.statementDate);
      const daysToSt = daysUntilDayOfMonth(stDay);
      const dueDay   = ((stDay + 25 - 1) % 31) + 1; // approx payment due
      const ifDays   = Number(a.interestFreeDays) || 55;
      stmtBlock = `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:.78rem;margin-top:10px">
          <div><span class="text-muted">Statement date</span><br><strong>${ordinal(stDay)} of month</strong></div>
          <div><span class="text-muted">Days until statement</span><br><strong ${daysToSt <= 7 ? 'style="color:var(--yellow)"' : ''}>${daysToSt} day${daysToSt !== 1 ? 's' : ''}</strong></div>
          <div><span class="text-muted">Interest-free period</span><br><strong>${ifDays} days</strong></div>
          <div><span class="text-muted">Target utilisation</span><br><strong>${target}%</strong></div>
        </div>
        ${toPay > 0 ? `<div class="suggestion-item warn" style="margin-top:10px;padding:10px 12px">
          <div class="suggestion-icon" style="font-size:1rem">💡</div>
          <div class="suggestion-body">
            <div style="font-size:.8rem;font-weight:600">Pay ${formatCurrency(toPay)} before the ${ordinal(stDay - 1)} to stay at ${target}% utilisation</div>
          </div>
        </div>` : `<div style="margin-top:8px;font-size:.78rem;color:var(--green)">✓ Utilisation within target (${util.toFixed(0)}%)</div>`}`;
    }

    body = `
      <div style="margin:10px 0 4px">
        <div style="display:flex;justify-content:space-between;font-size:.78rem;margin-bottom:5px">
          <span class="text-muted">Utilisation: <strong style="color:${util > target ? 'var(--red)' : 'var(--green)'}">${util.toFixed(0)}%</strong></span>
          <span class="text-muted">Available: <strong class="text-green">${formatCurrency(available)}</strong></span>
        </div>
        <div class="progress-bar"><div class="progress-fill ${barColor}" style="width:${util}%"></div></div>
        <div style="display:flex;justify-content:space-between;font-size:.72rem;color:var(--text3);margin-top:3px">
          <span>$0</span><span>Limit: ${formatCurrency(limit)}</span>
        </div>
      </div>
      ${a.interestRate ? `<div class="text-muted text-sm">${a.interestRate}% p.a. — pay in full within ${a.interestFreeDays || 55} days to avoid interest</div>` : ''}
      ${stmtBlock}`;

  // ── BNPL account body ────────────────────────────────────────────
  } else if (a.type === 'bnpl-account') {
    const provider = a.bnplProvider || 'BNPL';
    const bnplColors = {
      'Afterpay': '#10b981', 'Klarna': '#ec4899', 'StepPay (CommBank)': '#ffbf00',
      'Zip': '#8b5cf6', 'Humm': '#f97316', 'Latitude Pay': '#3b82f6',
    };
    const pColor = bnplColors[provider] || '#94a3b8';
    body = `<div style="margin-top:6px;font-size:.78rem">
      <span style="color:${pColor};font-weight:700;text-transform:uppercase;letter-spacing:.05em">${escHtml(provider)}</span>
      ${provider === 'StepPay (CommBank)' ? `<div class="text-muted" style="margin-top:4px">Splits purchases $100–$2,000 into 4 fortnightly payments. No interest if paid on time. $10 late fee.</div>` : ''}
    </div>`;

  // ── Loan body ────────────────────────────────────────────────────
  } else if (a.type === 'loan') {
    if (a.interestRate) body = `<div class="text-muted text-sm" style="margin-top:6px">${a.interestRate}% p.a.</div>`;

  // ── Savings body ─────────────────────────────────────────────────
  } else if (a.type === 'savings') {
    if (a.interestRate) body = `<div class="text-muted text-sm" style="margin-top:6px">Earns ${a.interestRate}% p.a.</div>`;

  // ── Investment body ───────────────────────────────────────────────
  } else if (a.type === 'investment') {
    body = `<div class="text-muted text-sm" style="margin-top:6px">
      Portfolio value — update manually as your holdings change.
    </div>`;
  }

  return `<div class="card account-card" style="border-top:3px solid ${color}">
    <div class="account-card-header">
      <div>
        <div class="account-bank">${escHtml(a.bank || a.bnplProvider || '')}</div>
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
    <div class="account-balance ${isLiability && Math.abs(bal) > 0 ? 'negative' : ''}">${formatCurrency(isLiability ? Math.abs(bal) : bal)}</div>
    ${body}
  </div>`;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function daysUntilDayOfMonth(day) {
  const now = new Date(); now.setHours(0,0,0,0);
  const target = new Date(now.getFullYear(), now.getMonth(), day);
  if (target <= now) target.setMonth(target.getMonth() + 1);
  return Math.ceil((target - now) / 86400000);
}

function ordinal(n) {
  n = Number(n);
  const s = ['th','st','nd','rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

// ── Modal ─────────────────────────────────────────────────────────────────────
const CREDIT_ONLY_GROUPS  = ['statement-date-group','interest-free-group','target-util-group'];
const CREDIT_LOAN_GROUPS  = ['credit-limit-group','interest-rate-group'];
const BNPL_ONLY_GROUPS    = ['bnpl-provider-group'];
const BANK_FIELD_ID       = 'account-bank';

function resetAccountModalGroups() {
  [...CREDIT_ONLY_GROUPS, ...CREDIT_LOAN_GROUPS, ...BNPL_ONLY_GROUPS,
   'bank-other-group', 'balance-hint-credit', 'balance-hint-bnpl'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
  document.getElementById(BANK_FIELD_ID).closest('.form-group').classList.remove('hidden');
}

function openAccountModal(id = null) {
  document.getElementById('form-account').reset();
  resetAccountModalGroups();
  document.getElementById('account-interest-free').value = 55;
  document.getElementById('account-target-util').value = 20;
  document.getElementById('modal-account-title').textContent = id ? 'Edit Account' : 'Add Account';
  document.getElementById('account-id').value = '';

  if (id) {
    const acc = FOS.accounts.find(a => a.id === id);
    if (!acc) return;
    document.getElementById('account-id').value = id;

    if (acc.type === 'bnpl-account') {
      document.getElementById('account-bank').closest('.form-group').classList.add('hidden');
      document.getElementById('bnpl-provider-group').classList.remove('hidden');
      document.getElementById('account-bnpl-provider').value = acc.bnplProvider || '';
      document.getElementById('balance-hint-bnpl').classList.remove('hidden');
    } else {
      const bankSel    = document.getElementById('account-bank');
      const knownBanks = [...bankSel.options].map(o => o.value);
      if (knownBanks.includes(acc.bank)) {
        bankSel.value = acc.bank;
      } else {
        bankSel.value = 'Other';
        document.getElementById('account-bank-other').value = acc.bank || '';
        document.getElementById('bank-other-group').classList.remove('hidden');
      }
    }

    document.getElementById('account-name').value    = acc.name;
    document.getElementById('account-type').value    = acc.type;
    document.getElementById('account-balance').value = acc.balance;

    if (['credit','loan'].includes(acc.type) && acc.creditLimit !== undefined) {
      document.getElementById('account-credit-limit').value = acc.creditLimit;
      document.getElementById('credit-limit-group').classList.remove('hidden');
    }
    if (['credit','loan','savings'].includes(acc.type) && acc.interestRate !== undefined) {
      document.getElementById('account-interest-rate').value = acc.interestRate;
      document.getElementById('interest-rate-group').classList.remove('hidden');
    }
    if (acc.type === 'credit') {
      document.getElementById('balance-hint-credit').classList.remove('hidden');
      CREDIT_ONLY_GROUPS.forEach(id => document.getElementById(id).classList.remove('hidden'));
      if (acc.statementDate) document.getElementById('account-statement-date').value = acc.statementDate;
      if (acc.interestFreeDays) document.getElementById('account-interest-free').value = acc.interestFreeDays;
      if (acc.targetUtil) document.getElementById('account-target-util').value = acc.targetUtil;
    }
  }

  showModal('modal-account');
}

// ── Type change handler ───────────────────────────────────────────────────────
document.getElementById('account-type').addEventListener('change', function() {
  const type = this.value;
  resetAccountModalGroups();

  if (type === 'bnpl-account') {
    document.getElementById('account-bank').closest('.form-group').classList.add('hidden');
    document.getElementById('bnpl-provider-group').classList.remove('hidden');
    document.getElementById('balance-hint-bnpl').classList.remove('hidden');
    return;
  }

  document.getElementById('account-bank').closest('.form-group').classList.remove('hidden');

  if (['credit','loan'].includes(type)) {
    document.getElementById('credit-limit-group').classList.remove('hidden');
    document.getElementById('interest-rate-group').classList.remove('hidden');
  }
  if (['savings','investment'].includes(type)) {
    document.getElementById('interest-rate-group').classList.remove('hidden');
  }
  if (type === 'credit') {
    document.getElementById('balance-hint-credit').classList.remove('hidden');
    CREDIT_ONLY_GROUPS.forEach(id => document.getElementById(id).classList.remove('hidden'));
  }
});

document.getElementById('account-bank').addEventListener('change', function() {
  document.getElementById('bank-other-group').classList.toggle('hidden', this.value !== 'Other');
});

// ── Save ──────────────────────────────────────────────────────────────────────
document.getElementById('btn-save-account').addEventListener('click', () => {
  const id   = document.getElementById('account-id').value;
  const type = document.getElementById('account-type').value;
  const name = document.getElementById('account-name').value.trim();
  const bal  = document.getElementById('account-balance').value;

  if (!type || !name || bal === '') { showToast('Please fill in all required fields.', 'error'); return; }

  let bank = '';
  let bnplProvider = '';

  if (type === 'bnpl-account') {
    bnplProvider = document.getElementById('account-bnpl-provider').value;
    if (!bnplProvider) { showToast('Please select a BNPL provider.', 'error'); return; }
    bank = bnplProvider;
  } else {
    bank = document.getElementById('account-bank').value;
    if (bank === 'Other') bank = document.getElementById('account-bank-other').value.trim();
    if (!bank) { showToast('Please select a bank.', 'error'); return; }
  }

  const data = {
    bank, name, type, bnplProvider,
    balance:         parseFloat(bal),
    creditLimit:     numOrUndef('account-credit-limit'),
    interestRate:    numOrUndef('account-interest-rate'),
    statementDate:   numOrUndef('account-statement-date'),
    interestFreeDays:numOrUndef('account-interest-free'),
    targetUtil:      numOrUndef('account-target-util'),
  };

  if (id) { updateAccount(id, data); showToast('Account updated.'); }
  else     { addAccount(data); showToast('Account added.'); }

  closeModal();
  renderAccounts();
});

function numOrUndef(fieldId) {
  const val = document.getElementById(fieldId).value;
  return val !== '' ? parseFloat(val) : undefined;
}

function confirmDeleteAccount(id) {
  const acc = FOS.accounts.find(a => a.id === id);
  if (!acc || !confirm(`Delete "${acc.name}"? This cannot be undone.`)) return;
  deleteAccount(id);
  showToast('Account deleted.', 'info');
  renderAccounts();
}
