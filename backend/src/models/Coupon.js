import { createMySqlModel } from './mysqlModel.js';

const Coupon = createMySqlModel({
  name: 'Coupon',
  tableName: 'coupons',
  defaults: {
    discountType: 'percentage',
    minPurchasePaise: 0,
    usageCount: 0,
    perUserLimit: 1,
    eligibleProducts: [],
    eligibleCategories: [],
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
    is_active: doc.isActive === false ? 0 : 1,
  }),
});

export default Coupon;
