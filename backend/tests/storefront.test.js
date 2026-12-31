import * as mail from '../src/services/email.service.js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import * as db from '../src/config/db.js';
import { AuditLog, SiteSettings, User } from '../src/models/index.js';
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

  it('restricts banner access and audits admin create, update and delete operations', async () => {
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

    vi.spyOn(User, 'findById').mockResolvedValue(admin);
    // Exercise the real Banner model, including serialization after the insert.
    const query = vi.fn().mockResolvedValue([[]]);
    vi.spyOn(db, 'getPool').mockReturnValue({ query });
    const audit = vi.spyOn(AuditLog, 'create').mockResolvedValue({});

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
    const banner = created.body.data.banner;
    expect(banner.title).toBe('Pastel Ivory Collection');
    expect(query).toHaveBeenCalledTimes(1);
    expect(audit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'BANNER_CREATED',
        after: expect.objectContaining({ title: banner.title }),
      })
    );

    const path = '/api/v1/admin/banners/' + banner._id;
    query.mockResolvedValueOnce([[{ id: banner._id, data: banner }]]);
    const updated = await request(app)
      .patch(path)
      .set('Authorization', 'Bearer ' + adminToken)
      .send({ title: 'New collection' })
      .expect(200);
    expect(audit).toHaveBeenLastCalledWith(
      expect.objectContaining({
        action: 'BANNER_UPDATED',
        before: expect.objectContaining({ title: banner.title }),
        after: expect.objectContaining({ title: 'New collection' }),
      })
    );

    query.mockResolvedValueOnce([[{ id: banner._id, data: updated.body.data.banner }]]);
    await request(app)
      .delete(path)
      .set('Authorization', 'Bearer ' + adminToken)
      .expect(200);
    expect(audit).toHaveBeenLastCalledWith(
      expect.objectContaining({
        action: 'BANNER_DELETED',
        before: expect.objectContaining({ title: 'New collection' }),
      })
    );
  });
});

describe('Storefront contact form', () => {
  const body = {
    name: 'Test Buyer',
    email: 'buyer@example.com',
    subject: 'Belt size',
    message: 'Can you help me choose a belt?',
  };
  const submit = (payload) => request(app).post('/api/v1/storefront/contact').send(payload);
  function setup() {
    vi.spyOn(db, 'isDbReady').mockReturnValue(true);
    vi.spyOn(SiteSettings, 'findOne').mockReturnValue({
      lean: async () => ({ contactInfo: { email: 'shop@example.com' } }),
    });
    return vi.spyOn(mail, 'sendMail').mockResolvedValue({ delivered: true });
  }
  it('sends plain text to the configured shop with a customer reply address', async () => {
    const send = setup();
    expect((await submit({ ...body, to: 'other@example.com' })).status).toBe(200);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'shop@example.com',
        replyTo: body.email,
        text: expect.stringContaining(body.message),
      })
    );
  });
  it('rejects empty messages and invalid phone numbers', async () => {
    const send = setup();
    expect((await submit({ ...body, message: '  ' })).status).toBe(400);
    expect((await submit({ ...body, phone: '123' })).status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });
  it('succeeds via admin notification persistence even when SMTP is not configured', async () => {
    setup()
      .mockResolvedValueOnce({ delivered: false })
      .mockRejectedValueOnce(new Error('SMTP failed'));
    expect((await submit(body)).status).toBe(200);
    expect((await submit(body)).status).toBe(200);
  });
});
