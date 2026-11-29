/**
 * PRODUCTS — the core page.
 * UI components : PageHeader, SearchBar, FilterSelect, ChipFilter, DataTable,
 *                 ProductCard, Pagination, StockBadge, StockBar, modals
 * State         : local `state` object below (filters, sort, paging, view)
 * Data models   : Product (+ Category, Supplier for joins)
 * Service layer : productService.getProducts({ search, categoryId, supplierId })  → 🔌 GET
 *                 productService.addProduct / updateProduct                       → 🔌 POST / PUT
 *                 productService.deleteProduct                                    → 🔌 DELETE
 */
import { html, setHtml, qs, delegate, debounce } from '../utils/dom.js';
import { CONFIG } from '../config.js';
import { appState } from '../state/appState.js';
import { productService, receiptService } from '../services/index.js';
import { loadLookups, toOptions } from '../services/lookupService.js';
import { PageHeader, ErrorState, SkeletonRows } from '../components/States.js';
import { Button } from '../components/Button.js';
import { SearchBar, FilterSelect, ChipFilter } from '../components/SearchBar.js';
import { DataTable, sortRows, toggleSort, RowActions } from '../components/DataTable.js';
import { Pagination, paginate } from '../components/Pagination.js';
import { ProductCard } from '../components/ProductCard.js';
import { ProductThumb } from '../components/ProductThumb.js';
import { StockBadge, StockBar, DiscountPill } from '../components/StockIndicators.js';
import { Icon } from '../components/Icon.js';
import { confirmDelete } from '../components/ConfirmDialog.js';
import { EmptyState } from '../components/States.js';
import { formatMoney, discountedPrice, productCode, formatMoneyCompact } from '../utils/format.js';
import { getStockStatus, STOCK_STATUS } from '../utils/stock.js';
import { openProductForm } from './shared/entityForms.js';
import { openProductDetails } from './shared/detailModals.js';

const STOCK_QUERY_MAP = { alert: 'alert', 'low-all': 'alert', out: 'out', low: 'low', running: 'running', in: 'in' };

export default {
  title: 'Products',
  icon: 'box',

  async mount(root, { query }) {
    const state = {
      search: query.q || '',
      categoryId: query.category || '',
      supplierId: query.supplier || '',
      stock: STOCK_QUERY_MAP[query.stock] || '',
      sort: { key: 'name', dir: 'asc' },
      page: 1,
      pageSize: CONFIG.DEFAULT_PAGE_SIZE,
      view: 'table',
      products: [],
      loading: true,
      error: null,
    };
    let lookups = { categories: [], suppliers: [], categoryById: new Map(), supplierById: new Map() };
    const cleanups = [];
    const threshold = () => appState.get().lowStockThreshold;

    /* ---------- derived data ---------- */
    const matchesStock = (p, key) => {
      if (!key) return true;
      if (key === 'alert') return p.quantity <= threshold();
      return getStockStatus(p.quantity).key === key;
    };
    const accessors = {
      category: (p) => lookups.categoryById.get(p.categoryId)?.name || '',
      supplier: (p) => lookups.supplierById.get(p.supplierId)?.name || '',
      price: (p) => discountedPrice(p.price, p.discount),
      status: (p) => p.quantity,
    };
    const visibleRows = () => sortRows(state.products.filter((p) => matchesStock(p, state.stock)), state.sort, accessors);

    /* ---------- templates ---------- */
    const columns = [
      { key: 'name', label: 'Product', sortable: true, className: 'col-product', render: (p) => html`<div class="cell-product">
          ${ProductThumb({ categoryName: lookups.categoryById.get(p.categoryId)?.name, categoryId: p.categoryId })}
          <div><strong>${p.name}</strong><span class="mono">${productCode(p.id)} · PID ${p.id}</span></div></div>` },
      { key: 'category', label: 'Category', sortable: true, hideBelow: 'md', render: (p) => html`<span class="tag">${lookups.categoryById.get(p.categoryId)?.name || '—'}</span>` },
      { key: 'supplier', label: 'Supplier', sortable: true, hideBelow: 'lg', className: 'col-ellipsis', render: (p) => lookups.supplierById.get(p.supplierId)?.name || '—' },
      { key: 'price', label: 'Price', sortable: true, align: 'right', render: (p) => html`<div class="cell-price"><strong>${formatMoney(discountedPrice(p.price, p.discount))}</strong>${p.discount ? html`<span class="price-sub"><span class="discount-pill show-below-xl">-${p.discount}%</span><s>${formatMoney(p.price)}</s></span>` : ''}</div>` },
      { key: 'discount', label: 'Discount', sortable: true, align: 'center', hideBelow: 'xl', render: (p) => DiscountPill(p.discount) },
      { key: 'quantity', label: 'Quantity', sortable: true, width: '130px', render: (p) => StockBar(p.quantity) },
      { key: 'status', label: 'Status', sortable: true, render: (p) => StockBadge(p.quantity) },
      { key: 'actions', label: 'Actions', align: 'right', render: () => RowActions() },
    ];

    function chipOptions() {
      const count = (key) => state.products.filter((p) => matchesStock(p, key)).length;
      return [
        { value: '', label: 'All', count: state.products.length },
        { value: 'alert', label: 'Needs restock', count: count('alert'), tone: 'orange' },
        ...[STOCK_STATUS.IN_STOCK, STOCK_STATUS.RUNNING_LOW, STOCK_STATUS.LOW, STOCK_STATUS.OUT].map((s) => ({ value: s.key, label: s.label, tone: s.tone, count: count(s.key) })),
      ];
    }

    function Shell() {
      return html`${PageHeader({
        title: 'Products',
        subtitle: 'Track every item, price and stock level in the store.',
        icon: 'box',
        actions: Button({ label: 'Add Product', icon: 'plus', action: 'add' }),
      })}
      <section class="card">
        <div class="toolbar">
          ${SearchBar({ value: state.search, placeholder: 'Search by product name or ID…', label: 'Search products' })}
          <div class="toolbar-filters" data-region="filters"></div>
          <div class="view-toggle" role="group" aria-label="View">
            <button type="button" class="icon-btn ${state.view === 'table' ? 'is-active' : ''}" data-action="view-mode" data-mode="table" aria-label="Table view">${Icon('list')}</button>
            <button type="button" class="icon-btn ${state.view === 'grid' ? 'is-active' : ''}" data-action="view-mode" data-mode="grid" aria-label="Grid view">${Icon('grid')}</button>
          </div>
        </div>
        <div class="toolbar-chips" data-region="chips"></div>
        <div data-region="summary"></div>
        <div data-region="results"></div>
        <div data-region="pagination"></div>
      </section>`;
    }

    function renderFilters() {
      setHtml(qs('[data-region="filters"]', root), html`
        ${FilterSelect({ name: 'categoryId', label: 'Category', value: state.categoryId, options: toOptions(lookups.categories), allLabel: 'All categories' })}
        ${FilterSelect({ name: 'supplierId', label: 'Supplier', value: state.supplierId, options: toOptions(lookups.suppliers), allLabel: 'All suppliers' })}`);
    }

    function renderResults() {
      const chips = qs('[data-region="chips"]', root);
      const summary = qs('[data-region="summary"]', root);
      const results = qs('[data-region="results"]', root);
      const pager = qs('[data-region="pagination"]', root);
      qs('.view-toggle', root).querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === state.view));

      if (state.error) { setHtml(chips, ''); setHtml(summary, ''); setHtml(pager, ''); setHtml(results, ErrorState({ message: state.error })); return; }
      setHtml(chips, ChipFilter({ name: 'stock', value: state.stock, options: chipOptions() }));
      if (state.loading) { setHtml(results, SkeletonRows(8, 7)); setHtml(pager, ''); return; }

      const rows = visibleRows();
      const totalPages = Math.max(1, Math.ceil(rows.length / state.pageSize));
      if (state.page > totalPages) state.page = totalPages;
      const pageRows = paginate(rows, state.page, state.pageSize);
      const value = rows.reduce((s, p) => s + discountedPrice(p.price, p.discount) * p.quantity, 0);
      const units = rows.reduce((s, p) => s + p.quantity, 0);
      setHtml(summary, html`<div class="result-summary"><span><strong>${rows.length}</strong> products</span><span><strong>${units}</strong> units</span><span>Stock value <strong>${formatMoneyCompact(value)}</strong></span></div>`);

      const empty = { icon: 'search', title: 'No products match your filters', message: 'Try another search term or clear the filters.', action: { label: 'Clear filters', variant: 'secondary', icon: 'x', action: 'clear-filters' } };
      if (state.view === 'grid') {
        setHtml(results, pageRows.length
          ? html`<div class="product-grid">${pageRows.map((p) => ProductCard({ product: p, categoryName: lookups.categoryById.get(p.categoryId)?.name, supplierName: lookups.supplierById.get(p.supplierId)?.name }))}</div>`
          : EmptyState(empty));
      } else {
        setHtml(results, DataTable({ columns, rows: pageRows, sort: state.sort, empty, caption: 'Products' }));
      }
      setHtml(pager, rows.length ? Pagination({ page: state.page, pageSize: state.pageSize, total: rows.length }) : '');
    }

    /* ---------- data ---------- */
    async function fetchProducts() {
      state.loading = true;
      state.error = null;
      renderResults();
      try {
        // 🔌 GET /api/products?search=&category_id=&sid=
        state.products = await productService.getProducts({ search: state.search, categoryId: state.categoryId, supplierId: state.supplierId });
      } catch (err) {
        state.error = err.message;
      } finally {
        state.loading = false;
        renderResults();
      }
    }

    async function init() {
      setHtml(root, Shell());
      renderResults();
      try {
        lookups = await loadLookups(['categories', 'suppliers']);
      } catch (err) {
        state.error = err.message;
        state.loading = false;
        renderResults();
        return;
      }
      renderFilters();
      await fetchProducts();
      if (query.highlight) {
        const p = state.products.find((x) => x.id === Number(query.highlight));
        if (p) showDetails(p);
      }
    }

    /* ---------- actions ---------- */
    const findProduct = (el) => state.products.find((p) => p.id === Number(el.closest('[data-row-id]')?.dataset.rowId));

    async function showDetails(product) {
      let unitsSold = 0;
      try {
        const receipts = await receiptService.getReceipts();
        unitsSold = receipts.reduce((s, r) => s + r.items.filter((i) => i.productId === product.id).reduce((a, i) => a + i.quantitySold, 0), 0);
      } catch { /* sales figure is optional */ }
      openProductDetails(product, {
        category: lookups.categoryById.get(product.categoryId),
        supplier: lookups.supplierById.get(product.supplierId),
        unitsSold,
        onEdit: () => edit(product),
        onDelete: () => remove(product),
      });
    }

    async function edit(product) {
      if (await openProductForm(product)) fetchProducts();
    }

    async function remove(product) {
      const deleted = await confirmDelete({
        entity: 'Product',
        name: product.name,
        details: [`${productCode(product.id)} · ${lookups.categoryById.get(product.categoryId)?.name || ''}`, `${product.quantity} units in stock · ${formatMoney(product.price)}`],
        onConfirm: () => productService.deleteProduct(product.id, product), // 🔌 DELETE /api/products/:pid
      });
      if (deleted) fetchProducts();
    }

    const onSearch = debounce((value) => { state.search = value; state.page = 1; fetchProducts(); }, 300);

    cleanups.push(delegate(root, 'input', '[data-role="search"]', (e, el) => {
      el.closest('.search-bar').classList.toggle('has-value', Boolean(el.value));
      onSearch(el.value.trim());
    }));

    cleanups.push(delegate(root, 'change', '[data-filter]', (e, el) => {
      state[el.dataset.filter] = el.value;
      state.page = 1;
      fetchProducts();
    }));

    cleanups.push(delegate(root, 'change', '[data-role="page-size"]', (e, el) => {
      state.pageSize = Number(el.value);
      state.page = 1;
      renderResults();
    }));

    cleanups.push(delegate(root, 'click', '[data-chip="stock"]', (e, el) => {
      state.stock = el.dataset.value;
      state.page = 1;
      renderResults();
    }));

    cleanups.push(delegate(root, 'click', '[data-action]', async (e, el) => {
      const { action } = el.dataset;
      if (action === 'add') { if (await openProductForm()) fetchProducts(); }
      else if (action === 'retry') init();
      else if (action === 'sort') { state.sort = toggleSort(state.sort, el.dataset.key); renderResults(); }
      else if (action === 'page') { state.page = Number(el.dataset.page); renderResults(); qs('[data-region="results"]', root).scrollIntoView({ block: 'nearest' }); }
      else if (action === 'view-mode') { state.view = el.dataset.mode; state.page = 1; renderResults(); }
      else if (action === 'clear-search') { qs('[data-role="search"]', root).value = ''; el.closest('.search-bar').classList.remove('has-value'); state.search = ''; fetchProducts(); }
      else if (action === 'clear-filters') {
        Object.assign(state, { search: '', categoryId: '', supplierId: '', stock: '', page: 1 });
        qs('[data-role="search"]', root).value = '';
        renderFilters();
        fetchProducts();
      } else {
        const product = findProduct(el);
        if (!product) return;
        if (action === 'view') showDetails(product);
        if (action === 'edit') edit(product);
        if (action === 'delete') remove(product);
      }
    }));

    // Clicking a row (not a button) opens the details modal.
    cleanups.push(delegate(root, 'click', 'tr[data-row-id]', (e, el) => {
      if (e.target.closest('button, a')) return;
      const product = findProduct(el);
      if (product) showDetails(product);
    }));

    await init();
    return () => cleanups.forEach((fn) => fn());
  },
};
