import { html, qs } from '../utils/dom.js';
import { openModal } from './Modal.js';
import { Button, setButtonLoading } from './Button.js';
import { Icon } from './Icon.js';
import { toast } from './Toast.js';

/**
 * Professional delete confirmation.
 * Always asks "Are you sure you want to delete this item?" and shows
 * what will be deleted. `onConfirm` runs the DELETE request; if it
 * fails (e.g. foreign-key conflict) the error is shown inside the
 * dialog and nothing is lost.
 *
 * @returns {Promise<boolean>} true when the item was deleted
 */
export function confirmDelete({ entity = 'Item', name, details = [], warning, onConfirm }) {
  return new Promise((resolve) => {
    let deleted = false;
    const modal = openModal({
      title: `Delete ${entity}`,
      icon: 'alert',
      tone: 'red',
      size: 'sm',
      className: 'modal-danger',
      body: html`
        <p class="confirm-question">Are you sure you want to delete this item?</p>
        <div class="confirm-item">
          <span class="confirm-item-label">${entity}</span>
          <strong>${name}</strong>
          ${details.length ? html`<ul>${details.map((d) => html`<li>${d}</li>`)}</ul>` : ''}
        </div>
        ${warning ? html`<div class="inline-alert tone-orange">${Icon('info', { size: 16 })}<span>${warning}</span></div>` : ''}
        <p class="confirm-note">${Icon('alert-circle', { size: 15 })} This operation cannot be undone.</p>
        <div class="inline-alert tone-red" data-confirm-error hidden></div>`,
      footer: html`${Button({ label: 'Cancel', variant: 'secondary', data: { 'data-modal-close': true } })}
        ${Button({ label: `Delete ${entity}`, icon: 'trash', variant: 'danger', action: 'confirm-delete' })}`,
      onClose: () => resolve(deleted),
      onMount(el, api) {
        el.addEventListener('click', async (event) => {
          const btn = event.target.closest('[data-action="confirm-delete"]');
          if (!btn) return;
          const restore = setButtonLoading(btn, 'Deleting…');
          const errorBox = qs('[data-confirm-error]', el);
          errorBox.hidden = true;
          try {
            await onConfirm?.();
            deleted = true;
            toast.success(`${name} was deleted.`, `${entity} deleted`);
            api.close();
          } catch (err) {
            restore();
            errorBox.hidden = false;
            errorBox.innerHTML = '';
            errorBox.insertAdjacentHTML('beforeend', String(Icon('alert-circle', { size: 16 })));
            const span = document.createElement('span');
            span.textContent = err.message || 'Delete failed.';
            errorBox.appendChild(span);
          }
        });
      },
    });
    return modal;
  });
}
