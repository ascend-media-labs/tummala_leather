import crypto from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { AuditLog, Notification, Order, Payment, User, WebhookEvent } from '../src/models/index.js';
import { signAccessToken } from '../src/utils/tokens.js';

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.RAZORPAY_WEBHOOK_SECRET;
  delete process.env.RAZORPAY_KEY_SECRET;
});

describe('Razorpay Test Mode, Webhooks, Idempotency & Late Payments', () => {
  it('verifies raw-body webhook signature and rejects invalid signatures', async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret_123';

    const payload = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_123', order_id: 'order_123' } } },
    });

    const badRes = await request(app)
      .post('/api/v1/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('X-Razorpay-Signature', 'invalid_sig')
      .send(payload);

    expect(badRes.status).toBe(400);
    expect(badRes.body.message).toMatch(/Invalid Razorpay webhook signature/i);
  });

  it('prevents duplicate webhook processing via WebhookEvent idempotency', async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret_123';

    const payload = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_dup_1', order_id: 'order_dup_1' } } },
    });
    const sig = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(Buffer.from(payload))
      .digest('hex');

    vi.spyOn(WebhookEvent, 'findOne').mockResolvedValue({
      eventId: 'pay_dup_1',
      status: 'processed',
    });

    const res = await request(app)
      .post('/api/v1/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('X-Razorpay-Signature', sig)
      .send(payload);

    expect(res.status).toBe(200);
    expect(res.body.data.duplicate).toBe(true);
  });

  it('flags late successful payment on a cancelled/expired order for admin reconciliation', async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret_123';
    const orderId = new mongoose.Types.ObjectId();

    const payload = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_late_1', order_id: 'order_late_1' } } },
    });
    const sig = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(Buffer.from(payload))
      .digest('hex');

    vi.spyOn(WebhookEvent, 'findOne').mockResolvedValue(null);
    const webhookSave = vi.fn().mockResolvedValue(true);
    vi.spyOn(WebhookEvent, 'create').mockResolvedValue({
      status: 'received',
      save: webhookSave,
    });

    const paymentSave = vi.fn().mockResolvedValue(true);
    vi.spyOn(Payment, 'findOne').mockResolvedValue({
      _id: new mongoose.Types.ObjectId(),
      order: orderId,
      status: 'created',
      save: paymentSave,
    });

    const orderSave = vi.fn().mockResolvedValue(true);
    vi.spyOn(Order, 'findById').mockResolvedValue({
      _id: orderId,
      orderNumber: 'TG-LATE-01',
      status: 'cancelled',
      paymentStatus: 'failed',
      timeline: [],
      save: orderSave,
    });

    const notifySpy = vi.spyOn(Notification, 'create').mockResolvedValue({});
    const auditSpy = vi.spyOn(AuditLog, 'create').mockResolvedValue({});

    const res = await request(app)
      .post('/api/v1/webhooks/razorpay')
      .set('Content-Type', 'application/json')
      .set('X-Razorpay-Signature', sig)
      .send(payload);

    expect(res.status).toBe(200);
    expect(notifySpy).toHaveBeenCalledTimes(1);
    expect(auditSpy).toHaveBeenCalledTimes(1);
    expect(orderSave).toHaveBeenCalledTimes(1);
  });

  it('enforces admin RBAC on /api/v1/admin/payments', async () => {
    const customer = {
      _id: new mongoose.Types.ObjectId(),
      email: 'c@example.com',
      role: 'customer',
      isActive: true,
    };
    const token = signAccessToken(customer);
    vi.spyOn(User, 'findById').mockResolvedValueOnce(customer);

    const res = await request(app)
      .get('/api/v1/admin/payments')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
  });
});
