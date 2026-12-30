import { createMySqlModel } from './mysqlModel.js';

const Category = createMySqlModel({
  name: 'Category',
  tableName: 'categories',
  refs: { parentCategory: 'Category' },
  defaults: {
    sortOrder: 0,
    isActive: true,
    isFeatured: false,
    isArchived: false,
    icon: '',
    bannerUrl: '',
    seo: { title: '', description: '', canonicalUrl: '' },
  },
  prepareDoc: (doc) => {
    if (doc.slug) doc.slug = String(doc.slug).trim().toLowerCase();
    if (doc.name) doc.name = String(doc.name).trim();
  },
  extractColumns: (doc) => ({
    name: doc.name || null,
    slug: doc.slug,
    description: doc.description || null,
    image_url: doc.image?.url || doc.imageUrl || null,
    is_active: doc.isActive === false ? 0 : 1,
    sort_order: Number(doc.sortOrder || 0),
  }),
});

export default Category;
