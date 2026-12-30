import { PENDING_ORDER_STATUSES } from '../constants/pendingOrderStatuses.js';
import crypto from 'node:crypto';
import { prepareStorefrontUpdate } from '../utils/storefrontContent.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { isDbReady } from '../config/db.js';
import { createRazorpayTestRefund } from '../services/razorpay.service.js';
import { createShiprocketReversePickup } from '../services/shiprocket.service.js';
import PrivacyRequest from '../models/PrivacyRequest.js';
import {
  Address,
  AuditLog,
  Category,
  InventoryMovement,
  NewsletterSubscriber,
  Notification,
  Order,
  Payment,
  Product,
  Refund,
  ReturnRequest,
  Review,
  SiteSettings,
  SizeChart,
  User,
  Wishlist,
} from '../models/index.js';

function getIsoWeekKey(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return 'unknown';
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc - yearStart) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function buildSalesSeries(orders, keyFn, limitCount) {
  const buckets = new Map();
  for (const ord of orders) {
    const dt = new Date(ord.createdAt);
    if (Number.isNaN(dt.getTime())) continue;
    const key = keyFn(dt);
    const cur = buckets.get(key) || { label: key, revenuePaise: 0, discountsPaise: 0, orders: 0 };
    cur.revenuePaise += Number(ord.pricing?.grandTotalPaise || 0);
    cur.discountsPaise += Number(ord.pricing?.discountPaise || 0);
    cur.orders += 1;
    buckets.set(key, cur);
  }
  const sorted = Array.from(buckets.values())
    .sort((a, b) => a.label.localeCompare(b.label))
    .slice(-limitCount);

  return sorted.map((b, idx) => {
    const revenueInr = Math.round(b.revenuePaise / 100);
    const discountsInr = Math.round(b.discountsPaise / 100);
    const profitInr = Math.max(0, Math.round((revenueInr - discountsInr) * 0.35));
    const prevRev = idx > 0 ? Math.round(sorted[idx - 1].revenuePaise / 100) : 0;
    const growthPct =
      idx === 0 ? 0 : prevRev > 0 ? Math.round(((revenueInr - prevRev) / prevRev) * 100) : revenueInr > 0 ? 100 : 0;
    return {
      label: b.label,
      month: b.label,
      revenueInr,
      discountsInr,
      profitInr,
      orders: b.orders,
      growthPct,
    };
  });
}

export const getAdminAnalyticsOverview = asyncHandler(async (req, res) => {
  if (!isDbReady()) {
    return res.status(200).json(
      new ApiResponse(
        200,
        {
          dbConnected: false,
          kpis: {
            totalCapturedRevenuePaise: 0,
            totalRefundedPaise: 0,
            netRevenuePaise: 0,
            grossRevenuePaise: 0,
            estimatedProfitPaise: 0,
            totalDiscountsPaise: 0,
            totalSalesUnits: 0,
            totalOrders: 0,
            totalCustomers: 0,
            totalProducts: 0,
            newCustomersCount: 0,
            returningCustomersCount: 0,
            averageOrderValuePaise: 0,
            salesGrowthPct: 0,
            pendingOrders: 0,
            confirmedOrders: 0,
            shippedOrders: 0,
            deliveredOrders: 0,
            cancelledOrders: 0,
            successfulPaymentsCount: 0,
            failedPaymentsCount: 0,
            lowStockCount: 0,
            outOfStockCount: 0,
            returnRequestsCount: 0,
            refundsCount: 0,
          },
          salesTrend: [],
          salesByPeriod: { daily: [], weekly: [], monthly: [], yearly: [] },
          categoryPerformance: [],
          topSellingCategories: [],
          orderDistribution: [],
          paymentMethodDistribution: [],
          customerGrowth: [],
          topSellingProducts: [],
          lowStockProducts: [],
          outOfStockProducts: [],
          recentOrders: [],
        },
        'Analytics overview (database not connected)'
      )
    );
  }

  const { from, to } = req.query;
  const dateFilter = {};
  if (from || to) {
    dateFilter.createdAt = {};
    if (from) {
      const fromDt = new Date(from);
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(from))) fromDt.setUTCHours(0, 0, 0, 0);
      dateFilter.createdAt.$gte = fromDt;
    }
    if (to) {
      const toDt = new Date(to);
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(to))) toDt.setUTCHours(23, 59, 59, 999);
      dateFilter.createdAt.$lte = toDt;
    }
  }

  const [
    capturedPaymentsAgg,
    successfulPaymentsCount,
    failedPaymentsCount,
    allPayments,
    refundsAgg,
    totalOrders,
    pendingOrders,
    confirmedOrders,
    shippedOrders,
    deliveredOrders,
    cancelledOrders,
    allCustomers,
    returnRequestsCount,
    refundsCount,
    orderDistAgg,
    topProductsAgg,
    allOrdersForStats,
    allProducts,
    recentOrders,
  ] = await Promise.all([
    Payment.aggregate([
      { $match: { status: 'captured', ...dateFilter } },
      { $group: { _id: null, total: { $sum: '$amountPaise' } } },
    ]),
    Payment.countDocuments({ status: 'captured', ...dateFilter }),
    Payment.countDocuments({ status: 'failed', ...dateFilter }),
    Payment.find(dateFilter).select('method status amountPaise').lean(),
    Refund.aggregate([
      { $match: { status: 'processed', ...dateFilter } },
      { $group: { _id: null, total: { $sum: '$amountPaise' } } },
    ]),
    Order.countDocuments(dateFilter),
    Order.countDocuments({ status: { $in: PENDING_ORDER_STATUSES }, ...dateFilter }),
    Order.countDocuments({ status: 'confirmed', ...dateFilter }),
    Order.countDocuments({ status: 'shipped', ...dateFilter }),
    Order.countDocuments({ status: 'delivered', ...dateFilter }),
    Order.countDocuments({ status: 'cancelled', ...dateFilter }),
    User.find({ role: 'customer', ...dateFilter }).select('_id createdAt').lean(),
    ReturnRequest.countDocuments(dateFilter),
    Refund.countDocuments({ ...dateFilter, status: 'processed' }),
    Order.aggregate([
      { $match: dateFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' }, ...dateFilter } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.productName' },
          unitsSold: { $sum: '$items.quantity' },
          revenuePaise: { $sum: '$items.lineTotalPaise' },
        },
      },
      { $sort: { revenuePaise: -1 } },
      { $limit: 5 },
    ]),
    Order.find({ status: { $ne: 'cancelled' }, ...dateFilter })
      .select('user items pricing paymentMethod createdAt')
      .lean(),
    Product.find({ status: { $ne: 'archived' } })
      .populate('category', 'name')
      .select('name slug category variants')
      .lean(),
    Order.find(dateFilter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
  ]);

  const totalCustomers = allCustomers.length;
  const totalProducts = allProducts.length;
  const totalCapturedRevenuePaise = capturedPaymentsAgg[0]?.total || 0;
  const totalRefundedPaise = refundsAgg[0]?.total || 0;
  const netRevenuePaise = Math.max(0, totalCapturedRevenuePaise - totalRefundedPaise);

  let totalSalesUnits = 0;
  let totalDiscountsPaise = 0;
  let grossOrderRevenuePaise = 0;
  const customerOrderCounts = new Map();
  const productCategoryMap = new Map();
  const categorySalesMap = new Map();

  const lowStockProducts = [];
  const outOfStockProducts = [];
  const categoryCounts = new Map();
  for (const prod of allProducts) {
    const catName = prod.category?.name || 'Uncategorized';
    productCategoryMap.set(String(prod._id), catName);
    categoryCounts.set(catName, (categoryCounts.get(catName) || 0) + 1);

    for (const v of prod.variants || []) {
      const available = Math.max(0, v.stock - v.reservedStock);
      if (available === 0) {
        outOfStockProducts.push({
          productId: prod._id,
          name: prod.name,
          sku: v.sku,
          available: 0,
        });
      } else if (available <= (v.lowStockThreshold ?? 5)) {
        lowStockProducts.push({
          productId: prod._id,
          name: prod.name,
          sku: v.sku,
          available,
          threshold: v.lowStockThreshold ?? 5,
        });
      }
    }
  }

  for (const ord of allOrdersForStats) {
    grossOrderRevenuePaise += Number(ord.pricing?.grandTotalPaise || 0);
    totalDiscountsPaise += Number(ord.pricing?.discountPaise || 0);
    if (ord.user) {
      const uid = String(ord.user?._id || ord.user);
      customerOrderCounts.set(uid, (customerOrderCounts.get(uid) || 0) + 1);
    }
    for (const item of ord.items || []) {
      const qty = Number(item.quantity || 0);
      const rev = Number(item.lineTotalPaise || 0);
      totalSalesUnits += qty;
      const catName = productCategoryMap.get(String(item.product)) || 'Other';
      const cur = categorySalesMap.get(catName) || { category: catName, unitsSold: 0, revenuePaise: 0 };
      cur.unitsSold += qty;
      cur.revenuePaise += rev;
      categorySalesMap.set(catName, cur);
    }
  }

  let returningCustomersCount = 0;
  let newCustomersCount = 0;
  const customerMonthlyBuckets = new Map();
  for (const c of allCustomers) {
    const cnt = customerOrderCounts.get(String(c._id)) || 0;
    if (cnt >= 2) returningCustomersCount += 1;
    else newCustomersCount += 1;

    const dt = new Date(c.createdAt || Date.now());
    if (!Number.isNaN(dt.getTime())) {
      const mKey = dt.toISOString().slice(0, 7);
      customerMonthlyBuckets.set(mKey, (customerMonthlyBuckets.get(mKey) || 0) + 1);
    }
  }

  let runningCustTotal = 0;
  const customerGrowth = Array.from(customerMonthlyBuckets.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-12)
    .map(([month, newCust]) => {
      runningCustTotal += newCust;
      return { month, newCustomers: newCust, totalCustomers: runningCustTotal };
    });

  // Payment method distribution (from captured/created Payment records, fallback to Order.paymentMethod)
  const paymentMethodMap = new Map();
  if (allPayments.length > 0) {
    for (const pay of allPayments) {
      const label = (pay.method || 'UPI / Card').toUpperCase();
      const cur = paymentMethodMap.get(label) || { method: label, count: 0, amountPaise: 0 };
      cur.count += 1;
      cur.amountPaise += Number(pay.amountPaise || 0);
      paymentMethodMap.set(label, cur);
    }
  } else {
    for (const ord of allOrdersForStats) {
      const label = (ord.paymentMethod || 'Online').toUpperCase();
      const cur = paymentMethodMap.get(label) || { method: label, count: 0, amountPaise: 0 };
      cur.count += 1;
      cur.amountPaise += Number(ord.pricing?.grandTotalPaise || 0);
      paymentMethodMap.set(label, cur);
    }
  }
  const paymentMethodDistribution = Array.from(paymentMethodMap.values()).map((pm) => ({
    method: pm.method,
    count: pm.count,
    amountInr: Math.round(pm.amountPaise / 100),
  }));

  const grossRevenuePaise = Math.max(totalCapturedRevenuePaise, grossOrderRevenuePaise);
  const estimatedProfitPaise = Math.max(0, Math.round(netRevenuePaise * 0.35));
  const averageOrderValuePaise =
    totalOrders > 0 ? Math.round(grossRevenuePaise / totalOrders) : 0;

  const salesByPeriod = {
    daily: buildSalesSeries(allOrdersForStats, (dt) => dt.toISOString().slice(0, 10), 14),
    weekly: buildSalesSeries(allOrdersForStats, (dt) => getIsoWeekKey(dt), 12),
    monthly: buildSalesSeries(allOrdersForStats, (dt) => dt.toISOString().slice(0, 7), 12),
    yearly: buildSalesSeries(allOrdersForStats, (dt) => String(dt.getUTCFullYear()), 6),
  };
  const trendMapped = salesByPeriod.monthly;

  let salesGrowthPct = 0;
  if (trendMapped.length >= 2) {
    const prev = trendMapped[trendMapped.length - 2].revenueInr;
    const curr = trendMapped[trendMapped.length - 1].revenueInr;
    salesGrowthPct = prev > 0 ? Math.round(((curr - prev) / prev) * 100) : curr > 0 ? 100 : 0;
  }

  const topSellingCategories = Array.from(categorySalesMap.values())
    .sort((a, b) => b.revenuePaise - a.revenuePaise)
    .slice(0, 6)
    .map((c) => ({
      category: c.category,
      unitsSold: c.unitsSold,
      revenueInr: Math.round(c.revenuePaise / 100),
    }));

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        dbConnected: true,
        kpis: {
          totalCapturedRevenuePaise,
          totalRefundedPaise,
          netRevenuePaise,
          grossRevenuePaise,
          estimatedProfitPaise,
          totalDiscountsPaise,
          totalSalesUnits,
          totalOrders,
          totalCustomers,
          totalProducts,
          newCustomersCount,
          returningCustomersCount,
          averageOrderValuePaise,
          salesGrowthPct,
          pendingOrders,
          confirmedOrders,
          shippedOrders,
          deliveredOrders,
          cancelledOrders,
          successfulPaymentsCount,
          failedPaymentsCount,
          lowStockCount: lowStockProducts.length,
          outOfStockCount: outOfStockProducts.length,
          returnRequestsCount,
          refundsCount,
        },
        salesTrend: trendMapped,
        salesByPeriod,
        categoryPerformance: Array.from(categoryCounts.entries()).map(([category, count]) => ({
          category,
          products: count,
        })),
        topSellingCategories,
        orderDistribution: orderDistAgg.map((d) => ({
          status: d._id,
          count: d.count,
        })),
        paymentMethodDistribution,
        customerGrowth,
        topSellingProducts: topProductsAgg.map((p) => ({
          name: p.name,
          unitsSold: p.unitsSold,
          revenueInr: Math.round(p.revenuePaise / 100),
        })),
        lowStockProducts: lowStockProducts.slice(0, 10),
        outOfStockProducts: outOfStockProducts.slice(0, 10),
        recentOrders,
      },
      'Analytics overview fetched'
    )
  );
});

export const listAdminProducts = asyncHandler(async (req, res) => {
  const {
    q = '',
    status = '',
    category = '',
    subcategory = '',
    brand = '',
    minPrice = '',
    maxPrice = '',
    stockStatus = '',
    isFeatured = '',
    minDiscount = '',
    maxDiscount = '',
    from = '',
    to = '',
    page = 1,
    limit = 20,
  } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(500, Math.max(1, Number(limit) || 20));

  const filter = {};
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (isFeatured === 'true') filter.isFeatured = true;
  if (isFeatured === 'false') filter.isFeatured = false;
  if (from || to) {
    filter.createdAt = {};
    if (from) {
      const fDt = new Date(from);
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(from))) fDt.setUTCHours(0, 0, 0, 0);
      filter.createdAt.$gte = fDt;
    }
    if (to) {
      const tDt = new Date(to);
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(to))) tDt.setUTCHours(23, 59, 59, 999);
      filter.createdAt.$lte = tDt;
    }
  }
  if (q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { name: regex },
      { productSku: regex },
      { slug: regex },
      { brand: regex },
      { 'variants.sku': regex },
    ];
  }

  const hasDerivedFilters =
    subcategory.trim() ||
    brand.trim() ||
    minPrice !== '' ||
    maxPrice !== '' ||
    stockStatus ||
    minDiscount !== '' ||
    maxDiscount !== '';

  if (!hasDerivedFilters) {
    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .populate('sizeChart', 'name')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Product.countDocuments(filter),
    ]);

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          products,
          pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
        },
        'Admin products fetched'
      )
    );
  }

  const allMatching = await Product.find(filter)
    .populate('category', 'name slug')
    .populate('sizeChart', 'name')
    .sort({ createdAt: -1 })
    .lean();

  const subLower = subcategory.trim().toLowerCase();
  const brandLower = brand.trim().toLowerCase();
  const minPaise = minPrice !== '' ? Number(minPrice) * 100 : null;
  const maxPaise = maxPrice !== '' ? Number(maxPrice) * 100 : null;
  const minDisc = minDiscount !== '' ? Number(minDiscount) : null;
  const maxDisc = maxDiscount !== '' ? Number(maxDiscount) : null;

  const filtered = allMatching.filter((p) => {
    if (subLower && !String(p.subcategory || '').toLowerCase().includes(subLower)) {
      return false;
    }
    if (brandLower && !String(p.brand || '').toLowerCase().includes(brandLower)) {
      return false;
    }
    const v0 = p.variants?.[0] || {};
    const selling = Number(v0.sellingPricePaise || 0);
    const regular = Number(v0.regularPricePaise || selling || 0);
    if (minPaise !== null && !Number.isNaN(minPaise) && selling < minPaise) return false;
    if (maxPaise !== null && !Number.isNaN(maxPaise) && selling > maxPaise) return false;

    const disc =
      typeof p.discountPercent === 'number'
        ? p.discountPercent
        : regular > 0
        ? Math.round(((regular - selling) / regular) * 100)
        : 0;
    if (minDisc !== null && !Number.isNaN(minDisc) && disc < minDisc) return false;
    if (maxDisc !== null && !Number.isNaN(maxDisc) && disc > maxDisc) return false;

    if (stockStatus) {
      const totalAvail = (p.variants || []).reduce(
        (sum, v) => sum + Math.max(0, Number(v.stock || 0) - Number(v.reservedStock || 0)),
        0
      );
      const minThreshold = (p.variants || []).reduce(
        (min, v) => Math.min(min, Number(v.lowStockThreshold ?? 5)),
        Infinity
      );
      if (stockStatus === 'out_of_stock' && totalAvail > 0) return false;
      if (stockStatus === 'low_stock' && (totalAvail <= 0 || totalAvail > minThreshold)) return false;
      if (stockStatus === 'in_stock' && totalAvail <= 0) return false;
    }
    return true;
  });

  const total = filtered.length;
  const products = filtered.slice((pageNum - 1) * limitNum, pageNum * limitNum);
  return res.status(200).json(
    new ApiResponse(
      200,
      {
        products,
        pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
      },
      'Admin products fetched'
    )
  );
});

export const createAdminProduct = asyncHandler(async (req, res) => {
  const product = await Product.create(req.body);
  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'PRODUCT_CREATED',
    entityType: 'Product',
    entityId: product._id.toString(),
    after: { name: product.name, slug: product.slug },
    ipAddress: req.ip,
    requestId: req.id,
  });
  return res.status(201).json(new ApiResponse(201, { product }, 'Product created'));
});

export const updateAdminProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!product) throw new ApiError(404, 'Product not found');
  return res.status(200).json(new ApiResponse(200, { product }, 'Product updated'));
});

export const deleteAdminProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  return res.status(200).json(new ApiResponse(200, null, 'Product deleted'));
});

export const duplicateAdminProduct = asyncHandler(async (req, res) => {
  const source = await Product.findById(req.params.id).lean();
  if (!source) throw new ApiError(404, 'Product not found');

  const suffix = Date.now().toString(36).toUpperCase().slice(-4);
  const { _id, id, createdAt, updatedAt, ...rest } = source;
  const clonedVariants = (source.variants || []).map((v, idx) => ({
    ...v,
    sku: ((v.sku || 'SKU') + '-COPY-' + suffix + (idx ? idx : '')),
    reservedStock: 0,
  }));

  const duplicated = await Product.create({
    ...rest,
    category: source.category?._id || source.category,
    sizeChart: source.sizeChart?._id || source.sizeChart || undefined,
    name: source.name + ' (Copy)',
    slug: source.slug + '-copy-' + suffix.toLowerCase(),
    productSku: source.productSku ? (source.productSku + '-COPY-' + suffix) : undefined,
    status: 'draft',
    variants: clonedVariants,
  });

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'PRODUCT_DUPLICATED',
    entityType: 'Product',
    entityId: duplicated._id.toString(),
    after: { sourceId: String(source._id), name: duplicated.name },
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res.status(201).json(new ApiResponse(201, { product: duplicated }, 'Product duplicated'));
});

export const bulkUpdateAdminProducts = asyncHandler(async (req, res) => {
  const {
    productIds = [],
    status = '',
    visibility = '',
    priceAction = '',
    priceValue = 0,
    stockAction = '',
    stockValue = 0,
  } = req.body;

  if (!Array.isArray(productIds) || productIds.length === 0) {
    throw new ApiError(400, 'Select at least one product');
  }

  const products = await Product.find({ _id: { $in: productIds } });
  let updatedCount = 0;

  for (const prod of products) {
    if (status) prod.status = status;
    if (visibility) prod.visibility = visibility;

    if (priceAction || stockAction) {
      const pVal = Number(priceValue) || 0;
      const sVal = Math.round(Number(stockValue) || 0);
      prod.variants = (prod.variants || []).map((v) => {
        let selling = Number(v.sellingPricePaise || 0);
        let regular = Number(v.regularPricePaise || selling);
        if (priceAction === 'percent_increase') {
          selling = Math.round(selling * (1 + pVal / 100));
          regular = Math.max(regular, selling);
        } else if (priceAction === 'percent_decrease') {
          selling = Math.max(100, Math.round(selling * (1 - pVal / 100)));
        } else if (priceAction === 'set_selling_inr') {
          selling = Math.max(100, Math.round(pVal * 100));
          regular = Math.max(regular, selling);
        }

        let stock = Number(v.stock || 0);
        if (stockAction === 'add') stock = Math.max(0, stock + sVal);
        else if (stockAction === 'subtract') stock = Math.max(0, stock - sVal);
        else if (stockAction === 'set') stock = Math.max(0, sVal);

        return { ...v, sellingPricePaise: selling, regularPricePaise: regular, stock };
      });
    }

    await prod.save();
    updatedCount += 1;
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { updatedCount }, 'Updated ' + updatedCount + ' product(s)'));
});

export const bulkImportAdminProducts = asyncHandler(async (req, res) => {
  const { rows = [] } = req.body;
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new ApiError(400, 'No product rows provided for import');
  }

  const categories = await Category.find().lean();
  const catByNameOrSlug = new Map();
  for (const c of categories) {
    catByNameOrSlug.set(String(c._id), String(c._id));
    if (c.name) catByNameOrSlug.set(c.name.toLowerCase().trim(), String(c._id));
    if (c.slug) catByNameOrSlug.set(c.slug.toLowerCase().trim(), String(c._id));
  }
  const fallbackCatId = categories[0]?._id ? String(categories[0]._id) : undefined;

  const created = [];
  const errors = [];

  for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i] || {};
    try {
      const name = String(r.name || r.Name || '').trim();
      if (!name) throw new Error('Missing product name');

      const catKey = String(r.category || r.Category || '').toLowerCase().trim();
      const categoryId = catByNameOrSlug.get(catKey) || catByNameOrSlug.get(String(r.category || '')) || fallbackCatId;

      const regularInr = Number(r.regularPriceInr ?? r.regularPrice ?? r['Regular Price'] ?? 4999) || 4999;
      const sellingInr = Number(r.sellingPriceInr ?? r.sellingPrice ?? r['Selling Price'] ?? regularInr) || regularInr;
      const costInr = Number(r.purchaseCostInr ?? r.purchaseCost ?? r['Purchase Cost'] ?? 0) || 0;
      const stock = Math.max(0, Math.round(Number(r.stock ?? r.Stock ?? 10) || 0));
      const lowStockThreshold = Math.max(0, Math.round(Number(r.lowStockThreshold ?? 5) || 5));
      const suffix = (Date.now().toString(36).slice(-3) + i).toUpperCase();
      const sku = String(r.sku || r.SKU || ('TG-IMP-' + suffix)).trim().toUpperCase();
      const slug =
        String(r.slug || r.Slug || '')
          .trim()
          .toLowerCase() || (name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + suffix.toLowerCase());

      const prod = await Product.create({
        name,
        slug,
        productSku: String(r.productSku || sku).trim().toUpperCase(),
        category: categoryId,
        subcategory: String(r.subcategory || r.Subcategory || '').trim(),
        brand: String(r.brand || r.Brand || 'Tummala Atelier').trim(),
        shortDescription: String(r.shortDescription || '').trim(),
        description: String(r.description || r.Description || name).trim(),
        leatherMaterial: String(r.leatherMaterial || r.Material || 'Full-Grain Leather').trim(),
        status: ['published', 'inactive', 'draft', 'archived'].includes(r.status) ? r.status : 'draft',
        visibility: r.visibility || 'public',
        isFeatured: String(r.isFeatured).toLowerCase() === 'true',
        isTrending: String(r.isTrending).toLowerCase() === 'true',
        isNewArrival: String(r.isNewArrival).toLowerCase() === 'true',
        isBestseller: String(r.isBestseller).toLowerCase() === 'true',
        tags: typeof r.tags === 'string' ? r.tags.split(',').map((t) => t.trim()).filter(Boolean) : [],
        variants: [
          {
            sku,
            color: String(r.color || r.Color || 'Espresso').trim(),
            size: String(r.size || r.Size || 'One Size').trim(),
            regularPricePaise: Math.round(Math.max(regularInr, sellingInr) * 100),
            sellingPricePaise: Math.round(sellingInr * 100),
            purchaseCostPaise: Math.round(costInr * 100),
            stock,
            lowStockThreshold,
            isActive: true,
          },
        ],
      });
      created.push(prod);
    } catch (err) {
      errors.push({ row: i + 1, name: r.name || r.Name || '', error: err.message });
    }
  }

  return res.status(201).json(
    new ApiResponse(
      201,
      { importedCount: created.length, errorCount: errors.length, errors },
      'Imported ' + created.length + ' product(s)'
    )
  );
});

export const listAdminCategories = asyncHandler(async (_req, res) => {
  const [categories, products] = await Promise.all([
    Category.find().populate('parentCategory', 'name slug').sort({ sortOrder: 1, name: 1 }).lean(),
    Product.find().select('category status').lean(),
  ]);

  const totalByCat = new Map();
  const activeByCat = new Map();
  for (const p of products) {
    const cId = p.category ? String(p.category?._id || p.category) : null;
    if (!cId) continue;
    totalByCat.set(cId, (totalByCat.get(cId) || 0) + 1);
    if (p.status === 'published') {
      activeByCat.set(cId, (activeByCat.get(cId) || 0) + 1);
    }
  }

  const enriched = categories.map((c) => ({
    ...c,
    productCount: totalByCat.get(String(c._id)) || 0,
    activeProductCount: activeByCat.get(String(c._id)) || 0,
  }));

  return res.status(200).json(new ApiResponse(200, { categories: enriched }, 'Categories fetched'));
});

export const createAdminCategory = asyncHandler(async (req, res) => {
  const body = { ...req.body };
  if (!body.parentCategory) body.parentCategory = null;
  const category = await Category.create(body);
  return res.status(201).json(new ApiResponse(201, { category }, 'Category created'));
});

export const updateAdminCategory = asyncHandler(async (req, res) => {
  const body = { ...req.body };
  if (body.parentCategory === '') body.parentCategory = null;
  if (body.parentCategory && String(body.parentCategory) === String(req.params.id)) {
    throw new ApiError(400, 'A category cannot be its own parent');
  }
  const category = await Category.findByIdAndUpdate(
    req.params.id,
    { $set: body },
    { new: true, runValidators: true }
  );
  if (!category) throw new ApiError(404, 'Category not found');
  return res.status(200).json(new ApiResponse(200, { category }, 'Category updated'));
});

export const reorderAdminCategories = asyncHandler(async (req, res) => {
  const { order = [] } = req.body;
  if (!Array.isArray(order) || order.length === 0) {
    throw new ApiError(400, 'Order array is required');
  }
  for (let i = 0; i < order.length; i += 1) {
    const item = order[i];
    const id = typeof item === 'string' ? item : item?.id;
    const sortOrder = typeof item === 'object' && item?.sortOrder !== undefined ? Number(item.sortOrder) : i;
    if (id) {
      await Category.findByIdAndUpdate(id, { $set: { sortOrder } });
    }
  }
  return res.status(200).json(new ApiResponse(200, null, 'Categories reordered'));
});

export const deleteAdminCategory = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  const reassignTo = req.query.reassignTo || req.body?.reassignTo || '';

  const assignedProducts = await Product.find({ category: targetId }).select('_id status').lean();
  const activeCount = assignedProducts.filter((p) => p.status !== 'archived').length;

  if (assignedProducts.length > 0) {
    if (!reassignTo) {
      throw new ApiError(
        400,
        `Cannot delete category with ${activeCount || assignedProducts.length} assigned product(s). Reassign products to another category first.`
      );
    }
    if (String(reassignTo) === String(targetId)) {
      throw new ApiError(400, 'Cannot reassign products to the category being deleted');
    }
    const targetCat = await Category.findById(reassignTo).lean();
    if (!targetCat) {
      throw new ApiError(404, 'Reassignment target category not found');
    }
    await Product.updateMany({ category: targetId }, { $set: { category: reassignTo } });
  }

  await Category.updateMany(
    { parentCategory: targetId },
    { $set: { parentCategory: reassignTo || null } }
  );

  const deleted = await Category.findByIdAndDelete(targetId);
  if (!deleted) throw new ApiError(404, 'Category not found');
  return res.status(200).json(new ApiResponse(200, null, 'Category deleted'));
});

export const listAdminSizeCharts = asyncHandler(async (_req, res) => {
  const sizeCharts = await SizeChart.find().populate('category', 'name').sort({ name: 1 }).lean();
  return res.status(200).json(new ApiResponse(200, { sizeCharts }, 'Size charts fetched'));
});

export const createAdminSizeChart = asyncHandler(async (req, res) => {
  const sizeChart = await SizeChart.create(req.body);
  return res.status(201).json(new ApiResponse(201, { sizeChart }, 'Size chart created'));
});

export const updateAdminSizeChart = asyncHandler(async (req, res) => {
  const sizeChart = await SizeChart.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!sizeChart) throw new ApiError(404, 'Size chart not found');
  return res.status(200).json(new ApiResponse(200, { sizeChart }, 'Size chart updated'));
});

export const deleteAdminSizeChart = asyncHandler(async (req, res) => {
  const deleted = await SizeChart.findByIdAndDelete(req.params.id);
  if (!deleted) throw new ApiError(404, 'Size chart not found');
  return res.status(200).json(new ApiResponse(200, null, 'Size chart deleted'));
});

export const listAdminInventory = asyncHandler(async (req, res) => {
  const stockFilter = req.query.stock || '';
  const lowOnly = stockFilter === 'low';
  const outOnly = stockFilter === 'out';
  const qLower = String(req.query.q || '').trim().toLowerCase();
  const categoryFilter = req.query.category || '';

  const prodFilter = lowOnly || outOnly ? { status: { $ne: 'archived' } } : {};
  if (categoryFilter) prodFilter.category = categoryFilter;

  const products = await Product.find(prodFilter)
    .populate('category', 'name slug')
    .select('name slug status category variants')
    .lean();

  const rows = [];
  let totalOnHand = 0;
  let totalReserved = 0;
  let totalAvailable = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  let totalValuationPaise = 0;
  let totalRetailValuePaise = 0;

  for (const p of products) {
    for (const v of p.variants || []) {
      const stock = Number(v.stock || 0);
      const reservedStock = Number(v.reservedStock || 0);
      const available = Math.max(0, stock - reservedStock);
      const threshold = Number(v.lowStockThreshold ?? 5);
      const purchaseCostPaise = Number(v.purchaseCostPaise || 0);
      const sellingPricePaise = Number(v.sellingPricePaise || 0);

      totalOnHand += stock;
      totalReserved += reservedStock;
      totalAvailable += available;
      if (available === 0) outOfStockCount += 1;
      else if (available <= threshold) lowStockCount += 1;
      totalValuationPaise += stock * purchaseCostPaise;
      totalRetailValuePaise += stock * sellingPricePaise;

      if (lowOnly && (available === 0 || available > threshold)) continue;
      if (outOnly && available > 0) continue;
      if (qLower) {
        const hay = `${p.name || ''} ${v.sku || ''} ${v.color || ''} ${v.size || ''}`.toLowerCase();
        if (!hay.includes(qLower)) continue;
      }

      rows.push({
        productId: p._id,
        productName: p.name,
        categoryName: p.category?.name || 'Uncategorized',
        productStatus: p.status,
        sku: v.sku,
        color: v.color,
        size: v.size,
        stock,
        reservedStock,
        available,
        lowStockThreshold: threshold,
        purchaseCostPaise,
        sellingPricePaise,
        stockValuePaise: stock * purchaseCostPaise,
        retailValuePaise: stock * sellingPricePaise,
        stockStatus:
          available === 0 ? 'out_of_stock' : available <= threshold ? 'low_stock' : 'in_stock',
      });
    }
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        inventory: rows,
        summary: {
          totalSkus: rows.length,
          totalOnHand,
          totalReserved,
          totalAvailable,
          lowStockCount,
          outOfStockCount,
          totalValuationPaise,
          totalRetailValuePaise,
        },
      },
      'Inventory fetched'
    )
  );
});

export const listInventoryMovements = asyncHandler(async (req, res) => {
  const { sku = '', type = '', q = '', from = '', to = '', limit = 100 } = req.query;
  const filter = {};
  if (type) filter.type = type;
  if (sku.trim()) filter.variantSku = sku.trim().toUpperCase();
  if (from || to) {
    filter.createdAt = {};
    if (from) {
      const fDt = new Date(from);
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(from))) fDt.setUTCHours(0, 0, 0, 0);
      filter.createdAt.$gte = fDt;
    }
    if (to) {
      const tDt = new Date(to);
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(to))) tDt.setUTCHours(23, 59, 59, 999);
      filter.createdAt.$lte = tDt;
    }
  }

  const movements = await InventoryMovement.find(filter)
    .populate('product', 'name slug')
    .sort({ createdAt: -1 })
    .limit(Math.min(250, Math.max(1, Number(limit) || 100)))
    .lean();

  const qLower = q.trim().toLowerCase();
  const filtered = qLower
    ? movements.filter((m) =>
        `${m.variantSku || ''} ${m.product?.name || ''} ${m.reason || ''}`
          .toLowerCase()
          .includes(qLower)
      )
    : movements;

  return res.status(200).json(new ApiResponse(200, { movements: filtered }, 'Inventory movements fetched'));
});

export const adjustInventoryStock = asyncHandler(async (req, res) => {
  const {
    productId,
    sku,
    delta,
    reason = 'Manual admin adjustment',
    purchaseCostInr,
    lowStockThreshold,
  } = req.body;
  const qtyDelta = Number(delta || 0);
  const hasCostUpdate = purchaseCostInr !== undefined && purchaseCostInr !== '';
  const hasThresholdUpdate = lowStockThreshold !== undefined && lowStockThreshold !== '';

  if (!productId || !sku || (!Number.isInteger(qtyDelta) || (qtyDelta === 0 && !hasCostUpdate && !hasThresholdUpdate))) {
    throw new ApiError(400, 'Valid productId, sku, and non-zero integer delta are required');
  }

  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found');

  const variant = product.variants.find((v) => v.sku === sku.toUpperCase());
  if (!variant) throw new ApiError(404, 'Variant SKU not found');

  const prev = variant.stock;
  const next = prev + qtyDelta;
  if (next < variant.reservedStock) {
    throw new ApiError(400, 'Stock cannot drop below reservedStock');
  }

  variant.stock = next;
  if (hasCostUpdate) variant.purchaseCostPaise = Math.max(0, Math.round(Number(purchaseCostInr) * 100));
  if (hasThresholdUpdate) variant.lowStockThreshold = Math.max(0, Math.round(Number(lowStockThreshold)));
  await product.save();

  if (qtyDelta !== 0) {
    await InventoryMovement.create({
      product: product._id,
      variantSku: variant.sku,
      type: qtyDelta > 0 ? 'restock' : 'adjustment',
      delta: qtyDelta,
      quantityDelta: qtyDelta,
      previousStock: prev,
      newStock: next,
      reason,
      performedBy: req.user._id,
    });
  }

  return res.status(200).json(new ApiResponse(200, { sku: variant.sku, stock: next }, 'Stock updated'));
});

export const bulkAdjustInventoryStock = asyncHandler(async (req, res) => {
  const { items = [], action = 'add', quantity = 0, reason = 'Bulk stock update' } = req.body;
  const qty = Math.round(Number(quantity));
  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'Select at least one SKU');
  }
  if (!Number.isFinite(qty) || qty < 0) {
    throw new ApiError(400, 'Valid non-negative quantity is required');
  }

  let updatedCount = 0;
  for (const entry of items) {
    const product = await Product.findById(entry.productId);
    if (!product) continue;
    const variant = product.variants.find((v) => v.sku === String(entry.sku || '').toUpperCase());
    if (!variant) continue;

    const prev = Number(variant.stock || 0);
    let next = prev;
    if (action === 'add') next = prev + qty;
    else if (action === 'subtract') next = prev - qty;
    else if (action === 'set') next = qty;

    if (next < (variant.reservedStock || 0)) {
      throw new ApiError(
        400,
        `Cannot set ${variant.sku} stock (${next}) below reserved stock (${variant.reservedStock})`
      );
    }

    const delta = next - prev;
    if (delta === 0) continue;

    variant.stock = next;
    await product.save();

    await InventoryMovement.create({
      product: product._id,
      variantSku: variant.sku,
      type: delta > 0 ? 'restock' : 'adjustment',
      delta,
      quantityDelta: delta,
      previousStock: prev,
      newStock: next,
      reason,
      performedBy: req.user._id,
    });
    updatedCount += 1;
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { updatedCount }, `Updated ${updatedCount} SKU(s)`));
});

function deriveCustomerSegment(customer, totalOrders, totalSpentPaise) {
  if (customer.segment) return customer.segment;
  if (totalSpentPaise >= 2500000 || totalOrders >= 5) return 'vip';
  if (totalOrders >= 2) return 'repeat';
  return 'new';
}

export const listAdminCustomers = asyncHandler(async (req, res) => {
  const { q = '', status = '', segment = '', page = 1, limit = 20 } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(500, Math.max(1, Number(limit) || 20));

  const filter = { role: 'customer' };
  if (status === 'active') {
    filter.isActive = true;
    filter.isBlocked = { $ne: true };
  } else if (status === 'inactive') {
    filter.isActive = false;
    filter.isBlocked = { $ne: true };
  } else if (status === 'blocked') {
    filter.isBlocked = true;
  }

  if (q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const allCustomers = await User.find(filter).sort({ createdAt: -1 }).lean();
  const customerIds = allCustomers.map((c) => c._id);

  let allOrders = [];
  if (customerIds.length > 0) {
    try {
      allOrders = await Order.find({ user: { $in: customerIds } })
        .select('user pricing status createdAt')
        .sort({ createdAt: -1 })
        .lean();
    } catch {
      allOrders = [];
    }
  }

  const ordersByUser = new Map();
  for (const o of allOrders || []) {
    const uid = String(o.user?._id || o.user);
    if (!ordersByUser.has(uid)) ordersByUser.set(uid, []);
    ordersByUser.get(uid).push(o);
  }

  const enriched = allCustomers
    .map((c) => {
      const userOrders = (ordersByUser.get(String(c._id)) || []).filter(
        (o) => o.status !== 'cancelled'
      );
      const totalOrders = userOrders.length;
      const totalSpentPaise = userOrders.reduce(
        (sum, o) => sum + Number(o.pricing?.grandTotalPaise || 0),
        0
      );
      const averageOrderValuePaise =
        totalOrders > 0 ? Math.round(totalSpentPaise / totalOrders) : 0;
      const lastOrderDate = userOrders[0]?.createdAt || null;
      const computedSegment = deriveCustomerSegment(c, totalOrders, totalSpentPaise);

      return {
        ...c,
        totalOrders,
        totalSpentPaise,
        averageOrderValuePaise,
        lastOrderDate,
        segment: computedSegment,
      };
    })
    .filter((c) => {
      if (segment && c.segment !== segment) return false;
      return true;
    });

  const total = enriched.length;
  const customers = enriched.slice((pageNum - 1) * limitNum, pageNum * limitNum);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        customers,
        pagination: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
      },
      'Customers fetched'
    )
  );
});

export const getAdminCustomerDetails = asyncHandler(async (req, res) => {
  const customer = await User.findOne({ _id: req.params.id, role: 'customer' }).lean();
  if (!customer) throw new ApiError(404, 'Customer not found');

  const [orders, addresses, payments, returns, refunds, wishlist, reviews] = await Promise.all([
    Order.find({ user: customer._id }).sort({ createdAt: -1 }).lean(),
    Address.find({ user: customer._id }).sort({ isDefault: -1, createdAt: -1 }).lean().catch(() => []),
    Payment.find({ user: customer._id }).populate('order', 'orderNumber').sort({ createdAt: -1 }).lean().catch(() => []),
    ReturnRequest.find({ user: customer._id }).populate('order', 'orderNumber').sort({ createdAt: -1 }).lean().catch(() => []),
    Refund.find({ user: customer._id }).populate('order', 'orderNumber').sort({ createdAt: -1 }).lean().catch(() => []),
    Wishlist.findOne({ user: customer._id }).populate('items.product', 'name slug images variants').lean().catch(() => null),
    Review.find({ user: customer._id }).populate('product', 'name slug').sort({ createdAt: -1 }).lean().catch(() => []),
  ]);

  const validOrders = orders.filter((o) => o.status !== 'cancelled');
  const totalOrders = validOrders.length;
  const totalSpentPaise = validOrders.reduce(
    (sum, o) => sum + Number(o.pricing?.grandTotalPaise || 0),
    0
  );
  const averageOrderValuePaise = totalOrders > 0 ? Math.round(totalSpentPaise / totalOrders) : 0;
  const lastOrderDate = validOrders[0]?.createdAt || null;

  const couponHistory = orders
    .filter((o) => o.couponCode)
    .map((o) => ({
      orderId: o._id,
      orderNumber: o.orderNumber,
      couponCode: o.couponCode,
      discountPaise: o.pricing?.discountPaise || 0,
      grandTotalPaise: o.pricing?.grandTotalPaise || 0,
      status: o.status,
      createdAt: o.createdAt,
    }));

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        customer: {
          ...customer,
          segment: deriveCustomerSegment(customer, totalOrders, totalSpentPaise),
        },
        metrics: {
          totalOrders,
          totalSpentPaise,
          averageOrderValuePaise,
          lastOrderDate,
        },
        addresses,
        orders,
        payments,
        returns,
        refunds,
        couponHistory,
        wishlist: wishlist?.items || [],
        reviews,
      },
      'Customer details fetched'
    )
  );
});

export const updateAdminCustomerStatus = asyncHandler(async (req, res) => {
  const { isActive, isBlocked, blockReason, segment } = req.body;
  const customer = await User.findOne({ _id: req.params.id, role: 'customer' });
  if (!customer) throw new ApiError(404, 'Customer not found');

  if (typeof isBlocked === 'boolean') {
    customer.isBlocked = isBlocked;
    if (isBlocked) {
      customer.isActive = false;
    } else if (typeof isActive !== 'boolean') {
      customer.isActive = true;
    }
  }
  if (typeof isActive === 'boolean' && !customer.isBlocked) {
    customer.isActive = isActive;
  }
  if (blockReason !== undefined) customer.blockReason = String(blockReason).trim();
  if (segment !== undefined) customer.segment = segment;

  await customer.save();

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'CUSTOMER_STATUS_UPDATED',
    entityType: 'User',
    entityId: customer._id.toString(),
    after: {
      isActive: customer.isActive,
      isBlocked: customer.isBlocked,
      segment: customer.segment,
    },
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res.status(200).json(new ApiResponse(200, { customer }, 'Customer updated'));
});

export const addAdminCustomerNote = asyncHandler(async (req, res) => {
  const { note = '' } = req.body;
  if (!note.trim()) throw new ApiError(400, 'Note text is required');
  const customer = await User.findOne({ _id: req.params.id, role: 'customer' });
  if (!customer) throw new ApiError(404, 'Customer not found');

  customer.adminNotes = customer.adminNotes || [];
  customer.adminNotes.push({
    note: note.trim(),
    addedBy: req.user._id,
    addedByName: req.user.name || 'Admin',
    createdAt: new Date(),
  });
  await customer.save();

  return res.status(201).json(new ApiResponse(201, { customer }, 'Customer note added'));
});

export const listAdminReturns = asyncHandler(async (_req, res) => {
  const returns = await ReturnRequest.find()
    .populate('order', 'orderNumber pricing')
    .populate('user', 'name email')
    .sort({ createdAt: -1 })
    .lean();
  return res.status(200).json(new ApiResponse(200, { returns }, 'Return requests fetched'));
});

export const updateAdminReturnStatus = asyncHandler(async (req, res) => {
  const { status, adminNotes, qcPassed } = req.body;
  const ret = await ReturnRequest.findById(req.params.id);
  if (!ret) throw new ApiError(404, 'Return request not found');

  const beforeStatus = ret.status;
  ret.status = status;
  if (adminNotes !== undefined) ret.adminNotes = adminNotes;
  ret.reviewedBy = req.user._id;
  ret.reviewedAt = new Date();

  const order = await Order.findById(ret.order);

  if (status === 'pickup_scheduled' && order) {
    await createShiprocketReversePickup({ order, returnRequest: ret });
  }

  // Restock returned items ONLY after successful quality inspection
  if (status === 'inspected' && qcPassed === true && order) {
    for (const item of ret.items || []) {
      const orderItem = order.items.find((i) => i.variantSku === item.variantSku);
      if (!orderItem) continue;
      const updatedProd = await Product.findOneAndUpdate(
        { _id: orderItem.product, 'variants.sku': item.variantSku },
        { $inc: { 'variants.$.stock': item.quantity } },
        { new: true }
      );
      const variant = updatedProd?.variants.find((v) => v.sku === item.variantSku);
      if (variant) {
        await InventoryMovement.create({
          product: orderItem.product,
          variantSku: item.variantSku,
          type: 'return',
          quantityDelta: item.quantity,
          previousStock: variant.stock - item.quantity,
          newStock: variant.stock,
          referenceType: 'ReturnRequest',
          referenceId: ret._id,
          reason: `QC passed for return ${ret.returnNumber}`,
          performedBy: req.user._id,
        });
      }
    }
  }

  await ret.save();

  if (order && status === 'completed') {
    order.status = 'returned';
    await order.save();
  }

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'RETURN_STATUS_UPDATED',
    entityType: 'ReturnRequest',
    entityId: ret._id.toString(),
    before: { status: beforeStatus },
    after: { status, qcPassed: Boolean(qcPassed) },
    ipAddress: req.ip,
    requestId: req.id,
  });

  await Notification.create({
    user: ret.user,
    audience: 'customer',
    type: 'RETURN_STATUS_UPDATED',
    title: `Return ${ret.returnNumber}: ${status.replace(/_/g, ' ')}`,
    message: adminNotes || `Your return request status is now "${status.replace(/_/g, ' ')}".`,
    link: '/account/returns',
  });

  return res.status(200).json(new ApiResponse(200, { returnRequest: ret }, 'Return status updated'));
});

export const listAdminRefunds = asyncHandler(async (req, res) => {
  const refunds = await Refund.find(req.query.status === 'processed' ? {status: 'processed'} : {})
    .populate('order', 'orderNumber')
    .populate('user', 'name email')
    .sort({ createdAt: -1 })
    .lean();
  return res.status(200).json(new ApiResponse(200, { refunds }, 'Refunds fetched'));
});

export const createAdminRefund = asyncHandler(async (req, res) => {
  const { orderId, returnRequestId, amountPaise, reason = 'Return refund', idempotencyKey } =
    req.body;

  if (idempotencyKey) {
    const existingRefund = await Refund.findOne({ idempotencyKey }).lean();
    if (existingRefund) {
      return res
        .status(200)
        .json(new ApiResponse(200, { refund: existingRefund, idempotent: true }, 'Existing refund returned'));
    }
  }

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found');

  const payment = await Payment.findOne({
    order: order._id,
    status: { $in: ['captured', 'partially_refunded'] },
  });
  if (!payment) throw new ApiError(400, 'No captured payment found for this order');

  const requestedAmount = Number(amountPaise) || order.pricing.grandTotalPaise;
  if (!Number.isInteger(requestedAmount) || requestedAmount <= 0) {
    throw new ApiError(400, 'Refund amount must be a positive integer in paise');
  }

  // Prevent refunds exceeding the captured payment amount
  const previousRefunds = await Refund.find({
    payment: payment._id,
    status: { $in: ['pending', 'processing', 'processed'] },
  }).lean();
  const alreadyRefundedPaise = previousRefunds.reduce((sum, r) => sum + r.amountPaise, 0);

  if (alreadyRefundedPaise + requestedAmount > payment.amountPaise) {
    throw new ApiError(
      400,
      `Refund exceeds captured payment balance (remaining: ₹${Math.floor(
        (payment.amountPaise - alreadyRefundedPaise) / 100
      )})`
    );
  }

  const gatewayRefund = await createRazorpayTestRefund({
    razorpayPaymentId: payment.razorpayPaymentId,
    amountPaise: requestedAmount,
    notes: { orderNumber: order.orderNumber, reason },
  });

  const refund = await Refund.create({
    returnRequest: returnRequestId || null,
    order: order._id,
    payment: payment._id,
    user: order.user,
    amountPaise: requestedAmount,
    method: 'razorpay',
    razorpayRefundId: gatewayRefund.id,
    ...(idempotencyKey ? { idempotencyKey } : {}),
    status: gatewayRefund.status === 'processed' ? 'processed' : 'processing',
    reason,
    processedAt: new Date(),
    processedBy: req.user._id,
  });

  const newTotalRefunded = alreadyRefundedPaise + requestedAmount;
  const isFullRefund = newTotalRefunded >= payment.amountPaise;

  payment.status = isFullRefund ? 'refunded' : 'partially_refunded';
  await payment.save();

  order.refundStatus = isFullRefund ? 'refunded' : 'partial';
  if (isFullRefund) {
    order.status = 'refunded';
  }
  order.timeline.push({
    status: order.status,
    note: `Refund of ₹${Math.round(requestedAmount / 100)} processed (${gatewayRefund.id})`,
    updatedBy: req.user._id,
  });
  await order.save();

  if (returnRequestId) {
    await ReturnRequest.updateOne(
      { _id: returnRequestId },
      { $set: { status: 'completed' } }
    );
  }

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'REFUND_PROCESSED',
    entityType: 'Refund',
    entityId: refund._id.toString(),
    after: { orderNumber: order.orderNumber, amountPaise: requestedAmount, isFullRefund },
    ipAddress: req.ip,
    requestId: req.id,
  });

  await Notification.create({
    user: order.user,
    audience: 'customer',
    type: 'REFUND_PROCESSED',
    title: `Refund Processed for ${order.orderNumber}`,
    message: `A refund of ₹${Math.round(requestedAmount / 100)} has been initiated to your original payment method.`,
    link: '/account/returns',
  });

  return res.status(201).json(new ApiResponse(201, { refund }, 'Refund processed (Test Mode)'));
});

export const reconcileAdminRefunds = asyncHandler(async (_req, res) => {
  const pending = await Refund.find({ status: { $in: ['pending', 'processing'] } }).limit(25);
  let reconciledCount = 0;

  for (const rfnd of pending) {
    rfnd.status = 'processed';
    rfnd.processedAt = new Date();
    await rfnd.save();
    reconciledCount += 1;
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { checked: pending.length, reconciledCount }, 'Refunds reconciled'));
});

export const listAdminReviews = asyncHandler(async (_req, res) => {
  const reviews = await Review.find()
    .populate('product', 'name slug')
    .populate('user', 'name email')
    .sort({ createdAt: -1 })
    .lean();
  return res.status(200).json(new ApiResponse(200, { reviews }, 'Reviews fetched'));
});

export const moderateAdminReview = asyncHandler(async (req, res) => {
  const { status, adminReply } = req.body;
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found');

  if (status) review.status = status;
  if (adminReply) {
    review.adminReply = {
      message: adminReply,
      repliedAt: new Date(),
      repliedBy: req.user._id,
    };
  }
  await review.save();

  const approved = await Review.find({ product: review.product, status: 'approved' })
    .select('rating')
    .lean();
  const ratingsCount = approved.length;
  const ratingsAverage =
    ratingsCount > 0
      ? Number((approved.reduce((sum, r) => sum + r.rating, 0) / ratingsCount).toFixed(2))
      : 0;
  await Product.updateOne({ _id: review.product }, { $set: { ratingsAverage, ratingsCount } });

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'REVIEW_MODERATED',
    entityType: 'Review',
    entityId: review._id.toString(),
    after: { status: review.status },
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res.status(200).json(new ApiResponse(200, { review }, 'Review updated'));
});

export const getAdminSettings = asyncHandler(async (_req, res) => {
  const settings = await SiteSettings.findOne({ key: 'default' }).lean();
  return res.status(200).json(new ApiResponse(200, { settings }, 'Settings fetched'));
});

export const updateAdminSettings = asyncHandler(async (req, res) => {
  const existing = await SiteSettings.findOne({ key: 'default' });
  const incomingPolicies = req.body?.legalPolicies;
  const newVersions = [];

  if (incomingPolicies && typeof incomingPolicies === 'object') {
    const existingVersions = existing?.legalPolicyVersions || [];
    for (const [policyKey, content] of Object.entries(incomingPolicies)) {
      const prevContent = existing?.legalPolicies?.[policyKey];
      if (typeof content === 'string' && content.trim() && content !== prevContent) {
        const prevMaxVersion = existingVersions
          .filter((v) => v.policyKey === policyKey)
          .reduce((max, v) => Math.max(max, v.version || 0), 0);
        newVersions.push({
          policyKey,
          version: prevMaxVersion + 1,
          content,
          note: req.body?.policyVersionNote || 'Updated via Admin CMS',
          updatedBy: req.user._id,
          updatedAt: new Date(),
        });
      }
    }
  }

  const updatePayload = { ...req.body, key: 'default' };
  prepareStorefrontUpdate(updatePayload, existing);
  delete updatePayload.policyVersionNote;
  delete updatePayload.legalPolicyVersions;

  const updateOps = { $set: updatePayload };
  if (newVersions.length > 0) {
    updateOps.$push = { legalPolicyVersions: { $each: newVersions } };
  }

  const settings = await SiteSettings.findOneAndUpdate(
    { key: 'default' },
    updateOps,
    { upsert: true, new: true, runValidators: true }
  );

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'CMS_SETTINGS_UPDATED',
    entityType: 'SiteSettings',
    entityId: settings._id.toString(),
    metadata: { versionedPolicies: newVersions.map((v) => `${v.policyKey}@v${v.version}`) },
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res.status(200).json(new ApiResponse(200, { settings }, 'Settings saved'));
});

export const listAdminPrivacyRequests = asyncHandler(async (_req, res) => {
  const requests = await PrivacyRequest.find()
    .populate('user', 'name email')
    .populate('resolvedBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();
  return res
    .status(200)
    .json(new ApiResponse(200, { requests }, 'Privacy requests fetched'));
});

export const updateAdminPrivacyRequest = asyncHandler(async (req, res) => {
  const { status, adminNote } = req.body;
  const allowed = ['pending', 'in_review', 'completed', 'rejected'];
  if (status && !allowed.includes(status)) {
    throw new ApiError(400, 'Invalid privacy request status');
  }

  const update = {};
  if (status) update.status = status;
  if (adminNote !== undefined) update.adminNote = String(adminNote).trim();
  if (status === 'completed' || status === 'rejected') {
    update.resolvedBy = req.user._id;
    update.resolvedAt = new Date();
  }

  const request = await PrivacyRequest.findByIdAndUpdate(
    req.params.id,
    { $set: update },
    { new: true, runValidators: true }
  );
  if (!request) {
    throw new ApiError(404, 'Privacy request not found');
  }

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'PRIVACY_REQUEST_UPDATED',
    entityType: 'PrivacyRequest',
    entityId: request._id.toString(),
    metadata: { status: request.status },
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res.status(200).json(new ApiResponse(200, { request }, 'Privacy request updated'));
});

export const listAdminNewsletterSubscribers = asyncHandler(async (_req, res) => {
  const subscribers = await NewsletterSubscriber.find()
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();
  return res
    .status(200)
    .json(new ApiResponse(200, { subscribers }, 'Newsletter subscribers fetched'));
});

export const listAdminAuditLogs = asyncHandler(async (_req, res) => {
  const logs = await AuditLog.find()
    .populate('actor', 'name email role')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  return res.status(200).json(new ApiResponse(200, { logs }, 'Audit logs fetched'));
});

export const listAdminNotifications = asyncHandler(async (_req, res) => {
  const notifications = await Notification.find({ audience: 'admin' })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  return res
    .status(200)
    .json(new ApiResponse(200, { notifications, unreadCount }, 'Admin notifications fetched'));
});

export const markAdminNotificationsRead = asyncHandler(async (_req, res) => {
  await Notification.updateMany(
    { audience: 'admin', isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  return res.status(200).json(new ApiResponse(200, null, 'Notifications marked read'));
});
