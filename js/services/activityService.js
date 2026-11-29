/**
 * "Recent Activity" feed.
 * FRONTEND-ONLY: there is no activity table in the ER diagram, so the
 * feed records the changes made from this browser (seeded with sample
 * entries in mock mode). If the team later adds an `Activity_Log`
 * table, replace `getRecent()` with: 🔌 GET /api/activity?limit=8
 */
import { CONFIG } from '../config.js';
import { bus, EVENTS } from '../state/eventBus.js';
import { generateActivity } from '../mock/seedData.js';

const STORAGE_KEY = 'ama-store-activity-v1';
const MAX = 40;
const VERBS = { created: 'added', updated: 'updated', deleted: 'deleted' };

let entries = load();

function load() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(stored)) return stored;
  } catch { /* ignore */ }
  return CONFIG.USE_MOCK ? generateActivity() : [];
}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); } catch { /* ignore */ }
}

function describe({ entity, action, label }) {
  if (entity === 'Receipt' && action === 'created') return `${label} created`;
  if (entity === 'Receipt' && action === 'deleted') return `${label} deleted`;
  if (entity === 'Receipt' && action === 'updated') return `${label} edited`;
  const verb = VERBS[action] || action;
  return label ? `${entity} ${verb}: ${label}` : `${entity} ${verb}`;
}

export const activityService = {
  init() {
    bus.on(EVENTS.DATA_CHANGED, (change) => {
      if (!VERBS[change.action]) return; // ignore internal events such as "stock"
      entries = [
        { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, type: change.action, entity: change.entity, label: describe(change), at: new Date().toISOString() },
        ...entries,
      ].slice(0, MAX);
      save();
    });
  },

  getRecent(limit = 6) {
    return Promise.resolve(entries.slice(0, limit));
  },

  clear() {
    entries = [];
    save();
  },
};
