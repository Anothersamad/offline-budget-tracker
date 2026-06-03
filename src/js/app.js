/**
 * Main application controller.
 * Initializes modules and handles user actions.
 */
const App = {
  async init() {
    try {
      // Initialize database
      await BudgetDB.init();

      // Initialize UI
      UI.init();

      // Initialize sync
      SyncManager.init();

      // Load data
      await this.refresh();

      // Setup form handlers
      this.setupForms();

      // Setup report period change
      document.getElementById('reportPeriod').addEventListener('change', () => {
        this.refreshReports();
      });

      console.log('Budget Tracker initialized successfully');
    } catch (err) {
      console.error('Failed to initialize app:', err);
      UI.showToast('Error initializing app. Please refresh.');
    }
  },

  setupForms() {
    // Transaction form
    document.getElementById('transactionForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.addTransaction();
    });

    // Budget form
    document.getElementById('budgetForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.addBudget();
    });
  },

  async addTransaction() {
    const description = document.getElementById('txDescription').value.trim();
    const amount = document.getElementById('txAmount').value;
    const type = document.getElementById('txType').value;
    const category = document.getElementById('txCategory').value;
    const date = document.getElementById('txDate').value;

    if (!description || !amount || !date) {
      UI.showToast('Please fill in all fields');
      return;
    }

    try {
      await BudgetDB.addTransaction({
        description,
        amount: parseFloat(amount),
        type,
        category,
        date
      });

      // Reset form
      document.getElementById('txDescription').value = '';
      document.getElementById('txAmount').value = '';
      document.getElementById('txDate').value = new Date().toISOString().split('T')[0];

      // Refresh display
      await this.refresh();

      UI.showToast(`${type === 'income' ? 'Income' : 'Expense'} added!`);

      // Attempt sync
      SyncManager.attemptSync();
    } catch (err) {
      console.error('Error adding transaction:', err);
      UI.showToast('Error saving transaction');
    }
  },

  async deleteTransaction(id) {
    try {
      await BudgetDB.deleteTransaction(id);
      await this.refresh();
      UI.showToast('Transaction deleted');
      SyncManager.attemptSync();
    } catch (err) {
      console.error('Error deleting transaction:', err);
      UI.showToast('Error deleting transaction');
    }
  },

  async addBudget() {
    const category = document.getElementById('budgetCategory').value;
    const amount = document.getElementById('budgetAmount').value;

    if (!amount) {
      UI.showToast('Please enter a budget amount');
      return;
    }

    try {
      await BudgetDB.setBudget(category, parseFloat(amount));
      document.getElementById('budgetAmount').value = '';
      await this.refresh();
      UI.showToast('Budget set!');
      SyncManager.attemptSync();
    } catch (err) {
      console.error('Error setting budget:', err);
      UI.showToast('Error saving budget');
    }
  },

  async deleteBudget(category) {
    try {
      await BudgetDB.deleteBudget(category);
      await this.refresh();
      UI.showToast('Budget removed');
      SyncManager.attemptSync();
    } catch (err) {
      console.error('Error deleting budget:', err);
      UI.showToast('Error removing budget');
    }
  },

  async refresh() {
    const transactions = await BudgetDB.getAllTransactions();
    const budgets = await BudgetDB.getAllBudgets();

    UI.renderSummary(transactions);
    UI.renderTransactions(transactions);
    UI.renderBudgets(budgets, transactions);
  },

  async refreshReports() {
    const transactions = await BudgetDB.getAllTransactions();
    const period = document.getElementById('reportPeriod').value;
    UI.renderReports(transactions, period);
  }
};

// Start app when DOM is ready
document.addEventListener('DOMContentLoaded', () => App.init());
