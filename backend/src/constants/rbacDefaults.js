export const RBAC_MODULES = [
  { key: 'orders', label: 'Orders' },
  { key: 'products', label: 'Products' },
  { key: 'categories', label: 'Categories' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'coupons', label: 'Coupons & Discounts' },
  { key: 'payments', label: 'Payments' },
  { key: 'customers', label: 'Customers' },
  { key: 'reports', label: 'Sales & Reports' },
  { key: 'shipping', label: 'Shipping & Delivery' },
  { key: 'returns', label: 'Returns & Refunds' },
  { key: 'reviews', label: 'Ratings & Reviews' },
  { key: 'cms', label: 'Website CMS' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'settings', label: 'Store Settings' },
  { key: 'roles', label: 'Roles & Audit Logs' },
];

export const RBAC_ACTIONS = ['view', 'create', 'edit', 'delete', 'approve', 'export'];

export const ROLE_LABELS = {
  superadmin: 'Super Admin',
  admin: 'Admin',
  order_manager: 'Order Manager',
  product_manager: 'Product Manager',
  inventory_manager: 'Inventory Manager',
  finance_manager: 'Finance Manager',
  support_manager: 'Customer Support Manager',
};

function allTrue() {
  return { view: true, create: true, edit: true, delete: true, approve: true, export: true };
}

function viewOnly() {
  return { view: true, create: false, edit: false, delete: false, approve: false, export: false };
}

function fullModule(overrides = {}) {
  return { view: true, create: true, edit: true, delete: true, approve: true, export: true, ...overrides };
}

function buildMatrix(perModule = {}) {
  const matrix = {};
  for (const m of RBAC_MODULES) {
    matrix[m.key] = perModule[m.key] || {
      view: false,
      create: false,
      edit: false,
      delete: false,
      approve: false,
      export: false,
    };
  }
  return matrix;
}

export const DEFAULT_ROLE_PERMISSIONS = {
  superadmin: buildMatrix(
    Object.fromEntries(RBAC_MODULES.map((m) => [m.key, allTrue()]))
  ),
  admin: buildMatrix(
    Object.fromEntries(
      RBAC_MODULES.map((m) => [
        m.key,
        m.key === 'roles' ? viewOnly() : allTrue(),
      ])
    )
  ),
  order_manager: buildMatrix({
    orders: fullModule({ delete: false }),
    shipping: fullModule({ delete: false }),
    returns: fullModule({ delete: false }),
    customers: viewOnly(),
    products: viewOnly(),
    inventory: viewOnly(),
    notifications: viewOnly(),
    reports: { view: true, create: false, edit: false, delete: false, approve: false, export: true },
  }),
  product_manager: buildMatrix({
    products: fullModule(),
    categories: fullModule(),
    coupons: fullModule({ approve: false }),
    cms: fullModule({ approve: false }),
    reviews: fullModule({ delete: true }),
    inventory: viewOnly(),
  }),
  inventory_manager: buildMatrix({
    inventory: fullModule({ delete: false }),
    products: { view: true, create: false, edit: true, delete: false, approve: false, export: true },
    categories: viewOnly(),
    orders: viewOnly(),
    returns: { view: true, create: false, edit: true, delete: false, approve: true, export: false },
  }),
  finance_manager: buildMatrix({
    payments: fullModule({ delete: false }),
    reports: { view: true, create: false, edit: false, delete: false, approve: false, export: true },
    returns: { view: true, create: false, edit: true, delete: false, approve: true, export: true },
    orders: { view: true, create: false, edit: false, delete: false, approve: false, export: true },
    coupons: viewOnly(),
    customers: { view: true, create: false, edit: false, delete: false, approve: false, export: true },
  }),
  support_manager: buildMatrix({
    customers: fullModule({ delete: false, export: false }),
    orders: { view: true, create: true, edit: true, delete: false, approve: false, export: false },
    returns: { view: true, create: true, edit: true, delete: false, approve: true, export: false },
    reviews: { view: true, create: false, edit: true, delete: true, approve: true, export: false },
    notifications: { view: true, create: true, edit: true, delete: false, approve: false, export: false },
  }),
};
