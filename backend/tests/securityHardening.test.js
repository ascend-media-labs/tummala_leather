import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import app from '../src/app.js';
import { AuditLog, RefreshSession, User } from '../src/models/index.js';
import { generateTotpCode } from '../src/utils/mfa.js';
import { redactSensitiveData } from '../src/utils/redact.js';
import { signAccessToken } from '../src/utils/tokens.js';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Phase 19: Security & Hardening Controls', () => {
  it('strips NoSQL injection operators ($ne, $gt, dotted keys) from request payloads', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: { $ne: '' },
        password: 'Password123!',
      });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('redacts sensitive fields from objects before logging', () => {
    const redacted = redactSensitiveData({
      email: 'admin@tummalagroup.com',
      password: 'SecretPassword!',
      nested: { razorpay_signature: 'sig_123', accessToken: 'jwt_abc' },
    });

    expect(redacted.email).toBe('admin@tummalagroup.com');
    expect(redacted.password).toBe('[REDACTED]');
    expect(redacted.nested.razorpay_signature).toBe('[REDACTED]');
    expect(redacted.nested.accessToken).toBe('[REDACTED]');
  });

  it('enforces TOTP MFA challenge and verification on privileged admin login', async () => {
    const secret = 'JBSWY3DPEHPK3PXP';
    const passwordHash = await bcrypt.hash('AdminPass123!', 10);
    const admin = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Super Admin',
      email: 'super@tummalagroup.com',
      role: 'superadmin',
      isActive: true,
      passwordHash,
      mfaEnabled: true,
      mfaSecret: secret,
      failedLoginAttempts: 0,
      save: vi.fn().mockResolvedValue(true),
    };

    vi.spyOn(User, 'findOne').mockReturnValue({
      select: async () => admin,
    });

    // Step 1: Login without mfaCode returns mfaRequired: true and no tokens
    const challengeRes = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({ email: 'super@tummalagroup.com', password: 'AdminPass123!' });

    expect(challengeRes.status).toBe(200);
    expect(challengeRes.body.data.mfaRequired).toBe(true);
    expect(challengeRes.body.data.accessToken).toBeUndefined();

    // Step 2: Invalid MFA code is rejected
    vi.spyOn(User, 'findOne').mockReturnValue({
      select: async () => admin,
    });
    vi.spyOn(AuditLog, 'create').mockResolvedValue({});

    const badMfaRes = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({
        email: 'super@tummalagroup.com',
        password: 'AdminPass123!',
        mfaCode: '000000',
      });

    expect(badMfaRes.status).toBe(401);

    // Step 3: Valid TOTP MFA code succeeds
    const validCode = generateTotpCode(secret);
    vi.spyOn(User, 'findOne').mockReturnValue({
      select: async () => admin,
    });
    vi.spyOn(RefreshSession.prototype, 'save').mockResolvedValue(true);

    const okRes = await request(app)
      .post('/api/v1/auth/admin/login')
      .send({
        email: 'super@tummalagroup.com',
        password: 'AdminPass123!',
        mfaCode: validCode,
      });

    expect(okRes.status).toBe(200);
    expect(okRes.body.data.accessToken).toBeTruthy();
  });

  it('locks accounts after repeated failed login attempts (423)', async () => {
    const admin = {
      _id: new mongoose.Types.ObjectId(),
      email: 'locked@tummalagroup.com',
      role: 'customer',
      isActive: true,
      lockedUntil: new Date(Date.now() + 10 * 60 * 1000),
    };

    vi.spyOn(User, 'findOne').mockReturnValue({
      select: async () => admin,
    });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'locked@tummalagroup.com', password: 'AnyPassword1!' });

    expect(res.status).toBe(423);
  });

  it('allows authenticated admin to initialize MFA setup', async () => {
    const admin = {
      _id: new mongoose.Types.ObjectId(),
      email: 'mfa@tummalagroup.com',
      role: 'admin',
      isActive: true,
      save: vi.fn().mockResolvedValue(true),
    };
    const token = signAccessToken(admin);

    vi.spyOn(User, 'findById')
      .mockResolvedValueOnce(admin)
      .mockReturnValueOnce({ select: async () => admin });

    const res = await request(app)
      .post('/api/v1/auth/admin/mfa/setup')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.secret).toBeTruthy();
    expect(res.body.data.otpauthUrl).toContain('otpauth://totp/');
  });
});
