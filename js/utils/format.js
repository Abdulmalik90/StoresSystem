import { CONFIG } from '../config.js';

const money = new Intl.NumberFormat(CONFIG.LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const compact = new Intl.NumberFormat(CONFIG.LOCALE, { notation: 'compact', maximumFractionDigits: 1 });
const integer = new Intl.NumberFormat(CONFIG.LOCALE);

export const formatMoney = (value) => `${money.format(Number(value) || 0)} ${CONFIG.CURRENCY}`;
export const formatMoneyCompact = (value) => `${compact.format(Number(value) || 0)} ${CONFIG.CURRENCY}`;
export const formatNumber = (value) => integer.format(Number(value) || 0);
export const formatPercent = (value) => `${Number(value) || 0}%`;

export function formatDate(value, withTime = false) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(CONFIG.LOCALE, {
    year: 'numeric', month: 'short', day: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function timeAgo(value) {
  const date = value instanceof Date ? value : new Date(value);
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const units = [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [unit, size] of units) {
    const n = Math.floor(seconds / size);
    if (n >= 1) return `${n} ${unit}${n > 1 ? 's' : ''} ago`;
  }
  return 'just now';
}

/** "#1042" style receipt number */
export const receiptNo = (id) => `#${id}`;

/** "PRD-0007" style product code shown next to the numeric PID */
export const productCode = (id) => `PRD-${String(id).padStart(4, '0')}`;

export function initials(name = '') {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';
}

/** Price after a percentage discount. */
export const discountedPrice = (price, discountPct) =>
  Math.round(Number(price) * (1 - (Number(discountPct) || 0) / 100) * 100) / 100;

export const toDateInputValue = (date) => {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
