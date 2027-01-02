import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { AuditLog, Order, Payment, Refund } from '../models/index.js';
import {
  commitOrderPaymentReservations,
} from '../services/order.service.js';
import {
  createRazorpayOrder,
  fetchRazorpayOrderPayments,
  checkoutKey,
} from '../services/razorpay.service.js';

export const initiateOrderPayment = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.status !== 'pending_payment' || !['created', 'failed'].includes(order.paymentStatus)) {
    throw new ApiError(409, 'This order is not awaiting payment. Please refresh My Orders.');
  }

  const keyId = checkoutKey();
  let payment = await Payment.findOne({ order: order._id, gateway: 'razorpay' });
  if (payment && !['created', 'failed'].includes(payment.status)) {
    throw new ApiError(409, 'Payment already received or processing. Check My Orders.');
  }

  const existingId = payment?.razorpayOrderId;
  const hasGatewayOrder = existingId?.startsWith('order_') && !existingId.startsWith('order_test_');
  if (hasGatewayOrder && (payment.status === 'failed' || req.body?.retry === true)) {
    // A bank can authorize a previous attempt after the checkout window closes.
    let attempts;
    try {
      attempts = await fetchRazorpayOrderPayments(existingId);
    } catch {
      throw new ApiError(503, 'Unable to check the previous payment. Check My Orders before retrying.');
    }
    if (attempts.some((attempt) => ['authorized', 'captured', 'refunded'].includes(attempt.status))) {
      throw new ApiError(409, 'A previous payment was received or is processing. Do not pay again. Check My Orders.');
    }
  }

  if (!hasGatewayOrder) {
    const payablePaise =
      order.pricing?.codAdvancePaise > 0
        ? order.pricing.codAdvancePaise
        : order.pricing.grandTotalPaise;
    const gatewayOrder = await createRazorpayOrder({
      amountPaise: payablePaise,
      receipt: order.orderNumber,
    });

    const fields = {
      order: order._id,
      user: req.user._id,
      gateway: 'razorpay',
      method: order.pricing?.codAdvancePaise > 0 ? 'cod' : req.body?.method || 'upi',
      amountPaise: payablePaise,
      currency: 'INR',
      status: 'created',
      razorpayOrderId: gatewayOrder.id,
    };
    if (payment) {
      Object.assign(payment, fields);
      await payment.save();
    } else {
      payment = await Payment.create(fields);
    }
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        razorpayOrderId: payment.razorpayOrderId,
        amountPaise: payment.amountPaise,
        currency: 'INR',
        keyId,
        mode: keyId.startsWith('rzp_live_') ? 'live_gateway' : 'test_gateway',
      },
      'Payment session ready'
    )
  );
});

export const listAdminPayments = asyncHandler(async (req, res) => {
  const {
    status = '',
    method = '',
    gateway = '',
    settlementStatus = '',
    from = '',
    to = '',
    minAmount = '',
    maxAmount = '',
    q = '',
  } = req.query;

  const filter = {};
  if (status === 'pending') filter.status = { $in: ['created', 'authorized'] };
  else if (status) filter.status = status;
  if (method) filter.method = method;
  if (gateway) filter.gateway = gateway;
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

  const [rawPayments, refunds] = await Promise.all([
    Payment.find(filter)
      .populate('order', 'orderNumber status paymentStatus')
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean(),
    Refund ? Refund.find().lean().catch(() => []) : [],
  ]);

  const refundsByPayment = new Map();
  for (const r of refunds || []) {
    const pId = r.payment ? String(r.payment) : null;
    if (!pId) continue;
    if (!refundsByPayment.has(pId)) refundsByPayment.set(pId, []);
    refundsByPayment.get(pId).push(r);
  }

  const qLower = q.trim().toLowerCase();
  const minPaise = minAmount !== '' ? Number(minAmount) * 100 : null;
  const maxPaise = maxAmount !== '' ? Number(maxAmount) * 100 : null;

  const enriched = rawPayments
    .map((p) => {
      const pRefunds = refundsByPayment.get(String(p._id)) || [];
      const refundAmountPaise = pRefunds
        .filter((r) => r.status !== 'failed')
        .reduce((sum, r) => sum + Number(r.amountPaise || 0), 0);
      const latestRefund = pRefunds[0] || null;
      const derivedSettlement =
        p.settlementStatus ||
        (p.method === 'cod' ? 'not_applicable' : p.status === 'captured' ? 'settled' : 'pending');

      return {
        ...p,
        settlementStatus: derivedSettlement,
        refundAmountPaise,
        refundStatus: latestRefund?.status || (refundAmountPaise > 0 ? 'processed' : 'none'),
        refunds: pRefunds,
      };
    })
    .filter((p) => {
      if (settlementStatus && p.settlementStatus !== settlementStatus) return false;
      if (minPaise !== null && !Number.isNaN(minPaise) && (p.amountPaise || 0) < minPaise) {
        return false;
      }
      if (maxPaise !== null && !Number.isNaN(maxPaise) && (p.amountPaise || 0) > maxPaise) {
        return false;
      }
      if (qLower) {
        const hay = [
          p._id,
          p.order?.orderNumber,
          p.razorpayPaymentId,
          p.razorpayOrderId,
          p.user?.name,
          p.user?.email,
          p.user?.phone,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });

  const summary = {
    totalTransactions: enriched.length,
    capturedAmountPaise: enriched
      .filter((p) => ['captured', 'partially_refunded'].includes(p.status))
      .reduce((sum, p) => sum + Number(p.amountPaise || 0), 0),
    pendingCount: enriched.filter((p) => ['created', 'authorized'].includes(p.status)).length,
    failedCount: enriched.filter((p) => p.status === 'failed').length,
    refundedAmountPaise: enriched.reduce((sum, p) => sum + Number(p.refundAmountPaise || 0), 0),
    totalGatewayFeesPaise: enriched.reduce((sum, p) => sum + Number(p.gatewayFeePaise || 0), 0),
  };

  return res.status(200).json(new ApiResponse(200, { payments: enriched, summary }, 'Payments fetched'));
});

export const reconcilePendingPayments = asyncHandler(async (req, res) => {
  const pendingPayments = await Payment.find({
    gateway: 'razorpay',
    status: 'created',
    razorpayOrderId: { $exists: true, $ne: null },
  }).limit(25);

  let reconciledCount = 0;

  for (const payment of pendingPayments) {
    if (payment.razorpayOrderId.startsWith('order_test_')) continue;

    const gatewayItems = await fetchRazorpayOrderPayments(payment.razorpayOrderId);
    const captured = gatewayItems.find((p) => p.status === 'captured');

    if (captured) {
      payment.razorpayPaymentId = captured.id;
      payment.status = 'captured';
      await payment.save();

      const order = await Order.findById(payment.order);
      if (order && order.paymentStatus !== 'captured') {
        await commitOrderPaymentReservations({ orderId: order._id, userId: req.user._id });
        order.paymentStatus = 'captured';
        if (order.status === 'pending_payment') {
          order.status = 'confirmed';
          order.timeline.push({
            status: 'confirmed',
            note: 'Payment reconciled via Razorpay API',
            createdAt: new Date(),
            updatedBy: req.user._id,
          });
        }
        await order.save();
        reconciledCount += 1;
      }
    }
  }

  await AuditLog.create({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'PAYMENTS_RECONCILED',
    entityType: 'Payment',
    after: { checked: pendingPayments.length, reconciledCount },
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      { checked: pendingPayments.length, reconciledCount },
      'Payment reconciliation complete'
    )
  );
});
