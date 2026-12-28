import { createMySqlModel } from './mysqlModel.js';
import { ORDER_STATUSES } from '../constants/enums.js';

const Order = createMySqlModel({
  name: 'Order',
  tableName: 'orders',
  refs: { user: 'User' },
  defaults: {
    channel: 'website',
    items: [],
    status: 'pending_payment',
    paymentStatus: 'created',
    shipmentStatus: 'pending',
    refundStatus: 'none',
    timeline: [],
  },
  validateDoc: (doc) => {
    if (!ORDER_STATUSES.includes(doc.status)) {
      throw new Error(`Invalid order status: ${doc.status}`);
    }
  },
  extractColumns: (doc) => ({
    order_number: doc.orderNumber,
    user_id: String(doc.user?._id || doc.user),
    status: doc.status || 'pending_payment',
    payment_status: doc.paymentStatus || 'created',
    idempotency_key: doc.idempotencyKey || null,
  }),
});

export default Order;
