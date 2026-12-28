# Tummala Group — Database Schema & Relationships

Database: **MongoDB (`tummala_group`)** via Mongoose.
All monetary values are stored in **integer paise** (`100 paise = ₹1 INR`) to eliminate floating-point rounding errors.

## Entity Relationship Overview

```mermaid
erDiagram
    User ||--o{ RefreshSession : "has sessions"
    User ||--o{ Address : "owns addresses"
    User ||--o| Cart : "has cart"
    User ||--o| Wishlist : "has wishlist"
    User ||--o{ Order : "places orders"
    User ||--o{ Review : "writes reviews"
    User ||--o{ ReturnRequest : "requests returns"
    User ||--o{ Notification : "receives"
    User ||--o{ AuditLog : "performs actions"

    Category ||--o{ Category : "parentCategory"
    Category ||--o{ Product : "categorizes"
    SizeChart ||--o{ Product : "guides sizing"

    Product ||--o{ InventoryMovement : "tracks stock"
    Product ||--o{ StockReservation : "reserves stock"
    Product ||--o{ Review : "receives reviews"

    Order ||--o{ Payment : "paid via"
    Order ||--o| Shipment : "fulfilled by"
    Order ||--o{ ReturnRequest : "has returns"
    ReturnRequest ||--o| Refund : "triggers refund"
    Payment ||--o{ Refund : "refunded via"
```

## Collections Summary (24 Models)

| Collection | Key Unique / Compound Indexes | Purpose |
| :--- | :--- | :--- |
| `User` | `email` (unique), `phone` (unique sparse) | Customers, admins, superadmins, MFA secret, lockout, marketing & cookie consent |
| `RefreshSession` | `tokenHash` (unique), `expiresAt` (TTL) | Rotating refresh token sessions |
| `Address` | `{ user, isDefault }` | Indian shipping addresses with 6-digit pincode validation |
| `Category` | `slug` (unique) | Hierarchical product categories (`parentCategory`) |
| `SizeChart` | `name` (unique) | Bag, belt, wallet, and footwear measurement tables |
| `Product` | `slug` (unique), `variants.sku` (unique), text index | Products with variant SKUs, paise pricing, stock, reservedStock, SEO |
| `InventoryMovement` | `{ product, variantSku, createdAt }` | Immutable stock ledger (restock, sale, reservation, release, return) |
| `StockReservation` | `{ status, expiresAt }` | Temporary checkout stock holds |
| `Cart` | `user` (unique sparse), `guestSessionId` (unique sparse) | Persistent guest and authenticated carts |
| `Wishlist` | `user` (unique) | Saved products/variants per user |
| `Order` | `orderNumber` (unique), `{ user, createdAt }` | Immutable item, variant, price, tax, discount, and address snapshots |
| `Payment` | `razorpayOrderId`, `razorpayPaymentId` (unique sparse) | Razorpay / COD / manual payment records |
| `Shipment` | `order` (unique), `awbCode` (unique sparse) | Shiprocket / courier tracking and AWB details |
| `Coupon` | `code` (unique uppercase) | Percentage or flat paise promo codes |
| `Review` | `{ product, user }` (unique) | Verified-purchase product reviews with moderation |
| `ReturnRequest` | `returnNumber` (unique) | Return and exchange workflow |
| `Refund` | `razorpayRefundId` (unique sparse) | Refund ledger linked to ReturnRequest, Order, and Payment |
| `Notification` | `{ user, isRead, createdAt }` | Customer & admin notifications |
| `Banner` | `{ placement, isActive }` | Storefront hero and promotional banners |
| `SiteSettings` | `key` (unique) | Global store, shipping threshold, tax, CMS, legal policies + version history, FAQs, SEO |
| `NewsletterSubscriber` | `email` (unique) | Newsletter email subscribers & attribution source |
| `PrivacyRequest` | `{ user, email, status }` | Customer data access, correction, deletion, consent withdrawal & grievance requests |
| `AuditLog` | `{ entityType, entityId, createdAt }` | Admin & security audit trail |
| `WebhookEvent` | `{ provider, eventId }` (unique) | Idempotent Razorpay & Shiprocket webhook log |
