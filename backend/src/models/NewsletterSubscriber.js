import { createMySqlModel } from './mysqlModel.js';

const NewsletterSubscriber = createMySqlModel({
  name: 'NewsletterSubscriber',
  tableName: 'newsletter_subscribers',
  defaults: {
    source: 'homepage',
    isSubscribed: true,
  },
  prepareDoc: (doc) => {
    if (doc.email) doc.email = String(doc.email).trim().toLowerCase();
  },
  extractColumns: (doc) => ({
    email: doc.email,
    source: doc.source || 'footer',
    is_subscribed: doc.isSubscribed === false ? 0 : 1,
  }),
});

export default NewsletterSubscriber;
