import { createCrudService } from './crudService.js';
import { SupplierModel } from '../models/supplier.js';

const crud = createCrudService({ resource: 'suppliers', model: SupplierModel });

/** 🔌 Backend endpoints: /api/suppliers */
export const supplierService = {
  /** 🔌 GET /api/suppliers?search= */
  getSuppliers: ({ search } = {}) => crud.list({ search }),
  /** 🔌 GET /api/suppliers/:sid */
  getSupplierById: (id) => crud.get(id),
  /** 🔌 POST /api/suppliers */
  addSupplier: (supplier) => crud.create(supplier),
  /** 🔌 PUT /api/suppliers/:sid */
  updateSupplier: (id, supplier) => crud.update(id, supplier),
  /** 🔌 DELETE /api/suppliers/:sid */
  deleteSupplier: (id, supplier) => crud.remove(id, supplier),
};
