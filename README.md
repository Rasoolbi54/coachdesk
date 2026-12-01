# CoachDesk

**From first enquiry to fee receipt — one simple app for coaching centres that also tells the owner what needs attention today.**

CoachDesk is a web app for small coaching and tuition centres in India (50–300 students). It replaces attendance registers, fee notebooks and scattered WhatsApp updates with one calm, simple tool, and gives parents their own view on their phone.

Many centres can sign up and use the same app (multi-tenant). Each centre only ever sees its own data.

## Screenshots

> _Screenshots coming soon._
>
> | Dashboard | Students | Attendance | Fees |
> | --- | --- | --- | --- |
> | `docs/dashboard.png` | `docs/students.png` | `docs/attendance.png` | `docs/fees.png` |

## Features

**For the centre owner (Admin)**

- **Dashboard:** active students, today's attendance, fees collected vs pending, 30-day attendance trend, overdue fees and today's batches.
- **Needs attention:** flags students with falling attendance, low test scores or overdue fees, with a one-tap "Call parent".
- **Students:** searchable directory with class, batch and fee-status filters, CSV export, roll numbers and a full profile page.
- **Batches:** schedule, teacher, room and seat capacity with occupancy, plus a teachers and rooms overview.
- **Fees:** monthly fee records, Paid / Due / Overdue tabs, mark paid by Cash or UPI, printable receipts, CSV export.
- **Tests & marks:** marks entry, rank in batch, score trend and weak topics per student.
- **Teachers & parents:** create logins for staff and parents.

**For teachers:** their batches, attendance ("Mark all present", then tap the absent few) and marks entry.

**For parents:** their child's attendance calendar, fee status and test results, on mobile.

## Tech stack

| Part | Tools |
| --- | --- |
| Frontend | React (Vite), React Router, Tailwind CSS, Axios, Recharts |
| Backend | Node.js, Express, Prisma 6, Zod (validation), JWT + bcrypt (auth) |
| Database | PostgreSQL on Neon |
| Security | helmet, CORS allow-list, rate-limited login, every query scoped to the user's centre |

## Run it locally

You need **Node.js 20+** and a free **PostgreSQL database on [Neon](https://neon.tech)**.

**1. Backend** (`server/`)

```bash
cd server
npm install
cp .env.example .env        # then fill in DATABASE_URL, JWT_SECRET and CLIENT_URL
npx prisma migrate deploy   # creates the tables
npx prisma db seed          # adds the demo centre (safe to run again)
npm run dev                 # API on http://localhost:5000
```

**2. Frontend** (`client/`, in a second terminal)

```bash
cd client
npm install
npm run dev                 # app on http://localhost:5173
```

Open http://localhost:5173 and log in with a demo account below.

### Environment variables

| File | Variable | What it is |
| --- | --- | --- |
| `server/.env` | `DATABASE_URL` | Neon connection string |
| | `JWT_SECRET` | Long random text used to sign login tokens |
| | `PORT` | API port (default 5000) |
| | `CLIENT_URL` | Address of the React app; only this site may call the API |
| | `SUPER_ADMIN_EMAILS` | Emails allowed to open the `/superadmin` panel |
| | `SEED_DEMO` | `true` = reload the demo centre on every deploy |
| `client/.env` | `VITE_API_URL` | API address in production (leave empty locally) |
| | `VITE_SHOW_DEMO_LOGINS` | `true` = show demo logins on the login page |
| | `VITE_CONTACT_EMAIL` | Contact email in the landing page footer |
| | `VITE_BILLING_UPI_ID`, `VITE_BILLING_WHATSAPP` | Manual payment details on the Billing page |

`.env` files are never committed; see the `.env.example` files.

## Deployment

| Part | Host | Settings |
| --- | --- | --- |
| API | Render (web service, root `server/`) | Build: `npm install && npm run build` · Start: `npm start` · Health check: `/api/health` |
| App | Vercel (root `client/`, Vite preset) | `vercel.json` sends every address to `index.html`, so refreshing `/app/...` works |
| Database | Neon, separate `production` branch | Migrations run automatically during the Render build |

`npm run build` on the server runs `prisma generate`, applies new migrations, and reloads the demo centre when `SEED_DEMO=true`. The demo centre never expires and is left out of the super-admin totals.

## Demo logins

After `npx prisma db seed`, the demo centre **Bright Future Academy** has 40 students, 4 batches, 30 days of attendance, 3 months of fees and 12 tests.

| Role | Email | Password |
| --- | --- | --- |
| Owner (Admin) | admin@demo.com | Demo@1234 |
| Teacher | teacher@demo.com | Demo@1234 |
| Parent | parent@demo.com | Demo@1234 |

All demo names and phone numbers are made up.

## Project structure

```
client/                 React app
  src/pages/            screens (admin/, teacher/, parent/, shared/)
  src/components/       reusable pieces (sidebar, tables, modals, charts)
  src/api/axios.js      one place for all API calls
server/                 Express API
  prisma/schema.prisma  database tables
  prisma/migrations/    database change history
  prisma/seed.js        demo data
  src/routes/           URLs, who may use them, input checks (Zod)
  src/controllers/      the logic for each feature
  src/middleware/       login check, role check, security, errors
  src/utils/            dates, access checks, analytics, risk alerts
```

## Roadmap

Free trial and billing, super-admin panel, enquiry tracker, WhatsApp fee reminders, monthly parent reports and QR attendance are planned. See [ROADMAP.md](ROADMAP.md).
