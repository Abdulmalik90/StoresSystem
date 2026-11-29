import { normalizeRow, pick, toId, toText } from './mapper.js';
import { runValidation, required, maxLength } from '../utils/validators.js';

/**
 * Category  ⇄  SQL table `Category`
 *   Category_ID   PK
 *   Category_Name
 *
 * @typedef {{ id:number|null, name:string }} Category
 */
export const CategoryModel = {
  entity: 'Category',

  empty: () => ({ id: null, name: '' }),

  /** API/SQL row → UI model */
  fromApi(row) {
    const r = normalizeRow(row);
    return {
      id: toId(pick(r, 'category_id', 'id')),
      name: toText(pick(r, 'category_name', 'name')),
    };
  },

  /** UI model → JSON body for POST/PUT */
  toApi: (m) => ({ category_name: m.name.trim() }),

  fields: [
    { name: 'name', label: 'Category Name', type: 'text', placeholder: 'e.g. Graphics Cards', required: true, span: 2 },
  ],

  validate: (v) => runValidation(v, { name: [required('Category name'), maxLength('Category name', 60)] }),
};
