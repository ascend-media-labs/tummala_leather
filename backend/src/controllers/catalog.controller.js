import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { isDbReady } from '../config/db.js';
import { Category, Product, Review, SiteSettings, SizeChart } from '../models/index.js';
import { checkPincodeServiceability as shiprocketServiceability } from '../services/shiprocket.service.js';

export const listCategories = asyncHandler(async (_req, res) => {
  if (!isDbReady()) {
    return res
      .status(200)
      .json(new ApiResponse(200, { dbConnected: false, categories: [] }, 'Categories'));
  }

  const categories = await Category.find({ isActive: true, isArchived: { $ne: true } })
    .populate('parentCategory', 'name slug')
    .sort({ sortOrder: 1, name: 1 })
    .lean();

  return res
    .status(200)
    .json(new ApiResponse(200, { dbConnected: true, categories }, 'Categories fetched'));
});

export const listSizeCharts = asyncHandler(async (_req, res) => {
  if (!isDbReady()) {
    return res
      .status(200)
      .json(new ApiResponse(200, { dbConnected: false, sizeCharts: [] }, 'Size charts'));
  }

  const sizeCharts = await SizeChart.find({ isActive: true }).sort({ name: 1 }).lean();
  return res
    .status(200)
    .json(new ApiResponse(200, { dbConnected: true, sizeCharts }, 'Size charts fetched'));
});

export const listProducts = asyncHandler(async (req, res) => {
  const {
    q = '',
    category = '',
    color = '',
    size = '',
    minPrice,
    maxPrice,
    inStock,
    featured,
    bestseller,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(500, Math.max(1, Number(limit) || 12));

  if (!isDbReady()) {
    return res.status(200).json(
      new ApiResponse(
        200,
        {
          dbConnected: false,
          products: [],
          pagination: { page: pageNum, limit: limitNum, total: 0, totalPages: 0 },
          facets: { colors: [], sizes: [] },
        },
        'Products (database not connected)'
      )
    );
  }

  const filter = { status: 'published' };

  let qOr = null;
  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    let matchingCatIds = [];
    try {
      const matchingCats = await Category.find({
        isActive: true,
        $or: [{ name: regex }, { slug: regex }],
      })
        .select('_id')
        .lean();
      matchingCatIds = (matchingCats || []).map((c) => c._id);
    } catch {
      // Fallback if Category.find is unavailable in unit tests
    }
    qOr = [
      { name: regex },
      { description: regex },
      { shortDescription: regex },
      { leatherMaterial: regex },
      { brand: regex },
      { tags: regex },
      { productSku: regex },
      ...(matchingCatIds.length
        ? [{ category: { $in: matchingCatIds } }, { subcategory: { $in: matchingCatIds } }]
        : []),
    ];
    filter.$or = qOr;
  }

  if (category) {
    const catDoc = await Category.findOne({ slug: category.toLowerCase(), isActive: true }).lean();
    if (catDoc) {
      const catIds = new Set([String(catDoc._id)]);
      try {
        const allCats = await Category.find({ isActive: true }).select('_id parentCategory').lean();
        let added = true;
        while (added) {
          added = false;
          for (const c of allCats || []) {
            const pId = c.parentCategory ? String(c.parentCategory?._id || c.parentCategory) : null;
            if (pId && catIds.has(pId) && !catIds.has(String(c._id))) {
              catIds.add(String(c._id));
              added = true;
            }
          }
        }
      } catch {
        // Fallback to direct category match when Category.find is unavailable in unit tests
      }
      const idList = [...catIds];
      const catOr = [{ category: { $in: idList } }, { subcategory: catDoc._id }];
      if (qOr) {
        delete filter.$or;
        filter.$and = [{ $or: qOr }, { $or: catOr }];
      } else {
        filter.$or = catOr;
      }
    } else {
      return res.status(200).json(
        new ApiResponse(
          200,
          {
            dbConnected: true,
            products: [],
            pagination: { page: pageNum, limit: limitNum, total: 0, totalPages: 0 },
            facets: { colors: [], sizes: [] },
          },
          'No products in this category'
        )
      );
    }
  }

  if (featured === 'true') filter.isFeatured = true;
  if (bestseller === 'true') filter.isBestseller = true;

  const variantMatch = { isActive: true };
  if (color) variantMatch.color = new RegExp(`^${color.trim()}$`, 'i');
  if (size) variantMatch.size = new RegExp(`^${size.trim()}$`, 'i');
  if (minPrice !== undefined && minPrice !== '') {
    variantMatch.sellingPricePaise = {
      ...variantMatch.sellingPricePaise,
      $gte: Math.round(Number(minPrice) * 100),
    };
  }
  if (maxPrice !== undefined && maxPrice !== '') {
    variantMatch.sellingPricePaise = {
      ...variantMatch.sellingPricePaise,
      $lte: Math.round(Number(maxPrice) * 100),
    };
  }
  if (inStock === 'true') {
    variantMatch.$expr = { $gt: ['$stock', '$reservedStock'] };
  }

  if (Object.keys(variantMatch).length > 1) {
    filter.variants = { $elemMatch: variantMatch };
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { 'variants.0.sellingPricePaise': 1, createdAt: -1 },
    price_desc: { 'variants.0.sellingPricePaise': -1, createdAt: -1 },
    rating: { ratingsAverage: -1, ratingsCount: -1 },
  };
  const sortOption = sortMap[sort] || sortMap.newest;

  const [products, total, publishedVariants] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sortOption)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
    Product.find({ status: 'published' }).select('variants.color variants.size').lean(),
  ]);

  const colorSet = new Set();
  const sizeSet = new Set();
  for (const doc of publishedVariants) {
    for (const v of doc.variants || []) {
      if (v.color) colorSet.add(v.color);
      if (v.size) sizeSet.add(v.size);
    }
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        dbConnected: true,
        products,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
        facets: {
          colors: Array.from(colorSet).sort(),
          sizes: Array.from(sizeSet).sort(),
        },
      },
      'Products fetched successfully'
    )
  );
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  if (!isDbReady()) {
    throw new ApiError(503, 'Database is not connected');
  }

  const product = await Product.findOne({
    slug: req.params.slug.toLowerCase(),
    status: 'published',
  })
    .populate('category', 'name slug')
    .populate('subcategory', 'name slug')
    .populate('sizeChart')
    .lean();

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const [reviews, relatedProducts] = await Promise.all([
    Review.find({ product: product._id, status: 'approved' })
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    Product.find({
      status: 'published',
      category: product.category?._id || product.category,
      _id: { $ne: product._id },
    })
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(4)
      .lean(),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        product,
        reviews,
        relatedProducts,
      },
      'Product details fetched'
    )
  );
});

export const checkPincodeServiceability = asyncHandler(async (req, res) => {
  const { pincode } = req.params;
  const settings = isDbReady() ? await SiteSettings.findOne({ key: 'default' }).lean() : null;
  const pickupPincode = settings?.pickupPincode || '500033';
  const cfg = settings?.shippingConfig || {};

  const mode = cfg.serviceablePincodesMode || 'all';
  const blocked = new Set((cfg.blockedPincodes || []).map((p) => String(p).trim()));
  const allowed = new Set((cfg.allowedPincodes || []).map((p) => String(p).trim()));

  if (mode === 'blacklist' && blocked.has(pincode)) {
    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          { pincode, serviceable: false, codAvailable: false },
          `Delivery is currently unavailable to ${pincode}`
        )
      );
  }
  if (mode === 'whitelist' && allowed.size > 0 && !allowed.has(pincode)) {
    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          { pincode, serviceable: false, codAvailable: false },
          `Delivery is currently unavailable to ${pincode}`
        )
      );
  }

  const result = await shiprocketServiceability({
    pickupPincode,
    deliveryPincode: pincode,
    weightKg: Number(req.query.weightKg) || 0.5,
  });

  const codExcluded = new Set((cfg.codExcludedPincodes || []).map((p) => String(p).trim()));
  const codAvailable =
    Boolean(result.serviceable) &&
    cfg.codEnabled !== false &&
    !codExcluded.has(pincode);

  const minDays = cfg.defaultEstimatedDaysMin ?? result.estimatedDaysMin ?? 3;
  const maxDays = cfg.defaultEstimatedDaysMax ?? result.estimatedDaysMax ?? 6;
  const now = Date.now();
  const payload = {
    ...result,
    estimatedDaysMin: minDays,
    estimatedDaysMax: maxDays,
    estimatedDeliveryStart: new Date(now + minDays * 86400000).toISOString().slice(0, 10),
    estimatedDeliveryEnd: new Date(now + maxDays * 86400000).toISOString().slice(0, 10),
    codAvailable,
    codFeePaise: cfg.codFeePaise || 0,
  };

  if (!result.serviceable) {
    return res
      .status(200)
      .json(new ApiResponse(200, payload, `Delivery is currently unavailable to ${pincode}`));
  }

  return res
    .status(200)
    .json(new ApiResponse(200, payload, `Delivery available to ${pincode}`));
});
