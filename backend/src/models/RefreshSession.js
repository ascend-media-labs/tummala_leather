import { createMySqlModel } from './mysqlModel.js';

const RefreshSession = createMySqlModel({
  name: 'RefreshSession',
  tableName: 'refresh_sessions',
  refs: { user: 'User' },
  defaults: {
    revokedAt: null,
  },
  extractColumns: (doc) => ({
    user_id: String(doc.user),
    token_hash: doc.tokenHash,
    revoked_at: doc.revokedAt ? new Date(doc.revokedAt) : null,
    expires_at: new Date(doc.expiresAt),
  }),
});

export default RefreshSession;
