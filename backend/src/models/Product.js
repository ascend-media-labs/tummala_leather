import { createMySqlModel } from './mysqlModel.js';

const Product = createMySqlModel({
  name: 'Product',
  tableName: 'products',
  refs: { category: 'Category', sizeChart: 'SizeChart' },
  defaults: {
    images: [],
    variants: [],
    status: 'draft',
    isFeatured: false,
    isBestseller: false,
    isReturnable: true,
    returnWindowDays: 7,
    taxRateBps: 1800,
    ratingsAverage: 0,
    ratingsCount: 0,
  },
  prepareDoc: (doc) => {
    if (doc.slug) doc.slug = String(doc.slug).trim().toLowerCase();
    if (Array.isArray(doc.variants)) {
      doc.variants = doc.variants.map((v) => ({
        isActive: true,
        reservedStock: 0,
        lowStockThreshold: 5,
        ...v,
        sku: v.sku ? String(v.sku).trim().toUpperCase() : v.sku,
      }));
    }
  },
  validateDoc: (doc) => {
    if (!Array.isArray(doc.variants) || doc.variants.length === 0) {
      throw new Error('Product must have at least one variant');
    }
    const seenSkus = new Set();
    for (const v of doc.variants) {
      if (v.sku) {
        if (seenSkus.has(v.sku)) {
          throw new Error(`Duplicate variant SKU: ${v.sku}`);
        }
        seenSkus.add(v.sku);
      }
      if (!Number.isInteger(v.regularPricePaise) || !Number.isInteger(v.sellingPricePaise)) {
        throw new Error('Variant prices must be an integer in paise');
      }
      if (v.sellingPricePaise > v.regularPricePaise) {
        throw new Error('Selling price cannot exceed regular price');
      }
      if (!Number.isInteger(v.stock) || v.stock < 0) {
        throw new Error('Variant stock must be a non-negative integer');
      }
    }
  },
  extractColumns: (doc) => ({
    slug: doc.slug,
    category_id: doc.category ? String(doc.category?._id || doc.category) : null,
    status: doc.status || 'draft',
    is_featured: doc.isFeatured ? 1 : 0,
    is_bestseller: doc.isBestseller ? 1 : 0,
  }),
});

export default Product;
