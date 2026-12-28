# Admin User Guide — Tummala Group

## 1. Signing In & Enabling MFA
1. Navigate to `/admin/login` (separate from customer `/login`).
2. Sign in with your provisioned `admin` or `superadmin` email and password.
3. If TOTP MFA is enabled on your account, enter the 6-digit code from your authenticator app when prompted.
4. To initialize MFA, call `POST /api/v1/auth/admin/mfa/setup` while authenticated and scan the returned `otpauthUrl` in Google Authenticator / Authy, then confirm with `POST /api/v1/auth/admin/mfa/enable`.

## 2. Dashboard & Analytics (`/admin`, `/admin/analytics`)
- Displays live database-driven KPIs: Total Captured Revenue, Net Revenue After Refunds, Total Orders, Total Customers, Average Order Value, Pending/Delivered Orders, Low-Stock Alerts, Return Requests, and Refunds.
- Interactive Recharts graphs show monthly sales trends, category performance, order distribution, and top-selling products.

## 3. Catalog & Inventory Management
- **Products (`/admin/products`)**: Create/edit leather products, material & care instructions, variants (color, size, SKU, regular/selling prices in INR, stock), and publish/draft/archive status.
- **Categories (`/admin/categories`)** & **Size Charts (`/admin/size-charts`)**: Manage category hierarchy and measurement tables shown on product pages and `/size-guide`.
- **Inventory (`/admin/inventory`)**: Adjust stock levels with audit-tracked `InventoryMovement` records (cannot reduce stock below active `reservedStock`).

## 4. Orders, Assisted Social Orders & Fulfillment
- **Orders (`/admin/orders`)**: Inspect order snapshots, update packing/delivery status, export CSVs, or click **New Assisted Order** to create an Instagram/WhatsApp order using live catalog pricing and stock reservation.
- **Shipments (`/admin/shipments`)**: Create Shiprocket shipments for confirmed orders, assign AWB, generate labels, schedule pickups, cancel shipments, or reconcile tracking.
- **Payments (`/admin/payments`)**: Filter payment transactions and reconcile Razorpay statuses.

## 5. Returns, Refunds, Reviews & Coupons
- **Returns (`/admin/returns`)** & **Refunds (`/admin/refunds`)**: Approve/reject returns, arrange reverse pickup, complete quality inspection (restocking only after QC pass), and issue Razorpay full/partial refunds (capped at captured payment amount).
- **Reviews (`/admin/reviews`)**: Moderate verified-purchaser reviews before public display.
- **Coupons (`/admin/coupons`)**: Manage percentage/flat discounts, expiry dates, usage limits, and minimum cart thresholds.

## 6. CMS, Legal Versioning, Privacy Requests & Audit Logs
- **CMS (`/admin/cms`)**: Manage Hero/Collection/Promo banners, Announcement bar, About Us, Contact info, Instagram showcase, WhatsApp number, Footer, Legal Policies (with automatic version history), Privacy Requests, and Newsletter Subscribers (CSV export).
- **Audit Logs (`/admin/audit-logs`)**: Review immutable security and admin action logs.
