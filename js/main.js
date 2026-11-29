/**
 * App bootstrap
 * 1. Ask the backend who is signed in (GET /api/me).
 * 2. Not signed in      → Login screen
 *    Role = NULL        → "Waiting for approval" screen
 *    Role = Cashier     → Cashier workspace (New Sale + My Receipts)
 *    Role = Admin       → Full system
 */
import { CONFIG } from './config.js';
import { setHtml, qs, debounce } from './utils/dom.js';
import { createRouter } from './router.js';
import { appState } from './state/appState.js';
import { bus } from './state/eventBus.js';
import { authService, notificationService, activityService } from './services/index.js';
import { Sidebar, ADMIN_NAV, CASHIER_NAV } from './components/Sidebar.js';
import { Header, NotificationList } from './components/Header.js';
import { renderLoginScreen, renderPendingScreen, renderFatalScreen } from './pages/AuthScreens.js';

import DashboardPage from './pages/DashboardPage.js';
import PosPage from './pages/PosPage.js';
import ProductsPage from './pages/ProductsPage.js';
import CategoriesPage from './pages/CategoriesPage.js';
import SuppliersPage from './pages/SuppliersPage.js';
import CustomersPage from './pages/CustomersPage.js';
import EmployeesPage from './pages/EmployeesPage.js';
import ReceiptsPage, { MyReceiptsPage } from './pages/ReceiptsPage.js';
import SettingsPage from './pages/SettingsPage.js';

/** Which pages each role may open. Anything else redirects to the role's home. */
const ROLE_ROUTES = {
  admin: {
    home: '/dashboard',
    nav: ADMIN_NAV,
    routes: {
      '/dashboard': DashboardPage,
      '/pos': PosPage,
      '/products': ProductsPage,
      '/categories': CategoriesPage,
      '/suppliers': SuppliersPage,
      '/customers': CustomersPage,
      '/employees': EmployeesPage,
      '/receipts': ReceiptsPage,
      '/settings': SettingsPage,
    },
  },
  cashier: {
    home: '/pos',
    nav: CASHIER_NAV,
    workspace: 'Cashier workspace',
    routes: {
      '/pos': PosPage,
      '/my-receipts': MyReceiptsPage,
    },
  },
};

const appEl = document.getElementById('app');
const authEl = document.getElementById('auth-root');
const sidebarEl = document.getElementById('sidebar');
const headerEl = document.getElementById('header');
let activePath = '/';
let roleConfig = null;

function showAuthScreen() {
  appEl.hidden = true;
  authEl.hidden = false;
}

/* ---------------- shell ---------------- */

function renderSidebar() {
  const s = appState.get();
  setHtml(sidebarEl, Sidebar({
    active: activePath,
    sections: roleConfig.nav,
    workspace: roleConfig.workspace,
    badges: { stockAlerts: s.notifications.length, pendingUsers: s.pendingUsers },
  }));
}

function updateNotificationBadge() {
  const el = qs('[data-role="notif-count"]', headerEl);
  if (!el) return;
  const count = notificationService.unseenCount() + appState.get().pendingUsers;
  el.textContent = count > 9 ? '9+' : String(count);
  el.hidden = count === 0;
  const panel = qs('[data-role="notif-panel"]', headerEl);
  if (panel && !panel.hidden) setHtml(panel, NotificationList(appState.get().notifications, appState.get().pendingUsers));
}

function setSidebarOpen(open) {
  appState.set({ sidebarOpen: open });
  document.body.classList.toggle('sidebar-open', open);
}

function togglePanel(role, buttonAction, force) {
  const panel = qs(`[data-role="${role}"]`, headerEl);
  const btn = qs(`[data-action="${buttonAction}"]`, headerEl);
  if (!panel) return false;
  const open = force ?? panel.hidden;
  panel.hidden = !open;
  btn?.setAttribute('aria-expanded', String(open));
  return open;
}

function toggleNotifications(force) {
  if (togglePanel('notif-panel', 'toggle-notifications', force)) {
    setHtml(qs('[data-role="notif-panel"]', headerEl), NotificationList(appState.get().notifications, appState.get().pendingUsers));
    notificationService.markAllSeen();
  }
}

function initShell(user) {
  appEl.hidden = false;
  authEl.hidden = true;
  document.body.classList.toggle('is-cashier', user.access === 'cashier');
  setHtml(headerEl, Header({ title: '', user }));
  renderSidebar();

  document.addEventListener('click', (e) => {
    // mobile drawer
    if (e.target.closest('[data-action="toggle-sidebar"]')) setSidebarOpen(!appState.get().sidebarOpen);
    else if (e.target.closest('[data-action="close-sidebar"]') || e.target.matches('.sidebar-overlay')) setSidebarOpen(false);
    else if (e.target.closest('.sidebar .nav-link')) setSidebarOpen(false);

    // notifications dropdown
    if (e.target.closest('[data-action="toggle-notifications"]')) toggleNotifications();
    else if (!e.target.closest('.notif-panel') || e.target.closest('.notif-item, .notif-all')) toggleNotifications(false);

    // user menu
    if (e.target.closest('[data-action="toggle-user-menu"]')) togglePanel('user-menu', 'toggle-user-menu');
    else if (!e.target.closest('.user-menu')) togglePanel('user-menu', 'toggle-user-menu', false);
    if (e.target.closest('[data-action="sign-out"]')) authService.signOut();
  });

  qs('[data-role="global-search"]', headerEl)?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = new FormData(e.target).get('q').trim();
    window.location.hash = q ? `/products?q=${encodeURIComponent(q)}` : '/products';
    e.target.reset();
  });

  document.addEventListener('keydown', (e) => {
    const typing = /input|textarea|select/i.test(document.activeElement?.tagName || '');
    if (e.key === '/' && !typing && !document.body.classList.contains('modal-open')) {
      const input = qs('.header-search input', headerEl);
      if (input) { e.preventDefault(); input.focus(); }
    }
    if (e.key === 'Escape') { setSidebarOpen(false); toggleNotifications(false); togglePanel('user-menu', 'toggle-user-menu', false); }
  });

  window.addEventListener('resize', debounce(() => { if (window.innerWidth > 900) setSidebarOpen(false); }, 150));
  appState.subscribe(() => { renderSidebar(); updateNotificationBadge(); });
}

function startApp(user) {
  roleConfig = ROLE_ROUTES[user.access];
  appState.set({ currentUser: user });
  initShell(user);
  activityService.init();
  notificationService.init();

  const router = createRouter({
    routes: roleConfig.routes,
    fallback: roleConfig.home,
    onChange: ({ path, page }) => {
      activePath = path;
      renderSidebar();
      const titleEl = qs('[data-role="page-title"]', headerEl);
      if (titleEl) titleEl.textContent = page.title;
      document.title = `${page.title} · ${CONFIG.STORE_NAME} Store Manager`;
      window.scrollTo({ top: 0 });
    },
  });
  router.start();
}

/* ---------------- boot ---------------- */

async function boot() {
  bus.on('auth:required', () => window.location.reload());
  let user;
  try {
    user = await authService.getCurrentUser(); // 🔌 GET /api/me
  } catch (err) {
    showAuthScreen();
    if (err.status === 401) renderLoginScreen(authEl);
    else renderFatalScreen(authEl, err.message);
    return;
  }
  if (user.access === 'pending') {
    showAuthScreen();
    renderPendingScreen(authEl, user);
    return;
  }
  startApp(user);
}

boot();
