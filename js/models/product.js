import { normalizeRow, pick, toId, toNumber, toText } from './mapper.js';
import { runValidation, required, maxLength, number } from '../utils/validators.js';

/**
 * Product  ⇄  SQL table `Product`
 *   PID PK, PName, Price, Quantity, Discount (percentage 0–100)
 *   Category_ID  FK → Category   (Product N : 1 Category)
 *   SID          FK → Supplier   (Product N : 1 Supplier)
 *
 * @typedef {{
 *   id:number|null, name:string, price:number, quantity:number,
 *   discount:number, categoryId:number|null, supplierId:number|null
 * }} Product
 */
export const ProductModel = {
  entity: 'Product',

  empty: () => ({ id: null, name: '', price: '', quantity: '', discount: 0, categoryId: null, supplierId: null }),

  fromApi(row) {
    const r = normalizeRow(row);
    return {
      id: toId(pick(r, 'pid', 'product_id', 'id')),
      name: toText(pick(r, 'pname', 'product_name', 'name')),
      price: toNumber(pick(r, 'price')),
      quantity: toNumber(pick(r, 'quantity', 'qty')),
      discount: toNumber(pick(r, 'discount')),
      categoryId: toId(pick(r, 'category_id', 'categoryid')),
      supplierId: toId(pick(r, 'sid', 'supplier_id')),
    };
  },

  toApi: (m) => ({
    pname: m.name.trim(),
    price: Number(m.price),
    quantity: Number(m.quantity),
    discount: Number(m.discount) || 0,
    category_id: m.categoryId === null ? null : Number(m.categoryId),
    sid: m.supplierId === null ? null : Number(m.supplierId),
  }),

  /** `optionsKey` options are injected by the page (categories / suppliers lists). */
  fields: [
    { name: 'name', label: 'Product Name', type: 'text', placeholder: 'e.g. Logitech G502 X Plus', required: true, span: 2 },
    { name: 'categoryId', label: 'Category', type: 'select', optionsKey: 'categories', required: true, placeholder: 'Select a category' },
    { name: 'supplierId', label: 'Supplier', type: 'select', optionsKey: 'suppliers', required: true, placeholder: 'Select a supplier' },
    { name: 'price', label: 'Price', type: 'number', min: 0, step: '0.01', suffix: 'SAR', required: true, placeholder: '0.00' },
    { name: 'discount', label: 'Discount', type: 'number', min: 0, max: 100, step: '1', suffix: '%', placeholder: '0' },
    { name: 'quantity', label: 'Quantity in Stock', type: 'number', min: 0, step: '1', required: true, placeholder: '0', span: 2, hint: 'Stock status updates automatically: 0 = Out, 1–4 = Low, 5–10 = Running Low.' },
  ],

  validate: (v) =>
    runValidation(v, {
      name: [required('Product name'), maxLength('Product name', 100)],
      categoryId: [required('Category')],
      supplierId: [required('Supplier')],
      price: [required('Price'), number('Price', { min: 0 })],
      discount: [number('Discount', { min: 0, max: 100, integer: true })],
      quantity: [required('Quantity'), number('Quantity', { min: 0, integer: true })],
    }),
};
