import { normalizeRow, pick, toId, toText } from './mapper.js';
import { runValidation, required, maxLength, mobile } from '../utils/validators.js';

/**
 * Customer  ⇄  SQL table `Customer`
 *   CID  PK, CName, Mobile_Number
 *
 * @typedef {{ id:number|null, name:string, mobile:string }} Customer
 */
export const CustomerModel = {
  entity: 'Customer',

  empty: () => ({ id: null, name: '', mobile: '' }),

  fromApi(row) {
    const r = normalizeRow(row);
    return {
      id: toId(pick(r, 'cid', 'customer_id', 'id')),
      name: toText(pick(r, 'cname', 'customer_name', 'name')),
      mobile: toText(pick(r, 'mobile_number', 'mobile', 'phone')),
    };
  },

  toApi: (m) => ({ cname: m.name.trim(), mobile_number: m.mobile.trim() }),

  fields: [
    { name: 'name', label: 'Customer Name', type: 'text', placeholder: 'Full name', required: true, span: 2 },
    { name: 'mobile', label: 'Mobile Number', type: 'tel', placeholder: '05XXXXXXXX', required: true, icon: 'phone', span: 2 },
  ],

  validate: (v) =>
    runValidation(v, {
      name: [required('Customer name'), maxLength('Customer name', 80)],
      mobile: [required('Mobile number'), mobile()],
    }),
};
