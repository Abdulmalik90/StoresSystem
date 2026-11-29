/**
 * RECEIPTS (admin)  &  MY RECEIPTS (cashier)
 * UI components : createTablePage, ReceiptView modal (printable)
 * State         : handled by createTablePage (+ date range filter)
 * Data models   : Receipt + ReceiptItem (Contains) + Customer, Employee, Product
 * Service layer : receiptService.getReceipts({ search, customerId, employeeId, from, to }) → 🔌 GET
 *                 edit → POS page in edit mode                                          → 🔌 PUT
 *                 receiptService.deleteReceipt (admin only)                             → 🔌 DELETE
 *
 * Permissions
 *   Admin   : all receipts · view · edit · delete
 *   Cashier : only receipts they issued (EID = me) · view · edit · no delete
 */
import { html } from '../utils/dom.js';
import { appState } from '../state/appState.js';
import { receiptService } from '../services/index.js';
import { loadLookups, toOptions } from '../services/lookupService.js';
import { itemsCount, indexById } from '../services/insights.js';
import { createTablePage } from './shared/createTablePage.js';
import { RowActions } from '../components/DataTable.js';
import { Icon } from '../components/Icon.js';
import { confirmDelete } from '../components/ConfirmDialog.js';
import { formatMoney, formatDate, receiptNo, toDateInputValue } from '../utils/format.js';
import { openReceiptDetails } from './shared/detailModals.js';

const DAY_MS = 86400000;
const RANGES = {
  today: () => ({ from: toDateInputValue(new Date()), to: toDateInputValue(new Date()) }),
  '7d': () => ({ from: toDateInputValue(new Date(Date.now() - 6 * DAY_MS)), to: '' }),
  '30d': () => ({ from: toDateInputValue(new Date(Date.now() - 29 * DAY_MS)), to: '' }),
};
const RANGE_OPTIONS = [{ value: 'today', label: 'Today' }, { value: '7d', label: 'Last 7 days' }, { value: '30d', label: 'Last 30 days' }];

const lookupsOf = (ctx) => ({ productById: ctx.productById, customerById: ctx.customerById, employeeById: ctx.employeeById });
const editReceipt = (row) => { window.location.hash = `/pos?edit=${row.id}`; return false; };
const isToday = (d) => d && d.toDateString() === new Date().toDateString();

function createReceiptsPage({ cashier }) {
  const me = () => appState.get().currentUser;

  return createTablePage({
    title: cashier ? 'My Receipts' : 'Receipts',
    icon: 'receipt',
    subtitle: cashier ? 'Receipts you issued. Open one to print it, or edit it if something was entered wrong.' : 'Every sale recorded at the point of sale.',
    searchPlaceholder: 'Search by receipt # or customer name…',
    defaultSort: { key: 'date', dir: 'desc' },
    headerActions: html`<a class="btn btn-primary btn-md" href="#/pos">${Icon('cart', { size: 18 })}<span>New Sale</span></a>`,

    initialFilters: (query) => ({ customer: query.customer || '', employee: '', range: query.range || '' }),

    async load(state) {
      const range = RANGES[state.filters.range]?.() || {};
      const employeeId = cashier ? me().id : state.filters.employee;
      // 🔌 GET /api/receipts?search=&cid=&eid=&from=&to=   (cashier: eid = own EID; backend should enforce it)
      const [rows, lookups] = await Promise.all([
        receiptService.getReceipts({ search: state.search, customerId: state.filters.customer, employeeId, ...range }),
        loadLookups(cashier ? ['customers', 'products'] : ['customers', 'employees', 'products']),
      ]);
      if (cashier) lookups.employeeById = indexById([me()]);
      return { rows, ...lookups };
    },

    filters: (ctx) => [
      { name: 'range', label: 'Date range', allLabel: 'All time', server: true, options: RANGE_OPTIONS },
      { name: 'customer', label: 'Customer', allLabel: 'All customers', server: true, options: toOptions(ctx.customers || []) },
      ...(cashier ? [] : [{ name: 'employee', label: 'Employee', allLabel: 'All employees', server: true, options: toOptions(ctx.employees || []) }]),
    ],

    accessors: (ctx) => ({
      customer: (r) => ctx.customerById.get(r.customerId)?.name || '',
      employee: (r) => ctx.employeeById.get(r.employeeId)?.name || '',
      items: (r) => itemsCount(r),
    }),

    columns: (ctx) => [
      { key: 'id', label: 'Receipt ID', sortable: true, render: (r) => html`<div class="cell-receipt"><span class="receipt-icon">${Icon('receipt', { size: 16 })}</span><strong class="mono">${receiptNo(r.id)}</strong></div>` },
      { key: 'date', label: 'Date', sortable: true, className: 'nowrap', render: (r) => formatDate(r.date, true) },
      { key: 'customer', label: 'Customer', sortable: true, render: (r) => ctx.customerById.get(r.customerId)?.name || `#${r.customerId}` },
      ...(cashier ? [] : [{ key: 'employee', label: 'Employee', sortable: true, hideBelow: 'md', render: (r) => ctx.employeeById.get(r.employeeId)?.name || `#${r.employeeId}` }]),
      { key: 'items', label: 'Items', sortable: true, align: 'center', hideBelow: 'lg', render: (r) => html`<span class="count-pill">${itemsCount(r)}</span>` },
      { key: 'totalDiscount', label: 'Total Discount', sortable: true, align: 'right', hideBelow: 'md', render: (r) => (r.totalDiscount ? html`<span class="text-green">− ${formatMoney(r.totalDiscount)}</span>` : html`<span class="muted">—</span>`) },
      { key: 'totalPrice', label: 'Total Price', sortable: true, align: 'right', render: (r) => html`<strong>${formatMoney(r.totalPrice)}</strong>` },
      { key: 'actions', label: 'Actions', align: 'right', render: () => RowActions({ remove: !cashier }) },
    ],

    summary: (rows) => {
      const revenue = rows.reduce((s, r) => s + r.totalPrice, 0);
      if (cashier) {
        const today = rows.filter((r) => isToday(r.date));
        return html`<div class="result-summary"><span>Today <strong>${today.length}</strong> receipts · <strong>${formatMoney(today.reduce((s, r) => s + r.totalPrice, 0))}</strong></span><span><strong>${rows.length}</strong> receipts shown · <strong>${formatMoney(revenue)}</strong></span></div>`;
      }
      const discount = rows.reduce((s, r) => s + r.totalDiscount, 0);
      return html`<div class="result-summary"><span><strong>${rows.length}</strong> receipts</span><span>Revenue <strong>${formatMoney(revenue)}</strong></span><span>Discounts given <strong class="text-green">${formatMoney(discount)}</strong></span><span>Avg. basket <strong>${formatMoney(rows.length ? revenue / rows.length : 0)}</strong></span></div>`;
    },

    empty: cashier
      ? { icon: 'receipt', title: 'No receipts yet', message: 'Receipts you create at the counter will appear here.', action: { label: 'New Sale', icon: 'cart', action: 'go-pos' } }
      : undefined,

    afterLoad(ctx, { query, open }) {
      if (query.open) {
        const r = ctx.rows.find((x) => x.id === Number(query.open));
        if (r) open(r);
      }
    },

    onAction(action) { if (action === 'go-pos') window.location.hash = '/pos'; },

    onView(row, ctx, { reload }) {
      openReceiptDetails(row, lookupsOf(ctx), {
        onEdit: () => editReceipt(row),
        onDelete: cashier ? null : async () => { if (await deleteReceipt(row, ctx)) reload(); },
      });
      return false;
    },

    onEdit: (row) => editReceipt(row),
    onDelete: cashier ? undefined : (row, ctx) => deleteReceipt(row, ctx),
  });
}

function deleteReceipt(row, ctx) {
  return confirmDelete({
    entity: 'Receipt',
    name: `Receipt ${receiptNo(row.id)}`,
    details: [`${formatDate(row.date, true)} · ${ctx.customerById.get(row.customerId)?.name || ''}`, `${itemsCount(row)} items · ${formatMoney(row.totalPrice)}`],
    warning: 'Its product lines (Contains rows) are deleted with it. Stock is not returned automatically.',
    onConfirm: () => receiptService.deleteReceipt(row.id), // 🔌 DELETE /api/receipts/:rid
  });
}

export default createReceiptsPage({ cashier: false });
export const MyReceiptsPage = createReceiptsPage({ cashier: true });
