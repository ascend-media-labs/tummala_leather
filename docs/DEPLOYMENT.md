# Production Deployment Guide — Tummala Group

## 1. Domain & Architecture Overview
- **Customer Storefront**: `https://www.example.in` (Vercel)
- **Admin Console**: `https://www.example.in/admin` and `https://www.example.in/admin/login` (same Vercel SPA deployment)
- **Backend API & Socket.IO**: `https://api.example.in` (Render or Railway persistent Node.js service)
- **Database**: MongoDB Atlas Replica Set (`tummala_group`)
- **Media Storage**: Cloudinary

> Replace `example.in` with your approved production domain across `frontend/vercel.json`, DNS records, and environment variables before launch.

## 2. Frontend Deployment (Vercel)
1. Connect the GitHub repository to Vercel with **Root Directory** set to `frontend`.
2. Build & Output settings:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Configure environment variables in Vercel:
   - `VITE_API_BASE_URL=https://api.example.in/api/v1`
   - `VITE_SOCKET_URL=https://api.example.in`
   - `VITE_WHATSAPP_NUMBER=<approved-business-number>`
   - `VITE_INSTAGRAM_HANDLE=<approved-handle>`
   - `VITE_GA_MEASUREMENT_ID=<optional-ga4-id>`
4. [frontend/vercel.json](file:///c:/Users/KameswariPachipulusu/Ascend%20media%20labs/tummala/frontend/vercel.json) handles:
   - SPA rewrites so direct navigation to `/admin/login`, `/admin`, `/product/:slug`, `/category/:slug`, `/privacy-policy`, etc. resolves to `/index.html`.
   - `/sitemap.xml` and `/robots.txt` proxied to `https://api.example.in`.
   - `X-Robots-Tag: noindex, nofollow` on `/admin`, `/account`, `/cart`, and `/checkout`.

## 3. Backend Deployment (Render / Railway Persistent Service)
Socket.IO real-time updates and background stock reservation cleanup jobs require a **persistent Node.js process** (not serverless functions).
- Use [render.yaml](file:///c:/Users/KameswariPachipulusu/Ascend%20media%20labs/tummala/render.yaml) (Render) or [railway.json](file:///c:/Users/KameswariPachipulusu/Ascend%20media%20labs/tummala/railway.json) (Railway).
- Start command: `npm run start --workspace=backend`
- Health check: `GET /api/v1/health` and readiness `GET /api/v1/ready`.

### Production Backend Environment Variables
```env
NODE_ENV=production
PORT=5000
FRONTEND_URL=https://www.example.in
CORS_ORIGIN=https://www.example.in
COOKIE_DOMAIN=.example.in
COOKIE_SAME_SITE=lax
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/tummala_group?retryWrites=true&w=majority
DB_NAME=tummala_group
JWT_ACCESS_SECRET=<strong-random-64-char-secret>
JWT_REFRESH_SECRET=<another-strong-random-64-char-secret>
RAZORPAY_MODE=test
RAZORPAY_KEY_ID=<razorpay-key-id>
RAZORPAY_KEY_SECRET=<razorpay-key-secret>
RAZORPAY_WEBHOOK_SECRET=<razorpay-webhook-secret>
SHIPROCKET_MODE=sandbox
SHIPROCKET_EMAIL=<shiprocket-api-email>
SHIPROCKET_PASSWORD=<shiprocket-api-password>
SHIPROCKET_WEBHOOK_TOKEN=<shiprocket-webhook-token>
CLOUDINARY_CLOUD_NAME=<cloud-name>
CLOUDINARY_API_KEY=<api-key>
CLOUDINARY_API_SECRET=<api-secret>
SMTP_HOST=<smtp-host>
SMTP_PORT=587
SMTP_USER=<smtp-user>
SMTP_PASS=<smtp-password>
SMTP_FROM=no-reply@example.in
```

## 4. Custom Domain DNS, HTTPS, Cookies, CORS & CSRF
1. Point `www.example.in` to Vercel (CNAME `cname.vercel-dns.com`) and redirect apex `example.in` -> `https://www.example.in`.
2. Point `api.example.in` to Render/Railway via CNAME.
3. Both Vercel and Render/Railway provision automatic TLS/HTTPS certificates.
4. Because frontend (`www.example.in`) and backend (`api.example.in`) share the `example.in` apex domain:
   - `COOKIE_DOMAIN=.example.in` and `COOKIE_SAME_SITE=lax` allow `HttpOnly` refresh cookies (`tg_refresh_token`) and double-submit CSRF cookies (`tg_csrf_token`) to work across `www.example.in` and `api.example.in`.
   - `CORS_ORIGIN=https://www.example.in` restricts credentialed browser requests strictly to the production frontend origin.

## 5. Webhook Configuration (Keep Test/Sandbox Until Approved)
- **Razorpay Webhook URL**: `https://api.example.in/api/v1/webhooks/razorpay`
  - Events: `payment.captured`, `payment.failed`, `refund.processed`
  - Set `RAZORPAY_WEBHOOK_SECRET` to match the Razorpay dashboard secret. Keep `RAZORPAY_MODE=test` until live activation is approved.
- **Shiprocket Webhook URL**: `https://api.example.in/api/v1/webhooks/shiprocket`
  - Header/Token: `x-api-key` matching `SHIPROCKET_WEBHOOK_TOKEN`. Keep `SHIPROCKET_MODE=sandbox` until live activation is approved.

## 6. MongoDB Atlas, Backups, Monitoring & Rollback
- **MongoDB Atlas**: Use an M10+ replica set for multi-document ACID transactions and enable **Continuous Cloud Backups** with point-in-time recovery.
- **First Superadmin Provisioning**: Run `npm run provision:admin --workspace=backend` securely via one-off shell/job with `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` env vars, then enable TOTP MFA on `/admin/login`.
- **Health & Monitoring**: Poll `GET https://api.example.in/api/v1/health` and `GET https://api.example.in/api/v1/ready`; monitor `5xx` error logs (which include `requestId` and redacted payloads).
- **Rollback**: Use Vercel instant deployment rollback for frontend and Render/Railway previous-release redeploy for backend.
