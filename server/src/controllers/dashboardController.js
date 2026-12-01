// Owner's dashboard: key numbers, attendance trend, students needing
// attention, today's batches and the overdue fees list.
const prisma = require("../lib/prisma");
const { todayISO, currentMonth, toDbDate, toISODate, lastNDays, isOverdue, daysOverdue } = require("../utils/dates");
const { studentsNeedingAttention } = require("../utils/risk");

const TREND_DAYS = 30;

// GET /api/dashboard
async function getDashboard(req, res) {
  const centreId = req.user.centreId;
  const inCentre = { student: { centreId } };
  const todayIso = todayISO();
  const today = toDbDate(todayIso);
  const month = currentMonth();
  const days = lastNDays(TREND_DAYS);

  // Run all the database queries at the same time (faster).
  const [activeStudents, newThisMonth, batches, todayByBatch, monthFees, recentAttendance, dueFees, attention, anyAttendance] =
    await Promise.all([
      prisma.student.count({ where: { centreId, active: true } }),
      prisma.student.count({ where: { centreId, active: true, joinDate: { gte: toDbDate(`${month}-01`) } } }),
      prisma.batch.findMany({
        where: { centreId },
        include: {
          teacher: { select: { name: true } },
          _count: { select: { students: { where: { active: true } } } },
        },
        orderBy: { name: "asc" },
      }),
      prisma.attendance.groupBy({
        by: ["batchId", "status"],
        where: { ...inCentre, date: today },
        _count: { _all: true },
      }),
      prisma.fee.groupBy({ by: ["status"], where: { ...inCentre, month }, _sum: { amount: true }, _count: { _all: true } }),
      prisma.attendance.findMany({
        where: { ...inCentre, date: { gte: toDbDate(days[0]) } },
        select: { date: true, status: true },
      }),
      prisma.fee.findMany({
        where: { ...inCentre, status: "DUE", month: { lte: month } },
        include: { student: { select: { id: true, name: true, phone: true, batch: { select: { name: true } } } } },
      }),
      studentsNeedingAttention(centreId),
      prisma.attendance.findFirst({ where: inCentre, select: { id: true } }), // marked attendance ever?
    ]);

  // --- Today's attendance, overall and per batch ---
  const count = (batchId, status) =>
    todayByBatch.find((r) => r.batchId === batchId && r.status === status)?._count._all ?? 0;
  const presentToday = todayByBatch.filter((r) => r.status === "PRESENT").reduce((s, r) => s + r._count._all, 0);
  const markedToday = todayByBatch.reduce((s, r) => s + r._count._all, 0);
  const batchesMarked = new Set(todayByBatch.map((r) => r.batchId)).size;

  const todaysBatches = batches.map((b) => {
    const present = count(b.id, "PRESENT");
    const absent = count(b.id, "ABSENT");
    return {
      id: b.id,
      name: b.name,
      subject: b.subject,
      timing: b.timing,
      teacher: b.teacher?.name ?? null,
      students: b._count.students,
      marked: present + absent > 0,
      present,
    };
  });

  // --- Fees this month ---
  const feeSum = (status) => monthFees.find((f) => f.status === status)?._sum.amount ?? 0;
  const collected = feeSum("PAID");
  const pending = feeSum("DUE");
  const billed = collected + pending;

  // --- Attendance % per day for the last 30 days (null = nothing marked) ---
  const perDay = Object.fromEntries(days.map((d) => [d, { present: 0, total: 0 }]));
  for (const a of recentAttendance) {
    const day = perDay[toISODate(a.date)];
    if (!day) continue;
    day.total += 1;
    if (a.status === "PRESENT") day.present += 1;
  }
  const attendanceTrend = days.map((date) => ({
    date,
    percent: perDay[date].total ? Math.round((perDay[date].present / perDay[date].total) * 1000) / 10 : null,
  }));

  // --- Overdue fees, oldest first ---
  const overdue = dueFees
    .filter((f) => isOverdue(f.month))
    .map((f) => ({
      id: f.id,
      month: f.month,
      amount: f.amount,
      daysOverdue: daysOverdue(f.month),
      student: { id: f.student.id, name: f.student.name, phone: f.student.phone },
      batch: f.student.batch.name,
    }))
    .sort((a, b) => b.daysOverdue - a.daysOverdue || b.amount - a.amount);

  res.json({
    today: todayIso,
    month,
    // First-time setup checklist: which steps the centre has done.
    setup: {
      hasBatch: batches.length > 0,
      hasStudent: activeStudents > 0,
      hasAttendance: Boolean(anyAttendance),
    },
    stats: {
      activeStudents,
      newThisMonth,
      batches: batches.length,
      batchesMarked,
      todayAttendance: markedToday ? Math.round((presentToday / markedToday) * 100) : null,
      presentToday,
      markedToday,
      collectedThisMonth: collected,
      collectedPercent: billed ? Math.round((collected / billed) * 1000) / 10 : null,
      pendingThisMonth: pending,
    },
    attendanceTrend,
    needsAttention: attention,
    todaysBatches,
    overdue: {
      count: overdue.length,
      amount: overdue.reduce((sum, f) => sum + f.amount, 0),
      list: overdue.slice(0, 6),
    },
  });
}

module.exports = { getDashboard };
