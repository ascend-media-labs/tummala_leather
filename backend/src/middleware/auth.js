import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { SiteSettings, User } from '../models/index.js';
import { DEFAULT_ROLE_PERMISSIONS } from '../constants/rbacDefaults.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'Authentication required');
  }

  let decoded;
  try {
    decoded = verifyAccessToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired access token');
  }

  const user = await User.findById(decoded.sub);
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Account not found or deactivated');
  }

  req.user = user;
  next();
});

export const optionalAuthenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7).trim();
  if (!token) return next();

  try {
    const decoded = verifyAccessToken(token);
    const user = await User.findById(decoded.sub);
    if (user && user.isActive) {
      req.user = user;
    }
  } catch {
    // Ignore invalid/expired token for optional auth
  }
  return next();
});

export const authorizeRoles = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action'));
  }

  return next();
};

export const authorizePermission = (moduleKey, actionKey) => async (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required'));
  }
  if (req.user.role === 'superadmin') {
    return next();
  }
  try {
    const settings = await SiteSettings.findOne({ key: 'default' }).lean();
    const matrix = settings?.rolePermissions?.[req.user.role] || DEFAULT_ROLE_PERMISSIONS[req.user.role];
    const allowed = Boolean(matrix?.[moduleKey]?.[actionKey]);
    if (!allowed) {
      return next(
        new ApiError(403, `Role "${req.user.role}" lacks "${actionKey}" permission for "${moduleKey}"`)
      );
    }
    return next();
  } catch {
    const fallback = DEFAULT_ROLE_PERMISSIONS[req.user.role]?.[moduleKey]?.[actionKey];
    if (!fallback) {
      return next(new ApiError(403, 'You do not have permission to perform this action'));
    }
    return next();
  }
};
