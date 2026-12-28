import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { AuditLog, Category, Product, SiteSettings, User } from '../src/models/index.js';
import PrivacyRequest from '../src/models/PrivacyRequest.js';
import { signAccessToken } from '../src/utils/tokens.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Phase 18: SEO, Legal Policy Versioning & Privacy Requests', () => {
  it('generates dynamic /sitemap.xml with published products and excludes private routes', async () => {
    vi.spyOn(Product, 'find').mockReturnValue({
      select: () => ({
        lean: async () => [{ slug: 'pastel-blush-tote', updatedAt: new Date() }],
      }),
    });
    vi.spyOn(Category, 'find').mockReturnValue({
      select: () => ({
        lean: async () => [{ slug: 'leather-totes', updatedAt: new Date() }],
      }),
    });

    const res = await request(app).get('/sitemap.xml');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/xml');
    expect(res.text).toContain('/product/pastel-blush-tote');
    expect(res.text).toContain('/category/leather-totes');
    expect(res.text).toContain('/privacy-policy');
    expect(res.text).not.toContain('/admin');
    expect(res.text).not.toContain('/checkout');
  });

  it('serves /robots.txt disallowing admin, account, cart and checkout', async () => {
    const res = await request(app).get('/robots.txt');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/plain');
    expect(res.text).toContain('Disallow: /admin');
    expect(res.text).toContain('Disallow: /account');
    expect(res.text).toContain('Disallow: /cart');
    expect(res.text).toContain('Disallow: /checkout');
    expect(res.text).toContain('Sitemap:');
  });

  it('tracks legal policy version history on admin CMS updates', async () => {
    const admin = {
      _id: new mongoose.Types.ObjectId(),
      email: 'admin@tummalagroup.com',
      role: 'admin',
      isActive: true,
    };
    const token = signAccessToken(admin);

    vi.spyOn(User, 'findById').mockResolvedValueOnce(admin);
    vi.spyOn(SiteSettings, 'findOne').mockResolvedValueOnce({
      legalPolicies: { privacyPolicy: 'Privacy Policy v1 text' },
      legalPolicyVersions: [
        { policyKey: 'privacyPolicy', version: 1, content: 'Privacy Policy v1 text' },
      ],
    });
    const updateSpy = vi.spyOn(SiteSettings, 'findOneAndUpdate').mockResolvedValue({
      _id: new mongoose.Types.ObjectId(),
      legalPolicies: { privacyPolicy: 'Privacy Policy v2 text' },
      legalPolicyVersions: [
        { policyKey: 'privacyPolicy', version: 1 },
        { policyKey: 'privacyPolicy', version: 2 },
      ],
    });
    vi.spyOn(AuditLog, 'create').mockResolvedValue({});

    const res = await request(app)
      .patch('/api/v1/admin/settings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        legalPolicies: { privacyPolicy: 'Privacy Policy v2 text' },
        policyVersionNote: 'Updated grievance contact placeholder',
      });

    expect(res.status).toBe(200);
    expect(updateSpy).toHaveBeenCalledTimes(1);
    const [, updateOps] = updateSpy.mock.calls[0];
    expect(updateOps.$push.legalPolicyVersions.$each[0]).toMatchObject({
      policyKey: 'privacyPolicy',
      version: 2,
      note: 'Updated grievance contact placeholder',
    });
  });

  it('supports customer consent updates and privacy request lifecycle', async () => {
    const customer = {
      _id: new mongoose.Types.ObjectId(),
      email: 'customer@test.com',
      role: 'customer',
      isActive: true,
    };
    const admin = {
      _id: new mongoose.Types.ObjectId(),
      email: 'admin@tummalagroup.com',
      role: 'admin',
      isActive: true,
    };
    const customerToken = signAccessToken(customer);
    const adminToken = signAccessToken(admin);
    const reqId = new mongoose.Types.ObjectId();

    vi.spyOn(User, 'findById').mockResolvedValueOnce(customer);
    vi.spyOn(User, 'findByIdAndUpdate').mockReturnValue({
      select: async () => ({
        cookieConsent: { analytics: true, marketing: false },
        marketingConsent: { email: true, whatsapp: false },
      }),
    });

    const consentRes = await request(app)
      .patch('/api/v1/privacy/consent')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        cookieConsent: { analytics: true, marketing: false },
        marketingConsent: { email: true, whatsapp: false },
      });

    expect(consentRes.status).toBe(200);
    expect(consentRes.body.data.consent.cookieConsent.analytics).toBe(true);
    expect(consentRes.body.data.consent.marketingConsent.email).toBe(true);

    vi.spyOn(User, 'findById').mockResolvedValueOnce(customer);
    vi.spyOn(PrivacyRequest, 'create').mockResolvedValue({
      _id: reqId,
      name: 'Test Customer',
      email: 'customer@test.com',
      requestType: 'access',
      details: 'Please provide a copy of my stored order and address data.',
      status: 'pending',
    });

    const reqRes = await request(app)
      .post('/api/v1/privacy/requests')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        name: 'Test Customer',
        email: 'customer@test.com',
        requestType: 'access',
        details: 'Please provide a copy of my stored order and address data.',
      });

    expect(reqRes.status).toBe(201);
    expect(reqRes.body.data.request._id).toBe(reqId.toString());

    vi.spyOn(User, 'findById').mockResolvedValueOnce(admin);
    vi.spyOn(PrivacyRequest, 'findByIdAndUpdate').mockResolvedValue({
      _id: reqId,
      status: 'completed',
      adminNote: 'Data export sent.',
    });
    vi.spyOn(AuditLog, 'create').mockResolvedValue({});

    const adminUpdate = await request(app)
      .patch(`/api/v1/admin/privacy-requests/${reqId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'completed', adminNote: 'Data export sent.' });

    expect(adminUpdate.status).toBe(200);
    expect(adminUpdate.body.data.request.status).toBe('completed');
  });
});
