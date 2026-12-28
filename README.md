# Tummala Group — Leather Products E-Commerce Platform

Production-ready MERN e-commerce platform for **Tummala Group**, featuring a customer storefront and integrated admin dashboard (`/admin`) in a single unified React + Vite application.

## Architecture
- `frontend/`: React.js, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion, Redux Toolkit & RTK Query, React Hook Form + Zod, Socket.IO Client, Recharts, `@unhead/react`.
- `backend/`: Node.js, Express.js, MongoDB & Mongoose, Socket.IO, Zod validation, JWT + RBAC + TOTP MFA, Razorpay, Shiprocket, Cloudinary, Nodemailer.
- `e2e/`: Playwright end-to-end and responsive tests (Desktop, Tablet, Mobile).
- `docs/`:
  - [PROJECT_PLAN.md](docs/PROJECT_PLAN.md)
  - [DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md)
  - [API.md](docs/API.md)
  - [PROGRESS.md](docs/PROGRESS.md)
  - [SECURITY_AND_PERFORMANCE_AUDIT.md](docs/SECURITY_AND_PERFORMANCE_AUDIT.md)
  - [TEST_REPORT.md](docs/TEST_REPORT.md)
  - [DEPLOYMENT.md](docs/DEPLOYMENT.md)

## Ports & API Prefix
- **Frontend**: `http://localhost:5173`
- **Backend**: `http://localhost:5000`
- **API Prefix**: `/api/v1`

## Getting Started
1. Copy environment templates:
   - `backend/.env.example` -> `backend/.env`
   - `frontend/.env.example` -> `frontend/.env`
2. Install workspace dependencies from the repository root:
   ```bash
   npm install
   ```
3. Run both frontend and backend concurrently:
   ```bash
   npm run dev
   ```
4. Run tests, lint, and production build:
   ```bash
   npm --workspace=backend test
   npm --workspace=frontend test
   npm run test:e2e
   npm run lint
   npm run build
   ```
