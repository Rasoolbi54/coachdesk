## Rules
- Stack: React (Vite) + Tailwind, Express, PostgreSQL on Neon, Prisma 6
- Explain every file you create in simple words; I want to understand the code
- Never commit .env files
- Build features in the order of the "Build order" section


Coaching Centre Manager: Project Description
Nov 25, 2026 · @hussain
A web app that lets coaching and tuition centres manage students, batches, attendance, fees and test marks in one place, with a separate view for parents. Many centres can sign up and use the same app, each seeing only its own data.
Overview
The problem. Small coaching and tuition centres track attendance in registers, fees in notebooks and send updates on WhatsApp. Owners lose track of who has not paid, and parents rarely know how their child is doing.
Who it is for
• Centre owners (Admin): run the centre, track fees and see the overall picture.
• Teachers: mark attendance and enter test marks for their batches.
• Parents: see their child's attendance, fees and marks from their phone.
Goals for version 1
• A centre can go from sign-up to marking its first attendance in under 10 minutes.
• The owner sees today's attendance and pending fees on one dashboard.
• Parents can check everything without calling the centre.
• Works well on mobile, because teachers and parents mostly use phones.
User roles
Every user belongs to one centre and sees only that centre's data.
Action
Admin
Teacher
Parent
Sign up a centre, edit centre details
Yes
No
No
Add and manage teachers and parents
Yes
No
No
Create batches, assign teachers
Yes
No
No
Add students, assign to a batch
Yes
No
No
Mark attendance
Yes
Own batches
No
Create tests, enter marks
Yes
Own batches
No
Set fees, mark fees as paid
Yes
No
No
View dashboard and reports
Whole centre
Own batches
Own child only
Features
Version 1 (build by mid-December)
1.  Centre sign-up and login: owner registers the centre and becomes Admin; JWT login for all roles; password hashing with bcrypt.
2.  Teachers and parents: Admin adds them with name, phone and email; they get a login.
3.  Batches: name (for example "Class 10 Maths – Evening"), subject, timing, assigned teacher, monthly fee.
4.  Students: name, class, phone, parent, batch, join date, active or inactive.
5.  Attendance: pick a batch and date, see the student list, tap Present or Absent, save. One record per student per day.
6.  Fees: each month a fee record is created per student (amount from the batch). Admin marks it paid with date and mode (cash, UPI). Lists of due and overdue fees.
7.  Tests and marks: create a test for a batch (name, date, max marks), enter each student's marks. Test analytics: each student's score trend, weak subjects and rank in the batch (an affordable mock-test analytics feature).
8.  Parent view: child's attendance percentage and calendar, fee status, test results.
9.  Admin dashboard: total students, today's attendance %, fees collected vs pending this month, attendance trend chart.
Later (after the job, or for paying clients)
• AI weekly progress report for each student
• WhatsApp or email fee reminders
• PDF fee receipts
• Timetable and holidays
• Centre logo and colours on the dashboard
• Online fee payment (Razorpay)
Screens
Public
• Landing page: what the product does, "Register your centre" and "Login" buttons
• Register centre (centre name, city, owner name, email, phone, password)
• Login (one page for all roles; the app redirects by role)
Admin
• Dashboard: stat cards and charts
• Students: table with search and filter by batch; add/edit form; student detail page (attendance, fees, marks)
• Batches: list, add/edit, students in the batch
• Teachers and Parents: list, add/edit
• Attendance: choose batch and date, mark list
• Fees: this month's fees with filters (Paid, Due, Overdue), mark as paid
• Tests: list, create test, enter marks
• Settings: centre details
Teacher
• My batches
• Mark attendance
• Tests and marks for my batches
Parent
• My child: attendance %, monthly calendar, fee status, test results
Database design
Eight tables in PostgreSQL. Every table except Centre carries a centreId, so each centre only ever sees its own rows.
How the tables connect
• One Centre has many Users, Batches and Students.
• A User is an Admin, Teacher or Parent. A Teacher teaches many Batches; a Parent has one or more Students.
• A Batch has many Students, Attendance records and Tests.
• A Student has many Attendance records, Fee records and Marks.
• A Test has one Mark per Student.
Copy this into prisma/schema.prisma:
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  ADMIN
  TEACHER
  PARENT
}

enum AttendanceStatus {
  PRESENT
  ABSENT
}

enum FeeStatus {
  DUE
  PAID
}

model Centre {
  id        Int       @id @default(autoincrement())
  name      String
  city      String?
  phone     String?
  createdAt DateTime  @default(now())
  users     User[]
  batches   Batch[]
  students  Student[]
}

model User {
  id        Int       @id @default(autoincrement())
  name      String
  email     String    @unique
  phone     String?
  password  String
  role      Role
  centreId  Int
  centre    Centre    @relation(fields: [centreId], references: [id])
  batches   Batch[]   @relation("TeacherBatches")
  children  Student[] @relation("ParentStudents")
  createdAt DateTime  @default(now())
}

model Batch {
  id          Int          @id @default(autoincrement())
  name        String
  subject     String?
  timing      String?
  monthlyFee  Int
  centreId    Int
  centre      Centre       @relation(fields: [centreId], references: [id])
  teacherId   Int?
  teacher     User?        @relation("TeacherBatches", fields: [teacherId], references: [id])
  students    Student[]
  attendance  Attendance[]
  tests       Test[]
}

model Student {
  id         Int          @id @default(autoincrement())
  name       String
  className  String?
  phone      String?
  joinDate   DateTime     @default(now())
  active     Boolean      @default(true)
  centreId   Int
  centre     Centre       @relation(fields: [centreId], references: [id])
  batchId    Int
  batch      Batch        @relation(fields: [batchId], references: [id])
  parentId   Int?
  parent     User?        @relation("ParentStudents", fields: [parentId], references: [id])
  attendance Attendance[]
  fees       Fee[]
  marks      Mark[]
}

model Attendance {
  id        Int              @id @default(autoincrement())
  date      DateTime         @db.Date
  status    AttendanceStatus
  studentId Int
  student   Student          @relation(fields: [studentId], references: [id])
  batchId   Int
  batch     Batch            @relation(fields: [batchId], references: [id])

  @@unique([studentId, date])
}

model Fee {
  id        Int       @id @default(autoincrement())
  month     String    // "2026-12"
  amount    Int
  status    FeeStatus @default(DUE)
  paidOn    DateTime?
  mode      String?   // CASH, UPI
  studentId Int
  student   Student   @relation(fields: [studentId], references: [id])

  @@unique([studentId, month])
}

model Test {
  id       Int      @id @default(autoincrement())
  name     String
  date     DateTime @db.Date
  maxMarks Int
  batchId  Int
  batch    Batch    @relation(fields: [batchId], references: [id])
  marks    Mark[]
}

model Mark {
  id        Int     @id @default(autoincrement())
  score     Float
  testId    Int
  test      Test    @relation(fields: [testId], references: [id])
  studentId Int
  student   Student @relation(fields: [studentId], references: [id])

  @@unique([testId, studentId])
}
The @@unique lines stop duplicates: one attendance per student per day, one fee per student per month, one mark per student per test.
API endpoints
All routes start with /api. Every route except register and login needs a JWT, and the server always filters by the logged-in user's centreId.
Method
Route
Who
What it does
POST
/auth/register-centre
Public
Create centre + Admin user
POST
/auth/login
Public
Login, returns JWT and role
GET
/auth/me
All
Logged-in user's details
GET / POST
/users?role=TEACHER
Admin
List or add teachers / parents
PUT / DELETE
/users/:id
Admin
Edit or remove a user
GET / POST
/batches
Admin (Teacher: GET own)
List or create batches
PUT / DELETE
/batches/:id
Admin
Edit or delete a batch
GET / POST
/students
Admin
List (search, filter by batch) or add students
GET / PUT / DELETE
/students/:id
Admin
Student detail, edit, remove
GET
/attendance?batchId=&date=
Admin, Teacher
Attendance list for a batch and day
POST
/attendance
Admin, Teacher
Save attendance for a whole batch
GET
/fees?month=&status=
Admin
Fees for a month, filter Paid / Due
POST
/fees/generate
Admin
Create this month's fee records
PATCH
/fees/:id/pay
Admin
Mark a fee as paid
GET / POST
/tests
Admin, Teacher
List or create tests
POST
/tests/:id/marks
Admin, Teacher
Save marks for a test
GET
/dashboard
Admin
Stats and chart data
GET
/parent/children
Parent
Own children with attendance, fees, marks
Tech stack and folder structure
Part
Tool
Hosting (free tier)
Frontend
React (Vite), React Router, Tailwind CSS, Axios, Recharts
Vercel
Backend
Node.js, Express.js, JWT, bcrypt, Zod (input validation)
Render
Database
PostgreSQL with Prisma
Neon
Code
Git, GitHub (one repo, two folders)
GitHub
coaching-centre-manager/
  client/
    src/
      api/          axios instance + API calls
      components/   Sidebar, Table, StatCard, Modal, ProtectedRoute
      context/      AuthContext (user, token, role)
      pages/
        admin/      Dashboard, Students, Batches, Users, Attendance, Fees, Tests
        teacher/    MyBatches, Attendance, Tests
        parent/     ChildOverview
        Landing, Login, RegisterCentre
  server/
    prisma/schema.prisma
    src/
      routes/       auth, users, batches, students, attendance, fees, tests, dashboard, parent
      controllers/
      middleware/   auth.js (check JWT), role.js (allow roles)
      utils/
      app.js
    .env            never commit this file
  README.md
Competitors and how CoachDesk is different
The basics (attendance, fees, batches, exams) are already offered by many apps, so CoachDesk cannot win on those alone. It wins by being simple for small centres and giving the owner insights the others don't.
App
Who it's for
Strength
Weak spot for a small centre
Classplus
Tutors selling online courses
Own branded app, online classes, payments
₹19,999–31,999 a year; built for online content, not daily offline operations
Teachmint
Schools and institutes
Very broad ERP (exams, hostel, ID cards, smart boards)
Heavy and complex for a 100-student centre
Smart Classes
Small to large institutes
Long feature list: GST, refunds, SMS reminders, live classes
Many features, cluttered for a small owner
TutorBook
Solo tuition teachers
Very simple; WhatsApp fee reminders from your own number
Phone-only, single teacher; no owner dashboard or analytics
TutorOne
Tuition centres
UPI fee collection, no commission, public pricing
Closest competitor; similar core features
Tufee, ClassMitra, Tuition Plus
Small tutors and centres
Simple mobile apps for attendance, fees, exams
Mostly record-keeping; users report crashes in some reviews
Admission and lead CRMs (they handle enquiries before a student joins)
App
Type
Reported scale
Weak spot for a small centre
InstituteFlow
Low-budget ERP
500+ schools, NEET/JEE and IELTS centres
ERP-style, school-focused
IT Ways
Low-budget CRM
100+ clients across all products
General software vendor, not coaching-first
Meritto
Enterprise EdTech CRM
1,000+ education organisations
Built for colleges and large chains; costly
LeadSquared
Enterprise CRM
2,000+ enterprises, incl. Deeksha, Career Launcher
Enterprise sales tool, far too big for 100 students
Zoho CRM / Bitrix24
General CRM
300,000+ / 15M+ organisations, all industries
Not made for education; needs setup
These tools manage enquiries and admissions; the operations apps above manage students after they join. Small centres rarely get both in one simple, affordable tool.
Gaps CoachDesk will fill
1.  Student risk alerts (main differentiator): flags students likely to drop out by combining falling attendance, dropping marks and overdue fees, so the owner can call the parent before losing the student and the fee.
2.  Weak-topic test analytics: each test is tagged by topic, so teachers and parents see which topics a student is weak in, not just a total score.
3.  Monthly parent report, auto-written: one clean page per student (attendance, fees, marks, teacher remark), shareable on WhatsApp, in English or Hindi.
4.  Fee collection forecast: "₹42,000 still to collect this month, from 14 students", with a one-tap WhatsApp reminder list.
5.  QR ID-card check-in with parent alert (version 2): "Aarav reached the centre at 5:02 PM".
6.  Simple, calm design and public pricing: for centres with 50–300 students; set up in under 10 minutes.
7.  Simple enquiry tracker (mini CRM): log walk-in and phone enquiries, set follow-up reminders, and convert an enquiry into a student in one click; see how many enquiries became admissions this month.
What this changes in the plan: version 1 keeps the same core features. Add the topic field to tests now (cheap), and build risk alerts, parent reports and the fee forecast right after version 1. These are what you show in interviews and demos.
Sources: listings and store pages linked in the table, checked 27 Nov 2026.
Build order
[ ] Days 1–3: SQL basics on sqlbolt.com
[ ] Days 4–5: create repo, set up Express + Prisma + Neon, run the first migration
[ ] Days 6–7: register centre, login, JWT and role middleware; React login and protected routes
[ ] Days 8–10: batches, teachers/parents, students (API + screens)
[ ] Days 11–12: attendance
[ ] Days 13–14: fees
[ ] Days 15–16: tests and marks, parent view
[ ] Days 17–18: admin dashboard with charts
[ ] Days 19–20: landing page, mobile check, seed demo data, deploy
[ ] Day 21: README with screenshots, demo logins (demo data only), add to resume
Resume description
Coaching Centre Manager | React.js, Node.js, Express.js, PostgreSQL, Prisma
• Built a multi-tenant SaaS for coaching centres to manage students, batches, attendance, fees and test marks, with role-based access for Admin, Teacher and Parent.
• Designed a relational PostgreSQL schema with Prisma, and secured REST APIs with JWT and role-based middleware.
• Built an admin dashboard with charts for attendance trends and fee collection.