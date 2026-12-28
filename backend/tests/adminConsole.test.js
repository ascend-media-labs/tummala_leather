import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { AuditLog, InventoryMovement, Product, User } from '../src/models/index.js';
import { signAccessToken } from '../src/utils/tokens.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Admin Console APIs & RBAC Enforcement', () => {
  it('blocks customer role from accessing /api/v1/admin/analytics/overview', async () => {
    const customer = {
      _id: new mongoose.Types.ObjectId(),
      email: 'cust@example.com',
      role: 'customer',
      isActive: true,
    };
    const token = signAccessToken(customer);
    vi.spyOn(User, 'findById').mockResolvedValueOnce(customer);

    const res = await request(app)
      .get('/api/v1/admin/analytics/overview')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
  });

  it('returns analytics overview with zeroed metrics when DB is disconnected for admin', async () => {
    const admin = {
      _id: new mongoose.Types.ObjectId(),
      email: 'admin@tummalagroup.com',
      role: 'superadmin',
      isActive: true,
    };
    const token = signAccessToken(admin);
    vi.spyOn(User, 'findById').mockResolvedValueOnce(admin);

    const res = await request(app)
      .get('/api/v1/admin/analytics/overview')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.kpis.totalCapturedRevenuePaise).toBe(0);
    expect(res.body.data.kpis.netRevenuePaise).toBe(0);
  });

  it('allows admin to adjust inventory stock and prevents dropping below reservedStock', async () => {
    const admin = {
      _id: new mongoose.Types.ObjectId(),
      email: 'admin@tummalagroup.com',
      role: 'admin',
      isActive: true,
    };
    const token = signAccessToken(admin);
    const prodId = new mongoose.Types.ObjectId();

    vi.spyOn(User, 'findById').mockResolvedValue(admin);
    const saveMock = vi.fn().mockResolvedValue(true);
    vi.spyOn(Product, 'findById').mockResolvedValue({
      _id: prodId,
      variants: [{ sku: 'TG-BAG-1', stock: 10, reservedStock: 4 }],
      save: saveMock,
    });
    vi.spyOn(InventoryMovement, 'create').mockResolvedValue({});

    const bad = await request(app)
      .post('/api/v1/admin/inventory/adjust')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: prodId.toString(), sku: 'TG-BAG-1', delta: -8 });
    expect(bad.status).toBe(400);

    const good = await request(app)
      .post('/api/v1/admin/inventory/adjust')
      .set('Authorization', `Bearer ${token}`)
      .send({ productId: prodId.toString(), sku: 'TG-BAG-1', delta: 5, reason: 'New batch' });
    expect(good.status).toBe(200);
    expect(good.body.data.stock).toBe(15);
    expect(saveMock).toHaveBeenCalledTimes(1);
  });

  it('allows admin to fetch audit logs', async () => {
    const admin = {
      _id: new mongoose.Types.ObjectId(),
      email: 'admin@tummalagroup.com',
      role: 'superadmin',
      isActive: true,
    };
    const token = signAccessToken(admin);
    vi.spyOn(User, 'findById').mockResolvedValueOnce(admin);
    vi.spyOn(AuditLog, 'find').mockReturnValue({
      populate: () => ({
        sort: () => ({
          limit: () => ({
            lean: vi.fn().mockResolvedValue([{ action: 'ADMIN_LOGIN', entityType: 'User' }]),
          }),
        }),
      }),
    });

    const res = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.logs).toHaveLength(1);
  });
});
