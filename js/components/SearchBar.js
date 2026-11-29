import { html } from '../utils/dom.js';
import { Icon } from './Icon.js';

/**
 * Search input with icon and clear button.
 * Pages listen for `input` on [data-role="search"] (debounced) and
 * for clicks on [data-action="clear-search"].
 */
export function SearchBar({ value = '', placeholder = 'Search…', label = 'Search' } = {}) {
  return html`<div class="search-bar ${value ? 'has-value' : ''}">
    ${Icon('search', { size: 17 })}
    <input type="search" class="search-input" data-role="search" value="${value}" placeholder="${placeholder}" aria-label="${label}" autocomplete="off">
    <button type="button" class="search-clear" data-action="clear-search" aria-label="Clear search">${Icon('x', { size: 15 })}</button>
  </div>`;
}

/** Select used in filter toolbars. */
export function FilterSelect({ name, label, value = '', options = [], allLabel = 'All' }) {
  return html`<label class="filter-select">
    <span class="sr-only">${label}</span>
    <select data-filter="${name}" aria-label="${label}">
      <option value="">${allLabel}</option>
      ${options.map((o) => html`<option value="${o.value}" ${String(o.value) === String(value) ? 'selected' : ''}>${o.label}</option>`)}
    </select>
    ${Icon('chevron-down', { size: 15 })}
  </label>`;
}

/** Segmented chip filter (e.g. stock status). */
export function ChipFilter({ name, value = '', options = [] }) {
  return html`<div class="chip-filter" role="group" aria-label="${name}">
    ${options.map((o) => html`<button type="button" class="chip ${String(o.value) === String(value) ? 'is-active' : ''} ${o.tone ? `tone-${o.tone}` : ''}" data-chip="${name}" data-value="${o.value}">
      ${o.tone ? html`<i class="dot"></i>` : ''}${o.label}${o.count !== undefined ? html`<span class="chip-count">${o.count}</span>` : ''}
    </button>`)}
  </div>`;
}
