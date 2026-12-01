// The last stop for any error thrown in a route. Express 5 sends errors from
// async functions here automatically, so controllers don't need try/catch.
const HttpError = require("../utils/httpError");

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Errors we threw on purpose, e.g. new HttpError(404, "Student not found")
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, ...(err.code && { code: err.code }) });
  }

  // Prisma: a @unique value already exists (e.g. the same email twice)
  if (err.code === "P2002") {
    const fields = [].concat(err.meta?.target || []).join(", ");
    return res.status(409).json({ message: fields.includes("email") ? "This email is already used" : "This record already exists" });
  }

  // Prisma: the row to update or delete was not found
  if (err.code === "P2025") {
    return res.status(404).json({ message: "Not found" });
  }

  // Broken JSON in the request body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON" });
  }

  // Anything else is a bug: log it, but don't leak details to the user.
  console.error(err);
  res.status(500).json({ message: "Something went wrong on the server" });
}

module.exports = errorHandler;
