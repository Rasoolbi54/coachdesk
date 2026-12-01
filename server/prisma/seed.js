// Fills the database with a DEMO centre so the app has something to show.
// Run it with:  npm run db:seed
// It deletes the old demo centre first, so you can run it as often as you like.
// All names, emails and phone numbers here are made up.
require("dotenv").config();
const bcrypt = require("bcryptjs");
const prisma = require("../src/lib/prisma");
const { todayISO, currentMonth, toDbDate, lastNDays } = require("../src/utils/dates");

const DEMO_CENTRE = "Bright Future Academy";
const DEMO_PASSWORD = "demo1234";

// A fixed "random" generator, so every run creates the same demo data.
let seed = 42;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const firstNames = ["Aarav", "Diya", "Vihaan", "Ananya", "Arjun", "Saanvi", "Reyansh", "Myra", "Kabir", "Ishita",
  "Aditya", "Kiara", "Rohan", "Meera", "Sai", "Anika", "Krishna", "Riya", "Dev", "Tara", "Yash", "Nisha", "Om", "Pooja"];
const lastNames = ["Sharma", "Reddy", "Verma", "Iyer", "Khan", "Patel", "Nair", "Gupta", "Rao", "Singh"];

async function removeOldDemo() {
  const old = await prisma.centre.findFirst({ where: { name: DEMO_CENTRE, users: { some: { email: "admin@demo.com" } } } });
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

function previousMonth(month) {
  const [y, m] = month.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

async function main() {
  await removeOldDemo();
  const password = await bcrypt.hash(DEMO_PASSWORD, 10);

  // 1. Centre + admin
  const centre = await prisma.centre.create({
    data: {
      name: DEMO_CENTRE,
      city: "Hyderabad",
      phone: "90000 00000",
      users: { create: { name: "Demo Owner", email: "admin@demo.com", password, role: "ADMIN" } },
    },
  });
  const centreId = centre.id;

  // 2. Teachers
  const [t1, t2] = await Promise.all(
    [
      { name: "Priya Menon", email: "teacher@demo.com" },
      { name: "Rahul Desai", email: "teacher2@demo.com" },
    ].map((t) => prisma.user.create({ data: { ...t, phone: "90000 00001", password, role: "TEACHER", centreId } }))
  );

  // 3. Batches
  const batchInfo = [
    { name: "Class 10 Maths – Evening", subject: "Maths", timing: "Mon, Wed, Fri · 5:00 – 6:30 PM", room: "Room 1 (Main hall)", capacity: 10, monthlyFee: 1500, teacherId: t1.id,
      topics: ["Algebra", "Geometry", "Trigonometry", "Statistics"] },
    { name: "Class 9 Science – Morning", subject: "Science", timing: "Tue, Thu, Sat · 7:00 – 8:30 AM", room: "Room 2 (Lab)", capacity: 12, monthlyFee: 1200, teacherId: t2.id,
      topics: ["Physics", "Chemistry", "Biology"] },
    { name: "Class 12 Physics – Weekend", subject: "Physics", timing: "Sat, Sun · 10:00 AM – 12:00 PM", room: "Room 1 (Main hall)", capacity: 10, monthlyFee: 2000, teacherId: t1.id,
      topics: ["Electrostatics", "Optics", "Modern Physics"] },
  ];
  const batches = [];
  for (const { topics, ...b } of batchInfo) {
    batches.push({ ...(await prisma.batch.create({ data: { ...b, centreId } })), topics });
  }

  // 4. Students, each with a parent login. The first parent is parent@demo.com.
  const students = [];
  for (let i = 0; i < firstNames.length; i++) {
    const batch = batches[i % batches.length];
    const name = `${firstNames[i]} ${lastNames[i % lastNames.length]}`;
    const parent = await prisma.user.create({
      data: {
        name: `Parent of ${firstNames[i]}`,
        email: i === 0 ? "parent@demo.com" : `parent${i + 1}@demo.com`,
        phone: `98000 ${String(10000 + i).slice(-5)}`,
        password,
        role: "PARENT",
        centreId,
      },
    });
    const student = await prisma.student.create({
      data: {
        name,
        className: batch.subject === "Physics" ? "12" : batch.subject === "Science" ? "9" : "10",
        phone: `97000 ${String(20000 + i).slice(-5)}`,
        centreId,
        batchId: batch.id,
        parentId: parent.id,
        joinDate: toDbDate("2026-06-01"),
        // a "regularity" score: some students attend and score less (useful for risk alerts later)
      },
    });
    students.push({ ...student, batch, regular: i % 7 === 3 ? 0.55 : 0.92 });
  }

  // 5. Attendance for the last 30 days (Sundays off)
  const attendance = [];
  for (const date of lastNDays(30)) {
    if (new Date(`${date}T00:00:00Z`).getUTCDay() === 0) continue;
    for (const s of students) {
      attendance.push({ date: toDbDate(date), studentId: s.id, batchId: s.batchId,
        status: random() < s.regular ? "PRESENT" : "ABSENT" });
    }
  }
  await prisma.attendance.createMany({ data: attendance });

  // 6. Fees: last month mostly paid, this month partly paid
  const month = currentMonth();
  const lastMonth = previousMonth(month);
  const fees = [];
  students.forEach((s, i) => {
    const lastPaid = i % 6 !== 5;
    fees.push({ studentId: s.id, month: lastMonth, amount: s.batch.monthlyFee,
      status: lastPaid ? "PAID" : "DUE", paidOn: lastPaid ? toDbDate(`${lastMonth}-05`) : null, mode: lastPaid ? (i % 2 ? "UPI" : "CASH") : null });
    const nowPaid = i % 3 === 0;
    fees.push({ studentId: s.id, month, amount: s.batch.monthlyFee,
      status: nowPaid ? "PAID" : "DUE", paidOn: nowPaid ? toDbDate(`${month}-04`) : null, mode: nowPaid ? "UPI" : null });
  });
  await prisma.fee.createMany({ data: fees });

  // 7. Tests with topics, and marks for every student
  const testDates = lastNDays(60).filter((_, i) => i % 12 === 5);
  for (const batch of batches) {
    for (let t = 0; t < testDates.length; t++) {
      const topic = batch.topics[t % batch.topics.length];
      const test = await prisma.test.create({
        data: { name: `${topic} – Unit test`, topic, date: toDbDate(testDates[t]), maxMarks: 50, batchId: batch.id },
      });
      const marks = students
        .filter((s) => s.batchId === batch.id)
        .map((s) => {
          const base = s.regular > 0.9 ? 0.72 : 0.5;
          const score = Math.round(Math.min(1, Math.max(0.2, base + (random() - 0.5) * 0.4)) * 50);
          return { testId: test.id, studentId: s.id, score };
        });
      await prisma.mark.createMany({ data: marks });
    }
  }

  console.log(`Demo data created for "${DEMO_CENTRE}" (today: ${todayISO()})`);
  console.log(`  Admin:   admin@demo.com   / ${DEMO_PASSWORD}`);
  console.log(`  Teacher: teacher@demo.com / ${DEMO_PASSWORD}`);
  console.log(`  Parent:  parent@demo.com  / ${DEMO_PASSWORD}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
