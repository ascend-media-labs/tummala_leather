import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { AuditLog, Coupon, Order } from '../models/index.js';

export const listCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();

  let ordersWithCoupons = [];
  try {
    ordersWithCoupons = await Order.find({
      couponCode: { $ne: null },
      status: { $ne: 'cancelled' },
    })
      .populate('user', 'name email')
      .select('orderNumber couponCode pricing status user createdAt')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
  } catch {
    ordersWithCoupons = [];
  }

  const statsByCode = new Map();
  let totalDiscountUtilizedPaise = 0;
  let totalGeneratedRevenuePaise = 0;

  const usageHistory = [];
  for (const o of ordersWithCoupons) {
    const code = String(o.couponCode || '').toUpperCase();
    if (!code) continue;
    const rev = Number(o.pricing?.grandTotalPaise || 0);
    const disc = Number(o.pricing?.discountPaise || 0);
    totalGeneratedRevenuePaise += rev;
    totalDiscountUtilizedPaise += disc;

    const prev = statsByCode.get(code) || {
      ordersCount: 0,
      generatedRevenuePaise: 0,
      totalDiscountPaise: 0,
    };
    prev.ordersCount += 1;
    prev.generatedRevenuePaise += rev;
    prev.totalDiscountPaise += disc;
    statsByCode.set(code, prev);

    usageHistory.push({
      orderId: o._id,
      orderNumber: o.orderNumber,
      couponCode: code,
      customerName: o.user?.name || 'Customer',
      customerEmail: o.user?.email || '',
      discountPaise: disc,
      grandTotalPaise: rev,
      status: o.status,
      createdAt: o.createdAt,
    });
  }

  const enrichedCoupons = coupons.map((c) => {
    const st = statsByCode.get(String(c.code || '').toUpperCase()) || {
      ordersCount: 0,
      generatedRevenuePaise: 0,
      totalDiscountPaise: 0,
    };
    return {
      ...c,
      ordersCount: st.ordersCount,
      generatedRevenuePaise: st.generatedRevenuePaise,
      totalDiscountPaise: st.totalDiscountPaise,
    };
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        coupons: enrichedCoupons,
        usageHistory,
        summary: {
          totalCoupons: enrichedCoupons.length,
          totalRedemptions: ordersWithCoupons.length,
          totalDiscountUtilizedPaise,
          totalGeneratedRevenuePaise,
        },
      },
      'Coupons fetched'
    )
  );
});

export const createCoupon = asyncHandler(async (req, res) => {
  const existing = await Coupon.findOne({ code: req.body.code });
  if (existing) {
    throw new ApiError(409, `Coupon code "${req.body.code}" already exists`);
  }

  const coupon = await Coupon.create(req.body);

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'COUPON_CREATED',
    entityType: 'Coupon',
    entityId: coupon._id.toString(),
    after: coupon.toObject(),
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res.status(201).json(new ApiResponse(201, { coupon }, 'Coupon created'));
});

export const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) {
    throw new ApiError(404, 'Coupon not found');
  }

  const before = coupon.toObject();
  Object.assign(coupon, req.body);
  await coupon.save();

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'COUPON_UPDATED',
    entityType: 'Coupon',
    entityId: coupon._id.toString(),
    before,
    after: coupon.toObject(),
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res.status(200).json(new ApiResponse(200, { coupon }, 'Coupon updated'));
});

export const toggleCouponStatus = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) {
    throw new ApiError(404, 'Coupon not found');
  }

  coupon.isActive = !coupon.isActive;
  await coupon.save();

  return res.status(200).json(new ApiResponse(200, { coupon }, 'Coupon status updated'));
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) {
    throw new ApiError(404, 'Coupon not found');
  }

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'COUPON_DELETED',
    entityType: 'Coupon',
    entityId: req.params.id,
    before: coupon.toObject(),
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res.status(200).json(new ApiResponse(200, null, 'Coupon deleted'));
});
