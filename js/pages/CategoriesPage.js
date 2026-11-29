/**
 * CATEGORIES — card layout.
 * UI components : PageHeader, SearchBar, category cards, FormModal, ConfirmDialog
 * State         : local { search, sort, categories, products }
 * Data models   : Category (+ Product for counts / inventory value)
 * Service layer : categoryService.getCategories / addCategory / updateCategory / deleteCategory
 */
import { html, setHtml, qs, delegate, debounce } from '../utils/dom.js';
import { appState } from '../state/appState.js';
import { categoryService, productService } from '../services/index.js';
import { productGroups } from '../services/insights.js';
import { PageHeader, ErrorState, SkeletonCards, EmptyState } from '../components/States.js';
import { Button } from '../components/Button.js';
import { SearchBar } from '../components/SearchBar.js';
import { Icon, iconForCategory, hueForId } from '../components/Icon.js';
import { confirmDelete } from '../components/ConfirmDialog.js';
import { formatMoney, formatNumber, formatMoneyCompact } from '../utils/format.js';
import { openCategoryForm } from './shared/entityForms.js';

const SORTS = {
  name: { label: 'Name (A–Z)', fn: (a, b) => a.name.localeCompare(b.name) },
  products: { label: 'Most products', fn: (a, b, g) => (g.get(b.id)?.count || 0) - (g.get(a.id)?.count || 0) },
  value: { label: 'Highest value', fn: (a, b, g) => (g.get(b.id)?.value || 0) - (g.get(a.id)?.value || 0) },
};

export default {
  title: 'Categories',
  icon: 'tag',

  async mount(root) {
    const state = { search: '', sort: 'name', categories: [], products: [], loading: true, error: null };
    const cleanups = [];

    function CategoryCard(c, g = { count: 0, value: 0, quantity: 0, low: 0, out: 0 }) {
      const healthy = Math.max(0, g.count - g.low - g.out);
      const pct = (n) => (g.count ? (n / g.count) * 100 : 0);
      return html`<article class="card category-card" data-id="${c.id}">
        <div class="cc-top">
          <span class="thumb thumb-lg hue-${hueForId(c.id)}">${Icon(iconForCategory(c.name), { size: 30 })}</span>
          <div class="cc-actions">
            <button type="button" class="icon-btn" data-action="edit" aria-label="Edit ${c.name}">${Icon('edit', { size: 17 })}</button>
            <button type="button" class="icon-btn danger" data-action="delete" aria-label="Delete ${c.name}">${Icon('trash', { size: 17 })}</button>
          </div>
        </div>
        <h3>${c.name}</h3>
        <p class="muted small mono">Category ID ${c.id}</p>
        <div class="cc-stats">
          <div><span>Products</span><strong>${formatNumber(g.count)}</strong></div>
          <div><span>Inventory value</span><strong>${formatMoneyCompact(g.value)}</strong></div>
        </div>
        <div class="segment-bar" title="${healthy} healthy · ${g.low} low · ${g.out} out of stock">
          <span class="seg tone-green" style="width:${pct(healthy)}%"></span><span class="seg tone-orange" style="width:${pct(g.low)}%"></span><span class="seg tone-red" style="width:${pct(g.out)}%"></span>
        </div>
        <div class="cc-foot">
          <span class="muted small">${formatNumber(g.quantity)} units${g.low || g.out ? html` · <span class="text-orange nowrap">${g.low + g.out} to restock</span>` : ''}</span>
          <a class="link-btn" href="#/products?category=${c.id}">Products ${Icon('arrow-right', { size: 14 })}</a>
        </div>
      </article>`;
    }

    function render() {
      const region = qs('[data-region="cards"]', root);
      if (state.error) { setHtml(region, ErrorState({ message: state.error })); return; }
      if (state.loading) { setHtml(region, SkeletonCards(8)); return; }
      const groups = productGroups(state.products, 'categoryId', appState.get().lowStockThreshold);
      const list = [...state.categories].sort((a, b) => SORTS[state.sort].fn(a, b, groups));
      const totalValue = [...groups.values()].reduce((s, g) => s + g.value, 0);
      setHtml(qs('[data-region="summary"]', root), html`<div class="result-summary"><span><strong>${list.length}</strong> categories</span><span><strong>${state.products.length}</strong> products</span><span>Total inventory value <strong>${formatMoney(totalValue)}</strong></span></div>`);
      setHtml(region, list.length
        ? html`<div class="card-grid category-grid">${list.map((c) => CategoryCard(c, groups.get(c.id)))}
            <button type="button" class="card add-card" data-action="add">${Icon('plus', { size: 26 })}<span>Add Category</span></button></div>`
        : EmptyState({ icon: 'tag', title: 'No categories found', message: state.search ? 'Try a different search.' : 'Create your first category.', action: { label: 'Add Category', icon: 'plus', action: 'add' } }));
    }

    async function load() {
      state.loading = true; state.error = null; render();
      try {
        // 🔌 GET /api/categories?search=   +   GET /api/products (for counts)
        [state.categories, state.products] = await Promise.all([categoryService.getCategories({ search: state.search }), productService.getProducts()]);
      } catch (err) { state.error = err.message; }
      state.loading = false;
      render();
    }

    setHtml(root, html`${PageHeader({ title: 'Categories', subtitle: 'Organise products into groups and see their inventory value.', icon: 'tag', actions: Button({ label: 'Add Category', icon: 'plus', action: 'add' }) })}
      <div class="toolbar toolbar-plain">
        ${SearchBar({ placeholder: 'Search categories…', label: 'Search categories' })}
        <label class="filter-select"><span class="sr-only">Sort</span><select data-role="sort">${Object.entries(SORTS).map(([k, s]) => html`<option value="${k}">${s.label}</option>`)}</select>${Icon('chevron-down', { size: 15 })}</label>
      </div>
      <div data-region="summary"></div>
      <div data-region="cards"></div>`);

    const find = (el) => state.categories.find((c) => c.id === Number(el.closest('[data-id]')?.dataset.id));
    const onSearch = debounce((v) => { state.search = v; load(); }, 300);

    cleanups.push(delegate(root, 'input', '[data-role="search"]', (e, el) => { el.closest('.search-bar').classList.toggle('has-value', Boolean(el.value)); onSearch(el.value.trim()); }));
    cleanups.push(delegate(root, 'change', '[data-role="sort"]', (e, el) => { state.sort = el.value; render(); }));
    cleanups.push(delegate(root, 'click', '[data-action]', async (e, el) => {
      const { action } = el.dataset;
      if (action === 'add') { if (await openCategoryForm()) load(); return; }
      if (action === 'retry') { load(); return; }
      if (action === 'clear-search') { qs('[data-role="search"]', root).value = ''; el.closest('.search-bar').classList.remove('has-value'); state.search = ''; load(); return; }
      const category = find(el);
      if (!category) return;
      if (action === 'edit') { if (await openCategoryForm(category)) load(); }
      if (action === 'delete') {
        const count = state.products.filter((p) => p.categoryId === category.id).length;
        const ok = await confirmDelete({
          entity: 'Category',
          name: category.name,
          details: [`${count} product${count === 1 ? '' : 's'} in this category`],
          warning: count ? 'Categories that still contain products cannot be deleted (foreign key). Move or delete the products first.' : null,
          onConfirm: () => categoryService.deleteCategory(category.id, category), // 🔌 DELETE /api/categories/:id
        });
        if (ok) load();
      }
    }));

    await load();
    return () => cleanups.forEach((fn) => fn());
  },
};
