import { createMySqlModel } from './mysqlModel.js';

const WebhookEvent = createMySqlModel({
  name: 'WebhookEvent',
  tableName: 'webhook_events',
  defaults: {
    status: 'received',
  },
  extractColumns: (doc) => ({
    provider: doc.provider,
    event_id: doc.eventId,
  }),
});

export default WebhookEvent;
