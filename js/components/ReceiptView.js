import { html } from '../utils/dom.js';
import { CONFIG } from '../config.js';
import { formatMoney, formatDate, receiptNo } from '../utils/format.js';

/**
 * Printable POS-style receipt.
 * lookups: { productById, customerById, employeeById } (Maps)
 */
export function ReceiptView(receipt, { productById, customerById, employeeById }) {
  const customer = customerById.get(receipt.customerId);
  const employee = employeeById.get(receipt.employeeId);
  const subtotal = receipt.items.reduce((s, i) => s + i.quantitySold * i.priceAtSale, 0);
  const units = receipt.items.reduce((s, i) => s + i.quantitySold, 0);

  return html`<div class="receipt-paper" id="printable-receipt">
    <div class="rp-brand">
      <img src="assets/logo-mark.png" alt="" width="44" height="44">
      <div><strong>${CONFIG.STORE_NAME} Store</strong><span>${CONFIG.STORE_TAGLINE}</span></div>
    </div>
    <div class="rp-meta">
      <div><span>Receipt</span><strong>${receiptNo(receipt.id)}</strong></div>
      <div><span>Date</span><strong>${formatDate(receipt.date, true)}</strong></div>
      <div><span>Customer</span><strong>${customer?.name || `#${receipt.customerId}`}</strong></div>
      <div><span>Served by</span><strong>${employee?.name || `#${receipt.employeeId}`}</strong></div>
    </div>
    <table class="rp-items">
      <thead><tr><th>Item</th><th class="align-center">Qty</th><th class="align-right">Unit</th><th class="align-right">Amount</th></tr></thead>
      <tbody>
        ${receipt.items.map((i) => html`<tr>
          <td>${productById.get(i.productId)?.name || `Product #${i.productId}`}</td>
          <td class="align-center">×${i.quantitySold}</td>
          <td class="align-right">${formatMoney(i.priceAtSale)}</td>
          <td class="align-right">${formatMoney(i.priceAtSale * i.quantitySold)}</td>
        </tr>`)}
      </tbody>
    </table>
    <dl class="rp-totals">
      <div><dt>Subtotal (${units} item${units === 1 ? '' : 's'})</dt><dd>${formatMoney(subtotal)}</dd></div>
      <div class="rp-discount"><dt>Discount</dt><dd>− ${formatMoney(receipt.totalDiscount)}</dd></div>
      <div class="rp-total"><dt>Total</dt><dd>${formatMoney(receipt.totalPrice)}</dd></div>
    </dl>
    <p class="rp-thanks">Thank you for shopping at ${CONFIG.STORE_NAME}!</p>
    <div class="rp-barcode" aria-hidden="true"></div>
  </div>`;
}
