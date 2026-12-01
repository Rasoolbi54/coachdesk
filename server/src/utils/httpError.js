// A normal Error that also carries an HTTP status code (404, 403...).
// Throw it anywhere in a controller: the error handler turns it into a reply.
//   throw new HttpError(404, "Student not found")
// An optional code lets the app recognise special cases:
//   throw new HttpError(403, "Student limit reached", "PLAN_LIMIT")
class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

module.exports = HttpError;
