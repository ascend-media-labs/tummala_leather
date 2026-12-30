import { createMySqlModel } from './mysqlModel.js';

const Review = createMySqlModel({
  name: 'Review',
  tableName: 'reviews',
  refs: { product: 'Product', user: 'User', order: 'Order' },
  defaults: {
    images: [],
    isVerifiedPurchase: false,
    status: 'pending',
  },
  extractColumns: (doc) => ({
    product_id: String(doc.product?._id || doc.product),
    user_id: String(doc.user?._id || doc.user),
    rating: typeof doc.rating === 'number' ? doc.rating : null,
    title: doc.title || null,
    comment: doc.comment || null,
    status: doc.status || 'pending',
  }),
});

export default Review;
