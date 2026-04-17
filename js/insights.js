// insights.js — Insights section

function renderInsights() {
  const el = document.getElementById('sec-insights');
  const period = FOS.period;
  const txs = filterByPeriod(FOS.transactions, period);

  const income   = txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expenses = txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
  const savings  = income > 0 ? ((income - expenses) / income) * 100 : 0;

  // Category breakdown
  const catMap = {};
  txs.filter(t => t.type === 'expense').forEach(t => {
    catMap[t.category] = (catMap[t.category] || 0) + Number(t.amount);
  });
  const catEntries = Object.entries(catMap).sort((a, b) => b[1] - a[1]);

  // Recommended budget percentages (50/30/20 style)
  const RECOMMENDED = {
    'Rent/Mortgage': 30, 'Groceries': 12, 'Transport': 10,
    'Utilities': 5, 'Insurance': 5, 'Health': 3,
    'Dining': 5, 'Entertainment': 5, 'Shopping': 5,
    'Subscriptions': 3, 'Personal Care': 2, 'Other': 15,
  };

  // Health score
  const totalDebt = FOS.debts.reduce((s, d) => s + Number(d.balance || 0), 0)
                  + FOS.bnpl.reduce((s, b) => s + Number(b.remaining || 0), 0)
                  + FOS.accounts.filter(a => ['credit','loan','bnpl-account'].includes(a.type)).reduce((s, a) => s + Math.abs(Number(a.balance || 0)), 0);
  const debtToIncome = income > 0 ? totalDebt / income : 0;
  const healthScore = computeHealthScore(savings, debtToIncome, expenses, income);

  // Trend data — last 6 months
  const trendData = buildTrend();

  el.innerHTML = `
  <div class="section-header">
    <h2>Insights <span class="text-muted text-sm" style="font-weight:400">${periodLabel(period)}</span></h2>
  </div>

  <div class="grid-2" style="margin-bottom:24px">
    <!-- Health Score -->
    <div class="card">
      <div class="card-header"><h3>&#127919; Financial Health Score</h3></div>
      <div class="health-score-ring">
        <div class="health-score-val" style="color:${healthColor(healthScore)}">${healthScore}</div>
        <div class="health-score-label">out of 100</div>
        <div class="health-grade" style="color:${healthColor(healthScore)}">${healthGrade(healthScore)}</div>
      </div>
      <div style="margin-top:16px">
        ${healthBreakdown(savings, debtToIncome, expenses, income)}
      </div>
    </div>

    <!-- Savings Rate -->
    <div class="card">
      <div class="card-header"><h3>&#128200; Savings Rate</h3></div>
      <div style="text-align:center;padding:20px 0">
        <div style="font-size:2.5rem;font-weight:800;color:${savings >= 20 ? 'var(--green)' : savings >= 10 ? 'var(--yellow)' : 'var(--red)'}">${savings.toFixed(1)}%</div>
        <div class="text-muted text-sm">${savings >= 20 ? 'Excellent savings rate!' : savings >= 10 ? 'Good, aim for 20%+' : 'Try to increase your savings rate'}</div>
      </div>
      <div class="progress-bar">
        <div class="progress-fill ${savings >= 20 ? 'fill-green' : savings >= 10 ? 'fill-yellow' : 'fill-red'}" style="width:${Math.min(100, savings)}%"></div>
      </div>
      <div class="flex justify-between text-sm text-muted" style="margin-top:6px">
        <span>Income: ${formatCurrency(income)}</span>
        <span>Expenses: ${formatCurrency(expenses)}</span>
      </div>
    </div>
  </div>

  <!-- Spending Trend -->
  <div class="card chart-card" style="margin-bottom:24px">
    <div class="card-header"><h3>&#128202; Spending Trend (Last 6 Months)</h3></div>
    ${trendData.labels.length === 0
      ? emptyState('📈', 'Not enough data yet', 'Add transactions to see your spending trend.')
      : `<div class="chart-wrap" style="height:240px"><canvas id="chart-trend"></canvas></div>`}
  </div>

  <!-- Category Breakdown vs Budget -->
  <div class="card">
    <div class="card-header"><h3>&#127811; Spending by Category</h3></div>
    ${catEntries.length === 0
      ? emptyState('🏷️', 'No expense data', `No expenses recorded for ${periodLabel(period).toLowerCase()}.`)
      : catEntries.map(([cat, amount]) => {
        const pct = expenses > 0 ? (amount / expenses) * 100 : 0;
        const recPct = RECOMMENDED[cat];
        const over = recPct && pct > recPct;
        return `<div style="margin-bottom:14px">
          <div class="cat-row">
            <div class="cat-dot" style="background:${getCategoryColor(cat)}"></div>
            <div class="cat-label">${escHtml(cat)}</div>
            ${recPct ? `<span class="badge ${over ? 'badge-red' : 'badge-green'}" style="margin-right:8px">${over ? '↑ over' : '✓ ok'}</span>` : ''}
            <div class="cat-amount">${formatCurrency(amount)}</div>
            <div class="text-muted text-sm" style="width:50px;text-align:right">${pct.toFixed(1)}%</div>
          </div>
          <div class="progress-bar">
            <div class="progress-fill" style="width:${Math.min(100, pct)}%;background:${getCategoryColor(cat)}"></div>
          </div>
          ${recPct ? `<div class="text-muted text-sm" style="margin-top:3px">Recommended: ≤${recPct}% of expenses</div>` : ''}
        </div>`;
      }).join('')}
  </div>
  `;

  // Trend chart
  if (trendData.labels.length > 0) {
    requestAnimationFrame(() => {
      createChart('chart-trend', {
        type: 'bar',
        data: {
          labels: trendData.labels,
          datasets: [
            {
              label: 'Income',
              data: trendData.income,
              backgroundColor: 'rgba(34,197,94,.7)',
              borderRadius: 4,
            },
            {
              label: 'Expenses',
              data: trendData.expenses,
              backgroundColor: 'rgba(239,68,68,.7)',
              borderRadius: 4,
            },
          ],
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: '#94a3b8', font: { size: 11 } } },
            tooltip: { callbacks: { label: ctx => ` ${formatCurrency(ctx.raw)}` } },
          },
          scales: {
            x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(51,65,85,.5)' } },
            y: { ticks: { color: '#94a3b8', callback: v => '$' + (v/1000).toFixed(0) + 'k' }, grid: { color: 'rgba(51,65,85,.5)' } },
          },
        },
      });
    });
  }
}

function buildTrend() {
  const now = new Date();
  const labels = [];
  const income = [];
  const expenses = [];

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const start = d.toISOString().split('T')[0];
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0).toISOString().split('T')[0];
    const month = d.toLocaleDateString('en-AU', { month: 'short', year: '2-digit' });
    const txs = FOS.transactions.filter(t => t.date >= start && t.date <= end);
    labels.push(month);
    income.push(txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0));
    expenses.push(txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0));
  }

  const hasData = income.some(v => v > 0) || expenses.some(v => v > 0);
  return hasData ? { labels, income, expenses } : { labels: [], income: [], expenses: [] };
}

function computeHealthScore(savingsRate, debtToIncome, expenses, income) {
  let score = 100;

  // Savings rate (up to -40 penalty)
  if (savingsRate < 0)  score -= 40;
  else if (savingsRate < 5)  score -= 30;
  else if (savingsRate < 10) score -= 20;
  else if (savingsRate < 20) score -= 10;

  // Debt to income (monthly income vs total debt)
  if (debtToIncome > 10) score -= 30;
  else if (debtToIncome > 5) score -= 20;
  else if (debtToIncome > 2) score -= 10;

  // Spending vs income
  if (income > 0 && expenses > income) score -= 20;
  else if (income > 0 && expenses > income * 0.95) score -= 10;

  return Math.max(0, Math.min(100, Math.round(score)));
}

function healthColor(score) {
  if (score >= 75) return 'var(--green)';
  if (score >= 50) return 'var(--yellow)';
  return 'var(--red)';
}

function healthGrade(score) {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 50) return 'Fair';
  if (score >= 30) return 'Needs Attention';
  return 'Critical';
}

function healthBreakdown(savingsRate, dti, expenses, income) {
  const items = [
    { label: 'Savings rate', value: `${savingsRate.toFixed(1)}%`, ok: savingsRate >= 20 },
    { label: 'Debt-to-income', value: dti.toFixed(1) + 'x', ok: dti < 2 },
    { label: 'Living within means', value: income > 0 ? (expenses <= income ? 'Yes' : 'No') : 'N/A', ok: income > 0 && expenses <= income },
  ];
  return items.map(it => `<div class="flex items-center justify-between" style="padding:6px 0;border-bottom:1px solid rgba(51,65,85,.5)">
    <span class="text-sm">${it.label}</span>
    <span class="badge ${it.ok ? 'badge-green' : 'badge-red'}">${escHtml(String(it.value))}</span>
  </div>`).join('');
}
