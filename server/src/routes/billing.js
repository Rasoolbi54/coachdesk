// Routes under /api/billing (any logged-in user)
const router = require("express").Router();
const { getStatus } = require("../controllers/billingController");

router.get("/status", getStatus);

module.exports = router;
