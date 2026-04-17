// app.js — FinanceOS entry point & routing

// ── Boot ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadAll();
  setupNav();
  setupPeriod();
  setupModalClose();
  setupSidebar();
  navigateTo('dashboard');

  // Service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
});

// ── Navigation ────────────────────────────────────────────────────────────────
function navigateTo(section) {
  FOS.section = section;

  // Update nav active state
  document.querySelectorAll('.nav-item').forEach(a => {
    a.classList.toggle('active', a.dataset.section === section);
  });

  // Update page title
  const titles = {
    dashboard: 'Dashboard',
    accounts: 'Accounts',
    transactions: 'Transactions',
    bills: 'Bills',
    debt: 'Debt Manager',
    bnpl: 'Buy Now Pay Later',
    insights: 'Insights',
    suggestions: 'Smart Suggestions',
  };
  document.getElementById('page-title').textContent = titles[section] || section;

  // Show/hide sections
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  const target = document.getElementById('sec-' + section);
  if (target) target.classList.add('active');

  // Render
  renderSection(section);

  // Close sidebar on mobile
  document.getElementById('sidebar').classList.remove('open');
}

function renderSection(section) {
  switch (section) {
    case 'dashboard':    renderDashboard();    break;
    case 'accounts':     renderAccounts();     break;
    case 'transactions': renderTransactions(); break;
    case 'bills':        renderBills();        break;
    case 'debt':         renderDebt();         break;
    case 'bnpl':         renderBNPL();         break;
    case 'insights':     renderInsights();     break;
    case 'suggestions':  renderSuggestions();  break;
  }
}

function setupNav() {
  document.querySelectorAll('.nav-item').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      navigateTo(a.dataset.section);
    });
  });
}

// ── Period ────────────────────────────────────────────────────────────────────
function setupPeriod() {
  document.querySelectorAll('.period-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      FOS.period = btn.dataset.period;
      renderSection(FOS.section);
    });
  });
}

// ── Sidebar ───────────────────────────────────────────────────────────────────
function setupSidebar() {
  document.getElementById('sidebar-toggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });
  document.getElementById('sidebar-close').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('open');
  });
}

// ── Modals ────────────────────────────────────────────────────────────────────
function showModal(id) {
  document.getElementById('modal-overlay').classList.remove('hidden');
  document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
  document.getElementById(id).classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
  document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
}

function setupModalClose() {
  // Close on overlay click
  document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target === document.getElementById('modal-overlay')) closeModal();
  });

  // Close buttons
  document.querySelectorAll('.modal-close, .modal-cancel').forEach(btn => {
    btn.addEventListener('click', closeModal);
  });

  // Escape key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
  });
}
