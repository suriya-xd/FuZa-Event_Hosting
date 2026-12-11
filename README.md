# FuZa: Football Event Management Platform ⚽

**Book a spot in a local football match, pay, and show up. Organisers run the rest from an admin console.**

FuZa is a full-stack platform for running pay-to-play football sessions. Players browse upcoming fixtures, see exactly who's in the squad, pay with Razorpay and add the match to their calendar. Organisers create fixtures, upload and tag match photos, and track turnout and revenue, all behind TOTP two-factor login.

![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)
![Razorpay](https://img.shields.io/badge/Razorpay-0C2451?logo=razorpay&logoColor=white)

## Highlights

- **Two apps, one backend.** A player app and an organiser app, both React + Vite, share one Supabase project and a FastAPI service.
- **Payments done properly.** Razorpay orders are created on the server, checkout signatures are verified with HMAC-SHA256, and an `order.paid` webhook confirms registrations so a dropped browser never leaves a half-booked spot. Capacity is checked on the server.
- **Security in the database.** Postgres Row-Level Security makes rosters public while keeping emergency contacts private, and organiser sessions require TOTP MFA.
- **Calendar export.** RFC 5545 `.ics` files for every fixture.
- **Tested.** A Pytest suite covers the API.

---

It is a complete two-app system sharing a single Supabase backend (Authentication, PostgreSQL Database, Storage) and a Python FastAPI backend for payment processing via Razorpay, attendance analytics, and RFC 5545 `.ics` calendar generation.

---

## 🏗️ System Architecture

| Component | Technology | Hosting Target | Description |
|---|---|---|---|
| **User App** | React + Vite | Cloudflare Pages (`app.yourdomain.com`) | Public player web app: event browsing, transparent squad rosters, profile setup, Razorpay payments, celebration animations, and match gallery. |
| **Admin App** | React + Vite | Cloudflare Pages (`admin.yourdomain.com`) | Organizer portal: 2FA TOTP login, fixture creation with live slug preview, photo upload & tagging, turnout and revenue analytics. |
| **Backend API** | Python + FastAPI | Render Free Tier (`api.yourdomain.com`) | Razorpay order creation & signature verification, webhook listener, business capacity checks, calendar `.ics` export. |
| **Data Layer** | Supabase (PostgreSQL + Auth + Storage) | Supabase Cloud | Single source of truth, RLS security policies, MFA authentication, avatar & media buckets. |

---

## 📁 Repository Structure

```
FuZa-Event_Hosting/
├── apps/
│   ├── user-app/            # Player-facing React + Vite Web App (Port 5173)
│   └── admin-app/           # Organizer React + Vite Web App (Port 5174)
├── backend/                 # Python FastAPI API & Razorpay Webhooks (Port 8000)
│   ├── app/
│   │   ├── api/v1/          # Events, Registrations, Payments, Media, Profiles, Analytics, Calendar
│   │   ├── core/            # Config, Supabase Client initialization, CORS
│   │   ├── schemas/         # Pydantic validation models
│   │   └── services/        # Razorpay, Supabase, Calendar services
│   ├── tests/               # Pytest test suite
│   ├── Dockerfile           # Production container for Render
│   └── requirements.txt
├── supabase/
│   ├── migrations/          # PostgreSQL migrations with RLS policies and triggers
│   ├── seed.sql             # Realistic demo fixture data
│   └── storage.sql          # Bucket definitions and security rules
├── package.json             # Monorepo root orchestration scripts
└── README.md
```

---

## 🚀 Quick Start & Local Setup

### 1. Prerequisites
- **Node.js**: v18+ (v20 LTS recommended)
- **Python**: 3.11+
- **Supabase Account**: (Free tier)
- **Razorpay Account**: (Test mode keys)

---

### 2. ⚡ Starting Frontends & Backend (From Project Root)

The easiest way to start all services is from the project root directory. Open separate terminal tabs for each service:

| Service | Root Command | Local URL | Description |
|---|---|---|---|
| **User App** (Player Frontend) | `npm run dev:user` | [http://localhost:5173](http://localhost:5173) | Main player web app |
| **Admin App** (Organizer Frontend) | `npm run dev:admin` | [http://localhost:5174](http://localhost:5174) | Organizer & admin portal |
| **Backend API** (FastAPI) | `npm run dev:backend` | [http://localhost:8000](http://localhost:8000) | API & Swagger docs at `/docs` |

---

### 3. 🛠️ Starting Services Individually (From Subdirectories)

You can also run and develop each service independently inside its respective directory:

#### A. User Frontend (`apps/user-app`)
```bash
cd apps/user-app
npm install
npm run dev
```
*Accessible at: [http://localhost:5173](http://localhost:5173)*

#### B. Admin Frontend (`apps/admin-app`)
```bash
cd apps/admin-app
npm install
npm run dev
```
*Accessible at: [http://localhost:5174](http://localhost:5174)*

#### C. Backend API (`backend`)
```bash
cd backend

# Fast dependency resolution & sync (using uv)
uv sync
# Alternatively with pip: pip install -r requirements.txt

# Start development server (using python -m avoids Windows App Control policy blocks)
uv run python -m uvicorn app.main:app --reload --port 8000
# Or with standard Python/virtual environment:
# python -m uvicorn app.main:app --reload --port 8000
```
*API accessible at: [http://localhost:8000](http://localhost:8000)*  
*Swagger Documentation: [http://localhost:8000/docs](http://localhost:8000/docs)*

---

### 4. Backend Environment Configuration

Configure your environment variables in `backend/.env`:
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-public-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-secret-key
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=your-secret...
RAZORPAY_WEBHOOK_SECRET=your-webhook-secret...
```

Run automated backend tests:
```bash
cd backend
uv run python -m pytest tests -v
# Or from root:
# npm run test:backend
```

---

### 5. Supabase Database Setup

1. Log in to [Supabase](https://supabase.com) and create a new project.
2. Navigate to the **SQL Editor** in your Supabase dashboard.
3. Run each script in [supabase/migrations](supabase/migrations) in order (initial schema, Razorpay switch, atomic registration RPC, phone/username auth).
4. Run [storage.sql](supabase/storage.sql) to provision the `avatars` and `event-media` buckets.
5. (Optional) Run [seed.sql](supabase/seed.sql) to populate sample London fixtures.

---

## 🔒 Security & RLS Model
- **2FA TOTP on Admin Sessions**: Organizers must supply a verified TOTP security code to access admin management.
- **Strict Row-Level Security (RLS)**: Public read for match fixtures and player rosters (display picture, name, handle, football position); private RLS security for emergency contact details.
- **Server-Side Razorpay Webhooks**: Checkout signatures are verified on the server with HMAC-SHA256, and captured asynchronously upon `order.paid` webhooks to prevent incomplete registrations.

---

## 🚢 Deployment

- **User & Admin Apps**: Connect repository to **Cloudflare Pages**, set build command `npm run build` and output directory `dist`.
- **Backend API**: Connect repository to **Render**, select Docker / Web Service, and set environment variables from `.env.example`.
