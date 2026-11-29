/**
 * EMPLOYEES (admin only) — team members and their ACCESS ROLE.
 * UI components : createTablePage, detail modal, approve action
 * State         : handled by createTablePage
 * Data models   : Employee (+ Receipt for sales handled). Google_sub is never shown.
 * Service layer : employeeService.getEmployees({ search, role }) → 🔌 GET  (role=pending → Role IS NULL)
 *                 employeeService.updateEmployee                 → 🔌 PUT  (approve = set Role 'Cashier')
 *                 add / delete                                   → 🔌 POST / DELETE
 *
 * New people sign in with Google → the backend creates their Employee row
 * with Role = NULL → they appear here as "Pending approval" until an admin
 * approves them (Cashier) or makes them Admin.
 */
import { html } from '../utils/dom.js';
import { appState } from '../state/appState.js';
import { employeeService, receiptService } from '../services/index.js';
import { employeeStats } from '../services/insights.js';
import { ROLES, roleOf, roleLabel } from '../models/employee.js';
import { createTablePage } from './shared/createTablePage.js';
import { RowActions } from '../components/DataTable.js';
import { Icon } from '../components/Icon.js';
import { openModal } from '../components/Modal.js';
import { Button } from '../components/Button.js';
import { toast } from '../components/Toast.js';
import { confirmDelete } from '../components/ConfirmDialog.js';
import { formatMoney, formatDate, initials, formatNumber } from '../utils/format.js';
import { openEmployeeForm } from './shared/entityForms.js';

const EMPTY = { count: 0, total: 0 };
const ROLE_TONE = { admin: 'violet', cashier: 'blue', pending: 'orange' };

function tenure(date) {
  if (!date) return '';
  const months = Math.max(0, Math.round((Date.now() - date.getTime()) / (30.44 * 86400000)));
  if (months < 1) return 'New';
  if (months < 12) return `${months} mo`;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return `${y} yr${y > 1 ? 's' : ''}${m ? ` ${m} mo` : ''}`;
}

const RoleChip = (role) => {
  const access = roleOf(role);
  return html`<span class="role-chip tone-${ROLE_TONE[access]}">${access === 'pending' ? Icon('alert-circle', { size: 12 }) : ''}${roleLabel(role)}</span>`;
};

const isMe = (row) => appState.get().currentUser?.id === row.id;

async function approve(row, role, reload) {
  try {
    await employeeService.updateEmployee(row.id, { ...row, role }); // 🔌 PUT /api/employees/:eid
    toast.success(`${row.name} can now sign in as ${role}.`, 'Access granted');
    reload();
  } catch (err) {
    toast.error(err.message, 'Could not update role');
  }
}

export default createTablePage({
  title: 'Employees',
  icon: 'badge',
  subtitle: 'Team members, their access role, and the sales they handle.',
  addLabel: 'Add Employee',
  searchPlaceholder: 'Search by name or email…',
  defaultSort: { key: 'access', dir: 'asc' },

  initialFilters: (query) => ({ role: query.role || '' }),

  async load(state) {
    // 🔌 GET /api/employees?search=&role=   +   GET /api/receipts (for stats)
    const [rows, receipts] = await Promise.all([
      employeeService.getEmployees({ search: state.search, role: state.filters.role }),
      receiptService.getReceipts(),
    ]);
    return { rows, stats: employeeStats(receipts) };
  },

  filters: () => [{
    name: 'role', label: 'Access role', allLabel: 'All roles', server: true,
    options: [{ value: ROLES.ADMIN, label: 'Admin' }, { value: ROLES.CASHIER, label: 'Cashier' }, { value: 'pending', label: 'Pending approval' }],
  }],

  accessors: (ctx) => ({
    access: (r) => ({ pending: 0, admin: 1, cashier: 2 }[roleOf(r)]),
    role: (r) => roleLabel(r.role),
    receipts: (r) => (ctx.stats.get(r.id) || EMPTY).count,
    sales: (r) => (ctx.stats.get(r.id) || EMPTY).total,
  }),

  columns: (ctx) => [
    { key: 'name', label: 'Employee', sortable: true, render: (e) => html`<div class="cell-person"><span class="avatar tone-${ROLE_TONE[roleOf(e)]}">${initials(e.name)}</span><div><strong>${e.name}${isMe(e) ? html` <span class="you-tag">You</span>` : ''}</strong><span class="mono">EID ${e.id}</span></div></div>` },
    { key: 'role', label: 'Access Role', sortable: true, render: (e) => RoleChip(e.role) },
    { key: 'email', label: 'Email', hideBelow: 'xl', render: (e) => html`<a class="contact-link" href="mailto:${e.email}">${Icon('mail', { size: 14 })}${e.email}</a>` },
    { key: 'mobile', label: 'Mobile', hideBelow: 'lg', render: (e) => (e.mobile ? html`<a class="contact-link" href="tel:${e.mobile}">${Icon('phone', { size: 14 })}${e.mobile}</a>` : html`<span class="muted">—</span>`) },
    { key: 'joinDate', label: 'Join Date', sortable: true, hideBelow: 'md', className: 'nowrap', render: (e) => html`${formatDate(e.joinDate)}<span class="sub-text">${tenure(e.joinDate)}</span>` },
    { key: 'receipts', label: 'Receipts', sortable: true, align: 'center', hideBelow: 'md', render: (e) => html`<span class="count-pill">${(ctx.stats.get(e.id) || EMPTY).count}</span>` },
    { key: 'sales', label: 'Sales Handled', sortable: true, align: 'right', hideBelow: 'lg', render: (e) => html`<strong>${formatMoney((ctx.stats.get(e.id) || EMPTY).total)}</strong>` },
    {
      key: 'actions', label: 'Actions', align: 'right',
      render: (e) => (roleOf(e) === 'pending'
        ? html`<div class="row-actions"><button type="button" class="btn btn-success btn-sm" data-action="approve">${Icon('check', { size: 15 })}<span>Approve as Cashier</span></button>${RowActions({ view: false })}</div>`
        : RowActions({ remove: !isMe(e) })),
    },
  ],

  summary: (rows) => {
    const count = (a) => rows.filter((r) => roleOf(r) === a).length;
    const pending = count('pending');
    return html`<div class="result-summary"><span><strong>${rows.length}</strong> team members</span><span><strong>${count('admin')}</strong> admins</span><span><strong>${count('cashier')}</strong> cashiers</span>${pending ? html`<span class="text-orange"><strong class="text-orange">${pending}</strong> waiting for approval</span>` : ''}</div>`;
  },

  onAdd: () => openEmployeeForm(),

  onAction(action, el, ctx, { reload }) {
    if (action !== 'approve') return;
    const row = ctx.rows.find((r) => String(r.id) === el.closest('[data-row-id]')?.dataset.rowId);
    if (row) approve(row, ROLES.CASHIER, reload);
  },

  onView(row, ctx, { reload }) {
    const s = ctx.stats.get(row.id) || EMPTY;
    const pending = roleOf(row) === 'pending';
    openModal({
      title: row.name,
      subtitle: `Employee · EID ${row.id}`,
      icon: 'badge',
      body: html`<div class="profile-head">
          <span class="avatar avatar-lg tone-${ROLE_TONE[roleOf(row)]}">${initials(row.name)}</span>
          <div class="contact-lines">${RoleChip(row.role)}
            <a href="mailto:${row.email}">${Icon('mail', { size: 15 })} ${row.email}</a>
            ${row.mobile ? html`<a href="tel:${row.mobile}">${Icon('phone', { size: 15 })} ${row.mobile}</a>` : ''}
          </div>
        </div>
        ${pending ? html`<div class="inline-alert tone-orange">${Icon('info', { size: 16 })}<span>Signed up with Google and has no access yet. Approve to let them use the cashier workspace.</span></div>` : ''}
        <div class="mini-stats">
          <div><span>Joined</span><strong>${formatDate(row.joinDate)}</strong></div>
          <div><span>Tenure</span><strong>${tenure(row.joinDate)}</strong></div>
          <div><span>Receipts issued</span><strong>${formatNumber(s.count)}</strong></div>
          <div><span>Sales handled</span><strong>${formatMoney(s.total)}</strong></div>
        </div>`,
      footer: html`${Button({ label: 'Close', variant: 'secondary', data: { 'data-modal-close': true } })}
        ${pending ? Button({ label: 'Approve as Cashier', icon: 'check', variant: 'success', action: 'detail-approve' }) : ''}
        ${Button({ label: 'Edit', icon: 'edit', variant: pending ? 'secondary' : 'primary', action: 'detail-edit' })}`,
      onMount: (el, api) => el.addEventListener('click', async (e) => {
        if (e.target.closest('[data-action="detail-approve"]')) { api.close(); approve(row, ROLES.CASHIER, reload); }
        if (e.target.closest('[data-action="detail-edit"]')) { api.close(); if (await openEmployeeForm(row)) reload(); }
      }),
    });
    return false;
  },

  onEdit: (row) => openEmployeeForm(row),

  onDelete(row, ctx) {
    if (isMe(row)) { toast.warning('You cannot delete your own account.'); return false; }
    const s = ctx.stats.get(row.id) || EMPTY;
    return confirmDelete({
      entity: 'Employee',
      name: row.name,
      details: [`${roleLabel(row.role)} · ${row.email}`, `${s.count} receipt${s.count === 1 ? '' : 's'} issued`],
      warning: s.count ? 'Employees who issued receipts cannot be deleted (foreign key) — remove their access by setting the role to "No access" instead.' : null,
      onConfirm: () => employeeService.deleteEmployee(row.id, row), // 🔌 DELETE /api/employees/:eid
    });
  },
});
