# 🍔 SRKR Food Court

QR-based food ordering platform for the SRKR campus food court — by **ThinkAiSolutions**.

Students scan a QR → log in with **Phone + WhatsApp OTP** → browse the menu → pay with **Razorpay** → get a **token number** → track the order **live** → collect at the pickup counter. No queues, no table management.

> Live domain: **https://srkrfoodcourt.com**

---

## 🧱 Architecture

A **pnpm + Turborepo** monorepo with two completely separate deploy targets and a shared types package.

```
srkr-food-court/
├─ apps/
│  ├─ web/        Next.js 15 · React 19 · Tailwind · shadcn/ui · Framer Motion · TanStack Query   → Vercel
│  └─ api/        NestJS · Prisma · PostgreSQL · Redis · Socket.IO · JWT · Razorpay · R2          → Ubuntu VPS (Nginx + PM2)
└─ packages/
   └─ shared/     TypeScript types + Zod schemas shared by web & api
```

### Tech stack

| Layer     | Tech |
|-----------|------|
| Frontend  | Next.js 15, React 19, TypeScript, Tailwind, shadcn/ui, Framer Motion, TanStack Query, React Hook Form, Zod, Zustand |
| Backend   | NestJS, TypeScript, Prisma, JWT (access + refresh), Redis, Socket.IO, Swagger, Helmet, Throttler |
| Database  | PostgreSQL (VPS) |
| Storage   | Cloudflare R2 (only URLs stored in Postgres) |
| Payments  | Razorpay |
| Auth      | Phone number + WhatsApp OTP (ThinkAiSolutions gateway). No passwords. |

---

## 🚀 Getting started (local dev)

### Prerequisites
- Node ≥ 20, pnpm ≥ 11
- PostgreSQL running locally (or a connection string to your VPS)
- Redis running locally (optional in dev — falls back to in-memory)

### 1. Install
```bash
pnpm install
```

### 2. Configure env
```bash
cp .env.example apps/api/.env
cp .env.example apps/web/.env.local   # only NEXT_PUBLIC_* are read by web
```
Set `DATABASE_URL` in `apps/api/.env`. Leave `OTP_PROVIDER=console` for dev — the OTP is printed to the API console (and returned in the response when `NODE_ENV=development`).

### 3. Database
```bash
pnpm db:generate     # prisma generate
pnpm db:migrate      # create + apply migration
pnpm db:seed         # categories, products, demo admin
```

### 4. Run both apps
```bash
pnpm dev
```
- Web → http://localhost:3000
- API → http://localhost:4000/api
- Swagger → http://localhost:4000/api/docs

---

## 🔐 Auth flow (phone + WhatsApp OTP)

1. `POST /api/auth/otp/request { phone }` → OTP generated, sent via WhatsApp (ThinkAiSolutions) in prod; console-logged in dev.
2. `POST /api/auth/otp/verify { phone, code }` → creates the user if new, returns `{ accessToken, refreshToken, user }`.
3. `POST /api/auth/refresh { refreshToken }` → rotates the refresh token, returns a new access token.

OTP delivery is behind a swappable `OtpProvider` interface (`console` | `whatsapp`).

---

## 🛒 The vertical slice (this milestone)

Login → Home/Menu → Product detail → Cart → Checkout → Razorpay → Order success (token) → **Live tracking** (Socket.IO) → confetti on *Ready*.

Order status lifecycle: `RECEIVED → ACCEPTED → PREPARING → READY → COLLECTED` (+ `CANCELLED`).

---

## 📦 Roadmap (remaining phases)

Kitchen Display System · Admin dashboard · Coupons/offers · Notifications · Loyalty/wallet/referrals · Performance hardening · Production deployment (Nginx + PM2 + Vercel).

---

© ThinkAiSolutions
