import { CONFIG } from '../config.js';

/** Single source of truth for inventory status rules. */
export const STOCK_STATUS = Object.freeze({
  IN_STOCK: { key: 'in', label: 'In Stock', tone: 'green' },
  RUNNING_LOW: { key: 'running', label: 'Running Low', tone: 'yellow' },
  LOW: { key: 'low', label: 'Low Stock', tone: 'orange' },
  OUT: { key: 'out', label: 'Out of Stock', tone: 'red' },
});

export const STOCK_STATUS_LIST = [STOCK_STATUS.IN_STOCK, STOCK_STATUS.RUNNING_LOW, STOCK_STATUS.LOW, STOCK_STATUS.OUT];

export function getStockStatus(quantity) {
  const qty = Number(quantity) || 0;
  const { RUNNING_LOW_MAX, LOW_MAX } = CONFIG.STOCK_LEVELS;
  if (qty <= 0) return STOCK_STATUS.OUT;
  if (qty <= LOW_MAX) return STOCK_STATUS.LOW;
  if (qty <= RUNNING_LOW_MAX) return STOCK_STATUS.RUNNING_LOW;
  return STOCK_STATUS.IN_STOCK;
}

export const stockPercent = (quantity) =>
  Math.max(0, Math.min(100, Math.round(((Number(quantity) || 0) / CONFIG.STOCK_BAR_FULL) * 100)));

/** Products that need attention, most urgent first. */
export function lowStockProducts(products, threshold) {
  return products
    .filter((p) => p.quantity <= threshold)
    .sort((a, b) => a.quantity - b.quantity || a.name.localeCompare(b.name));
}

/** Healthy = above the alert threshold. Returns 0–100. */
export function inventoryHealth(products, threshold) {
  if (!products.length) return 100;
  const healthy = products.filter((p) => p.quantity > threshold).length;
  return Math.round((healthy / products.length) * 100);
}
