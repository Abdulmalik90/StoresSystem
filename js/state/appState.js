/**
 * Global UI state (not business data — that always comes from services).
 */
import { CONFIG } from '../config.js';
import { createStore } from './store.js';

const PREFS_KEY = 'ama-store-prefs-v1';

function loadPrefs() {
  try { return JSON.parse(localStorage.getItem(PREFS_KEY)) || {}; } catch { return {}; }
}

const prefs = loadPrefs();

export const appState = createStore({
  /** Products at/below this quantity appear in the Low Stock Alert. */
  lowStockThreshold: Number(prefs.lowStockThreshold) || CONFIG.DEFAULT_LOW_STOCK_THRESHOLD,
  /** Inventory notifications shown in the header bell. */
  notifications: [],
  /** IDs of notifications the user has already opened. */
  seenNotificationIds: prefs.seenNotificationIds || [],
  /** Mobile drawer open/closed. */
  sidebarOpen: false,
  /** Signed-in employee ({ …Employee, access: 'admin'|'cashier'|'pending' }). */
  currentUser: null,
  /** Admin only: number of Google sign-ups waiting for a role. */
  pendingUsers: 0,
});

appState.subscribe((s) => {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ lowStockThreshold: s.lowStockThreshold, seenNotificationIds: s.seenNotificationIds }));
  } catch { /* storage unavailable */ }
});
