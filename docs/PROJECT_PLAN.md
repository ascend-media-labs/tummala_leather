# Tummala Group — Project Plan

## Overview
Full-stack MERN e-commerce platform for selling handcrafted leather products across India via Website, Instagram, and WhatsApp channels, with UPI/Card payments (Razorpay) and Pan-India shipping (Shiprocket).

## Architecture Rules
- Strictly two application folders: `frontend/` and `backend/` managed via npm workspaces.
- Unified frontend serving both `CustomerLayout` and `AdminLayout` (`/admin`, `/admin/login`) with lazy-loaded modules and protected routes.
- JavaScript only (no TypeScript).
- Real MongoDB-backed functionality; test/sandbox mode for Razorpay & Shiprocket until explicit approval.

## Phased Roadmap
1. **Phase 1: Project Initialization & Base Architecture** — Workspaces, dependencies, Tailwind v4 theme, layouts, health endpoint, docs.
2. **Phase 2: Authentication & RBAC** — User schema, JWT + refresh token cookies, customer/admin login, backend role authorization.
3. **Phase 3: Catalog, Variants, Inventory & Size Charts** — Categories, products with SKU/color/size variants, Cloudinary uploads, size charts.
4. **Phase 4: Cart, Coupons & Checkout** — Persistent cart, promo codes, pan-India address & channel attribution.
5. **Phase 5: Razorpay Payments (Test Mode)** — UPI/Card checkout, HMAC signature verification, webhooks.
6. **Phase 6: Shiprocket Shipping & Socket.IO** — Pincode serviceability, sandbox shipment creation, live order/inventory updates.
7. **Phase 7: Returns, Refunds & Verified Reviews** — Return/exchange workflow, test refunds, moderated product reviews.
8. **Phase 8: Multi-Channel, SEO & Admin Analytics** — Instagram/WhatsApp sales tracking, structured SEO, Recharts analytics dashboard.
