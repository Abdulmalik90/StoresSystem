import { html } from '../utils/dom.js';
import { Icon } from './Icon.js';
import { Button } from './Button.js';

export function EmptyState({ icon = 'box', title = 'Nothing here yet', message = '', action } = {}) {
  return html`<div class="empty-state">
    <span class="empty-icon">${Icon(icon, { size: 28 })}</span>
    <h3>${title}</h3>
    ${message ? html`<p>${message}</p>` : ''}
    ${action ? Button(action) : ''}
  </div>`;
}

/** Shown when a request fails (server down, SQL error…) — the app keeps working. */
export function ErrorState({ message = 'Could not load data.', retryAction = 'retry' } = {}) {
  return html`<div class="empty-state error-state" role="alert">
    <span class="empty-icon">${Icon('database', { size: 28 })}</span>
    <h3>Couldn't load data</h3>
    <p>${message}</p>
    ${Button({ label: 'Try again', icon: 'refresh', variant: 'secondary', action: retryAction })}
  </div>`;
}

export function SkeletonRows(rows = 6, cols = 6) {
  return html`<div class="skeleton-table" aria-busy="true" aria-label="Loading">
    ${Array.from({ length: rows }, () => html`<div class="skeleton-row">${Array.from({ length: cols }, (_, i) => html`<span class="skeleton" style="flex:${i === 0 ? 2.2 : 1}"></span>`)}</div>`)}
  </div>`;
}

export function SkeletonCards(count = 6) {
  return html`<div class="card-grid">${Array.from({ length: count }, () => html`<div class="card skeleton-card"><span class="skeleton" style="width:40%"></span><span class="skeleton" style="width:70%"></span><span class="skeleton" style="width:55%"></span></div>`)}</div>`;
}

/** Page title bar with actions. */
export function PageHeader({ title, subtitle, icon, actions = '' }) {
  return html`<div class="page-header">
    <div class="page-heading">
      ${icon ? html`<span class="page-icon">${Icon(icon, { size: 22 })}</span>` : ''}
      <div><h1>${title}</h1>${subtitle ? html`<p>${subtitle}</p>` : ''}</div>
    </div>
    <div class="page-actions">${actions}</div>
  </div>`;
}
