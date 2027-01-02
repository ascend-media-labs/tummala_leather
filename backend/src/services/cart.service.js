import { Cart, DeliveryCharge, Product, SiteSettings } from '../models/index.js';
import { findBestAutomaticCoupon, validateCouponForItems } from './coupon.service.js';

const DEFAULT_FREE_SHIPPING_THRESHOLD_PAISE = 199900;
const DEFAULT_SHIPPING_FEE_PAISE = 9900;

const STATE_ABBREVIATIONS = {
  ap: 'andhrapradesh',
  ts: 'telangana',
  tg: 'telangana',
  tn: 'tamilnadu',
  ka: 'karnataka',
  mh: 'maharashtra',
  dl: 'delhi',
  kl: 'kerala',
  gj: 'gujarat',
  rj: 'rajasthan',
  up: 'uttarpradesh',
  wb: 'westbengal',
  mp: 'madhyapradesh',
  hr: 'haryana',
  pb: 'punjab',
  br: 'bihar',
  od: 'odisha',
  or: 'odisha',
  as: 'assam',
  jh: 'jharkhand',
  cg: 'chhattisgarh',
  ct: 'chhattisgarh',
  uk: 'uttarakhand',
  ut: 'uttarakhand',
  ga: 'goa',
  hp: 'himachalpradesh',
};

function normalizeStateKey(val) {
  const cleaned = String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return STATE_ABBREVIATIONS[cleaned] || cleaned;
}

export function matchDeliveryChargeByState(charges = [], stateInput = '') {
  const target = normalizeStateKey(stateInput);
  if (!target || !Array.isArray(charges) || charges.length === 0) return null;

  const exact = charges.find((c) => normalizeStateKey(c.stateName) === target);
  if (exact) return exact;

  const partial = charges.find((c) => {
    const k = normalizeStateKey(c.stateName);
    return k && (k.includes(target) || target.includes(k));
  });
  if (partial) return partial;

  return (
    charges.find((c) =>
      ['default', 'restofindia', 'allindia', 'other', 'all'].includes(normalizeStateKey(c.stateName))
    ) || null
  );
}

export async function revalidateAndSummarizeCart(cartDoc, options = {}) {
  if (!cartDoc) {
    return {
      items: [],
      itemCount: 0,
      appliedCouponCode: null,
      notices: [],
      summary: {
        subtotalPaise: 0,
        discountPaise: 0,
        shippingFeePaise: 0,
        grandTotalPaise: 0,
        freeShippingThresholdPaise: DEFAULT_FREE_SHIPPING_THRESHOLD_PAISE,
      },
    };
  }

  const notices = [];
  let dirty = false;
  const validItems = [];

  for (const rawItem of cartDoc.items || []) {
    const product = await Product.findOne({
      _id: rawItem.product?._id || rawItem.product,
      status: 'published',
    }).lean();

    if (!product) {
      dirty = true;
      notices.push(`Removed unavailable item (${rawItem.variantSku})`);
      continue;
    }

    const variant = (product.variants || []).find(
      (v) => v.sku === rawItem.variantSku && v.isActive !== false
    );

    if (!variant) {
      dirty = true;
      notices.push(`Removed unavailable variant (${rawItem.variantSku})`);
      continue;
    }

    const availableStock = Math.max(0, variant.stock - variant.reservedStock);
    if (availableStock <= 0) {
      dirty = true;
      notices.push(`"${product.name}" (${variant.sku}) is out of stock and was removed`);
      continue;
    }

    let qty = rawItem.quantity;
    if (qty > availableStock) {
      qty = availableStock;
      dirty = true;
      notices.push(`Adjusted quantity for "${product.name}" to ${availableStock} available`);
    }

    if (rawItem.unitPricePaise !== variant.sellingPricePaise) {
      dirty = true;
      notices.push(`Updated price for "${product.name}" to current catalog price`);
    }

    validItems.push({
      product,
      variantSku: variant.sku,
      color: variant.color,
      size: variant.size,
      availableStock,
      quantity: qty,
      unitPricePaise: variant.sellingPricePaise,
      regularPricePaise: variant.regularPricePaise,
      lineTotalPaise: variant.sellingPricePaise * qty,
    });
  }

  if (dirty && typeof cartDoc.save === 'function') {
    cartDoc.items = validItems.map((i) => ({
      product: i.product._id,
      variantSku: i.variantSku,
      quantity: i.quantity,
      unitPricePaise: i.unitPricePaise,
    }));
    await cartDoc.save();
  }

  const subtotalPaise = validItems.reduce((sum, i) => sum + i.lineTotalPaise, 0);

  let discountPaise = 0;
  let freeShippingFromCoupon = false;
  let appliedCouponCode = cartDoc.appliedCouponCode || null;

  if (appliedCouponCode && validItems.length > 0) {
    try {
      const couponRes = await validateCouponForItems(appliedCouponCode, validItems, subtotalPaise, {
        userId: cartDoc.user,
      });
      discountPaise = couponRes.discountPaise;
      freeShippingFromCoupon = Boolean(couponRes.freeShipping);
    } catch (err) {
      appliedCouponCode = null;
      notices.push(err.message);
      if (typeof cartDoc.save === 'function') {
        cartDoc.appliedCouponCode = null;
        await cartDoc.save();
      }
    }
  } else if (appliedCouponCode && validItems.length === 0) {
    appliedCouponCode = null;
    if (typeof cartDoc.save === 'function') {
      cartDoc.appliedCouponCode = null;
      await cartDoc.save();
    }
  } else if (!appliedCouponCode && validItems.length > 0) {
    const autoRes = await findBestAutomaticCoupon(validItems, subtotalPaise, {
      userId: cartDoc.user,
    });
    if (autoRes) {
      appliedCouponCode = autoRes.coupon.code;
      discountPaise = autoRes.discountPaise;
      freeShippingFromCoupon = Boolean(autoRes.freeShipping);
    }
  }

  const settings = await SiteSettings.findOne({ key: 'default' }).lean();
  let freeThreshold =
    settings?.freeShippingThresholdPaise ?? DEFAULT_FREE_SHIPPING_THRESHOLD_PAISE;
  let defaultFee = settings?.defaultShippingFeePaise ?? DEFAULT_SHIPPING_FEE_PAISE;

  const totalWeightGrams = validItems.reduce(
    (sum, i) => sum + Number(i.product?.weightGrams || 500) * i.quantity,
    0
  );

  const stateInput = String(options?.state || '').trim();
  if (stateInput) {
    try {
      const allCharges = await DeliveryCharge.find({ isActive: true }).lean();
      const matched = matchDeliveryChargeByState(allCharges, stateInput);
      if (matched) {
        let computedFee = Number(matched.chargePaise ?? defaultFee);
        if (matched.chargeMode === 'weight' && Number(matched.extraPerKgPaise || 0) > 0) {
          const baseGrams = Number(matched.baseWeightGrams ?? 500);
          const extraGrams = Math.max(0, totalWeightGrams - baseGrams);
          const extraKg = extraGrams > 0 ? Math.ceil(extraGrams / 1000) : 0;
          computedFee += extraKg * Number(matched.extraPerKgPaise);
        }
        defaultFee = computedFee;
        if (
          matched.freeAbovePaise !== null &&
          matched.freeAbovePaise !== undefined &&
          Number(matched.freeAbovePaise) > 0
        ) {
          freeThreshold = Number(matched.freeAbovePaise);
        } else {
          // State has an explicit delivery charge without a free-shipping threshold
          freeThreshold = Number.POSITIVE_INFINITY;
        }
      }
    } catch {
      // Fallback to default shipping settings if delivery_charges lookup fails
    }
  }

  const netSubtotal = Math.max(0, subtotalPaise - discountPaise);
  const shippingFeePaise =
    validItems.length === 0 || freeShippingFromCoupon
      ? 0
      : netSubtotal >= freeThreshold
      ? 0
      : defaultFee;

  const grandTotalPaise = netSubtotal + shippingFeePaise;
  const itemCount = validItems.reduce((sum, i) => sum + i.quantity, 0);

  return {
    items: validItems,
    itemCount,
    appliedCouponCode,
    notices,
    summary: {
      subtotalPaise,
      discountPaise,
      shippingFeePaise,
      grandTotalPaise,
      freeShippingThresholdPaise: Number.isFinite(freeThreshold) ? freeThreshold : null,
    },
  };
}

export async function mergeGuestCartIntoUser(userId, guestItems = []) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = new Cart({ user: userId, items: [] });
  }

  for (const guestItem of guestItems) {
    const sku = String(guestItem.variantSku || '').toUpperCase();
    const qty = Number(guestItem.quantity) || 0;
    if (!guestItem.productId || !sku || qty < 1) continue;

    const product = await Product.findOne({ _id: guestItem.productId, status: 'published' }).lean();
    if (!product) continue;

    const variant = (product.variants || []).find(
      (v) => v.sku === sku && v.isActive !== false
    );
    if (!variant) continue;

    const available = Math.max(0, variant.stock - variant.reservedStock);
    if (available <= 0) continue;

    const existing = cart.items.find(
      (i) => i.product.toString() === product._id.toString() && i.variantSku === sku
    );

    if (existing) {
      existing.quantity = Math.min(available, existing.quantity + qty);
      existing.unitPricePaise = variant.sellingPricePaise;
    } else {
      cart.items.push({
        product: product._id,
        variantSku: sku,
        quantity: Math.min(available, qty),
        unitPricePaise: variant.sellingPricePaise,
      });
    }
  }

  await cart.save();
  return revalidateAndSummarizeCart(cart);
}
