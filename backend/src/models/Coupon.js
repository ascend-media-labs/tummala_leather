import { createMySqlModel } from './mysqlModel.js';

const Coupon = createMySqlModel({
  name: 'Coupon',
  tableName: 'coupons',
  defaults: {
    discountType: 'percentage',
    minPurchasePaise: 0,
    usageCount: 0,
    perUserLimit: 1,
    firstOrderOnly: false,
    isAutomatic: false,
    isArchived: false,
    buyQuantity: 2,
    getQuantity: 1,
    eligibleProducts: [],
    eligibleCategories: [],
    applicableUsers: [],
    applicableEmails: [],
    isActive: true,
  },
  prepareDoc: (doc) => {
    if (doc.code) doc.code = String(doc.code).trim().toUpperCase();
  },
  validateDoc: (doc) => {
    if (doc.discountType === 'percentage' && (doc.discountValue <= 0 || doc.discountValue > 100)) {
      throw new Error('Percentage discount cannot exceed 100');
    }
    if (doc.validFrom && doc.validUntil && new Date(doc.validUntil) <= new Date(doc.validFrom)) {
      throw new Error('validUntil must be after validFrom');
    }
  },
  extractColumns: (doc) => ({
    code: doc.code,
    description: doc.description || null,
    discount_type: doc.discountType || 'percentage',
    discount_value: typeof doc.discountValue === 'number' ? doc.discountValue : null,
    min_order_paise:
      typeof doc.minOrderPaise === 'number'
        ? doc.minOrderPaise
        : typeof doc.minPurchasePaise === 'number'
        ? doc.minPurchasePaise
        : 0,
    usage_limit: typeof doc.usageLimit === 'number' ? doc.usageLimit : null,
    used_count: Number(doc.usedCount ?? doc.usageCount ?? 0),
    valid_from: doc.validFrom ? new Date(doc.validFrom) : null,
    valid_until: doc.validUntil ? new Date(doc.validUntil) : null,
    is_active: doc.isActive === false ? 0 : 1,
  }),
});

export default Coupon;
