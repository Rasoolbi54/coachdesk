// The CoachDesk owner's panel: every centre, its plan and status, and the
// actions to manage subscriptions by hand (until Razorpay does it).
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const prisma = require("../lib/prisma");
const HttpError = require("../utils/httpError");
const { PLANS, subscriptionState, trialEndDate } = require("../utils/plans");
const { superAdminEmails } = require("../middleware/superAdmin");

const DAY = 24 * 60 * 60 * 1000;

// The later of two dates (so extending never shortens what was paid).
const later = (a, b) => (a && a > b ? a : b);

function addMonths(date, months) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

// One centre as the panel shows it.
function toRow(c, adminEmails) {
  const owner = c.users[0] ?? null;
  const state = subscriptionState(c);
  return {
    id: c.id,
    name: c.name,
    city: c.city,
    phone: c.phone,
    owner: owner && { name: owner.name, email: owner.email, phone: owner.phone },
    students: c._count.students,
    plan: c.plan,
    status: c.subscriptionStatus,
    active: state.active, // false = read-only
    daysLeft: state.daysLeft,
    trialEndsAt: c.trialEndsAt,
    currentPeriodEnd: c.currentPeriodEnd,
    createdAt: c.createdAt,
    lastActiveAt: c.lastActiveAt,
    // Your own centre(s): shown, but left out of the totals and revenue.
    internal: c.users.some((u) => adminEmails.includes(u.email.toLowerCase())),
    // The demo centre (owner on @demo.com) is also left out of the totals.
    demo: c.users.some((u) => u.email.toLowerCase().endsWith("@demo.com")),
  };
}

const centreQuery = {
  include: {
    users: { where: { role: "ADMIN" }, orderBy: { id: "asc" }, select: { name: true, email: true, phone: true } },
    _count: { select: { students: { where: { active: true } } } },
  },
};

// GET /api/superadmin/centres
async function listCentres(req, res) {
  const adminEmails = superAdminEmails();
  const centres = await prisma.centre.findMany({ ...centreQuery, orderBy: { createdAt: "desc" } });
  const rows = centres.map((c) => toRow(c, adminEmails));

  // Totals (real customers only)
  const customers = rows.filter((r) => !r.internal && !r.demo);
  const paying = customers.filter((r) => r.status === "ACTIVE" && r.active);
  res.json({
    totals: {
      centres: customers.length,
      active: paying.length,
      trialing: customers.filter((r) => r.status === "TRIALING" && r.active).length,
      expired: customers.filter((r) => !r.active).length,
      monthlyRevenue: paying.reduce((sum, r) => sum + PLANS[r.plan].price, 0),
    },
    centres: rows,
  });
}

// Loads one centre, runs a change, and returns the updated row.
async function updateCentre(req, res, data) {
  const found = await prisma.centre.findUnique({ where: { id: req.id } });
  if (!found) throw new HttpError(404, "Centre not found");
  const centre = await prisma.centre.update({ where: { id: req.id }, data: data(found), ...centreQuery });
  res.json({ centre: toRow(centre, superAdminEmails()) });
}

// POST /api/superadmin/centres/:id/extend-trial   (+7 days)
const extendTrial = (req, res) =>
  updateCentre(req, res, (c) => ({
    subscriptionStatus: "TRIALING",
    trialEndsAt: new Date(later(c.trialEndsAt, new Date()).getTime() + 7 * DAY),
  }));

// POST /api/superadmin/centres/:id/mark-paid   (+1 month)
// currentPeriodEnd = max(now, currentPeriodEnd) + 1 month, so paying early
// adds a month on top of what is left.
const markPaid = (req, res) =>
  updateCentre(req, res, (c) => ({
    subscriptionStatus: "ACTIVE",
    currentPeriodEnd: addMonths(later(c.currentPeriodEnd, new Date()), 1),
  }));

// PATCH /api/superadmin/centres/:id/plan   { plan: "STARTER" | "GROWTH" }
const changePlan = (req, res) => updateCentre(req, res, () => ({ plan: req.data.plan }));

// POST /api/superadmin/centres/:id/cancel   (becomes read-only; no data is deleted)
const cancel = (req, res) => updateCentre(req, res, () => ({ subscriptionStatus: "CANCELLED" }));

// A password that is easy to read out over the phone: "Coach-7k3m9q".
const tempPassword = () => `Coach-${crypto.randomBytes(4).toString("hex").slice(0, 6)}`;

// POST /api/superadmin/centres
// Creates a centre + its owner login for a client (after an in-person demo).
// The password is returned ONCE in this reply and never stored in plain text.
async function createCentre(req, res) {
  const { centreName, city, phone, ownerName, email, plan, password } = req.data;

  if (await prisma.user.findUnique({ where: { email } })) throw new HttpError(409, "This email is already used");

  const plainPassword = password || tempPassword();
  const hashed = await bcrypt.hash(plainPassword, 10);

  const centre = await prisma.$transaction(async (tx) => {
    const centre = await tx.centre.create({
      data: { name: centreName, city, phone, plan, subscriptionStatus: "TRIALING", trialEndsAt: trialEndDate() },
    });
    await tx.user.create({ data: { name: ownerName, email, phone, password: hashed, role: "ADMIN", centreId: centre.id } });
    return tx.centre.findUnique({ where: { id: centre.id }, ...centreQuery });
  });

  res.status(201).json({
    centre: toRow(centre, superAdminEmails()),
    login: { email, password: plainPassword }, // show once, then it's gone
  });
}

module.exports = { listCentres, extendTrial, markPaid, changePlan, cancel, createCentre };
