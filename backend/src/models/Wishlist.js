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
  }),
});

export default Wishlist;
