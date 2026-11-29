import { html } from '../utils/dom.js';
import { Icon } from './Icon.js';
import { CONFIG } from '../config.js';

/** Navigation per access role — the router uses the same paths. */
export const ADMIN_NAV = [
  { title: 'Overview', items: [{ path: '/dashboard', label: 'Dashboard', icon: 'dashboard' }] },
  {
    title: 'Sales',
    items: [
      { path: '/pos', label: 'New Sale', icon: 'cart', highlight: true },
      { path: '/receipts', label: 'Receipts', icon: 'receipt' },
      { path: '/customers', label: 'Customers', icon: 'users' },
    ],
  },
  {
    title: 'Inventory',
    items: [
      { path: '/products', label: 'Products', icon: 'box', badgeKey: 'stockAlerts' },
      { path: '/categories', label: 'Categories', icon: 'tag' },
      { path: '/suppliers', label: 'Suppliers', icon: 'truck' },
    ],
  },
  { title: 'Team', items: [{ path: '/employees', label: 'Employees', icon: 'badge', badgeKey: 'pendingUsers', badgeTone: 'blue' }] },
  { title: 'System', items: [{ path: '/settings', label: 'Settings', icon: 'settings' }] },
];

export const CASHIER_NAV = [
  {
    title: 'Cashier',
    items: [
      { path: '/pos', label: 'New Sale', icon: 'cart', highlight: true },
      { path: '/my-receipts', label: 'My Receipts', icon: 'receipt' },
    ],
  },
];

export function Sidebar({ active = '/dashboard', badges = {}, sections = ADMIN_NAV, workspace = '' } = {}) {
  return html`
    <div class="sidebar-brand">
      <img src="assets/logo-mark.png" alt="" class="brand-mark" width="40" height="40">
      <div class="brand-text"><strong>${CONFIG.STORE_NAME}</strong><span>${CONFIG.STORE_TAGLINE}</span></div>
      <button class="sidebar-close" data-action="close-sidebar" aria-label="Close menu">${Icon('x')}</button>
    </div>
    <nav class="sidebar-nav" aria-label="Main">
      ${workspace ? html`<div class="workspace-tag">${Icon('receipt', { size: 14 })}${workspace}</div>` : ''}
      ${sections.map((section) => html`<div class="nav-section">
        <p class="nav-section-title">${section.title}</p>
        ${section.items.map((item) => {
          const badge = item.badgeKey ? badges[item.badgeKey] : 0;
          return html`<a href="#${item.path}" class="nav-link ${active === item.path ? 'is-active' : ''} ${item.highlight ? 'is-highlight' : ''}" ${active === item.path ? 'aria-current="page"' : ''} title="${item.label}">
            ${Icon(item.icon, { size: 19 })}<span class="nav-label">${item.label}</span>
            ${badge ? html`<span class="nav-badge ${item.badgeTone === 'blue' ? 'is-blue' : ''}" title="${badge} need attention">${badge}</span>` : ''}
          </a>`;
        })}
      </div>`)}
    </nav>
    <div class="sidebar-footer">
      <div class="store-status"><i class="dot live"></i><span>${CONFIG.USE_MOCK ? 'Demo data (mock API)' : 'Connected to server'}</span></div>
    </div>`;
}
