import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { AuditLog, Banner, User } from '../src/models/index.js';
import { signAccessToken } from '../src/utils/tokens.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Storefront Home & Admin Banner APIs', () => {
  it('GET /api/v1/storefront/home returns empty collections gracefully when DB is disconnected', async () => {
    const res = await request(app).get('/api/v1/storefront/home');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.dbConnected).toBe(false);
    expect(Array.isArray(res.body.data.categories)).toBe(true);
    expect(Array.isArray(res.body.data.featuredProducts)).toBe(true);
    expect(Array.isArray(res.body.data.reviews)).toBe(true);
  });

  it('POST /api/v1/storefront/newsletter validates email format', async () => {
    const res = await request(app)
      .post('/api/v1/storefront/newsletter')
      .send({ email: 'not-an-email' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('enforces admin RBAC on /api/v1/admin/banners and allows admin to create banner', async () => {
    const customer = {
      _id: '507f1f77bcf86cd799439011',
      email: 'customer@example.com',
      role: 'customer',
      isActive: true,
    };
    const admin = {
      _id: '507f1f77bcf86cd799439099',
      email: 'admin@tummalagroup.com',
      role: 'admin',
      isActive: true,
    };

    const customerToken = signAccessToken(customer);
    const adminToken = signAccessToken(admin);

    vi.spyOn(User, 'findById').mockResolvedValueOnce(customer);
    const denied = await request(app)
      .get('/api/v1/admin/banners')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(denied.status).toBe(403);

    vi.spyOn(User, 'findById').mockResolvedValueOnce(admin);
    vi.spyOn(Banner, 'create').mockImplementation(async (doc) => ({
      _id: '507f1f77bcf86cd799439055',
      ...doc,
      toObject: () => ({ _id: '507f1f77bcf86cd799439055', ...doc }),
    }));
    vi.spyOn(AuditLog, 'create').mockResolvedValue({});

    const created = await request(app)
      .post('/api/v1/admin/banners')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Pastel Ivory Collection',
        subtitle: 'Handcrafted full-grain totes',
        image: { url: 'https://res.cloudinary.com/demo/image/upload/sample.jpg' },
        placement: 'hero',
      });

    expect(created.status).toBe(201);
    expect(created.body.data.banner.title).toBe('Pastel Ivory Collection');
  });
});
