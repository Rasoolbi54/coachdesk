// Checks the login token (JWT) on every protected route.
// The React app sends it in a header:  Authorization: Bearer <token>
// If it is valid, we put the logged-in user on req.user for the controllers,
// and their centre's plan details on req.centre (for the subscription check).
const jwt = require("jsonwebtoken");
const prisma = require("../lib/prisma");

const centreFields = {
  id: true,
  name: true,
  plan: true,
  subscriptionStatus: true,
  trialEndsAt: true,
  currentPeriodEnd: true,
  lastActiveAt: true,
};

const HOUR = 60 * 60 * 1000;

// Remembers when a centre last used the app (for the super-admin panel).
// Written at most once an hour per centre, and never slows the request.
function touchCentre(centre) {
  if (centre.lastActiveAt && Date.now() - centre.lastActiveAt.getTime() < HOUR) return;
  prisma.centre
    .update({ where: { id: centre.id }, data: { lastActiveAt: new Date() } })
    .catch(() => {}); // not important enough to fail anything
}

async function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Please log in" });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: "Your session has expired, please log in again" });
  }

  // Load the user fresh, so a deleted user's old token stops working.
  // (The centre comes along in the same query, so there is no extra cost.)
  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    select: { id: true, name: true, email: true, role: true, centreId: true, centre: { select: centreFields } },
  });
  if (!user) return res.status(401).json({ message: "Account not found, please log in again" });

  const { centre, ...rest } = user;
  req.user = rest;
  req.centre = centre;
  touchCentre(centre);
  next();
}

module.exports = auth;
