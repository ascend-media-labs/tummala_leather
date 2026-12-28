import { createMySqlModel } from './mysqlModel.js';

const Category = createMySqlModel({
  name: 'Category',
  tableName: 'categories',
  refs: { parentCategory: 'Category' },
  defaults: {
    sortOrder: 0,
    isActive: true,
  },
  prepareDoc: (doc) => {
    if (doc.slug) doc.slug = String(doc.slug).trim().toLowerCase();
    if (doc.name) doc.name = String(doc.name).trim();
  },
  extractColumns: (doc) => ({
    slug: doc.slug,
    is_active: doc.isActive === false ? 0 : 1,
    sort_order: Number(doc.sortOrder || 0),
  }),
});

export default Category;
