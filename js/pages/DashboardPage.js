/**
 * DASHBOARD
 * UI components : StatCard, AlertPanel, LineChart, DonutGauge, ProductThumb
 * State         : local { data, loading, error } + appState.lowStockThreshold
 * Data models   : Product, Category, Supplier, Customer, Receipt
 * Service layer : dashboardService.getOverview(), activityService.getRecent()
 */
import { html, setHtml, delegate } from '../utils/dom.js';
import { appState } from '../state/appState.js';
import { bus, EVENTS } from '../state/eventBus.js';
import { dashboardService, activityService, employeeService } from '../services/index.js';
import { loadLookups } from '../services/lookupService.js';
import { StatCard } from '../components/StatCard.js';
import { AlertPanel } from '../components/AlertPanel.js';
import { LineChart, DonutGauge } from '../components/Charts.js';
import { Icon } from '../components/Icon.js';
import { ProductThumb } from '../components/ProductThumb.js';
import { ErrorState } from '../components/States.js';
import { formatMoney, formatMoneyCompact, formatNumber, receiptNo, timeAgo, formatDate } from '../utils/format.js';
import { openProductForm, openSupplierForm, openCustomerForm } from './shared/entityForms.js';
import { openReceiptDetails } from './shared/detailModals.js';

const ACTIVITY_ICON = { created: 'plus', updated: 'edit', deleted: 'trash' };
const ACTIVITY_TONE = { created: 'green', updated: 'blue', deleted: 'red' };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function Skeleton() {
  return html`<div class="dashboard is-loading">
    <div class="stat-grid">${Array.from({ length: 7 }, (_, i) => html`<div class="card stat-card ${i === 0 ? 'span-2' : ''}"><span class="skeleton" style="width:38px;height:38px;border-radius:10px"></span><span class="skeleton" style="width:50%"></span><span class="skeleton" style="width:70%;height:22px"></span></div>`)}</div>
    <div class="dash-row"><div class="card skeleton-block"></div><div class="card skeleton-block"></div></div>
  </div>`;
}

function View(d, activity, threshold, pending = []) {
  const { counts, sales, stock } = d;
  const healthTone = stock.health >= 80 ? 'green' : stock.health >= 60 ? 'yellow' : 'orange';
  const maxUnits = Math.max(1, ...d.topSellers.map((t) => t.units));

  return html`<div class="dashboard">
    <div class="page-header dash-header">
      <div class="page-heading">
        <div><h1>${greeting()} 👋</h1><p>Here's what's happening at the store today.</p></div>
      </div>
      <div class="quick-actions" role="group" aria-label="Quick actions">
        <button class="qa-btn" data-action="qa-product">${Icon('box', { size: 18 })}<span>Add Product</span></button>
        <a class="qa-btn qa-primary" href="#/pos">${Icon('cart', { size: 18 })}<span>Create Receipt</span></a>
        <button class="qa-btn" data-action="qa-supplier">${Icon('truck', { size: 18 })}<span>Add Supplier</span></button>
        <button class="qa-btn" data-action="qa-customer">${Icon('user-plus', { size: 18 })}<span>Add Customer</span></button>
      </div>
    </div>

    ${pending.length ? html`<a class="restock-banner tone-blue" href="#/employees?role=pending">
      <span class="rb-icon no-pulse">${Icon('user-plus', { size: 20 })}</span>
      <span class="rb-text"><strong>${pending.length} new account${pending.length === 1 ? '' : 's'} waiting for approval</strong> — ${pending.map((p) => p.name).join(', ')} signed in with Google and can't use the system until you assign a role.</span>
      <span class="rb-cta">Review ${Icon('arrow-right', { size: 16 })}</span>
    </a>` : ''}

    ${stock.low.length ? html`<a class="restock-banner ${stock.outCount ? 'tone-red' : 'tone-orange'}" href="#/products?stock=alert">
      <span class="rb-icon">${Icon('alert', { size: 20 })}</span>
      <span class="rb-text"><strong>${stock.low.length} products need restocking</strong>${stock.outCount ? html` — <b>${stock.outCount} out of stock</b>` : ''}. Review stock levels before they affect sales.</span>
      <span class="rb-cta">Review stock ${Icon('arrow-right', { size: 16 })}</span>
    </a>` : ''}

    <div class="stat-grid">
      ${StatCard({ icon: 'wallet', label: 'Total Sales', value: formatMoney(sales.total), sub: html`${formatNumber(sales.receiptCount)} receipts · <strong>${formatMoneyCompact(sales.week)}</strong> this week`, tone: 'blue', trend: { value: sales.weekChangePct, label: 'vs last week' }, href: '#/receipts', emphasis: true })}
      ${StatCard({ icon: 'box', label: 'Total Products', value: formatNumber(counts.products), sub: `${formatNumber(stock.units)} units in stock`, tone: 'indigo', href: '#/products' })}
      ${StatCard({ icon: 'tag', label: 'Total Categories', value: formatNumber(counts.categories), sub: 'Product groups', tone: 'violet', href: '#/categories' })}
      ${StatCard({ icon: 'truck', label: 'Total Suppliers', value: formatNumber(counts.suppliers), sub: 'Active vendors', tone: 'teal', href: '#/suppliers' })}
      ${StatCard({ icon: 'users', label: 'Total Customers', value: formatNumber(counts.customers), sub: 'Registered profiles', tone: 'cyan', href: '#/customers' })}
      ${StatCard({ icon: 'alert', label: 'Products Running Low', value: formatNumber(stock.lowCount), sub: `≤ ${threshold} units left`, tone: 'orange', href: '#/products?stock=low-all' })}
      ${StatCard({ icon: 'package-x', label: 'Out of Stock', value: formatNumber(stock.outCount), sub: stock.outCount ? 'Reorder immediately' : 'Nothing sold out', tone: 'red', href: '#/products?stock=out' })}
    </div>

    <div class="dash-row row-alerts">
      ${AlertPanel({ items: stock.low, threshold, categoryById: d.categoryById, limit: 6 })}
      <div class="dash-col">
        <section class="card health-card">
          <header class="widget-header"><div class="widget-title"><span class="widget-icon tone-${healthTone}">${Icon('heart', { size: 17 })}</span><div><h2>Inventory Health</h2><p>Healthy stock ÷ total products</p></div></div></header>
          <div class="health-body">
            ${DonutGauge({ value: stock.health, tone: healthTone, label: 'healthy', size: 128 })}
            <ul class="health-legend">
              <li><i class="dot tone-green"></i>Healthy <strong>${stock.healthyCount}</strong></li>
              <li><i class="dot tone-orange"></i>Low <strong>${stock.lowCount}</strong></li>
              <li><i class="dot tone-red"></i>Out <strong>${stock.outCount}</strong></li>
              <li class="legend-value">Stock value<strong>${formatMoneyCompact(stock.value)}</strong></li>
            </ul>
          </div>
        </section>
        <section class="card activity-card">
          <header class="widget-header"><div class="widget-title"><span class="widget-icon tone-blue">${Icon('activity', { size: 17 })}</span><div><h2>Recent Activity</h2><p>Latest changes in the system</p></div></div></header>
          ${activity.length ? html`<ul class="activity-list">${activity.map((a) => html`<li>
            <span class="activity-icon tone-${ACTIVITY_TONE[a.type] || 'blue'}">${Icon(ACTIVITY_ICON[a.type] || 'check', { size: 14 })}</span>
            <span class="activity-text">${a.label}</span>
            <time datetime="${a.at}">${timeAgo(a.at)}</time>
          </li>`)}</ul>` : html`<p class="muted pad">No activity yet.</p>`}
        </section>
      </div>
    </div>

    <div class="dash-row row-sales">
      <section class="card chart-card">
        <header class="widget-header">
          <div class="widget-title"><span class="widget-icon tone-blue">${Icon('trending-up', { size: 17 })}</span><div><h2>Sales This Week</h2><p>Daily revenue · last 7 days</p></div></div>
          <div class="chart-total"><span>This week</span><strong>${formatMoney(sales.week)}</strong></div>
        </header>
        <div class="chart-wrap">${LineChart({ data: d.trend, formatValue: formatMoney, formatAxis: (v) => formatMoneyCompact(v).replace(' SAR', '') })}</div>
      </section>
      <section class="card top-sellers">
        <header class="widget-header"><div class="widget-title"><span class="widget-icon tone-orange">${Icon('flame', { size: 17 })}</span><div><h2>Best Sellers</h2><p>By units sold</p></div></div></header>
        <ol class="seller-list">${d.topSellers.map((t, i) => html`<li>
          <span class="rank rank-${i + 1}">${i + 1}</span>
          ${ProductThumb({ categoryName: d.categoryById.get(t.product.categoryId)?.name, categoryId: t.product.categoryId, size: 'sm' })}
          <div class="seller-main">
            <p>${t.product.name}</p>
            <span class="seller-bar"><span style="width:${(t.units / maxUnits) * 100}%"></span></span>
          </div>
          <div class="seller-num"><strong>${t.units}</strong><span>sold</span></div>
        </li>`)}</ol>
      </section>
    </div>

    <section class="card recent-receipts">
      <header class="widget-header">
        <div class="widget-title"><span class="widget-icon tone-violet">${Icon('receipt', { size: 17 })}</span><div><h2>Latest Receipts</h2><p>Most recent sales</p></div></div>
        <a class="link-btn" href="#/receipts">View all ${Icon('arrow-right', { size: 15 })}</a>
      </header>
      <div class="table-wrap"><table class="data-table compact">
        <thead><tr><th>Receipt</th><th>Date</th><th>Customer</th><th class="align-center">Items</th><th class="align-right">Discount</th><th class="align-right">Total</th></tr></thead>
        <tbody>${d.recentReceipts.map((r) => html`<tr data-receipt-id="${r.id}" class="clickable-row">
          <td data-label="Receipt"><span class="mono strong">${receiptNo(r.id)}</span></td>
          <td data-label="Date" class="nowrap">${formatDate(r.date, true)}</td>
          <td data-label="Customer">${d.customerById.get(r.customerId)?.name || '—'}</td>
          <td data-label="Items" class="align-center">${r.items.reduce((s, i) => s + i.quantitySold, 0)}</td>
          <td data-label="Discount" class="align-right text-green">${r.totalDiscount ? `− ${formatMoney(r.totalDiscount)}` : '—'}</td>
          <td data-label="Total" class="align-right strong">${formatMoney(r.totalPrice)}</td>
        </tr>`)}</tbody>
      </table></div>
    </section>
  </div>`;
}

export default {
  title: 'Dashboard',
  icon: 'dashboard',

  async mount(root) {
    let data = null;
    const cleanups = [];

    async function load(showSkeleton = true) {
      if (showSkeleton) setHtml(root, Skeleton());
      try {
        const threshold = appState.get().lowStockThreshold;
        const [overview, activity, pending] = await Promise.all([
          dashboardService.getOverview(threshold),
          activityService.getRecent(6),
          employeeService.getEmployees({ role: 'pending' }), // 🔌 GET /api/employees?role=pending
        ]);
        data = overview;
        setHtml(root, View(overview, activity, threshold, pending));
      } catch (err) {
        setHtml(root, ErrorState({ message: err.message }));
      }
    }

    cleanups.push(delegate(root, 'click', '[data-action]', (e, el) => {
      const action = el.dataset.action;
      if (action === 'retry') load();
      // Saving emits DATA_CHANGED, which reloads the dashboard (see below).
      if (action === 'qa-product') openProductForm();
      if (action === 'qa-supplier') openSupplierForm();
      if (action === 'qa-customer') openCustomerForm();
    }));

    cleanups.push(delegate(root, 'click', '[data-receipt-id]', async (e, el) => {
      const receipt = data?.receipts.find((r) => r.id === Number(el.dataset.receiptId));
      if (!receipt) return;
      const lookups = await loadLookups(['employees']);
      openReceiptDetails(receipt, { productById: new Map(data.products.map((p) => [p.id, p])), customerById: data.customerById, employeeById: lookups.employeeById });
    }));

    cleanups.push(delegate(root, 'click', '.alert-item', (e, el) => { window.location.hash = `/products?highlight=${el.dataset.productId}`; }));

    cleanups.push(delegate(root, 'change', '[data-role="threshold"]', (e, el) => {
      appState.set({ lowStockThreshold: Number(el.value) });
      load(false);
    }));

    cleanups.push(bus.on(EVENTS.DATA_CHANGED, () => load(false)));

    await load();
    return () => cleanups.forEach((fn) => fn());
  },
};
