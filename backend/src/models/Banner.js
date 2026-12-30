import { createMySqlModel } from './mysqlModel.js';

const Banner = createMySqlModel({
  name: 'Banner',
  tableName: 'banners',
  defaults: {
    placement: 'hero',
    sortOrder: 0,
    isActive: true,
  },
  extractColumns: (doc) => ({
    placement: doc.placement || 'hero',
    title: doc.title || null,
    subtitle: doc.subtitle || null,
    image_url: doc.imageUrl || null,
    link_url: doc.linkUrl || null,
    sort_order: Number(doc.sortOrder || 0),
    is_active: doc.isActive === false ? 0 : 1,
  }),
});

export default Banner;
