import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../src/app.js';
import { AuditLog, RefreshSession, User } from '../src/models/index.js';
import { hashToken, signAccessToken, signRefreshToken } from '../src/utils/tokens.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Auth, RBAC, CSRF & Refresh Reuse Protection', () => {
  it('blocks public registration from creating admin accounts and forces customer role', async () => {
    vi.spyOn(User, 'findOne').mockResolvedValue(null);
    const createSpy = vi.spyOn(User, 'create').mockImplementation(async (doc) => ({
      _id: '507f1f77bcf86cd799439011',
      ...doc,
      createdAt: new Date(),
    }));
    vi.spyOn(RefreshSession.prototype, 'save').mockResolvedValue(true);

    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Sneha Rao',
      email: 'sneha@example.com',
      phone: '9876543210',
      password: 'Password123!',
      role: 'superadmin',
    });

    expect(res.status).toBe(201);
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(createSpy.mock.calls[0][0].role).toBe('customer');
    expect(res.body.data.user.role).toBe('customer');
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.headers['set-cookie'].join(';')).toContain('HttpOnly');
  });

  it('rejects invalid credentials on login with 401', async () => {
    const hash = await bcrypt.hash('CorrectPass123', 10);
    vi.spyOn(User, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        email: 'user@example.com',
        passwordHash: hash,
        role: 'customer',
        isActive: true,
      }),
    });

    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'user@example.com',
      password: 'WrongPassword',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('forbids customer from logging into /api/v1/auth/admin/login', async () => {
    const hash = await bcrypt.hash('CustomerPass123', 10);
    vi.spyOn(User, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        email: 'customer@example.com',
        passwordHash: hash,
        role: 'customer',
        isActive: true,
      }),
    });

    const res = await request(app).post('/api/v1/auth/admin/login').send({
      email: 'customer@example.com',
      password: 'CustomerPass123',
    });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('enforces RBAC on /api/v1/admin/ping (denies customer, allows superadmin)', async () => {
    const customerUser = {
      _id: '507f1f77bcf86cd799439011',
      email: 'customer@example.com',
      role: 'customer',
      isActive: true,
    };
    const superadminUser = {
      _id: '507f1f77bcf86cd799439099',
      email: 'boss@tummalagroup.com',
      role: 'superadmin',
      isActive: true,
    };

    const customerToken = signAccessToken(customerUser);
    const adminToken = signAccessToken(superadminUser);

    vi.spyOn(User, 'findById').mockResolvedValueOnce(customerUser);
    const denied = await request(app)
      .get('/api/v1/admin/ping')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(denied.status).toBe(403);

    vi.spyOn(User, 'findById').mockResolvedValueOnce(superadminUser);
    const allowed = await request(app)
      .get('/api/v1/admin/ping')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.role).toBe('superadmin');
  });

  it('blocks /api/v1/auth/refresh when CSRF header is missing', async () => {
    const refreshToken = signRefreshToken(
      { _id: '507f1f77bcf86cd799439011' },
      '507f1f77bcf86cd799439022'
    );

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`tg_refresh_token=${refreshToken}`, 'tg_csrf_token=csrf123']);

    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/CSRF/i);
  });

  it('detects revoked refresh token reuse and revokes all user sessions', async () => {
    const userId = '507f1f77bcf86cd799439011';
    const sessionId = '507f1f77bcf86cd799439022';
    const refreshToken = signRefreshToken({ _id: userId }, sessionId);

    vi.spyOn(RefreshSession, 'findById').mockResolvedValue({
      _id: sessionId,
      user: userId,
      tokenHash: hashToken(refreshToken),
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60000),
    });
    const revokeAllSpy = vi
      .spyOn(RefreshSession, 'updateMany')
      .mockResolvedValue({ modifiedCount: 2 });
    const auditSpy = vi.spyOn(AuditLog, 'create').mockResolvedValue({});

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`tg_refresh_token=${refreshToken}`, 'tg_csrf_token=csrf123'])
      .set('X-CSRF-Token', 'csrf123');

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/reuse detected/i);
    expect(revokeAllSpy).toHaveBeenCalledTimes(1);
    expect(auditSpy).toHaveBeenCalledTimes(1);
  });

  it('rejects expired refresh sessions with 401', async () => {
    const userId = '507f1f77bcf86cd799439011';
    const sessionId = '507f1f77bcf86cd799439022';
    const refreshToken = signRefreshToken({ _id: userId }, sessionId);

    const saveMock = vi.fn().mockResolvedValue(true);
    vi.spyOn(RefreshSession, 'findById').mockResolvedValue({
      _id: sessionId,
      user: userId,
      tokenHash: hashToken(refreshToken),
      revokedAt: null,
      expiresAt: new Date(Date.now() - 10000),
      save: saveMock,
    });

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`tg_refresh_token=${refreshToken}`, 'tg_csrf_token=csrf123'])
      .set('X-CSRF-Token', 'csrf123');

    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/expired/i);
    expect(saveMock).toHaveBeenCalledTimes(1);
  });
});
