// Checks the login token (JWT) on every protected route.
// The React app sends it in a header:  Authorization: Bearer <token>
// If it is valid, we put the logged-in user on req.user for the controllers.
const jwt = require("jsonwebtoken");
const prisma = require("../lib/prisma");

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
  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    select: { id: true, name: true, email: true, role: true, centreId: true },
  });
  if (!user) return res.status(401).json({ message: "Account not found, please log in again" });

  req.user = user;
  next();
}

module.exports = auth;
