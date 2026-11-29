import { createCrudService } from './crudService.js';
import { EmployeeModel } from '../models/employee.js';

const crud = createCrudService({ resource: 'employees', model: EmployeeModel });

/** 🔌 Backend endpoints: /api/employees */
export const employeeService = {
  /** 🔌 GET /api/employees?search=&role= */
  getEmployees: ({ search, role } = {}) => crud.list({ search, role }),
  /** 🔌 GET /api/employees/:eid */
  getEmployeeById: (id) => crud.get(id),
  /** 🔌 POST /api/employees */
  addEmployee: (employee) => crud.create(employee),
  /** 🔌 PUT /api/employees/:eid  (must not overwrite Google_sub) */
  updateEmployee: (id, employee) => crud.update(id, employee),
  /** 🔌 DELETE /api/employees/:eid */
  deleteEmployee: (id, employee) => crud.remove(id, employee),
};
