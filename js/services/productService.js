import { createCrudService } from './crudService.js';
import { ProductModel } from '../models/product.js';

const crud = createCrudService({ resource: 'products', model: ProductModel });

/**
 * Product service — the only way the UI reads or writes products.
 * 🔌 Backend endpoints (see docs/API_CONTRACT.md)
 */
export const productService = {
  /** 🔌 GET /api/products?search=&category_id=&sid=
   *  `search` runs server-side (SQL: WHERE PName LIKE %s OR PID = %s). */
  getProducts: ({ search, categoryId, supplierId } = {}) =>
    crud.list({ search, category_id: categoryId, sid: supplierId }),

  /** 🔌 GET /api/products/:pid */
  getProductById: (id) => crud.get(id),

  /** 🔌 POST /api/products */
  addProduct: (product) => crud.create(product),

  /** 🔌 PUT /api/products/:pid */
  updateProduct: (id, product) => crud.update(id, product),

  /** 🔌 DELETE /api/products/:pid */
  deleteProduct: (id, product) => crud.remove(id, product),
};
