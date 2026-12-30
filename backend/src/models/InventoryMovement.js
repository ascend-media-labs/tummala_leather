import { createMySqlModel } from './mysqlModel.js';

const InventoryMovement = createMySqlModel({
  name: 'InventoryMovement',
  tableName: 'inventory_movements',
  refs: { product: 'Product', actor: 'User' },
  extractColumns: (doc) => ({
    product_id: String(doc.product),
    variant_sku: String(doc.variantSku || '').toUpperCase(),
    delta: typeof doc.delta === 'number' ? doc.delta : null,
    previous_stock: typeof doc.previousStock === 'number' ? doc.previousStock : null,
    new_stock: typeof doc.newStock === 'number' ? doc.newStock : null,
    reason: doc.reason || null,
  }),
});

export default InventoryMovement;
