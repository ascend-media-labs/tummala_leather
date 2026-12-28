import { createMySqlModel } from './mysqlModel.js';

const Payment = createMySqlModel({
  name: 'Payment',
  tableName: 'payments',
  refs: { order: 'Order', user: 'User' },
  defaults: {
    gateway: 'razorpay',
    currency: 'INR',
    status: 'created',
  },
  extractColumns: (doc) => ({
    order_id: String(doc.order?._id || doc.order),
    razorpay_order_id: doc.razorpayOrderId || null,
    razorpay_payment_id: doc.razorpayPaymentId || null,
    status: doc.status || 'created',
  }),
});

export default Payment;
