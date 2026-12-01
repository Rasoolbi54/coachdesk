// Fees: one record per student per month. Admin generates them, then marks
// each one paid. A DUE fee becomes OVERDUE after the 10th of its month.
const prisma = require("../lib/prisma");
const HttpError = require("../utils/httpError");
const { isOverdue, toDbDate, todayISO } = require("../utils/dates");

// Adds a "display status" the screens can show: PAID, DUE or OVERDUE.
const withDisplayStatus = (fee) => ({
  ...fee,
  displayStatus: fee.status === "PAID" ? "PAID" : isOverdue(fee.month) ? "OVERDUE" : "DUE",
});

// GET /api/fees?month=2026-11&status=PAID|DUE|OVERDUE
async function listFees(req, res) {
  const { month, status } = req.data;

  const fees = await prisma.fee.findMany({
    where: { month, student: { centreId: req.user.centreId } },
    include: {
      student: { select: { id: true, name: true, phone: true, batch: { select: { id: true, name: true } } } },
    },
    orderBy: { student: { name: "asc" } },
  });

  const all = fees.map(withDisplayStatus);

  // Totals for the summary row (always for the whole month).
  const sum = (list) => list.reduce((total, f) => total + f.amount, 0);
  const paid = all.filter((f) => f.displayStatus === "PAID");
  const unpaid = all.filter((f) => f.displayStatus !== "PAID");
  const overdue = all.filter((f) => f.displayStatus === "OVERDUE");

  res.json({
    month,
    summary: {
      collected: sum(paid),
      pending: sum(unpaid),
      overdue: sum(overdue),
      counts: { paid: paid.length, due: unpaid.length - overdue.length, overdue: overdue.length, total: all.length },
    },
    fees: status ? all.filter((f) => f.displayStatus === status) : all,
  });
}

// POST /api/fees/generate   Body: { month: "2026-11" }
// Creates that month's fee for every active student (amount = batch fee).
// Running it twice is safe: students who already have one are skipped.
async function generateFees(req, res) {
  const { month } = req.data;
  const students = await prisma.student.findMany({
    where: { centreId: req.user.centreId, active: true },
    select: { id: true, batch: { select: { monthlyFee: true } } },
  });

  const result = await prisma.fee.createMany({
    data: students.map((s) => ({ studentId: s.id, month, amount: s.batch.monthlyFee })),
    skipDuplicates: true, // the @@unique(studentId, month) rule skips existing ones
  });

  res.status(201).json({
    created: result.count,
    message: result.count
      ? `Created ${result.count} fee record(s) for ${month}`
      : `Fees for ${month} were already created`,
  });
}

async function findFee(req) {
  const fee = await prisma.fee.findFirst({ where: { id: req.id, student: { centreId: req.user.centreId } } });
  if (!fee) throw new HttpError(404, "Fee not found");
  return fee;
}

// PATCH /api/fees/:id/pay   Body: { mode: "CASH" | "UPI", paidOn?: "2026-11-27" }
async function payFee(req, res) {
  await findFee(req);
  const fee = await prisma.fee.update({
    where: { id: req.id },
    data: { status: "PAID", mode: req.data.mode, paidOn: toDbDate(req.data.paidOn || todayISO()) },
  });
  res.json({ fee: withDisplayStatus(fee) });
}

// PATCH /api/fees/:id/unpay   Undo a "mark paid" done by mistake.
async function unpayFee(req, res) {
  await findFee(req);
  const fee = await prisma.fee.update({
    where: { id: req.id },
    data: { status: "DUE", mode: null, paidOn: null },
  });
  res.json({ fee: withDisplayStatus(fee) });
}

module.exports = { listFees, generateFees, payFee, unpayFee };
