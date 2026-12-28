import { createMySqlModel } from './mysqlModel.js';

const StockReservation = createMySqlModel({
  name: 'StockReservation',
  tableName: 'stock_reservations',
  refs: { order: 'Order', product: 'Product', user: 'User' },
  defaults: {
    status: 'active',
  },
  extractColumns: (doc) => ({
    order_id: doc.order ? String(doc.order) : null,
    product_id: String(doc.product),
    status: doc.status || 'active',
    expires_at: new Date(doc.expiresAt),
  }),
});

export default StockReservation;
