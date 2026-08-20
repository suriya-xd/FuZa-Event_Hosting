# Infrastructure Plan

## 1. Stack Summary

| Layer | Choice |
|---|---|
| Frontend (Admin App + User App) | React + Vite |
| Frontend Hosting | Cloudflare Pages |
| Backend | Python + FastAPI |
| Backend Hosting | Render (free tier) |
| Auth, Database, Storage | Supabase |
| Payments | Stripe |
| Domain / DNS | Not yet purchased — recommend Cloudflare Registrar |

Expected scale: **< 50 users**. Infra choices below are optimized for near-zero cost at this scale, with a clear upgrade path as usage grows.

---

## 2. Frontend Hosting — Cloudflare Pages

- Two separate deployments/projects on Cloudflare Pages:
  - Admin App → e.g. `admin.yourdomain.com`
  - User App → e.g. `app.yourdomain.com`
- Static build output from Vite deployed via Git integration (auto-deploy on push).
- Free SSL, global CDN included.
- **Cost: $0/month**

---

## 3. Backend Hosting — FastAPI

### Decision: Render (Free Tier)
- FastAPI backend deployed via Docker/Git integration on Render's free web service tier.
- **Cost: $0/month**

### Why this fits despite the free-tier sleep behavior
Render's free tier spins down after ~15 minutes of inactivity and takes 30–60s to wake on the next request. At <50 users, this is an acceptable tradeoff because:
- **Stripe automatically retries webhooks** with backoff if the endpoint doesn't respond immediately — a cold start delays confirmation, it doesn't lose it.
- Low traffic means the service will rarely be "hot" anyway.
- Frontend should poll registration status briefly after payment (or use Supabase Realtime) rather than relying solely on an instant webhook response, so a delayed webhook doesn't create a broken-feeling UI.

### Upgrade path (if traffic grows or cold starts become a problem)
1. **Oracle Cloud "Always Free" VM** — genuinely free forever, always-on (no cold start), but requires self-managing Docker/FastAPI/reverse proxy (e.g. Caddy). Best free upgrade if webhook latency becomes an issue.
2. **Render paid "Starter" tier (~$7/month)** — always-on, same platform, minimal migration effort — easiest paid upgrade path.
3. **Fly.io small instance (~$2–7/month)** — alternative always-on option, Docker-based.

### Explicitly ruled out
- **Railway** — usage-based billing; less predictable cost, no benefit at this traffic level.
- **Running the backend as Supabase Edge Functions** — Supabase Edge Functions run on Deno (TypeScript/JavaScript), not Python. Not compatible with a FastAPI application. Supabase remains Auth/DB/Storage only; FastAPI must be hosted separately and connect to Supabase as a client (via `supabase-py` or direct Postgres connection).

---

## 4. Supabase (Auth, Database, Storage)

- Single shared Supabase project used by both Admin App and User App.
- **Auth**: Supabase Auth for both apps.
  - Admin App: 2FA (TOTP via Supabase Auth MFA) enforced on every login.
  - User App: standard auth, triggered at the "Join" step, not required for browsing.
- **Database**: Postgres via Supabase, with Row-Level Security (RLS) enforcing role separation (admin vs. user) at the data layer, not just client-side.
- **Storage**: Supabase Storage bucket(s) for admin-uploaded event media.
- Role separation via a `role` field on the profiles table.

### Environments
- Recommend separate Supabase projects (or at minimum separate schemas) for **dev/staging** vs. **production** to avoid testing against real user data or real payments.

---

## 5. Payments — Stripe

- Stripe handles payment processing for event registration fees.
- **Webhook-based confirmation**: registration is finalized only after a Stripe webhook confirms successful payment server-side — not on client-side redirect alone. This avoids marking a user "registered" if payment silently fails post-redirect.
- Separate **Stripe test mode** keys for dev/staging; live keys only in production.

---

## 6. Domain & DNS

- No domain purchased yet.
- **Recommendation**: Cloudflare Registrar (at-cost pricing, no markup) since the frontend is already hosted on Cloudflare Pages — keeps DNS and hosting in one place.
- A domain is needed for:
  - Stable, trustworthy Stripe redirect/webhook URLs.
  - Clean subdomains for Admin App vs. User App.
  - Custom backend API subdomain (e.g. `api.yourdomain.com`).

---

## 7. Supporting Infrastructure (to plan for)

| Concern | Recommendation | Status |
|---|---|---|
| Transactional email (receipts, confirmations) | Resend / SendGrid / Postmark | Not yet decided |
| Background/async tasks (emails, `.ics` generation) | FastAPI `BackgroundTasks` initially; Celery/RQ + Redis if it grows | Not yet decided |
| Error tracking | Sentry (frontend + backend) | Not yet decided |
| Uptime monitoring | Needed especially for the webhook endpoint | Not yet decided |
| CI/CD | GitHub Actions for auto build/deploy of both frontends + backend | Not yet decided |
| Real-time participant updates | Supabase Realtime (Postgres replication) | Planned — natural fit with existing stack |
| Image optimization | Supabase Storage image transforms, or a resize step on upload | Not yet decided |
| CORS | Restrict FastAPI CORS to the two known frontend origins only | To implement |
| Rate limiting | Especially on auth and payment endpoints | To implement |
| Secrets management | Use Render's environment variable/secrets store; never commit `.env` to source control | To implement |
| Testing | pytest (backend), Vitest (frontend, pairs with Vite) | Not yet decided |

---

## 8. Estimated Monthly Cost (at current scale, <50 users)

| Item | Cost |
|---|---|
| Frontend hosting (Cloudflare Pages) | $0 |
| Backend hosting (Render free tier) | $0 |
| Supabase (free tier likely sufficient at this scale) | $0 |
| Stripe | No monthly fee — per-transaction fee only |
| Domain | ~$10–15/year (one-time annual, not monthly) |
| **Total recurring** | **~$0/month** (+ small annual domain cost) |

This will need revisiting if Supabase's free tier limits (storage/DB size, MAUs) are exceeded, or if the backend needs to move to an always-on paid tier.

---

## 9. Open Infra Decisions
- Choice of transactional email provider.
- Whether/when to introduce a task queue (Celery/RQ) vs. staying with `BackgroundTasks`.
- Final domain name and registrar purchase.
- CI/CD pipeline setup details.
- Monitoring/alerting stack (Sentry + uptime checker).
