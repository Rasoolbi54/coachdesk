// Attendance: pick a batch and a date, mark each student Present or Absent.
const prisma = require("../lib/prisma");
const HttpError = require("../utils/httpError");
const { getBatchForUser } = require("../utils/access");
const { toDbDate } = require("../utils/dates");

// GET /api/attendance?batchId=3&date=2026-11-27
// Returns every active student of the batch with their status that day
// (null = not marked yet).
async function getAttendance(req, res) {
  const { batchId, date } = req.data;
  const batch = await getBatchForUser(req.user, batchId);

  const students = await prisma.student.findMany({
    where: { batchId, active: true },
    select: {
      id: true,
      name: true,
      className: true,
      attendance: { where: { date: toDbDate(date) }, select: { status: true } },
    },
    orderBy: { name: "asc" },
  });

  // Each student's overall attendance % (all days ever marked), for the
  // "Overall track" column.
  const history = await prisma.attendance.groupBy({
    by: ["studentId", "status"],
    where: { studentId: { in: students.map((s) => s.id) } },
    _count: { _all: true },
  });
  const overall = (id) => {
    const rows = history.filter((h) => h.studentId === id);
    const total = rows.reduce((sum, r) => sum + r._count._all, 0);
    const present = rows.find((r) => r.status === "PRESENT")?._count._all ?? 0;
    return total ? Math.round((present / total) * 100) : null;
  };

  const teacher = batch.teacherId
    ? await prisma.user.findUnique({ where: { id: batch.teacherId }, select: { name: true } })
    : null;

  const list = students.map((s) => ({
    id: s.id,
    name: s.name,
    className: s.className,
    status: s.attendance[0]?.status ?? null,
    overallPercent: overall(s.id),
  }));

  res.json({
    batch: { id: batch.id, name: batch.name, subject: batch.subject, timing: batch.timing, teacher: teacher?.name ?? null },
    date,
    alreadySaved: list.some((s) => s.status !== null),
    students: list,
  });
}

// POST /api/attendance
// Body: { batchId, date, records: [{ studentId, status: "PRESENT" | "ABSENT" }] }
// Saves the whole batch at once. Saving again for the same day updates it.
async function saveAttendance(req, res) {
  const { batchId, date, records } = req.data;
  await getBatchForUser(req.user, batchId);

  // Every student in the list must belong to this batch.
  const ids = records.map((r) => r.studentId);
  const valid = await prisma.student.count({ where: { id: { in: ids }, batchId } });
  if (valid !== new Set(ids).size) throw new HttpError(400, "Some students are not in this batch");

  const day = toDbDate(date);
  await prisma.$transaction(
    records.map((r) =>
      prisma.attendance.upsert({
        where: { studentId_date: { studentId: r.studentId, date: day } }, // the @@unique pair
        create: { studentId: r.studentId, date: day, status: r.status, batchId },
        update: { status: r.status, batchId },
      })
    )
  );

  const present = records.filter((r) => r.status === "PRESENT").length;
  res.json({ message: `Attendance saved: ${present} present, ${records.length - present} absent` });
}

module.exports = { getAttendance, saveAttendance };
