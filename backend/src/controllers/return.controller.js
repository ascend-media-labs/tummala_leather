import ApiError from '../utils/ApiError.js';
import { getNextSequenceId } from '../utils/sequenceId.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  Notification,
  Order,
  Product,
  Refund,
  ReturnRequest,
  SiteSettings,
} from '../models/index.js';

export const listMyReturns = asyncHandler(async (req, res) => {
  const [returns, refunds] = await Promise.all([
    ReturnRequest.find({ user: req.user._id })
      .populate('order', 'orderNumber status pricing createdAt')
      .sort({ createdAt: -1 })
      .lean(),
    Refund.find({ user: req.user._id })
      .populate('order', 'orderNumber')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  return res
    .status(200)
    .json(new ApiResponse(200, { returns, refunds }, 'Returns and refunds fetched'));
});

export const createReturnRequest = asyncHandler(async (req, res) => {
  const {
    orderId,
    type = 'return',
    reason,
    description,
    items,
    evidenceImages = [],
    exchangeProductId = null,
    exchangeVariantSku = '',
  } = req.body;
  if (!orderId || !reason) {
    throw new ApiError(400, 'orderId and reason are required');
  }

  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.status !== 'delivered') {
    throw new ApiError(400, 'Only delivered orders are eligible for a return request');
  }

  const existing = await ReturnRequest.findOne({
    order: order._id,
    status: { $nin: ['rejected', 'completed'] },
  });
  if (existing) {
    throw new ApiError(409, 'An active return request already exists for this order');
  }

  const settings = await SiteSettings.findOne({ key: 'default' }).lean();
  const defaultWindowDays = settings?.returnWindowDays ?? 7;
  const ageDays =
    (Date.now() - new Date(order.updatedAt || order.createdAt).getTime()) / (1000 * 60 * 60 * 24);

  const requestedItems =
    Array.isArray(items) && items.length > 0
      ? items
      : order.items.map((i) => ({
          variantSku: i.variantSku,
          quantity: i.quantity,
        }));

  const validatedReturnItems = [];
  for (const reqItem of requestedItems) {
    const sku = String(reqItem.variantSku || '').toUpperCase();
    const qty = Number(reqItem.quantity);
    const orderItem = order.items.find((i) => i.variantSku === sku);

    if (!orderItem || !Number.isInteger(qty) || qty < 1 || qty > orderItem.quantity) {
      throw new ApiError(
        400,
        `Invalid return quantity for SKU ${sku || 'unknown'}`
      );
    }

    const product = await Product.findById(orderItem.product)
      .select('name isReturnable returnWindowDays')
      .lean();

    if (product && product.isReturnable === false) {
      throw new ApiError(400, `"${product.name}" is marked non-returnable`);
    }

    const effectiveWindow = product?.returnWindowDays ?? defaultWindowDays;
    if (ageDays > effectiveWindow) {
      throw new ApiError(
        400,
        `Return window of ${effectiveWindow} days has expired for "${orderItem.productName}"`
      );
    }

    validatedReturnItems.push({
      variantSku: orderItem.variantSku,
      quantity: qty,
      unitPricePaise: orderItem.unitPricePaise,
      reason,
    });
  }

  const normalizedImages = Array.isArray(evidenceImages)
    ? evidenceImages
        .filter((img) => img && (typeof img === 'string' || img.url))
        .map((img) => (typeof img === 'string' ? { url: img.trim() } : img))
    : [];

  const returnNumber = await getNextSequenceId({
    model: ReturnRequest,
    field: 'returnNumber',
    prefix: 'TG-RET',
  });

  const returnRequest = await ReturnRequest.create({
    returnNumber,
    order: order._id,
    user: req.user._id,
    type,
    items: validatedReturnItems,
    reason,
    description,
    evidenceImages: normalizedImages,
    exchangeProductId,
    exchangeVariantSku: exchangeVariantSku ? String(exchangeVariantSku).trim().toUpperCase() : '',
    status: 'requested',
  });

  order.status = 'return_requested';
  order.timeline.push({
    status: 'return_requested',
    note: `Return request ${returnNumber} submitted`,
    updatedBy: req.user._id,
  });
  await order.save();

  await Promise.all([
    Notification.create({
      user: req.user._id,
      audience: 'customer',
      type: 'RETURN_REQUESTED',
      title: `Return Request ${returnNumber} Received`,
      message: `Your ${type} request for order ${order.orderNumber} is under review.`,
      link: '/account/returns',
    }),
    Notification.create({
      audience: 'admin',
      type: 'RETURN_REQUESTED',
      title: `New Return Request ${returnNumber}`,
      message: `Order ${order.orderNumber} requested ${type}: ${reason}`,
      link: '/admin/returns',
    }),
  ]);

  return res
    .status(201)
    .json(new ApiResponse(201, { returnRequest }, 'Return request submitted'));
});
