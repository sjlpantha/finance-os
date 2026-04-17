// debt.js — Debt Manager

function renderDebt() {
  const el = document.getElementById('sec-debt');
  const totalDebt = FOS.debts.reduce((s, d) => s + Number(d.balance || 0), 0);
  const totalMin  = FOS.debts.reduce((s, d) => s + Number(d.minPayment || 0), 0);
  const totalPaid = FOS.debts.reduce((s, d) =>
    s + (d.payments || []).reduce((ps, p) => ps + Number(p.amount || 0), 0), 0);

  // Strategy suggestions
  const avalanche = [...FOS.debts].filter(d => Number(d.balance) > 0).sort((a, b) => Number(b.interestRate || 0) - Number(a.interestRate || 0));
  const snowball  = [...FOS.debts].filter(d => Number(d.balance) > 0).sort((a, b) => Number(a.balance) - Number(b.balance));

  el.innerHTML = `
  <div class="section-header">
    <h2>Debt Manager</h2>
    <button class="btn btn-primary" id="btn-add-debt">+ Add Debt</button>
  </div>

  <div class="stats-grid" style="margin-bottom:24px">
    <div class="card stat-card">
      <div class="stat-label">Total Debt</div>
      <div class="stat-value red">${formatCurrency(totalDebt)}</div>
    </div>
    <div class="card stat-card">
      <div class="stat-label">Min. Monthly Repayments</div>
      <div class="stat-value yellow">${formatCurrency(totalMin)}</div>
    </div>
    <div class="card stat-card">
      <div class="stat-label">Total Paid Off</div>
      <div class="stat-value green">${formatCurrency(totalPaid)}</div>
    </div>
  </div>

  ${FOS.debts.length === 0
    ? `<div class="card">${emptyState('💳', 'No debts tracked', 'Add your credit cards, loans, and HECS to start tracking your debt.')}</div>`
    : `<div class="card" style="margin-bottom:24px">
        <div class="card-header"><h3>Your Debts</h3></div>
        <div style="display:flex;flex-direction:column;gap:12px">
          ${FOS.debts.map(d => debtItem(d)).join('')}
        </div>
      </div>`}

  ${FOS.debts.length >= 2 ? `
  <div class="grid-2">
    <div class="card">
      <div class="card-header"><h3>&#9651; Avalanche Method</h3></div>
      <p class="text-muted text-sm mb-4">Pay off the highest interest debt first — saves the most money over time.</p>
      ${avalanche.map((d, i) => strategyRow(d, i)).join('')}
    </div>
    <div class="card">
      <div class="card-header"><h3>&#10052; Snowball Method</h3></div>
      <p class="text-muted text-sm mb-4">Pay off the smallest balance first — builds momentum and motivation.</p>
      ${snowball.map((d, i) => strategyRow(d, i)).join('')}
    </div>
  </div>` : ''}
  `;

  document.getElementById('btn-add-debt').addEventListener('click', () => openDebtModal());
  el.querySelectorAll('.btn-edit-debt').forEach(btn => btn.addEventListener('click', () => openDebtModal(btn.dataset.id)));
  el.querySelectorAll('.btn-delete-debt').forEach(btn => btn.addEventListener('click', () => confirmDeleteDebt(btn.dataset.id)));
  el.querySelectorAll('.btn-record-payment').forEach(btn => btn.addEventListener('click', () => openPaymentModal(btn.dataset.id)));
}

function debtItem(d) {
  const typeLabels = { 'credit-card':'Credit Card', 'personal-loan':'Personal Loan', 'car-loan':'Car Loan', 'mortgage':'Mortgage', 'hecs':'HECS/HELP', 'bnpl':'BNPL', 'other':'Other' };
  const payments = d.payments || [];
  const paidSoFar = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const originalEst = Number(d.balance || 0) + paidSoFar;
  const pctPaid = originalEst > 0 ? Math.min(100, (paidSoFar / originalEst) * 100) : 0;
  const days = daysUntil(d.nextPayment);
  const paymentWarning = days >= 0 && days <= 7;

  return `<div class="debt-item">
    <div class="debt-header">
      <div>
        <div class="debt-name">${escHtml(d.name)}</div>
        <span class="debt-type-badge">${typeLabels[d.type] || d.type}</span>
      </div>
      <div class="account-actions">
        <button class="btn btn-ghost btn-sm btn-record-payment" data-id="${d.id}">Pay</button>
        <button class="btn btn-ghost btn-sm btn-edit-debt" data-id="${d.id}">Edit</button>
        <button class="btn btn-danger btn-sm btn-delete-debt" data-id="${d.id}">Delete</button>
      </div>
    </div>
    <div class="debt-stats">
      <div class="debt-stat">
        <span class="debt-stat-label">Balance</span>
        <span class="debt-stat-val text-red">${formatCurrency(d.balance)}</span>
      </div>
      ${d.interestRate ? `<div class="debt-stat">
        <span class="debt-stat-label">Interest Rate</span>
        <span class="debt-stat-val">${d.interestRate}% p.a.</span>
      </div>` : ''}
      ${d.minPayment ? `<div class="debt-stat">
        <span class="debt-stat-label">Min. Payment</span>
        <span class="debt-stat-val">${formatCurrency(d.minPayment)}/mo</span>
      </div>` : ''}
      ${d.creditLimit ? `<div class="debt-stat">
        <span class="debt-stat-label">Credit Limit</span>
        <span class="debt-stat-val">${formatCurrency(d.creditLimit)}</span>
      </div>` : ''}
      ${d.nextPayment ? `<div class="debt-stat">
        <span class="debt-stat-label">Next Payment</span>
        <span class="debt-stat-val ${paymentWarning?'text-yellow':''}">${formatDate(d.nextPayment)}${paymentWarning?' ⚠️':''}</span>
      </div>` : ''}
    </div>
    ${paidSoFar > 0 ? `
    <div>
      <div class="flex justify-between text-sm text-muted mb-2" style="margin-bottom:6px">
        <span>Paid off: ${formatCurrency(paidSoFar)}</span>
        <span>${Math.round(pctPaid)}%</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill fill-green" style="width:${pctPaid}%"></div>
      </div>
    </div>` : ''}
  </div>`;
}

function strategyRow(d, index) {
  const colors = ['#f43f5e','#f97316','#f59e0b','#22c55e','#3b82f6','#8b5cf6'];
  const color = colors[index % colors.length];
  return `<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid rgba(51,65,85,.5)">
    <div style="width:24px;height:24px;border-radius:50%;background:${color};display:grid;place-items:center;font-size:.8rem;font-weight:700;flex-shrink:0">${index+1}</div>
    <div style="flex:1">
      <div style="font-weight:500;font-size:.875rem">${escHtml(d.name)}</div>
      <div class="text-muted text-sm">${formatCurrency(d.balance)} · ${d.interestRate || 0}% p.a.</div>
    </div>
  </div>`;
}

// ── Debt Modal ────────────────────────────────────────────────────────────────
function openDebtModal(id = null) {
  const form = document.getElementById('form-debt');
  form.reset();
  document.getElementById('debt-id').value = '';
  document.getElementById('debt-credit-limit-group').classList.add('hidden');
  document.getElementById('modal-debt-title').textContent = id ? 'Edit Debt' : 'Add Debt';

  if (id) {
    const d = FOS.debts.find(x => x.id === id);
    if (!d) return;
    document.getElementById('debt-id').value = id;
    document.getElementById('debt-name').value = d.name;
    document.getElementById('debt-type').value = d.type;
    document.getElementById('debt-balance').value = d.balance;
    document.getElementById('debt-interest-rate').value = d.interestRate || '';
    document.getElementById('debt-min-payment').value = d.minPayment || '';
    document.getElementById('debt-credit-limit').value = d.creditLimit || '';
    document.getElementById('debt-next-payment').value = d.nextPayment || '';
    if (d.creditLimit) document.getElementById('debt-credit-limit-group').classList.remove('hidden');
  }
  showModal('modal-debt');
}

document.getElementById('debt-type').addEventListener('change', function() {
  document.getElementById('debt-credit-limit-group').classList.toggle('hidden', this.value !== 'credit-card');
});

document.getElementById('btn-save-debt').addEventListener('click', () => {
  const id   = document.getElementById('debt-id').value;
  const name = document.getElementById('debt-name').value.trim();
  const type = document.getElementById('debt-type').value;
  const bal  = document.getElementById('debt-balance').value;
  if (!name || !type || bal === '') { showToast('Please fill in all required fields.', 'error'); return; }

  const data = {
    name, type,
    balance:      parseFloat(bal),
    interestRate: parseFloat(document.getElementById('debt-interest-rate').value) || undefined,
    minPayment:   parseFloat(document.getElementById('debt-min-payment').value) || undefined,
    creditLimit:  parseFloat(document.getElementById('debt-credit-limit').value) || undefined,
    nextPayment:  document.getElementById('debt-next-payment').value || undefined,
  };

  if (id) { updateDebt(id, data); showToast('Debt updated.'); }
  else     { addDebt(data); showToast('Debt added.'); }
  closeModal();
  renderDebt();
});

// ── Payment Modal ─────────────────────────────────────────────────────────────
function openPaymentModal(debtId) {
  const d = FOS.debts.find(x => x.id === debtId);
  if (!d) return;
  document.getElementById('payment-debt-id').value = debtId;
  document.getElementById('payment-debt-name').textContent = `Recording payment for: ${d.name} (Balance: ${formatCurrency(d.balance)})`;
  document.getElementById('payment-date').value = todayStr();
  document.getElementById('payment-amount').value = d.minPayment || '';
  document.getElementById('payment-note').value = '';
  showModal('modal-payment');
}

document.getElementById('btn-save-payment').addEventListener('click', () => {
  const debtId = document.getElementById('payment-debt-id').value;
  const date   = document.getElementById('payment-date').value;
  const amount = parseFloat(document.getElementById('payment-amount').value);
  const note   = document.getElementById('payment-note').value.trim();

  if (!date || !amount || amount <= 0) { showToast('Please enter a valid date and amount.', 'error'); return; }

  recordPayment(debtId, { date, amount, note });
  showToast('Payment recorded.');
  closeModal();
  renderDebt();
});

function confirmDeleteDebt(id) {
  const d = FOS.debts.find(x => x.id === id);
  if (!d || !confirm(`Delete "${d.name}"?`)) return;
  deleteDebt(id);
  showToast('Debt deleted.', 'info');
  renderDebt();
}
