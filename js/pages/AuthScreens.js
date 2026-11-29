/**
 * Full-screen states shown before the app shell:
 *  - LoginScreen    : not signed in (Google sign-in; demo accounts in mock mode)
 *  - PendingScreen  : signed in with Google but no role yet (Role = NULL)
 *  - FatalScreen    : backend unreachable at start-up
 */
import { html, setHtml } from '../utils/dom.js';
import { CONFIG } from '../config.js';
import { authService } from '../services/authService.js';
import { Icon } from '../components/Icon.js';
import { Button } from '../components/Button.js';
import { initials } from '../utils/format.js';
import { roleLabel } from '../models/employee.js';

const ACCESS_TONE = { admin: 'violet', cashier: 'blue', pending: 'orange' };

function Brand() {
  return html`<section class="auth-brand">
    <img src="assets/logo-full.png" alt="AMA" class="auth-logo" width="220" height="220">
    <h1>Store Manager</h1>
    <p>${CONFIG.STORE_TAGLINE} · inventory, sales & point of sale</p>
    <ul class="auth-points">
      <li>${Icon('shield', { size: 16 })} Admins manage products, stock, suppliers and the team</li>
      <li>${Icon('receipt', { size: 16 })} Cashiers create and edit receipts at the counter</li>
      <li>${Icon('user-plus', { size: 16 })} New Google accounts wait for an admin to approve them</li>
    </ul>
  </section>`;
}

export function renderLoginScreen(root) {
  const demo = CONFIG.USE_MOCK ? authService.demoAccounts() : [];
  setHtml(root, html`<div class="auth-screen">
    ${Brand()}
    <section class="auth-panel">
      <div class="auth-card">
        <h2>Sign in</h2>
        <p class="muted">Use your Google account to continue.</p>
        <button type="button" class="google-btn" data-action="google" ${CONFIG.USE_MOCK ? 'disabled title="Available when the backend is connected"' : ''}>
          <span class="google-mark" aria-hidden="true">G</span>
          <span>Continue with Google</span>
        </button>
        ${CONFIG.USE_MOCK ? html`
          <div class="auth-divider"><span>Demo accounts (mock mode)</span></div>
          <ul class="demo-accounts">
            ${demo.map((u) => html`<li><button type="button" class="demo-account" data-eid="${u.id}">
              <span class="avatar tone-${ACCESS_TONE[u.access]}">${initials(u.name)}</span>
              <span class="da-main"><strong>${u.name}</strong><em>${u.email}</em></span>
              <span class="role-chip tone-${ACCESS_TONE[u.access]}">${roleLabel(u.role)}</span>
            </button></li>`)}
          </ul>
          <p class="auth-note">${Icon('info', { size: 14 })}<span>In the real system these come from Google sign-in. A new Google account gets <strong>no role</strong> until an admin approves it.</span></p>` : ''}
      </div>
    </section>
  </div>`);

  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-action="google"]')) authService.signInWithGoogle();
    const account = e.target.closest('[data-eid]');
    if (account) authService.demoSignIn(Number(account.dataset.eid));
  });
}

export function renderPendingScreen(root, user) {
  setHtml(root, html`<div class="auth-screen single">
    <section class="auth-panel">
      <div class="auth-card pending-card">
        <span class="pending-icon">${Icon('user-plus', { size: 30 })}</span>
        <h2>Waiting for approval</h2>
        <p>Hi <strong>${user.name || user.email}</strong>, your account was created with Google
          (<span class="mono">${user.email}</span>) but doesn't have a role yet.</p>
        <p class="muted">Ask a store admin to give you the <strong>Cashier</strong> role. Then press “Check again”.</p>
        <div class="pending-actions">
          ${Button({ label: 'Check again', icon: 'refresh', action: 'recheck' })}
          ${Button({ label: 'Sign out', icon: 'logout', variant: 'secondary', action: 'sign-out' })}
        </div>
        ${CONFIG.USE_MOCK ? html`<p class="auth-note">${Icon('info', { size: 14 })}<span>Demo: sign out, sign in as an Admin, open <strong>Employees</strong> and approve ${user.name}.</span></p>` : ''}
      </div>
    </section>
  </div>`);

  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-action="recheck"]')) window.location.reload();
    if (e.target.closest('[data-action="sign-out"]')) authService.signOut();
  });
}

export function renderFatalScreen(root, message) {
  setHtml(root, html`<div class="auth-screen single">
    <section class="auth-panel">
      <div class="auth-card pending-card">
        <span class="pending-icon tone-red">${Icon('database', { size: 30 })}</span>
        <h2>Can't reach the server</h2>
        <p class="muted">${message}</p>
        <div class="pending-actions">${Button({ label: 'Try again', icon: 'refresh', action: 'retry' })}</div>
      </div>
    </section>
  </div>`);
  root.addEventListener('click', (e) => { if (e.target.closest('[data-action="retry"]')) window.location.reload(); });
}
