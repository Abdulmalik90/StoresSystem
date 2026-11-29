/**
 * Factory for list pages (Suppliers, Customers, Employees, Receipts).
 * Gives every page the same behaviour: debounced server-side search,
 * filters, sortable columns, pagination, loading/error/empty states,
 * row click → details, and View / Edit / Delete actions.
 *
 * cfg = {
 *   title, icon, subtitle, addLabel?, searchPlaceholder,
 *   defaultSort?: { key, dir },
 *   initialFilters?: (query) => ({ name: value }),
 *   load: async (state) => ctx            // must return { rows, ...anything }
 *   filters?: (ctx, state) => [{ name, label, options, allLabel, server? }],
 *   filterRow?: (row, filters, ctx) => boolean,   // client-side filters
 *   columns: (ctx) => DataTable columns,
 *   accessors?: (ctx) => sort accessors,
 *   summary?: (rows, ctx) => SafeHtml,
 *   onAdd?, onView?, onEdit?, onDelete?   // (row, ctx) => Promise<boolean>  (true → reload)
 *   afterLoad?: (ctx, { query, open }) => void,
 *   empty?: EmptyState props
 * }
 */
import { html, setHtml, qs, delegate, debounce } from '../../utils/dom.js';
import { CONFIG } from '../../config.js';
import { PageHeader, ErrorState, SkeletonRows } from '../../components/States.js';
import { Button } from '../../components/Button.js';
import { SearchBar, FilterSelect } from '../../components/SearchBar.js';
import { DataTable, sortRows, toggleSort } from '../../components/DataTable.js';
import { Pagination, paginate } from '../../components/Pagination.js';

export function createTablePage(cfg) {
  return {
    title: cfg.title,
    icon: cfg.icon,

    async mount(root, { query }) {
      const state = {
        search: query.q || '',
        filters: { ...(cfg.initialFilters?.(query) || {}) },
        sort: { ...(cfg.defaultSort || { key: 'name', dir: 'asc' }) },
        page: 1,
        pageSize: CONFIG.DEFAULT_PAGE_SIZE,
        loading: true,
        error: null,
      };
      let ctx = { rows: [] };
      let firstLoad = true;
      const cleanups = [];

      setHtml(root, html`${PageHeader({
        title: cfg.title,
        subtitle: cfg.subtitle,
        icon: cfg.icon,
        actions: cfg.addLabel ? Button({ label: cfg.addLabel, icon: 'plus', action: 'add' }) : (cfg.headerActions || ''),
      })}
      <section class="card">
        <div class="toolbar">
          ${SearchBar({ value: state.search, placeholder: cfg.searchPlaceholder, label: `Search ${cfg.title.toLowerCase()}` })}
          <div class="toolbar-filters" data-region="filters"></div>
        </div>
        <div data-region="summary"></div>
        <div data-region="results"></div>
        <div data-region="pagination"></div>
      </section>`);

      const region = (name) => qs(`[data-region="${name}"]`, root);

      function visibleRows() {
        const filtered = cfg.filterRow ? ctx.rows.filter((r) => cfg.filterRow(r, state.filters, ctx)) : ctx.rows;
        return sortRows(filtered, state.sort, cfg.accessors ? cfg.accessors(ctx) : {});
      }

      function renderFilters() {
        if (!cfg.filters) return;
        setHtml(region('filters'), cfg.filters(ctx, state).map((f) => FilterSelect({ ...f, value: state.filters[f.name] ?? '' })));
      }

      function render() {
        if (state.error) {
          setHtml(region('results'), ErrorState({ message: state.error }));
          setHtml(region('summary'), '');
          setHtml(region('pagination'), '');
          return;
        }
        if (state.loading) { setHtml(region('results'), SkeletonRows(8, 6)); setHtml(region('pagination'), ''); return; }
        const rows = visibleRows();
        const totalPages = Math.max(1, Math.ceil(rows.length / state.pageSize));
        if (state.page > totalPages) state.page = totalPages;
        setHtml(region('summary'), cfg.summary ? cfg.summary(rows, ctx) : '');
        setHtml(region('results'), DataTable({
          columns: cfg.columns(ctx),
          rows: paginate(rows, state.page, state.pageSize),
          sort: state.sort,
          empty: cfg.empty || { icon: 'search', title: `No ${cfg.title.toLowerCase()} found`, message: 'Try a different search or filter.' },
          caption: cfg.title,
        }));
        setHtml(region('pagination'), rows.length ? Pagination({ page: state.page, pageSize: state.pageSize, total: rows.length }) : '');
      }

      async function load() {
        state.loading = true;
        state.error = null;
        render();
        try {
          ctx = await cfg.load(state);
        } catch (err) {
          state.error = err.message;
        }
        state.loading = false;
        renderFilters();
        render();
        if (firstLoad && !state.error) {
          firstLoad = false;
          cfg.afterLoad?.(ctx, { query, open: (row) => run('view', row) });
        }
      }

      async function run(action, row) {
        const handler = { view: cfg.onView, edit: cfg.onEdit, delete: cfg.onDelete }[action];
        if (!handler) return;
        const changed = await handler(row, ctx, { reload: load });
        if (changed) load();
      }

      const findRow = (el) => ctx.rows.find((r) => String(r.id) === el.closest('[data-row-id]')?.dataset.rowId);
      const onSearch = debounce((v) => { state.search = v; state.page = 1; load(); }, 300);

      cleanups.push(delegate(root, 'input', '[data-role="search"]', (e, el) => {
        el.closest('.search-bar').classList.toggle('has-value', Boolean(el.value));
        onSearch(el.value.trim());
      }));
      cleanups.push(delegate(root, 'change', '[data-filter]', (e, el) => {
        state.filters[el.dataset.filter] = el.value;
        state.page = 1;
        const def = cfg.filters?.(ctx, state).find((f) => f.name === el.dataset.filter);
        if (def?.server) load(); else render();
      }));
      cleanups.push(delegate(root, 'change', '[data-role="page-size"]', (e, el) => { state.pageSize = Number(el.value); state.page = 1; render(); }));
      cleanups.push(delegate(root, 'click', '[data-action]', async (e, el) => {
        const { action } = el.dataset;
        if (action === 'add') { if (await cfg.onAdd?.(ctx)) load(); }
        else if (action === 'retry') load();
        else if (action === 'sort') { state.sort = toggleSort(state.sort, el.dataset.key); render(); }
        else if (action === 'page') { state.page = Number(el.dataset.page); render(); }
        else if (action === 'clear-search') {
          qs('[data-role="search"]', root).value = '';
          el.closest('.search-bar').classList.remove('has-value');
          state.search = '';
          load();
        } else if (['view', 'edit', 'delete'].includes(action)) {
          const row = findRow(el);
          if (row) run(action, row);
        } else cfg.onAction?.(action, el, ctx, { reload: load });
      }));
      cleanups.push(delegate(root, 'click', 'tr[data-row-id]', (e, el) => {
        if (e.target.closest('button, a, input, select')) return;
        const row = findRow(el);
        if (row) run('view', row);
      }));

      await load();
      return () => cleanups.forEach((fn) => fn());
    },
  };
}
