// Read-only mode when a centre's trial or paid month has ended.
//
// Allowed (everything works):
//   - TRIALING and the trial has not ended yet, or
//   - ACTIVE and the paid month has not ended yet.
// Otherwise the centre is read-only:
//   - GET requests still work, so they can see all their data
//   - POST / PUT / PATCH / DELETE get 402 "Payment Required"
// Nothing is ever deleted when a plan expires.
//
// Runs after the auth middleware (it needs req.centre).
const { subscriptionState } = require("../utils/plans");

const READ_ONLY_METHODS = ["GET", "HEAD", "OPTIONS"];

function requireActiveSubscription(req, res, next) {
  if (READ_ONLY_METHODS.includes(req.method)) return next();

  const { active } = subscriptionState(req.centre);
  if (active) return next();

  res.status(402).json({
    message: "Your plan has expired. Please renew to continue.",
    code: "PLAN_EXPIRED",
  });
}

module.exports = requireActiveSubscription;
