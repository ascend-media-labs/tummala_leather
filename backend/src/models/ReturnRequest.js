import { createMySqlModel } from './mysqlModel.js';

const ReturnRequest = createMySqlModel({
  name: 'ReturnRequest',
  tableName: 'return_requests',
  refs: { order: 'Order', user: 'User' },
  defaults: {
    items: [],
    evidenceImages: [],
    status: 'requested',
  },
  extractColumns: (doc) => ({
    return_number: doc.returnNumber,
    order_id: String(doc.order?._id || doc.order),
    user_id: String(doc.user?._id || doc.user),
    reason: doc.reason || null,
    refund_amount_paise: typeof doc.refundAmountPaise === 'number' ? doc.refundAmountPaise : null,
    status: doc.status || 'requested',
  }),
});

export default ReturnRequest;
