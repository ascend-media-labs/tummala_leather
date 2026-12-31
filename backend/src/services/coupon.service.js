import ApiError from '../utils/ApiError.js';
import { Coupon, Order, User } from '../models/index.js';

function computeDiscountFromCoupon(coupon, eligibleItems, eligibleSubtotalPaise) {
  let discountPaise = 0;
  const freeShipping = coupon.discountType === 'free_shipping';

  if (coupon.discountType === 'flat') {
    discountPaise = Math.min(Number(coupon.discountValue || 0), eligibleSubtotalPaise);
  } else if (coupon.discountType === 'free_shipping') {
    discountPaise = 0;
  } else if (coupon.discountType === 'bxgy') {
    const buyQty = Math.max(1, Number(coupon.buyQuantity || 2));
    const getQty = Math.max(1, Number(coupon.getQuantity || 1));
    const unitPrices = [];
    for (const item of eligibleItems) {
      const q = Math.max(0, Number(item.quantity || 0));
      for (let i = 0; i < q; i += 1) {
        unitPrices.push(Number(item.unitPricePaise || 0));
      }
    }
    unitPrices.sort((a, b) => a - b);
    const groupSize = buyQty + getQty;
    const freeUnits = Math.floor(unitPrices.length / groupSize) * getQty;
    discountPaise = unitPrices.slice(0, freeUnits).reduce((sum, p) => sum + p, 0);
    if (coupon.maxDiscountPaise !== null && coupon.maxDiscountPaise !== undefined) {
      discountPaise = Math.min(discountPaise, coupon.maxDiscountPaise);
    }
  } else {
    discountPaise = Math.floor((eligibleSubtotalPaise * Number(coupon.discountValue || 0)) / 100);
    if (coupon.maxDiscountPaise !== null && coupon.maxDiscountPaise !== undefined) {
      discountPaise = Math.min(discountPaise, coupon.maxDiscountPaise);
    }
  }

  return { discountPaise, freeShipping };
}

export async function evaluateCouponDoc(coupon, items = [], subtotalPaise = 0, context = {}) {
  const normalized = coupon.code;
  if (!coupon || !coupon.isActive || coupon.isArchived) {
    throw new ApiError(400, `Coupon "${normalized}" is invalid or inactive`);
  }

  const now = new Date();
  if (now < new Date(coupon.validFrom) || now > new Date(coupon.validUntil)) {
    throw new ApiError(400, `Coupon "${normalized}" has expired or is not yet active`);
  }

  if (coupon.usageLimit !== null && coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, `Coupon "${normalized}" has reached its redemption limit`);
  }

  const userId = context?.userId ? String(context.userId) : null;
  let userEmail = context?.userEmail ? String(context.userEmail).trim().toLowerCase() : null;

  const hasUserScope = Array.isArray(coupon.applicableUsers) && coupon.applicableUsers.length > 0;
  const hasEmailScope = Array.isArray(coupon.applicableEmails) && coupon.applicableEmails.length > 0;

  if (hasUserScope || hasEmailScope) {
    if (!userId && !userEmail) {
      throw new ApiError(400, `Sign in required to use customer-specific coupon "${normalized}"`);
    }
    if (!userEmail && userId) {
      try {
        const u = await User.findById(userId).select('email').lean();
        userEmail = u?.email ? String(u.email).trim().toLowerCase() : null;
      } catch {
        // Ignore in unit tests
      }
    }
    const allowedIds = new Set((coupon.applicableUsers || []).map((id) => String(id)));
    const allowedEmails = new Set(
      (coupon.applicableEmails || []).map((e) => String(e).trim().toLowerCase())
    );
    const idOk = userId && allowedIds.has(userId);
    const emailOk = userEmail && allowedEmails.has(userEmail);
    if (!idOk && !emailOk) {
      throw new ApiError(400, `Coupon "${normalized}" is not valid for your account`);
    }
  }

  if (coupon.firstOrderOnly && userId) {
    try {
      const priorOrders = await Order.countDocuments({
        user: userId,
        status: { $ne: 'cancelled' },
      });
      if (priorOrders > 0) {
        throw new ApiError(400, `Coupon "${normalized}" is valid for first-time orders only`);
      }
    } catch (err) {
      if (err instanceof ApiError) throw err;
    }
  }

  if (coupon.perUserLimit !== null && coupon.perUserLimit !== undefined && userId) {
    try {
      const userUses = await Order.countDocuments({
        user: userId,
        couponCode: normalized,
        status: { $ne: 'cancelled' },
      });
      if (userUses >= Number(coupon.perUserLimit)) {
        throw new ApiError(
          400,
          `You have reached the per-customer limit (${coupon.perUserLimit}) for coupon "${normalized}"`
        );
      }
    } catch (err) {
      if (err instanceof ApiError) throw err;
    }
  }

  if (subtotalPaise < (coupon.minOrderPaise || 0)) {
    const minInr = Math.ceil((coupon.minOrderPaise || 0) / 100);
    throw new ApiError(400, `Minimum order of ₹${minInr} required for coupon "${normalized}"`);
  }

  const hasProductScope = Array.isArray(coupon.applicableProducts) && coupon.applicableProducts.length > 0;
  const hasCategoryScope = Array.isArray(coupon.applicableCategories) && coupon.applicableCategories.length > 0;

  let eligibleItems = items;
  let eligibleSubtotalPaise = subtotalPaise;
  if (hasProductScope || hasCategoryScope) {
    const productIds = new Set((coupon.applicableProducts || []).map((id) => id.toString()));
    const categoryIds = new Set((coupon.applicableCategories || []).map((id) => id.toString()));

    eligibleItems = items.filter((item) => {
      const prodId = (item.product?._id || item.product)?.toString();
      const catId = (item.product?.category?._id || item.product?.category)?.toString();
      return (prodId && productIds.has(prodId)) || (catId && categoryIds.has(catId));
    });

    eligibleSubtotalPaise = eligibleItems.reduce(
      (sum, item) => sum + item.unitPricePaise * item.quantity,
      0
    );

    if (eligibleSubtotalPaise <= 0) {
      throw new ApiError(400, `Coupon "${normalized}" does not apply to items in your bag`);
    }
  }

  const { discountPaise, freeShipping } = computeDiscountFromCoupon(
    coupon,
    eligibleItems,
    eligibleSubtotalPaise
  );

  return { coupon, discountPaise, freeShipping };
}

export async function validateCouponForItems(code, items = [], subtotalPaise = 0, context = {}) {
  if (!code) return { coupon: null, discountPaise: 0, freeShipping: false };

  const normalized = code.trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalized }).lean();

  if (!coupon) {
    throw new ApiError(400, `Coupon "${normalized}" is invalid or inactive`);
  }

  return evaluateCouponDoc(coupon, items, subtotalPaise, context);
}

export async function findBestAutomaticCoupon(items = [], subtotalPaise = 0, context = {}) {
  if (!items.length || subtotalPaise <= 0) return null;
  try {
    const now = new Date();
    const autoCoupons = await Coupon.find({
      isAutomatic: true,
      isActive: true,
      isArchived: { $ne: true },
      validFrom: { $lte: now },
      validUntil: { $gte: now },
    }).lean();

    let best = null;
    for (const c of autoCoupons || []) {
      try {
        const res = await evaluateCouponDoc(c, items, subtotalPaise, context);
        if (!best || res.discountPaise > best.discountPaise) {
          best = res;
        }
      } catch {
        // Skip ineligible automatic coupon
      }
    }
    return best;
  } catch {
    return null;
  }
}

export async function redeemCouponAtomically(code) {
  if (!code) return null;
  const normalized = code.trim().toUpperCase();
  const now = new Date();

  const updated = await Coupon.findOneAndUpdate(
    {
      code: normalized,
      isActive: true,
      isArchived: { $ne: true },
      $and: [
        { $or: [{ validFrom: null }, { validFrom: { $lte: now } }] },
        { $or: [{ validUntil: null }, { validUntil: { $gte: now } }] },
        { $or: [{ usageLimit: null }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }] },
      ],
    },
    { $inc: { usedCount: 1, usageCount: 1 } },
    { new: true }
  );

  if (!updated) {
    throw new ApiError(409, `Coupon "${normalized}" is no longer available for redemption`);
  }

  return updated;
}
