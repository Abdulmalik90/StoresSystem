/**
 * Row ↔ model mapping helpers.
 *
 * The backend may return SQL column names in any casing
 * (PName, pname, P_Name, PNAME …). `normalizeRow` flattens every key to
 * lowercase-without-underscores so the models can read them reliably.
 * This is what lets the backend teammate plug in `cursor.fetchall()`
 * results with almost no reshaping.
 */

const normKey = (key) => String(key).toLowerCase().replace(/[^a-z0-9]/g, '');

export function normalizeRow(row) {
  const out = {};
  for (const [key, value] of Object.entries(row || {})) out[normKey(key)] = value;
  return out;
}

/** First defined value among candidate column names. */
export function pick(normalized, ...candidates) {
  for (const candidate of candidates) {
    const value = normalized[normKey(candidate)];
    if (value !== undefined) return value;
  }
  return undefined;
}

export const toNumber = (value, fallback = 0) => {
  const n = Number(value);
  return value === null || value === undefined || value === '' || !Number.isFinite(n) ? fallback : n;
};

export const toId = (value) => (value === null || value === undefined || value === '' ? null : Number(value));

export const toText = (value) => (value === null || value === undefined ? '' : String(value));

export const toDate = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};
