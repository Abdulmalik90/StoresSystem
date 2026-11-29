/**
 * POINT OF SALE — create a receipt, or edit one (#/pos?edit=<rid>).
 * UI components : ProductCard (pos mode), cart panel, ReceiptView modal
 * State         : local { cart: Map<pid, qty>, customerId, employeeId, search, categoryId, editing }
 * Data models   : Product, Category, Customer, Employee → Receipt + ReceiptItem
 * Service layer : receiptService.createReceipt(...)       → 🔌 POST /api/receipts
 *                 receiptService.updateReceipt(rid, ...)  → 🔌 PUT  /api/receipts/:rid
 *                 (backend changes Receipt + Contains + Product stock in one transaction)
 *
 * Cashier accounts: the cashier is always the signed-in user, and only
 * their own receipts can be edited. Admins can pick any employee.
 */
import { html, setHtml, qs, delegate } from '../utils/dom.js';
import { appState } from '../state/appState.js';
import { receiptService } from '../services/index.js';
import { loadLookups, toOptions } from '../services/lookupService.js';
import { indexById } from '../services/insights.js';
import { computeTotals } from '../models/receipt.js';
import { ProductCard } from '../components/ProductCard.js';
import { ProductThumb } from '../components/ProductThumb.js';
import { Button, setButtonLoading } from '../components/Button.js';
import { Icon } from '../components/Icon.js';
import { SearchBar, ChipFilter } from '../components/SearchBar.js';
import { ErrorState, SkeletonCards, EmptyState } from '../components/States.js';
import { toast } from '../components/Toast.js';
import { formatMoney, discountedPrice, receiptNo, formatDate } from '../utils/format.js';
import { openReceiptDetails } from './shared/detailModals.js';

export default {
  title: 'New Sale',
  icon: 'cart',

  async mount(root, { query }) {
    const me = appState.get().currentUser;
    const isCashier = me?.access === 'cashier';
    const editId = query.edit ? Number(query.edit) : null;
    const receiptsPath = isCashier ? '/my-receipts' : '/receipts';

    const state = {
      search: '', categoryId: '', cart: new Map(), customerId: 1,
      employeeId: isCashier ? me.id : '', error: null, loading: true,
      editing: null,            // the receipt being edited
      editPrices: new Map(),    // pid → original Price_At_Sale (kept for existing lines)
    };
    let data = { products: [], categories: [], customers: [], employees: [], productById: new Map(), categoryById: new Map(), customerById: new Map(), employeeById: new Map() };
    const cleanups = [];

    const unitPrice = (p) => (state.editPrices.has(p.id) ? state.editPrices.get(p.id) : p.price);
    const cartLines = () => [...state.cart.entries()].map(([pid, qty]) => ({ product: data.productById.get(pid), qty })).filter((l) => l.product);
    const totals = () => computeTotals(cartLines().map((l) => ({ price: unitPrice(l.product), quantity: l.qty, discount: l.product.discount })));
    const cartCount = () => [...state.cart.values()].reduce((s, q) => s + q, 0);

    function Layout() {
      return html`<div class="pos">
        <section class="pos-catalog">
          <div class="pos-catalog-head">
            <div data-region="pos-title"></div>
            ${SearchBar({ placeholder: 'Search products…', label: 'Search catalog' })}
          </div>
          <div class="pos-chips" data-region="chips"></div>
          <div data-region="catalog"></div>
        </section>
        <aside class="pos-cart card" aria-label="Current sale" data-region="cart"></aside>
        <div class="pos-mobile-bar" data-region="mobile-bar"></div>
      </div>`;
    }

    function renderTitle() {
      setHtml(qs('[data-region="pos-title"]', root), state.editing
        ? html`<div class="edit-banner">${Icon('edit', { size: 18 })}<div><h1>Edit Receipt ${receiptNo(state.editing.id)}</h1><p>${formatDate(state.editing.date, true)} · change items or quantities, then save.</p></div>
            <a class="btn btn-secondary btn-sm" href="#${receiptsPath}">Cancel</a></div>`
        : html`<h1>New Sale</h1><p>Tap products to add them to the receipt.</p>`);
    }

    function renderCatalog() {
      const region = qs('[data-region="catalog"]', root);
      if (state.error) { setHtml(region, ErrorState({ message: state.error })); return; }
      if (state.loading) { setHtml(region, SkeletonCards(9)); return; }
      const term = state.search.toLowerCase();
      const list = data.products
        .filter((p) => (!state.categoryId || p.categoryId === Number(state.categoryId)) && (!term || p.name.toLowerCase().includes(term) || String(p.id) === term))
        .sort((a, b) => (a.quantity === 0) - (b.quantity === 0) || a.name.localeCompare(b.name));
      setHtml(qs('[data-region="chips"]', root), ChipFilter({
        name: 'category',
        value: state.categoryId,
        options: [{ value: '', label: 'All' }, ...data.categories.map((c) => ({ value: c.id, label: c.name }))],
      }));
      setHtml(region, list.length
        ? html`<div class="pos-grid">${list.map((p) => ProductCard({ product: p, categoryName: data.categoryById.get(p.categoryId)?.name, mode: 'pos', inCart: state.cart.get(p.id) || 0 }))}</div>`
        : EmptyState({ icon: 'search', title: 'No products found', message: 'Try another name or category.' }));
    }

    function CashierField() {
      if (isCashier || state.editing) {
        const name = data.employeeById.get(Number(state.employeeId))?.name || me?.name || '—';
        return html`<div class="field"><span class="field-label">Cashier</span>
          <div class="input-wrap has-icon"><span class="input-icon">${Icon('badge', { size: 16 })}</span><div class="input input-static" title="Taken from the signed-in account">${name}</div></div></div>`;
      }
      return html`<label class="field"><span class="field-label">Cashier</span>
        <div class="input-wrap has-icon"><span class="input-icon">${Icon('badge', { size: 16 })}</span>
        <select class="input" data-role="employee"><option value="" ${state.employeeId ? '' : 'selected'} disabled>Select employee</option>${toOptions(data.employees).map((o) => html`<option value="${o.value}" ${o.value === Number(state.employeeId) ? 'selected' : ''}>${o.label}</option>`)}</select></div>
      </label>`;
    }

    function renderCart() {
      const lines = cartLines();
      const t = totals();
      const editing = Boolean(state.editing);
      setHtml(qs('[data-region="cart"]', root), html`
        <header class="cart-head ${editing ? 'is-editing' : ''}">
          <h2>${Icon(editing ? 'edit' : 'receipt', { size: 18 })} ${editing ? `Editing ${receiptNo(state.editing.id)}` : 'Current Sale'}</h2>
          ${lines.length && !editing ? html`<button type="button" class="link-btn text-danger" data-action="clear-cart">Clear</button>` : ''}
        </header>
        <div class="cart-parties">
          <label class="field"><span class="field-label">Customer</span>
            <div class="input-wrap has-icon"><span class="input-icon">${Icon('user', { size: 16 })}</span>
            <select class="input" data-role="customer">${toOptions(data.customers).map((o) => html`<option value="${o.value}" ${o.value === Number(state.customerId) ? 'selected' : ''}>${o.label}</option>`)}</select></div>
          </label>
          ${CashierField()}
        </div>
        <div class="cart-lines">
          ${lines.length ? lines.map(({ product: p, qty }) => {
            const price = unitPrice(p);
            return html`<div class="cart-line" data-id="${p.id}">
            ${ProductThumb({ categoryName: data.categoryById.get(p.categoryId)?.name, categoryId: p.categoryId, size: 'sm' })}
            <div class="cl-main">
              <p class="cl-name">${p.name}</p>
              <p class="cl-price">${formatMoney(discountedPrice(price, p.discount))}${p.discount ? html` <s>${formatMoney(price)}</s> <span class="discount-pill">-${p.discount}%</span>` : ''}</p>
            </div>
            <div class="stepper" role="group" aria-label="Quantity for ${p.name}">
              <button type="button" data-action="dec" aria-label="Decrease">${Icon('minus', { size: 14 })}</button>
              <span>${qty}</span>
              <button type="button" data-action="inc" aria-label="Increase" ${qty >= p.quantity ? 'disabled' : ''}>${Icon('plus', { size: 14 })}</button>
            </div>
            <strong class="cl-total">${formatMoney(discountedPrice(price, p.discount) * qty)}</strong>
            <button type="button" class="icon-btn danger cl-remove" data-action="remove-line" aria-label="Remove ${p.name}">${Icon('x', { size: 15 })}</button>
          </div>`;
          }) : html`<div class="cart-empty">${Icon('cart', { size: 34 })}<p>No items yet</p><span>Select products from the catalog.</span></div>`}
        </div>
        <dl class="cart-totals">
          <div><dt>Subtotal (${cartCount()} items)</dt><dd>${formatMoney(t.subtotal)}</dd></div>
          <div class="text-green"><dt>Discount</dt><dd>− ${formatMoney(t.discount)}</dd></div>
          <div class="cart-grand"><dt>Total</dt><dd>${formatMoney(t.total)}</dd></div>
          ${editing ? html`<div class="cart-was"><dt>Before edit</dt><dd>${formatMoney(state.editing.totalPrice)}</dd></div>` : ''}
        </dl>
        <div class="inline-alert tone-red" data-region="cart-error" hidden></div>
        ${Button({ label: editing ? `Save Changes · ${formatMoney(t.total)}` : `Complete Sale · ${formatMoney(t.total)}`, icon: 'check', size: 'lg', block: true, action: 'checkout', disabled: !lines.length })}
      `);
      setHtml(qs('[data-region="mobile-bar"]', root), lines.length
        ? html`<button type="button" class="pos-mobile-btn" data-action="scroll-cart">${Icon('cart', { size: 18 })}<span>${cartCount()} items</span><strong>${formatMoney(t.total)}</strong>${Icon('arrow-right', { size: 16 })}</button>`
        : '');
    }

    function renderAll() { renderTitle(); renderCatalog(); renderCart(); }

    async function load() {
      state.loading = true; state.error = null; renderCatalog();
      try {
        // 🔌 GET /api/products, /api/categories, /api/customers (+ /api/employees for admins)
        data = await loadLookups(isCashier ? ['products', 'categories', 'customers'] : ['products', 'categories', 'customers', 'employees']);
        if (isCashier) { data.employees = [me]; data.employeeById = indexById([me]); }
        data.categories.sort((a, b) => a.name.localeCompare(b.name));

        if (editId) await loadReceiptForEdit();
        else {
          if (!state.employeeId) state.employeeId = me?.id || data.employees[0]?.id || '';
          if (!data.customerById.has(Number(state.customerId))) state.customerId = data.customers[0]?.id || '';
          for (const [pid, qty] of state.cart) {
            const p = data.productById.get(pid);
            if (!p || p.quantity === 0) state.cart.delete(pid); else if (qty > p.quantity) state.cart.set(pid, p.quantity);
          }
        }
      } catch (err) { state.error = err.message; }
      state.loading = false;
      renderAll();
    }

    /** Pre-fill the cart from an existing receipt. Stock available = in stock + what this receipt already took. */
    async function loadReceiptForEdit() {
      const receipt = await receiptService.getReceiptById(editId); // 🔌 GET /api/receipts/:rid
      if (isCashier && receipt.employeeId !== me.id) throw new Error('You can only edit receipts you issued.');
      state.editing = receipt;
      state.customerId = receipt.customerId;
      state.employeeId = receipt.employeeId;
      state.cart = new Map(receipt.items.map((i) => [i.productId, i.quantitySold]));
      state.editPrices = new Map(receipt.items.map((i) => [i.productId, i.priceAtSale]));
      const taken = new Map(receipt.items.map((i) => [i.productId, i.quantitySold]));
      data.products = data.products.map((p) => (taken.has(p.id) ? { ...p, quantity: p.quantity + taken.get(p.id) } : p));
      data.productById = indexById(data.products);
      if (!data.employeeById.has(receipt.employeeId)) {
        data.employeeById = new Map(data.employeeById).set(receipt.employeeId, { id: receipt.employeeId, name: `Employee #${receipt.employeeId}` });
      }
    }

    function changeQty(pid, delta) {
      const p = data.productById.get(pid);
      if (!p) return;
      const next = (state.cart.get(pid) || 0) + delta;
      if (next <= 0) state.cart.delete(pid);
      else if (next > p.quantity) { toast.warning(`Only ${p.quantity} unit${p.quantity === 1 ? '' : 's'} of ${p.name} available.`, 'Stock limit'); return; }
      else state.cart.set(pid, next);
      renderAll();
    }

    async function checkout(btn) {
      const lines = cartLines();
      const errorBox = qs('[data-region="cart-error"]', root);
      if (!state.employeeId) { errorBox.hidden = false; errorBox.textContent = 'Select the cashier for this sale.'; return; }
      const restore = setButtonLoading(btn, state.editing ? 'Saving…' : 'Processing…');
      errorBox.hidden = true;
      const payload = {
        customerId: state.customerId,
        employeeId: state.employeeId,
        items: lines.map(({ product, qty }) => ({ productId: product.id, quantitySold: qty, priceAtSale: unitPrice(product) })),
      };
      try {
        const lookups = { productById: new Map(data.productById), customerById: data.customerById, employeeById: data.employeeById };
        if (state.editing) {
          const receipt = await receiptService.updateReceipt(state.editing.id, payload); // 🔌 PUT /api/receipts/:rid
          toast.success(`Receipt #${receipt.id} now totals ${formatMoney(receipt.totalPrice)}.`, 'Receipt updated');
          window.location.hash = receiptsPath;
          openReceiptDetails(receipt, lookups, { title: `Updated · Receipt #${receipt.id}` });
          return;
        }
        const receipt = await receiptService.createReceipt(payload); // 🔌 POST /api/receipts
        state.cart.clear();
        toast.success(`Receipt #${receipt.id} saved · ${formatMoney(receipt.totalPrice)}`, 'Sale completed');
        openReceiptDetails(receipt, lookups, { title: `Sale complete · Receipt #${receipt.id}` });
        await load();
      } catch (err) {
        restore();
        errorBox.hidden = false;
        errorBox.textContent = err.message;
      }
    }

    setHtml(root, Layout());
    renderTitle();

    cleanups.push(delegate(root, 'click', '[data-action]', (e, el) => {
      const { action } = el.dataset;
      const lineId = Number(el.closest('[data-id]')?.dataset.id);
      if (action === 'add-to-cart') changeQty(Number(el.dataset.id), 1);
      else if (action === 'inc') changeQty(lineId, 1);
      else if (action === 'dec') changeQty(lineId, -1);
      else if (action === 'remove-line') { state.cart.delete(lineId); renderAll(); }
      else if (action === 'clear-cart') { state.cart.clear(); renderAll(); }
      else if (action === 'checkout') checkout(el);
      else if (action === 'retry') load();
      else if (action === 'scroll-cart') qs('[data-region="cart"]', root).scrollIntoView({ behavior: 'smooth' });
      else if (action === 'clear-search') { qs('[data-role="search"]', root).value = ''; el.closest('.search-bar').classList.remove('has-value'); state.search = ''; renderCatalog(); }
    }));
    cleanups.push(delegate(root, 'click', '[data-chip="category"]', (e, el) => { state.categoryId = el.dataset.value; renderCatalog(); }));
    cleanups.push(delegate(root, 'input', '[data-role="search"]', (e, el) => {
      el.closest('.search-bar').classList.toggle('has-value', Boolean(el.value));
      state.search = el.value.trim();
      renderCatalog();
    }));
    cleanups.push(delegate(root, 'change', '[data-role="customer"]', (e, el) => { state.customerId = Number(el.value); }));
    cleanups.push(delegate(root, 'change', '[data-role="employee"]', (e, el) => { state.employeeId = Number(el.value); }));

    await load();
    return () => cleanups.forEach((fn) => fn());
  },
};
