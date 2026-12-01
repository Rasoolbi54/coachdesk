// Basic protection for the API.
//  - helmet:     adds safe HTTP headers (stops the API being framed by
//                other sites, hides "X-Powered-By: Express", and so on)
//  - cors:       only our own React app (CLIENT_URL) may call the API
//                from a browser
//  - authLimiter: slows down password guessing on login / register
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

// CLIENT_URL can hold several addresses separated by commas,
// e.g. "https://coachdesk.vercel.app,http://localhost:5173".
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((url) => url.trim().replace(/\/$/, ""))
  .filter(Boolean);

const corsMiddleware = cors({
  origin(origin, callback) {
    // No Origin header = not a browser (curl, health checks): allow.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    callback(null, false); // browser from another site: no CORS headers, so it is blocked
  },
});

// At most 20 login / register attempts per 15 minutes from one IP address.
// GET /api/auth/me (runs on every page load) is not counted.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skip: (req) => req.method === "GET",
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many attempts. Please wait 15 minutes and try again." },
});

module.exports = { helmet: helmet(), corsMiddleware, authLimiter, allowedOrigins };
