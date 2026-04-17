// dashboard.js — Dashboard / Home

function renderDashboard() {
  const el = document.getElementById('sec-dashboard');
  const period = FOS.period;
  const txs = filterByPeriod(FOS.transactions, period);

  const income   = txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expenses = txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
  const net      = income - expenses;
  const totalDebt = FOS.debts.reduce((s, d) => s + Number(d.balance || 0), 0)
                  + FOS.bnpl.reduce((s, b) => s + Number(b.remaining || 0), 0);

  const totalAssets = FOS.accounts
    .filter(a => ['everyday','savings','offset','investment'].includes(a.type))
    .reduce((s, a) => s + Number(a.balance || 0), 0);
  const totalLiab = FOS.accounts
    .filter(a => ['credit','loan','bnpl-account'].includes(a.type))
    .reduce((s, a) => s + Math.abs(Number(a.balance || 0)), 0);
  const netWorth = totalAssets - totalLiab;

  // Category breakdown
  const expenseTxs = txs.filter(t => t.type === 'expense');
  const catMap = {};
  expenseTxs.forEach(t => {
    catMap[t.category] = (catMap[t.category] || 0) + Number(t.amount);
  });
  const catEntries = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 6);

  // Upcoming bills
  const today = todayStr();
  const in30 = new Date(); in30.setDate(in30.getDate() + 30);
  const in30str = in30.toISOString().split('T')[0];
  const upcomingBills = FOS.bills
    .filter(b => b.dueDate >= today && b.dueDate <= in30str)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 4);

  const recentTxs = [...FOS.transactions].slice(0, 8);

  el.innerHTML = `
  <div class="section-header">
    <h2>Dashboard <span class="text-muted text-sm" style="font-weight:400">${periodLabel(period)}</span></h2>
  </div>

  <!-- Stats -->
  <div class="stats-grid">
    <div class="card stat-card">
      <div class="stat-label">Total Income</div>
      <div class="stat-value green">${formatCurrency(income)}</div>
    </div>
    <div class="card stat-card">
      <div class="stat-label">Total Expenses</div>
      <div class="stat-value red">${formatCurrency(expenses)}</div>
    </div>
    <div class="card stat-card">
      <div class="stat-label">Net Balance</div>
      <div class="stat-value ${net >= 0 ? 'green' : 'red'}">${formatCurrency(net)}</div>
    </div>
    <div class="card stat-card">
      <div class="stat-label">Total Debt</div>
      <div class="stat-value ${totalDebt > 0 ? 'red' : 'green'}">${formatCurrency(totalDebt)}</div>
    </div>
  </div>

  <!-- Net Worth -->
  <div class="card net-worth-card" style="margin-bottom:24px">
    <div class="flex items-center justify-between">
      <div>
        <div class="stat-label">Net Worth</div>
        <div class="stat-value ${netWorth >= 0 ? 'green' : 'red'}" style="font-size:2rem">${formatCurrency(netWorth)}</div>
      </div>
      <div style="text-align:right">
        <div class="text-muted text-sm">Assets: <strong class="text-green">${formatCurrency(totalAssets)}</strong></div>
        <div class="text-muted text-sm">Liabilities: <strong class="text-red">${formatCurrency(totalLiab + totalDebt)}</strong></div>
      </div>
    </div>
  </div>

  <div class="grid-2">
    <!-- Spending Breakdown -->
    <div class="card chart-card">
      <div class="card-header"><h3>Spending by Category</h3></div>
      ${catEntries.length === 0
        ? emptyState('🍩', 'No expense data', `No expenses recorded for ${periodLabel(period).toLowerCase()}.`)
        : `<div class="chart-wrap"><canvas id="chart-cat-dash"></canvas></div>`}
    </div>

    <!-- Upcoming Bills -->
    <div class="card">
      <div class="card-header">
        <h3>&#128197; Upcoming Bills</h3>
        <a href="#" class="btn btn-ghost btn-sm" data-section="bills">View all</a>
      </div>
      ${upcomingBills.length === 0
        ? emptyState('✅', 'No bills due soon', 'Nothing due in the next 30 days.')
        : upcomingBills.map(b => {
          const days = daysUntil(b.dueDate);
          const color = days <= 3 ? 'var(--red)' : days <= 7 ? 'var(--yellow)' : 'var(--green)';
          return `<div class="bill-item">
            <div class="bill-dot" style="background:${color}"></div>
            <div class="bill-info">
              <div class="bill-name">${escHtml(b.name)}</div>
              <div class="bill-meta">${escHtml(b.category)}</div>
            </div>
            <div class="bill-right">
              <div class="bill-amount">${formatCurrency(b.amount)}</div>
              <div class="bill-due" style="color:${color}">${days === 0 ? 'Today' : `In ${days} day${days!==1?'s':''}`}</div>
            </div>
          </div>`;
        }).join('')}
    </div>
  </div>

  <!-- Recent Transactions -->
  <div class="card">
    <div class="card-header">
      <h3>Recent Transactions</h3>
      <a href="#" class="btn btn-ghost btn-sm" data-section="transactions">View all</a>
    </div>
    ${recentTxs.length === 0
      ? emptyState('📄', 'No transactions yet', 'Add your first transaction to get started.')
      : `<div class="table-wrap"><table>
          <thead><tr>
            <th>Date</th><th>Description</th><th>Category</th><th>Type</th><th style="text-align:right">Amount</th>
          </tr></thead>
          <tbody>
            ${recentTxs.map(t => `<tr>
              <td>${formatDate(t.date)}</td>
              <td style="font-weight:500">${escHtml(t.description)}</td>
              <td><span class="badge badge-blue" style="background:${getCategoryColor(t.category)}22;color:${getCategoryColor(t.category)}">${escHtml(t.category)}</span></td>
              <td><span class="badge badge-${t.type}">${t.type}</span></td>
              <td style="text-align:right;font-weight:600" class="${t.type==='income'?'text-green':t.type==='expense'?'text-red':''}">${t.type==='income'?'+':''}${formatCurrency(t.amount)}</td>
            </tr>`).join('')}
          </tbody>
        </table></div>`}
  </div>
  `;

  // Category donut chart
  if (catEntries.length > 0) {
    requestAnimationFrame(() => {
      createChart('chart-cat-dash', {
        type: 'doughnut',
        data: {
          labels: catEntries.map(([c]) => c),
          datasets: [{
            data: catEntries.map(([, v]) => v),
            backgroundColor: catEntries.map(([c]) => getCategoryColor(c)),
            borderWidth: 2,
            borderColor: '#1e293b',
          }],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: {
            legend: { position: 'right', labels: { color: '#94a3b8', font: { size: 11 }, boxWidth: 12, padding: 10 } },
            tooltip: { callbacks: { label: ctx => ` ${formatCurrency(ctx.raw)}` } },
          },
          cutout: '65%',
        },
      });
    });
  }

  // Quick nav links
  el.querySelectorAll('[data-section]').forEach(a =>
    a.addEventListener('click', e => { e.preventDefault(); navigateTo(a.dataset.section); }));
}
