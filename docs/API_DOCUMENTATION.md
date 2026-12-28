# Tummala Group — Complete API Documentation

Base URL: `/api/v1` (plus root SEO routes `/sitemap.xml` and `/robots.txt`).
Every API response includes `X-Request-Id` and uses `{ success, message, data }`.

## 1. Health, Readiness & SEO
- `GET /api/v1/health` — Liveness check
- `GET /api/v1/ready` — MongoDB readiness ping
- `GET /sitemap.xml` — Dynamic XML sitemap (published products, active categories, public pages)
- `GET /robots.txt` — Crawler rules disallowing `/admin`, `/account`, `/cart`, `/checkout`, `/orders`, and auth routes

## 2. Authentication, Sessions & Admin MFA (`/api/v1/auth`)
- `GET /api/v1/auth/csrf` — Issue double-submit CSRF cookie
- `POST /api/v1/auth/register` — Customer registration (`role` forced to `customer`)
- `POST /api/v1/auth/verify-email` / `GET /api/v1/auth/verify-email?token=...` — Email verification
- `POST /api/v1/auth/login` — Customer login (with 5-attempt / 15-min lockout)
- `POST /api/v1/auth/admin/login` — Admin / Superadmin login (supports TOTP `mfaCode` challenge)
- `POST /api/v1/auth/refresh` — Rotate refresh session (CSRF-protected + reuse detection)
- `POST /api/v1/auth/logout` — Revoke current session & clear cookies
- `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password`
- `GET /api/v1/auth/me`, `PATCH /api/v1/auth/profile`, `POST /api/v1/auth/change-password`
- `GET /api/v1/auth/sessions`, `DELETE /api/v1/auth/sessions/:sessionId`
- `POST /api/v1/auth/admin/mfa/setup`, `POST /api/v1/auth/admin/mfa/enable`, `POST /api/v1/auth/admin/mfa/disable` (Admin/Superadmin)

## 3. Storefront, Catalog, Cart & Wishlist
- `GET /api/v1/storefront/home` — Homepage categories, products, banners, reviews & settings
- `GET /api/v1/storefront/cms` — Public CMS (brand, logo, announcement, about, contact, social, footer, legal policies, version metadata, FAQs, SEO defaults)
- `POST /api/v1/storefront/newsletter` — Newsletter subscription
- `GET /api/v1/catalog/categories`, `GET /api/v1/catalog/size-charts`
- `GET /api/v1/catalog/products`, `GET /api/v1/catalog/products/:slug`
- `GET /api/v1/catalog/pincode/:pincode` — Delivery serviceability
- `GET /api/v1/cart`, `POST /api/v1/cart/items`, `PATCH /api/v1/cart/items/:sku`, `DELETE /api/v1/cart/items/:sku`, `POST /api/v1/cart/merge`
- `POST /api/v1/cart/coupon`, `DELETE /api/v1/cart/coupon`
- `GET /api/v1/wishlist`, `POST /api/v1/wishlist/toggle`, `DELETE /api/v1/wishlist/:productId`, `POST /api/v1/wishlist/:productId/move-to-cart`

## 4. Checkout, Orders, Account & Privacy
- `GET /api/v1/addresses`, `POST /api/v1/addresses`, `PATCH /api/v1/addresses/:id`, `PATCH /api/v1/addresses/:id/default`, `DELETE /api/v1/addresses/:id`
- `GET /api/v1/orders/track?orderNumber=...&phone=...`
- `POST /api/v1/orders/quote`, `POST /api/v1/orders/checkout`, `POST /api/v1/orders/:id/verify-payment`
- `GET /api/v1/orders`, `GET /api/v1/orders/:id`, `GET /api/v1/orders/:id/invoice`, `POST /api/v1/orders/:id/cancel`
- `GET /api/v1/notifications`, `PATCH /api/v1/notifications/read-all`, `PATCH /api/v1/notifications/:id/read`
- `GET /api/v1/returns`, `POST /api/v1/returns`
- `GET /api/v1/reviews/my`, `POST /api/v1/reviews`
- `POST /api/v1/privacy/requests`, `GET /api/v1/privacy/requests/me`, `PATCH /api/v1/privacy/consent`

## 5. Admin Console (`/api/v1/admin` — Requires `admin` or `superadmin`)
- `GET /api/v1/admin/analytics/overview`
- Products, Categories, Size Charts & Inventory: `/products`, `/categories`, `/size-charts`, `/inventory`, `/inventory/adjust`
- Orders & Assisted Social Orders: `GET /orders`, `PATCH /orders/:id/status`, `POST /orders/assisted`
- Payments & Shipments: `GET /payments`, `POST /payments/reconcile`, `GET /shipments`, `/shipments/orders/:orderId`, `/shipments/:id/awb`, `/label`, `/pickup`, `/cancel`, `/shipments/reconcile`
- Returns, Refunds & Reviews: `GET /returns`, `PATCH /returns/:id/status`, `GET /refunds`, `POST /refunds`, `POST /refunds/reconcile`, `GET /reviews`, `PATCH /reviews/:id`
- Coupons & Banners: `/coupons`, `/banners`
- CMS, Newsletter, Privacy Requests, Notifications & Audit Logs: `GET/PATCH /settings`, `GET /newsletter`, `GET/PATCH /privacy-requests`, `GET/PATCH /notifications`, `GET /audit-logs`

## 6. Webhooks (`/api/v1/webhooks`)
- `POST /api/v1/webhooks/razorpay` (raw-body HMAC-SHA256)
- `POST /api/v1/webhooks/shiprocket` (`x-api-key` token verified)
