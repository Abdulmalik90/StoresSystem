/**
 * Loads reference lists that several pages need for joins
 * (e.g. showing the category NAME of a product that only stores Category_ID).
 */
import { productService } from './productService.js';
import { categoryService } from './categoryService.js';
import { supplierService } from './supplierService.js';
import { customerService } from './customerService.js';
import { employeeService } from './employeeService.js';
import { indexById } from './insights.js';

const LOADERS = {
  products: () => productService.getProducts(),
  categories: () => categoryService.getCategories(),
  suppliers: () => supplierService.getSuppliers(),
  customers: () => customerService.getCustomers(),
  employees: () => employeeService.getEmployees(),
};

/**
 * loadLookups(['categories','suppliers']) →
 * { categories:[…], categoryById:Map, suppliers:[…], supplierById:Map }
 */
export async function loadLookups(keys) {
  const lists = await Promise.all(keys.map((k) => LOADERS[k]()));
  const out = {};
  keys.forEach((k, i) => {
    out[k] = lists[i];
    out[`${k.replace(/ies$/, 'y').replace(/s$/, '')}ById`] = indexById(lists[i]);
  });
  return out;
}

/** [{ value, label }] for <select> fields, sorted by name. */
export const toOptions = (list) =>
  [...list].sort((a, b) => a.name.localeCompare(b.name)).map((x) => ({ value: x.id, label: x.name }));
