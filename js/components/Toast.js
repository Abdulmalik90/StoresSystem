import { html, setHtml } from '../utils/dom.js';
import { Icon } from './Icon.js';

const ICONS = { success: 'check-circle', error: 'alert-circle', warning: 'alert', info: 'info' };

function region() {
  let el = document.getElementById('toast-region');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast-region';
    el.className = 'toast-region';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  return el;
}

/** Success / error placeholders shown after every CRUD action. */
function show(type, message, title) {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  setHtml(el, html`<span class="toast-icon">${Icon(ICONS[type], { size: 20 })}</span>
    <div class="toast-body">${title ? html`<strong>${title}</strong>` : ''}<p>${message}</p></div>
    <button class="toast-close" aria-label="Dismiss">${Icon('x', { size: 16 })}</button>`);
  region().appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-visible'));
  const close = () => { el.classList.remove('is-visible'); setTimeout(() => el.remove(), 250); };
  el.querySelector('.toast-close').addEventListener('click', close);
  setTimeout(close, type === 'error' ? 6500 : 3800);
}

export const toast = {
  success: (message, title = 'Success') => show('success', message, title),
  error: (message, title = 'Something went wrong') => show('error', message, title),
  warning: (message, title = 'Heads up') => show('warning', message, title),
  info: (message, title) => show('info', message, title),
};
