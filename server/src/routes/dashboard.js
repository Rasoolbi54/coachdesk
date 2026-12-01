// Routes under /api/dashboard (Admin only)
const router = require("express").Router();
const allow = require("../middleware/role");
const { getDashboard } = require("../controllers/dashboardController");

router.get("/", allow("ADMIN"), getDashboard);

module.exports = router;
