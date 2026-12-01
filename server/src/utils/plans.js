// Plans, prices, the free trial and "is this centre allowed to work?",
// in one place. Used by the subscription middleware, the student limit
// and the billing page.
const HttpError = require("./httpError");

const TRIAL_DAYS = 14;

const PLANS = {
  STARTER: { name: "Starter", price: 299, studentLimit: 100 },
  GROWTH: { name: "Growth", price: 499, studentLimit: 300 },
};

const DAY = 24 * 60 * 60 * 1000;

// The date a trial started now would end: today + 14 days.
function trialEndDate(from = new Date()) {
  return new Date(from.getTime() + TRIAL_DAYS * DAY);
}

// Works out where a centre stands right now.
//   active:   true = everything works; false = read-only
//   endsAt:   when the trial / paid month ends (or ended)
//   daysLeft: whole days until endsAt (0 when expired)
// Allowed: TRIALING with trialEndsAt in the future,
//      or  ACTIVE   with currentPeriodEnd in the future.
function subscriptionState(centre, now = new Date()) {
  const { subscriptionStatus: status, trialEndsAt, currentPeriodEnd } = centre;
  const endsAt = status === "ACTIVE" ? currentPeriodEnd : status === "TRIALING" ? trialEndsAt : currentPeriodEnd ?? trialEndsAt;
  const active =
    (status === "TRIALING" && trialEndsAt > now) || (status === "ACTIVE" && Boolean(currentPeriodEnd) && currentPeriodEnd > now);
  const daysLeft = endsAt ? Math.max(0, Math.ceil((endsAt - now) / DAY)) : 0;
  return { status, active, endsAt, daysLeft };
}

// Stops a centre from going over its plan's student limit.
// Counts ACTIVE students only (inactive ones are kept for history but
// don't use a seat). Throws a 403 with code PLAN_LIMIT when full.
async function assertStudentSeat(prisma, centre) {
  const plan = PLANS[centre.plan];
  const active = await prisma.student.count({ where: { centreId: centre.id, active: true } });
  if (active >= plan.studentLimit) {
    throw new HttpError(
      403,
      `Your ${plan.name} plan allows up to ${plan.studentLimit} active students. Upgrade your plan to add more.`,
      "PLAN_LIMIT"
    );
  }
}

module.exports = { TRIAL_DAYS, PLANS, trialEndDate, subscriptionState, assertStudentSeat };
