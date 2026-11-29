import { createCrudService } from './crudService.js';
import { CategoryModel } from '../models/category.js';

const crud = createCrudService({ resource: 'categories', model: CategoryModel });

/** 🔌 Backend endpoints: /api/categories */
export const categoryService = {
  /** 🔌 GET /api/categories?search= */
  getCategories: ({ search } = {}) => crud.list({ search }),
  /** 🔌 GET /api/categories/:category_id */
  getCategoryById: (id) => crud.get(id),
  /** 🔌 POST /api/categories */
  addCategory: (category) => crud.create(category),
  /** 🔌 PUT /api/categories/:category_id */
  updateCategory: (id, category) => crud.update(id, category),
  /** 🔌 DELETE /api/categories/:category_id */
  deleteCategory: (id, category) => crud.remove(id, category),
};
