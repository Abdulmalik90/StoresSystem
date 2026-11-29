import { html } from '../utils/dom.js';
import { Icon } from './Icon.js';
import { ProductThumb } from './ProductThumb.js';
import { StockBadge } from './StockIndicators.js';
import { getStockStatus } from '../utils/stock.js';

/**
 * ⚠ LOW STOCK ALERT widget.
 * Lists products whose quantity is at or below the (adjustable) threshold.
 */
export function AlertPanel({ items, threshold, categoryById = new Map(), limit = 6, thresholdOptions = [5, 10, 15, 20] }) {
  const out = items.filter((p) => p.quantity === 0).length;
  const shown = items.slice(0, limit);
  return html`<section class="card alert-panel ${items.length ? 'has-alerts' : ''}" aria-labelledby="low-stock-title">
    <header class="widget-header">
      <div class="widget-title">
        <span class="alert-pulse">${Icon('alert', { size: 18 })}</span>
        <div>
          <h2 id="low-stock-title">Low Stock Alert</h2>
          <p>${items.length ? html`<strong>${items.length}</strong> product${items.length === 1 ? '' : 's'} at or below ${threshold} units${out ? html` · <span class="text-red">${out} out of stock</span>` : ''}` : 'All products are above the alert threshold'}</p>
        </div>
      </div>
      <label class="threshold-control" title="Alert threshold">
        <span>Alert at ≤</span>
        <select data-role="threshold" aria-label="Low stock threshold">${thresholdOptions.map((t) => html`<option value="${t}" ${t === threshold ? 'selected' : ''}>${t}</option>`)}</select>
      </label>
    </header>
    ${shown.length ? html`<ul class="alert-list">
      ${shown.map((p) => {
        const s = getStockStatus(p.quantity);
        const cat = categoryById.get(p.categoryId);
        return html`<li class="alert-item tone-${s.tone}" data-product-id="${p.id}">
          ${ProductThumb({ categoryName: cat?.name, categoryId: p.categoryId, size: 'sm' })}
          <div class="alert-item-main">
            <p class="alert-item-name">${p.name}</p>
            <div class="alert-item-meta"><span>Current stock: <strong>${p.quantity}</strong></span><span class="mini-bar"><span style="width:${Math.max(p.quantity ? 6 : 0, Math.min(100, (p.quantity / Math.max(1, threshold)) * 100))}%"></span></span></div>
          </div>
          ${StockBadge(p.quantity)}
        </li>`;
      })}
    </ul>` : html`<div class="alert-ok">${Icon('check-circle', { size: 22 })}<span>Stock levels look healthy.</span></div>`}
    ${items.length > limit ? html`<a class="widget-footer-link" href="#/products?stock=alert">View all ${items.length} alerts ${Icon('arrow-right', { size: 15 })}</a>` : ''}
  </section>`;
}
