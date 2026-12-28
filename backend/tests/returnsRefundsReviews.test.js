import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import {
  AuditLog,
  InventoryMovement,
  Notification,
  Order,
  Payment,
  Product,
  Refund,
  ReturnRequest,
  Review,
  SiteSettings,
  User,
} from '../src/models/index.js';
import { signAccessToken } from '../src/utils/tokens.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Phase 15: Returns, QC Restock, Refund Limits & Verified Reviews', () => {
  it('rejects return request when product is marked non-returnable', async () => {
    const user = {
      _id: new mongoose.Types.ObjectId(),
      email: 'c@example.com',
      role: 'customer',
      isActive: true,
    };
    const token = signAccessToken(user);
    const orderId = new mongoose.Types.ObjectId();
    const prodId = new mongoose.Types.ObjectId();

    vi.spyOn(User, 'findById').mockResolvedValueOnce(user);
    vi.spyOn(Order, 'findOne').mockResolvedValue({
      _id: orderId,
      user: user._id,
      status: 'delivered',
      updatedAt: new Date(),
      items: [{ product: prodId, productName: 'Monogrammed Belt', variantSku: 'TG-M-1', quantity: 1 }],
    });
    vi.spyOn(ReturnRequest, 'findOne').mockResolvedValue(null);
    vi.spyOn(SiteSettings, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({ returnWindowDays: 7 }),
    });
    vi.spyOn(Product, 'findById').mockReturnValue({
      select: () => ({
        lean: vi.fn().mockResolvedValue({ name: 'Monogrammed Belt', isReturnable: false }),
      }),
    });

    const res = await request(app)
      .post('/api/v1/returns')
      .set('Authorization', `Bearer ${token}`)
      .send({ orderId: orderId.toString(), reason: 'Changed mind' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/non-returnable/i);
  });

  it('restocks returned items only after QC passes (inspected + qcPassed: true)', async () => {
    const admin = {
      _id: new mongoose.Types.ObjectId(),
      email: 'admin@tummalagroup.com',
      role: 'admin',
      isActive: true,
    };
    const token = signAccessToken(admin);
    const retId = new mongoose.Types.ObjectId();
    const orderId = new mongoose.Types.ObjectId();
    const prodId = new mongoose.Types.ObjectId();

    vi.spyOn(User, 'findById').mockResolvedValue(admin);
    vi.spyOn(ReturnRequest, 'findById').mockResolvedValue({
      _id: retId,
      returnNumber: 'RET-QC1',
      order: orderId,
      user: new mongoose.Types.ObjectId(),
      status: 'received',
      items: [{ variantSku: 'TG-BAG-1', quantity: 1 }],
      save: vi.fn().mockResolvedValue(true),
    });
    vi.spyOn(Order, 'findById').mockResolvedValue({
      _id: orderId,
      items: [{ product: prodId, variantSku: 'TG-BAG-1', quantity: 1 }],
      save: vi.fn().mockResolvedValue(true),
    });
    const restockSpy = vi.spyOn(Product, 'findOneAndUpdate').mockResolvedValue({
      _id: prodId,
      variants: [{ sku: 'TG-BAG-1', stock: 11 }],
    });
    vi.spyOn(InventoryMovement, 'create').mockResolvedValue({});
    vi.spyOn(AuditLog, 'create').mockResolvedValue({});
    vi.spyOn(Notification, 'create').mockResolvedValue({});

    const res = await request(app)
      .patch(`/api/v1/admin/returns/${retId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'inspected', qcPassed: true });

    expect(res.status).toBe(200);
    expect(restockSpy).toHaveBeenCalledTimes(1);
  });

  it('prevents refunds exceeding the captured payment amount', async () => {
    const admin = {
      _id: new mongoose.Types.ObjectId(),
      email: 'admin@tummalagroup.com',
      role: 'admin',
      isActive: true,
    };
    const token = signAccessToken(admin);
    const orderId = new mongoose.Types.ObjectId();
    const payId = new mongoose.Types.ObjectId();

    vi.spyOn(User, 'findById').mockResolvedValueOnce(admin);
    vi.spyOn(Order, 'findById').mockResolvedValue({
      _id: orderId,
      orderNumber: 'TG-100',
      pricing: { grandTotalPaise: 500000 },
    });
    vi.spyOn(Payment, 'findOne').mockResolvedValue({
      _id: payId,
      amountPaise: 500000,
      status: 'partially_refunded',
    });
    vi.spyOn(Refund, 'find').mockReturnValue({
      lean: vi.fn().mockResolvedValue([{ amountPaise: 300000 }]),
    });

    const res = await request(app)
      .post('/api/v1/admin/refunds')
      .set('Authorization', `Bearer ${token}`)
      .send({ orderId: orderId.toString(), amountPaise: 250000 });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/exceeds captured payment/i);
  });

  it('blocks unauthorized reviews from non-purchasers and duplicate reviews', async () => {
    const user = {
      _id: new mongoose.Types.ObjectId(),
      email: 'c@example.com',
      role: 'customer',
      isActive: true,
    };
    const token = signAccessToken(user);
    const prodId = new mongoose.Types.ObjectId();

    vi.spyOn(User, 'findById').mockResolvedValue(user);
    vi.spyOn(Product, 'findOne').mockResolvedValue({ _id: prodId, status: 'published' });

    // Non-purchaser
    vi.spyOn(Order, 'findOne').mockReturnValueOnce({
      lean: vi.fn().mockResolvedValue(null),
    });
    const unauth = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: prodId.toString(), rating: 5, comment: 'Great!' });
    expect(unauth.status).toBe(403);

    // Duplicate review
    vi.spyOn(Order, 'findOne').mockReturnValueOnce({
      lean: vi.fn().mockResolvedValue({ _id: new mongoose.Types.ObjectId() }),
    });
    vi.spyOn(Review, 'findOne').mockResolvedValueOnce({ _id: new mongoose.Types.ObjectId() });
    const dup = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: prodId.toString(), rating: 5, comment: 'Great!' });
    expect(dup.status).toBe(409);
  });
});
