import { createCrudService } from './crudService.js';
import { CustomerModel } from '../models/customer.js';

const crud = createCrudService({ resource: 'customers', model: CustomerModel });

/** 🔌 Backend endpoints: /api/customers */
export const customerService = {
  /** 🔌 GET /api/customers?search= */
  getCustomers: ({ search } = {}) => crud.list({ search }),
  /** 🔌 GET /api/customers/:cid */
  getCustomerById: (id) => crud.get(id),
  /** 🔌 POST /api/customers */
  addCustomer: (customer) => crud.create(customer),
  /** 🔌 PUT /api/customers/:cid */
  updateCustomer: (id, customer) => crud.update(id, customer),
  /** 🔌 DELETE /api/customers/:cid */
  deleteCustomer: (id, customer) => crud.remove(id, customer),
};
