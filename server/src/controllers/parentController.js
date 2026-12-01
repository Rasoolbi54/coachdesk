// Parent view: everything about the parent's own children, nothing else.
const prisma = require("../lib/prisma");
const { studentAnalytics } = require("../utils/analytics");
const { toISODate, isOverdue, currentMonth } = require("../utils/dates");

// GET /api/parent/children
async function getChildren(req, res) {
  const students = await prisma.student.findMany({
    // parentId = the logged-in parent, so they only ever see their own children
    where: { parentId: req.user.id, centreId: req.user.centreId },
    include: {
      batch: { select: { id: true, name: true, subject: true, timing: true, teacher: { select: { name: true } } } },
      attendance: { orderBy: { date: "desc" }, take: 120, select: { date: true, status: true } },
      fees: { orderBy: { month: "desc" }, take: 12 },
    },
    orderBy: { name: "asc" },
  });

  const month = currentMonth();

  const children = await Promise.all(
    students.map(async (s) => {
      const attendance = s.attendance.map((a) => ({ date: toISODate(a.date), status: a.status }));
      const thisMonth = attendance.filter((a) => a.date.startsWith(month));
      const pct = (list) =>
        list.length ? Math.round((list.filter((a) => a.status === "PRESENT").length / list.length) * 100) : null;

      return {
        id: s.id,
        name: s.name,
        className: s.className,
        batch: s.batch,
        attendance,
        attendancePercent: pct(attendance),
        attendanceThisMonth: pct(thisMonth),
        fees: s.fees.map((f) => ({ ...f, overdue: f.status === "DUE" && isOverdue(f.month) })),
        analytics: await studentAnalytics(s.id, s.batchId),
      };
    })
  );

  res.json({ children });
}

module.exports = { getChildren };
