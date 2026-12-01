// A normal Error that also carries an HTTP status code (404, 403...).
// Throw it anywhere in a controller: the error handler turns it into a reply.
//   throw new HttpError(404, "Student not found")
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

module.exports = HttpError;
