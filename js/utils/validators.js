/** Reusable field validators. Each returns an error string or ''. */

export const required = (label) => (v) =>
  v === null || v === undefined || String(v).trim() === '' ? `${label} is required.` : '';

export const maxLength = (label, max) => (v) =>
  v && String(v).length > max ? `${label} must be ${max} characters or fewer.` : '';

export const number = (label, { min, max, integer = false } = {}) => (v) => {
  if (v === '' || v === null || v === undefined) return '';
  const n = Number(v);
  if (Number.isNaN(n)) return `${label} must be a number.`;
  if (integer && !Number.isInteger(n)) return `${label} must be a whole number.`;
  if (min !== undefined && n < min) return `${label} must be at least ${min}.`;
  if (max !== undefined && n > max) return `${label} must be at most ${max}.`;
  return '';
};

export const email = (label = 'Email') => (v) =>
  v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim()) ? `${label} is not a valid email address.` : '';

/** Saudi mobile (05XXXXXXXX) or international (+9665XXXXXXXX). */
export const mobile = (label = 'Mobile number') => (v) =>
  v && !/^(\+?966|0)5\d{8}$/.test(String(v).replace(/[\s-]/g, ''))
    ? `${label} must look like 05XXXXXXXX.`
    : '';

export const date = (label) => (v) => (v && Number.isNaN(new Date(v).getTime()) ? `${label} is not a valid date.` : '');

/**
 * Run a rules object against values.
 * rules = { fieldName: [validatorFn, ...] }
 * → { fieldName: 'first error message' } (empty object when valid)
 */
export function runValidation(values, rules) {
  const errors = {};
  for (const [field, fns] of Object.entries(rules)) {
    for (const fn of fns) {
      const message = fn(values[field], values);
      if (message) { errors[field] = message; break; }
    }
  }
  return errors;
}
