import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';

export const REFRESH_COOKIE_NAME = 'tg_refresh_token';
export const CSRF_COOKIE_NAME = 'tg_csrf_token';

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function generateOpaqueToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );
}

export function signRefreshToken(user, sessionId) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      sid: sessionId,
      jti: crypto.randomUUID(),
    },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.jwtAccessSecret);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.jwtRefreshSecret);
}

export function getRefreshCookieOptions() {
  const isProd = env.nodeEnv === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? env.cookieSameSite : 'lax',
    ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
    path: '/api/v1/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export function getCsrfCookieOptions() {
  const isProd = env.nodeEnv === 'production';
  return {
    httpOnly: false,
    secure: isProd,
    sameSite: isProd ? env.cookieSameSite : 'lax',
    ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}
