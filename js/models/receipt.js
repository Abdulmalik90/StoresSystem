import { normalizeRow, pick, toId, toNumber, toDate } from './mapper.js';

/**
 * Receipt  ⇄  SQL table `Receipt`
 *   RID PK, Date, TotalDiscount, TotalPrice
 *   CID FK → Customer   (Customer 1 : N Receipt)
 *   EID FK → Employee   (Employee 1 : N Receipt)
 *
 * ReceiptItem  ⇄  SQL table `Contains` (Receipt M : N Product)
 *   RID FK, PID FK, Quantity_Sold, Price_At_Sale
 *
 * Money rules used everywhere:
 *   price_at_sale   = product list price at the moment of sale (per unit)
 *   line discount   = price_at_sale × quantity_sold × product discount %
 *   total_discount  = Σ line discounts
 *   total_price     = Σ (price_at_sale × quantity_sold) − total_discount   (amount paid)
 *
 * @typedef {{ productId:number, quantitySold:number, priceAtSale:number }} ReceiptItem
 * @typedef {{
 *   id:number|null, date:Date|null, totalDiscount:number, totalPrice:number,
 *   customerId:number|null, employeeId:number|null, items:ReceiptItem[]
 * }} Receipt
 */
export const ReceiptItemModel = {
  fromApi(row) {
    const r = normalizeRow(row);
    return {
      productId: toId(pick(r, 'pid', 'product_id')),
      quantitySold: toNumber(pick(r, 'quantity_sold', 'quantitysold', 'quantity', 'qty')),
      priceAtSale: toNumber(pick(r, 'price_at_sale', 'priceatsale', 'price')),
    };
  },
  toApi: (m) => ({ pid: Number(m.productId), quantity_sold: Number(m.quantitySold), price_at_sale: Number(m.priceAtSale) }),
};

export const ReceiptModel = {
  entity: 'Receipt',

  fromApi(row) {
    const r = normalizeRow(row);
    const items = pick(r, 'items', 'contains', 'details', 'products');
    return {
      id: toId(pick(r, 'rid', 'receipt_id', 'id')),
      date: toDate(pick(r, 'date', 'receipt_date', 'created_at')),
      totalDiscount: toNumber(pick(r, 'total_discount', 'totaldiscount')),
      totalPrice: toNumber(pick(r, 'total_price', 'totalprice')),
      customerId: toId(pick(r, 'cid', 'customer_id')),
      employeeId: toId(pick(r, 'eid', 'employee_id')),
      items: Array.isArray(items) ? items.map(ReceiptItemModel.fromApi) : [],
    };
  },

  /** Body for POST /api/receipts — the server computes the totals. */
  toApi: (m) => ({
    cid: Number(m.customerId),
    eid: Number(m.employeeId),
    items: m.items.map(ReceiptItemModel.toApi),
  }),
};

/** Pure helper shared by the POS cart and the receipt modal. */
export function computeTotals(lines) {
  // lines: [{ price, quantity, discount }]
  let subtotal = 0;
  let discount = 0;
  for (const l of lines) {
    const gross = l.price * l.quantity;
    subtotal += gross;
    discount += (gross * (Number(l.discount) || 0)) / 100;
  }
  const round = (n) => Math.round(n * 100) / 100;
  return { subtotal: round(subtotal), discount: round(discount), total: round(subtotal - discount) };
}
