# Product Requirements Document: Football Event Management Platform

## 1. Overview

### 1.1 Problem Statement
Organizing community football events currently involves manual coordination for event creation, participant sign-up, and payment collection. This creates overhead for organizers and a fragmented experience for participants.

### 1.2 Solution
A two-app system — an **Admin App** and a **User App** — sharing a single Supabase backend (authentication, database, storage). Admins create and manage events and media; users discover events, register, pay via Stripe, and manage their participation history.

### 1.3 Goals
- Streamline event creation and sharing for admins.
- Simplify registration and payment for users.
- Give admins visibility into participation trends and payment history.
- Provide a visually polished, animated experience on the user-facing app.

### 1.4 Non-Goals (for v1)
- User-generated media uploads.
- In-app chat/messaging between participants.
- Multi-sport support (football-specific for now).

---

## 2. System Architecture

### 2.1 High-Level Structure
Two separate client apps, one shared backend:

| Component | Description |
|---|---|
| **Admin App** | Internal tool for a small set of trusted admins. Enforces 2FA. |
| **User App** | Public-facing app for community members. Aesthetic, animated UI. |
| **Shared Supabase Project** | Single source of truth for Auth, Postgres DB, and Storage buckets. |

### 2.2 Why a Shared Supabase Backend
- Single user identity across both apps (an admin is also a "user" record with elevated role).
- Consistent data model for events, participants, and media.
- Row-Level Security (RLS) policies differentiate access: admins get write access to events/media; users get read access + write access to their own registrations.

### 2.3 Authentication & Security
- **Shared Supabase Auth** for both apps (email/password and/or OAuth — to be decided).
- **Admin App**: 2FA enforced at login (e.g., Supabase Auth MFA via TOTP). No admin session should be allowed without a verified second factor.
- **User App**: Standard authentication (no 2FA requirement), triggered at the point of registration (user can browse without logging in, but must authenticate before clicking "Join").
- **Role separation**: A `role` field (e.g., `admin` / `user`) on the profiles table, enforced via RLS — not just client-side checks — so the API layer itself blocks non-admins from admin actions.

### 2.4 Payments
- **Stripe** for payment processing.
- Payment confirmation should be handled via **Stripe webhooks** (not just client-side redirect success) to reliably confirm a registration only after funds are actually captured — this avoids a user being marked "registered" if the payment silently fails after redirect.

### 2.5 Shareable Event Links
- Each event gets a unique shareable URL (e.g., `app.domain.com/event/{event_id}` or a short slug).
- Opening the link either deep-links into the User App (if installed) or opens a web view of the event description page, prompting login only at the "Join" step.

### 2.6 Infrastructure Summary

| Layer | Choice |
|---|---|
| Frontend (Admin App + User App) | React + Vite, hosted on **Cloudflare Pages** (separate deployments per app, e.g. `admin.domain.com` / `app.domain.com`) |
| Backend | **Python + FastAPI**, hosted on **Render (free tier)** |
| Auth, Database, Storage | **Supabase** (single shared project) |
| Payments | **Stripe**, with server-side webhook confirmation |
| Domain / DNS | Not yet purchased — recommended: Cloudflare Registrar |

Key infrastructure decisions:
- **Backend hosting**: Render's free tier is sufficient at current scale (<50 users). It spins down on inactivity, but Stripe's automatic webhook retries absorb the resulting cold-start delay without losing a payment confirmation. Upgrade path if needed: Oracle Cloud "Always Free" VM (always-on, free) or Render's paid always-on tier (~$7/month).
- **Supabase is not used to host the backend itself** — Supabase Edge Functions run on Deno (TS/JS), not Python, so they can't run the FastAPI app. Supabase remains strictly Auth + Database + Storage; FastAPI connects to it as a client.
- **Estimated recurring cost at current scale: ~$0/month**, plus a small annual domain fee.
- Full rationale, alternatives considered, and supporting infra checklist (email, monitoring, CI/CD, rate limiting, etc.) are documented separately in `infra.md`.

---

## 3. Admin App

### 3.1 Core Features

#### 3.1.1 Event Creation
- Admins create events with the following fields:
  - Title
  - Description
  - Date & Time
  - Venue (address / map pin)
  - Cost (registration fee)
  - Maximum participant limit
- On creation, a shareable link is generated automatically.
- Event appears immediately in the User App's browsing page.

#### 3.1.2 Media Upload
- Admins upload photos, tagging each image with the associated event.
- Uploaded media is stored in a Supabase Storage bucket.
- Tagged images populate:
  - The general **Media page** in the User App.
  - The **event-specific media section** within "My Events → Past Events" for users who attended that event.

#### 3.1.3 Analytics Dashboard
- Event participation turnout (registered vs. attended, per event).
- Recurring/regular participants (frequency of attendance across events).
- Payment records: who paid, how much, for which event, and payment status.
- (Suggested addition) Revenue summaries over time (weekly/monthly/per-event).
- (Suggested addition) No-show tracking, if attendance is marked separately from registration.

### 3.2 Admin-Only Access Control
- Admin accounts are provisioned/invited (not self-serve signup) — to be confirmed how new admins are added (manual DB entry, invite flow, etc.)
- 2FA enforced on every admin login session.

---

## 4. User App

### 4.1 Design Direction
- Visually aesthetic UI with a defined color theme (to be supplied as design tokens).
- Smooth transitions/animations for key interactions (registration, confirmation, page navigation).

### 4.2 Main Navigation / Pages

1. **Event Browsing Page** — all upcoming events, browsable/filterable.
2. **Media Page** — all admin-uploaded images across all events (view-only, no user uploads).
3. **My Events Page** — split into:
   - **Upcoming**: events the user has registered for.
   - **Past**: events attended, each with:
     - Access to the event receipt.
     - A dedicated media sub-section showing only images tagged to that specific event.

### 4.3 Profile Page
Every user has a profile, editable from the User App:
- **Display picture** (uploaded photo, stored in Supabase Storage).
- **Name**.
- **Position** (football position — e.g., Goalkeeper, Defender, Midfielder, Forward; likely a fixed dropdown list rather than free text, for consistency in how positions are displayed elsewhere in the app).
- **Emergency contact details**: contact person's name and phone number.
- (Implied) **Username** — since usernames are shown alongside display picture and name on event pages (see 4.4/4.5), the profile should also support setting/displaying a username, either self-chosen or auto-generated at signup.

This data feeds directly into how the user appears to others on event rosters (Section 4.4 and 4.5).

### 4.4 Event Description Page
Shown when a user opens an event (via link or browsing):
- Title, Description, Date, Time, Venue, Cost.
- List of other participants already signed up, each shown with:
  - Display picture
  - Name
  - Username
  - Position
- Current participant count vs. maximum limit (e.g., "14/20 joined").
- "Join" button (disabled or shows "Full" state if max limit reached).

### 4.5 Registration & Payment Flow

**Step-by-step user journey:**

1. User opens event link or navigates to it within the app → lands on **Event Description Page**.
2. User clicks **Join**.
3. **Auth check**: if not logged in, prompt Supabase authentication first.
4. Once authenticated, user is taken to the **Payment Portal** (Stripe Checkout or embedded Stripe Elements).
5. On confirmed payment (via Stripe webhook confirming success server-side):
   - Registration record is created linking user ↔ event ↔ payment.
   - **"Registration Confirmed"** animation plays.
   - User is redirected to the **Registered Event Page**.
6. **Registered Event Page** shows:
   - Full event details.
   - List of other participants, each shown with **display picture, name, username, and position** (same as the Event Description Page roster).
   - **View Receipt** button → opens receipt with:
     - Amount paid
     - Transaction ID
     - Date & time of payment
     - Event name & Event ID
   - **Add to Calendar** button (generates a calendar event — e.g., `.ics` file or native calendar intent).

### 4.6 Business Rules
- A user **cannot register twice** for the same event (enforced via a unique constraint on `user_id + event_id` in the registrations table, checked before allowing a repeat "Join").
- Registration is only finalized after **confirmed** payment — not on click, not on redirect alone.
- Registration is blocked once an event reaches its participant limit (should be enforced server-side to prevent race conditions from concurrent joins, not just disabled client-side).

---

## 5. Proposed Data Model (Draft)

| Table | Key Fields |
|---|---|
| `profiles` | id, name, username, display_picture_url, position, role (admin/user), emergency_contact_name, emergency_contact_phone, created_at |
| `events` | id, title, description, date, time, venue, cost, max_participants, share_slug, created_by (admin), created_at |
| `registrations` | id, event_id, user_id, status (pending/confirmed), registered_at |
| `payments` | id, registration_id, stripe_payment_id, amount, currency, status, paid_at |
| `media` | id, event_id (tag), storage_path, uploaded_by (admin), uploaded_at |

*(This is a starting draft — will need refinement once auth provider details and Stripe integration pattern are finalized.)*

---

## 6. Open Questions / Assumptions to Validate

1. **Admin provisioning**: How are new admins added — manual, invite-only, or self-registration with manual approval?
2. **Payment failure/refund handling**: What's the flow if a payment fails after redirect, or if an admin needs to cancel/refund an event?
3. **Event cancellation**: What happens to registrations/payments if an admin cancels an event?
4. **Waitlist**: Should users be able to join a waitlist once an event is full?
5. **Attendance vs. registration**: Does "Past Events" mean *registered* for a past-dated event, or does attendance need separate check-in confirmation? (This affects the analytics "who turns up regularly" feature — that implies attendance tracking, not just registration.)
6. **Platform**: Are both apps mobile (iOS/Android), web, or both? This affects the "Add to Calendar" implementation and push notification strategy.
7. **Notifications**: Any need for reminders (e.g., "event starts tomorrow") or payment receipts via email?
8. **Currency/region**: Single currency or multi-currency support via Stripe?
9. **Username rules**: Is the username self-chosen at signup/profile setup, or auto-generated? Does it need to be unique, and is it editable later?
10. **Position list**: Should football positions be a fixed enum (e.g., Goalkeeper, Defender, Midfielder, Forward) or more granular (e.g., Left-Back, Striker)? Affects how positions are grouped/displayed on event rosters.
11. **Profile completion**: Is filling out the profile (especially emergency contact) mandatory before a user can register for their first event, or optional?

---

## 7. Suggested MVP Scope (Phase 1)

To ship faster, consider deferring some analytics depth and focusing on the core loop first:

**In scope for MVP:**
- Admin: event creation, shareable link, basic media upload/tagging, 2FA login.
- User: profile setup (display picture, name, username, position, emergency contact), browse events, view event detail with participant roster (picture, name, username, position), auth, join + Stripe payment, registration confirmation, receipt, my events (upcoming/past), media page, add to calendar.
- Core business rules: no double registration, max participant enforcement.

**Defer to Phase 2:**
- Full analytics dashboard (turnout trends, regular participants).
- Waitlists.
- Refund/cancellation flows.
- Push notifications/reminders.

---

## 8. Next Steps
- Confirm answers to Section 6 open questions (including username, position list, and profile-completion rules).
- Finalize color theme / design tokens for the User App.
- Define exact Supabase RLS policies per table, including who can read/write profile fields (e.g., can other users see a participant's emergency contact info, or is that admin-only?).
- Design Stripe integration pattern (Checkout vs. Elements) and webhook handling.
- Purchase domain (recommended: Cloudflare Registrar) and configure subdomains per `infra.md`.
- Set up Render + Cloudflare Pages deployments and connect CI/CD.
