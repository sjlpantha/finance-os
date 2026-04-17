// transactions.js — Transactions section

let txFilter = { q: '', type: '', category: '' };
let csvParsed = [];

function renderTransactions() {
  const el = document.getElementById('sec-transactions');
  const filtered = applyTxFilters(FOS.transactions);

  el.innerHTML = `
  <div class="section-header">
    <h2>Transactions</h2>
    <div class="btn-group">
      <button class="btn btn-ghost" id="btn-import-csv">&#8593; Import CSV</button>
      <button class="btn btn-primary" id="btn-add-transaction">+ Add Transaction</button>
    </div>
  </div>

  <div class="filter-bar">
    <div class="search-input">
      <span class="search-icon">&#128269;</span>
      <input type="text" placeholder="Search transactions..." id="tx-search" value="${escHtml(txFilter.q)}">
    </div>
    <select id="tx-type-filter">
      <option value="">All types</option>
      <option value="income"  ${txFilter.type==='income'?'selected':''}>Income</option>
      <option value="expense" ${txFilter.type==='expense'?'selected':''}>Expense</option>
      <option value="transfer"${txFilter.type==='transfer'?'selected':''}>Transfer</option>
    </select>
    <select id="tx-cat-filter">
      <option value="">All categories</option>
      ${Object.keys(CATEGORY_COLORS).map(c => `<option ${txFilter.category===c?'selected':''}>${c}</option>`).join('')}
    </select>
  </div>

  <div class="card" style="padding:0">
    <div class="table-wrap">
      ${filtered.length === 0
        ? emptyState('📄', 'No transactions found', FOS.transactions.length === 0 ? 'Add your first transaction or import a CSV.' : 'Try adjusting your filters.')
        : `<table>
          <thead><tr>
            <th>Date</th>
            <th>Description</th>
            <th>Account</th>
            <th>Category</th>
            <th>Type</th>
            <th style="text-align:right">Amount</th>
            <th>Actions</th>
          </tr></thead>
          <tbody>
            ${filtered.slice(0, 200).map(t => txRow(t)).join('')}
          </tbody>
        </table>`}
    </div>
  </div>
  ${filtered.length > 200 ? `<p class="text-muted text-sm mt-2">Showing 200 of ${filtered.length} transactions. Use filters to narrow results.</p>` : ''}
  `;

  document.getElementById('btn-add-transaction').addEventListener('click', () => openTransactionModal());
  document.getElementById('btn-import-csv').addEventListener('click', () => openCsvModal());
  document.getElementById('tx-search').addEventListener('input', e => { txFilter.q = e.target.value; renderTransactions(); });
  document.getElementById('tx-type-filter').addEventListener('change', e => { txFilter.type = e.target.value; renderTransactions(); });
  document.getElementById('tx-cat-filter').addEventListener('change', e => { txFilter.category = e.target.value; renderTransactions(); });

  el.querySelectorAll('.btn-edit-tx').forEach(btn =>
    btn.addEventListener('click', () => openTransactionModal(btn.dataset.id)));
  el.querySelectorAll('.btn-delete-tx').forEach(btn =>
    btn.addEventListener('click', () => confirmDeleteTx(btn.dataset.id)));
}

function applyTxFilters(txs) {
  let result = [...txs];
  if (txFilter.q) {
    const q = txFilter.q.toLowerCase();
    result = result.filter(t => (t.description || '').toLowerCase().includes(q) || (t.note || '').toLowerCase().includes(q));
  }
  if (txFilter.type) result = result.filter(t => t.type === txFilter.type);
  if (txFilter.category) result = result.filter(t => t.category === txFilter.category);
  return result;
}

function txRow(t) {
  const account = FOS.accounts.find(a => a.id === t.accountId);
  const isIncome = t.type === 'income';
  const isExpense = t.type === 'expense';
  return `<tr>
    <td>${formatDate(t.date)}</td>
    <td>
      <div style="font-weight:500">${escHtml(t.description)}</div>
      ${t.note ? `<div class="text-sm text-muted">${escHtml(t.note)}</div>` : ''}
    </td>
    <td>${account ? escHtml(account.name) : '<span class="text-muted">—</span>'}</td>
    <td><span class="badge badge-blue" style="background:${getCategoryColor(t.category)}22;color:${getCategoryColor(t.category)}">${escHtml(t.category)}</span></td>
    <td><span class="badge badge-${t.type}">${t.type}</span></td>
    <td style="text-align:right;font-weight:600" class="${isIncome?'text-green':isExpense?'text-red':''}">${isIncome?'+':''}${formatCurrency(t.amount)}</td>
    <td class="td-actions">
      <button class="btn btn-ghost btn-sm btn-edit-tx" data-id="${t.id}">Edit</button>
      <button class="btn btn-danger btn-sm btn-delete-tx" data-id="${t.id}">Delete</button>
    </td>
  </tr>`;
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function openTransactionModal(id = null) {
  const form = document.getElementById('form-transaction');
  form.reset();
  document.getElementById('transaction-id').value = '';

  // Populate accounts
  const accountSel = document.getElementById('transaction-account');
  accountSel.innerHTML = '<option value="">Select account...</option>' +
    FOS.accounts.map(a => `<option value="${a.id}">${escHtml(a.bank + ' – ' + a.name)}</option>`).join('');

  document.getElementById('transaction-date').value = todayStr();
  document.getElementById('modal-transaction-title').textContent = id ? 'Edit Transaction' : 'Add Transaction';

  if (id) {
    const t = FOS.transactions.find(tx => tx.id === id);
    if (!t) return;
    document.getElementById('transaction-id').value = id;
    document.getElementById('transaction-date').value = t.date;
    document.getElementById('transaction-type').value = t.type;
    document.getElementById('transaction-description').value = t.description;
    document.getElementById('transaction-amount').value = t.amount;
    document.getElementById('transaction-category').value = t.category;
    document.getElementById('transaction-account').value = t.accountId || '';
    document.getElementById('transaction-note').value = t.note || '';
  }

  showModal('modal-transaction');
}

// Auto-guess category when description changes
document.getElementById('transaction-description').addEventListener('input', function() {
  const catSel = document.getElementById('transaction-category');
  if (!catSel.value) {
    const guess = guessCategory(this.value);
    if (guess !== 'Other') catSel.value = guess;
  }
});

document.getElementById('btn-save-transaction').addEventListener('click', () => {
  const id   = document.getElementById('transaction-id').value;
  const date = document.getElementById('transaction-date').value;
  const type = document.getElementById('transaction-type').value;
  const desc = document.getElementById('transaction-description').value.trim();
  const amt  = document.getElementById('transaction-amount').value;
  const cat  = document.getElementById('transaction-category').value;
  const acct = document.getElementById('transaction-account').value;
  const note = document.getElementById('transaction-note').value.trim();

  if (!date || !type || !desc || !amt || !cat || !acct) { showToast('Please fill in all required fields.', 'error'); return; }

  const data = { date, type, description: desc, amount: parseFloat(amt), category: cat, accountId: acct, note };

  if (id) {
    updateTransaction(id, data);
    showToast('Transaction updated.');
  } else {
    addTransaction(data);
    showToast('Transaction added.');
  }
  closeModal();
  renderTransactions();
  if (FOS.section === 'dashboard') renderDashboard();
});

function confirmDeleteTx(id) {
  const t = FOS.transactions.find(tx => tx.id === id);
  if (!t) return;
  if (!confirm(`Delete "${t.description}"?`)) return;
  deleteTransaction(id);
  showToast('Transaction deleted.', 'info');
  renderTransactions();
}

// ── CSV Import ────────────────────────────────────────────────────────────────
function openCsvModal() {
  const accountSel = document.getElementById('csv-account');
  accountSel.innerHTML = '<option value="">Select account...</option>' +
    FOS.accounts.map(a => `<option value="${a.id}">${escHtml(a.bank + ' – ' + a.name)}</option>`).join('');
  document.getElementById('csv-step-upload').style.display = '';
  document.getElementById('csv-step-preview').style.display = 'none';
  document.getElementById('btn-csv-confirm').classList.add('hidden');
  document.getElementById('btn-csv-select-all').classList.add('hidden');
  document.getElementById('csv-file').value = '';
  csvParsed = [];
  showModal('modal-csv');
}

// Drop zone
const dropZone = document.getElementById('csv-drop-zone');
dropZone.addEventListener('click', () => document.getElementById('csv-file').click());
dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
dropZone.addEventListener('drop', e => { e.preventDefault(); dropZone.classList.remove('drag-over'); handleCsvFile(e.dataTransfer.files[0]); });
document.getElementById('csv-file').addEventListener('change', e => handleCsvFile(e.target.files[0]));

function handleCsvFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const text = e.target.result;
    const bankFmt = document.getElementById('csv-bank').value;
    csvParsed = parseCSV(text, bankFmt);
    showCsvPreview();
  };
  reader.readAsText(file);
}

function detectBank(text) {
  const header = text.split('\n')[0].toLowerCase();
  if (header.includes('bsb') || header.includes('transaction date') && header.includes('narrative')) return 'commbank';
  if (header.includes('bsb') || header.includes('cheque')) return 'westpac';
  return 'commbank';
}

function parseCSV(text, bankFmt) {
  const lines = text.trim().split('\n');
  if (bankFmt === 'auto') bankFmt = detectBank(text);
  const rows = [];

  if (bankFmt === 'commbank') {
    // CommBank format: Date,Amount,Description,Balance
    for (let i = 0; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      if (cols.length < 3) continue;
      const date = parseDateStr(cols[0]);
      if (!date) continue;
      const amount = parseFloat(cols[1]);
      const description = cols[2].trim().replace(/^"(.*)"$/, '$1');
      if (isNaN(amount)) continue;
      rows.push({
        date,
        description,
        amount: Math.abs(amount),
        type: amount >= 0 ? 'income' : 'expense',
        category: guessCategory(description),
        accountId: '',
        note: '',
      });
    }
  } else if (bankFmt === 'westpac') {
    // Westpac format: BSB,Account Number,Transaction Date,Narrative,Debit Amount,Credit Amount,Balance,Categories,Serial
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      if (cols.length < 6) continue;
      const date = parseDateStr(cols[2]);
      if (!date) continue;
      const description = (cols[3] || '').trim();
      const debit  = parseFloat(cols[4]) || 0;
      const credit = parseFloat(cols[5]) || 0;
      if (!description) continue;
      const amount = credit > 0 ? credit : debit;
      rows.push({
        date,
        description,
        amount: Math.abs(amount),
        type: credit > 0 ? 'income' : 'expense',
        category: guessCategory(description),
        accountId: '',
        note: '',
      });
    }
  }
  return rows;
}

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') { inQuotes = !inQuotes; }
    else if (ch === ',' && !inQuotes) { result.push(current); current = ''; }
    else { current += ch; }
  }
  result.push(current);
  return result;
}

function parseDateStr(str) {
  if (!str) return null;
  str = str.trim().replace(/^"(.*)"$/, '$1');
  // dd/mm/yyyy or dd-mm-yyyy
  let m = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
  // yyyy-mm-dd
  m = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return str;
  return null;
}

function showCsvPreview() {
  document.getElementById('csv-step-upload').style.display = 'none';
  document.getElementById('csv-step-preview').style.display = '';
  document.getElementById('btn-csv-confirm').classList.remove('hidden');
  document.getElementById('btn-csv-select-all').classList.remove('hidden');
  document.getElementById('csv-preview-info').textContent = `Found ${csvParsed.length} transaction${csvParsed.length !== 1 ? 's' : ''}. Deselect any you don't want to import.`;

  const wrap = document.getElementById('csv-preview-wrap');
  if (csvParsed.length === 0) {
    wrap.innerHTML = emptyState('📄', 'No transactions found', 'Check the CSV format or bank selection.');
    return;
  }
  wrap.innerHTML = `<table>
    <thead><tr>
      <th><input type="checkbox" id="csv-check-all" checked class="csv-row-check"></th>
      <th>Date</th><th>Description</th><th>Type</th><th>Category</th><th style="text-align:right">Amount</th>
    </tr></thead>
    <tbody>
      ${csvParsed.map((r, i) => `<tr>
        <td><input type="checkbox" class="csv-row-check csv-row-cb" data-idx="${i}" checked></td>
        <td>${formatDate(r.date)}</td>
        <td>${escHtml(r.description)}</td>
        <td><span class="badge badge-${r.type}">${r.type}</span></td>
        <td>${r.category}</td>
        <td style="text-align:right;font-weight:600" class="${r.type==='income'?'text-green':'text-red'}">${formatCurrency(r.amount)}</td>
      </tr>`).join('')}
    </tbody>
  </table>`;

  document.getElementById('csv-check-all').addEventListener('change', function() {
    wrap.querySelectorAll('.csv-row-cb').forEach(cb => cb.checked = this.checked);
  });
}

document.getElementById('btn-csv-select-all').addEventListener('click', () => {
  const cbs = document.querySelectorAll('.csv-row-cb');
  const allChecked = [...cbs].every(c => c.checked);
  cbs.forEach(c => c.checked = !allChecked);
});

document.getElementById('btn-csv-confirm').addEventListener('click', () => {
  const accountId = document.getElementById('csv-account').value;
  if (!accountId) { showToast('Please select an account first.', 'error'); return; }

  const checked = document.querySelectorAll('.csv-row-cb:checked');
  if (checked.length === 0) { showToast('No rows selected.', 'error'); return; }

  const rows = [...checked].map(cb => ({ ...csvParsed[parseInt(cb.dataset.idx)], accountId }));
  addTransactions(rows);
  showToast(`Imported ${rows.length} transaction${rows.length !== 1 ? 's' : ''}.`);
  closeModal();
  renderTransactions();
});
