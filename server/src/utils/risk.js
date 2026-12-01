// "Needs attention": finds students who might drop out, so the owner can
// call the parent early. A student is flagged when one or more of these is true:
//   - attendance in the last 14 days is below 75%
//   - absent for the last 3 or more classes in a row
//   - scored below 40% in their latest test
//   - has an overdue fee
// Students with more problems come first.
const prisma = require("../lib/prisma");
const { lastNDays, toDbDate, toISODate, daysOverdue, isOverdue } = require("./dates");

const LOW_ATTENDANCE = 75; // percent
const ABSENT_STREAK = 3; // classes in a row
const LOW_SCORE = 40; // percent

async function studentsNeedingAttention(centreId, limit = 5) {
  const since = toDbDate(lastNDays(14)[0]);

  const students = await prisma.student.findMany({
    where: { centreId, active: true },
    select: {
      id: true,
      name: true,
      className: true,
      batch: { select: { name: true } },
      parent: { select: { name: true, phone: true } },
      attendance: { where: { date: { gte: since } }, orderBy: { date: "desc" }, select: { date: true, status: true } },
      marks: {
        orderBy: { test: { date: "desc" } },
        take: 1,
        select: { score: true, test: { select: { name: true, maxMarks: true } } },
      },
      fees: { where: { status: "DUE" }, select: { month: true, amount: true } },
    },
  });

  const flagged = [];
  for (const s of students) {
    const reasons = [];
    let severity = 0;

    // 1. Attendance in the last 14 days
    const total = s.attendance.length;
    const present = s.attendance.filter((a) => a.status === "PRESENT").length;
    const pct = total ? Math.round((present / total) * 100) : null;
    let streak = 0;
    for (const a of s.attendance) {
      if (a.status !== "ABSENT") break;
      streak += 1;
    }
    if (streak >= ABSENT_STREAK) {
      reasons.push({ type: "attendance", text: `Absent for the last ${streak} classes` });
      severity += 2;
    } else if (pct !== null && total >= 4 && pct < LOW_ATTENDANCE) {
      reasons.push({ type: "attendance", text: `Attendance fell to ${pct}% (absent ${total - present} of last ${total} classes)` });
      severity += 1;
    }

    // 2. Latest test score
    const latest = s.marks[0];
    if (latest) {
      const score = Math.round((latest.score / latest.test.maxMarks) * 100);
      if (score < LOW_SCORE) {
        reasons.push({ type: "marks", text: `Scored ${score}% in ${latest.test.name}` });
        severity += 1;
      }
    }

    // 3. Overdue fees
    const overdue = s.fees.filter((f) => isOverdue(f.month));
    if (overdue.length) {
      const amount = overdue.reduce((sum, f) => sum + f.amount, 0);
      const days = Math.max(...overdue.map((f) => daysOverdue(f.month)));
      reasons.push({ type: "fees", text: `₹${amount.toLocaleString("en-IN")} fee overdue for ${days} days`, amount });
      severity += days > 30 ? 2 : 1;
    }

    if (reasons.length) {
      flagged.push({
        id: s.id,
        name: s.name,
        className: s.className,
        batch: s.batch.name,
        parent: s.parent,
        lastSeen: s.attendance.find((a) => a.status === "PRESENT") ? toISODate(s.attendance.find((a) => a.status === "PRESENT").date) : null,
        reasons,
        severity: severity + reasons.length,
      });
    }
  }

  flagged.sort((a, b) => b.severity - a.severity || a.name.localeCompare(b.name));
  return { count: flagged.length, students: flagged.slice(0, limit) };
}

module.exports = { studentsNeedingAttention };
