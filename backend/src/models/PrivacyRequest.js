import { createMySqlModel } from './mysqlModel.js';

const PrivacyRequest = createMySqlModel({
  name: 'PrivacyRequest',
  tableName: 'privacy_requests',
  refs: { user: 'User', resolvedBy: 'User' },
  defaults: {
    status: 'pending',
  },
  prepareDoc: (doc) => {
    if (doc.email) doc.email = String(doc.email).trim().toLowerCase();
  },
  extractColumns: (doc) => ({
    user_id: doc.user ? String(doc.user?._id || doc.user) : null,
    email: doc.email,
    request_type: doc.requestType || null,
    notes: doc.notes || null,
    status: doc.status || 'pending',
  }),
});

export default PrivacyRequest;
