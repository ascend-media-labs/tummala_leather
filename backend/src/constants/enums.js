export const ADMIN_ROLES = [
  'superadmin',
  'admin',
  'order_manager',
  'product_manager',
  'inventory_manager',
  'finance_manager',
  'support_manager',
];

export const USER_ROLES = ['customer', ...ADMIN_ROLES];

export const PRODUCT_STATUSES = ['published', 'inactive', 'draft', 'archived'];

export const SALES_CHANNELS = ['website', 'instagram', 'whatsapp'];

export const INVENTORY_MOVEMENT_TYPES = [
  'restock',
  'sale',
  'reservation',
  'release',
  'return',
  'adjustment',
];

export const STOCK_RESERVATION_STATUSES = ['active', 'committed', 'released', 'expired'];

export const ORDER_STATUSES = [
  'pending_payment',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'return_requested',
  'returned',
  'refund_initiated',
  'refunded',
];

export const PAYMENT_GATEWAYS = ['razorpay', 'cod', 'manual'];

export const PAYMENT_METHODS = [
  'upi',
  'card',
  'credit_card',
  'debit_card',
  'netbanking',
  'wallet',
  'cod',
];

export const PAYMENT_STATUSES = [
  'created',
  'authorized',
  'captured',
  'failed',
  'partially_refunded',
  'refunded',
];

export const SHIPMENT_PROVIDERS = ['shiprocket', 'manual'];

export const SHIPMENT_STATUSES = [
  'pending',
  'label_generated',
  'pickup_scheduled',
  'in_transit',
  'out_for_delivery',
  'delivered',
  'rto_initiated',
  'rto_delivered',
  'cancelled',
];

export const RETURN_TYPES = ['return', 'exchange'];

export const RETURN_STATUSES = [
  'requested',
  'approved',
  'rejected',
  'pickup_scheduled',
  'picked_up',
  'received',
  'inspected',
  'refund_initiated',
  'completed',
];

export const REFUND_STATUSES = ['pending', 'processing', 'processed', 'failed'];

export const REVIEW_STATUSES = ['pending', 'approved', 'rejected'];

export const COUPON_DISCOUNT_TYPES = ['percentage', 'flat'];

export const WEBHOOK_PROVIDERS = ['razorpay', 'shiprocket'];

export const WEBHOOK_STATUSES = ['received', 'processed', 'failed', 'ignored'];
