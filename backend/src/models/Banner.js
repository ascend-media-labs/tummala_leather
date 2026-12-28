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
    is_active: doc.isActive === false ? 0 : 1,
  }),
});

export default Banner;
