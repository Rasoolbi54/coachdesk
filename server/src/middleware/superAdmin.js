// Lets only the CoachDesk owner (you) into /api/superadmin.
// Allowed emails come from SUPER_ADMIN_EMAILS in server/.env
// (comma separated), so no email is ever written in the code.
// Runs after the auth middleware (it needs req.user).
//
// Anyone else gets a plain 404, as if the route did not exist, so the
// super-admin panel can't be discovered by trying addresses.

function superAdminEmails() {
  return (process.env.SUPER_ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

function isSuperAdmin(user) {
  return Boolean(user) && superAdminEmails().includes(user.email.toLowerCase());
}

function requireSuperAdmin(req, res, next) {
  if (!isSuperAdmin(req.user)) return res.status(404).json({ message: "Route not found" });
  next();
}

module.exports = { requireSuperAdmin, isSuperAdmin, superAdminEmails };
