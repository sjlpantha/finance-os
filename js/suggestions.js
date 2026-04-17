// suggestions.js — Smart Suggestions

function renderSuggestions() {
  const el = document.getElementById('sec-suggestions');
  const period = FOS.period;
  const txs = filterByPeriod(FOS.transactions, period);

  const income   = txs.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0);
  const expenses = txs.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0);
  const savings  = income > 0 ? ((income - expenses) / income) * 100 : 0;
  const totalBnplOwed = FOS.bnpl.reduce((s, b) => s + Number(b.remaining || 0), 0);

  const suggestions = [];

  // 1. Savings rate
  if (income === 0) {
    suggestions.push({ type: 'info', icon: '💡', title: 'Add some income transactions', text: `No income recorded for ${periodLabel(period).toLowerCase()}. Add your salary or other income to get personalised suggestions.` });
  } else if (savings >= 20) {
    suggestions.push({ type: 'good', icon: '🎉', title: 'Great savings rate!', text: `You're saving ${savings.toFixed(1)}% of your income this ${period}. That's above the recommended 20% — keep it up!` });
  } else if (savings >= 10) {
    suggestions.push({ type: 'warn', icon: '📈', title: 'Good savings rate — room to improve', text: `Your savings rate is ${savings.toFixed(1)}%. Aim for 20%+ for long-term financial health. Consider reducing discretionary spending.` });
  } else {
    suggestions.push({ type: 'danger', icon: '⚠️', title: 'Low savings rate', text: `You're only saving ${savings.toFixed(1)}% of your income this ${period}. Try to reduce expenses in categories like Dining, Shopping, and Entertainment.` });
  }

  // 2. Credit card utilisation
  const creditCards = FOS.debts.filter(d => d.type === 'credit-card' && d.creditLimit);
  creditCards.forEach(card => {
    const util = (Number(card.balance) / Number(card.creditLimit)) * 100;
    if (util >= 80) {
      suggestions.push({ type: 'danger', icon: '💳', title: `High credit utilisation: ${escHtml(card.name)}`, text: `${card.name} is at ${util.toFixed(0)}% utilisation (${formatCurrency(card.balance)} of ${formatCurrency(card.creditLimit)} limit). High utilisation can hurt your credit score. Try to pay this down below 30%.` });
    } else if (util >= 50) {
      suggestions.push({ type: 'warn', icon: '💳', title: `Moderate credit utilisation: ${escHtml(card.name)}`, text: `${card.name} is at ${util.toFixed(0)}% utilisation. Keeping utilisation below 30% is ideal for your credit profile.` });
    }
  });

  // Also check account-tracked credit cards
  FOS.accounts.filter(a => a.type === 'credit' && a.creditLimit).forEach(card => {
    const util = (Math.abs(Number(card.balance)) / Number(card.creditLimit)) * 100;
    if (util >= 80) {
      suggestions.push({ type: 'danger', icon: '💳', title: `High utilisation: ${escHtml(card.name)}`, text: `Your ${card.name} account is at ${util.toFixed(0)}% utilisation. Pay this down to below 30% to improve your credit score.` });
    }
  });

  // 3. Debt focus recommendation
  const activeDebts = FOS.debts.filter(d => Number(d.balance) > 0);
  if (activeDebts.length > 0) {
    const avalancheTarget = [...activeDebts].sort((a, b) => Number(b.interestRate || 0) - Number(a.interestRate || 0))[0];
    const snowballTarget  = [...activeDebts].sort((a, b) => Number(a.balance) - Number(b.balance))[0];

    if (avalancheTarget.id === snowballTarget.id) {
      suggestions.push({ type: 'info', icon: '🎯', title: `Focus on ${escHtml(avalancheTarget.name)}`, text: `Both the avalanche and snowball methods agree — pay off ${avalancheTarget.name} first (${formatCurrency(avalancheTarget.balance)} at ${avalancheTarget.interestRate || 0}% p.a.). Pay at least the minimum on all other debts.` });
    } else {
      suggestions.push({ type: 'info', icon: '🎯', title: 'Debt payoff focus', text: `Avalanche method: Focus on ${escHtml(avalancheTarget.name)} (${avalancheTarget.interestRate || 0}% p.a.) — saves the most interest. Snowball method: Focus on ${escHtml(snowballTarget.name)} (${formatCurrency(snowballTarget.balance)}) — quickest win for motivation.` });
    }
  }

  // 4. BNPL warning
  if (totalBnplOwed > 0 && income > 0) {
    const bnplRatio = (totalBnplOwed / income) * 100;
    if (bnplRatio >= 50) {
      suggestions.push({ type: 'danger', icon: '🛍️', title: 'BNPL balances are very high', text: `Your BNPL total (${formatCurrency(totalBnplOwed)}) is ${bnplRatio.toFixed(0)}% of your ${period} income. This is a significant financial risk — avoid new BNPL purchases until balances are reduced.` });
    } else if (bnplRatio >= 25) {
      suggestions.push({ type: 'warn', icon: '🛍️', title: 'BNPL balances getting high', text: `Your BNPL total is ${formatCurrency(totalBnplOwed)}, which is ${bnplRatio.toFixed(0)}% of your income. Be cautious about taking on new BNPL commitments.` });
    } else {
      suggestions.push({ type: 'good', icon: '🛍️', title: 'BNPL balances are manageable', text: `Your BNPL total (${formatCurrency(totalBnplOwed)}) is ${bnplRatio.toFixed(0)}% of your income — within a reasonable range. Keep on top of your payment schedule.` });
    }
  }

  // 5. Credit card statement date warnings
  FOS.accounts.filter(a => a.type === 'credit' && a.statementDate && a.creditLimit).forEach(card => {
    const limit    = Number(card.creditLimit);
    const bal      = Math.abs(Number(card.balance || 0));
    const target   = Number(card.targetUtil) || 20;
    const toPay    = Math.max(0, bal - limit * (target / 100));
    const daysLeft = daysUntilDayOfMonth(Number(card.statementDate) - 1);
    if (daysLeft <= 7 && toPay > 0) {
      suggestions.push({ type: daysLeft <= 2 ? 'danger' : 'warn', icon: '📋', title: `${escHtml(card.name)} — statement in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}`, text: `Pay ${formatCurrency(toPay)} before the ${ordinal(Number(card.statementDate) - 1)} to keep utilisation at or below ${target}% when your statement generates. This protects your credit score.` });
    }
    const util = limit > 0 ? (bal / limit) * 100 : 0;
    if (util > 30 && daysLeft > 7) {
      suggestions.push({ type: 'info', icon: '📋', title: `${escHtml(card.name)} — utilisation at ${util.toFixed(0)}%`, text: `Your target is ${target}%. You have ${daysLeft} days before your ${ordinal(Number(card.statementDate))} statement date. Pay down ${formatCurrency(toPay)} before then to improve your credit score.` });
    }
  });

  // 5b. Upcoming bills
  const today = todayStr();
  const in7 = new Date(); in7.setDate(in7.getDate() + 7);
  const in7str = in7.toISOString().split('T')[0];
  const urgentBills = FOS.bills.filter(b => b.dueDate >= today && b.dueDate <= in7str);
  if (urgentBills.length > 0) {
    const total = urgentBills.reduce((s, b) => s + Number(b.amount), 0);
    suggestions.push({ type: 'warn', icon: '📅', title: `${urgentBills.length} bill${urgentBills.length!==1?'s':''} due this week`, text: `${urgentBills.map(b => b.name).join(', ')} — totalling ${formatCurrency(total)} — due within the next 7 days. Make sure you have enough in your account.` });
  }

  // 6. High spending categories
  const catMap = {};
  txs.filter(t => t.type === 'expense').forEach(t => {
    catMap[t.category] = (catMap[t.category] || 0) + Number(t.amount);
  });
  const RECOMMENDED_PCT = { 'Dining': 5, 'Entertainment': 5, 'Shopping': 5, 'Subscriptions': 3 };
  if (expenses > 0) {
    Object.entries(RECOMMENDED_PCT).forEach(([cat, recPct]) => {
      if (catMap[cat]) {
        const pct = (catMap[cat] / expenses) * 100;
        if (pct > recPct * 2) {
          suggestions.push({ type: 'warn', icon: '🏷️', title: `High ${cat} spending`, text: `${cat} is ${pct.toFixed(0)}% of your expenses (${formatCurrency(catMap[cat])}). The recommended budget is ≤${recPct}%. Consider cutting back.` });
        }
      }
    });
  }

  // 7. No accounts or data
  if (FOS.accounts.length === 0) {
    suggestions.push({ type: 'info', icon: '🏦', title: 'Start by adding your accounts', text: 'Add your bank accounts, credit cards, and loans to unlock personalised insights and suggestions.' });
  }

  if (suggestions.length === 0) {
    suggestions.push({ type: 'good', icon: '✅', title: 'All looking good!', text: 'Your finances are in great shape for this period. Keep up the good work!' });
  }

  el.innerHTML = `
  <div class="section-header">
    <h2>Smart Suggestions <span class="text-muted text-sm" style="font-weight:400">${periodLabel(period)}</span></h2>
  </div>
  <p class="text-muted mb-4">Personalised recommendations based on your actual financial data.</p>
  <div>
    ${suggestions.map(s => `
    <div class="suggestion-item ${s.type}">
      <div class="suggestion-icon">${s.icon}</div>
      <div class="suggestion-body">
        <div class="suggestion-title">${s.title}</div>
        <div class="suggestion-text">${s.text}</div>
      </div>
    </div>`).join('')}
  </div>
  `;
}
