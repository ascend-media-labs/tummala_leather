import { createMySqlModel } from './mysqlModel.js';

const AuditLog = createMySqlModel({
  name: 'AuditLog',
  tableName: 'audit_logs',
  refs: { actor: 'User' },
  extractColumns: (doc) => ({
    entity_type: doc.entityType || 'System',
    entity_id: String(doc.entityId || ''),
    action: doc.action || null,
    actor_email: doc.actorEmail || null,
  }),
});

export default AuditLog;
