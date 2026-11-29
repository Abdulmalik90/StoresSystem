import { html, setHtml } from '../utils/dom.js';
import { Icon } from './Icon.js';

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
let openCount = 0;

/**
 * Reusable modal dialog.
 * @param {{ title:string, subtitle?:string, icon?:string, tone?:string,
 *   size?:'sm'|'md'|'lg'|'xl', body:any, footer?:any, className?:string,
 *   onMount?:(el:HTMLElement, api:object)=>void, onClose?:()=>void }} options
 * @returns {{ el:HTMLElement, close:()=>void, setBody:(c)=>void, setFooter:(c)=>void }}
 */
export function openModal({ title, subtitle, icon, tone = 'blue', size = 'md', body, footer, className = '', onMount, onClose }) {
  const previouslyFocused = document.activeElement;
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  setHtml(backdrop, html`<div class="modal modal-${size} ${className}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <header class="modal-header">
      ${icon ? html`<span class="modal-icon tone-${tone}">${Icon(icon, { size: 20 })}</span>` : ''}
      <div class="modal-titles">
        <h2 id="modal-title">${title}</h2>
        ${subtitle ? html`<p>${subtitle}</p>` : ''}
      </div>
      <button class="btn btn-ghost btn-icon btn-sm modal-close" data-modal-close aria-label="Close">${Icon('x')}</button>
    </header>
    <div class="modal-body" data-modal-body></div>
    <footer class="modal-footer" data-modal-footer></footer>
  </div>`);

  const modal = backdrop.querySelector('.modal');
  const bodyEl = backdrop.querySelector('[data-modal-body]');
  const footerEl = backdrop.querySelector('[data-modal-footer]');
  const setBody = (c) => setHtml(bodyEl, c);
  const setFooter = (c) => { setHtml(footerEl, c || ''); footerEl.hidden = !c; };
  setBody(body);
  setFooter(footer);

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey);
    backdrop.classList.remove('is-open');
    setTimeout(() => backdrop.remove(), 200);
    openCount -= 1;
    if (openCount === 0) document.body.classList.remove('modal-open');
    previouslyFocused?.focus?.();
    onClose?.();
  }

  function onKey(event) {
    if (event.key === 'Escape' && backdrop === document.querySelector('.modal-backdrop:last-of-type')) close();
    if (event.key === 'Tab') {
      const items = [...modal.querySelectorAll(FOCUSABLE)];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { last.focus(); event.preventDefault(); }
      else if (!event.shiftKey && document.activeElement === last) { first.focus(); event.preventDefault(); }
    }
  }

  backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) close(); });
  backdrop.addEventListener('click', (e) => { if (e.target.closest('[data-modal-close]')) close(); });
  document.addEventListener('keydown', onKey);

  document.body.appendChild(backdrop);
  document.body.classList.add('modal-open');
  openCount += 1;
  requestAnimationFrame(() => backdrop.classList.add('is-open'));

  const api = { el: modal, close, setBody, setFooter };
  onMount?.(modal, api);
  setTimeout(() => (modal.querySelector('[autofocus]') || modal.querySelector('.modal-body ' + FOCUSABLE) || modal.querySelector(FOCUSABLE))?.focus(), 60);
  return api;
}
