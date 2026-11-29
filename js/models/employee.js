import { normalizeRow, pick, toId, toText, toDate } from './mapper.js';
import { toDateInputValue } from '../utils/format.js';
import { runValidation, required, maxLength, email, mobile, date } from '../utils/validators.js';

/**
 * Access roles stored in Employee.Role
 *   'Admin'   → full system (all pages, all permissions)
 *   'Cashier' → cashier workspace only (create receipts, edit own receipts)
 *   NULL / '' → new Google sign-up waiting for an admin to assign a role
 */
export const ROLES = Object.freeze({ ADMIN: 'Admin', CASHIER: 'Cashier' });
export const EMPLOYEE_ROLES = [ROLES.ADMIN, ROLES.CASHIER];

/** Normalise whatever the DB stores into 'admin' | 'cashier' | 'pending'. */
export function roleOf(employeeOrRole) {
  const value = typeof employeeOrRole === 'string' ? employeeOrRole : employeeOrRole?.role;
  const r = String(value || '').trim().toLowerCase();
  if (r === 'admin') return 'admin';
  if (r === 'cashier') return 'cashier';
  return 'pending';
}

export const roleLabel = (role) => ({ admin: 'Admin', cashier: 'Cashier', pending: 'Pending approval' }[roleOf(role)]);

/**
 * Employee  ⇄  SQL table `Employee`
 *   EID PK, EName, Google_sub, Email, Role, JoinDate, Mobile_Number
 *   Google_sub is set by the backend during Google sign-in. The frontend
 *   never displays or sends it.
 *
 * @typedef {{ id:number|null, name:string, email:string, role:string, joinDate:Date|null, mobile:string }} Employee
 */
export const EmployeeModel = {
  entity: 'Employee',

  empty: () => ({ id: null, name: '', email: '', role: ROLES.CASHIER, joinDate: new Date(), mobile: '' }),

  fromApi(row) {
    const r = normalizeRow(row);
    return {
      id: toId(pick(r, 'eid', 'employee_id', 'id')),
      name: toText(pick(r, 'ename', 'employee_name', 'name')),
      email: toText(pick(r, 'email')),
      role: toText(pick(r, 'role')),
      joinDate: toDate(pick(r, 'join_date', 'joindate')),
      mobile: toText(pick(r, 'mobile_number', 'mobile', 'phone')),
    };
  },

  /** join_date is sent as YYYY-MM-DD (SQL DATE). Empty role → null (pending). */
  toApi: (m) => ({
    ename: m.name.trim(),
    email: m.email.trim(),
    role: m.role ? m.role : null,
    join_date: toDateInputValue(m.joinDate),
    mobile_number: (m.mobile || '').trim() || null,
  }),

  fields: [
    { name: 'name', label: 'Employee Name', type: 'text', placeholder: 'Full name', required: true, span: 2 },
    {
      name: 'role', label: 'Access Role', type: 'select', numeric: false,
      options: [
        { value: ROLES.ADMIN, label: 'Admin — full access' },
        { value: ROLES.CASHIER, label: 'Cashier — receipts only' },
        { value: '', label: 'No access (pending approval)' },
      ],
    },
    { name: 'joinDate', label: 'Join Date', type: 'date', required: true },
    { name: 'email', label: 'Email (Google account)', type: 'email', placeholder: 'name@gmail.com', required: true, icon: 'mail' },
    { name: 'mobile', label: 'Mobile Number', type: 'tel', placeholder: '05XXXXXXXX', icon: 'phone' },
  ],

  validate: (v) =>
    runValidation(v, {
      name: [required('Employee name'), maxLength('Employee name', 80)],
      joinDate: [required('Join date'), date('Join date')],
      email: [required('Email'), email()],
      mobile: [mobile()],
    }),
};
