/**
 * Tiny, safe templating helpers.
 * `html` escapes every interpolated value unless it is already SafeHtml,
 * so user data (product names, emails…) can never inject markup.
 */

class SafeHtml {
  constructor(value) { this.value = value; }
  toString() { return this.value; }
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

/** Mark a trusted string as already-safe HTML. */
export const raw = (value) => new SafeHtml(String(value ?? ''));

function serialize(value) {
  if (value === null || value === undefined || value === false || value === true) return '';
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(serialize).join('');
  return escapeHtml(value);
}

/** Tagged template: html`<p>${name}</p>` → SafeHtml */
export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((value, i) => { out += serialize(value) + strings[i + 1]; });
  return new SafeHtml(out);
}

export const qs = (selector, root = document) => root.querySelector(selector);
export const qsa = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Event delegation: one listener on `root` for all matching descendants. */
export function delegate(root, eventName, selector, handler) {
  const listener = (event) => {
    const target = event.target.closest(selector);
    if (target && root.contains(target)) handler(event, target);
  };
  root.addEventListener(eventName, listener);
  return () => root.removeEventListener(eventName, listener);
}

/** Replace an element's content with SafeHtml. */
export function setHtml(element, content) {
  if (element) element.innerHTML = serialize(content);
}

export function debounce(fn, wait = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}
