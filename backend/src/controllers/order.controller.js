import { PENDING_ORDER_STATUSES } from '../constants/pendingOrderStatuses.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  AuditLog,
  Cart,
  InventoryMovement,
  Order,
  Payment,
  Product,
  Shipment,
  SiteSettings,
  StockReservation,
  User,
} from '../models/index.js';
import {
  calculateCheckoutQuote,
  commitOrderPaymentReservations,
  placeOrderFromCart,
} from '../services/order.service.js';
import { verifyRazorpaySignature } from '../services/razorpay.service.js';

export const getCheckoutQuote = asyncHandler(async (req, res) => {
  const quote = await calculateCheckoutQuote({
    userId: req.user._id,
    pincode: req.body.pincode,
  });
  return res.status(200).json(new ApiResponse(200, quote, 'Checkout quote calculated'));
});

export const checkout = asyncHandler(async (req, res) => {
  const io = req.app.get('io');
  const idempotencyKey = req.headers['idempotency-key'] || req.body.idempotencyKey || null;

  const result = await placeOrderFromCart({
    user: req.user,
    addressId: req.body.addressId,
    shippingAddressInput: req.body.shippingAddress,
    paymentMethod: req.body.paymentMethod,
    channel: req.body.channel,
    idempotencyKey,
    notes: req.body.notes,
    io,
  });

  return res.status(result.idempotentReplay ? 200 : 201).json(
    new ApiResponse(
      result.idempotentReplay ? 200 : 201,
      {
        order: result.order,
        payment: result.payment,
        gatewayOrder: result.gatewayOrder,
        idempotentReplay: result.idempotentReplay,
      },
      result.idempotentReplay ? 'Existing order returned' : 'Order placed successfully'
    )
  );
});

export const verifyOrderPayment = asyncHandler(async (req, res) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  const payment = await Payment.findOne({ order: order._id, razorpayOrderId });
  if (!payment) {
    throw new ApiError(404, 'Payment record not found');
  }

  if (order.paymentStatus === 'captured' && payment.status === 'captured') {
    return res
      .status(200)
      .json(new ApiResponse(200, { order, payment, idempotent: true }, 'Payment already verified'));
  }

  const isTestSimulated = razorpayOrderId.startsWith('order_test_') && !process.env.RAZORPAY_KEY_SECRET;
  const valid =
    isTestSimulated ||
    verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature });

  if (!valid) {
    payment.status = 'failed';
    payment.failureReason = 'Signature verification failed';
    await payment.save();
    order.paymentStatus = 'failed';
    await order.save();
    throw new ApiError(400, 'Payment signature verification failed');
  }

  await commitOrderPaymentReservations({ orderId: order._id, userId: req.user._id });

  payment.razorpayPaymentId = razorpayPaymentId;
  payment.razorpaySignature = razorpaySignature;
  payment.status = 'captured';
  await payment.save();

  order.paymentStatus = 'captured';
  if (order.status === 'pending_payment') {
    order.status = 'confirmed';
    order.timeline.push({
      status: 'confirmed',
      note: 'Payment verified via Razorpay (Test Mode)',
      updatedBy: req.user._id,
    });
  }
  await order.save();

  const io = req.app.get('io');
  if (io) {
    io.to(`order:${order._id}`).emit('order:updated', {
      orderId: order._id.toString(),
      status: order.status,
      paymentStatus: order.paymentStatus,
    });
  }

  return res.status(200).json(new ApiResponse(200, { order, payment }, 'Payment verified'));
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
  return res.status(200).json(new ApiResponse(200, { orders }, 'Orders fetched'));
});

export const getMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }
  const [payment, shipment] = await Promise.all([
    Payment.findOne({ order: order._id }).lean(),
    Shipment.findOne({ order: order._id }).lean(),
  ]);
  return res
    .status(200)
    .json(new ApiResponse(200, { order, payment, shipment }, 'Order details fetched'));
});

export const getOrderInvoice = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  const settings = await SiteSettings.findOne({ key: 'default' }).lean();
  const brandName = settings?.brandName || 'Tummala Group';
  const gstNumber = settings?.gstNumber || 'GSTIN Pending';
  const supportEmail = settings?.supportEmail || 'support@tummalagroup.com';

  const formatRs = (paise) => `₹${(paise / 100).toFixed(2)}`;
  const rowsHtml = order.items
    .map(
      (i) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #e8d5c4;">${i.productName} (${i.variantSku})</td>
        <td style="padding:8px;border-bottom:1px solid #e8d5c4;">${i.quantity}</td>
        <td style="padding:8px;border-bottom:1px solid #e8d5c4;">${formatRs(i.unitPricePaise)}</td>
        <td style="padding:8px;border-bottom:1px solid #e8d5c4;">${formatRs(i.taxAmountPaise)}</td>
        <td style="padding:8px;border-bottom:1px solid #e8d5c4;text-align:right;">${formatRs(i.lineTotalPaise)}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Invoice ${order.orderNumber}</title></head>
<body style="font-family:Inter,sans-serif;color:#292421;background:#FAF7F2;padding:32px;">
  <div style="max-width:720px;margin:0 auto;background:#fff;padding:32px;border:1px solid #e8d5c4;">
    <h1 style="margin:0;font-family:Georgia,serif;">${brandName} — Tax Invoice</h1>
    <p style="font-size:12px;color:#6c615b;">GSTIN: ${gstNumber} • ${supportEmail}</p>
    <hr style="border:none;border-top:1px solid #e8d5c4;margin:16px 0;" />
    <p style="font-size:13px;"><strong>Order:</strong> ${order.orderNumber} | <strong>Date:</strong> ${new Date(order.createdAt).toLocaleDateString('en-IN')}</p>
    <p style="font-size:13px;"><strong>Bill / Ship To:</strong> ${order.shippingAddress.fullName}, ${order.shippingAddress.line1}, ${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.pincode} (${order.shippingAddress.phone})</p>
    <table style="width:100%;border-collapse:collapse;margin-top:20px;font-size:13px;">
      <thead>
        <tr style="background:#f5ebe3;text-align:left;">
          <th style="padding:8px;">Item</th><th>Qty</th><th>Unit</th><th>Incl. Tax</th><th style="text-align:right;">Total</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div style="margin-top:20px;text-align:right;font-size:13px;">
      <p>Subtotal: ${formatRs(order.pricing.subtotalPaise)}</p>
      <p>Discount: -${formatRs(order.pricing.discountPaise)}</p>
      <p>Shipping: ${formatRs(order.pricing.shippingFeePaise)}</p>
      <p style="font-size:16px;font-weight:bold;">Grand Total: ${formatRs(order.pricing.grandTotalPaise)}</p>
    </div>
  </div>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).send(html);
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (!['pending_payment', 'confirmed', 'processing'].includes(order.status)) {
    throw new ApiError(400, `Cannot cancel an order in "${order.status}" state`);
  }

  const wasPendingPayment = order.status === 'pending_payment';
  order.status = 'cancelled';
  order.timeline.push({
    status: 'cancelled',
    note: 'Cancelled by customer',
    updatedBy: req.user._id,
  });
  await order.save();

  if (wasPendingPayment) {
    const activeReservations = await StockReservation.find({
      order: order._id,
      status: 'active',
    });
    for (const resv of activeReservations) {
      await Product.updateOne(
        { _id: resv.product, 'variants.sku': resv.variantSku },
        { $inc: { 'variants.$.reservedStock': -resv.quantity } }
      );
      resv.status = 'released';
      await resv.save();
    }
  } else {
    for (const item of order.items) {
      const updatedProd = await Product.findOneAndUpdate(
        { _id: item.product, 'variants.sku': item.variantSku },
        { $inc: { 'variants.$.stock': item.quantity } },
        { new: true }
      );
      const variant = updatedProd?.variants.find((v) => v.sku === item.variantSku);
      if (variant) {
        await InventoryMovement.create({
          product: item.product,
          variantSku: item.variantSku,
          type: 'return',
          quantityDelta: item.quantity,
          previousStock: variant.stock - item.quantity,
          newStock: variant.stock,
          referenceType: 'Order',
          referenceId: order._id,
          reason: `Customer cancelled order ${order.orderNumber}`,
          performedBy: req.user._id,
        });
      }
    }
  }

  return res.status(200).json(new ApiResponse(200, { order }, 'Order cancelled'));
});

export const trackOrderPublic = asyncHandler(async (req, res) => {
  const { orderNumber, phone } = req.query;
  if (!orderNumber || !phone) {
    throw new ApiError(400, 'Order number and phone number are required');
  }

  const order = await Order.findOne({
    orderNumber: String(orderNumber).trim().toUpperCase(),
    'shippingAddress.phone': String(phone).trim(),
  })
    .select('orderNumber status paymentStatus shipmentStatus pricing timeline createdAt items.productName items.variantSku items.quantity')
    .lean();

  if (!order) {
    throw new ApiError(404, 'No matching order found');
  }

  const shipment = await Shipment.findOne({ order: order._id })
    .select('awbCode courierName trackingUrl status estimatedDeliveryAt trackingEvents')
    .lean();

  return res
    .status(200)
    .json(new ApiResponse(200, { order, shipment }, 'Order tracking fetched'));
});

export const listAdminOrders = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = status === 'pending' ? { status: { $in: PENDING_ORDER_STATUSES } } : status ? { status } : {};

  const orders = await Order.find(filter)
    .populate('user', 'name email phone')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return res.status(200).json(new ApiResponse(200, { orders }, 'Admin orders fetched'));
});

export const updateAdminOrderStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  const beforeStatus = order.status;
  order.status = status;
  order.timeline.push({
    status,
    note: note || `Status updated to ${status}`,
    updatedBy: req.user._id,
  });
  await order.save();

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'ORDER_STATUS_UPDATED',
    entityType: 'Order',
    entityId: order._id.toString(),
    before: { status: beforeStatus },
    after: { status },
    ipAddress: req.ip,
    requestId: req.id,
  });

  const io = req.app.get('io');
  if (io) {
    io.to(`order:${order._id}`).emit('order:updated', {
      orderId: order._id.toString(),
      status: order.status,
    });
  }

  return res.status(200).json(new ApiResponse(200, { order }, 'Order status updated'));
});

export const createAssistedSocialOrder = asyncHandler(async (req, res) => {
  const {
    customerEmail,
    channel,
    channelHandle = '',
    items = [],
    shippingAddress,
    paymentMethod = 'upi',
    notes = '',
  } = req.body;

  if (!['instagram', 'whatsapp'].includes(channel)) {
    throw new ApiError(400, 'Assisted social orders must use instagram or whatsapp channel');
  }
  if (!customerEmail || !Array.isArray(items) || items.length === 0 || !shippingAddress) {
    throw new ApiError(400, 'customerEmail, items, and shippingAddress are required');
  }

  const customer = await User.findOne({ email: customerEmail.toLowerCase(), isActive: true });
  if (!customer) {
    throw new ApiError(404, `Customer account not found for ${customerEmail}`);
  }

  // Build validated cart items using live DB prices & stock (never bypassing inventory or payment)
  const cartItems = [];
  for (const reqItem of items) {
    const sku = String(reqItem.variantSku || '').toUpperCase();
    const qty = Number(reqItem.quantity);
    if (!sku || !Number.isInteger(qty) || qty < 1) {
      throw new ApiError(400, 'Valid variantSku and integer quantity >= 1 required');
    }

    const product = await Product.findOne({
      status: 'published',
      'variants.sku': sku,
    }).lean();

    const variant = product?.variants.find((v) => v.sku === sku && v.isActive !== false);
    if (!product || !variant) {
      throw new ApiError(404, `Active variant ${sku} not found`);
    }

    const available = variant.stock - variant.reservedStock;
    if (available < qty) {
      throw new ApiError(409, `Insufficient stock for ${sku} (available: ${Math.max(0, available)})`);
    }

    cartItems.push({
      product: product._id,
      variantSku: sku,
      quantity: qty,
      unitPricePaise: variant.sellingPricePaise,
    });
  }

  await Cart.findOneAndUpdate(
    { user: customer._id },
    { user: customer._id, items: cartItems, appliedCouponCode: null },
    { upsert: true, new: true }
  );

  const io = req.app.get('io');
  const result = await placeOrderFromCart({
    user: customer,
    shippingAddressInput: shippingAddress,
    paymentMethod,
    channel,
    notes: `[Assisted ${channel}${channelHandle ? ` @${channelHandle}` : ''}] ${notes}`.trim(),
    io,
  });

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'ASSISTED_SOCIAL_ORDER_CREATED',
    entityType: 'Order',
    entityId: result.order._id.toString(),
    after: { channel, orderNumber: result.order.orderNumber },
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        order: result.order,
        payment: result.payment,
        gatewayOrder: result.gatewayOrder,
      },
      `Assisted ${channel} order created`
    )
  );
});
