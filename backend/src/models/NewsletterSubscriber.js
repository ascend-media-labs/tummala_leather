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
  }),
});

export default NewsletterSubscriber;
