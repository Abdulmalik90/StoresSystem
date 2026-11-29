import { html } from '../utils/dom.js';
import { getStockStatus, stockPercent } from '../utils/stock.js';
import { formatNumber } from '../utils/format.js';

/** ● LOW STOCK — colour-coded inventory status chip. */
export function StockBadge(quantity, { compact = false } = {}) {
  const s = getStockStatus(quantity);
  return html`<span class="stock-chip tone-${s.tone}" title="${s.label}: ${quantity} in stock"><i class="dot"></i>${compact ? s.label : s.label.toUpperCase()}</span>`;
}

/** Quantity + progress bar. */
export function StockBar(quantity) {
  const s = getStockStatus(quantity);
  return html`<div class="stock-bar tone-${s.tone}">
    <div class="stock-bar-top"><strong>${formatNumber(quantity)}</strong><span>units</span></div>
    <div class="bar" role="progressbar" aria-valuenow="${quantity}" aria-valuemin="0" aria-label="Stock level"><span style="width:${Math.max(quantity > 0 ? 4 : 0, stockPercent(quantity))}%"></span></div>
  </div>`;
}

/** Small "-10%" pill. */
export function DiscountPill(discount) {
  return Number(discount) > 0 ? html`<span class="discount-pill">-${discount}%</span>` : html`<span class="muted">—</span>`;
}
