import { createMySqlModel } from './mysqlModel.js';

const InventoryMovement = createMySqlModel({
  name: 'InventoryMovement',
  tableName: 'inventory_movements',
  refs: { product: 'Product', actor: 'User' },
  extractColumns: (doc) => ({
    product_id: String(doc.product),
    variant_sku: String(doc.variantSku || '').toUpperCase(),
  }),
});

export default InventoryMovement;
