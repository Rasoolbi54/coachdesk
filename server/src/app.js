// Entry point of the backend: creates the Express server and starts it.
require("dotenv").config(); // loads the values from .env into process.env

const express = require("express");
const prisma = require("./lib/prisma");
const auth = require("./middleware/auth");
const errorHandler = require("./middleware/errorHandler");
const requireActiveSubscription = require("./middleware/subscription");
const { helmet, corsMiddleware, authLimiter, allowedOrigins } = require("./middleware/security");

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing in .env, the server can't create logins.");
  process.exit(1);
}

const app = express();

// On Render the app sits behind a proxy; this lets the rate limiter see the
// visitor's real IP address instead of the proxy's.
app.set("trust proxy", 1);

app.use(helmet); // safe HTTP headers
app.use(corsMiddleware); // only CLIENT_URL may call the API from a browser
app.use(express.json({ limit: "100kb" })); // read JSON bodies (and refuse huge ones)

// Health check: proves the server AND the database both work.
// (It never shows the real error, which could reveal the database address.)
app.get("/api/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", database: "connected" });
  } catch (err) {
    console.error("Health check failed:", err.message);
    res.status(503).json({ status: "error", database: "not connected" });
  }
});

// Public routes (register, login), with a limit on attempts.
// /auth/me checks the token by itself.
app.use("/api/auth", authLimiter, require("./routes/auth"));

// Everything below needs a valid login token.
app.use("/api", auth);

// Billing stays usable even when the plan has expired (so they can renew).
app.use("/api/billing", require("./routes/billing"));

// The CoachDesk owner's panel (only SUPER_ADMIN_EMAILS; never read-only).
app.use("/api/superadmin", require("./routes/superadmin"));

// From here on: read-only when the trial / paid month has ended.
app.use("/api", requireActiveSubscription);
app.use("/api/centre", require("./routes/centre"));
app.use("/api/users", require("./routes/users"));
app.use("/api/batches", require("./routes/batches"));
app.use("/api/students", require("./routes/students"));
app.use("/api/attendance", require("./routes/attendance"));
app.use("/api/fees", require("./routes/fees"));
app.use("/api/tests", require("./routes/tests"));
app.use("/api/dashboard", require("./routes/dashboard"));
app.use("/api/parent", require("./routes/parent"));

// Any route we haven't defined returns a clear 404.
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Turns thrown errors into clean JSON replies (must be last).
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Accepting browser requests from: ${allowedOrigins.join(", ")}`);
});
