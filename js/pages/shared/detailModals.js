/**
 * Read-only detail modals (Product, Supplier, Customer, Receipt).
 */
import { html } from '../../utils/dom.js';
import { openModal } from '../../components/Modal.js';
import { Button } from '../../components/Button.js';
import { Icon } from '../../components/Icon.js';
import { ProductThumb } from '../../components/ProductThumb.js';
import { StockBadge, StockBar } from '../../components/StockIndicators.js';
import { ReceiptView } from '../../components/ReceiptView.js';
import { formatMoney, formatDate, discountedPrice, productCode, receiptNo, initials, formatNumber } from '../../utils/format.js';
import { getStockStatus } from '../../utils/stock.js';

const Row = (label, value) => html`<div class="detail-row"><dt>${label}</dt><dd>${value}</dd></div>`;

/** Product details. onEdit/onDelete let the caller reuse its own handlers. */
export function openProductDetails(product, { category, supplier, unitsSold = 0, onEdit, onDelete } = {}) {
  const s = getStockStatus(product.quantity);
  const final = discountedPrice(product.price, product.discount);
  return openModal({
    title: product.name,
    subtitle: `${productCode(product.id)} · PID ${product.id}`,
    icon: 'box',
    size: 'lg',
    body: html`<div class="product-detail">
      <div class="pd-hero hue-bg">
        ${ProductThumb({ categoryName: category?.name, categoryId: product.categoryId, size: 'lg' })}
        <div>
          <p class="pc-cat">${category?.name || 'Uncategorised'}</p>
          <div class="pd-price"><strong>${formatMoney(final)}</strong>${product.discount ? html`<s>${formatMoney(product.price)}</s><span class="discount-pill">-${product.discount}%</span>` : ''}</div>
          ${StockBadge(product.quantity)}
        </div>
      </div>
      <div class="pd-grid">
        <div class="card inset">
          <h3 class="card-title">${Icon('box', { size: 16 })} Inventory</h3>
          ${StockBar(product.quantity)}
          <p class="muted small">Status: <strong class="text-${s.tone}">${s.label}</strong> · Stock value ${formatMoney(final * product.quantity)}</p>
        </div>
        <div class="card inset">
          <h3 class="card-title">${Icon('trending-up', { size: 16 })} Sales</h3>
          <p class="big-number">${formatNumber(unitsSold)} <span>units sold</span></p>
          <p class="muted small">Revenue ≈ ${formatMoney(unitsSold * final)}</p>
        </div>
      </div>
      <dl class="detail-list">
        ${Row('Category', category?.name || '—')}
        ${Row('Supplier', supplier ? html`${supplier.name} <span class="muted">· ${supplier.mobile}</span>` : '—')}
        ${Row('List price', formatMoney(product.price))}
        ${Row('Discount', product.discount ? `${product.discount}%` : 'None')}
        ${Row('Quantity in stock', formatNumber(product.quantity))}
      </dl>
    </div>`,
    footer: html`${onDelete ? Button({ label: 'Delete', icon: 'trash', variant: 'ghost', className: 'text-danger', action: 'detail-delete' }) : ''}
      <span class="spacer"></span>
      ${Button({ label: 'Close', variant: 'secondary', data: { 'data-modal-close': true } })}
      ${onEdit ? Button({ label: 'Edit Product', icon: 'edit', action: 'detail-edit' }) : ''}`,
    onMount: (el, api) => wireDetailActions(el, api, { onEdit, onDelete }),
  });
}

export function openSupplierDetails(supplier, { products = [], categoryById = new Map(), onEdit } = {}) {
  const value = products.reduce((s, p) => s + discountedPrice(p.price, p.discount) * p.quantity, 0);
  const alerts = products.filter((p) => getStockStatus(p.quantity).key !== 'in').length;
  return openModal({
    title: supplier.name,
    subtitle: `Supplier · SID ${supplier.id}`,
    icon: 'truck',
    size: 'lg',
    body: html`<div class="profile-head">
        <span class="avatar avatar-lg tone-teal">${initials(supplier.name)}</span>
        <div class="contact-lines">
          <a href="tel:${supplier.mobile}">${Icon('phone', { size: 15 })} ${supplier.mobile}</a>
          <a href="mailto:${supplier.email}">${Icon('mail', { size: 15 })} ${supplier.email}</a>
        </div>
      </div>
      <div class="mini-stats">
        <div><span>Products supplied</span><strong>${products.length}</strong></div>
        <div><span>Stock value</span><strong>${formatMoney(value)}</strong></div>
        <div><span>Need restock</span><strong class="${alerts ? 'text-orange' : ''}">${alerts}</strong></div>
      </div>
      <h3 class="section-title">Products supplied</h3>
      ${products.length ? html`<ul class="line-list">${products.map((p) => html`<li>
        ${ProductThumb({ categoryName: categoryById.get(p.categoryId)?.name, categoryId: p.categoryId, size: 'sm' })}
        <span class="ll-main"><strong>${p.name}</strong><em>${categoryById.get(p.categoryId)?.name || ''}</em></span>
        <span class="ll-qty">${p.quantity} pcs</span>
        ${StockBadge(p.quantity, { compact: true })}
      </li>`)}</ul>` : html`<p class="muted">This supplier has no products yet.</p>`}`,
    footer: html`${Button({ label: 'Close', variant: 'secondary', data: { 'data-modal-close': true } })}
      ${onEdit ? Button({ label: 'Edit Supplier', icon: 'edit', action: 'detail-edit' }) : ''}`,
    onMount: (el, api) => wireDetailActions(el, api, { onEdit }),
  });
}

export function openCustomerProfile(customer, { receipts = [], lookups, onEdit, onOpenReceipt } = {}) {
  const total = receipts.reduce((s, r) => s + r.totalPrice, 0);
  const saved = receipts.reduce((s, r) => s + r.totalDiscount, 0);
  const sorted = [...receipts].sort((a, b) => b.date - a.date);
  const tier = total >= 15000 ? 'Gold' : total >= 6000 ? 'Silver' : 'Standard';
  return openModal({
    title: customer.name,
    subtitle: `Customer · CID ${customer.id}`,
    icon: 'user',
    size: 'lg',
    body: html`<div class="profile-head">
        <span class="avatar avatar-lg">${initials(customer.name)}</span>
        <div class="contact-lines">
          <a href="tel:${customer.mobile}">${Icon('phone', { size: 15 })} ${customer.mobile}</a>
          <span class="tier tier-${tier.toLowerCase()}">${Icon('star', { size: 14 })} ${tier} customer</span>
        </div>
      </div>
      <div class="mini-stats">
        <div><span>Purchases</span><strong>${receipts.length}</strong></div>
        <div><span>Total spending</span><strong>${formatMoney(total)}</strong></div>
        <div><span>Total saved</span><strong class="text-green">${formatMoney(saved)}</strong></div>
        <div><span>Last visit</span><strong>${sorted[0] ? formatDate(sorted[0].date) : '—'}</strong></div>
      </div>
      <h3 class="section-title">Purchase history</h3>
      ${sorted.length ? html`<ul class="line-list clickable">${sorted.slice(0, 8).map((r) => html`<li data-receipt-id="${r.id}" tabindex="0" role="button">
        <span class="ll-icon">${Icon('receipt', { size: 16 })}</span>
        <span class="ll-main"><strong>${receiptNo(r.id)}</strong><em>${formatDate(r.date, true)} · ${r.items.length} item${r.items.length === 1 ? '' : 's'} · ${lookups.employeeById.get(r.employeeId)?.name || ''}</em></span>
        <span class="ll-amount">${formatMoney(r.totalPrice)}</span>
        ${Icon('chevron-right', { size: 16 })}
      </li>`)}</ul>${sorted.length > 8 ? html`<a class="widget-footer-link" href="#/receipts?customer=${customer.id}">View all ${sorted.length} receipts</a>` : ''}` : html`<p class="muted">No purchases yet.</p>`}`,
    footer: html`${Button({ label: 'Close', variant: 'secondary', data: { 'data-modal-close': true } })}
      ${onEdit ? Button({ label: 'Edit Customer', icon: 'edit', action: 'detail-edit' }) : ''}`,
    onMount: (el, api) => {
      wireDetailActions(el, api, { onEdit });
      const open = (e) => {
        const li = e.target.closest('[data-receipt-id]');
        if (!li || (e.type === 'keydown' && e.key !== 'Enter')) return;
        onOpenReceipt?.(Number(li.dataset.receiptId));
      };
      el.addEventListener('click', open);
      el.addEventListener('keydown', open);
    },
  });
}

/** POS-style receipt with print support. */
export function openReceiptDetails(receipt, lookups, { onDelete, onEdit, title } = {}) {
  return openModal({
    title: title || `Receipt ${receiptNo(receipt.id)}`,
    subtitle: formatDate(receipt.date, true),
    icon: 'receipt',
    size: 'md',
    className: 'receipt-modal',
    body: ReceiptView(receipt, lookups),
    footer: html`${onDelete ? Button({ label: 'Delete', icon: 'trash', variant: 'ghost', className: 'text-danger', action: 'detail-delete' }) : ''}
      <span class="spacer"></span>
      ${Button({ label: 'Close', variant: 'secondary', data: { 'data-modal-close': true } })}
      ${onEdit ? Button({ label: 'Edit', icon: 'edit', variant: 'secondary', action: 'detail-edit' }) : ''}
      ${Button({ label: 'Print Receipt', icon: 'printer', action: 'print-receipt' })}`,
    onMount: (el, api) => {
      wireDetailActions(el, api, { onDelete, onEdit });
      el.addEventListener('click', (e) => {
        if (e.target.closest('[data-action="print-receipt"]')) {
          document.body.classList.add('printing-receipt');
          window.print();
          setTimeout(() => document.body.classList.remove('printing-receipt'), 300);
        }
      });
    },
  });
}

function wireDetailActions(el, api, { onEdit, onDelete }) {
  el.addEventListener('click', (e) => {
    if (e.target.closest('[data-action="detail-edit"]')) { api.close(); onEdit?.(); }
    if (e.target.closest('[data-action="detail-delete"]')) { api.close(); onDelete?.(); }
  });
}
