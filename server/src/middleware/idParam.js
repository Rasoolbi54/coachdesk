// Runs for every route with ":id" in it (e.g. PUT /students/12).
// URL parts are always text, so this turns "12" into the number 12 and puts
// it on req.id. A bad id like "abc" gets a 400 reply straight away.
//   router.param("id", idParam)
function idParam(req, res, next, value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ message: "Invalid id" });
  }
  req.id = id;
  next();
}

module.exports = idParam;
