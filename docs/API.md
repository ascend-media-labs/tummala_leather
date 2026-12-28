# Tummala Group — API Documentation

Base URL: `/api/v1`

Every response includes an `X-Request-Id` header and follows a standard JSON envelope:
```json
{
  "success": true,
  "message": "Description",
  "data": {}
}
```

## Health & Readiness
- `GET /api/v1/health` — Liveness probe (public)
- `GET /api/v1/ready` — Readiness probe checking MongoDB `tummala_group` ping (public)

## Authentication & Sessions (`/api/v1/auth`)
- `GET /api/v1/auth/csrf` — Issue double-submit CSRF cookie
- `POST /api/v1/auth/register` — Customer registration (`role` forced to `customer`)
- `POST /api/v1/auth/verify-email` / `GET /api/v1/auth/verify-email?token=...` — Verify email token
- `POST /api/v1/auth/login` — Customer sign in (issues access token + HttpOnly refresh cookie + CSRF cookie)
- `POST /api/v1/auth/admin/login` — Admin / Superadmin sign in (enforces `admin` or `superadmin` role)
- `POST /api/v1/auth/refresh` — Rotate refresh session (CSRF-protected + reuse detection)
- `POST /api/v1/auth/logout` — Revoke current refresh session & clear cookies
- `POST /api/v1/auth/forgot-password` — Request password reset email
- `POST /api/v1/auth/reset-password` — Reset password with token & revoke all sessions
- `GET /api/v1/auth/me` — Current authenticated user
- `PATCH /api/v1/auth/profile` — Update name & phone
- `POST /api/v1/auth/change-password` — Change password & revoke other sessions
- `GET /api/v1/auth/sessions` — List active refresh sessions
- `DELETE /api/v1/auth/sessions/:sessionId` — Revoke a specific session

## Admin (`/api/v1/admin`)
All endpoints require `Authorization: Bearer <accessToken>` and `role` in `['admin', 'superadmin']`.
- `GET /api/v1/admin/ping` — Verify admin RBAC authorization
- `GET /api/v1/admin/banners` — List banners (optional `?placement=hero|collection|promo_strip`)
- `POST /api/v1/admin/banners` — Create banner
- `PATCH /api/v1/admin/banners/:id` — Update banner
- `PATCH /api/v1/admin/banners/:id/toggle` — Toggle banner active status
- `DELETE /api/v1/admin/banners/:id` — Delete banner
- `GET /api/v1/admin/coupons`, `POST /api/v1/admin/coupons`, `PATCH /api/v1/admin/coupons/:id`, `PATCH /api/v1/admin/coupons/:id/toggle`, `DELETE /api/v1/admin/coupons/:id` — Coupon management
- `GET /api/v1/admin/orders`, `PATCH /api/v1/admin/orders/:id/status` — Admin order listing & status updates
- `GET /api/v1/admin/payments`, `POST /api/v1/admin/payments/reconcile` — Admin payment transactions & reconciliation
- `GET /api/v1/admin/shipments`, `POST /api/v1/admin/shipments/orders/:orderId`, `POST /api/v1/admin/shipments/:id/awb`, `POST /api/v1/admin/shipments/:id/label`, `POST /api/v1/admin/shipments/:id/pickup`, `POST /api/v1/admin/shipments/:id/cancel`, `POST /api/v1/admin/shipments/reconcile` — Shiprocket dispatch & tracking

## Webhooks (`/api/v1/webhooks`)
- `POST /api/v1/webhooks/razorpay` — Raw-body HMAC-SHA256 verified Razorpay webhook with duplicate protection & late payment handling
- `POST /api/v1/webhooks/shiprocket` — Token-authenticated Shiprocket tracking & RTO webhook

## Addresses & Orders
- `GET /api/v1/addresses`, `POST /api/v1/addresses`, `PATCH /api/v1/addresses/:id`, `PATCH /api/v1/addresses/:id/default`, `DELETE /api/v1/addresses/:id` — Customer shipping addresses
- `GET /api/v1/orders/track?orderNumber=...&phone=...` — Public order tracking
- `POST /api/v1/orders/quote` — Server-side checkout quote (subtotal, discount, tax, shipping, grand total in paise)
- `POST /api/v1/orders/checkout` — Idempotent order creation (Razorpay Test Mode stock reservation or COD)
- `POST /api/v1/orders/:id/verify-payment` — Verify Razorpay signature
- `GET /api/v1/orders`, `GET /api/v1/orders/:id`, `GET /api/v1/orders/:id/invoice`, `POST /api/v1/orders/:id/cancel` — Customer order history, details, tax invoice & cancellation
- `GET /api/v1/notifications`, `PATCH /api/v1/notifications/read-all`, `PATCH /api/v1/notifications/:id/read` — Customer notifications
- `GET /api/v1/returns`, `POST /api/v1/returns` — Customer partial/full return requests & refund status
- `GET /api/v1/reviews/my`, `POST /api/v1/reviews` — Verified-purchaser product reviews

## Storefront (`/api/v1/storefront`)
- `GET /api/v1/storefront/home` — Public homepage payload (categories, featured, new arrivals, bestsellers, active banners, approved reviews, site settings)
- `POST /api/v1/storefront/newsletter` — Subscribe email to newsletter

## Catalog, Cart & Wishlist
- `GET /api/v1/catalog/categories` — List active categories
- `GET /api/v1/catalog/products` — Search, filter (`q`, `category`, `color`, `size`, `minPrice`, `maxPrice`, `inStock`, `featured`, `bestseller`), sort, and paginate products
- `GET /api/v1/catalog/products/:slug` — Product detail with sizeChart, approved reviews, and related products
- `GET /api/v1/catalog/pincode/:pincode` — Check 6-digit Indian pincode delivery serviceability
- `GET /api/v1/cart`, `POST /api/v1/cart/items`, `PATCH /api/v1/cart/items/:sku`, `DELETE /api/v1/cart/items/:sku` — Live DB-validated cart operations
- `POST /api/v1/cart/merge` — Merge guest cart into authenticated user cart
- `POST /api/v1/cart/coupon`, `DELETE /api/v1/cart/coupon` — Apply or remove promo coupon
- `GET /api/v1/wishlist`, `POST /api/v1/wishlist/toggle`, `DELETE /api/v1/wishlist/:productId`, `POST /api/v1/wishlist/:productId/move-to-cart` — Authenticated wishlist management
