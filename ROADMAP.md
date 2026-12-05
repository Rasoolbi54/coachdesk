# CoachDesk — Roadmap for Claude Code

CoachDesk is a simple SaaS for small coaching / tuition centres in India (50–300 students). Pitch: "From first enquiry to fee receipt — one simple app that also tells the owner what needs attention today."

Version 1 is DONE: login, roles (Admin / Teacher / Parent), students, batches, attendance, fees, tests & marks, parent view, admin dashboard.

This file lists everything still to build, in order. Work on one phase at a time.

## 0. Rules for Claude Code (read first, follow always)

- Read the existing code before changing anything. Adapt this plan to the real folder structure, file names and conventions you find. If something here conflicts with the code, ask me before changing direction.
- **Stack (do not change):** React (Vite) + Tailwind + React Router + Axios on the frontend (`client/`); Node.js + Express + Prisma 6 + PostgreSQL on Neon on the backend (`server/`). JWT auth with bcrypt.
- **Multi-tenant safety:** every query on centre data MUST be filtered by the logged-in user's centreId. Never trust a centreId sent from the frontend.
- **Secrets:** never commit `.env`. Keep `server/.env.example` and `client/.env.example` up to date with variable names only (no values).
- **Database changes:** edit `prisma/schema.prisma`, then run `npx prisma migrate dev --name <short_name>`. Never edit the database by hand. Never run `migrate reset` without asking me.
- **Design:** bold modern SaaS look. Deep navy sidebar (`brand-950`), cool grey page (`canvas`), white cards with rounded corners and a soft shadow (`shadow-card`), near-black text, Inter font. ONE accent colour: brand blue #2553EB (`brand-*` in `client/src/index.css`) for primary buttons, the active menu item, links, tabs, charts and the dashboard welcome banner. Stat cards use small tinted icon badges (blue, green, amber, red); people get coloured initials avatars (`Avatar` component). Status = small dot + text (green Paid/Present, amber Due, red Overdue/Absent). No purple, no gradients, no emojis.
- **Validation:** validate request bodies on the backend (use zod). Return clear error messages.
- **Explain as you go:** after each task, explain in simple words which files you created or changed and why. I want to understand the code for interviews.
- **Stop after each phase** and give me a short checklist to test it manually. Do not start the next phase until I say so.
- **Commit after each finished task** with a clear message, e.g. `feat: register centre with 14-day trial`.

## Phase 0 — Housekeeping (½ day)

- [ ] Review the repo and list anything broken, unused or insecure.
- [ ] Make sure `.env` is in `.gitignore` in both `client/` and `server/`; add `.env.example` files.
- [ ] Add a seed script (`server/prisma/seed.js`, run with `npx prisma db seed`) that creates one demo centre "Bright Future Academy" with: 1 admin, 2 teachers, 5 parents, 4 batches, 40 students, 30 days of attendance, 3 months of fees (some paid, some due, some overdue), 3 tests with marks. Demo logins: admin@demo.com, teacher@demo.com, parent@demo.com, password Demo@1234.
- [ ] Add basic security middleware on the server: helmet, express-rate-limit on `/api/auth/*`, CORS limited to the client URL from env.
- [ ] Write a clear README.md: what it is, features, tech stack, how to run locally, demo logins, screenshots placeholder.

**Done when:** `npx prisma db seed` fills the app with realistic demo data and I can log in as all three roles.

## Phase 1 — Public site, registration and free trial (1–2 days)

### 1.1 Routing

```
/              → Landing page (if already logged in → redirect to /app/dashboard)
/login         → Login (all roles)
/register      → Register a new centre (owner only)
/app/...       → All existing app pages, protected (redirect to /login if not logged in)
```

- [ ] Move existing app pages under `/app/...` and protect them with a ProtectedRoute that also checks role.
- [ ] After login, redirect by role: Admin → `/app/dashboard`, Teacher → `/app/my-batches`, Parent → `/app/parent`.

### 1.2 Landing page (`/`)

Simple, monochrome, one page:

- Top bar: logo "CoachDesk", links Features / Pricing, buttons Login and Start free trial.
- Hero: headline "Run your coaching centre without registers." Sub-line: "Attendance, fees, tests and parent updates in one simple app — plus alerts for what needs your attention today." Button Start 14-day free trial.
- Features (6 short cards): Attendance in 30 seconds · Fee tracking & reminders · Tests & weak-topic analytics · Parent app · Enquiry tracking · Students-at-risk alerts.
- Pricing: Starter ₹299/month (up to 100 students) · Growth ₹499/month (up to 300 students). Both: all features, 14-day free trial, no card needed.
- Footer: contact email, © CoachDesk.

### 1.3 Login page

- [ ] Add link under the button: "New institute? Register your centre" → `/register`.

### 1.4 Register centre (`/register`)

Form: centre name, city, owner name, email, phone, password, confirm password.

Backend `POST /api/auth/register-centre`:

- [ ] Validate input; reject duplicate email.
- [ ] In one Prisma transaction: create Centre + User (role ADMIN, linked to the centre).
- [ ] Set trial: `subscriptionStatus = TRIALING`, `trialEndsAt = now + 14 days`, `plan = STARTER`.
- [ ] Return JWT; frontend logs in and opens `/app/dashboard`.

### 1.5 First-time setup checklist

- [ ] On the dashboard, if the centre has no batches/students yet, show a small checklist card: ☐ Add your first batch ☐ Add students ☐ Mark today's attendance — each links to the right page. Hide it once all are done.

**Done when:** a brand-new visitor can open `/`, register a centre, land on an empty dashboard with the checklist, and teachers/parents created by the admin can log in at `/login`.

## Phase 2 — Subscription and access control (1 day)

### 2.1 Schema

```prisma
enum SubscriptionStatus {
  TRIALING
  ACTIVE
  PAST_DUE
  CANCELLED
}

enum Plan {
  STARTER
  GROWTH
}

model Centre {
  // ...existing fields
  plan                   Plan               @default(STARTER)
  subscriptionStatus     SubscriptionStatus @default(TRIALING)
  trialEndsAt            DateTime
  currentPeriodEnd       DateTime?
  razorpaySubscriptionId String?
}
```

For existing centres, the migration must set `trialEndsAt` to now + 14 days.

### 2.2 Middleware `server/src/middleware/subscription.js`

- Allowed if: TRIALING and trialEndsAt > now, OR ACTIVE and currentPeriodEnd > now.
- If not allowed: GET requests still work (read-only); POST/PUT/PATCH/DELETE return 402 with message "Your plan has expired. Please renew to continue."
- Never delete data when a plan expires.
- Apply to all `/api/...` centre routes (not to auth, webhooks or super-admin).

### 2.3 Plan limits

- [ ] Block adding students above the plan limit (Starter 100, Growth 300) with a clear message and an "Upgrade" link.

### 2.4 Frontend

- [ ] `GET /api/billing/status` → plan, status, trialEndsAt, currentPeriodEnd, student count, limit.
- [ ] Banner at top of the app: "Free trial — 9 days left"; when expired: "Your plan has expired. The app is read-only. Renew to continue." with a Renew button.
- [ ] `/app/billing` page (Admin only): current plan, status, renewal date, student usage bar, plan cards. For now the button says "Pay via UPI" and shows my UPI ID + WhatsApp contact (manual billing). Razorpay comes in Phase 6.

**Done when:** I can change a centre's trialEndsAt to the past in Prisma Studio and the app becomes read-only with the right banner.

## Phase 3 — Super-admin panel, only for me (1 day)

- [ ] Super-admin access by email allow-list: env `SUPER_ADMIN_EMAILS` (set in `server/.env`, never committed). Separate middleware `requireSuperAdmin`. Not linked from the normal app.
- [ ] Route `/superadmin` (frontend) and `/api/superadmin/*` (backend).
- [ ] Centres table: name, city, owner, phone, students count, plan, status, trial ends, period ends, created date, last active.
- [ ] Actions per centre: Extend trial (+7 days), Mark paid for 1 month (status ACTIVE, currentPeriodEnd = max(now, currentPeriodEnd) + 1 month), Change plan, Cancel.
- [ ] Create centre manually (for in-person sales after a demo): centre + admin user, prints the login details once.
- [ ] Simple totals at top: total centres, active, trialing, expired, monthly revenue (sum of active plan prices).

**Done when:** I can create a centre for a client, mark them as paid, and see all centres in one place.

## Phase 4 — Deploy (½–1 day)

- [ ] Backend on Render (web service from `server/`): build `npm install && npx prisma generate && npx prisma migrate deploy`, start `node src/app.js`. Env vars: `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, `SUPER_ADMIN_EMAILS`.
- [ ] Frontend on Vercel (root `client/`), env `VITE_API_URL`. Add SPA rewrite so refresh on `/app/...` works.
- [ ] Use a separate Neon branch/database for production — not the same one as local development.
- [ ] Health check `GET /api/health`.
- [ ] Load demo data in a separate demo centre so I can show it to clients without real data.
- [ ] Update README with live link and demo logins.

**Done when:** the live link works end to end on mobile and desktop.

## Phase 5 — Features that make CoachDesk different (1–2 weeks)

Build in this order. Each one must look calm and simple — insight, not clutter.

### 5.1 Enquiry tracker (mini CRM)

```prisma
enum EnquiryStatus {
  NEW
  FOLLOW_UP
  JOINED
  LOST
}

model Enquiry {
  id           Int           @id @default(autoincrement())
  name         String
  phone        String
  className    String?
  subject      String?
  source       String?       // Walk-in, Phone, Instagram, Referral
  notes        String?
  status       EnquiryStatus @default(NEW)
  nextFollowUp DateTime?
  createdAt    DateTime      @default(now())
  centreId     Int
  centre       Centre        @relation(fields: [centreId], references: [id])
  studentId    Int?          // set when converted
}
```

- [ ] Enquiries page: list with filters by status, "Add enquiry", "Today's follow-ups" at the top.
- [ ] Convert to student → opens Add Student form pre-filled; on save, enquiry becomes JOINED and links studentId.
- [ ] Dashboard number: enquiries this month → joined (conversion %).

### 5.2 Topic-wise test analytics

- [ ] Add `topic String?` to Test (or a TestTopic table if a test covers several topics).
- [ ] Student analytics: score trend (line), average by topic (weakest first), rank in batch.
- [ ] Batch analytics: average per test, weakest topics for the whole batch.

### 5.3 Students-at-risk alerts (main selling point)

Daily computed list (on request is fine; no cron needed at first). A student is at risk if any of:

- attendance in the last 14 days < 70%, or dropped by 20+ points vs the previous 14 days
- last two test scores both below 40%, or dropped by 15+ points
- fee overdue by more than 10 days

- [ ] `GET /api/insights/at-risk` returns student, batch, reasons (human readable, e.g. "Attendance fell from 92% to 61%"), parent phone.
- [ ] Dashboard "Needs attention" card (top 5) + full page. Each row: Call parent (tel: link) and WhatsApp parent (wa.me link with a polite pre-filled message).

### 5.4 Fee collection forecast and reminders

- [ ] Dashboard: "₹42,000 still to collect this month from 14 students".
- [ ] Fees page: Send reminders → list of due students, each with a WhatsApp button that opens `https://wa.me/<91phone>?text=<polite reminder with amount and due date>`. No paid WhatsApp API for now.
- [ ] Auto-generate monthly fee records on the 1st (button "Generate this month's fees" is fine for v2).
- [ ] PDF fee receipt (pdfkit) with centre name, student, amount, date, mode, receipt number.

### 5.5 Monthly parent report

- [ ] One clean page per student per month: attendance %, fees status, test scores with topic notes, a short teacher remark field.
- [ ] Shareable: public read-only link with a random token (expires in 30 days) + Share on WhatsApp button. Also downloadable as PDF.
- [ ] Language toggle English / Hindi for the report labels.

**Done when:** in a demo I can show "Needs attention", pending fees, an enquiry converting to a student, and a parent report on WhatsApp.

## Phase 6 — Automatic billing with Razorpay (2–3 days, only after first paying clients)

- [ ] Create plans in the Razorpay dashboard (₹299 / ₹499 monthly). Store plan IDs in env.
- [ ] `POST /api/billing/subscribe` → create Razorpay subscription for the centre, save razorpaySubscriptionId, return details for Razorpay Checkout.
- [ ] Frontend: open Razorpay Checkout from `/app/billing`.
- [ ] `POST /api/webhooks/razorpay` (raw body!) → verify the webhook signature, then handle: activated / charged → ACTIVE + update currentPeriodEnd; halted / pending → PAST_DUE; cancelled → CANCELLED. Make the handler idempotent (store processed event IDs).
- [ ] Test fully in Razorpay test mode before going live.

## Phase 7 — QR ID cards and check-in (2–3 days, premium feature)

- [ ] Add `cardToken String @unique` to Student (random, `crypto.randomBytes(16).toString('hex')`); "Reissue card" regenerates it.
- [ ] Add `checkInTime DateTime?` and `method String @default("MANUAL")` to Attendance.
- [ ] Printable ID cards PDF: 8 cards per A4 page with centre name, student photo/initials, name, batch, ID, QR (qrcode package).
- [ ] Scan page (`/app/scan`) using html5-qrcode: shows "✓ Aarav Sharma — Present — 5:02 PM", prevents duplicates for the same day.
- [ ] Optional: WhatsApp link to notify the parent of arrival.

## Phase 8 — Quality (ongoing)

- [ ] Backend tests with jest + supertest for: register centre, login, tenant isolation (a user from centre A can never read centre B's data), subscription middleware, at-risk logic.
- [ ] Loading, empty and error states on every page.
- [ ] Mobile check for teacher and parent pages.
- [ ] Basic audit log for fee changes (who marked paid, when).

## Copy-paste prompts for Claude Code

Start each session in the coachdesk folder.

- **Phase 0:** Read ROADMAP.md and the whole codebase. Do Phase 0 only. Follow the rules in section 0. Explain each change simply, then stop and give me a test checklist.
- **Phase 1:** Read ROADMAP.md. Do Phase 1 only (routing, landing page, register centre with 14-day trial, setup checklist). Follow the design rules. Explain each file, commit after each task, then stop with a test checklist.
- **Phase 2:** Read ROADMAP.md. Do Phase 2 only (subscription fields, migration, middleware, plan limits, trial banner, billing page with manual UPI). Explain, commit, stop with a test checklist.
- **Phase 3:** Read ROADMAP.md. Do Phase 3 only (super-admin panel). Explain, commit, stop with a test checklist.
- **Phase 4:** Read ROADMAP.md. Help me with Phase 4 step by step: tell me exactly what to click on Render, Vercel and Neon, and what env vars to set. Make the code changes needed for production.
- **Phase 5 (one feature per session):** Read ROADMAP.md. Do Phase 5.1 only (Enquiry tracker). Explain, commit, stop with a test checklist. (Then 5.2, 5.3, 5.4, 5.5 the same way.)
- **Phase 6 / 7:** same pattern, one phase per session.

## Suggested timeline (with the job search running in parallel)

| When | What |
| --- | --- |
| Week 1 | Phase 0, 1, 2 |
| Week 2 | Phase 3, 4 — live link on resume, start demos to centres |
| Weeks 3–4 | Phase 5.1 → 5.5 |
| After first paying centres | Phase 6, then 7 |
