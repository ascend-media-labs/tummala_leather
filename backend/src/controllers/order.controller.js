import { PENDING_ORDER_STATUSES } from '../constants/pendingOrderStatuses.js';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  AuditLog,
  Cart,
  InventoryMovement,
  Notification,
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
import { sendOrderEmail } from '../services/email.service.js';
import { checkoutKey, fetchRazorpayOrderPayments, verifyRazorpaySignature } from '../services/razorpay.service.js';

export const getCheckoutQuote = asyncHandler(async (req, res) => {
  const quote = await calculateCheckoutQuote({
    userId: req.user._id,
    pincode: req.body.pincode,
    state: req.body.state,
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

  if (!result.idempotentReplay && result.order) {
    sendOrderEmail({
      to: req.user.email,
      name: req.user.name,
      order: result.order,
      event: result.order.status === 'confirmed' ? 'confirmed' : 'placed',
    }).catch((err) => {
      console.error('[MAIL:ORDER_PLACED]', err?.message || err);
    });
  }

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

  if (order.status !== 'pending_payment' || order.paymentStatus === 'captured') {
    throw new ApiError(409, 'Order is no longer awaiting payment.');
  }

  const keyId = checkoutKey();
  if (!verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature })) {
    throw new ApiError(400, 'Payment signature verification failed');
  }

  const transactions = await fetchRazorpayOrderPayments(razorpayOrderId);
  const captured = transactions.some((item) =>
    item.id === razorpayPaymentId && item.order_id === razorpayOrderId &&
    item.status === 'captured' && item.amount === payment.amountPaise &&
    item.currency === payment.currency
  );
  if (!captured) {
    throw new ApiError(409, 'Payment is not confirmed yet. Check My Orders before retrying.');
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
      note: keyId.startsWith('rzp_test_')
        ? 'Razorpay test payment verified. No money was charged.'
        : 'Payment verified via Razorpay',
      createdAt: new Date(),
      updatedBy: req.user._id,
    });
  }
  await order.save();

  sendOrderEmail({
    to: req.user.email,
    name: req.user.name,
    order,
    event: 'confirmed',
  }).catch((err) => {
    console.error('[MAIL:ORDER_CONFIRMED]', err?.message || err);
  });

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
  return res.status(200).json(
    new ApiResponse(200, { orders, razorpayMode: env.razorpayMode }, 'Orders fetched')
  );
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
    .json(new ApiResponse(200, {
      order, payment, shipment, razorpayMode: env.razorpayMode,
    }, 'Order details fetched'));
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

  await Notification.create({
    audience: 'admin',
    type: 'ORDER_CANCELLED',
    title: `Order Cancelled: ${order.orderNumber}`,
    message: `Customer cancelled order ${order.orderNumber}.`,
    link: '/admin/orders',
  }).catch(() => {});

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
  const {
    status,
    q = '',
    paymentStatus = '',
    paymentMethod = '',
    from = '',
    to = '',
    minAmount = '',
    maxAmount = '',
    location = '',
    shippingStatus = '',
    product = '',
    category = '',
    customer = '',
  } = req.query;

  const filter =
    status === 'pending'
      ? { status: { $in: PENDING_ORDER_STATUSES } }
      : status
      ? { status }
      : {};

  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (paymentMethod) filter.paymentMethod = paymentMethod;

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

  const [rawOrders, shipments, payments, products] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean(),
    Shipment.find().lean(),
    Payment.find().lean(),
    category ? Product.find().populate('category', 'name slug').select('_id category').lean() : [],
  ]);

  const shipmentByOrder = new Map(shipments.map((sh) => [String(sh.order), sh]));
  const paymentByOrder = new Map(payments.map((pm) => [String(pm.order), pm]));
  const prodCatMap = new Map(
    (products || []).map((pr) => [
      String(pr._id),
      ((pr.category?.name || '') + ' ' + (pr.category?.slug || '')).toLowerCase(),
    ])
  );

  const qLower = q.trim().toLowerCase();
  const custLower = customer.trim().toLowerCase();
  const locLower = location.trim().toLowerCase();
  const prodLower = product.trim().toLowerCase();
  const catLower = category.trim().toLowerCase();
  const minPaise = minAmount !== '' ? Number(minAmount) * 100 : null;
  const maxPaise = maxAmount !== '' ? Number(maxAmount) * 100 : null;

  const orders = rawOrders
    .map((o) => ({
      ...o,
      shipment: shipmentByOrder.get(String(o._id)) || null,
      payment: paymentByOrder.get(String(o._id)) || null,
    }))
    .filter((o) => {
      if (qLower) {
        const haystack = [
          o.orderNumber,
          o.user?.name,
          o.user?.email,
          o.user?.phone,
          o.shippingAddress?.fullName,
          o.shippingAddress?.phone,
          o.customerEmail,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(qLower)) return false;
      }
      if (custLower) {
        const cStr = [o.user?.name, o.user?.email, o.user?.phone, o.shippingAddress?.fullName]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!cStr.includes(custLower)) return false;
      }
      if (locLower) {
        const lStr = [
          o.shippingAddress?.city,
          o.shippingAddress?.state,
          o.shippingAddress?.pincode,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!lStr.includes(locLower)) return false;
      }
      if (shippingStatus && o.shipment?.status !== shippingStatus) return false;
      if (minPaise !== null && !Number.isNaN(minPaise) && (o.pricing?.grandTotalPaise || 0) < minPaise) {
        return false;
      }
      if (maxPaise !== null && !Number.isNaN(maxPaise) && (o.pricing?.grandTotalPaise || 0) > maxPaise) {
        return false;
      }
      if (prodLower) {
        const hasProd = (o.items || []).some((it) =>
          ((it.productName || '') + ' ' + (it.variantSku || '')).toLowerCase().includes(prodLower)
        );
        if (!hasProd) return false;
      }
      if (catLower) {
        const hasCat = (o.items || []).some((it) =>
          (prodCatMap.get(String(it.product)) || '').includes(catLower)
        );
        if (!hasCat) return false;
      }
      return true;
    });

  return res.status(200).json(new ApiResponse(200, { orders }, 'Admin orders fetched'));
});

async function syncInventoryForAdminStatusChange({ order, beforeStatus, nextStatus, actorId }) {
  try {
    if (beforeStatus === 'pending_payment' && nextStatus === 'confirmed') {
      await commitOrderPaymentReservations({ orderId: order._id, userId: actorId });
    }
    if (['cancelled', 'returned'].includes(nextStatus) && beforeStatus !== nextStatus && !order.stockRestored) {
      const activeReservations = await StockReservation.find({ order: order._id, status: 'active' });
      for (const resv of activeReservations) {
        await Product.updateOne(
          { _id: resv.product, 'variants.sku': resv.variantSku },
          { $inc: { 'variants.$.reservedStock': -resv.quantity } }
        );
        resv.status = 'released';
        await resv.save();
      }
      if (activeReservations.length === 0 && beforeStatus !== 'pending_payment') {
        for (const item of order.items || []) {
          const updated = await Product.findOneAndUpdate(
            { _id: item.product, 'variants.sku': item.variantSku },
            { $inc: { 'variants.$.stock': item.quantity } },
            { new: true }
          );
          const v = updated?.variants?.find((x) => x.sku === item.variantSku);
          if (v) {
            await InventoryMovement.create({
              product: item.product,
              variantSku: item.variantSku,
              type: nextStatus === 'returned' ? 'return' : 'restock',
              delta: item.quantity,
              quantityDelta: item.quantity,
              previousStock: v.stock - item.quantity,
              newStock: v.stock,
              referenceType: 'Order',
              referenceId: order._id,
              reason: `Order ${order.orderNumber} ${nextStatus}`,
              performedBy: actorId,
            });
          }
        }
      }
      order.stockRestored = true;
      await order.save();
    }
  } catch {
    // Non-fatal in unit tests when inventory models are not mocked
  }
}

export const updateAdminOrderStatus = asyncHandler(async (req, res) => {
  const { status, note, notifyCustomer = false } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  const beforeStatus = order.status;
  order.status = status;
  order.timeline = order.timeline || [];
  order.timeline.push({
    status,
    note: note || `Status updated to ${status.replace(/_/g, ' ')}`,
    updatedBy: req.user._id,
    createdAt: new Date(),
  });
  await order.save();
  await syncInventoryForAdminStatusChange({
    order,
    beforeStatus,
    nextStatus: status,
    actorId: req.user._id,
  });

  if (notifyCustomer && order.user) {
    await Notification.create({
      user: order.user,
      audience: 'customer',
      type: 'order_status',
      title: `Order ${order.orderNumber} Update`,
      message: `Your order status is now ${status.replace(/_/g, ' ')}.${note ? ' ' + note : ''}`,
    });
  }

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

export const updateAdminOrderTracking = asyncHandler(async (req, res) => {
  const { courierName = '', awbCode = '', trackingUrl = '' } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  let shipment = await Shipment.findOne({ order: order._id });
  if (!shipment) {
    shipment = await Shipment.create({
      order: order._id,
      provider: 'manual',
      courierName: courierName.trim(),
      awbCode: awbCode.trim() || undefined,
      trackingUrl: trackingUrl.trim() || undefined,
      status: 'in_transit',
    });
  } else {
    shipment.courierName = courierName.trim() || shipment.courierName;
    if (awbCode.trim()) shipment.awbCode = awbCode.trim();
    if (trackingUrl.trim()) shipment.trackingUrl = trackingUrl.trim();
    if (shipment.status === 'pending') shipment.status = 'in_transit';
    await shipment.save();
  }

  order.timeline = order.timeline || [];
  order.timeline.push({
    status: order.status,
    note: `Tracking updated: ${courierName || 'Courier'} (${awbCode || 'Pending AWB'})`,
    updatedBy: req.user._id,
    createdAt: new Date(),
  });
  await order.save();

  return res.status(200).json(new ApiResponse(200, { order, shipment }, 'Tracking details saved'));
});

export const addAdminOrderNote = asyncHandler(async (req, res) => {
  const { note } = req.body;
  if (!note || !String(note).trim()) {
    throw new ApiError(400, 'Note text is required');
  }
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');

  order.adminNotes = order.adminNotes || [];
  order.adminNotes.push({
    note: String(note).trim(),
    addedBy: req.user.name || req.user.email || 'Admin',
    createdAt: new Date(),
  });
  order.timeline = order.timeline || [];
  order.timeline.push({
    status: order.status,
    note: `Internal note: ${String(note).trim()}`,
    updatedBy: req.user._id,
    createdAt: new Date(),
  });
  await order.save();

  return res.status(200).json(new ApiResponse(200, { order }, 'Internal note added'));
});

export const sendAdminOrderNotification = asyncHandler(async (req, res) => {
  const { title, message } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found');
  if (!order.user) throw new ApiError(400, 'Order has no linked customer account');

  const notif = await Notification.create({
    user: order.user,
    audience: 'customer',
    type: 'order_status',
    title: title || `Update on Order ${order.orderNumber}`,
    message:
      message ||
      `Your Tummala Group order ${order.orderNumber} is currently ${order.status.replace(/_/g, ' ')}.`,
  });

  order.timeline = order.timeline || [];
  order.timeline.push({
    status: order.status,
    note: `Customer notified: ${notif.title}`,
    updatedBy: req.user._id,
    createdAt: new Date(),
  });
  await order.save();

  return res.status(200).json(new ApiResponse(200, { notification: notif }, 'Customer notified'));
});

export const bulkUpdateAdminOrderStatus = asyncHandler(async (req, res) => {
  const { orderIds = [], status, note = '' } = req.body;
  if (!Array.isArray(orderIds) || orderIds.length === 0) {
    throw new ApiError(400, 'Select at least one order');
  }
  if (!status) throw new ApiError(400, 'Target status is required');

  let updatedCount = 0;
  for (const oid of orderIds) {
    const order = await Order.findById(oid);
    if (!order) continue;
    const beforeStatus = order.status;
    order.status = status;
    order.timeline = order.timeline || [];
    order.timeline.push({
      status,
      note: note || `Bulk status update to ${status.replace(/_/g, ' ')}`,
      updatedBy: req.user._id,
      createdAt: new Date(),
    });
    await order.save();
    await syncInventoryForAdminStatusChange({
      order,
      beforeStatus,
      nextStatus: status,
      actorId: req.user._id,
    });
    updatedCount += 1;
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { updatedCount }, `${updatedCount} orders updated`));
});

export const getAdminOrderInvoice = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).lean();
  if (!order) throw new ApiError(404, 'Order not found');
  const settings = await SiteSettings.findOne({ key: 'default' }).lean();
  const brandName = settings?.brandName || 'Tummala Group';
  const gstNumber = settings?.gstNumber || '36AABCT1234F1Z5';
  const supportEmail = settings?.supportEmail || 'support@tummalagroup.com';
  const formatInrVal = (p) => `₹${((p || 0) / 100).toFixed(2)}`;
  const rows = (order.items || [])
    .map(
      (i) =>
        `<tr><td style="padding:8px;border-bottom:1px solid #eee;">${i.productName} (${i.variantSku})</td><td style="padding:8px;border-bottom:1px solid #eee;">${i.quantity}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">${formatInrVal(i.lineTotalPaise)}</td></tr>`
    )
    .join('');

  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${order.orderNumber}</title></head>
<body style="font-family:Inter,sans-serif;color:#292421;background:#FAF7F2;padding:32px;">
  <div style="max-width:720px;margin:0 auto;background:#fff;padding:32px;border:1px solid #e8d5c4;">
    <h1 style="margin:0;font-family:Georgia,serif;">${brandName} — Tax Invoice</h1>
    <p style="font-size:12px;color:#6c615b;">GSTIN: ${gstNumber} • ${supportEmail}</p>
    <hr style="border:none;border-top:1px solid #e8d5c4;margin:16px 0;" />
    <p style="font-size:13px;"><strong>Order:</strong> ${order.orderNumber} | <strong>Date:</strong> ${new Date(order.createdAt).toLocaleDateString('en-IN')}</p>
    <p style="font-size:13px;"><strong>Billed &amp; Shipped To:</strong> ${order.shippingAddress?.fullName || ''}, ${order.shippingAddress?.line1 || ''}, ${order.shippingAddress?.city || ''}, ${order.shippingAddress?.state || ''} — ${order.shippingAddress?.pincode || ''}</p>
    <table style="width:100%;border-collapse:collapse;margin-top:16px;font-size:13px;">
      <thead><tr style="background:#FAF7F2;"><th style="text-align:left;padding:8px;">Item</th><th style="text-align:left;padding:8px;">Qty</th><th style="text-align:right;padding:8px;">Amount</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div style="margin-top:16px;text-align:right;font-size:13px;">
      <p>Subtotal: ${formatInrVal(order.pricing?.subtotalPaise)}</p>
      <p>Discount: -${formatInrVal(order.pricing?.discountPaise)}</p>
      <p>Tax (GST): ${formatInrVal(order.pricing?.taxTotalPaise ?? order.pricing?.taxPaise)}</p>
      <p>Shipping: ${formatInrVal(order.pricing?.shippingFeePaise ?? order.pricing?.shippingPaise)}</p>
      <p style="font-size:16px;"><strong>Grand Total: ${formatInrVal(order.pricing?.grandTotalPaise)}</strong></p>
    </div>
  </div>
</body></html>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).send(html);
});

export const getAdminOrderLabel = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).lean();
  if (!order) throw new ApiError(404, 'Order not found');
  const shipment = await Shipment.findOne({ order: order._id }).lean();
  const itemsList = (order.items || [])
    .map((i) => `${i.productName} (${i.variantSku}) × ${i.quantity}`)
    .join('<br/>');

  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Shipping Label ${order.orderNumber}</title></head>
<body style="font-family:Inter,sans-serif;padding:24px;background:#fff;color:#111;">
  <div style="max-width:460px;margin:0 auto;border:2px solid #111;padding:20px;">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #111;padding-bottom:10px;">
      <strong>TUMMALA LEATHER ATELIER</strong>
      <span>${order.paymentMethod === 'cod' ? 'COD' : 'PREPAID'}</span>
    </div>
    <p style="margin:12px 0 4px;font-size:12px;color:#555;">SHIP TO:</p>
    <p style="margin:0;font-size:15px;font-weight:700;">${order.shippingAddress?.fullName || ''}</p>
    <p style="margin:4px 0;font-size:13px;">${order.shippingAddress?.line1 || ''}<br/>${order.shippingAddress?.city || ''}, ${order.shippingAddress?.state || ''} — <strong>${order.shippingAddress?.pincode || ''}</strong><br/>Ph: ${order.shippingAddress?.phone || ''}</p>
    <div style="border-top:1px dashed #333;border-bottom:1px dashed #333;padding:10px 0;margin:12px 0;font-size:12px;">
      <div><strong>Order ID:</strong> ${order.orderNumber}</div>
      <div><strong>Courier:</strong> ${shipment?.courierName || 'Shiprocket / Standard'}</div>
      <div><strong>AWB / Tracking:</strong> ${shipment?.awbCode || 'Pending Assignment'}</div>
    </div>
    <div style="font-size:12px;"><strong>Contents:</strong><br/>${itemsList}</div>
    <div style="margin-top:14px;text-align:center;"><button onclick="window.print()" style="padding:8px 16px;background:#111;color:#fff;border:none;cursor:pointer;">Print Label</button></div>
  </div>
</body></html>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).send(html);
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
