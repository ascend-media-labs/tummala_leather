import ApiError from '../utils/ApiError.js';
import { Coupon } from '../models/index.js';

export async function validateCouponForItems(code, items = [], subtotalPaise = 0) {
  if (!code) return { coupon: null, discountPaise: 0 };

  const normalized = code.trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalized }).lean();

  if (!coupon || !coupon.isActive) {
    throw new ApiError(400, `Coupon "${normalized}" is invalid or inactive`);
  }

  const now = new Date();
  if (now < new Date(coupon.validFrom) || now > new Date(coupon.validUntil)) {
    throw new ApiError(400, `Coupon "${normalized}" has expired or is not yet active`);
  }

  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, `Coupon "${normalized}" has reached its redemption limit`);
  }

  if (subtotalPaise < coupon.minOrderPaise) {
    const minInr = Math.ceil(coupon.minOrderPaise / 100);
    throw new ApiError(400, `Minimum order of ₹${minInr} required for coupon "${normalized}"`);
  }

  const hasProductScope = Array.isArray(coupon.applicableProducts) && coupon.applicableProducts.length > 0;
  const hasCategoryScope = Array.isArray(coupon.applicableCategories) && coupon.applicableCategories.length > 0;

  let eligibleSubtotalPaise = subtotalPaise;
  if (hasProductScope || hasCategoryScope) {
    const productIds = new Set((coupon.applicableProducts || []).map((id) => id.toString()));
    const categoryIds = new Set((coupon.applicableCategories || []).map((id) => id.toString()));

    eligibleSubtotalPaise = items.reduce((sum, item) => {
      const prodId = (item.product?._id || item.product)?.toString();
      const catId = (item.product?.category?._id || item.product?.category)?.toString();
      const matches = (prodId && productIds.has(prodId)) || (catId && categoryIds.has(catId));
      return matches ? sum + item.unitPricePaise * item.quantity : sum;
    }, 0);

    if (eligibleSubtotalPaise <= 0) {
      throw new ApiError(400, `Coupon "${normalized}" does not apply to items in your bag`);
    }
  }

  let discountPaise = 0;
  if (coupon.discountType === 'flat') {
    discountPaise = Math.min(coupon.discountValue, eligibleSubtotalPaise);
  } else {
    discountPaise = Math.floor((eligibleSubtotalPaise * coupon.discountValue) / 100);
    if (coupon.maxDiscountPaise !== null && coupon.maxDiscountPaise !== undefined) {
      discountPaise = Math.min(discountPaise, coupon.maxDiscountPaise);
    }
  }

  return { coupon, discountPaise };
}

export async function redeemCouponAtomically(code) {
  if (!code) return null;
  const normalized = code.trim().toUpperCase();
  const now = new Date();

  const updated = await Coupon.findOneAndUpdate(
    {
      code: normalized,
      isActive: true,
      validFrom: { $lte: now },
      validUntil: { $gte: now },
      $or: [{ usageLimit: null }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }],
    },
    { $inc: { usedCount: 1 } },
    { new: true }
  );

  if (!updated) {
    throw new ApiError(409, `Coupon "${normalized}" is no longer available for redemption`);
  }

  return updated;
}
