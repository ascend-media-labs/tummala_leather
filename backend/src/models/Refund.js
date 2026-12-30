import { createMySqlModel } from './mysqlModel.js';

const Refund = createMySqlModel({
  name: 'Refund',
  tableName: 'refunds',
  refs: {
    returnRequest: 'ReturnRequest',
    order: 'Order',
    payment: 'Payment',
    processedBy: 'User',
  },
  defaults: {
    status: 'pending',
  },
  extractColumns: (doc) => ({
    order_id: String(doc.order?._id || doc.order),
    payment_id: String(doc.payment?._id || doc.payment),
    razorpay_refund_id: doc.razorpayRefundId || null,
    amount_paise: typeof doc.amountPaise === 'number' ? doc.amountPaise : null,
    reason: doc.reason || null,
    status: doc.status || 'pending',
  }),
});

export default Refund;
