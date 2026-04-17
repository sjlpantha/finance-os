// bills.js — Bills & Upcoming Payments

function renderBills() {
  const el = document.getElementById('sec-bills');
  const today = todayStr();
  const in30 = new Date(); in30.setDate(in30.getDate() + 30);
  const in30str = in30.toISOString().split('T')[0];

  const upcoming = FOS.bills
    .filter(b => b.dueDate <= in30str && b.dueDate >= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const allSorted = [...FOS.bills].sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const monthlyTotal = FOS.bills.reduce((s, b) => s + toMonthly(b.amount, b.frequency), 0);

  el.innerHTML = `
  <div class="section-header">
    <h2>Bills &amp; Upcoming Payments</h2>
    <button class="btn btn-primary" id="btn-add-bill">+ Add Bill</button>
  </div>

  <div class="stats-grid" style="margin-bottom:24px">
    <div class="card stat-card">
      <div class="stat-label">Bills Tracked</div>
      <div class="stat-value">${FOS.bills.length}</div>
    </div>
    <div class="card stat-card">
      <div class="stat-label">Monthly Equivalent</div>
      <div class="stat-value red">${formatCurrency(monthlyTotal)}</div>
    </div>
    <div class="card stat-card">
      <div class="stat-label">Due in 30 Days</div>
      <div class="stat-value yellow">${upcoming.length}</div>
    </div>
  </div>

  ${upcoming.length > 0 ? `
  <div class="card mb-4" style="margin-bottom:24px">
    <div class="card-header">
      <h3>&#128197; Due in the Next 30 Days</h3>
    </div>
    ${upcoming.map(b => billItem(b, true)).join('')}
  </div>` : ''}

  <div class="card">
    <div class="card-header">
      <h3>All Bills</h3>
    </div>
    ${allSorted.length === 0
      ? emptyState('📅', 'No bills tracked yet', 'Add your recurring bills to stay on top of payments.')
      : allSorted.map(b => billItem(b, false)).join('')}
  </div>
  `;

  document.getElementById('btn-add-bill').addEventListener('click', () => openBillModal());
  el.querySelectorAll('.btn-edit-bill').forEach(btn => btn.addEventListener('click', () => openBillModal(btn.dataset.id)));
  el.querySelectorAll('.btn-delete-bill').forEach(btn => btn.addEventListener('click', () => confirmDeleteBill(btn.dataset.id)));
}

function billItem(b, isUpcoming) {
  const days = daysUntil(b.dueDate);
  const isOverdue = days < 0;
  const isCritical = days >= 0 && days <= 3;
  const isWarning  = days > 3 && days <= 7;
  const color = isOverdue ? '#ef4444' : isCritical ? '#ef4444' : isWarning ? '#f59e0b' : '#22c55e';
  const dueLabel = isOverdue ? `Overdue by ${Math.abs(days)} day${Math.abs(days)!==1?'s':''}` :
                   days === 0 ? 'Due today!' :
                   `Due in ${days} day${days!==1?'s':''}`;

  const freqLabels = { weekly:'Weekly', fortnightly:'Fortnightly', monthly:'Monthly', quarterly:'Quarterly', yearly:'Yearly', 'one-off':'One-off' };

  return `<div class="bill-item">
    <div class="bill-dot" style="background:${color}"></div>
    <div class="bill-info">
      <div class="bill-name">${escHtml(b.name)} ${isCritical || isOverdue ? '<span class="badge badge-red" style="margin-left:6px">Urgent</span>' : ''}</div>
      <div class="bill-meta">${freqLabels[b.frequency] || b.frequency} · ${escHtml(b.category)}</div>
    </div>
    <div class="bill-right">
      <div class="bill-amount">${formatCurrency(b.amount)}</div>
      <div class="bill-due" style="color:${color}">${isUpcoming || isOverdue || isCritical ? dueLabel : formatDate(b.dueDate)}</div>
    </div>
    <div class="account-actions" style="margin-left:8px">
      <button class="btn btn-ghost btn-sm btn-edit-bill" data-id="${b.id}">Edit</button>
      <button class="btn btn-danger btn-sm btn-delete-bill" data-id="${b.id}">Delete</button>
    </div>
  </div>`;
}

function toMonthly(amount, frequency) {
  const amt = Number(amount) || 0;
  const map = { weekly: 52/12, fortnightly: 26/12, monthly: 1, quarterly: 1/3, yearly: 1/12, 'one-off': 0 };
  return amt * (map[frequency] || 1);
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function openBillModal(id = null) {
  const form = document.getElementById('form-bill');
  form.reset();
  document.getElementById('bill-id').value = '';
  document.getElementById('modal-bill-title').textContent = id ? 'Edit Bill' : 'Add Bill';
  document.getElementById('bill-due-date').value = todayStr();

  if (id) {
    const b = FOS.bills.find(x => x.id === id);
    if (!b) return;
    document.getElementById('bill-id').value = id;
    document.getElementById('bill-name').value = b.name;
    document.getElementById('bill-amount').value = b.amount;
    document.getElementById('bill-frequency').value = b.frequency;
    document.getElementById('bill-due-date').value = b.dueDate;
    document.getElementById('bill-category').value = b.category;
  }
  showModal('modal-bill');
}

document.getElementById('btn-save-bill').addEventListener('click', () => {
  const id   = document.getElementById('bill-id').value;
  const name = document.getElementById('bill-name').value.trim();
  const amt  = document.getElementById('bill-amount').value;
  const freq = document.getElementById('bill-frequency').value;
  const due  = document.getElementById('bill-due-date').value;
  const cat  = document.getElementById('bill-category').value;

  if (!name || !amt || !freq || !due || !cat) { showToast('Please fill in all required fields.', 'error'); return; }

  const data = { name, amount: parseFloat(amt), frequency: freq, dueDate: due, category: cat };
  if (id) { updateBill(id, data); showToast('Bill updated.'); }
  else     { addBill(data); showToast('Bill added.'); }
  closeModal();
  renderBills();
});

function confirmDeleteBill(id) {
  const b = FOS.bills.find(x => x.id === id);
  if (!b || !confirm(`Delete "${b.name}"?`)) return;
  deleteBill(id);
  showToast('Bill deleted.', 'info');
  renderBills();
}
