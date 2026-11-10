# Security Audit — Findings

Date: 2026-11-10 · Scope: `backend/`, `supabase/`, `apps/admin-app`, `apps/user-app` · Commit: `7324df0`

Severity: **Critical** / **High** / **Medium** / **Low** / **Info**. Fixes are not included.

---

## Critical

### C1. Payment verification isn't tied to the registration or the amount
Status: fixed — `create-order` only accepts `event_id` and charges the event's price. `verify` takes the registration from our own payments row for that order, which must belong to the caller.

`backend/app/api/v1/payments.py:172-247`
`/payments/verify` checks the Razorpay signature for `order_id|payment_id`, then marks whichever `registration_id` the client sends as `confirmed`. Nothing checks that the order belongs to that registration or to the caller, or that it was for the right amount. Combined with the open-amount order path (`create-order` with `amount: 100`, lines 49-68), a user can pay ₹1 and confirm a registration for any paid fixture. They can also confirm another user's registration.

---

## High

### H1. Anyone with the anon key can read every user's phone and emergency contacts
Status: fixed — Migration 18 lets users read only their own profile; organizers can read all profiles.

`supabase/migrations/20260820000001_initial_schema.sql:191` — policy `"Public profile roster view"` is `USING (true)`.
The Supabase anon key is shipped in both frontends. Anyone can query `profiles` directly and read `phone`, `emergency_contact_name` and `emergency_contact_phone` for all users. This bypasses the roster redaction the backend does (`events.py:106-121`).

### H2. Hidden event metadata (VIP pass tokens, guest PII) is public
Status: fixed — Passes and invites moved into the `event_passes` and `event_guests` tables, which only the backend can read. Migration 18 strips them from existing descriptions, and the `.ics` export drops the metadata block.

- `supabase/migrations/20260820000001_initial_schema.sql:210` — `events` SELECT is `USING (true)`.
- `backend/app/api/v1/calendar.py:27` — the unauthenticated `.ics` export puts the raw `description` in the file.

`events.description` stores `<!--fuza_meta:{...}-->` with active VIP **pass tokens** and **guest invite records**: name, email, phone and emergency contacts, copied from profiles in `events.py:686-699`. The API strips this block, but direct table reads and the `.ics` download do not.

### H3. A VIP pass for one event works on any event
Status: fixed — The `claim_event_pass()` function only accepts a pass for its own event. It also checks expiry, use count, cancellation, past events and capacity in a single transaction.

`backend/app/api/v1/events.py:1040-1117`
`claim-pass` looks for the token in **every** event's passes (lines 1053-1061), then registers the caller for the event in the **URL** (`real_event_id`). A pass for one fixture lets a user join any other fixture free. The claim doesn't check whether the event is full or already past.

### H4. Anyone can look up email addresses and register other users
Status: fixed — The sensitive functions are callable only by the backend, and the lookup endpoints are removed. Login and password reset go through `/api/v1/auth/*`, so the browser never sees the email behind a username.

SECURITY DEFINER functions never have `EXECUTE` revoked from `anon`/`authenticated`, so anyone can call them through PostgREST:
- `get_email_by_username` (migration `…04`) turns a username into an email. Since all usernames are public (H1), this exposes every user's email. The same lookup is also on the backend at `GET /profiles/lookup-username/{u}` (`profiles.py:68`).
- `check_email_exists` (migration `…08`) and `GET /profiles/check-email/{e}` let anyone test whether an email has an account.
- `register_for_event_atomic(p_event_id, p_user_id)` (migration `…03`) trusts the `p_user_id` it's given. Anyone can register any user for any event, and on free events that registration is immediately `confirmed`.

---

## Medium

### M1. The paid-registration path skips capacity and cancellation checks
Status: fixed — Paid sign-ups go through `register_for_event_atomic`, which also counts walk-in guests towards capacity.

`backend/app/api/v1/payments.py:71-121`
`create-order` with `event_id` inserts a `pending` registration directly instead of using the atomic RPC. It never checks `is_cancelled` or `max_participants`. When `verify` or the webhook then confirms the registration, the event can end up overbooked or have players on a cancelled fixture.

### M2. Pass, invite and removal state lives in JSON files with no locking
Status: fixed — The JSON pass, invite and removal files are gone. Claims run in a locked database transaction.

`backend/app/api/v1/events.py:27-72, 1082-1098`
Pass `times_used`, guest invites and removed players are kept in local JSON files and copied into `description`, with read-modify-write and no locking. Two claims at the same time can both pass the `max_uses` check, and concurrent writes can lose a removal, which would put a removed player back on the roster.

### M3. Every signed-in user can read every registration
Status: fixed — Users can read only their own registrations; organizers keep full access.

`supabase/migrations/20260820000001_initial_schema.sql:233` — `registrations` SELECT is allowed for any `authenticated` user. Any signed-in user can list who registered for which event, with status, attendance and timestamps.

### M4. Stored XSS through unvalidated URL fields
Status: fixed — The schemas only accept https links for `venue_maps_url` and `media_url`, and the user app only renders http(s) links (`safeExternalUrl`).

- `apps/user-app/src/pages/EventDetailPage.jsx:293` puts `venue_maps_url` into `href` with no check on the URL scheme, so a `javascript:` URL would run.
- `media_url` (`backend/app/schemas/media.py:10`) accepts any string.

An organizer or media manager account, or one that has been taken over, can plant script that runs for every user who clicks the link.

### M5. The Docker image includes secrets and user data
Status: fixed — Added `.dockerignore`. The image copies only `app/` and `scripts/`, runs as a non-root user, and pins uv to 0.9.7.

`backend/Dockerfile:20` — `COPY . .` runs with no `.dockerignore`. This puts `backend/.env`, `avatar_backup_*.json` (user photos) and `app/data/*.json` (guest PII, pass tokens) into the image. The container also runs as root, and `uv:latest` isn't pinned to a version.

---

## Low

### L1. Internal error messages are returned to clients
Status: fixed — Routes now log the real error and return a generic message.

Many handlers return `detail=f"...: {str(e)}"`, which exposes database or PostgREST errors and Razorpay messages. Examples: `payments.py:167-170, 252, 354`, `events.py:322, 396, 449`, `registrations.py:55`. The webhook returns `str(e)` in its response body (`payments.py:312`).

### L2. Production-unsafe defaults
Status: fixed — There's no wildcard CORS fallback, localhost origins are allowed only in development, `DEBUG` defaults to False, and the API docs are served only in development.

- `backend/app/main.py:30` falls back to `allow_origins=["*"]` with `allow_credentials=True` when `CORS_ORIGINS` is empty.
- `backend/app/core/config.py:29` includes localhost origins in the default production list.
- `config.py:11` defaults `DEBUG=True`.
- `/docs` and `/redoc` are always on (`main.py:23-24`).

### L3. Search queries are interpolated into PostgREST filters
Status: fixed — The search term has filter syntax stripped. Participant ids must be UUIDs and are matched with plain `eq()` filters.

`events.py:331` (`q` in `/events/users/search`) and `events.py:762` (`participant_id`) are inserted into `.or_(...)` filter strings unescaped. An organizer can add filter clauses, for example to cancel every registration for an event in one call. Only organizers can reach these routes.

### L4. No rate limiting
Status: fixed — Added an in-memory rate limiter on login, password reset, the username check, `validate-pass`/`claim-pass`, registration and payments. It reads the client IP from the entry our own proxy adds to `X-Forwarded-For` (`TRUSTED_PROXY_HOPS`).

No endpoint has rate limiting or abuse protection, including the username/email lookups, `validate-pass`/`claim-pass`, sign-up and order creation.

### L5. Invite and pass tokens are cached in `localStorage`
Status: fixed — Admin users, invitations and rosters are no longer stored in `localStorage`, and old copies are cleared on load.

The admin app keeps admin users and invitations, including invite tokens, in `localStorage` (`apps/admin-app/src/App.jsx:131-142`). Any XSS (see M4) could read them.

### L6. Fake pass links when the backend call fails
Status: fixed — Removed the fake pass fallback. Create and revoke failures are now shown to the admin.

`apps/admin-app/src/lib/api.js:377-392` — if the backend call fails, the admin app makes up a pass token with `Math.random()` and shows a "valid" link the server doesn't know about.

---

## Info

- **I1.** A super-admin email is hard-coded in `supabase/migrations/20260820000017_caller_roles.sql:41`. Anyone who controls that address on a fresh database gets the top role.
  - Status: fixed — Removed the hard-coded email. The first super admin is created with `backend/scripts/promote_super_admin.py`, which only accepts a confirmed email.
- **I2.** A Razorpay test key ID is hard-coded as a fallback in `apps/user-app/src/components/JoinModal.jsx:100`. Key IDs are public by design.
  - Status: fixed — Removed the fallback key. Checkout uses only the `key_id` the backend returns.
- **I3.** `requirements.txt` uses only `>=` lower bounds, so it isn't reproducible. `uv.lock` exists, but `requirements.txt` doesn't match it.
  - Status: fixed — `requirements.txt` is exported from `uv.lock` with pinned versions. `pytest` moved to the dev group, and `pyjwt[crypto]` is now declared directly.
- **I4.** `GET /events/{id}/validate-pass` is unauthenticated and returns the pass's `recipient_name` and `notes`.
  - Status: fixed — `validate-pass` no longer returns `notes`, and it is rate-limited.
- **I5.** `supabase/storage.sql` still has the legacy `role = 'admin'` storage policies. Migration `…17` replaces them only if it runs after `storage.sql`.
  - Status: fixed — `storage.sql` now uses `has_role('media_manager')`.

---

## Deployment notes (fixes)

1. Apply `supabase/migrations/20260820000018_security_hardening.sql` **before** deploying the new backend. Old backend code reads passes and invites from the description, and the migration moves them to the new tables.
2. Deploy the backend with `APP_ENV=production` and `TRUSTED_PROXY_HOPS=1` (the Dockerfile sets the latter). Make sure `CORS_ORIGINS` lists the user-app and admin-app origins, because password-reset redirects are checked against it.
3. Re-apply `supabase/storage.sql` if the storage policies were created from the old version.
4. Delete the leftover `backend/app/data/event_{invites,passes,removed}_cache.json` files on any host. They are no longer read, but they still hold guest contact details and pass tokens.
5. Not covered here: the rate limiter is per process, and Supabase Auth sign-up keeps its own rate limits.

## Comments

- 2026-11-10: All 21 findings fixed. Backend suite: 157 passed. Migrations 1–18 were applied to a local Postgres with stubbed auth and storage schemas. That run verified: moving legacy metadata out of descriptions, a pass being refused on another event, a used pass being refused, the capacity limit, removed players staying removed, every access rule as anon, player and organizer, and that anon can't call the protected functions. Both frontends build. The Docker image was not built, because Docker wasn't running.
- Also removed while fixing: unused client-side OTP helpers in `apps/user-app/src/lib/api.js` that accepted `123456` as a valid code.
