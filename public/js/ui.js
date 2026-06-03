/**
 * UI module — handles DOM updates and user interactions.
 */
const UI = {
  // Category icons & colors
  categoryConfig: {
    food: { icon: '🍽️', color: '#ea4335' },
    transport: { icon: '🚌', color: '#4285f4' },
    utilities: { icon: '💡', color: '#fbbc04' },
    health: { icon: '🏥', color: '#34a853' },
    education: { icon: '📚', color: '#a142f4' },
    entertainment: { icon: '🎬', color: '#ff6d01' },
    shopping: { icon: '🛒', color: '#e91e63' },
    housing: { icon: '🏠', color: '#00bcd4' },
    salary: { icon: '💰', color: '#4caf50' },
    business: { icon: '💼', color: '#607d8b' },
    other: { icon: '📌', color: '#9e9e9e' }
  },

  init() {
    this.setupTabs();
    this.setupDateDefault();
  },

  setupTabs() {
    const tabs = document.querySelectorAll('.tab-btn');
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

        tab.classList.add('active');
        const target = document.getElementById(`tab-${tab.dataset.tab}`);
        if (target) target.classList.add('active');

        // Refresh reports when switching to reports tab
        if (tab.dataset.tab === 'reports') {
          App.refreshReports();
        }
      });
    });
  },

  setupDateDefault() {
    const dateInput = document.getElementById('txDate');
    if (dateInput) {
      dateInput.value = new Date().toISOString().split('T')[0];
    }
  },

  // --- Render Transactions ---

  renderTransactions(transactions) {
    const list = document.getElementById('transactionList');
    if (!transactions || transactions.length === 0) {
      list.innerHTML = '<p class="empty-state">No transactions yet. Add one above!</p>';
      return;
    }

    // Sort by date (newest first), then by createdAt
    const sorted = [...transactions].sort((a, b) => {
      if (b.date !== a.date) return b.date.localeCompare(a.date);
      return b.createdAt - a.createdAt;
    });

    list.innerHTML = sorted.map(tx => this._transactionHTML(tx)).join('');

    // Attach delete handlers
    list.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.dataset.id;
        App.deleteTransaction(id);
      });
    });
  },

  _transactionHTML(tx) {
    const config = this.categoryConfig[tx.category] || this.categoryConfig.other;
    const amountClass = tx.type === 'income' ? 'income' : 'expense';
    const sign = tx.type === 'income' ? '+' : '-';
    const pendingClass = tx.synced ? '' : 'tx-pending';

    return `
      <div class="transaction-item ${pendingClass}">
        <div class="tx-icon ${amountClass}">${config.icon}</div>
        <div class="tx-details">
          <div class="tx-description">${this._escapeHtml(tx.description)}</div>
          <div class="tx-meta">${tx.category} • ${this._formatDate(tx.date)}</div>
        </div>
        <div class="tx-amount ${amountClass}">${sign}₦${this._formatNumber(tx.amount)}</div>
        <div class="tx-actions">
          <button class="btn-delete" data-id="${tx.id}" aria-label="Delete">🗑️</button>
        </div>
      </div>
    `;
  },

  // --- Render Summary ---

  renderSummary(transactions) {
    const income = transactions
      .filter(tx => tx.type === 'income')
      .reduce((sum, tx) => sum + parseFloat(tx.amount), 0);

    const expenses = transactions
      .filter(tx => tx.type === 'expense')
      .reduce((sum, tx) => sum + parseFloat(tx.amount), 0);

    const balance = income - expenses;

    document.getElementById('totalIncome').textContent = `₦${this._formatNumber(income)}`;
    document.getElementById('totalExpenses').textContent = `₦${this._formatNumber(expenses)}`;
    document.getElementById('totalBalance').textContent = `₦${this._formatNumber(balance)}`;
  },

  // --- Render Budgets ---

  renderBudgets(budgets, transactions) {
    const list = document.getElementById('budgetList');
    if (!budgets || budgets.length === 0) {
      list.innerHTML = '<p class="empty-state">No budgets set. Create one above!</p>';
      return;
    }

    // Get current month's expenses by category
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

    const monthExpenses = transactions.filter(
      tx => tx.type === 'expense' && tx.date >= monthStart && tx.date <= monthEnd
    );

    list.innerHTML = budgets.map(budget => {
      const spent = monthExpenses
        .filter(tx => tx.category === budget.category)
        .reduce((sum, tx) => sum + parseFloat(tx.amount), 0);

      return this._budgetHTML(budget, spent);
    }).join('');

    // Attach delete handlers
    list.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const category = e.currentTarget.dataset.category;
        App.deleteBudget(category);
      });
    });
  },

  _budgetHTML(budget, spent) {
    const percent = Math.min((spent / budget.amount) * 100, 100);
    let barClass = '';
    if (percent >= 90) barClass = 'danger';
    else if (percent >= 70) barClass = 'warning';

    const config = this.categoryConfig[budget.category] || this.categoryConfig.other;

    return `
      <div class="budget-item">
        <div class="budget-header">
          <span class="budget-category">${config.icon} ${budget.category}</span>
          <span class="budget-amounts">₦${this._formatNumber(spent)} / ₦${this._formatNumber(budget.amount)}</span>
        </div>
        <div class="budget-progress">
          <div class="budget-progress-bar ${barClass}" style="width: ${percent}%"></div>
        </div>
        <div class="budget-actions">
          <button class="btn-delete" data-category="${budget.category}" aria-label="Delete budget">🗑️</button>
        </div>
      </div>
    `;
  },

  // --- Render Reports ---

  renderReports(transactions, period) {
    const breakdown = document.getElementById('reportBreakdown');
    const { startDate, endDate } = this._getPeriodRange(period);

    const filtered = transactions.filter(
      tx => tx.type === 'expense' && tx.date >= startDate && tx.date <= endDate
    );

    if (filtered.length === 0) {
      breakdown.innerHTML = '<p class="empty-state">No expenses in this period.</p>';
      return;
    }

    // Group by category
    const grouped = {};
    let total = 0;
    filtered.forEach(tx => {
      const cat = tx.category;
      if (!grouped[cat]) grouped[cat] = 0;
      grouped[cat] += parseFloat(tx.amount);
      total += parseFloat(tx.amount);
    });

    // Sort by amount descending
    const sorted = Object.entries(grouped).sort((a, b) => b[1] - a[1]);

    breakdown.innerHTML = sorted.map(([category, amount]) => {
      const config = this.categoryConfig[category] || this.categoryConfig.other;
      const percent = ((amount / total) * 100).toFixed(1);
      return `
        <div class="breakdown-item">
          <div class="breakdown-color" style="background: ${config.color}"></div>
          <span class="breakdown-label">${config.icon} ${category}</span>
          <span class="breakdown-amount">₦${this._formatNumber(amount)}</span>
          <span class="breakdown-percent">${percent}%</span>
        </div>
      `;
    }).join('');

    // Draw chart
    ChartRenderer.drawPieChart(sorted, total);
  },

  // --- Toast ---

  showToast(message, duration = 3000) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), duration);
  },

  // --- Helpers ---

  _formatNumber(num) {
    return parseFloat(num).toLocaleString('en-NG', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
  },

  _formatDate(dateStr) {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
  },

  _escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  },

  _getPeriodRange(period) {
    const now = new Date();
    let startDate, endDate;

    switch (period) {
      case 'week': {
        const start = new Date(now);
        start.setDate(now.getDate() - now.getDay());
        startDate = start.toISOString().split('T')[0];
        endDate = now.toISOString().split('T')[0];
        break;
      }
      case 'month': {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
        break;
      }
      case 'year': {
        startDate = `${now.getFullYear()}-01-01`;
        endDate = `${now.getFullYear()}-12-31`;
        break;
      }
      default: {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        endDate = now.toISOString().split('T')[0];
      }
    }

    return { startDate, endDate };
  }
};
