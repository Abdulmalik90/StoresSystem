/**
 * HTTP CLIENT — the ONLY place that knows how data travels.
 * ---------------------------------------------------------------
 * Services call `http.get / post / put / delete`. Depending on
 * CONFIG.USE_MOCK the request goes to the in-browser mock API or to the
 * real backend with fetch(). Errors from either side are converted to
 * ApiError so pages can show a friendly message and never crash.
 */
import { CONFIG } from '../config.js';
import { ApiError, codeForStatus } from './apiError.js';
import { mockAdapter } from './mockAdapter.js';
import { bus } from '../state/eventBus.js';

function buildUrl(path, params = {}) {
  const url = new URL(CONFIG.API_BASE_URL + path);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  });
  return url.toString();
}

/** 🔌 Real backend transport (used when USE_MOCK = false). */
async function fetchAdapter(method, path, { params, body } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT_MS);
  let response;

  try {
    response = await fetch(buildUrl(path, params), {
      method,
      headers: { Accept: 'application/json', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      credentials: 'include', // send the Flask session cookie (Google sign-in)
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new ApiError('The server took too long to respond. Please try again.', { code: 'TIMEOUT' });
    }
    throw new ApiError('Cannot reach the server. Make sure the backend is running and try again.', { code: 'NETWORK' });
  } finally {
    clearTimeout(timer);
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = { error: text }; }
  }

  if (!response.ok) {
    // Session expired / signed out elsewhere → back to the login screen.
    if (response.status === 401 && path !== '/me') bus.emit('auth:required');
    const message = data?.error || data?.message || `Request failed (${response.status} ${response.statusText}).`;
    throw new ApiError(message, { status: response.status, code: codeForStatus(response.status), details: data?.details ?? null });
  }
  return data;
}

function request(method, path, options) {
  const transport = CONFIG.USE_MOCK ? mockAdapter : fetchAdapter;
  return transport(method, path, options);
}

export const http = {
  get: (path, params) => request('GET', path, { params }),
  post: (path, body) => request('POST', path, { body }),
  put: (path, body) => request('PUT', path, { body }),
  delete: (path) => request('DELETE', path, {}),
};

export { ApiError };
