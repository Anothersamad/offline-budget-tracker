/**
 * Sync manager — handles background sync when online.
 * Uses the Background Sync API where available, falls back to online/offline events.
 */
const SyncManager = {
  syncEndpoint: null, // Set this to your API endpoint when backend is available
  isSyncing: false,

  init() {
    // Listen for online/offline events
    window.addEventListener('online', () => this.onOnline());
    window.addEventListener('offline', () => this.onOffline());

    // Register background sync if supported
    if ('serviceWorker' in navigator && 'SyncManager' in window) {
      this.registerBackgroundSync();
    }

    // Initial status update
    this.updateStatus(navigator.onLine);

    // Try syncing if we come online
    if (navigator.onLine) {
      this.attemptSync();
    }
  },

  onOnline() {
    this.updateStatus(true);
    this.attemptSync();
    UI.showToast('Back online! Syncing data...');
  },

  onOffline() {
    this.updateStatus(false);
    UI.showToast('You\'re offline. Changes saved locally.');
  },

  updateStatus(isOnline) {
    const dot = document.querySelector('.status-dot');
    const text = document.querySelector('.status-text');

    if (this.isSyncing) {
      dot.className = 'status-dot syncing';
      text.textContent = 'Syncing...';
    } else if (isOnline) {
      dot.className = 'status-dot online';
      text.textContent = 'Online';
    } else {
      dot.className = 'status-dot offline';
      text.textContent = 'Offline';
    }
  },

  async registerBackgroundSync() {
    try {
      const registration = await navigator.serviceWorker.ready;
      await registration.sync.register('sync-transactions');
      console.log('Background sync registered');
    } catch (err) {
      console.log('Background sync not available:', err.message);
    }
  },

  async attemptSync() {
    if (!navigator.onLine || this.isSyncing) return;
    if (!this.syncEndpoint) {
      // No backend configured — just mark as synced locally
      await this.markAllSynced();
      return;
    }

    this.isSyncing = true;
    this.updateStatus(true);

    try {
      const queue = await BudgetDB.getSyncQueue();

      if (queue.length === 0) {
        this.isSyncing = false;
        this.updateStatus(true);
        return;
      }

      // Send queued changes to server
      const response = await fetch(this.syncEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ changes: queue })
      });

      if (response.ok) {
        // Clear sync queue after successful sync
        await BudgetDB.clearSyncQueue();

        // Mark all transactions as synced
        await this.markAllSynced();

        console.log(`Synced ${queue.length} changes to server`);
        UI.showToast(`Synced ${queue.length} changes`);
      } else {
        console.error('Sync failed:', response.statusText);
      }
    } catch (err) {
      console.error('Sync error:', err);
    } finally {
      this.isSyncing = false;
      this.updateStatus(navigator.onLine);
    }
  },

  async markAllSynced() {
    try {
      const transactions = await BudgetDB.getAllTransactions();
      for (const tx of transactions) {
        if (!tx.synced) {
          await BudgetDB.markTransactionSynced(tx.id);
        }
      }
      await BudgetDB.clearSyncQueue();
    } catch (err) {
      console.error('Error marking as synced:', err);
    }
  },

  // Get pending sync count
  async getPendingCount() {
    try {
      const queue = await BudgetDB.getSyncQueue();
      return queue.length;
    } catch (err) {
      return 0;
    }
  }
};
