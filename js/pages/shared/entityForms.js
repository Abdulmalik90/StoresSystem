/**
 * Add / Edit forms for every entity, shared by pages and the dashboard
 * Quick Actions. Each returns the saved record (or null if cancelled).
 */
import { openFormModal } from '../../components/FormModal.js';
import { ProductModel, CategoryModel, SupplierModel, CustomerModel, EmployeeModel } from '../../models/index.js';
import { productService, categoryService, supplierService, customerService, employeeService } from '../../services/index.js';
import { loadLookups, toOptions } from '../../services/lookupService.js';
import { toast } from '../../components/Toast.js';

export async function openProductForm(product = null) {
  let lookups;
  try {
    lookups = await loadLookups(['categories', 'suppliers']);
  } catch (err) {
    toast.error(err.message, 'Could not open the form');
    return null;
  }
  const editing = Boolean(product);
  return openFormModal({
    title: editing ? 'Edit Product' : 'Add Product',
    subtitle: editing ? `PID ${product.id} · ${product.name}` : 'Add a new item to the inventory',
    icon: editing ? 'edit' : 'box',
    fields: ProductModel.fields,
    options: { categories: toOptions(lookups.categories), suppliers: toOptions(lookups.suppliers) },
    initial: editing ? { ...product } : ProductModel.empty(),
    validate: ProductModel.validate,
    submitLabel: editing ? 'Save Changes' : 'Add Product',
    successTitle: editing ? 'Product updated' : 'Product added',
    successMessage: (p) => `${p.name} ${editing ? 'was updated' : 'is now in the inventory'}.`,
    onSubmit: (values) => (editing ? productService.updateProduct(product.id, values) : productService.addProduct(values)),
  });
}

export function openCategoryForm(category = null) {
  const editing = Boolean(category);
  return openFormModal({
    title: editing ? 'Edit Category' : 'Add Category',
    subtitle: editing ? `Category ID ${category.id}` : 'Group products by type',
    icon: 'tag',
    size: 'sm',
    fields: CategoryModel.fields,
    initial: editing ? { ...category } : CategoryModel.empty(),
    validate: CategoryModel.validate,
    submitLabel: editing ? 'Save Changes' : 'Add Category',
    successTitle: editing ? 'Category updated' : 'Category added',
    successMessage: (c) => `"${c.name}" ${editing ? 'was updated' : 'was created'}.`,
    onSubmit: (values) => (editing ? categoryService.updateCategory(category.id, values) : categoryService.addCategory(values)),
  });
}

export function openSupplierForm(supplier = null) {
  const editing = Boolean(supplier);
  return openFormModal({
    title: editing ? 'Edit Supplier' : 'Add Supplier',
    subtitle: editing ? `SID ${supplier.id}` : 'Register a new vendor',
    icon: 'truck',
    fields: SupplierModel.fields,
    initial: editing ? { ...supplier } : SupplierModel.empty(),
    validate: SupplierModel.validate,
    submitLabel: editing ? 'Save Changes' : 'Add Supplier',
    successTitle: editing ? 'Supplier updated' : 'Supplier added',
    successMessage: (s) => `${s.name} ${editing ? 'was updated' : 'was added'}.`,
    onSubmit: (values) => (editing ? supplierService.updateSupplier(supplier.id, values) : supplierService.addSupplier(values)),
  });
}

export function openCustomerForm(customer = null) {
  const editing = Boolean(customer);
  return openFormModal({
    title: editing ? 'Edit Customer' : 'Add Customer',
    subtitle: editing ? `CID ${customer.id}` : 'Create a customer profile',
    icon: 'user-plus',
    size: 'sm',
    fields: CustomerModel.fields,
    initial: editing ? { ...customer } : CustomerModel.empty(),
    validate: CustomerModel.validate,
    submitLabel: editing ? 'Save Changes' : 'Add Customer',
    successTitle: editing ? 'Customer updated' : 'Customer added',
    successMessage: (c) => `${c.name} ${editing ? 'was updated' : 'was added'}.`,
    onSubmit: (values) => (editing ? customerService.updateCustomer(customer.id, values) : customerService.addCustomer(values)),
  });
}

export function openEmployeeForm(employee = null) {
  const editing = Boolean(employee);
  return openFormModal({
    title: editing ? 'Edit Employee' : 'Add Employee',
    subtitle: editing ? `EID ${employee.id}` : 'Add a team member',
    icon: 'badge',
    fields: EmployeeModel.fields,
    initial: editing ? { ...employee } : EmployeeModel.empty(),
    validate: EmployeeModel.validate,
    submitLabel: editing ? 'Save Changes' : 'Add Employee',
    successTitle: editing ? 'Employee updated' : 'Employee added',
    successMessage: (e) => `${e.name} ${editing ? 'was updated' : 'joined the team'}.`,
    onSubmit: (values) => (editing ? employeeService.updateEmployee(employee.id, values) : employeeService.addEmployee(values)),
  });
}
