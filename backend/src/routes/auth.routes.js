import { Router } from 'express';
import {
  adminLogin,
  changePassword,
  forgotPassword,
  getCsrfToken,
  getMe,
  getSessions,
  login,
  logout,
  refreshSession,
  register,
  resetPassword,
  revokeSession,
  setupAdminMfa,
  enableAdminMfa,
  disableAdminMfa,
  updateProfile,
  verifyEmail,
} from '../controllers/auth.controller.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { csrfProtection } from '../middleware/csrf.js';
import { authRateLimiter } from '../middleware/rateLimiters.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  mfaCodeSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
  verifyEmailSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.get('/csrf', getCsrfToken);
router.post('/register', authRateLimiter, validate(registerSchema), register);
router.post('/verify-email', validate(verifyEmailSchema), verifyEmail);
router.get('/verify-email', verifyEmail);
router.post('/login', authRateLimiter, validate(loginSchema), login);
router.post('/admin/login', authRateLimiter, validate(loginSchema), adminLogin);
router.post('/refresh', csrfProtection, refreshSession);
router.post('/logout', csrfProtection, logout);
router.post('/forgot-password', authRateLimiter, validate(forgotPasswordSchema), forgotPassword);
router.post('/reset-password', authRateLimiter, validate(resetPasswordSchema), resetPassword);

router.get('/me', authenticate, getMe);
router.patch('/profile', authenticate, validate(updateProfileSchema), updateProfile);
router.post('/change-password', authenticate, validate(changePasswordSchema), changePassword);
router.get('/sessions', authenticate, getSessions);
router.delete('/sessions/:sessionId', authenticate, revokeSession);
router.post('/admin/mfa/setup', authenticate, authorizeRoles('admin', 'superadmin'), setupAdminMfa);
router.post(
  '/admin/mfa/enable',
  authenticate,
  authorizeRoles('admin', 'superadmin'),
  validate(mfaCodeSchema),
  enableAdminMfa
);
router.post(
  '/admin/mfa/disable',
  authenticate,
  authorizeRoles('admin', 'superadmin'),
  validate(mfaCodeSchema),
  disableAdminMfa
);

export default router;
