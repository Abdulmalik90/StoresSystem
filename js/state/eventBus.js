/**
 * App-wide pub/sub. Services emit `data:changed` after every successful
 * POST/PUT/DELETE so widgets (notifications, activity feed, badges)
 * refresh themselves without pages knowing about each other.
 */
const listeners = new Map();

export const bus = {
  on(event, handler) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(handler);
    return () => listeners.get(event)?.delete(handler);
  },
  emit(event, payload) {
    listeners.get(event)?.forEach((handler) => {
      try { handler(payload); } catch (err) { console.error(`[bus] ${event} handler failed`, err); }
    });
  },
};

export const EVENTS = Object.freeze({
  DATA_CHANGED: 'data:changed', // { entity, action, id, label }
});
