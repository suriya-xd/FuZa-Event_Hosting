# UI consistency pass: user-app and admin-app

Status: planned
Source: Playwright audit on 2026-11-09, 390×844 (mobile, primary) and 1440×900 (desktop). Screenshots are in `shots/` (`user-*`, `admin-*`).

The app is used mostly on mobile, so mobile issues go first. Desktop only has to stop looking inconsistent.

## Guiding rules

- Mobile is the reference. Check every change at 390px first, then 1440px.
- Fix shared things once: one helper or token, then use it in both apps. Do not patch each page separately.
- Don't change behaviour, except for the crash in Phase 0.
- Scope is visual. Wording changes (nav labels, status text) are listed so a decision can be made. See "Decisions needed".

## Phase 0: crash (do first, ship alone)

Status: done 2026-11-09. `eventPhotos` is now defined per match in `MyEventsPage.jsx`. Verified at 390px: Past Matches renders, no page errors, and `npm run build:user` passes.

| # | Task | Where |
|---|------|-------|
| 0.1 | Past Matches tab throws `ReferenceError: eventPhotos is not defined` and blanks the app. Define `eventPhotos` (filter `mediaList` by `match.id`; it is `[]` while the gallery is paused) or remove the photo block until the gallery returns. | `apps/user-app/src/pages/MyEventsPage.jsx:202-207` |

Done when: opening Past Matches with a past registration renders the card and "No match photos…" and logs no errors.

## Phase 1: shared foundations (unblocks the rest)

Status: done 2026-11-10. Decisions applied: price is a whole number (`₹380`, Indian digit grouping for totals, `FREE` for zero), dates are `DD/MM/YY` with 24h `HH:MM`, the short nav labels are used everywhere, and the robot is the one fallback avatar.

Where it lives:
- `apps/*/src/lib/format.js` (`formatDate`, `formatTime`, `formatDateTime`, `formatRupees`, `formatPrice`) and `apps/*/src/lib/avatar.js` (`avatarUrl`, `fallbackAvatar`). Each file is identical in both apps.
- Layout tokens `--container-wide/-narrow/-form` and `--page-gutter` in `index.css` and `admin.css`.

Left alone on purpose: Team A's lime and the on-pitch "Add Player" nodes (team identity, not a selected state); the CSV export timestamp (machine data); Create fixture stays 800px (720px made its labels wrap).

| # | Task | Notes |
|---|------|-------|
| 1.1 | **Format helpers**: one `formatPrice`, one `formatEventDate` and one status-label map, used by both apps. | Price is ₹380.00 (user) versus ₹380 (admin) versus ₹10590 (Analytics). Pick one: `₹380` for whole-rupee values, with `Intl.NumberFormat('en-IN')` separators. Dates use the user format, "Sat, 7 Nov 2026 • 08:00". Status uses "Fixture Full". Each app has its own `lib/`, so duplicate the small helper in both. |
| 1.2 | **One accent colour for selected states.** Lime (`Teams`, `Team A`, format picker, "Active: 5v5") becomes the gold used elsewhere. | `admin.css`, `TacticalPitchAllocation.jsx`, `SquadLineupModal.jsx`, `CreateEventPage.jsx`, `EditEventModal.jsx`. Keep team-colour badges distinct. |
| 1.3 | **Shared layout widths.** Define `--container-wide: 1160px` and `--container-narrow: 960px`, with Profile and Create being narrower still on purpose. Header and page content use the same container. | Admin header currently spans 86–1354px against content at 140–1300px. User footer text starts at 120px against content at 140px. |
| 1.4 | **Mobile gutter**: 20px in both apps (admin is about 14px). | Set on the shared page container, not per page. |
| 1.5 | **One fallback avatar.** Pick the robot or initials, and use it in the header chip, admin lists, rosters and Profile. | Header chip and admin lists show a stock photo while Profile and rosters show a robot. |
| 1.6 | **Dark themed scrollbars** inside modals. | Light native scrollbar on admin modals. Add `scrollbar-color` and `::-webkit-scrollbar` styles in `admin.css` and `index.css`. |

## Phase 2: mobile fixes (highest user impact)

Status: done 2026-11-10. Verified at 390px with the mock harness, and desktop modals and tables checked for regressions. Both apps build.

How each item landed:
- 2.1 The sticky bar now renders only while a player can still join (not registered, not full). Registered users keep the inline "View Receipt" and get no second fixed layer. The bar always sits above the bottom nav now that the nav is always present.
- 2.2 Squad modal: header wraps and the actions drop to a full-width row, the total tile spans the row and never wraps its count, the tab row scrolls sideways. Same classes fix the cramped "21 / 21" on desktop.
- 2.3 Analytics tables become labelled cards on mobile (`admin-table--stack` plus `data-label`). The "Swipe for details" hint is gone. Desktop keeps the table.
- 2.4 `.btn-stack-mobile` (user-app) and `.btn-full-mobile` (admin) make button groups and page actions full width on mobile.
- 2.5 My Events tabs read "Upcoming (n)" and "Past (n)" and no longer wrap.
- 2.6 Bottom-nav labels share one baseline (the badge no longer shifts the History icon box).
- 2.7 Shorter phone placeholder, share URL breaks after `/event/`, role selects show the role name only.
- 2.8 Every admin modal (Edit, Cancel, Delete, Squad Lineup, Invite Player, Remove Participant, both pitch popups, Invite Admin, Edit Role) uses `.modal-overlay` and `.modal-content-responsive`: a centred dialog on desktop, a bottom sheet with a grab handle on mobile. The user-app modals already did this.
- 2.9 The bottom nav shows for signed-out visitors too, and its last tab reads "Sign In". The footer's nav clearance moved into a mobile-only `.app-footer` class, which also removes the dead space under the desktop footer.

Not covered by screenshots: the Cancel, Delete, Remove Participant, Edit Role and pitch popups (they use the same two classes as the sheets that were checked).

| # | Task | Where |
|---|------|-------|
| 2.1 | **Receipt bar and bottom nav stack.** Fold the sticky Receipt bar into the page (or put it inside the nav's safe area) so only one fixed layer exists. Drop the duplicate inline "View Receipt" button. | `EventDetailPage.jsx`, `MobileBottomNav.jsx` |
| 2.2 | **Squad Lineup modal on mobile.** Stack the header (badge row, title, date and venue, then actions), make "Invite to Game", Refresh and Close a wrapping row, let the stat tiles be a 2-column grid, and make the tab row horizontally scrollable. | `SquadLineupModal.jsx`. Also fix "21 / 21" wrapping on desktop. |
| 2.3 | **Analytics tables on mobile.** Convert each row to a stacked card, or keep the scroll but show all key columns (name, registered, turnout). Remove clipped columns. | `AnalyticsPage.jsx` |
| 2.4 | **Full-width mobile buttons.** Primary and secondary actions stack at full width on mobile: Invite Friends / Add to Calendar / View Receipt, Join Group / Copy Link, "Create New Fixture", "Invite New Admin". | `EventDetailPage.jsx`, `MyEventsPage.jsx`, `DashboardPage.jsx`, `AdminUsersPage.jsx` |
| 2.5 | **My Events tab buttons.** Stop wrapping "Upcoming Fixtures (1)" onto two lines (shorter labels or smaller padding). | `MyEventsPage.jsx` |
| 2.6 | **Bottom-nav alignment.** The "History" label sits about 2px low. Position the badge absolutely so it doesn't change the icon box. | `MobileBottomNav.jsx` |
| 2.7 | **Truncations.** Phone placeholder ("e.g. +44 7911…") shortened; Create page share URL uses `overflow-wrap:anywhere`; role select shows shorter option text. | `AuthModal.jsx`, `CreateEventPage.jsx`, `InvitePlayerModal.jsx` / admin invite modal |
| 2.8 | **Modal pattern.** Choose one for mobile. Recommendation: bottom sheet in both apps (the user-app already has it), with a drag handle, 16px top radius, max-height 90dvh, and an internal scroll area. | All modals in `apps/admin-app/src/components/*Modal.jsx` |
| 2.9 | **Signed-out mobile navigation.** Show Matches and Gallery in the bottom nav while signed out (Gallery and History prompt sign-in, as they do now). | `MobileBottomNav.jsx`, `App.jsx:546` |

## Phase 3: cross-app consistency

Status: done 2026-11-10. Verified at 390px; both apps build.

How each item landed:
- 3.1 Admin login fields now match the user sign-in: leading Mail, Lock and User icons, placeholders, and the same label size.
- 3.2 Rendered emoji became Lucide icons: the sign-in, registration and reset buttons, the empty states (a new `.empty-icon` badge), the sign-in-required page, and the admin Cancel, Delete and Edit notices. Kept on purpose: team colour dots, and emoji inside WhatsApp, ICS and clipboard text.
- 3.3 Status badge dot was a real bug, not a style gap: the CSS used a descendant selector (`.capacity-available .capacity-indicator`) but both classes sit on the same span, so the dot never had a colour. It now shows green, gold or red.
- 3.4 Emergency Contact labels match the other labels. The phone placeholder matches the sign-up one.
- 3.5 "Teams per Session" value uses the normal input colour.
- 3.6 The footer shows the policy links for everyone, and the duplicate Profile card is removed.
- 3.7 The Permissions tab was never missing on mobile; it was pushed off-screen by the two longer labels. Tabs are now "Active (n)", "Pending (n)" and "Roles", equal width, all visible.
- Extra: Profile Save and Sign Out are full width on mobile, Save on top.

| # | Task | Where |
|---|------|-------|
| 3.1 | **Admin login to match user sign-in:** leading input icons, placeholders, logo lockup. | `LoginPage.jsx` |
| 3.2 | **Replace emoji with Lucide icons:** ⚽ in "Sign In to FuZa", 🔍 in the empty state. | `AuthModal.jsx`, `EventBrowsePage.jsx` |
| 3.3 | **Status badge leading dot or icon.** The badges leave an empty gap on the left. Render the dot or remove the padding. | `EventCard.jsx`, `EventDetailPage.jsx`, admin fixture cards |
| 3.4 | **Form label sizes.** Emergency Contact labels match the other labels (size and weight). | `ProfilePage.jsx` |
| 3.5 | **Create form value colour.** "Teams per Session" value uses the normal input text colour. | `CreateEventPage.jsx` |
| 3.6 | **Profile footer.** Show the policy links once. Either keep the Profile card and give the footer the same links on every page, or drop the card. | `ProfilePage.jsx`, `App.jsx` footer |
| 3.7 | **Admin Admins tab parity.** Add the "Permissions" tab to mobile, or hide it on desktop. | `AdminUsersPage.jsx` |

## Phase 4: desktop polish

Status: done 2026-11-10. Verified at 1440px and 390px; both apps build.

How each item landed:
- 4.1 Containers were already on shared tokens from Phase 1. Measured: Browse, Gallery and every admin page 1200px; event detail and My Events 1000px; Profile 720px; Create fixture 800px.
- 4.2 A shared `.card-grid` (`auto-fit`, so columns fill the row) replaces the `auto-fill` grids on Browse and the admin Dashboard. Two fixtures now share the row at 570px each. A lone card is capped at 560px.
- 4.3 Profile is a clean 2x2 (Name | Username, Phone | Position), equal widths.
- 4.4 `main` no longer pads for the mobile nav, because the footer already clears it. On short pages the footer now sits at the bottom of the viewport with no dead space.
- 4.5 Three stat cards on mobile (Analytics): the first spans the row, the other two share the next, so none is left alone. Two- and four-card rows were already balanced.

## Result

All five phases are done. Open items, none blocking:
- Fix the event title typo "Thurfday 7-8PM" (data, not code).
- The user "History" nav item opens a page titled "My Match Participation".
- Not covered by screenshots: user empty-state and auth-modal button visuals, and the admin Cancel, Delete, Remove Participant, Edit Role and pitch popups (verified by measurement only).

| # | Task |
|---|------|
| 4.1 | Apply the container widths from 1.3 to Browse, Event Detail, My Events, Profile and all admin pages. |
| 4.2 | Fixture grids: `repeat(auto-fill, minmax(…))` with consistent card widths, or centre when there are fewer cards than columns. |
| 4.3 | Profile form grid: Position select spans two columns deliberately and Phone and Username are aligned, or all fields share one grid. |
| 4.4 | Footer: align text with the container edge; reduce the dead space below short pages. |
| 4.5 | Stat card rows: same card style and sensible column counts (2, 3 or 4) per page, with no orphan card on mobile (Analytics). |

## Decisions needed (before Phases 1 and 3)

1. **Price format**: `₹380` (whole numbers) or `₹380.00` everywhere?
2. **Nav naming**: unify to `Dashboard / New Fixture / Media / Analytics / Admins` (admin) and `Matches / Gallery / My Matches / Profile` (user), or keep the long desktop labels and short mobile ones?
3. **Fallback avatar**: robot, initials, or the current photo?
4. **Modals on mobile**: bottom sheet everywhere (recommended)?
5. **Brand**: is "FuZa Admin" versus "FuZa Clan" intentional?

Also fix the data typo "Thurfday 7-8PM" (an event title in the database, not code).

## Verification

For each phase:

1. `npm run dev:user`, `npm run dev:admin` and `npm run dev:backend`.
2. Re-run the Playwright capture at 390×844 and 1440×900 for every page and modal listed above. The mock harness used in the audit is in `.playwright-mcp/` (`lib.js`, `build.sh`, `s*.body`). The admin dev `.env` points at the hosted backend, so keep the mocked `/api/v1/` route in place and never run it with a real session.
3. Check that `document.documentElement.scrollWidth` equals `innerWidth` on every page (the audit baseline had no overflow).
4. Compare against the baseline screenshots in `shots/` and confirm each item's "done when".
5. `npm run build` for both apps.

## Suggested order and commits

1. `fix: define eventPhotos so Past Matches no longer crashes` (Phase 0)
2. `refactor: shared price, date and status formatting` (1.1)
3. `style: unify accent, containers, gutters, avatar, scrollbars` (1.2–1.6)
4. `fix: mobile layout for receipt bar, squad modal, analytics, buttons` (Phase 2)
5. `style: cross-app consistency` (Phase 3)
6. `style: desktop polish` (Phase 4)

## Comments
