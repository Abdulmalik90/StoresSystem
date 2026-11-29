/**
 * CUSTOMERS
 * UI components : createTablePage, customer profile modal, receipt modal
 * State         : handled by createTablePage
 * Data models   : Customer (+ Receipt for purchase count / spending)
 * Service layer : customerService.getCustomers / addCustomer / updateCustomer / deleteCustomer
 */
import { html } from '../utils/dom.js';
import { customerService, receiptService } from '../services/index.js';
import { loadLookups } from '../services/lookupService.js';
import { customerStats } from '../services/insights.js';
import { createTablePage } from './shared/createTablePage.js';
import { RowActions } from '../components/DataTable.js';
import { Icon } from '../components/Icon.js';
import { confirmDelete } from '../components/ConfirmDialog.js';
import { formatMoney, formatDate, initials } from '../utils/format.js';
import { openCustomerForm } from './shared/entityForms.js';
import { openCustomerProfile, openReceiptDetails } from './shared/detailModals.js';

const DAY_MS = 86400000;
const EMPTY = { count: 0, total: 0, last: null };
/** Loyalty tier by lifetime spending (frontend-only, not stored in the DB). */
export const tierOf = (total) => (total >= 15000 ? 'Gold' : total >= 6000 ? 'Silver' : 'Standard');

export default createTablePage({
  title: 'Customers',
  icon: 'users',
  subtitle: 'Customer profiles, purchase history and spending.',
  addLabel: 'Add Customer',
  searchPlaceholder: 'Search by name or mobile number…',
  defaultSort: { key: 'total', dir: 'desc' },

  async load(state) {
    // 🔌 GET /api/customers?search=   +   GET /api/receipts (for stats)
    const [rows, receipts, lookups] = await Promise.all([
      customerService.getCustomers({ search: state.search }),
      receiptService.getReceipts(),
      loadLookups(['products', 'employees', 'customers']),
    ]);
    return { rows, receipts, stats: customerStats(receipts), ...lookups };
  },

  filters: () => [
    { name: 'activity', label: 'Activity', allLabel: 'All customers', options: [
      { value: 'recent', label: 'Bought in last 30 days' },
      { value: 'inactive', label: 'No purchase in 30 days' },
      { value: 'never', label: 'Never purchased' },
    ] },
    { name: 'tier', label: 'Tier', allLabel: 'All tiers', options: ['Gold', 'Silver', 'Standard'].map((t) => ({ value: t, label: t })) },
  ],

  filterRow(row, f, ctx) {
    const s = ctx.stats.get(row.id) || EMPTY;
    const recent = s.last && Date.now() - s.last.getTime() <= 30 * DAY_MS;
    if (f.activity === 'recent' && !recent) return false;
    if (f.activity === 'inactive' && (recent || !s.count)) return false;
    if (f.activity === 'never' && s.count) return false;
    if (f.tier && tierOf(s.total) !== f.tier) return false;
    return true;
  },

  accessors: (ctx) => ({
    count: (r) => (ctx.stats.get(r.id) || EMPTY).count,
    total: (r) => (ctx.stats.get(r.id) || EMPTY).total,
    last: (r) => (ctx.stats.get(r.id) || EMPTY).last,
  }),

  columns: (ctx) => [
    { key: 'name', label: 'Customer', sortable: true, render: (c) => html`<div class="cell-person"><span class="avatar">${initials(c.name)}</span><div><strong>${c.name}</strong><span class="mono">CID ${c.id}</span></div></div>` },
    { key: 'mobile', label: 'Mobile Number', render: (c) => html`<a class="contact-link" href="tel:${c.mobile}">${Icon('phone', { size: 14 })}${c.mobile}</a>` },
    { key: 'count', label: 'Purchases', sortable: true, align: 'center', render: (c) => html`<span class="count-pill">${(ctx.stats.get(c.id) || EMPTY).count}</span>` },
    { key: 'total', label: 'Total Spending', sortable: true, align: 'right', render: (c) => html`<strong>${formatMoney((ctx.stats.get(c.id) || EMPTY).total)}</strong>` },
    { key: 'last', label: 'Last Purchase', sortable: true, hideBelow: 'md', render: (c) => formatDate((ctx.stats.get(c.id) || EMPTY).last) },
    { key: 'tier', label: 'Tier', hideBelow: 'lg', render: (c) => { const t = tierOf((ctx.stats.get(c.id) || EMPTY).total); return html`<span class="tier tier-${t.toLowerCase()}">${Icon('star', { size: 12 })}${t}</span>`; } },
    { key: 'actions', label: 'Actions', align: 'right', render: () => RowActions() },
  ],

  summary: (rows, ctx) => {
    const total = rows.reduce((s, r) => s + (ctx.stats.get(r.id) || EMPTY).total, 0);
    return html`<div class="result-summary"><span><strong>${rows.length}</strong> customers</span><span>Lifetime sales <strong>${formatMoney(total)}</strong></span></div>`;
  },

  onAdd: () => openCustomerForm(),

  onView(row, ctx, { reload }) {
    const lookups = { productById: ctx.productById, customerById: ctx.customerById, employeeById: ctx.employeeById };
    openCustomerProfile(row, {
      receipts: ctx.receipts.filter((r) => r.customerId === row.id),
      lookups,
      onEdit: async () => { if (await openCustomerForm(row)) reload(); },
      onOpenReceipt: (id) => {
        const receipt = ctx.receipts.find((r) => r.id === id);
        if (receipt) openReceiptDetails(receipt, lookups);
      },
    });
    return false;
  },

  onEdit: (row) => openCustomerForm(row),

  onDelete(row, ctx) {
    const s = ctx.stats.get(row.id) || EMPTY;
    return confirmDelete({
      entity: 'Customer',
      name: row.name,
      details: [row.mobile, `${s.count} purchase${s.count === 1 ? '' : 's'} on record`],
      warning: s.count ? 'Customers with receipts cannot be deleted (foreign key) — their sales history must be kept.' : null,
      onConfirm: () => customerService.deleteCustomer(row.id, row), // 🔌 DELETE /api/customers/:cid
    });
  },
});
