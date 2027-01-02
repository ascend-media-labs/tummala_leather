import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { AuditLog, Notification, Order, Payment, Shipment, User, WebhookEvent } from '../models/index.js';
import { sendOrderEmail } from '../services/email.service.js';
import { commitOrderPaymentReservations } from '../services/order.service.js';
import { verifyRazorpayWebhookSignature } from '../services/razorpay.service.js';
import { verifyShiprocketWebhookToken } from '../services/shiprocket.service.js';

export const handleRazorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));

  const verified = verifyRazorpayWebhookSignature(rawBody, signature);
  if (!verified) {
    throw new ApiError(400, 'Invalid Razorpay webhook signature');
  }

  const payload = Buffer.isBuffer(req.body)
    ? JSON.parse(req.body.toString('utf8'))
    : req.body;

  const eventId =
    req.headers['x-razorpay-event-id'] ||
    payload?.payload?.payment?.entity?.id ||
    `${payload?.event}_${payload?.created_at}`;
  const eventType = payload?.event || 'unknown';

  // Duplicate webhook protection
  const existingEvent = await WebhookEvent.findOne({ provider: 'razorpay', eventId });
  if (existingEvent && existingEvent.status === 'processed') {
    return res
      .status(200)
      .json(new ApiResponse(200, { duplicate: true }, 'Webhook already processed'));
  }

  const webhookRecord =
    existingEvent ||
    (await WebhookEvent.create({
      provider: 'razorpay',
      eventId,
      eventType,
      payload,
      signature: String(signature),
      verified: true,
      status: 'received',
    }));

  try {
    const paymentEntity = payload?.payload?.payment?.entity;
    const razorpayOrderId = paymentEntity?.order_id;
    const razorpayPaymentId = paymentEntity?.id;

    if (eventType === 'payment.captured' && razorpayOrderId) {
      const payment = await Payment.findOne({ razorpayOrderId });
      if (payment && payment.status !== 'captured') {
        payment.razorpayPaymentId = razorpayPaymentId;
        payment.status = 'captured';
        payment.rawResponse = paymentEntity;
        await payment.save();

        const order = await Order.findById(payment.order);
        if (order) {
          // Handle late successful payment on an expired/cancelled order safely
          if (order.status === 'cancelled') {
            order.paymentStatus = 'captured';
            order.timeline.push({
              status: 'cancelled',
              note: `Late payment captured (${razorpayPaymentId}) after expiration — requires admin reconciliation`,
            });
            await order.save();

            await Notification.create({
              audience: 'admin',
              type: 'LATE_PAYMENT_CAPTURED',
              title: `Late Payment on Cancelled Order ${order.orderNumber}`,
              message: `Payment ${razorpayPaymentId} captured after reservation expiry. Review for fulfillment or refund.`,
              link: '/admin/payments',
              metadata: { orderId: order._id.toString(), razorpayPaymentId },
            });
            await AuditLog.create({
              action: 'LATE_PAYMENT_CAPTURED',
              entityType: 'Order',
              entityId: order._id.toString(),
              after: { razorpayPaymentId },
            });
          } else if (order.paymentStatus !== 'captured') {
            await commitOrderPaymentReservations({ orderId: order._id, userId: order.user });
            order.paymentStatus = 'captured';
            if (order.status === 'pending_payment') {
              order.status = 'confirmed';
              order.timeline.push({
                status: 'confirmed',
                note: `Payment captured via webhook (${razorpayPaymentId})`,
                createdAt: new Date(),
              });
            }
            await order.save();
            User.findById(order.user)
              .select('name email')
              .lean()
              .then((u) => {
                if (u?.email) {
                  return sendOrderEmail({
                    to: u.email,
                    name: u.name,
                    order,
                    event: 'confirmed',
                  });
                }
                return null;
              })
              .catch((err) => {
                console.error('[MAIL:WEBHOOK_ORDER_CONFIRMED]', err?.message || err);
              });
            await Notification.create({
              audience: 'admin',
              type: 'PAYMENT_SUCCESS',
              title: `Payment Captured: ${order.orderNumber}`,
              message: `₹${Math.round((payment.amountPaise || 0) / 100)} captured via ${payment.method || 'online'} (${razorpayPaymentId}).`,
              link: '/admin/payments',
              metadata: { orderId: order._id.toString(), razorpayPaymentId },
            }).catch(() => {});
          }
        }
      }
    } else if (eventType === 'payment.failed' && razorpayOrderId) {
      const payment = await Payment.findOne({ razorpayOrderId });
      if (payment && payment.status === 'created') {
        payment.status = 'failed';
        payment.failureReason = paymentEntity?.error_description || 'Payment failed';
        payment.rawResponse = paymentEntity;
        await payment.save();

        await Order.updateOne(
          { _id: payment.order, paymentStatus: 'created' },
          { $set: { paymentStatus: 'failed' } }
        );
        await Notification.create({
          audience: 'admin',
          type: 'PAYMENT_FAILED',
          title: 'Payment Failed',
          message: `${payment.failureReason} (Ref: ${razorpayOrderId})`,
          link: '/admin/payments?status=failed',
        }).catch(() => {});
      }
    }

    webhookRecord.status = 'processed';
    webhookRecord.processedAt = new Date();
    await webhookRecord.save();
  } catch (err) {
    webhookRecord.status = 'failed';
    webhookRecord.errorMessage = err.message;
    await webhookRecord.save();
    throw err;
  }

  return res.status(200).json(new ApiResponse(200, { processed: true }, 'Webhook processed'));
});

const SHIPROCKET_STATUS_MAP = {
  'IN TRANSIT': 'in_transit',
  'OUT FOR DELIVERY': 'out_for_delivery',
  DELIVERED: 'delivered',
  'RTO INITIATED': 'rto_initiated',
  'RTO DELIVERED': 'rto_delivered',
  CANCELED: 'cancelled',
};

export const handleShiprocketWebhook = asyncHandler(async (req, res) => {
  const token = req.headers['x-api-key'];
  if (!verifyShiprocketWebhookToken(token)) {
    throw new ApiError(401, 'Invalid Shiprocket webhook token');
  }

  const payload = Buffer.isBuffer(req.body)
    ? JSON.parse(req.body.toString('utf8'))
    : req.body;

  const awb = payload?.awb;
  const rawStatus = String(payload?.current_status || '').toUpperCase();
  const mappedStatus = SHIPROCKET_STATUS_MAP[rawStatus] || 'in_transit';

  const eventId = `${awb}_${rawStatus}_${payload?.current_timestamp || Date.now()}`;
  const existing = await WebhookEvent.findOne({ provider: 'shiprocket', eventId });
  if (existing && existing.status === 'processed') {
    return res.status(200).json(new ApiResponse(200, { duplicate: true }, 'Already processed'));
  }

  const webhookRecord =
    existing ||
    (await WebhookEvent.create({
      provider: 'shiprocket',
      eventId,
      eventType: rawStatus || 'tracking_update',
      payload,
      verified: true,
      status: 'received',
    }));

  if (awb) {
    const shipment = await Shipment.findOne({ awbCode: awb });
    if (shipment) {
      shipment.status = mappedStatus;
      if (mappedStatus === 'delivered') {
        shipment.deliveredAt = new Date();
      }
      shipment.trackingEvents.push({
        status: mappedStatus,
        location: payload?.scans?.[0]?.location || '',
        description: payload?.current_status || mappedStatus,
        timestamp: new Date(),
      });
      await shipment.save();

      const orderUpdate = { shipmentStatus: mappedStatus };
      if (mappedStatus === 'delivered') {
        orderUpdate.status = 'delivered';
      }
      await Order.updateOne({ _id: shipment.order }, { $set: orderUpdate });

      if (mappedStatus === 'rto_initiated' || mappedStatus === 'rto_delivered') {
        await Notification.create({
          audience: 'admin',
          type: 'SHIPMENT_RTO',
          title: `RTO Update (${mappedStatus}) for AWB ${awb}`,
          message: `Shipment ${awb} reported ${mappedStatus}. Review order for restocking/refund.`,
          link: '/admin/shipments',
        });
      }
    }
  }

  webhookRecord.status = 'processed';
  webhookRecord.processedAt = new Date();
  await webhookRecord.save();

  return res.status(200).json(new ApiResponse(200, { processed: true }, 'Webhook processed'));
});
