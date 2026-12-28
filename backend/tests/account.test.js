import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import {
  Notification,
  Order,
  Product,
  ReturnRequest,
  SiteSettings,
  User,
} from '../src/models/index.js';
import { signAccessToken } from '../src/utils/tokens.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Customer Account Ownership, Returns & Invoice APIs', () => {
  it('enforces order ownership on GET /api/v1/orders/:id/invoice', async () => {
    const userA = {
      _id: new mongoose.Types.ObjectId(),
      email: 'a@example.com',
      role: 'customer',
      isActive: true,
    };
    const tokenA = signAccessToken(userA);
    const otherOrderId = new mongoose.Types.ObjectId();

    vi.spyOn(User, 'findById').mockResolvedValueOnce(userA);
    // Order.findOne({ _id: otherOrderId, user: userA._id }) returns null
    vi.spyOn(Order, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    });

    const res = await request(app)
      .get(`/api/v1/orders/${otherOrderId}/invoice`)
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(404);
  });

  it('rejects return requests for non-delivered orders', async () => {
    const user = {
      _id: new mongoose.Types.ObjectId(),
      email: 'c@example.com',
      role: 'customer',
      isActive: true,
    };
    const token = signAccessToken(user);
    const orderId = new mongoose.Types.ObjectId();

    vi.spyOn(User, 'findById').mockResolvedValueOnce(user);
    vi.spyOn(Order, 'findOne').mockResolvedValue({
      _id: orderId,
      user: user._id,
      status: 'shipped',
    });

    const res = await request(app)
      .post('/api/v1/returns')
      .set('Authorization', `Bearer ${token}`)
      .send({ orderId: orderId.toString(), reason: 'Changed mind' });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Only delivered orders/i);
  });

  it('allows return requests for eligible delivered orders within return window', async () => {
    const user = {
      _id: new mongoose.Types.ObjectId(),
      email: 'c@example.com',
      role: 'customer',
      isActive: true,
    };
    const token = signAccessToken(user);
    const orderId = new mongoose.Types.ObjectId();

    vi.spyOn(User, 'findById').mockResolvedValueOnce(user);
    const orderSave = vi.fn().mockResolvedValue(true);
    vi.spyOn(Order, 'findOne').mockResolvedValue({
      _id: orderId,
      user: user._id,
      status: 'delivered',
      updatedAt: new Date(),
      items: [{ variantSku: 'TG-1', quantity: 1, unitPricePaise: 250000 }],
      timeline: [],
      save: orderSave,
    });
    vi.spyOn(SiteSettings, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({ returnWindowDays: 7 }),
    });
    vi.spyOn(Product, 'findById').mockReturnValue({
      select: () => ({
        lean: vi.fn().mockResolvedValue({ name: 'Tote', isReturnable: true }),
      }),
    });
    vi.spyOn(ReturnRequest, 'findOne').mockResolvedValue(null);
    vi.spyOn(ReturnRequest, 'create').mockImplementation(async (doc) => ({
      _id: new mongoose.Types.ObjectId(),
      ...doc,
    }));
    vi.spyOn(Notification, 'create').mockResolvedValue({});

    const res = await request(app)
      .post('/api/v1/returns')
      .set('Authorization', `Bearer ${token}`)
      .send({ orderId: orderId.toString(), reason: 'Size mismatch' });

    expect(res.status).toBe(201);
    expect(res.body.data.returnRequest.status).toBe('requested');
    expect(orderSave).toHaveBeenCalledTimes(1);
  });

  it('enforces ownership when marking a customer notification as read', async () => {
    const user = {
      _id: new mongoose.Types.ObjectId(),
      email: 'c@example.com',
      role: 'customer',
      isActive: true,
    };
    const token = signAccessToken(user);
    const notifId = new mongoose.Types.ObjectId();

    vi.spyOn(User, 'findById').mockResolvedValueOnce(user);
    vi.spyOn(Notification, 'findOneAndUpdate').mockResolvedValue(null);

    const res = await request(app)
      .patch(`/api/v1/notifications/${notifId}/read`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(404);
  });
});
