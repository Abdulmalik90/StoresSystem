/**
 * AMA Store — application configuration
 * ---------------------------------------------------------------
 * 🔌 BACKEND INTEGRATION SWITCH
 * Set USE_MOCK to false and point API_BASE_URL at the Python (Flask)
 * server. Nothing else in the UI has to change: every page talks to
 * the services layer, and the services talk to `api/httpClient.js`.
 */
export const CONFIG = Object.freeze({
  /** true  → in-browser mock database (js/mock/*)
   *  false → real REST API at API_BASE_URL */
  USE_MOCK: true,

  /** Base URL of the backend REST API (no trailing slash). */
  API_BASE_URL: 'http://127.0.0.1:5000/api',

  /** 🔌 Google sign-in is done by the backend. The "Continue with Google"
   *  button sends the browser here; after Google, the backend sets its
   *  session cookie and redirects back to this frontend. */
  AUTH_LOGIN_URL: 'http://127.0.0.1:5000/auth/google/login',

  /** Abort a request that takes longer than this (ms). */
  REQUEST_TIMEOUT_MS: 10000,

  /** Simulated network latency for the mock API (ms). */
  MOCK_LATENCY_MS: 220,

  /** Keep mock changes after a page refresh (localStorage). */
  MOCK_PERSIST: true,

  /** Store identity */
  STORE_NAME: 'AMA',
  STORE_TAGLINE: 'PC Parts & Electronics',
  CURRENCY: 'SAR',
  LOCALE: 'en-US',

  /** Inventory rules (from the project brief)
   *  > 10   → In Stock      (green)
   *  5–10   → Running Low   (yellow)
   *  1–4    → Low Stock     (orange)
   *  0      → Out of Stock  (red) */
  STOCK_LEVELS: Object.freeze({ RUNNING_LOW_MAX: 10, LOW_MAX: 4 }),

  /** Default "Low Stock Alert" threshold — products with quantity
   *  at or below this appear in the alert widget (user-adjustable). */
  DEFAULT_LOW_STOCK_THRESHOLD: 10,

  /** Quantity that fills a stock progress bar to 100 %. */
  STOCK_BAR_FULL: 40,

  DEFAULT_PAGE_SIZE: 10,
});
