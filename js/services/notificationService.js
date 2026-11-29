/**
 * Inventory notifications (header bell + dashboard).
 * Derived from product quantities — refreshed automatically whenever
 * products or receipts change, or the alert threshold is adjusted.
 */
import { productService } from './productService.js';
import { employeeService } from './employeeService.js';
import { appState } from '../state/appState.js';
import { bus, EVENTS } from '../state/eventBus.js';
import { getStockStatus, lowStockProducts } from '../utils/stock.js';

function buildNotifications(products, threshold) {
  return lowStockProducts(products, threshold).map((p) => {
    const status = getStockStatus(p.quantity);
    const out = p.quantity === 0;
    return {
      id: `stock-${p.id}-${status.key}`,
      productId: p.id,
      tone: status.tone,
      title: out ? `${p.name} is out of stock` : `${p.name} is running low`,
      detail: out ? 'Reorder immediately' : `Only ${p.quantity} unit${p.quantity === 1 ? '' : 's'} remaining`,
    };
  });
}

export const notificationService = {
  async refresh() {
    if (appState.get().currentUser?.access !== 'admin') return; // stock alerts & approvals are admin features
    try {
      const [products, pending] = await Promise.all([
        productService.getProducts(),
        employeeService.getEmployees({ role: 'pending' }), // 🔌 GET /api/employees?role=pending
      ]);
      appState.set({ notifications: buildNotifications(products, appState.get().lowStockThreshold), pendingUsers: pending.length });
    } catch (err) {
      console.warn('[notifications] refresh failed:', err.message);
    }
  },

  markAllSeen() {
    const { notifications, seenNotificationIds } = appState.get();
    appState.set({ seenNotificationIds: [...new Set([...seenNotificationIds, ...notifications.map((n) => n.id)])].slice(-200) });
  },

  unseenCount() {
    const { notifications, seenNotificationIds } = appState.get();
    const seen = new Set(seenNotificationIds);
    return notifications.filter((n) => !seen.has(n.id)).length;
  },

  init() {
    bus.on(EVENTS.DATA_CHANGED, ({ entity }) => {
      if (entity === 'Product' || entity === 'Receipt' || entity === 'Employee') this.refresh();
    });
    let lastThreshold = appState.get().lowStockThreshold;
    appState.subscribe((s) => {
      if (s.lowStockThreshold !== lastThreshold) { lastThreshold = s.lowStockThreshold; this.refresh(); }
    });
    return this.refresh();
  },
};
