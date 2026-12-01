// Fills the database with a DEMO centre so the app has something to show.
// Run it with:  npx prisma db seed   (or: npm run db:seed)
//
// It creates "Bright Future Academy" with:
//   1 admin, 2 teachers, 5 parents, 4 batches, 40 students,
//   30 days of attendance, 3 months of fees (paid / due / overdue),
//   3 tests per batch with marks.
//
// It deletes the old demo centre first, so you can run it as often as you
// like. Other centres are never touched. All names and numbers are made up.
//
// On Render the build runs "node prisma/seed.js --if-enabled": the demo is
// only (re)created when the env variable SEED_DEMO=true, so it refreshes on
// every deploy for showing to clients, and never runs by accident.
require("dotenv").config({ quiet: true });

if (process.argv.includes("--if-enabled") && process.env.SEED_DEMO !== "true") {
  console.log("Demo seed skipped (set SEED_DEMO=true to load the demo centre).");
  process.exit(0);
}

const bcrypt = require("bcryptjs");
const prisma = require("../src/lib/prisma");
const { todayISO, currentMonth, toDbDate, lastNDays } = require("../src/utils/dates");
const { trialEndDate } = require("../src/utils/plans");

const DEMO_CENTRE = "Bright Future Academy";
const DEMO_ADMIN = "admin@demo.com";
const DEMO_PASSWORD = "Demo@1234";

// A fixed "random" generator, so every run creates the same demo data.
let seed = 42;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const FIRST_NAMES = [
  "Aarav", "Diya", "Vihaan", "Ananya", "Arjun", "Saanvi", "Reyansh", "Myra", "Kabir", "Ishita",
  "Aditya", "Kiara", "Rohan", "Meera", "Sai", "Anika", "Krishna", "Riya", "Dev", "Tara",
  "Yash", "Nisha", "Om", "Pooja", "Arnav", "Avni", "Dhruv", "Isha", "Karan", "Neha",
  "Pranav", "Sneha", "Rudra", "Tanvi", "Shaurya", "Aditi", "Vivaan", "Kavya", "Atharv", "Zara",
];
const LAST_NAMES = ["Sharma", "Reddy", "Verma", "Iyer", "Khan", "Patel", "Nair", "Gupta", "Rao", "Singh", "Menon", "Joshi"];

const BATCHES = [
  { name: "Class 10 Maths – Evening", subject: "Maths", className: "10", timing: "Mon, Wed, Fri · 5:00 – 6:30 PM",
    room: "Room 1 (Main hall)", capacity: 12, monthlyFee: 1500, teacher: 0, topics: ["Algebra", "Geometry", "Trigonometry"] },
  { name: "Class 9 Science – Morning", subject: "Science", className: "9", timing: "Tue, Thu, Sat · 7:00 – 8:30 AM",
    room: "Room 2 (Lab)", capacity: 12, monthlyFee: 1200, teacher: 1, topics: ["Physics", "Chemistry", "Biology"] },
  { name: "Class 12 Physics – Weekend", subject: "Physics", className: "12", timing: "Sat, Sun · 10:00 AM – 12:00 PM",
    room: "Room 1 (Main hall)", capacity: 12, monthlyFee: 2000, teacher: 0, topics: ["Electrostatics", "Optics", "Modern Physics"] },
  { name: "Class 11 Chemistry – Evening", subject: "Chemistry", className: "11", timing: "Tue, Thu · 6:00 – 7:30 PM",
    room: "Room 3", capacity: 12, monthlyFee: 1800, teacher: 1, topics: ["Mole Concept", "Atomic Structure", "Bonding"] },
];

// Removes the previous demo centre and everything in it.
async function removeOldDemo() {
  const old = await prisma.centre.findFirst({ where: { users: { some: { email: DEMO_ADMIN } } } });
  if (!old) return;
  const inCentre = { student: { centreId: old.id } };
  await prisma.$transaction([
    prisma.mark.deleteMany({ where: inCentre }),
    prisma.attendance.deleteMany({ where: inCentre }),
    prisma.fee.deleteMany({ where: inCentre }),
    prisma.test.deleteMany({ where: { batch: { centreId: old.id } } }),
    prisma.student.deleteMany({ where: { centreId: old.id } }),
    prisma.batch.deleteMany({ where: { centreId: old.id } }),
    prisma.user.deleteMany({ where: { centreId: old.id } }),
    prisma.centre.delete({ where: { id: old.id } }),
  ]);
}

// "2026-12" -> "2026-11"
function previousMonth(month) {
  const [y, m] = month.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

async function main() {
  await removeOldDemo();
  const password = await bcrypt.hash(DEMO_PASSWORD, 10);

  // 1. Centre + admin (owner)
  const centre = await prisma.centre.create({
    data: {
      name: DEMO_CENTRE,
      city: "Koramangala, Bengaluru",
      // The demo must never become read-only, so it is "paid" for 10 years.
      subscriptionStatus: "ACTIVE",
      trialEndsAt: trialEndDate(),
      currentPeriodEnd: new Date(Date.now() + 10 * 365 * 24 * 60 * 60 * 1000),
      phone: "90000 00000",
      users: { create: { name: "Rajesh Kumar", email: DEMO_ADMIN, phone: "90000 00000", password, role: "ADMIN" } },
    },
  });
  const centreId = centre.id;

  // 2. Teachers
  const teachers = [];
  for (const t of [
    { name: "Priya Menon", email: "teacher@demo.com", phone: "90000 00001" },
    { name: "Rahul Desai", email: "teacher2@demo.com", phone: "90000 00002" },
  ]) {
    teachers.push(await prisma.user.create({ data: { ...t, password, role: "TEACHER", centreId } }));
  }

  // 3. Batches
  const batches = [];
  for (const { teacher, topics, className, ...b } of BATCHES) {
    const batch = await prisma.batch.create({ data: { ...b, teacherId: teachers[teacher].id, centreId } });
    batches.push({ ...batch, topics, className });
  }

  // 4. Students: 10 per batch. Every student gets a "profile" that shapes
  //    their demo data, so the dashboard has a realistic mix:
  //    most are regular, a few attend less, a few score low.
  const students = [];
  for (let i = 0; i < 40; i++) {
    const batch = batches[i % batches.length];
    const first = FIRST_NAMES[i];
    const last = i === 1 ? "Sharma" : LAST_NAMES[i % LAST_NAMES.length]; // student 0 and 1 are siblings
    const profile = i % 9 === 4 ? "irregular" : i % 11 === 6 ? "struggling" : "regular";
    const student = await prisma.student.create({
      data: {
        name: `${first} ${last}`,
        className: batch.className,
        phone: `97000 ${30000 + i}`,
        centreId,
        batchId: batch.id,
        // A few joined this month, the rest earlier.
        joinDate: toDbDate(i >= 37 ? `${currentMonth()}-01` : "2026-06-01"),
      },
    });
    students.push({ ...student, batch, profile });
  }

  // 5. Parents: 5 parent logins. parent@demo.com has two children (siblings),
  //    so the parent view shows its child switcher.
  const parentLinks = [
    { name: "Sunita Sharma", email: "parent@demo.com", children: [0, 1] },
    { name: "Manoj Reddy", email: "parent2@demo.com", children: [2] },
    { name: "Lakshmi Iyer", email: "parent3@demo.com", children: [3] },
    { name: "Imran Khan", email: "parent4@demo.com", children: [4] },
    { name: "Kavita Patel", email: "parent5@demo.com", children: [5] },
  ];
  for (const [i, p] of parentLinks.entries()) {
    const parent = await prisma.user.create({
      data: { name: p.name, email: p.email, phone: `98000 1000${i}`, password, role: "PARENT", centreId },
    });
    await prisma.student.updateMany({
      where: { id: { in: p.children.map((c) => students[c].id) } },
      data: { parentId: parent.id },
    });
  }

  // 6. Attendance for the last 30 days (Sundays off)
  const attendance = [];
  for (const date of lastNDays(30)) {
    if (new Date(`${date}T00:00:00Z`).getUTCDay() === 0) continue;
    for (const s of students) {
      const chance = s.profile === "irregular" ? 0.55 : s.profile === "struggling" ? 0.8 : 0.93;
      attendance.push({
        date: toDbDate(date),
        studentId: s.id,
        batchId: s.batchId,
        status: random() < chance ? "PRESENT" : "ABSENT",
      });
    }
  }
  await prisma.attendance.createMany({ data: attendance });

  // 7. Fees for 3 months: two months ago (almost all paid), last month
  //    (some still unpaid = overdue), this month (some paid, rest due).
  const thisMonth = currentMonth();
  const lastMonth = previousMonth(thisMonth);
  const twoAgo = previousMonth(lastMonth);
  const fees = [];
  students.forEach((s, i) => {
    const paid = (month, day) => ({
      studentId: s.id, month, amount: s.batch.monthlyFee, status: "PAID",
      paidOn: toDbDate(`${month}-${day}`), mode: i % 3 === 0 ? "CASH" : "UPI",
    });
    const due = (month) => ({ studentId: s.id, month, amount: s.batch.monthlyFee, status: "DUE" });

    fees.push(i % 13 === 7 ? due(twoAgo) : paid(twoAgo, "05")); // a few very late payers
    fees.push(i % 5 === 2 || s.profile === "irregular" ? due(lastMonth) : paid(lastMonth, "06"));
    if (s.joinDate.toISOString().slice(0, 7) <= thisMonth) {
      fees.push(i % 3 === 0 ? paid(thisMonth, "01") : due(thisMonth));
    }
  });
  await prisma.fee.createMany({ data: fees });

  // 8. Three tests per batch (one per topic), with marks for every student.
  const testDates = [lastNDays(40)[0], lastNDays(25)[0], lastNDays(10)[0]];
  for (const batch of batches) {
    for (let t = 0; t < 3; t++) {
      const topic = batch.topics[t];
      const test = await prisma.test.create({
        data: { name: `${topic} – Unit test`, topic, date: toDbDate(testDates[t]), maxMarks: 50, batchId: batch.id },
      });
      const marks = students
        .filter((s) => s.batchId === batch.id)
        .map((s) => {
          // struggling students score lower and get worse; others vary a little
          const base = s.profile === "struggling" ? 0.5 - t * 0.08 : s.profile === "irregular" ? 0.6 : 0.74;
          const score = Math.round(Math.min(1, Math.max(0.15, base + (random() - 0.5) * 0.3)) * 50);
          return { testId: test.id, studentId: s.id, score };
        });
      await prisma.mark.createMany({ data: marks });
    }
  }

  console.log(`Demo data created for "${DEMO_CENTRE}" (today: ${todayISO()})`);
  console.log(`  ${students.length} students, ${batches.length} batches, ${attendance.length} attendance records, ${fees.length} fee records`);
  console.log(`  Admin:   ${DEMO_ADMIN}   / ${DEMO_PASSWORD}`);
  console.log(`  Teacher: teacher@demo.com / ${DEMO_PASSWORD}`);
  console.log(`  Parent:  parent@demo.com  / ${DEMO_PASSWORD}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
