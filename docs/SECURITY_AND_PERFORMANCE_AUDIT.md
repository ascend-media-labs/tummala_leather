# Security & Performance Audit — Tummala Group

## 1. Security Controls Verified
- **Authentication & JWT Sessions**: Short-lived JWT access tokens (`15m`), rotating `HttpOnly` refresh cookies (`tg_refresh_token` scoped to `/api/v1/auth`), refresh token reuse detection revoking all user sessions, and no JWT storage in `localStorage`.
- **Admin MFA & Brute-Force Protection**: RFC 6238 TOTP MFA (`setupAdminMfa`, `enableAdminMfa`, `disableAdminMfa`, `adminLogin` challenge) with timing-safe comparison (`crypto.timingSafeEqual`) and 15-minute account lockout after 5 failed login attempts (`SECURITY_ACCOUNT_LOCKED`).
- **Authorization & Resource Ownership**:
  - All `/api/v1/admin/*` routes enforce `authenticate` + `authorizeRoles('admin', 'superadmin')`.
  - Customer endpoints (`/orders`, `/addresses`, `/returns`, `/privacy/requests/me`) scope queries to `req.user._id`.
- **CSRF, CORS, Helmet & Rate Limiting**:
  - Double-submit CSRF cookie (`tg_csrf_token` + `X-CSRF-Token`) on `/auth/refresh` and `/auth/logout`.
  - Explicit `corsOrigins` allowlist with `credentials: true`.
  - `helmet()` security headers, `1mb` JSON payload limits, global `/api` rate limiter, and strict `authRateLimiter`.
- **NoSQL Injection & Input Validation**:
  - `sanitizeRequest` middleware strips `$`-prefixed operators, dotted keys, and null bytes from `req.body`, `req.query`, and `req.params`.
  - Zod schema validation on API inputs.
- **Payment, Webhook, Inventory & Refund Integrity**:
  - Server-side paise totals (`checkoutQuote`), atomic stock reservation & coupon limits, Razorpay HMAC-SHA256 payment & raw-body webhook signature verification, Shiprocket webhook token verification, and refund ceiling checks (`<= capturedAmount`).
- **Audit Logging, Redaction & Error Handling**:
  - `redactSensitiveData` masks passwords, tokens, secrets, signatures, and MFA codes.
  - Production `errorHandler` hides internal 500 messages and stack traces while returning `requestId`.

## 2. Performance Optimizations
- **Frontend Code Splitting**: `React.lazy` route-level splitting for customer & admin pages plus Vite `manualChunks` separating `react-vendor`, `redux-vendor`, `motion-vendor`, `charts-vendor` (`recharts`), and `icons-vendor`.
- **Assets & Animations**: `loading="lazy"` and `decoding="async"` on product images, `preconnect` + `display=swap` for Google Fonts, and `useReducedMotion()` support in Framer Motion.
- **Backend**: `compression()` middleware, lean MongoDB queries, and indexed schemas (`slug`, `sku`, `orderNumber`, `user`, `status`, `createdAt`).

## 3. Unresolved Risks & Pre-Launch Checklist
1. **Dependency Vulnerability Audit**: `npm audit` could not reach `registry.npmjs.org` inside the offline sandbox (`ENOTFOUND`). Run `npm audit` in a networked CI/deployment environment before production release.
2. **Production Secrets & Live Gateways**: Configure strong random `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `MONGODB_URI`, Razorpay live keys/webhook secret, and Shiprocket credentials in production environment variables (never commit `.env`).
3. **Legal Policy Review**: Placeholder business details (`[Registered Business Name]`, `[GSTIN Pending Approval]`, `[Grievance Officer]`) in `SiteSettings` must be replaced and reviewed against Indian legal requirements before launch.
