// Students: list with search/filter, add, detail page, edit, remove.
const prisma = require("../lib/prisma");
const HttpError = require("../utils/httpError");
const { getBatchForUser, assertUserInCentre } = require("../utils/access");
const { studentAnalytics } = require("../utils/analytics");
const { toDbDate, toISODate, isOverdue } = require("../utils/dates");
const { assertStudentSeat } = require("../utils/plans");

// GET /api/students?search=&batchId=&active=
async function listStudents(req, res) {
  const { search, batchId, active } = req.data;
  const where = { centreId: req.user.centreId };
  if (batchId) where.batchId = batchId;
  if (active !== undefined) where.active = active;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { phone: { contains: search } },
    ];
  }

  const students = await prisma.student.findMany({
    where,
    include: {
      batch: { select: { id: true, name: true } },
      parent: { select: { id: true, name: true, phone: true } },
      fees: { where: { status: "DUE" }, select: { month: true, amount: true } },
    },
    orderBy: { name: "asc" },
  });

  // Add a simple fee status for the table: Paid / Due / Overdue.
  res.json({
    students: students.map(({ fees, ...s }) => ({
      ...s,
      feeStatus: fees.some((f) => isOverdue(f.month)) ? "OVERDUE" : fees.length ? "DUE" : "PAID",
      pendingAmount: fees.reduce((sum, f) => sum + f.amount, 0),
    })),
  });
}

// Checks the batch and parent used in a form belong to this centre.
async function checkLinks(req) {
  if (req.data.batchId) await getBatchForUser(req.user, req.data.batchId);
  await assertUserInCentre(req.user.centreId, req.data.parentId, "PARENT");
}

// Turns form data into database data ("2026-11-27" -> Date).
function toData(data) {
  const { joinDate, ...rest } = data;
  return joinDate ? { ...rest, joinDate: toDbDate(joinDate) } : rest;
}

// POST /api/students
async function createStudent(req, res) {
  await checkLinks(req);
  // A new student is active, so they need a free seat on the plan.
  if (req.data.active !== false) await assertStudentSeat(prisma, req.centre);
  const student = await prisma.student.create({
    data: { ...toData(req.data), centreId: req.user.centreId },
  });
  res.status(201).json({ student });
}

async function findStudent(req) {
  const student = await prisma.student.findFirst({ where: { id: req.id, centreId: req.user.centreId } });
  if (!student) throw new HttpError(404, "Student not found");
  return student;
}

// GET /api/students/:id   Everything about one student.
async function getStudent(req, res) {
  await findStudent(req);
  const student = await prisma.student.findUnique({
    where: { id: req.id },
    include: {
      batch: { include: { teacher: { select: { id: true, name: true } } } },
      parent: { select: { id: true, name: true, email: true, phone: true } },
      attendance: { orderBy: { date: "desc" }, take: 120 },
      fees: { orderBy: { month: "desc" } },
    },
  });

  const present = await prisma.attendance.count({ where: { studentId: req.id, status: "PRESENT" } });
  const total = await prisma.attendance.count({ where: { studentId: req.id } });

  res.json({
    student: {
      ...student,
      attendance: student.attendance.map((a) => ({ date: toISODate(a.date), status: a.status })),
      fees: student.fees.map((f) => ({ ...f, overdue: f.status === "DUE" && isOverdue(f.month) })),
    },
    attendancePercent: total ? Math.round((present / total) * 100) : null,
    analytics: await studentAnalytics(student.id, student.batchId),
  });
}

// PUT /api/students/:id
async function updateStudent(req, res) {
  const current = await findStudent(req);
  await checkLinks(req);
  // Making an inactive student active again also needs a free seat.
  if (!current.active && req.data.active === true) await assertStudentSeat(prisma, req.centre);
  const student = await prisma.student.update({ where: { id: req.id }, data: toData(req.data) });
  res.json({ student });
}

// DELETE /api/students/:id   Removes the student and all their records.
// (To keep the history, mark the student "inactive" instead.)
async function deleteStudent(req, res) {
  await findStudent(req);
  await prisma.$transaction([
    prisma.attendance.deleteMany({ where: { studentId: req.id } }),
    prisma.fee.deleteMany({ where: { studentId: req.id } }),
    prisma.mark.deleteMany({ where: { studentId: req.id } }),
    prisma.student.delete({ where: { id: req.id } }),
  ]);
  res.json({ message: "Student removed" });
}

module.exports = { listStudents, createStudent, getStudent, updateStudent, deleteStudent };
