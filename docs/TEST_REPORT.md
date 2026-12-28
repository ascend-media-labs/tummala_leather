# Test Report — Tummala Group E-Commerce Platform

## 1. Automated Test Summary

| Suite | Runner | Files | Passed | Failed | Scope & Notes |
| --- | --- | --- | --- | --- | --- |
| Backend Unit & Integration | Vitest + Supertest | 16 | 68 | 0 | Mocked Mongoose/service unit & Supertest API integration tests (no live MongoDB Atlas instance connected in test runner) |
| Frontend Unit | Vitest | 1 | 2 | 0 | Consent-aware GA4 analytics & purchase deduplication (`frontend/tests/analytics.test.js`) |
| Frontend E2E & Responsive | Playwright (Chrome) | 1 | 3 | 0 | Desktop (`1280x800`), Tablet (`768x1024`), Mobile (`Pixel 5`) with mocked `/api/v1/**` routes; 0 `pageerror` and 0 `console.error` |
| Production Build | Vite (`vite build`) | — | Passed | — | `2549` modules transformed with vendor code splitting |
| Linter | ESLint (`eslint .`) | — | Passed | — | `0` errors (`487` warnings) |

## 2. Backend Suites Covered (`backend/tests/`)
- `health.test.js` (3): Health & readiness endpoints.
- `models.test.js` (4): Schema validations, paise integrity, and indexes.
- `auth.test.js` (7): Registration role lock, invalid credentials, admin login RBAC, CSRF protection, refresh token reuse detection, expired sessions.
- `catalog.test.js` (5): Product catalog, search, filters, variants, and size charts.
- `cartCoupon.test.js` (5): Cart revalidation against DB prices, stock clamping, atomic coupon enforcement, admin coupon RBAC.
- `orders.test.js` (5): Server-side checkout quote, stock reservations, idempotency replay, expired reservation cleanup.
- `razorpay.test.js` (4): Raw-body HMAC webhook signature verification, duplicate webhook protection, payment verification.
- `shiprocket.test.js` (4): Pincode serviceability, shipment creation, duplicate prevention, webhook handling.
- `account.test.js` (4): Order ownership / invoice IDOR protection, return eligibility rules.
- `adminConsole.test.js` (4): Admin analytics RBAC, inventory adjustment guards.
- `returnsRefundsReviews.test.js` (4): Return eligibility, QC restock, refund limits (`<= capturedAmount`), verified purchase reviews.
- `storefront.test.js` (3): Homepage API fallback & newsletter validation.
- `cmsSocial.test.js` (4): Public CMS endpoint, settings audit logging, assisted social order inventory rules, WhatsApp consent guard.
- `seoPrivacy.test.js` (4): Dynamic `/sitemap.xml`, `/robots.txt`, legal policy version history, customer consent & privacy request lifecycle.
- `securityHardening.test.js` (5): NoSQL operator sanitization, sensitive-data redaction, admin TOTP MFA challenge/setup, account lockout (`423`).
- `edgeCases.test.js` (3): Simultaneous last-unit checkout race protection, customer order IDOR block, invalid/expired coupon rejection.

## 3. Issues Found & Resolved During Phase 20
1. **Failed login attempt mock compatibility (`backend/src/controllers/auth.controller.js`)**: Guarded `user.save()` on password mismatch when `user` is a plain test mock object.
2. **Simultaneous stock & coupon test mocks (`backend/tests/edgeCases.test.js`)**: Aligned `Order.findOne().lean()`, `InventoryMovement.create`, `Product.findOne().lean()`, and `Coupon.findOne().lean()` mocks with `order.service.js` and `cartWishlist.controller.js`.
3. **Playwright browser & locator issues (`playwright.config.js`, `e2e/storefront.spec.js`)**: Configured `channel: 'chrome'` for local sandbox execution, fixed strict-mode product link locator on `/shop`, and stubbed Google Fonts in offline E2E runs so console error assertions accurately catch application errors.

## 4. Pending External Integration Checks (Require Live/Sandbox Credentials)
The following external integrations were tested with mocks/unit tests and **must** be verified in a staging environment with actual credentials before production launch:
1. **MongoDB Atlas Replica Set (`MONGODB_URI`)**: Live multi-document ACID transactions & index performance under load.
2. **Razorpay Test/Live Gateway (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`)**: Live test-mode Checkout UI flow and real webhook delivery.
3. **Shiprocket Sandbox/Live API (`SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`, `SHIPROCKET_WEBHOOK_TOKEN`)**: Live courier AWB assignment, label generation, and tracking webhooks.
4. **Cloudinary, SMTP & WhatsApp Business Cloud API**: Live image uploads, transactional emails, and consent-based WhatsApp templates.
5. **`npm audit`**: Run `npm audit` in a networked CI environment (blocked by offline sandbox DNS).
