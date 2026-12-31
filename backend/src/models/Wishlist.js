import { createMySqlModel } from './mysqlModel.js';

const Wishlist = createMySqlModel({
  name: 'Wishlist',
  tableName: 'wishlists',
  refs: { user: 'User', 'items.product': 'Product' },
  defaults: {
    items: [],
  },
  extractColumns: (doc) => ({
    user_id: String(doc.user),
    user_name: doc.userName || null,
    user_email: doc.userEmail || null,
    item_count: Array.isArray(doc.items) ? doc.items.length : 0,
    product_skus: Array.isArray(doc.items)
      ? doc.items
          .map((i) => i.variantSku || String(i.product))
          .filter(Boolean)
          .join(', ')
      : '',
  }),
});

export default Wishlist;
