// Batches: e.g. "Class 10 Maths – Evening", with a teacher and a monthly fee.
const prisma = require("../lib/prisma");
const HttpError = require("../utils/httpError");
const { getBatchForUser, assertUserInCentre } = require("../utils/access");

const teacherFields = { select: { id: true, name: true } };

// GET /api/batches   Admin: all batches. Teacher: only their own.
async function listBatches(req, res) {
  const where = { centreId: req.user.centreId };
  if (req.user.role === "TEACHER") where.teacherId = req.user.id;

  const batches = await prisma.batch.findMany({
    where,
    include: {
      teacher: teacherFields,
      _count: { select: { students: { where: { active: true } } } }, // number of active students
    },
    orderBy: { name: "asc" },
  });
  res.json({ batches: batches.map(({ _count, ...b }) => ({ ...b, studentCount: _count.students })) });
}

// GET /api/batches/:id   A batch with its students.
async function getBatch(req, res) {
  await getBatchForUser(req.user, req.id); // checks centre + teacher access
  const batch = await prisma.batch.findUnique({
    where: { id: req.id },
    include: {
      teacher: teacherFields,
      students: {
        include: { parent: { select: { id: true, name: true, phone: true } } },
        orderBy: { name: "asc" },
      },
    },
  });
  res.json({ batch });
}

// POST /api/batches
async function createBatch(req, res) {
  await assertUserInCentre(req.user.centreId, req.data.teacherId, "TEACHER");
  const batch = await prisma.batch.create({
    data: { ...req.data, centreId: req.user.centreId },
    include: { teacher: teacherFields },
  });
  res.status(201).json({ batch });
}

// PUT /api/batches/:id
async function updateBatch(req, res) {
  await getBatchForUser(req.user, req.id);
  await assertUserInCentre(req.user.centreId, req.data.teacherId, "TEACHER");
  const batch = await prisma.batch.update({
    where: { id: req.id },
    data: req.data,
    include: { teacher: teacherFields },
  });
  res.json({ batch });
}

// DELETE /api/batches/:id
// Only allowed when no students are in the batch, so no records are lost.
async function deleteBatch(req, res) {
  await getBatchForUser(req.user, req.id);
  const students = await prisma.student.count({ where: { batchId: req.id } });
  if (students > 0) {
    throw new HttpError(409, `Move or remove the ${students} student(s) in this batch first`);
  }
  await prisma.$transaction([
    prisma.attendance.deleteMany({ where: { batchId: req.id } }),
    prisma.mark.deleteMany({ where: { test: { batchId: req.id } } }),
    prisma.test.deleteMany({ where: { batchId: req.id } }),
    prisma.batch.delete({ where: { id: req.id } }),
  ]);
  res.json({ message: "Batch deleted" });
}

module.exports = { listBatches, getBatch, createBatch, updateBatch, deleteBatch };
