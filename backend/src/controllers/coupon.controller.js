import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { AuditLog, Coupon } from '../models/index.js';

export const listCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  return res.status(200).json(new ApiResponse(200, { coupons }, 'Coupons fetched'));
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
