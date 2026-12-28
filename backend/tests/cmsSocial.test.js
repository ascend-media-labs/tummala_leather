import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { AuditLog, Product, SiteSettings, User } from '../src/models/index.js';
import { sendWhatsAppTemplateMessage } from '../src/services/whatsapp.service.js';
import { signAccessToken } from '../src/utils/tokens.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Phase 17: CMS & Social Commerce Integration', () => {
  it('GET /api/v1/storefront/cms returns public CMS payload gracefully', async () => {
    const res = await request(app).get('/api/v1/storefront/cms');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.brandName).toBe('Tummala Group');
  });

  it('allows admin to update CMS settings and logs AuditLog', async () => {
    const admin = {
      _id: new mongoose.Types.ObjectId(),
      email: 'admin@tummalagroup.com',
      role: 'admin',
      isActive: true,
    };
    const token = signAccessToken(admin);

    vi.spyOn(User, 'findById').mockResolvedValueOnce(admin);
    vi.spyOn(SiteSettings, 'findOne').mockResolvedValueOnce(null);
    vi.spyOn(SiteSettings, 'findOneAndUpdate').mockResolvedValue({
      _id: new mongoose.Types.ObjectId(),
      announcementBar: { text: 'New Monsoon Leather Edit', isActive: true },
    });
    const auditSpy = vi.spyOn(AuditLog, 'create').mockResolvedValue({});

    const res = await request(app)
      .patch('/api/v1/admin/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({ announcementBar: { text: 'New Monsoon Leather Edit', isActive: true } });

    expect(res.status).toBe(200);
    expect(res.body.data.settings.announcementBar.text).toBe('New Monsoon Leather Edit');
    expect(auditSpy).toHaveBeenCalledTimes(1);
  });

  it('enforces inventory & channel rules on assisted social orders', async () => {
    const admin = {
      _id: new mongoose.Types.ObjectId(),
      email: 'admin@tummalagroup.com',
      role: 'admin',
      isActive: true,
    };
    const customer = {
      _id: new mongoose.Types.ObjectId(),
      email: 'buyer@example.com',
      role: 'customer',
      isActive: true,
    };
    const token = signAccessToken(admin);

    vi.spyOn(User, 'findById').mockResolvedValue(admin);
    const badChannel = await request(app)
      .post('/api/v1/admin/orders/assisted')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerEmail: 'buyer@example.com',
        channel: 'website',
        items: [{ variantSku: 'TG-1', quantity: 1 }],
        shippingAddress: {
          fullName: 'Buyer',
          phone: '9876543210',
          line1: '10 Road',
          city: 'Hyd',
          state: 'TS',
          pincode: '500033',
        },
      });
    expect(badChannel.status).toBe(400);

    vi.spyOn(User, 'findOne').mockResolvedValueOnce(customer);
    vi.spyOn(Product, 'findOne').mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: new mongoose.Types.ObjectId(),
        variants: [{ sku: 'TG-1', stock: 1, reservedStock: 1, sellingPricePaise: 100000, isActive: true }],
      }),
    });

    const outOfStock = await request(app)
      .post('/api/v1/admin/orders/assisted')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerEmail: 'buyer@example.com',
        channel: 'whatsapp',
        items: [{ variantSku: 'TG-1', quantity: 1 }],
        shippingAddress: {
          fullName: 'Buyer',
          phone: '9876543210',
          line1: '10 Road',
          city: 'Hyd',
          state: 'TS',
          pincode: '500033',
        },
      });
    expect(outOfStock.status).toBe(409);
    expect(outOfStock.body.message).toMatch(/Insufficient stock/i);
  });

  it('does not send WhatsApp Cloud API messages without user consent', async () => {
    const res = await sendWhatsAppTemplateMessage({
      toPhone: '9876543210',
      templateName: 'order_confirmed',
      consent: false,
    });
    expect(res.sent).toBe(false);
    expect(res.reason).toBe('no_user_consent');
  });
});
