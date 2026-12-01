// Plans, prices and the free trial, in one place.
// (Phase 2 uses these for the student limits and the billing page.)

const TRIAL_DAYS = 14;

const PLANS = {
  STARTER: { name: "Starter", price: 299, studentLimit: 100 },
  GROWTH: { name: "Growth", price: 499, studentLimit: 300 },
};

// The date a trial started now would end: today + 14 days.
function trialEndDate(from = new Date()) {
  const end = new Date(from);
  end.setDate(end.getDate() + TRIAL_DAYS);
  return end;
}

module.exports = { TRIAL_DAYS, PLANS, trialEndDate };
