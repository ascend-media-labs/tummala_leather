# Production Deployment Guide — Tummala Group

See [docs/DEPLOYMENT.md](file:///c:/Users/KameswariPachipulusu/Ascend%20media%20labs/tummala/docs/DEPLOYMENT.md) for the full step-by-step configuration.

## Quick Summary
1. **Frontend (Vercel)**: Deploy `frontend/` with `frontend/vercel.json` (SPA rewrites for customer & `/admin` routes, `/sitemap.xml` & `/robots.txt` proxy, security headers, and `noindex` headers on private routes).
2. **Backend (Render / Railway)**: Deploy as a persistent Node.js service (`npm run start --workspace=backend`) using `render.yaml` or `railway.json` so Socket.IO and background stock-reservation cleanup jobs run continuously.
3. **Custom Domains & Cookies**:
   - Customer & Admin: `https://www.example.in` and `https://www.example.in/admin`
   - Backend API: `https://api.example.in`
   - Set `COOKIE_DOMAIN=.example.in`, `COOKIE_SAME_SITE=lax`, `FRONTEND_URL=https://www.example.in`, `CORS_ORIGIN=https://www.example.in`.
4. **CI/CD**: `.github/workflows/ci.yml` runs `npm run lint`, backend Vitest, frontend Vitest, and `vite build` on every push/PR to `main`.
5. **Webhooks & External Services**: Configure Razorpay (`/api/v1/webhooks/razorpay`) and Shiprocket (`/api/v1/webhooks/shiprocket`) in `test`/`sandbox` mode until live activation is approved.
