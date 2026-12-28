import crypto from 'node:crypto';
import ApiError from '../utils/ApiError.js';
import { CSRF_COOKIE_NAME, REFRESH_COOKIE_NAME } from '../utils/tokens.js';

function safeEqual(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export const csrfProtection = (req, _res, next) => {
  // Enforce double-submit CSRF check whenever a refresh cookie is present
  const hasRefreshCookie = Boolean(req.cookies?.[REFRESH_COOKIE_NAME]);
  if (!hasRefreshCookie) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers['x-csrf-token'];

  if (
    typeof cookieToken !== 'string' ||
    typeof headerToken !== 'string' ||
    !cookieToken ||
    !safeEqual(cookieToken, headerToken)
  ) {
    return next(new ApiError(403, 'Invalid or missing CSRF token'));
  }

  return next();
};
