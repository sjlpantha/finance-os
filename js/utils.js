// utils.js — FinanceOS shared utilities

// ── Currency & Date ───────────────────────────────────────────────────────────
function formatCurrency(amount) {
  return new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(Number(amount) || 0);
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-AU', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function daysUntil(dateStr) {
  if (!dateStr) return Infinity;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + 'T00:00:00');
  return Math.ceil((target - today) / 86400000);
}

// ── Period ────────────────────────────────────────────────────────────────────
function getPeriodDates(period) {
  const now = new Date();
  let start, end;
  if (period === 'week') {
    const day = now.getDay(); // 0=Sun
    const diff = day === 0 ? -6 : 1 - day; // Monday
    start = new Date(now); start.setDate(now.getDate() + diff); start.setHours(0,0,0,0);
    end = new Date(start); end.setDate(start.getDate() + 6);
  } else if (period === 'month') {
    start = new Date(now.getFullYear(), now.getMonth(), 1);
    end   = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  } else if (period === 'year') {
    start = new Date(now.getFullYear(), 0, 1);
    end   = new Date(now.getFullYear(), 11, 31);
  } else {
    return { start: '2000-01-01', end: '2100-12-31' };
  }
  return {
    start: start.toISOString().split('T')[0],
    end:   end.toISOString().split('T')[0],
  };
}

function filterByPeriod(transactions, period) {
  const { start, end } = getPeriodDates(period);
  return transactions.filter(t => t.date >= start && t.date <= end);
}

// ── Categories ────────────────────────────────────────────────────────────────
const CATEGORY_COLORS = {
  'Groceries':     '#10b981',
  'Dining':        '#f97316',
  'Transport':     '#3b82f6',
  'Utilities':     '#f59e0b',
  'Subscriptions': '#8b5cf6',
  'Insurance':     '#6366f1',
  'Health':        '#ec4899',
  'Shopping':      '#14b8a6',
  'Entertainment': '#f43f5e',
  'Education':     '#06b6d4',
  'Travel':        '#84cc16',
  'Personal Care': '#a78bfa',
  'BNPL':          '#fb923c',
  'Salary':        '#22c55e',
  'Investment':    '#16a34a',
  'Rent/Mortgage': '#dc2626',
  'Transfer':      '#94a3b8',
  'Other':         '#64748b',
};

function getCategoryColor(cat) {
  return CATEGORY_COLORS[cat] || '#64748b';
}

const CATEGORY_KEYWORDS = {
  'Groceries':     ['woolworths', 'coles', 'iga', 'aldi', 'foodland', 'spar', 'harris farm', 'costco', 'fruit market', 'butcher'],
  'Dining':        ["mcdonald", 'kfc', 'subway', 'pizza', 'cafe', 'restaurant', 'nandos', 'hungry jacks', 'grill', 'bakery', 'donut', 'coffee', 'uber eats', 'deliveroo', 'menulog', 'dominos', 'red rooster', 'guzman', 'oporto', 'starbucks', 'boost juice', 'sushi'],
  'Transport':     ['shell', 'bp ', 'ampol', 'caltex', 'puma energy', 'uber', 'taxi', 'opal', 'myki', 'go card', 'translink', 'parking', 'city car', 'metro', 'bus ', 'train '],
  'Utilities':     ['agl', 'origin energy', 'energex', 'ausgrid', 'actew', 'sydney water', 'water corp', 'iinet', 'aussie broadband', 'telstra', 'optus', 'vodafone', 'amaysim', 'belong', 'internode'],
  'Subscriptions': ['netflix', 'spotify', 'disney', 'amazon prime', 'apple music', 'youtube premium', 'adobe', 'microsoft 365', 'google one', 'stan', 'binge', 'foxtel', 'paramount', 'apple tv', 'canva'],
  'Insurance':     ['allianz', 'nrma', 'bupa', 'medibank', 'hbf', 'ahm', 'rac ', 'youi', 'budget direct', 'suncorp', 'qbe', 'gio', 'real insurance'],
  'Health':        ['pharmacy', 'chemist', 'priceline', 'terry white', 'doctor', 'medical', 'pathology', 'hospital', 'dental', 'optometrist', 'physio', 'chiro', 'bulk bill'],
  'Shopping':      ['target', 'kmart', 'big w', 'myer', 'david jones', 'jb hi-fi', 'harvey norman', 'officeworks', 'bunnings', 'amazon', 'ebay', 'apple store', 'the iconic', 'asos'],
  'Entertainment': ['cinema', 'event cinemas', 'hoyts', 'village cinemas', 'ticketek', 'ticketmaster', 'luna park', 'bowling', 'escape room', 'trampoline'],
  'Education':     ['university', 'tafe', 'school', 'udemy', 'coursera', 'bookshop', 'angus robertson', 'dymocks'],
  'Travel':        ['jetstar', 'qantas', 'virgin australia', 'rex airlines', 'airbnb', 'booking.com', 'hotel', 'motel', 'wotif', 'expedia'],
  'Personal Care': ['haircut', 'salon', 'barber', 'spa', 'massage', 'beauty', 'nail'],
  'BNPL':          ['afterpay', 'klarna', 'latitude', 'zip pay', 'zippay', 'humm', 'openpay'],
  'Salary':        ['salary', 'payroll', 'wages', 'pay credit', 'employer'],
  'Investment':    ['commsec', 'etoro', 'sharesies', 'superhero', 'self wealth', 'pearler', 'raiz', 'spaceship'],
  'Rent/Mortgage': ['rent ', 'rental payment', 'property ', 'mortgage'],
};

function guessCategory(description) {
  const desc = (description || '').toLowerCase();
  for (const [cat, kws] of Object.entries(CATEGORY_KEYWORDS)) {
    if (kws.some(k => desc.includes(k))) return cat;
  }
  return 'Other';
}

// ── Charts ────────────────────────────────────────────────────────────────────
const Charts = {};

function createChart(id, config) {
  if (Charts[id]) { Charts[id].destroy(); delete Charts[id]; }
  const el = document.getElementById(id);
  if (!el || typeof Chart === 'undefined') return null;
  Charts[id] = new Chart(el, config);
  return Charts[id];
}

function destroyChart(id) {
  if (Charts[id]) { Charts[id].destroy(); delete Charts[id]; }
}

// ── Toast ─────────────────────────────────────────────────────────────────────
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 350);
  }, 3200);
}

// ── Empty State ───────────────────────────────────────────────────────────────
function emptyState(icon, title, subtitle = '') {
  return `<div class="empty-state">
    <div class="empty-icon">${icon}</div>
    <div class="empty-title">${title}</div>
    ${subtitle ? `<div class="empty-sub">${subtitle}</div>` : ''}
  </div>`;
}

// ── Misc ──────────────────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function periodLabel(period) {
  return { week: 'This Week', month: 'This Month', year: 'This Year' }[period] || 'All Time';
}
