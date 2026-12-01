// Small date helpers. Coaching centres are in India, so "today" means today
// in India time, even when the server runs somewhere else (Render uses UTC).

const TIME_ZONE = "Asia/Kolkata";

// A fee that is still DUE after this day of its month counts as "overdue".
const FEE_DUE_DAY = 10;

// "2026-11-27" for today in India.
function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());
}

// "2026-11" for the current month in India.
function currentMonth() {
  return todayISO().slice(0, 7);
}

// Turns "2026-11-27" into a Date the database can store in a DATE column.
function toDbDate(isoDate) {
  return new Date(`${isoDate}T00:00:00.000Z`);
}

// Turns a Date from the database back into "2026-11-27".
function toISODate(date) {
  return date.toISOString().slice(0, 10);
}

// The list of the last `days` dates, oldest first: ["2026-11-14", ..., today].
function lastNDays(days) {
  const today = toDbDate(todayISO());
  const list = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - i);
    list.push(toISODate(d));
  }
  return list;
}

// Is a fee for `month` ("2026-11") overdue today?
function isOverdue(month) {
  const today = todayISO();
  const thisMonth = today.slice(0, 7);
  if (month < thisMonth) return true; // an earlier month that is still unpaid
  if (month > thisMonth) return false; // a future month
  return Number(today.slice(8, 10)) > FEE_DUE_DAY;
}

// How many days ago a fee for `month` became due (its due date is the 10th).
// A fee for "2026-10" is 51 days overdue on 30 Nov 2026.
function daysOverdue(month) {
  const due = toDbDate(`${month}-${String(FEE_DUE_DAY).padStart(2, "0")}`);
  const today = toDbDate(todayISO());
  return Math.max(0, Math.round((today - due) / 86400000));
}

module.exports = { todayISO, currentMonth, toDbDate, toISODate, lastNDays, isOverdue, daysOverdue, FEE_DUE_DAY };
