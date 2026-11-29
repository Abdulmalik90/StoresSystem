/**
 * MOCK TRANSPORT — an in-browser imitation of the REST API.
 * ---------------------------------------------------------------
 * It speaks the exact contract documented in docs/API_CONTRACT.md:
 * same URLs, same JSON shapes, same status codes. It also imitates
 * SQL behaviour (auto-increment IDs, foreign-key checks, LIKE search,
 * a transaction for creating receipts) so the UI is tested against
 * realistic responses and error cases.
 *
 * Used only when CONFIG.USE_MOCK === true.
 */
import { CONFIG } from '../config.js';
import { ApiError } from './apiError.js';
import * as seed from '../mock/seedData.js';

const STORAGE_KEY = 'ama-store-mock-db-v1';
const DAY_MS = 86400000;

/* ---------------- database bootstrap / persistence ---------------- */

function freshDb() {
  const now = new Date();
  const { receipts, receipt_details } = seed.generateReceipts(now);
  return {
    savedAt: now.toISOString(),
    category: structuredClone(seed.categories),
    supplier: structuredClone(seed.suppliers),
    product: structuredClone(seed.products),
    customer: structuredClone(seed.customers),
    employee: structuredClone(seed.employees),
    receipt: receipts,
    contains: receipt_details,
  };
}

/** Keep demo data "current": shift stored dates forward by the days elapsed. */
function shiftDates(db) {
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(new Date()) - startOfDay(new Date(db.savedAt))) / DAY_MS);
  if (days > 0) {
    db.receipt.forEach((r) => { r.date = new Date(new Date(r.date).getTime() + days * DAY_MS).toISOString(); });
    db.savedAt = new Date().toISOString();
  }
  return db;
}

function loadDb() {
  if (CONFIG.MOCK_PERSIST) {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return shiftDates(JSON.parse(stored));
    } catch { /* storage unavailable → fall back to fresh data */ }
  }
  return freshDb();
}

let db = loadDb();

function persist() {
  if (!CONFIG.MOCK_PERSIST) return;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); } catch { /* ignore */ }
}

export function resetMockDatabase() {
  db = freshDb();
  persist();
}

/* ---------------- demo session (stands in for the Flask login cookie) ---------------- */

const SESSION_KEY = 'ama-store-demo-session';

export function setDemoSession(eid) {
  try { localStorage.setItem(SESSION_KEY, String(eid)); } catch { /* ignore */ }
}

function clearDemoSession() {
  try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
}

/** The signed-in employee row, or null. */
function sessionUser() {
  let eid = null;
  try { eid = Number(localStorage.getItem(SESSION_KEY)); } catch { /* ignore */ }
  return eid ? db.employee.find((e) => e.eid === eid) || null : null;
}

const accessRole = (emp) => String(emp?.role || '').toLowerCase(); // 'admin' | 'cashier' | ''

/** Demo accounts offered on the login screen in mock mode. */
export function demoAccounts() {
  return clone(db.employee);
}

/* ---------------- helpers ---------------- */

const clone = (v) => structuredClone(v);
const nextId = (rows, key) => rows.reduce((max, r) => Math.max(max, r[key]), 0) + 1;
const like = (value, term) => String(value ?? '').toLowerCase().includes(term);
const fail = (status, message, code, details) => { throw new ApiError(message, { status, code, details }); };

function requireFields(body, fields) {
  const details = {};
  for (const f of fields) {
    if (body?.[f] === undefined || body?.[f] === null || String(body[f]).trim() === '') details[f] = `${f} is required`;
  }
  if (Object.keys(details).length) fail(400, 'Missing required fields.', 'VALIDATION', details);
}

function findOr404(table, key, id, label) {
  const row = db[table].find((r) => r[key] === Number(id));
  if (!row) fail(404, `${label} #${id} was not found.`, 'NOT_FOUND');
  return row;
}

function assertUnique(table, key, column, value, ignoreId, label) {
  const dup = db[table].find((r) => String(r[column]).toLowerCase() === String(value).trim().toLowerCase() && r[key] !== Number(ignoreId));
  if (dup) fail(409, `A ${label} named "${value}" already exists.`, 'CONFLICT');
}

function assertFk(table, key, id, label) {
  if (!db[table].some((r) => r[key] === Number(id))) fail(400, `${label} #${id} does not exist.`, 'VALIDATION', { [key]: 'invalid reference' });
}

function receiptWithItems(r) {
  return { ...clone(r), items: db.contains.filter((c) => c.rid === r.rid).map(({ pid, quantity_sold, price_at_sale }) => ({ pid, quantity_sold, price_at_sale })) };
}

/* ---------------- resource definitions ---------------- */

const resources = {
  categories: {
    table: 'category', key: 'category_id', label: 'Category',
    search: (r, t) => like(r.category_name, t) || String(r.category_id) === t,
    validate(body, id) {
      requireFields(body, ['category_name']);
      assertUnique('category', 'category_id', 'category_name', body.category_name, id, 'category');
    },
    columns: ['category_name'],
    references: (id) => {
      const n = db.product.filter((p) => p.category_id === id).length;
      return n ? `it still has ${n} product(s). Move or delete them first` : null;
    },
  },
  suppliers: {
    table: 'supplier', key: 'sid', label: 'Supplier',
    search: (r, t) => like(r.sname, t) || like(r.email, t) || like(r.mobile_number, t) || String(r.sid) === t,
    validate: (body) => requireFields(body, ['sname', 'mobile_number', 'email']),
    columns: ['sname', 'mobile_number', 'email'],
    references: (id) => {
      const n = db.product.filter((p) => p.sid === id).length;
      return n ? `${n} product(s) are linked to this supplier` : null;
    },
  },
  customers: {
    table: 'customer', key: 'cid', label: 'Customer',
    search: (r, t) => like(r.cname, t) || like(r.mobile_number, t) || String(r.cid) === t,
    validate: (body) => requireFields(body, ['cname', 'mobile_number']),
    columns: ['cname', 'mobile_number'],
    references: (id) => {
      const n = db.receipt.filter((r) => r.cid === id).length;
      return n ? `this customer has ${n} receipt(s)` : null;
    },
  },
  employees: {
    table: 'employee', key: 'eid', label: 'Employee',
    search: (r, t) => like(r.ename, t) || like(r.email, t) || like(r.role, t) || String(r.eid) === t,
    filters: { role: (r, v) => (v === 'pending' ? !r.role : String(r.role || '').toLowerCase() === String(v).toLowerCase()) },
    validate: (body) => requireFields(body, ['ename', 'email', 'join_date']),
    columns: ['ename', 'email', 'role', 'join_date', 'mobile_number'],
    references: (id) => {
      const n = db.receipt.filter((r) => r.eid === id).length;
      return n ? `this employee issued ${n} receipt(s)` : null;
    },
  },
  products: {
    table: 'product', key: 'pid', label: 'Product',
    search: (r, t) => like(r.pname, t) || String(r.pid) === t,
    filters: {
      category_id: (r, v) => r.category_id === Number(v),
      sid: (r, v) => r.sid === Number(v),
    },
    validate(body) {
      requireFields(body, ['pname', 'price', 'quantity', 'category_id', 'sid']);
      if (Number(body.price) < 0) fail(400, 'Price cannot be negative.', 'VALIDATION', { price: 'must be ≥ 0' });
      if (!Number.isInteger(Number(body.quantity)) || Number(body.quantity) < 0) fail(400, 'Quantity must be a whole number ≥ 0.', 'VALIDATION', { quantity: 'invalid' });
      const d = Number(body.discount ?? 0);
      if (d < 0 || d > 100) fail(400, 'Discount must be between 0 and 100.', 'VALIDATION', { discount: 'invalid' });
      assertFk('category', 'category_id', body.category_id, 'Category');
      assertFk('supplier', 'sid', body.sid, 'Supplier');
    },
    columns: ['pname', 'price', 'quantity', 'discount', 'category_id', 'sid'],
    coerce: (b) => ({ ...b, price: Number(b.price), quantity: Number(b.quantity), discount: Number(b.discount ?? 0), category_id: Number(b.category_id), sid: Number(b.sid) }),
    references: (id) => {
      const n = new Set(db.contains.filter((c) => c.pid === id).map((c) => c.rid)).size;
      return n ? `it appears on ${n} receipt(s)` : null;
    },
  },
};

/* ---------------- generic CRUD handlers ---------------- */

function list(res, params) {
  let rows = db[res.table];
  const term = String(params.search ?? '').trim().toLowerCase();
  if (term) rows = rows.filter((r) => res.search(r, term));
  for (const [name, test] of Object.entries(res.filters || {})) {
    if (params[name] !== undefined && params[name] !== '' && params[name] !== null) rows = rows.filter((r) => test(r, params[name]));
  }
  return clone(rows);
}

function create(res, body) {
  res.validate(body, null);
  const data = res.coerce ? res.coerce(body) : body;
  const row = { [res.key]: nextId(db[res.table], res.key) };
  res.columns.forEach((c) => { row[c] = typeof data[c] === 'string' ? data[c].trim() : data[c]; });
  db[res.table].push(row);
  persist();
  return clone(row);
}

function update(res, id, body) {
  const row = findOr404(res.table, res.key, id, res.label);
  res.validate(body, id);
  const data = res.coerce ? res.coerce(body) : body;
  res.columns.forEach((c) => { if (data[c] !== undefined) row[c] = typeof data[c] === 'string' ? data[c].trim() : data[c]; });
  persist();
  return clone(row);
}

function remove(res, id) {
  findOr404(res.table, res.key, id, res.label);
  const blocker = res.references(Number(id));
  if (blocker) fail(409, `Cannot delete this ${res.label.toLowerCase()}: ${blocker}.`, 'CONFLICT');
  db[res.table] = db[res.table].filter((r) => r[res.key] !== Number(id));
  persist();
  return { success: true };
}

/* ---------------- receipts (header + Contains rows) ---------------- */

const receipts = {
  list(params) {
    let rows = db.receipt;
    const term = String(params.search ?? '').trim().toLowerCase().replace(/^#/, '');
    if (term) {
      const names = new Map(db.customer.map((c) => [c.cid, c.cname.toLowerCase()]));
      rows = rows.filter((r) => String(r.rid).includes(term) || (names.get(r.cid) || '').includes(term));
    }
    if (params.cid) rows = rows.filter((r) => r.cid === Number(params.cid));
    if (params.eid) rows = rows.filter((r) => r.eid === Number(params.eid));
    if (params.from) rows = rows.filter((r) => new Date(r.date) >= new Date(`${params.from}T00:00:00`));
    if (params.to) rows = rows.filter((r) => new Date(r.date) <= new Date(`${params.to}T23:59:59`));
    return [...rows].sort((a, b) => new Date(b.date) - new Date(a.date)).map(receiptWithItems);
  },
  get: (id) => receiptWithItems(findOr404('receipt', 'rid', id, 'Receipt')),

  /** Simulates one SQL transaction: INSERT Receipt, INSERT Contains rows, UPDATE Product stock. */
  create(body) {
    // A real backend takes EID from the logged-in session; cashiers can't sell "as" someone else.
    const user = sessionUser();
    if (accessRole(user) === 'cashier') body.eid = user.eid;
    requireFields(body, ['cid', 'eid']);
    if (!Array.isArray(body.items) || body.items.length === 0) fail(400, 'A receipt needs at least one product.', 'VALIDATION');
    assertFk('customer', 'cid', body.cid, 'Customer');
    assertFk('employee', 'eid', body.eid, 'Employee');

    let gross = 0;
    let discount = 0;
    const lines = body.items.map((item) => {
      const p = findOr404('product', 'pid', item.pid, 'Product');
      const qty = Number(item.quantity_sold);
      if (!Number.isInteger(qty) || qty <= 0) fail(400, `Invalid quantity for ${p.pname}.`, 'VALIDATION');
      if (qty > p.quantity) fail(409, `Not enough stock for ${p.pname} (only ${p.quantity} left).`, 'CONFLICT');
      gross += p.price * qty;
      discount += (p.price * qty * p.discount) / 100;
      return { p, qty };
    });

    const rid = nextId(db.receipt, 'rid');
    const row = {
      rid,
      date: new Date().toISOString(),
      total_discount: Math.round(discount * 100) / 100,
      total_price: Math.round((gross - discount) * 100) / 100,
      cid: Number(body.cid),
      eid: Number(body.eid),
    };
    db.receipt.push(row);
    lines.forEach(({ p, qty }) => {
      db.contains.push({ rid, pid: p.pid, quantity_sold: qty, price_at_sale: p.price });
      p.quantity -= qty;
    });
    persist();
    return receiptWithItems(row);
  },

  /** PUT — one transaction: put old stock back, check new stock, rewrite Contains rows, recompute totals.
   *  Lines that already existed keep their original Price_At_Sale; new lines use the current price. */
  update(id, body) {
    const row = findOr404('receipt', 'rid', id, 'Receipt');
    const user = sessionUser();
    if (accessRole(user) === 'cashier' && row.eid !== user.eid) fail(403, 'Cashiers can only edit their own receipts.', 'FORBIDDEN');
    requireFields(body, ['cid']);
    if (!Array.isArray(body.items) || body.items.length === 0) fail(400, 'A receipt needs at least one product.', 'VALIDATION');
    assertFk('customer', 'cid', body.cid, 'Customer');

    const oldLines = db.contains.filter((c) => c.rid === row.rid);
    const oldQty = new Map(oldLines.map((c) => [c.pid, c.quantity_sold]));
    const oldPrice = new Map(oldLines.map((c) => [c.pid, c.price_at_sale]));

    let gross = 0;
    let discount = 0;
    const lines = body.items.map((item) => {
      const p = findOr404('product', 'pid', item.pid, 'Product');
      const qty = Number(item.quantity_sold);
      if (!Number.isInteger(qty) || qty <= 0) fail(400, `Invalid quantity for ${p.pname}.`, 'VALIDATION');
      const available = p.quantity + (oldQty.get(p.pid) || 0);
      if (qty > available) fail(409, `Not enough stock for ${p.pname} (only ${available} available).`, 'CONFLICT');
      const price = oldPrice.has(p.pid) ? oldPrice.get(p.pid) : p.price;
      gross += price * qty;
      discount += (price * qty * p.discount) / 100;
      return { p, qty, price };
    });

    // apply (all checks passed → "COMMIT")
    oldLines.forEach((c) => { const p = db.product.find((x) => x.pid === c.pid); if (p) p.quantity += c.quantity_sold; });
    db.contains = db.contains.filter((c) => c.rid !== row.rid);
    lines.forEach(({ p, qty, price }) => {
      db.contains.push({ rid: row.rid, pid: p.pid, quantity_sold: qty, price_at_sale: price });
      p.quantity -= qty;
    });
    row.cid = Number(body.cid);
    row.total_discount = Math.round(discount * 100) / 100;
    row.total_price = Math.round((gross - discount) * 100) / 100;
    persist();
    return receiptWithItems(row);
  },

  remove(id) {
    if (accessRole(sessionUser()) === 'cashier') fail(403, 'Only admins can delete receipts.', 'FORBIDDEN');
    findOr404('receipt', 'rid', id, 'Receipt');
    db.contains = db.contains.filter((c) => c.rid !== Number(id));
    db.receipt = db.receipt.filter((r) => r.rid !== Number(id));
    persist();
    return { success: true };
  },
};

/* ---------------- router ---------------- */

function route(method, path, params, body) {
  const [, resource, id] = path.split('/'); // "/products/7" → ["", "products", "7"]

  if (resource === 'me' && method === 'GET') {
    const user = sessionUser();
    if (!user) fail(401, 'Not signed in.', 'UNAUTHORIZED');
    return clone(user);
  }
  if (resource === 'logout' && method === 'POST') {
    clearDemoSession();
    return { success: true };
  }

  if (resource === 'receipts') {
    if (method === 'GET' && !id) return receipts.list(params);
    if (method === 'GET') return receipts.get(id);
    if (method === 'POST' && !id) return receipts.create(body);
    if (method === 'PUT' && id) return receipts.update(id, body);
    if (method === 'DELETE' && id) return receipts.remove(id);
    fail(405, `${method} ${path} is not supported.`, 'ERROR');
  }

  const res = resources[resource];
  if (!res) fail(404, `Unknown endpoint ${path}.`, 'NOT_FOUND');
  if (method === 'GET' && !id) return list(res, params);
  if (method === 'GET') return clone(findOr404(res.table, res.key, id, res.label));
  if (method === 'POST' && !id) return create(res, body);
  if (method === 'PUT' && id) return update(res, id, body);
  if (method === 'DELETE' && id) return remove(res, id);
  return fail(405, `${method} ${path} is not supported.`, 'ERROR');
}

/** Same signature as the fetch transport in httpClient.js */
export function mockAdapter(method, path, { params = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(route(method, path, params, body === undefined ? undefined : clone(body)));
      } catch (err) {
        reject(err instanceof ApiError ? err : new ApiError(err.message || 'Mock server error', { status: 500, code: 'SERVER' }));
      }
    }, CONFIG.MOCK_LATENCY_MS * (0.6 + Math.random() * 0.8));
  });
}
