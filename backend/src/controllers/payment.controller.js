import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { AuditLog, Order, Payment } from '../models/index.js';
import {
  commitOrderPaymentReservations,
} from '../services/order.service.js';
import {
  createRazorpayTestOrder,
  fetchRazorpayOrderPayments,
  getRazorpayKeyId,
} from '../services/razorpay.service.js';

export const initiateOrderPayment = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.paymentStatus === 'captured') {
    throw new ApiError(400, 'Order payment has already been captured');
  }

  if (order.status === 'cancelled') {
    throw new ApiError(400, 'Cannot initiate payment for a cancelled order');
  }

  let payment = await Payment.findOne({ order: order._id, status: 'created' });

  if (!payment) {
    const gatewayOrder = await createRazorpayTestOrder({
      amountPaise: order.pricing.grandTotalPaise,
      receipt: order.orderNumber,
    });

    payment = await Payment.create({
      order: order._id,
      user: req.user._id,
      gateway: 'razorpay',
      method: req.body?.method || 'upi',
      amountPaise: order.pricing.grandTotalPaise,
      currency: 'INR',
      status: 'created',
      razorpayOrderId: gatewayOrder.id,
    });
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
        keyId: getRazorpayKeyId(),
        mode: payment.razorpayOrderId?.startsWith('order_test_')
          ? 'test_simulated'
          : 'test_gateway',
      },
      'Payment session ready'
    )
  );
});

export const listAdminPayments = asyncHandler(async (req, res) => {
  const { status, method } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (method) filter.method = method;

  const payments = await Payment.find(filter)
    .populate('order', 'orderNumber status paymentStatus')
    .populate('user', 'name email')
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return res.status(200).json(new ApiResponse(200, { payments }, 'Payments fetched'));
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
