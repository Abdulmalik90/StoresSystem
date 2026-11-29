import { html } from '../utils/dom.js';
import { Icon } from './Icon.js';

/** Returns the visible slice of `rows` for the current page. */
export const paginate = (rows, page, pageSize) => rows.slice((page - 1) * pageSize, page * pageSize);

function pageList(current, totalPages) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const pages = new Set([1, totalPages, current, current - 1, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => { if (i && p - sorted[i - 1] > 1) out.push('…'); out.push(p); });
  return out;
}

/**
 * Pagination bar. Emits:
 *  data-action="page" data-page="n"
 *  data-role="page-size" (select)
 */
export function Pagination({ page, pageSize, total, pageSizes = [10, 20, 50] }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);
  return html`<nav class="pagination" aria-label="Pagination">
    <p class="pagination-info">Showing <strong>${from}–${to}</strong> of <strong>${total}</strong></p>
    <div class="pagination-controls">
      <label class="page-size">Rows
        <select data-role="page-size" aria-label="Rows per page">${pageSizes.map((s) => html`<option value="${s}" ${s === pageSize ? 'selected' : ''}>${s}</option>`)}</select>
      </label>
      <button type="button" class="page-btn" data-action="page" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="Previous page">${Icon('chevron-left', { size: 16 })}</button>
      ${pageList(page, totalPages).map((p) => (p === '…'
        ? html`<span class="page-gap">…</span>`
        : html`<button type="button" class="page-btn ${p === page ? 'is-active' : ''}" data-action="page" data-page="${p}" ${p === page ? 'aria-current="page"' : ''}>${p}</button>`))}
      <button type="button" class="page-btn" data-action="page" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''} aria-label="Next page">${Icon('chevron-right', { size: 16 })}</button>
    </div>
  </nav>`;
}
