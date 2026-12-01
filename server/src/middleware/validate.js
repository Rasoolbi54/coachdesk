// Checks incoming data with a Zod schema before the controller runs.
//   router.post("/", validate(batchSchema), createBatch)
// Clean, checked data is put on req.data. Bad data gets a 400 reply with
// a readable message, so controllers never see invalid input.
function validate(schema, source = "body") {
  return (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const issue = result.error.issues[0];
      const field = issue.path.join(".");
      return res.status(400).json({
        message: field ? `${field}: ${issue.message}` : issue.message,
        issues: result.error.issues,
      });
    }
    req.data = result.data;
    next();
  };
}

module.exports = validate;
