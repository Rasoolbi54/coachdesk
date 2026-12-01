// Billing information for the logged-in user's centre.
const prisma = require("../lib/prisma");
const { PLANS, subscriptionState } = require("../utils/plans");

// GET /api/billing/status
// Plan, status, dates and student usage. Any logged-in user may read it
// (teachers and parents also need to know when the app is read-only).
async function getStatus(req, res) {
  const centre = req.centre;
  const plan = PLANS[centre.plan];
  const state = subscriptionState(centre);
  const studentCount = await prisma.student.count({ where: { centreId: centre.id, active: true } });

  res.json({
    plan: centre.plan,
    planName: plan.name,
    price: plan.price,
    status: centre.subscriptionStatus,
    active: state.active, // false = read-only
    daysLeft: state.daysLeft,
    trialEndsAt: centre.trialEndsAt,
    currentPeriodEnd: centre.currentPeriodEnd,
    studentCount,
    studentLimit: plan.studentLimit,
    plans: Object.entries(PLANS).map(([id, p]) => ({ id, ...p })),
  });
}

module.exports = { getStatus };
