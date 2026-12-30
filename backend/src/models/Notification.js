import { createMySqlModel } from './mysqlModel.js';

const Notification = createMySqlModel({
  name: 'Notification',
  tableName: 'notifications',
  refs: { user: 'User' },
  defaults: {
    audience: 'customer',
    type: 'system',
    isRead: false,
  },
  extractColumns: (doc) => ({
    user_id: doc.user ? String(doc.user?._id || doc.user) : null,
    audience: doc.audience || 'customer',
    title: doc.title || null,
    message: doc.message || null,
    type: doc.type || null,
    is_read: doc.isRead ? 1 : 0,
  }),
});

export default Notification;
