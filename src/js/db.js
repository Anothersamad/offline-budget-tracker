/**
 * IndexedDB wrapper for offline-first storage.
 * Stores transactions, budgets, and sync queue.
 */
const DB_NAME = 'BudgetTrackerDB';
const DB_VERSION = 1;

const BudgetDB = {
  db: null,

  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Transactions store
        if (!db.objectStoreNames.contains('transactions')) {
          const txStore = db.createObjectStore('transactions', { keyPath: 'id' });
          txStore.createIndex('type', 'type', { unique: false });
          txStore.createIndex('category', 'category', { unique: false });
          txStore.createIndex('date', 'date', { unique: false });
          txStore.createIndex('synced', 'synced', { unique: false });
        }

        // Budgets store
        if (!db.objectStoreNames.contains('budgets')) {
          db.createObjectStore('budgets', { keyPath: 'category' });
        }

        // Sync queue for pending changes
        if (!db.objectStoreNames.contains('syncQueue')) {
          const syncStore = db.createObjectStore('syncQueue', { keyPath: 'id', autoIncrement: true });
          syncStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  },

  // Generate unique ID
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
  },

  // --- Transactions ---

  async addTransaction(transaction) {
    const tx = {
      id: this.generateId(),
      ...transaction,
      createdAt: Date.now(),
      synced: false
    };

    await this._put('transactions', tx);
    await this._addToSyncQueue('add', 'transactions', tx);
    return tx;
  },

  async deleteTransaction(id) {
    await this._delete('transactions', id);
    await this._addToSyncQueue('delete', 'transactions', { id });
  },

  async getAllTransactions() {
    return this._getAll('transactions');
  },

  async getTransactionsByDateRange(startDate, endDate) {
    const all = await this._getAll('transactions');
    return all.filter(tx => tx.date >= startDate && tx.date <= endDate);
  },

  // --- Budgets ---

  async setBudget(category, amount) {
    const budget = { category, amount, updatedAt: Date.now() };
    await this._put('budgets', budget);
    await this._addToSyncQueue('set', 'budgets', budget);
    return budget;
  },

  async deleteBudget(category) {
    await this._delete('budgets', category);
    await this._addToSyncQueue('delete', 'budgets', { category });
  },

  async getAllBudgets() {
    return this._getAll('budgets');
  },

  // --- Sync Queue ---

  async _addToSyncQueue(action, store, data) {
    const entry = {
      action,
      store,
      data,
      timestamp: Date.now()
    };
    await this._put('syncQueue', entry);
  },

  async getSyncQueue() {
    return this._getAll('syncQueue');
  },

  async clearSyncQueue() {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('syncQueue', 'readwrite');
      const store = tx.objectStore('syncQueue');
      const request = store.clear();
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },

  async markTransactionSynced(id) {
    const tx = await this._get('transactions', id);
    if (tx) {
      tx.synced = true;
      await this._put('transactions', tx);
    }
  },

  // --- Generic DB operations ---

  _put(storeName, data) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const request = store.put(data);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  _get(storeName, key) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const request = store.get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  },

  _getAll(storeName) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error);
    });
  },

  _delete(storeName, key) {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const request = store.delete(key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
};
