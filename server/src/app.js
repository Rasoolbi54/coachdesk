// Entry point of the backend: creates the Express server and starts it.
require("dotenv").config(); // loads the values from .env into process.env

const express = require("express");
const cors = require("cors");
const prisma = require("./lib/prisma");
const auth = require("./middleware/auth");
const errorHandler = require("./middleware/errorHandler");

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing in .env, the server can't create logins.");
  process.exit(1);
}

const app = express();

// CLIENT_URL lets only our React app call the API in production.
// In development it is empty, so any origin is allowed.
app.use(cors(process.env.CLIENT_URL ? { origin: process.env.CLIENT_URL.split(",") } : {}));
app.use(express.json()); // lets us read JSON sent in request bodies

// Health check: proves the server AND the database both work.
app.get("/api/health", async (req, res) => {
  try {
    const centres = await prisma.centre.count();
    res.json({ status: "ok", database: "connected", centres });
  } catch (err) {
    res.status(500).json({ status: "error", database: "not connected", message: err.message });
  }
});

// Public routes (register, login). /auth/me checks the token by itself.
app.use("/api/auth", require("./routes/auth"));

// Everything below needs a valid login token.
app.use("/api", auth);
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
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
