import crypto from 'node:crypto';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { isDbReady } from '../config/db.js';
import { Cart, Product, Wishlist } from '../models/index.js';
import env from '../config/env.js';
import {
  mergeGuestCartIntoUser,
  revalidateAndSummarizeCart,
} from '../services/cart.service.js';
import { validateCouponForItems } from '../services/coupon.service.js';

const GUEST_COOKIE_NAME = 'tg_guest_id';

function getOrCreateGuestId(req, res) {
  let guestId = req.cookies?.[GUEST_COOKIE_NAME];
  if (!guestId) {
    guestId = crypto.randomUUID();
    res.cookie(GUEST_COOKIE_NAME, guestId, {
      httpOnly: true,
      secure: env.nodeEnv === 'production',
      sameSite: 'lax',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
  }
  return guestId;
}

function getCartFilter(req) {
  if (req.user) return { user: req.user._id };
  if (req.cookies?.[GUEST_COOKIE_NAME]) {
    return { guestSessionId: req.cookies[GUEST_COOKIE_NAME] };
  }
  return null;
}

export const getWishlist = asyncHandler(async (req, res) => {
  if (!isDbReady()) {
    return res.status(200).json(new ApiResponse(200, { items: [] }, 'Wishlist'));
  }

  const wishlist = await Wishlist.findOne({ user: req.user._id })
    .populate('items.product', 'name slug images variants leatherMaterial status')
    .lean();

  const items = (wishlist?.items || []).filter((i) => i.product && i.product.status === 'published');
  return res.status(200).json(new ApiResponse(200, { items }, 'Wishlist fetched'));
});

export const toggleWishlistItem = asyncHandler(async (req, res) => {
  if (!isDbReady()) {
    throw new ApiError(503, 'Database is not connected');
  }

  const { productId, variantSku } = req.body;
  if (!productId) {
    throw new ApiError(400, 'productId is required');
  }

  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    wishlist = new Wishlist({ user: req.user._id, items: [] });
  }

  const idx = wishlist.items.findIndex((item) => item.product.toString() === productId);
  let added = false;

  if (idx >= 0) {
    wishlist.items.splice(idx, 1);
  } else {
    wishlist.items.push({ product: productId, variantSku });
    added = true;
  }

  wishlist.userName = req.user.name || wishlist.userName;
  wishlist.userEmail = req.user.email || wishlist.userEmail;
  await wishlist.save();
  return res.status(200).json(
    new ApiResponse(
      200,
      { added, items: wishlist.items },
      added ? 'Added to wishlist' : 'Removed from wishlist'
    )
  );
});

export const removeWishlistItem = asyncHandler(async (req, res) => {
  if (!isDbReady()) {
    throw new ApiError(503, 'Database is not connected');
  }

  const wishlist = await Wishlist.findOne({ user: req.user._id });
  if (wishlist) {
    wishlist.items = wishlist.items.filter(
      (item) => item.product.toString() !== req.params.productId
    );
    wishlist.userName = req.user.name || wishlist.userName;
    wishlist.userEmail = req.user.email || wishlist.userEmail;
    await wishlist.save();
  }

  return res.status(200).json(new ApiResponse(200, null, 'Removed from wishlist'));
});

export const moveWishlistToCart = asyncHandler(async (req, res) => {
  if (!isDbReady()) {
    throw new ApiError(503, 'Database is not connected');
  }

  const { productId } = req.params;
  const product = await Product.findOne({ _id: productId, status: 'published' });
  if (!product) {
    throw new ApiError(404, 'Product is no longer available');
  }

  const wishlist = await Wishlist.findOne({ user: req.user._id });
  const savedItem = wishlist?.items.find((i) => i.product.toString() === productId);

  const requestedSku = req.body?.variantSku || savedItem?.variantSku;
  const variant =
    (requestedSku &&
      product.variants.find(
        (v) => v.sku === requestedSku.toUpperCase() && v.isActive && v.stock - v.reservedStock > 0
      )) ||
    product.variants.find((v) => v.isActive && v.stock - v.reservedStock > 0);

  if (!variant) {
    throw new ApiError(400, 'This product is currently out of stock');
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] });
  }

  const existing = cart.items.find(
    (i) => i.product.toString() === product._id.toString() && i.variantSku === variant.sku
  );
  const available = variant.stock - variant.reservedStock;

  if (existing) {
    if (existing.quantity + 1 > available) {
      throw new ApiError(400, `Only ${available} unit(s) available in stock`);
    }
    existing.quantity += 1;
    existing.unitPricePaise = variant.sellingPricePaise;
  } else {
    cart.items.push({
      product: product._id,
      variantSku: variant.sku,
      quantity: 1,
      unitPricePaise: variant.sellingPricePaise,
    });
  }

  await cart.save();

  if (wishlist) {
    wishlist.items = wishlist.items.filter((i) => i.product.toString() !== productId);
    wishlist.userName = req.user.name || wishlist.userName;
    wishlist.userEmail = req.user.email || wishlist.userEmail;
    await wishlist.save();
  }

  const summary = await revalidateAndSummarizeCart(cart);
  return res.status(200).json(new ApiResponse(200, summary, 'Moved to bag'));
});

export const getCart = asyncHandler(async (req, res) => {
  if (!isDbReady()) {
    const empty = await revalidateAndSummarizeCart(null);
    return res.status(200).json(new ApiResponse(200, empty, 'Cart'));
  }

  const filter = getCartFilter(req);
  if (!filter) {
    const empty = await revalidateAndSummarizeCart(null);
    return res.status(200).json(new ApiResponse(200, empty, 'Cart'));
  }

  const cart = await Cart.findOne(filter);
  const summary = await revalidateAndSummarizeCart(cart);
  return res.status(200).json(new ApiResponse(200, summary, 'Cart fetched'));
});

export const addCartItem = asyncHandler(async (req, res) => {
  if (!isDbReady()) {
    throw new ApiError(503, 'Database is not connected');
  }

  const { productId, variantSku, quantity = 1 } = req.body;
  const qty = Number(quantity);
  if (!productId || !variantSku || !Number.isInteger(qty) || qty < 1) {
    throw new ApiError(400, 'Valid productId, variantSku, and integer quantity >= 1 are required');
  }

  const product = await Product.findOne({ _id: productId, status: 'published' });
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const variant = product.variants.find(
    (v) => v.sku === variantSku.toUpperCase() && v.isActive !== false
  );
  if (!variant) {
    throw new ApiError(400, 'Selected product variant is unavailable');
  }

  const available = variant.stock - variant.reservedStock;
  if (available < qty) {
    throw new ApiError(400, `Only ${Math.max(0, available)} unit(s) available for ${variant.sku}`);
  }

  const filter = req.user
    ? { user: req.user._id }
    : { guestSessionId: getOrCreateGuestId(req, res) };

  let cart = await Cart.findOne(filter);
  if (!cart) {
    cart = new Cart({ ...filter, items: [] });
  }

  const existingItem = cart.items.find(
    (i) => i.product.toString() === product._id.toString() && i.variantSku === variant.sku
  );

  if (existingItem) {
    const newQty = existingItem.quantity + qty;
    if (newQty > available) {
      throw new ApiError(400, `Only ${available} unit(s) available in stock`);
    }
    existingItem.quantity = newQty;
    existingItem.unitPricePaise = variant.sellingPricePaise;
  } else {
    cart.items.push({
      product: product._id,
      variantSku: variant.sku,
      quantity: qty,
      unitPricePaise: variant.sellingPricePaise,
    });
  }

  await cart.save();
  const summary = await revalidateAndSummarizeCart(cart);
  return res.status(200).json(new ApiResponse(200, summary, 'Added to bag'));
});

export const updateCartItemQuantity = asyncHandler(async (req, res) => {
  if (!isDbReady()) {
    throw new ApiError(503, 'Database is not connected');
  }

  const qty = Number(req.body?.quantity);
  if (!Number.isInteger(qty) || qty < 1) {
    throw new ApiError(400, 'Quantity must be an integer >= 1');
  }

  const filter = getCartFilter(req);
  if (!filter) {
    throw new ApiError(404, 'Cart not found');
  }

  const cart = await Cart.findOne(filter);
  if (!cart) {
    throw new ApiError(404, 'Cart not found');
  }

  const sku = req.params.sku.toUpperCase();
  const item = cart.items.find((i) => i.variantSku === sku);
  if (!item) {
    throw new ApiError(404, 'Item not found in bag');
  }

  const product = await Product.findOne({ _id: item.product, status: 'published' });
  const variant = product?.variants.find((v) => v.sku === sku && v.isActive !== false);
  if (!product || !variant) {
    throw new ApiError(400, 'Product variant is no longer available');
  }

  const available = variant.stock - variant.reservedStock;
  if (qty > available) {
    throw new ApiError(400, `Only ${Math.max(0, available)} unit(s) available in stock`);
  }

  item.quantity = qty;
  item.unitPricePaise = variant.sellingPricePaise;
  await cart.save();

  const summary = await revalidateAndSummarizeCart(cart);
  return res.status(200).json(new ApiResponse(200, summary, 'Quantity updated'));
});

export const removeCartItem = asyncHandler(async (req, res) => {
  if (!isDbReady()) {
    throw new ApiError(503, 'Database is not connected');
  }

  const filter = getCartFilter(req);
  if (!filter) {
    const empty = await revalidateAndSummarizeCart(null);
    return res.status(200).json(new ApiResponse(200, empty, 'Cart updated'));
  }

  const cart = await Cart.findOne(filter);
  if (!cart) {
    const empty = await revalidateAndSummarizeCart(null);
    return res.status(200).json(new ApiResponse(200, empty, 'Cart updated'));
  }

  cart.items = cart.items.filter((i) => i.variantSku !== req.params.sku.toUpperCase());
  await cart.save();

  const summary = await revalidateAndSummarizeCart(cart);
  return res.status(200).json(new ApiResponse(200, summary, 'Item removed from bag'));
});

export const mergeGuestCart = asyncHandler(async (req, res) => {
  if (!isDbReady()) {
    throw new ApiError(503, 'Database is not connected');
  }

  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  const summary = await mergeGuestCartIntoUser(req.user._id, items);

  return res.status(200).json(new ApiResponse(200, summary, 'Guest bag merged'));
});

export const applyCartCoupon = asyncHandler(async (req, res) => {
  if (!isDbReady()) {
    throw new ApiError(503, 'Database is not connected');
  }

  const code = String(req.body?.code || '').trim().toUpperCase();
  if (!code) {
    throw new ApiError(400, 'Coupon code is required');
  }

  const filter = getCartFilter(req);
  if (!filter) {
    throw new ApiError(400, 'Your bag is empty');
  }

  const cart = await Cart.findOne(filter);
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Your bag is empty');
  }

  const current = await revalidateAndSummarizeCart(cart);
  await validateCouponForItems(code, current.items, current.summary.subtotalPaise, {
    userId: req.user?._id,
    userEmail: req.user?.email,
  });

  cart.appliedCouponCode = code;
  await cart.save();

  const updated = await revalidateAndSummarizeCart(cart);
  return res.status(200).json(new ApiResponse(200, updated, `Coupon "${code}" applied`));
});

export const removeCartCoupon = asyncHandler(async (req, res) => {
  if (!isDbReady()) {
    throw new ApiError(503, 'Database is not connected');
  }

  const filter = getCartFilter(req);
  if (!filter) {
    const empty = await revalidateAndSummarizeCart(null);
    return res.status(200).json(new ApiResponse(200, empty, 'Coupon removed'));
  }

  const cart = await Cart.findOne(filter);
  if (cart) {
    cart.appliedCouponCode = null;
    await cart.save();
  }

  const summary = await revalidateAndSummarizeCart(cart);
  return res.status(200).json(new ApiResponse(200, summary, 'Coupon removed'));
});
