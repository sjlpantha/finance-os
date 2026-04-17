// data.js — FinanceOS data layer (localStorage)

const DB_KEYS = {
  accounts: 'fos_accounts',
  transactions: 'fos_transactions',
  bills: 'fos_bills',
  debts: 'fos_debts',
  bnpl: 'fos_bnpl',
};

const FOS = {
  accounts: [],
  transactions: [],
  bills: [],
  debts: [],
  bnpl: [],
  period: 'month',
  section: 'dashboard',
};

function loadAll() {
  try {
    FOS.accounts     = JSON.parse(localStorage.getItem(DB_KEYS.accounts)     || '[]');
    FOS.transactions = JSON.parse(localStorage.getItem(DB_KEYS.transactions) || '[]');
    FOS.bills        = JSON.parse(localStorage.getItem(DB_KEYS.bills)        || '[]');
    FOS.debts        = JSON.parse(localStorage.getItem(DB_KEYS.debts)        || '[]');
    FOS.bnpl         = JSON.parse(localStorage.getItem(DB_KEYS.bnpl)         || '[]');
  } catch (e) {
    console.error('Failed to load data', e);
  }
}

function persist(key) {
  localStorage.setItem(DB_KEYS[key], JSON.stringify(FOS[key]));
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ── Accounts ──────────────────────────────────────────────────────────────────
function addAccount(data) {
  const account = { ...data, id: uid(), createdAt: new Date().toISOString() };
  FOS.accounts.push(account);
  persist('accounts');
  return account;
}
function updateAccount(id, data) {
  const i = FOS.accounts.findIndex(a => a.id === id);
  if (i !== -1) { FOS.accounts[i] = { ...FOS.accounts[i], ...data }; persist('accounts'); }
}
function deleteAccount(id) {
  FOS.accounts = FOS.accounts.filter(a => a.id !== id);
  persist('accounts');
}

// ── Transactions ──────────────────────────────────────────────────────────────
function addTransaction(data) {
  const tx = { ...data, id: uid(), createdAt: new Date().toISOString() };
  FOS.transactions.unshift(tx);
  persist('transactions');
  return tx;
}
function addTransactions(rows) {
  const txs = rows.map(r => ({ ...r, id: uid(), createdAt: new Date().toISOString() }));
  FOS.transactions = [...txs, ...FOS.transactions];
  persist('transactions');
  return txs;
}
function updateTransaction(id, data) {
  const i = FOS.transactions.findIndex(t => t.id === id);
  if (i !== -1) { FOS.transactions[i] = { ...FOS.transactions[i], ...data }; persist('transactions'); }
}
function deleteTransaction(id) {
  FOS.transactions = FOS.transactions.filter(t => t.id !== id);
  persist('transactions');
}

// ── Bills ─────────────────────────────────────────────────────────────────────
function addBill(data) {
  const bill = { ...data, id: uid(), createdAt: new Date().toISOString() };
  FOS.bills.push(bill);
  persist('bills');
  return bill;
}
function updateBill(id, data) {
  const i = FOS.bills.findIndex(b => b.id === id);
  if (i !== -1) { FOS.bills[i] = { ...FOS.bills[i], ...data }; persist('bills'); }
}
function deleteBill(id) {
  FOS.bills = FOS.bills.filter(b => b.id !== id);
  persist('bills');
}

// ── Debts ─────────────────────────────────────────────────────────────────────
function addDebt(data) {
  const debt = { ...data, id: uid(), payments: [], createdAt: new Date().toISOString() };
  FOS.debts.push(debt);
  persist('debts');
  return debt;
}
function updateDebt(id, data) {
  const i = FOS.debts.findIndex(d => d.id === id);
  if (i !== -1) { FOS.debts[i] = { ...FOS.debts[i], ...data }; persist('debts'); }
}
function deleteDebt(id) {
  FOS.debts = FOS.debts.filter(d => d.id !== id);
  persist('debts');
}
function recordPayment(debtId, payment) {
  const debt = FOS.debts.find(d => d.id === debtId);
  if (!debt) return;
  const p = { ...payment, id: uid() };
  if (!debt.payments) debt.payments = [];
  debt.payments.push(p);
  debt.balance = Math.max(0, (Number(debt.balance) || 0) - (Number(payment.amount) || 0));
  persist('debts');
  return p;
}

// ── BNPL ──────────────────────────────────────────────────────────────────────
function addBNPL(data) {
  const item = { ...data, id: uid(), createdAt: new Date().toISOString() };
  FOS.bnpl.push(item);
  persist('bnpl');
  return item;
}
function updateBNPL(id, data) {
  const i = FOS.bnpl.findIndex(b => b.id === id);
  if (i !== -1) { FOS.bnpl[i] = { ...FOS.bnpl[i], ...data }; persist('bnpl'); }
}
function deleteBNPL(id) {
  FOS.bnpl = FOS.bnpl.filter(b => b.id !== id);
  persist('bnpl');
}
