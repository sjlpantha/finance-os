// bnpl.js — Buy Now Pay Later

const BNPL_COLORS = {
  'Afterpay':           '#10b981',
  'Klarna':             '#ec4899',
  'StepPay (CommBank)': '#ffbf00',
  'Latitude Pay':       '#3b82f6',
  'Zip':                '#8b5cf6',
  'Humm':               '#f97316',
};

function renderBNPL() {
  const el = document.getElementById('sec-bnpl');
  const totalOwed = FOS.bnpl.reduce((s, b) => s + Number(b.remaining || 0), 0);
  const nextPayment = FOS.bnpl.filter(b => b.nextDate && Number(b.remaining) > 0)
    .sort((a, b) => a.nextDate.localeCompare(b.nextDate))[0];
  const nextDue = nextPayment ? daysUntil(nextPayment.nextDate) : null;

  const providers = [...new Set(FOS.bnpl.map(b => b.provider))];
  const byProvider = providers.map(p => ({
    provider: p,
    items: FOS.bnpl.filter(b => b.provider === p),
    total: FOS.bnpl.filter(b => b.provider === p).reduce((s, b) => s + Number(b.remaining || 0), 0),
  }));

  el.innerHTML = `
  <div class="section-header">
    <h2>Buy Now Pay Later</h2>
    <button class="btn btn-primary" id="btn-add-bnpl">+ Add Purchase</button>
  </div>

  <div class="stats-grid" style="margin-bottom:24px">
    <div class="card stat-card">
      <div class="stat-label">Total BNPL Owed</div>
      <div class="stat-value red">${formatCurrency(totalOwed)}</div>
    </div>
    <div class="card stat-card">
      <div class="stat-label">Active Purchases</div>
      <div class="stat-value">${FOS.bnpl.filter(b => Number(b.remaining) > 0).length}</div>
    </div>
    <div class="card stat-card">
      <div class="stat-label">Next Payment Due</div>
      <div class="stat-value ${nextDue !== null && nextDue <= 3 ? 'red' : nextDue !== null && nextDue <= 7 ? 'yellow' : ''}">
        ${nextPayment ? (nextDue === 0 ? 'Today!' : nextDue === 1 ? 'Tomorrow' : `In ${nextDue} days`) : '—'}
      </div>
      ${nextPayment ? `<div class="text-muted text-sm">${escHtml(nextPayment.provider)}: ${formatCurrency(nextPayment.nextAmount)}</div>` : ''}
    </div>
  </div>

  ${FOS.bnpl.length === 0
    ? `<div class="card">${emptyState('🛍️', 'No BNPL purchases tracked', 'Track your Afterpay, Klarna, Zip, and other buy now pay later purchases.')}</div>`
    : `<div class="stats-grid">
        ${FOS.bnpl.map(b => bnplCard(b)).join('')}
      </div>`}

  ${byProvider.length > 0 ? `
  <div class="card" style="margin-top:24px">
    <div class="card-header"><h3>By Provider</h3></div>
    ${byProvider.map(p => `
      <div class="cat-row" style="margin-bottom:12px">
        <div class="cat-dot" style="background:${BNPL_COLORS[p.provider]||'#94a3b8'}"></div>
        <div class="cat-label">${escHtml(p.provider)} <span class="text-muted text-sm">(${p.items.length} purchase${p.items.length!==1?'s':''})</span></div>
        <div class="cat-amount">${formatCurrency(p.total)}</div>
      </div>`).join('')}
  </div>` : ''}
  `;

  document.getElementById('btn-add-bnpl').addEventListener('click', () => openBnplModal());
  el.querySelectorAll('.btn-edit-bnpl').forEach(btn => btn.addEventListener('click', () => openBnplModal(btn.dataset.id)));
  el.querySelectorAll('.btn-delete-bnpl').forEach(btn => btn.addEventListener('click', () => confirmDeleteBnpl(btn.dataset.id)));
}

function bnplCard(b) {
  const original  = Number(b.original || 0);
  const remaining = Number(b.remaining || 0);
  const paid      = original - remaining;
  const pct       = original > 0 ? Math.min(100, (paid / original) * 100) : 0;
  const days      = daysUntil(b.nextDate);
  const isUrgent  = days >= 0 && days <= 3;
  const color     = BNPL_COLORS[b.provider] || '#94a3b8';

  return `<div class="card bnpl-card">
    <div class="bnpl-header">
      <div>
        <div class="bnpl-provider" style="color:${color}">${escHtml(b.provider)}</div>
        <div class="bnpl-desc">${escHtml(b.description)}</div>
      </div>
      <div class="account-actions">
        <button class="btn btn-ghost btn-sm btn-edit-bnpl" data-id="${b.id}">Edit</button>
        <button class="btn btn-danger btn-sm btn-delete-bnpl" data-id="${b.id}">Delete</button>
      </div>
    </div>
    <div class="bnpl-amounts">
      <div class="bnpl-amount-item">
        <span class="bnpl-amount-label">Remaining</span>
        <span class="bnpl-amount-val text-red">${formatCurrency(remaining)}</span>
      </div>
      <div class="bnpl-amount-item">
        <span class="bnpl-amount-label">Next Payment</span>
        <span class="bnpl-amount-val ${isUrgent?'text-yellow':''}">${formatCurrency(b.nextAmount)}</span>
      </div>
      <div class="bnpl-amount-item">
        <span class="bnpl-amount-label">Due</span>
        <span class="bnpl-amount-val ${isUrgent?'text-yellow':''}">${formatDate(b.nextDate)}</span>
      </div>
    </div>
    <div>
      <div class="flex justify-between text-sm text-muted" style="margin-bottom:6px">
        <span>Paid: ${formatCurrency(paid)}</span>
        <span>${Math.round(pct)}% of ${formatCurrency(original)}</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill fill-green" style="width:${pct}%"></div>
      </div>
    </div>
    ${isUrgent ? `<div class="badge badge-yellow" style="margin-top:4px">Due in ${days === 0 ? 'today' : days + ' day' + (days!==1?'s':'')}</div>` : ''}
  </div>`;
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function openBnplModal(id = null) {
  const form = document.getElementById('form-bnpl');
  form.reset();
  document.getElementById('bnpl-id').value = '';
  document.getElementById('modal-bnpl-title').textContent = id ? 'Edit BNPL Purchase' : 'Add BNPL Purchase';

  if (id) {
    const b = FOS.bnpl.find(x => x.id === id);
    if (!b) return;
    document.getElementById('bnpl-id').value = id;
    document.getElementById('bnpl-provider').value = b.provider;
    document.getElementById('bnpl-original').value = b.original;
    document.getElementById('bnpl-description').value = b.description;
    document.getElementById('bnpl-remaining').value = b.remaining;
    document.getElementById('bnpl-next-amount').value = b.nextAmount;
    document.getElementById('bnpl-next-date').value = b.nextDate;
  }
  showModal('modal-bnpl');
}

document.getElementById('btn-save-bnpl').addEventListener('click', () => {
  const id   = document.getElementById('bnpl-id').value;
  const prov = document.getElementById('bnpl-provider').value;
  const orig = document.getElementById('bnpl-original').value;
  const desc = document.getElementById('bnpl-description').value.trim();
  const rem  = document.getElementById('bnpl-remaining').value;
  const namt = document.getElementById('bnpl-next-amount').value;
  const ndt  = document.getElementById('bnpl-next-date').value;

  if (!prov || !orig || !desc || rem === '' || !namt || !ndt) { showToast('Please fill in all fields.', 'error'); return; }

  const data = { provider: prov, original: parseFloat(orig), description: desc, remaining: parseFloat(rem), nextAmount: parseFloat(namt), nextDate: ndt };
  if (id) { updateBNPL(id, data); showToast('BNPL purchase updated.'); }
  else     { addBNPL(data); showToast('BNPL purchase added.'); }
  closeModal();
  renderBNPL();
});

function confirmDeleteBnpl(id) {
  const b = FOS.bnpl.find(x => x.id === id);
  if (!b || !confirm(`Delete "${b.description}"?`)) return;
  deleteBNPL(id);
  showToast('BNPL purchase deleted.', 'info');
  renderBNPL();
}
