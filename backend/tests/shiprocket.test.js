import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import axios from 'axios';
import app from '../src/app.js';
import {
  Notification,
  Order,
  Shipment,
  User,
  WebhookEvent,
} from '../src/models/index.js';
import {
  clearShiprocketTokenCache,
  getShiprocketToken,
} from '../src/services/shiprocket.service.js';
import { signAccessToken } from '../src/utils/tokens.js';

afterEach(() => {
  vi.restoreAllMocks();
  clearShiprocketTokenCache();
  delete process.env.SHIPROCKET_EMAIL;
  delete process.env.SHIPROCKET_PASSWORD;
  delete process.env.SHIPROCKET_WEBHOOK_TOKEN;
});

describe('Shiprocket Integration, Duplicate Prevention & RTO Webhooks', () => {
  it('caches Shiprocket auth token and reuses it across calls', async () => {
    process.env.SHIPROCKET_EMAIL = 'ops@tummalagroup.com';
    process.env.SHIPROCKET_PASSWORD = 'secret';

    const postSpy = vi.spyOn(axios, 'post').mockResolvedValue({
      data: { token: 'sr_cached_token_123' },
    });

    const t1 = await getShiprocketToken();
    const t2 = await getShiprocketToken();

    expect(t1).toBe('sr_cached_token_123');
    expect(t2).toBe('sr_cached_token_123');
    expect(postSpy).toHaveBeenCalledTimes(1);
  });

  it('prevents shipment creation for ineligible pending_payment orders', async () => {
    const admin = {
      _id: new mongoose.Types.ObjectId(),
      email: 'admin@tummalagroup.com',
      role: 'admin',
      isActive: true,
    };
    const token = signAccessToken(admin);
    const orderId = new mongoose.Types.ObjectId();

    vi.spyOn(User, 'findById').mockResolvedValueOnce(admin);
    vi.spyOn(Order, 'findById').mockReturnValue({
      populate: vi.fn().mockResolvedValue({
        _id: orderId,
        orderNumber: 'TG-UNPAID-1',
        status: 'pending_payment',
        paymentStatus: 'created',
      }),
    });
    vi.spyOn(Shipment, 'findOne').mockResolvedValue(null);

    const res = await request(app)
      .post(`/api/v1/admin/shipments/orders/${orderId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/not eligible/i);
  });

  it('prevents duplicate shipments during API retries (idempotent)', async () => {
    const admin = {
      _id: new mongoose.Types.ObjectId(),
      email: 'admin@tummalagroup.com',
      role: 'admin',
      isActive: true,
    };
    const token = signAccessToken(admin);
    const orderId = new mongoose.Types.ObjectId();

    vi.spyOn(User, 'findById').mockResolvedValueOnce(admin);
    vi.spyOn(Order, 'findById').mockReturnValue({
      populate: vi.fn().mockResolvedValue({
        _id: orderId,
        orderNumber: 'TG-CONF-1',
        status: 'confirmed',
        paymentStatus: 'captured',
      }),
    });
    vi.spyOn(Shipment, 'findOne').mockResolvedValue({
      _id: new mongoose.Types.ObjectId(),
      order: orderId,
      shipmentId: 'SR_SHP_EXISTING',
      status: 'pending',
    });

    const res = await request(app)
      .post(`/api/v1/admin/shipments/orders/${orderId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.idempotent).toBe(true);
    expect(res.body.data.shipment.shipmentId).toBe('SR_SHP_EXISTING');
  });

  it('handles authenticated Shiprocket RTO webhook and notifies admin', async () => {
    process.env.SHIPROCKET_WEBHOOK_TOKEN = 'sr_hook_secret';
    const orderId = new mongoose.Types.ObjectId();

    vi.spyOn(WebhookEvent, 'findOne').mockResolvedValue(null);
    vi.spyOn(WebhookEvent, 'create').mockResolvedValue({
      status: 'received',
      save: vi.fn().mockResolvedValue(true),
    });

    const shipmentSave = vi.fn().mockResolvedValue(true);
    vi.spyOn(Shipment, 'findOne').mockResolvedValue({
      _id: new mongoose.Types.ObjectId(),
      order: orderId,
      awbCode: 'AWB123456',
      status: 'in_transit',
      trackingEvents: [],
      save: shipmentSave,
    });
    const orderSpy = vi.spyOn(Order, 'updateOne').mockResolvedValue({ modifiedCount: 1 });
    const notifySpy = vi.spyOn(Notification, 'create').mockResolvedValue({});

    const res = await request(app)
      .post('/api/v1/webhooks/shiprocket')
      .set('X-Api-Key', 'sr_hook_secret')
      .send({
        awb: 'AWB123456',
        current_status: 'RTO INITIATED',
        current_timestamp: '2026-12-24 16:00:00',
      });

    expect(res.status).toBe(200);
    expect(shipmentSave).toHaveBeenCalledTimes(1);
    expect(orderSpy).toHaveBeenCalledTimes(1);
    expect(notifySpy).toHaveBeenCalledTimes(1);
  });
});
