import mongoose from 'mongoose';
import { PRODUCT_STATUSES, SALES_CHANNELS } from '../constants/enums.js';

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true },
    alt: { type: String, trim: true },
    isPrimary: { type: Boolean, default: false },
  },
  { _id: false }
);

const dimensionsSchema = new mongoose.Schema(
  {
    length: { type: Number, min: 0, default: 0 },
    width: { type: Number, min: 0, default: 0 },
    height: { type: Number, min: 0, default: 0 },
  },
  { _id: false }
);

const integerPaiseField = (label) => ({
  type: Number,
  required: [true, `${label} is required`],
  min: [0, `${label} cannot be negative`],
  validate: {
    validator: Number.isInteger,
    message: `${label} must be an integer in paise`,
  },
});

const variantSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      required: [true, 'Variant SKU is required'],
      trim: true,
      uppercase: true,
    },
    color: {
      type: String,
      required: [true, 'Variant color is required'],
      trim: true,
    },
    colorHex: {
      type: String,
      trim: true,
      match: [/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, 'Invalid hex color code'],
    },
    size: {
      type: String,
      required: [true, 'Variant size is required'],
      trim: true,
    },
    finish: {
      type: String,
      trim: true,
    },
    regularPricePaise: integerPaiseField('Regular price'),
    sellingPricePaise: integerPaiseField('Selling price'),
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
      validate: { validator: Number.isInteger, message: 'Stock must be an integer' },
    },
    reservedStock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
      validate: { validator: Number.isInteger, message: 'Reserved stock must be an integer' },
    },
    lowStockThreshold: {
      type: Number,
      min: 0,
      default: 5,
      validate: { validator: Number.isInteger, message: 'Low stock threshold must be an integer' },
    },
    weightGrams: {
      type: Number,
      min: 0,
      default: 0,
      validate: { validator: Number.isInteger, message: 'Weight must be an integer in grams' },
    },
    dimensionsCm: {
      type: dimensionsSchema,
      default: () => ({}),
    },
    images: [imageSchema],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: [true, 'Product slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    subcategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    leatherMaterial: {
      type: String,
      required: [true, 'Leather material is required'],
      trim: true,
    },
    careInstructions: {
      type: String,
      trim: true,
    },
    images: [imageSchema],
    variants: {
      type: [variantSchema],
      validate: [(arr) => arr.length > 0, 'Product must have at least one variant'],
    },
    weightGrams: {
      type: Number,
      min: 0,
      default: 0,
      validate: { validator: Number.isInteger, message: 'Weight must be an integer in grams' },
    },
    dimensionsCm: {
      type: dimensionsSchema,
      default: () => ({}),
    },
    sizeChart: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SizeChart',
      default: null,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isBestseller: {
      type: Boolean,
      default: false,
      index: true,
    },
    isReturnable: {
      type: Boolean,
      default: true,
    },
    returnWindowDays: {
      type: Number,
      min: 0,
      default: null,
    },
    status: {
      type: String,
      enum: PRODUCT_STATUSES,
      default: 'draft',
      index: true,
    },
    salesChannels: {
      type: [String],
      enum: SALES_CHANNELS,
      default: ['website'],
    },
    ratingsAverage: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    ratingsCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    seo: {
      metaTitle: { type: String, trim: true, maxlength: 160 },
      metaDescription: { type: String, trim: true, maxlength: 320 },
      keywords: [{ type: String, trim: true }],
      ogImage: { type: String, trim: true },
    },
  },
  { timestamps: true }
);

productSchema.index({ 'variants.sku': 1 }, { unique: true });
productSchema.index({ name: 'text', description: 'text', leatherMaterial: 'text' });

productSchema.pre('validate', function validateVariants(next) {
  const skus = new Set();
  for (const variant of this.variants || []) {
    if (variant.sellingPricePaise > variant.regularPricePaise) {
      return next(
        new Error(
          `Selling price (${variant.sellingPricePaise}) cannot exceed regular price (${variant.regularPricePaise}) for SKU ${variant.sku}`
        )
      );
    }
    if (variant.reservedStock > variant.stock) {
      return next(
        new Error(
          `Reserved stock (${variant.reservedStock}) cannot exceed stock (${variant.stock}) for SKU ${variant.sku}`
        )
      );
    }
    if (skus.has(variant.sku)) {
      return next(new Error(`Duplicate variant SKU within product: ${variant.sku}`));
    }
    skus.add(variant.sku);
  }
  return next();
});

const Product = mongoose.model('Product', productSchema);
export default Product;
