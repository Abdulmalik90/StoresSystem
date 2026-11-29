import { html } from '../utils/dom.js';
import { Icon } from './Icon.js';
import { ProductThumb } from './ProductThumb.js';
import { StockBadge } from './StockIndicators.js';
import { formatMoney, discountedPrice, productCode } from '../utils/format.js';
import { stockPercent, getStockStatus } from '../utils/stock.js';

/**
 * Product card — used by the Products grid view and the POS screen.
 * mode 'catalog' → view/edit/delete actions; mode 'pos' → add-to-cart tile.
 */
export function ProductCard({ product, categoryName = '', supplierName = '', mode = 'catalog', inCart = 0 }) {
  const p = product;
  const finalPrice = discountedPrice(p.price, p.discount);
  const s = getStockStatus(p.quantity);
  const soldOut = p.quantity === 0;
  const remaining = p.quantity - inCart;

  const price = html`<div class="pc-price">
    <strong>${formatMoney(finalPrice)}</strong>
    ${p.discount > 0 ? html`<s>${formatMoney(p.price)}</s><span class="discount-pill">-${p.discount}%</span>` : ''}
  </div>`;

  if (mode === 'pos') {
    return html`<button type="button" class="product-card pos-card ${soldOut || remaining <= 0 ? 'is-disabled' : ''} ${inCart ? 'in-cart' : ''}" data-action="add-to-cart" data-id="${p.id}" ${soldOut || remaining <= 0 ? 'disabled' : ''}>
      ${inCart ? html`<span class="cart-qty-badge">${inCart}</span>` : ''}
      <div class="pc-media">${ProductThumb({ categoryName, categoryId: p.categoryId, size: 'lg' })}</div>
      <p class="pc-cat">${categoryName}</p>
      <p class="pc-name">${p.name}</p>
      ${price}
      <div class="pc-foot"><span class="stock-inline tone-${s.tone}"><i class="dot"></i>${soldOut ? 'Out of stock' : `${p.quantity} in stock`}</span>${soldOut ? '' : html`<span class="pc-add">${Icon('plus', { size: 16 })}</span>`}</div>
    </button>`;
  }

  return html`<article class="card product-card" data-row-id="${p.id}">
    <div class="pc-media">${ProductThumb({ categoryName, categoryId: p.categoryId, size: 'lg' })}${StockBadge(p.quantity)}</div>
    <p class="pc-cat">${categoryName} · <span class="mono">${productCode(p.id)}</span></p>
    <h3 class="pc-name">${p.name}</h3>
    <p class="pc-supplier">${Icon('truck', { size: 14 })} ${supplierName || '—'}</p>
    ${price}
    <div class="pc-stock"><span>Qty <strong>${p.quantity}</strong></span><span class="bar tone-${s.tone}"><span style="width:${Math.max(p.quantity ? 4 : 0, stockPercent(p.quantity))}%"></span></span></div>
    <div class="pc-actions">
      <button type="button" class="btn btn-soft btn-sm" data-action="view">${Icon('eye', { size: 15 })}<span>View</span></button>
      <button type="button" class="icon-btn" data-action="edit" aria-label="Edit">${Icon('edit', { size: 17 })}</button>
      <button type="button" class="icon-btn danger" data-action="delete" aria-label="Delete">${Icon('trash', { size: 17 })}</button>
    </div>
  </article>`;
}
