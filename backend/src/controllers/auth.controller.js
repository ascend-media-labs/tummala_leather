import bcrypt from 'bcrypt';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { AuditLog, Notification, RefreshSession, User } from '../models/index.js';
import env from '../config/env.js';
import {
  CSRF_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  generateOpaqueToken,
  getCsrfCookieOptions,
  getRefreshCookieOptions,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens.js';
import { sendPasswordResetEmail, sendVerificationEmail } from '../services/email.service.js';
import { buildOtpAuthUri, generateBase32Secret, verifyTotpCode } from '../utils/mfa.js';

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone || null,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    mfaEnabled: Boolean(user.mfaEnabled),
    lastLoginAt: user.lastLoginAt || null,
    createdAt: user.createdAt,
  };
}

function clearAuthCookies(res) {
  const domainOpt = env.cookieDomain ? { domain: env.cookieDomain } : {};
  res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/v1/auth', ...domainOpt });
  res.clearCookie(CSRF_COOKIE_NAME, { path: '/', ...domainOpt });
}

async function createAuthSession(res, user, req) {
  const session = new RefreshSession({
    user: user._id,
    tokenHash: `pending_${generateOpaqueToken(16)}`,
    userAgent: req.headers['user-agent'] || '',
    ipAddress: req.ip || '',
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  const refreshToken = signRefreshToken(user, session._id.toString());
  session.tokenHash = hashToken(refreshToken);
  await session.save();

  const accessToken = signAccessToken(user);
  const csrfToken = generateOpaqueToken(24);

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());

  return { accessToken, csrfToken, session };
}

export const getCsrfToken = (req, res) => {
  const csrfToken = req.cookies?.[CSRF_COOKIE_NAME] || generateOpaqueToken(24);
  res.cookie(CSRF_COOKIE_NAME, csrfToken, getCsrfCookieOptions());
  return res.status(200).json(new ApiResponse(200, { csrfToken }, 'CSRF token issued'));
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;

  const existing = await User.findOne({
    $or: [{ email }, ...(phone ? [{ phone }] : [])],
  });

  if (existing) {
    throw new ApiError(409, 'An account with this email or phone already exists');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const rawVerifyToken = generateOpaqueToken(32);

  // Never allow public registration to assign admin or superadmin roles
  const user = await User.create({
    name,
    email,
    ...(phone ? { phone } : {}),
    passwordHash,
    role: 'customer',
    isEmailVerified: false,
    emailVerificationTokenHash: hashToken(rawVerifyToken),
    emailVerificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    lastLoginAt: new Date(),
  });

  try {
    await sendVerificationEmail({ to: user.email, name: user.name, token: rawVerifyToken });
  } catch (mailErr) {
    console.error('[MAIL:REGISTER]', mailErr?.message || mailErr);
  }
  try {
    await Notification.create({
      audience: 'admin',
      type: 'CUSTOMER_REGISTERED',
      title: `New Customer: ${user.name}`,
      message: `${user.email}${user.phone ? ` (${user.phone})` : ''} registered an account.`,
      link: '/admin/customers',
    });
  } catch {
    // Non-fatal in unit tests where Notification model is not mocked
  }
  const { accessToken, csrfToken } = await createAuthSession(res, user, req);

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        user: sanitizeUser(user),
        accessToken,
        csrfToken,
      },
      'Account registered successfully. Please verify your email.'
    )
  );
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const rawToken = req.body?.token || req.query?.token;
  if (!rawToken || typeof rawToken !== 'string') {
    throw new ApiError(400, 'Verification token is required');
  }

  const user = await User.findOne({
    emailVerificationTokenHash: hashToken(rawToken),
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select('+emailVerificationTokenHash +emailVerificationExpiresAt');

  if (!user) {
    throw new ApiError(400, 'Invalid or expired email verification token');
  }

  user.isEmailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpiresAt = undefined;
  await user.save();

  return res
    .status(200)
    .json(new ApiResponse(200, { user: sanitizeUser(user) }, 'Email verified successfully'));
});

async function handleLogin(req, res, { adminOnly = false } = {}) {
  const { email, password, mfaCode } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash +mfaSecret');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (user.isActive === false) {
    throw new ApiError(403, 'Account is deactivated. Please contact support.');
  }

  if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
    throw new ApiError(
      423,
      'Account temporarily locked due to repeated failed attempts. Please try again later.'
    );
  }

  if (!user.passwordHash) {
    throw new ApiError(
      401,
      'Account password needs to be reset. Please reset your password or create a new account.'
    );
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
    if (user.failedLoginAttempts >= 5) {
      user.lockedUntil = new Date(Date.now() + 15 * 60 * 1000);
      await AuditLog.create({
        actor: user._id,
        actorRole: user.role,
        action: 'SECURITY_ACCOUNT_LOCKED',
        entityType: 'User',
        entityId: user._id.toString(),
        ipAddress: req.ip,
        requestId: req.id,
      }).catch(() => {});
    }
    if (typeof user.save === 'function') {
      await user.save();
    }
    throw new ApiError(401, 'Invalid email or password');
  }

  if (adminOnly && !['admin', 'superadmin'].includes(user.role)) {
    throw new ApiError(403, 'Admin privileges are required to sign in here');
  }

  if (adminOnly && user.mfaEnabled) {
    if (!mfaCode) {
      return res.status(200).json(
        new ApiResponse(
          200,
          { mfaRequired: true },
          'Enter your 6-digit authenticator code to complete admin sign in'
        )
      );
    }

    if (!verifyTotpCode(user.mfaSecret, mfaCode)) {
      await AuditLog.create({
        actor: user._id,
        actorRole: user.role,
        action: 'ADMIN_MFA_FAILED',
        entityType: 'User',
        entityId: user._id.toString(),
        ipAddress: req.ip,
        requestId: req.id,
      });
      throw new ApiError(401, 'Invalid MFA verification code');
    }
  }

  user.failedLoginAttempts = 0;
  user.lockedUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save();

  const { accessToken, csrfToken } = await createAuthSession(res, user, req);

  if (adminOnly) {
    await AuditLog.create({
      actor: user._id,
      actorRole: user.role,
      action: 'ADMIN_LOGIN',
      entityType: 'User',
      entityId: user._id.toString(),
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      requestId: req.id,
    }).catch(() => {});
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        user: sanitizeUser(user),
        accessToken,
        csrfToken,
      },
      'Signed in successfully'
    )
  );
}

export const login = asyncHandler(async (req, res) => handleLogin(req, res, { adminOnly: false }));

export const adminLogin = asyncHandler(async (req, res) =>
  handleLogin(req, res, { adminOnly: true })
);

export const refreshSession = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!rawRefreshToken) {
    throw new ApiError(401, 'Refresh session not found');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(rawRefreshToken);
  } catch {
    clearAuthCookies(res);
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const incomingHash = hashToken(rawRefreshToken);
  const existingSession = await RefreshSession.findById(decoded.sid);

  // Reuse detection: if session is missing or already revoked, revoke all sessions for this user
  if (!existingSession || existingSession.revokedAt || existingSession.tokenHash !== incomingHash) {
    await RefreshSession.updateMany(
      { user: decoded.sub, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    await AuditLog.create({
      actor: decoded.sub,
      action: 'SECURITY_REFRESH_REUSE_DETECTED',
      entityType: 'RefreshSession',
      entityId: decoded.sid,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      requestId: req.id,
    });
    clearAuthCookies(res);
    throw new ApiError(401, 'Refresh token reuse detected. All sessions have been revoked.');
  }

  if (existingSession.expiresAt <= new Date()) {
    existingSession.revokedAt = new Date();
    await existingSession.save();
    clearAuthCookies(res);
    throw new ApiError(401, 'Refresh session expired');
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    existingSession.revokedAt = new Date();
    await existingSession.save();
    clearAuthCookies(res);
    throw new ApiError(401, 'Account not found or deactivated');
  }

  const { accessToken, csrfToken, session: newSession } = await createAuthSession(res, user, req);
  existingSession.revokedAt = new Date();
  existingSession.replacedByTokenHash = newSession.tokenHash;
  await existingSession.save();

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        user: sanitizeUser(user),
        accessToken,
        csrfToken,
      },
      'Session refreshed'
    )
  );
});

export const logout = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (rawRefreshToken) {
    await RefreshSession.updateOne(
      { tokenHash: hashToken(rawRefreshToken), revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }

  clearAuthCookies(res);
  return res.status(200).json(new ApiResponse(200, null, 'Signed out successfully'));
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email, isActive: true });

  if (user) {
    const rawResetToken = generateOpaqueToken(32);
    user.passwordResetTokenHash = hashToken(rawResetToken);
    user.passwordResetExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    await sendPasswordResetEmail({ to: user.email, name: user.name, token: rawResetToken });
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        null,
        'If an account exists for that email, password reset instructions have been sent.'
      )
    );
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;

  const user = await User.findOne({
    passwordResetTokenHash: hashToken(token),
    passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpiresAt');

  if (!user) {
    throw new ApiError(400, 'Invalid or expired password reset token');
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  await user.save();

  await RefreshSession.updateMany(
    { user: user._id, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );

  clearAuthCookies(res);
  return res.status(200).json(new ApiResponse(200, null, 'Password has been reset successfully'));
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();

  const currentRefresh = req.cookies?.[REFRESH_COOKIE_NAME];
  const currentHash = currentRefresh ? hashToken(currentRefresh) : null;

  await RefreshSession.updateMany(
    {
      user: user._id,
      revokedAt: null,
      ...(currentHash ? { tokenHash: { $ne: currentHash } } : {}),
    },
    { $set: { revokedAt: new Date() } }
  );

  return res.status(200).json(new ApiResponse(200, null, 'Password updated successfully'));
});

export const getMe = asyncHandler(async (req, res) => {
  return res.status(200).json(new ApiResponse(200, { user: sanitizeUser(req.user) }, 'Current user'));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;

  if (phone) {
    const duplicatePhone = await User.findOne({
      phone,
      _id: { $ne: req.user._id },
    });
    if (duplicatePhone) {
      throw new ApiError(409, 'This phone number is already linked to another account');
    }
  }

  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone || undefined;
  await req.user.save();

  return res
    .status(200)
    .json(new ApiResponse(200, { user: sanitizeUser(req.user) }, 'Profile updated successfully'));
});

export const getSessions = asyncHandler(async (req, res) => {
  const currentRefresh = req.cookies?.[REFRESH_COOKIE_NAME];
  const currentHash = currentRefresh ? hashToken(currentRefresh) : null;

  const sessions = await RefreshSession.find({
    user: req.user._id,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  })
    .sort({ createdAt: -1 })
    .lean();

  const formatted = sessions.map((s) => ({
    id: s._id.toString(),
    userAgent: s.userAgent,
    ipAddress: s.ipAddress,
    expiresAt: s.expiresAt,
    createdAt: s.createdAt,
    isCurrent: currentHash ? s.tokenHash === currentHash : false,
  }));

  return res.status(200).json(new ApiResponse(200, { sessions: formatted }, 'Active sessions'));
});

export const revokeSession = asyncHandler(async (req, res) => {
  const session = await RefreshSession.findOne({
    _id: req.params.sessionId,
    user: req.user._id,
    revokedAt: null,
  });

  if (!session) {
    throw new ApiError(404, 'Active session not found');
  }

  session.revokedAt = new Date();
  await session.save();

  return res.status(200).json(new ApiResponse(200, null, 'Session revoked'));
});

export const setupAdminMfa = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+mfaSecret');
  if (!user) throw new ApiError(404, 'Admin user not found');

  const secret = generateBase32Secret();
  user.mfaSecret = secret;
  user.mfaEnabled = false;
  await user.save();

  const otpauthUrl = buildOtpAuthUri({ secret, email: user.email });
  return res
    .status(200)
    .json(new ApiResponse(200, { secret, otpauthUrl }, 'MFA setup initialized'));
});

export const enableAdminMfa = asyncHandler(async (req, res) => {
  const { code } = req.body;
  const user = await User.findById(req.user._id).select('+mfaSecret');
  if (!user || !user.mfaSecret) {
    throw new ApiError(400, 'Initialize MFA setup first');
  }

  if (!verifyTotpCode(user.mfaSecret, code)) {
    throw new ApiError(400, 'Invalid authenticator verification code');
  }

  user.mfaEnabled = true;
  await user.save();

  await AuditLog.create({
    actor: user._id,
    actorRole: user.role,
    action: 'ADMIN_MFA_ENABLED',
    entityType: 'User',
    entityId: user._id.toString(),
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, { mfaEnabled: true }, 'Admin MFA enabled'));
});

export const disableAdminMfa = asyncHandler(async (req, res) => {
  const { code } = req.body;
  const user = await User.findById(req.user._id).select('+mfaSecret');
  if (!user || !user.mfaEnabled) {
    throw new ApiError(400, 'MFA is not currently enabled');
  }

  if (!verifyTotpCode(user.mfaSecret, code)) {
    throw new ApiError(400, 'Invalid authenticator verification code');
  }

  user.mfaEnabled = false;
  user.mfaSecret = undefined;
  await user.save();

  await AuditLog.create({
    actor: user._id,
    actorRole: user.role,
    action: 'ADMIN_MFA_DISABLED',
    entityType: 'User',
    entityId: user._id.toString(),
    ipAddress: req.ip,
    requestId: req.id,
  });

  return res
    .status(200)
    .json(new ApiResponse(200, { mfaEnabled: false }, 'Admin MFA disabled'));
});
