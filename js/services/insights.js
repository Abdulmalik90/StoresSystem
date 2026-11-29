/**
 * Pure business-intelligence helpers (no I/O).
 * They turn plain entity lists into the numbers shown on cards and
 * widgets. Because they only need the standard CRUD endpoints, the
 * backend does not have to build any extra "report" endpoints.
 */
import { discountedPrice } from '../utils/format.js';

const DAY_MS = 86400000;
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

export const indexById = (list) => new Map(list.map((item) => [item.id, item]));

export const inventoryValue = (products) =>
  products.reduce((sum, p) => sum + discountedPrice(p.price, p.discount) * p.quantity, 0);

/** Revenue per day for the last `days` days (oldest → newest). */
export function salesTrend(receipts, days = 7, now = new Date()) {
  const today = startOfDay(now);
  const buckets = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date(today.getTime() - i * DAY_MS);
    buckets.push({ date, label: date.toLocaleDateString('en-US', { weekday: 'short' }), value: 0, count: 0 });
  }
  const first = buckets[0].date.getTime();
  receipts.forEach((r) => {
    if (!r.date) return;
    const idx = Math.floor((startOfDay(r.date).getTime() - first) / DAY_MS);
    if (idx >= 0 && idx < days) { buckets[idx].value += r.totalPrice; buckets[idx].count += 1; }
  });
  buckets.forEach((b) => { b.value = Math.round(b.value * 100) / 100; });
  return buckets;
}

export function revenueBetween(receipts, from, to) {
  return receipts.filter((r) => r.date && r.date >= from && r.date < to).reduce((s, r) => s + r.totalPrice, 0);
}

/** Best sellers by units sold (from receipt items = Contains table). */
export function topSellers(receipts, products, limit = 5) {
  const byId = indexById(products);
  const totals = new Map();
  receipts.forEach((r) => r.items.forEach((item) => {
    const t = totals.get(item.productId) || { units: 0, revenue: 0 };
    t.units += item.quantitySold;
    t.revenue += item.quantitySold * item.priceAtSale;
    totals.set(item.productId, t);
  }));
  return [...totals.entries()]
    .map(([productId, t]) => ({ product: byId.get(productId) || { id: productId, name: `Product #${productId}`, categoryId: null }, ...t }))
    .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
    .slice(0, limit);
}

/** { customerId → { count, total, last } } */
export function customerStats(receipts) {
  const stats = new Map();
  receipts.forEach((r) => {
    const s = stats.get(r.customerId) || { count: 0, total: 0, last: null };
    s.count += 1;
    s.total += r.totalPrice;
    if (!s.last || r.date > s.last) s.last = r.date;
    stats.set(r.customerId, s);
  });
  return stats;
}

/** { employeeId → { count, total } } */
export function employeeStats(receipts) {
  const stats = new Map();
  receipts.forEach((r) => {
    const s = stats.get(r.employeeId) || { count: 0, total: 0 };
    s.count += 1;
    s.total += r.totalPrice;
    stats.set(r.employeeId, s);
  });
  return stats;
}

/** { key → { count, value, quantity, low, out } } grouped by a product field */
export function productGroups(products, key, lowThreshold) {
  const groups = new Map();
  products.forEach((p) => {
    const g = groups.get(p[key]) || { count: 0, value: 0, quantity: 0, low: 0, out: 0 };
    g.count += 1;
    g.quantity += p.quantity;
    g.value += discountedPrice(p.price, p.discount) * p.quantity;
    if (p.quantity === 0) g.out += 1;
    else if (p.quantity <= lowThreshold) g.low += 1;
    groups.set(p[key], g);
  });
  return groups;
}

export const itemsCount = (receipt) => receipt.items.reduce((s, i) => s + i.quantitySold, 0);
