import { normalizeRow, pick, toId, toText } from './mapper.js';
import { runValidation, required, maxLength, email, mobile } from '../utils/validators.js';

/**
 * Supplier  ⇄  SQL table `Supplier`
 *   SID  PK, SName, Mobile_Number, Email
 *
 * @typedef {{ id:number|null, name:string, mobile:string, email:string }} Supplier
 */
export const SupplierModel = {
  entity: 'Supplier',

  empty: () => ({ id: null, name: '', mobile: '', email: '' }),

  fromApi(row) {
    const r = normalizeRow(row);
    return {
      id: toId(pick(r, 'sid', 'supplier_id', 'id')),
      name: toText(pick(r, 'sname', 'supplier_name', 'name')),
      mobile: toText(pick(r, 'mobile_number', 'mobile', 'phone')),
      email: toText(pick(r, 'email')),
    };
  },

  toApi: (m) => ({ sname: m.name.trim(), mobile_number: m.mobile.trim(), email: m.email.trim() }),

  fields: [
    { name: 'name', label: 'Supplier Name', type: 'text', placeholder: 'e.g. Gulf Tech Distribution', required: true, span: 2 },
    { name: 'mobile', label: 'Contact Number', type: 'tel', placeholder: '05XXXXXXXX', required: true, icon: 'phone' },
    { name: 'email', label: 'Email', type: 'email', placeholder: 'sales@supplier.sa', required: true, icon: 'mail' },
  ],

  validate: (v) =>
    runValidation(v, {
      name: [required('Supplier name'), maxLength('Supplier name', 80)],
      mobile: [required('Contact number'), mobile('Contact number')],
      email: [required('Email'), email()],
    }),
};
