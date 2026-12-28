import { createMySqlModel } from './mysqlModel.js';

const AuditLog = createMySqlModel({
  name: 'AuditLog',
  tableName: 'audit_logs',
  refs: { actor: 'User' },
  extractColumns: (doc) => ({
    entity_type: doc.entityType || 'System',
    entity_id: String(doc.entityId || ''),
  }),
});

export default AuditLog;
