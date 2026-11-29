import { html } from '../utils/dom.js';
import { Icon } from './Icon.js';
import { EmptyState } from './States.js';

/**
 * Reusable data table.
 * columns: [{ key, label, sortable?, align?:'left'|'right'|'center',
 *             width?, render?:(row)=>content, className?, hideBelow?:'md'|'lg' }]
 * - Sorting: header buttons emit data-action="sort" data-key="…"
 * - Rows: data-row-id="…" (for row click → view details)
 * - On phones every row becomes a card (labels come from data-label).
 */
export function DataTable({ columns, rows, sort = {}, rowKey = 'id', empty, onRowAction = 'view', caption }) {
  if (!rows.length) return EmptyState(empty || { title: 'No records found', message: 'Try a different search or filter.', icon: 'search' });

  const header = columns.map((c) => {
    const active = sort.key === c.key;
    const ariaSort = active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none';
    const cls = [`align-${c.align || 'left'}`, c.hideBelow ? `hide-below-${c.hideBelow}` : '', c.className || ''].join(' ');
    if (!c.sortable) return html`<th scope="col" class="${cls}" style="${c.width ? `width:${c.width}` : ''}">${c.label}</th>`;
    return html`<th scope="col" class="${cls}" aria-sort="${ariaSort}" style="${c.width ? `width:${c.width}` : ''}">
      <button type="button" class="th-sort ${active ? 'is-active' : ''}" data-action="sort" data-key="${c.key}">
        ${c.label}${Icon(active ? (sort.dir === 'asc' ? 'arrow-up' : 'arrow-down') : 'sort', { size: 13 })}
      </button></th>`;
  });

  const body = rows.map((row) => html`<tr data-row-id="${row[rowKey]}" data-row-action="${onRowAction}">
    ${columns.map((c) => html`<td data-label="${c.label}" class="align-${c.align || 'left'} ${c.hideBelow ? `hide-below-${c.hideBelow}` : ''} ${c.className || ''}">${c.render ? c.render(row) : row[c.key]}</td>`)}
  </tr>`);

  return html`<div class="table-wrap"><table class="data-table">
    ${caption ? html`<caption class="sr-only">${caption}</caption>` : ''}
    <thead><tr>${header}</tr></thead>
    <tbody>${body}</tbody>
  </table></div>`;
}

/** Generic client-side sort helper used with DataTable. */
export function sortRows(rows, { key, dir = 'asc' }, accessors = {}) {
  if (!key) return rows;
  const get = accessors[key] || ((r) => r[key]);
  const factor = dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = get(a);
    const vb = get(b);
    if (va === vb) return 0;
    if (va === null || va === undefined) return 1;
    if (vb === null || vb === undefined) return -1;
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * factor;
    if (va instanceof Date && vb instanceof Date) return (va - vb) * factor;
    return String(va).localeCompare(String(vb), undefined, { numeric: true }) * factor;
  });
}

export const toggleSort = (current, key) =>
  current.key === key ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' };

/** Row action buttons (View / Edit / Delete). */
export function RowActions({ view = true, edit = true, remove = true, extra = '' } = {}) {
  return html`<div class="row-actions">
    ${extra}
    ${view ? html`<button type="button" class="icon-btn" data-action="view" title="View details" aria-label="View details">${Icon('eye', { size: 17 })}</button>` : ''}
    ${edit ? html`<button type="button" class="icon-btn" data-action="edit" title="Edit" aria-label="Edit">${Icon('edit', { size: 17 })}</button>` : ''}
    ${remove ? html`<button type="button" class="icon-btn danger" data-action="delete" title="Delete" aria-label="Delete">${Icon('trash', { size: 17 })}</button>` : ''}
  </div>`;
}
