import { html } from '../utils/dom.js';
import { Icon } from './Icon.js';
import { initials } from '../utils/format.js';
import { roleLabel } from '../models/employee.js';

/**
 * Top bar. Admins get global product search + inventory notifications;
 * cashiers get a simpler bar (their workspace only covers sales).
 */
export function Header({ title = '', user = null } = {}) {
  const isAdmin = user?.access === 'admin';
  return html`
    <button class="header-menu" data-action="toggle-sidebar" aria-label="Open menu">${Icon('menu', { size: 22 })}</button>
    <div class="header-title"><h2 data-role="page-title">${title}</h2><p>${new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p></div>
    ${isAdmin ? html`<form class="header-search" data-role="global-search" role="search">
      ${Icon('search', { size: 17 })}
      <input type="search" name="q" placeholder="Search products by name or ID…" aria-label="Search products">
      <kbd>/</kbd>
    </form>` : html`<span class="header-spacer"></span>`}
    <div class="header-actions">
      <a class="btn btn-primary btn-md header-cta" href="#/pos">${Icon('cart', { size: 18 })}<span>New Sale</span></a>
      ${isAdmin ? html`<div class="notif-wrap">
        <button class="icon-btn notif-btn" data-action="toggle-notifications" aria-label="Notifications" aria-expanded="false">
          ${Icon('bell', { size: 20 })}<span class="notif-count" data-role="notif-count" hidden></span>
        </button>
        <div class="notif-panel" data-role="notif-panel" hidden></div>
      </div>` : ''}
      <div class="user-menu-wrap">
        <button class="user-chip" data-action="toggle-user-menu" aria-haspopup="menu" aria-expanded="false">
          <span class="avatar">${initials(user?.name || '?')}</span>
          <div><strong>${user?.name || 'Guest'}</strong><span>${roleLabel(user?.role)}</span></div>
          ${Icon('chevron-down', { size: 15 })}
        </button>
        <div class="user-menu" data-role="user-menu" role="menu" hidden>
          <div class="user-menu-head"><strong>${user?.name || ''}</strong><span>${user?.email || ''}</span></div>
          <button class="user-menu-item" role="menuitem" data-action="sign-out">${Icon('logout', { size: 16 })} Sign out</button>
        </div>
      </div>
    </div>`;
}

/** Dropdown content for the bell (inventory notifications + pending sign-ups). */
export function NotificationList(notifications, pendingUsers = 0) {
  const total = notifications.length + (pendingUsers ? 1 : 0);
  return html`<div class="notif-head"><strong>${Icon('bell', { size: 16 })} Notifications</strong><span>${total} active</span></div>
    ${pendingUsers ? html`<a href="#/employees?role=pending" class="notif-item tone-blue">
        <span class="notif-icon">${Icon('user-plus', { size: 17 })}</span>
        <span><strong>${pendingUsers} new account${pendingUsers === 1 ? '' : 's'} waiting for approval</strong><em>Assign the Cashier role to give access</em></span>
      </a>` : ''}
    ${notifications.length
      ? html`<ul class="notif-list">${notifications.slice(0, 8).map((n) => html`<li>
          <a href="#/products?highlight=${n.productId}" class="notif-item tone-${n.tone}">
            <span class="notif-icon">${Icon(n.tone === 'red' ? 'package-x' : 'alert', { size: 17 })}</span>
            <span><strong>${n.title}</strong><em>${n.detail}</em></span>
          </a></li>`)}</ul>`
      : html`<div class="notif-empty">${Icon('check-circle', { size: 22 })}<p>All stock levels are healthy.</p></div>`}
    ${notifications.length > 8 ? html`<a class="notif-all" href="#/products?stock=alert">View all ${notifications.length} alerts</a>` : ''}`;
}
