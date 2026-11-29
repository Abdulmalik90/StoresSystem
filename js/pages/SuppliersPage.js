/**
 * SUPPLIERS
 * UI components : createTablePage (SearchBar, FilterSelect, DataTable, Pagination), detail modal
 * State         : handled by createTablePage (search, filters, sort, paging)
 * Data models   : Supplier (+ Product, Category for "products supplied")
 * Service layer : supplierService.getSuppliers / addSupplier / updateSupplier / deleteSupplier
 */
import { html } from '../utils/dom.js';
import { appState } from '../state/appState.js';
import { supplierService } from '../services/index.js';
import { loadLookups, toOptions } from '../services/lookupService.js';
import { createTablePage } from './shared/createTablePage.js';
import { RowActions } from '../components/DataTable.js';
import { Icon } from '../components/Icon.js';
import { confirmDelete } from '../components/ConfirmDialog.js';
import { initials } from '../utils/format.js';
import { openSupplierForm } from './shared/entityForms.js';
import { openSupplierDetails } from './shared/detailModals.js';

const productsOf = (ctx, supplierId) => ctx.products.filter((p) => p.supplierId === supplierId);

export default createTablePage({
  title: 'Suppliers',
  icon: 'truck',
  subtitle: 'Vendors that keep the shelves stocked.',
  addLabel: 'Add Supplier',
  searchPlaceholder: 'Search by name, phone or email…',

  async load(state) {
    // 🔌 GET /api/suppliers?search=   +   GET /api/products, /api/categories
    const [rows, lookups] = await Promise.all([
      supplierService.getSuppliers({ search: state.search }),
      loadLookups(['products', 'categories']),
    ]);
    return { rows, ...lookups };
  },

  filters: (ctx) => [
    { name: 'category', label: 'Category supplied', allLabel: 'All categories', options: toOptions(ctx.categories || []) },
    { name: 'stock', label: 'Stock status', allLabel: 'Any stock status', options: [{ value: 'alerts', label: 'Has low / out-of-stock items' }, { value: 'none', label: 'No products yet' }] },
  ],

  filterRow(row, f, ctx) {
    const items = productsOf(ctx, row.id);
    if (f.category && !items.some((p) => p.categoryId === Number(f.category))) return false;
    if (f.stock === 'alerts' && !items.some((p) => p.quantity <= appState.get().lowStockThreshold)) return false;
    if (f.stock === 'none' && items.length) return false;
    return true;
  },

  accessors: (ctx) => ({ products: (r) => productsOf(ctx, r.id).length }),

  columns: (ctx) => [
    { key: 'name', label: 'Supplier', sortable: true, render: (s) => html`<div class="cell-person"><span class="avatar tone-teal">${initials(s.name)}</span><div><strong>${s.name}</strong><span class="mono">SID ${s.id}</span></div></div>` },
    { key: 'mobile', label: 'Contact Number', render: (s) => html`<a class="contact-link" href="tel:${s.mobile}">${Icon('phone', { size: 14 })}${s.mobile}</a>` },
    { key: 'email', label: 'Email', sortable: true, hideBelow: 'md', render: (s) => html`<a class="contact-link" href="mailto:${s.email}">${Icon('mail', { size: 14 })}${s.email}</a>` },
    {
      key: 'products', label: 'Products Supplied', sortable: true,
      render: (s) => {
        const items = productsOf(ctx, s.id);
        const cats = [...new Set(items.map((p) => ctx.categoryById.get(p.categoryId)?.name).filter(Boolean))];
        const alerts = items.filter((p) => p.quantity <= appState.get().lowStockThreshold).length;
        return html`<div class="cell-supplied"><strong>${items.length}</strong> <span class="muted">products</span>
          ${alerts ? html`<span class="mini-alert" title="${alerts} need restock">${Icon('alert', { size: 12 })}${alerts}</span>` : ''}
          <div class="tag-row">${cats.slice(0, 3).map((c) => html`<span class="tag tag-sm">${c}</span>`)}${cats.length > 3 ? html`<span class="tag tag-sm">+${cats.length - 3}</span>` : ''}</div></div>`;
      },
    },
    { key: 'actions', label: 'Actions', align: 'right', render: () => RowActions() },
  ],

  summary: (rows, ctx) => html`<div class="result-summary"><span><strong>${rows.length}</strong> suppliers</span><span><strong>${ctx.products.length}</strong> products sourced</span></div>`,

  onAdd: () => openSupplierForm(),

  onView(row, ctx, { reload }) {
    openSupplierDetails(row, {
      products: productsOf(ctx, row.id),
      categoryById: ctx.categoryById,
      onEdit: async () => { if (await openSupplierForm(row)) reload(); },
    });
    return false;
  },

  onEdit: (row) => openSupplierForm(row),

  onDelete(row, ctx) {
    const count = productsOf(ctx, row.id).length;
    return confirmDelete({
      entity: 'Supplier',
      name: row.name,
      details: [row.email, `${count} product${count === 1 ? '' : 's'} supplied`],
      warning: count ? 'Suppliers linked to products cannot be deleted (foreign key). Reassign those products first.' : null,
      onConfirm: () => supplierService.deleteSupplier(row.id, row), // 🔌 DELETE /api/suppliers/:sid
    });
  },
});
