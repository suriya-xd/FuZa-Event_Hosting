# FuZa Football Event Management Platform ⚽

A complete two-app system sharing a single Supabase backend (Authentication, PostgreSQL Database, Storage) and a Python FastAPI backend for payment processing via Razorpay, attendance analytics, and RFC 5545 `.ics` calendar generation.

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
FuZa App/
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

### 2. Backend Setup (with Astral uv ⚡)

1. Navigate to the backend or use `uv` directly from the project root:
   ```bash
   cd backend

   # Fast dependency resolution & sync
   uv sync
   ```

2. Configure environment variables in `backend/.env`:
   ```env
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_ANON_KEY=your-anon-public-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-secret-key
   RAZORPAY_KEY_ID=rzp_test_...
   RAZORPAY_KEY_SECRET=your-secret...
   RAZORPAY_WEBHOOK_SECRET=your-webhook-secret...
   ```

3. Run automated backend tests:
   ```bash
   uv run pytest -v
   ```

4. Start the FastAPI development server:
   ```bash
   uv run uvicorn app.main:app --reload --port 8000
   ```
   Interactive Swagger API documentation will be available at: `http://localhost:8000/docs`

---

### 3. Frontend Applications Setup

1. **Install dependencies**:
   ```bash
   # Install User App dependencies
   cd apps/user-app
   npm install

   # Install Admin App dependencies
   cd ../admin-app
   npm install
   ```

2. **Start both frontends**:
   - **User App**: `npm run dev:user` (Runs on `http://localhost:5173`)
   - **Admin App**: `npm run dev:admin` (Runs on `http://localhost:5174`)

---

### 4. Supabase Database Setup

1. Log in to [Supabase](https://supabase.com) and create a new project.
2. Navigate to the **SQL Editor** in your Supabase dashboard.
3. Run the SQL script from [20260820000001_initial_schema.sql](file:///c:/Users/asuri/OneDrive/Desktop/Projects/FuZa%20App/supabase/migrations/20260820000001_initial_schema.sql).
4. Run [storage.sql](file:///c:/Users/asuri/OneDrive/Desktop/Projects/FuZa%20App/supabase/storage.sql) to provision the `avatars` and `event-media` buckets.
5. (Optional) Run [seed.sql](file:///c:/Users/asuri/OneDrive/Desktop/Projects/FuZa%20App/supabase/seed.sql) to populate sample London fixtures.

---

## 🔒 Security & RLS Model
- **2FA TOTP on Admin Sessions**: Organizers must supply a verified TOTP security code to access admin management.
- **Strict Row-Level Security (RLS)**: Public read for match fixtures and player rosters (display picture, name, handle, football position); private RLS security for emergency contact details.
- **Server-Side Razorpay Webhooks**: Registration confirmation is verified client-side via HMAC SHA256 signatures and captured asynchronously upon `order.paid` webhooks to prevent incomplete registrations.

---

## 🚢 Deployment

- **User & Admin Apps**: Connect repository to **Cloudflare Pages**, set build command `npm run build` and output directory `dist`.
- **Backend API**: Connect repository to **Render**, select Docker / Web Service, and set environment variables from `.env.example`.
