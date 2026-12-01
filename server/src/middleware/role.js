// Allows a route only for certain roles. Use it after auth:
//   router.post("/", allow("ADMIN"), createBatch)
function allow(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: "You don't have permission to do this" });
    }
    next();
  };
}

module.exports = allow;
