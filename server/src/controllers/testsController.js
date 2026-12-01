// Tests and marks. Admin: all batches. Teacher: only their own batches.
const prisma = require("../lib/prisma");
const HttpError = require("../utils/httpError");
const { getBatchForUser, getTestForUser } = require("../utils/access");
const { percent } = require("../utils/analytics");
const { toDbDate, toISODate } = require("../utils/dates");

// GET /api/tests?batchId=3
async function listTests(req, res) {
  const where = { batch: { centreId: req.user.centreId } };
  if (req.user.role === "TEACHER") where.batch.teacherId = req.user.id;
  if (req.data.batchId) where.batchId = req.data.batchId;

  const tests = await prisma.test.findMany({
    where,
    include: {
      batch: { select: { id: true, name: true, _count: { select: { students: { where: { active: true } } } } } },
      marks: { select: { score: true } },
    },
    orderBy: { date: "desc" },
  });

  res.json({
    tests: tests.map(({ marks, batch, ...t }) => ({
      ...t,
      date: toISODate(t.date),
      batch: { id: batch.id, name: batch.name },
      studentCount: batch._count.students,
      markedCount: marks.length,
      averagePercent: marks.length
        ? Math.round(marks.reduce((sum, m) => sum + percent(m.score, t.maxMarks), 0) / marks.length)
        : null,
    })),
  });
}

// POST /api/tests
async function createTest(req, res) {
  const { batchId, date, ...rest } = req.data;
  await getBatchForUser(req.user, batchId);
  const test = await prisma.test.create({ data: { ...rest, batchId, date: toDbDate(date) } });
  res.status(201).json({ test: { ...test, date: toISODate(test.date) } });
}

// GET /api/tests/:id   The test, every active student of its batch, their
// marks, and the rank list.
async function getTest(req, res) {
  const test = await getTestForUser(req.user, req.id);

  const students = await prisma.student.findMany({
    where: { batchId: test.batchId, active: true },
    select: { id: true, name: true, marks: { where: { testId: test.id }, select: { score: true } } },
    orderBy: { name: "asc" },
  });

  const rows = students.map((s) => {
    const score = s.marks[0]?.score ?? null;
    return { id: s.id, name: s.name, score, percent: score === null ? null : percent(score, test.maxMarks) };
  });

  // Rank: highest score first; equal scores share a rank (1, 2, 2, 4).
  const scored = rows.filter((r) => r.score !== null).sort((a, b) => b.score - a.score);
  for (const r of scored) r.rank = scored.findIndex((x) => x.score === r.score) + 1;

  res.json({
    test: { ...test, date: toISODate(test.date), batch: { id: test.batch.id, name: test.batch.name } },
    students: rows,
    stats: scored.length
      ? {
          average: Math.round((scored.reduce((s, r) => s + r.score, 0) / scored.length) * 10) / 10,
          highest: scored[0].score,
          lowest: scored[scored.length - 1].score,
          marked: scored.length,
        }
      : null,
  });
}

// PUT /api/tests/:id   Edit name, topic, date or max marks.
async function updateTest(req, res) {
  await getTestForUser(req.user, req.id);
  const { date, ...rest } = req.data;
  const test = await prisma.test.update({ where: { id: req.id }, data: { ...rest, date: toDbDate(date) } });
  res.json({ test: { ...test, date: toISODate(test.date) } });
}

// DELETE /api/tests/:id   Deletes the test and its marks.
async function deleteTest(req, res) {
  await getTestForUser(req.user, req.id);
  await prisma.$transaction([
    prisma.mark.deleteMany({ where: { testId: req.id } }),
    prisma.test.delete({ where: { id: req.id } }),
  ]);
  res.json({ message: "Test deleted" });
}

// POST /api/tests/:id/marks   Body: { marks: [{ studentId, score }] }
// score: null clears a mark (e.g. typed by mistake for an absent student).
async function saveMarks(req, res) {
  const test = await getTestForUser(req.user, req.id);
  const { marks } = req.data;

  const tooHigh = marks.find((m) => m.score !== null && m.score > test.maxMarks);
  if (tooHigh) throw new HttpError(400, `Marks can't be more than ${test.maxMarks}`);

  const ids = marks.map((m) => m.studentId);
  const valid = await prisma.student.count({ where: { id: { in: ids }, batchId: test.batchId } });
  if (valid !== new Set(ids).size) throw new HttpError(400, "Some students are not in this batch");

  await prisma.$transaction(
    marks.map((m) =>
      m.score === null
        ? prisma.mark.deleteMany({ where: { testId: test.id, studentId: m.studentId } })
        : prisma.mark.upsert({
            where: { testId_studentId: { testId: test.id, studentId: m.studentId } },
            create: { testId: test.id, studentId: m.studentId, score: m.score },
            update: { score: m.score },
          })
    )
  );
  res.json({ message: "Marks saved" });
}

module.exports = { listTests, createTest, getTest, updateTest, deleteTest, saveMarks };
