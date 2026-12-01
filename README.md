# CoachDesk

A simple web app for small coaching and tuition centres to manage students, batches, attendance, fees and test marks, with a separate view for parents. Many centres can sign up and use the same app; each sees only its own data.

## Features

- **Centre sign-up and login** for three roles: Owner (Admin), Teacher, Parent
- **Batches, students, teachers and parents**
- **Attendance**: pick a batch and date, “Mark all present”, tap the absent ones
- **Fees**: monthly fee records, Paid / Due / Overdue, mark paid by Cash or UPI
- **Tests and marks**: marks entry, rank in batch, score trend and weak topics per student
- **Parent view**: attendance calendar, fee status and test results on the phone
- **Owner dashboard**: today’s attendance, fees collected vs pending, 14-day attendance chart, overdue list

## Tech stack

- **Frontend:** React (Vite), React Router, Tailwind CSS, Axios, Recharts
- **Backend:** Node.js, Express, JWT, bcrypt, Zod
- **Database:** PostgreSQL on Neon, with Prisma 6

## Run it locally

**1. Backend**

```bash
cd server
npm install
# copy .env.example to .env and fill in your Neon DATABASE_URL
npx prisma migrate deploy   # creates the tables
npm run db:seed             # optional: demo centre with sample data
npm run dev                 # http://localhost:5000
```

**2. Frontend** (in a second terminal)

```bash
cd client
npm install
npm run dev                 # http://localhost:5173
```

## Demo logins (after `npm run db:seed`)

| Role    | Email            | Password |
| ------- | ---------------- | -------- |
| Owner   | admin@demo.com   | demo1234 |
| Teacher | teacher@demo.com | demo1234 |
| Parent  | parent@demo.com  | demo1234 |

All demo names and numbers are made up.

## Folder structure

```
client/   React app (pages, components, API calls)
server/   Express API
  prisma/schema.prisma   database tables
  prisma/seed.js         demo data
  src/routes/            which URL does what, and input checks
  src/controllers/       the logic for each feature
  src/middleware/        login check, role check, validation, errors
  src/utils/             dates, access checks, analytics
```
