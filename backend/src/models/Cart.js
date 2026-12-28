import { createMySqlModel } from './mysqlModel.js';

const Cart = createMySqlModel({
  name: 'Cart',
  tableName: 'carts',
  refs: { user: 'User', 'items.product': 'Product' },
  defaults: {
    items: [],
    appliedCouponCode: null,
  },
  extractColumns: (doc) => ({
    user_id: doc.user ? String(doc.user) : null,
    guest_session_id: doc.guestSessionId || null,
  }),
});

export default Cart;
